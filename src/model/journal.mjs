import { DatabaseSync } from 'node:sqlite';
import { createHmac, randomBytes, randomInt } from 'node:crypto';

const WEEK = 7 * 86400_000;
const MINUTE = 60_000;

export function openJournal(filename) {
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;');
  db.exec('CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS trials (' +
    'id TEXT PRIMARY KEY, subject TEXT NOT NULL, session TEXT NOT NULL, started INTEGER NOT NULL, ' +
    'code TEXT NOT NULL, mode TEXT NOT NULL, minutes REAL NOT NULL, display INTEGER NOT NULL, target TEXT NOT NULL)');
  db.exec('CREATE INDEX IF NOT EXISTS lookup ON trials(subject, started DESC)');
  db.exec('CREATE TABLE IF NOT EXISTS events (' +
    'seq INTEGER PRIMARY KEY, trial TEXT NOT NULL REFERENCES trials(id) ON DELETE CASCADE, ' +
    'at INTEGER NOT NULL, kind TEXT NOT NULL, same INTEGER NOT NULL, fresh INTEGER, ' +
    'document TEXT NOT NULL, resolution TEXT, reason TEXT, comparison TEXT)');
  db.exec('CREATE INDEX IF NOT EXISTS by_trial ON events(trial, seq)');
  db.exec('CREATE TABLE IF NOT EXISTS receipts (key TEXT PRIMARY KEY, at INTEGER NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS notes (trial TEXT PRIMARY KEY REFERENCES trials(id) ON DELETE CASCADE, ' +
    'screen TEXT NOT NULL, invocation TEXT NOT NULL, spoken TEXT NOT NULL, observedAt INTEGER NOT NULL)');
  db.prepare("INSERT OR IGNORE INTO settings VALUES ('salt', ?)").run(randomBytes(32).toString('hex'));
  const salt = db.prepare("SELECT value FROM settings WHERE key='salt'").get().value;
  const digest = (...parts) => createHmac('sha256', salt).update(JSON.stringify(parts)).digest('hex');

  function cleanup(now) {
    db.prepare('DELETE FROM receipts WHERE at < ?').run(now - 6 * MINUTE);
    db.prepare('DELETE FROM trials WHERE started < ?').run(now - WEEK);
  }

  function record(envelope, now, kind, reading, settings) {
    const { request, session, context } = envelope;
    const system = context.System;
    const subject = digest('subject', system.application.applicationId, system.user.userId, system.device.deviceId);
    const sessionKey = digest('session', session.sessionId);
    const key = digest('request', request.requestId);
    db.exec('BEGIN IMMEDIATE');
    try {
      cleanup(now);
      if (!db.prepare('INSERT OR IGNORE INTO receipts VALUES (?, ?)').run(key, now).changes) {
        db.exec('COMMIT');
        return { duplicate: true };
      }
      if (kind === 'launch') {
        // A second launch on the same account and device interrupts the previous trial.
        // Keep this separate from session-end events reported by Alexa.
        const last = db.prepare('SELECT id FROM trials WHERE subject=? ORDER BY started DESC, rowid DESC LIMIT 1').get(subject);
        if (last) {
          db.prepare("INSERT INTO events(trial, at, kind, same, document) VALUES (?, ?, 'relaunch', 0, 'unknown')").run(last.id, now);
        }
        db.prepare('INSERT INTO trials VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
          randomBytes(4).toString('hex'), subject, sessionKey, now, String(randomInt(1000, 10000)),
          settings.mode, settings.minutes, Number(settings.display),
          settings.localContext ? 'context' : settings.wordId ? digest('word', settings.wordId) : '',
        );
      }
      // A new one-shot request can explain a failed trial. Never give it
      // the previous session's code. A second launch starts its own trial.
      const trial = db.prepare('SELECT * FROM trials WHERE subject=? ' +
        'ORDER BY (session=?) DESC, started DESC, rowid DESC LIMIT 1').get(subject, sessionKey);
      if (!trial) {
        db.exec('COMMIT');
        return { same: false };
      }
      const same = trial.session === sessionKey && (kind === 'launch' || session.new === false);
      const token = context['Alexa.Presentation.APL']?.token;
      const document = !token ? 'unknown' : token === 'trial-' + trial.id ? 'match' : 'different';
      const reasons = ['USER_INITIATED', 'ERROR', 'EXCEEDED_MAX_REPROMPTS'];
      const reason = kind === 'end' && reasons.includes(request.reason) ? request.reason : null;
      let comparison = null;
      if (kind === 'meaning' && trial.target && trial.target !== 'context') {
        comparison = !reading?.id ? 'unresolved'
          : digest('word', reading.id) === trial.target ? 'match' : 'different';
      }
      const event = db.prepare('INSERT INTO events(trial, at, kind, same, fresh, document, resolution, reason, comparison) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(trial.id, now, kind, Number(same),
          typeof session.new === 'boolean' ? Number(session.new) : null, document, reading?.kind ?? null, reason, comparison);
      db.exec('COMMIT');
      return { id: trial.id, code: same ? trial.code : null, same, document,
        mode: trial.mode, minutes: trial.minutes, elapsed: now - trial.started,
        localContext: trial.target === 'context', eventId: event.lastInsertRowid };
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  // Claim the event before inference, without holding a SQLite transaction open.
  // Never write a slot, proposed word, prompt or model response into the journal.
  function finishContext(trial, outcome) {
    if (!trial.eventId) return;
    db.prepare("UPDATE events SET resolution=? WHERE trial=? AND seq=? AND kind='context' AND resolution='pending'")
      .run(outcome, trial.id, trial.eventId);
  }

  // This interface is local to the container. No report URL is exposed.
  function list(now, id) {
    cleanup(now);
    const trials = db.prepare("SELECT id, started, code, mode, minutes, display, CASE target WHEN '' THEN 'probe' WHEN 'context' THEN 'context' ELSE 'meaning' END AS prompt FROM trials " +
      'WHERE ? IS NULL OR id=? ORDER BY started DESC, rowid DESC LIMIT 50').all(id ?? null, id ?? null);
    return trials.map(trial => ({
      ...trial,
      events: db.prepare('SELECT at, kind, same, fresh, document, resolution, reason, comparison ' +
        'FROM events WHERE trial=? ORDER BY seq').all(trial.id),
      note: db.prepare('SELECT screen, invocation, spoken, observedAt FROM notes WHERE trial=?').get(trial.id) ?? null,
    }));
  }

  function observe(id, screen, invocation, spoken, now) {
    if (!['visible', 'gone', 'unknown'].includes(screen) ||
        !['bare', 'named', 'interrupted', 'unknown'].includes(invocation) ||
        !/^(?:\d{4}|none|unknown)$/.test(spoken)) throw Error('Invalid observation');
    const [trial] = list(now, id);
    if (!trial || !id) throw Error('Unknown or expired trial');
    if (trial.note) throw Error('Already recorded. Use a fresh trial for a new observation.');
    db.prepare('INSERT INTO notes VALUES (?, ?, ?, ?, ?)').run(id, screen, invocation, spoken, now);
  }

  return { record, finishContext, list, observe, close: () => db.close() };
}
