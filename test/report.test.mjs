import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rig, hours, origin } from './fixtures.mjs';
import { summarize } from '../src/model/evidence.mjs';

test('a later launch prevents credit for an earlier uninterrupted trial', t => {
  const r = rig(t);
  r.send();
  const [first] = r.report();
  r.advance(hours(3));
  r.send('launch', { session: 'session-beta' });
  r.advance(hours(5));
  r.send('ProbeIntent');
  r.note(first.id, 'visible', 'bare', first.code);
  const old = summarize(r.report(first.id)[0]);
  assert.ok(old.barriers.includes('relaunch'));
  assert.equal(old.outcome, 'unconfirmed');
});

test('operator can add a note from a second process without knowing server identifiers', t => {
  const directory = mkdtempSync(join(tmpdir(), 'relay-cli-'));
  const db = join(directory, 'trials.sqlite');
  const r = rig(t, { db, minutes: 1, word: 'diorama' });
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  r.advance(Date.now() - origin - 70_000);
  r.send();
  r.advance(60_100);
  r.send('MeaningIntent', { slots: { termine: { value: 'dio ramo' } } });
  const [trial] = r.report();
  const cli = (...args) => execFileSync(process.execPath, ['tools/report.mjs', ...args], {
    encoding: 'utf8', env: { ...process.env, DB_PATH: db }, stdio: 'pipe',
  });
  const before = cli('--json');
  assert.match(before, /missing-observation/);
  assert.doesNotMatch(before, /dio ramo|session-alpha|echo-alpha|user-alpha/);
  cli('note', trial.id.toUpperCase(), 'visible', 'bare', trial.code);
  const [report] = JSON.parse(cli('--json', trial.id));
  assert.equal(report.outcome, 'corroborated-at-checkpoint');
  assert.equal(report.wordComparison, 'match');
  assert.equal(report.wordResolution, 'alias');
  assert.deepEqual(report.barriers, []);
  assert.throws(() => cli('note', trial.id, 'visible', 'bare', trial.code));
  assert.throws(() => cli('abc'));
});
