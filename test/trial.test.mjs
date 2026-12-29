import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rig, hours } from './fixtures.mjs';
import { summarize } from '../src/model/evidence.mjs';

for (const mode of ['passive', 'held']) {
  test(mode + ' has no traffic generator or open-mic prompt and runs a bounded comparison', t => {
    const r = rig(t, { mode });
    const launch = r.send();
    assert.equal('shouldEndSession' in launch, false);
    assert.equal('reprompt' in launch, false);
    const { document, token } = launch.directives[0];
    assert.match(token, /^trial-[a-f0-9]{8}$/);
    assert.equal(document.settings.idleTimeout, 495 * 60_000);
    assert.doesNotMatch(JSON.stringify(document), /SendEvent|PlayMedia|AudioPlayer|handleTick/);
    if (mode === 'held') {
      assert.equal(document.onMount[0].screenLock, true);
      assert.equal(document.onMount[0].commands[0].delay, 495 * 60_000);
    } else assert.equal(document.onMount, undefined);
  });

  test(mode + ' synthetic 8h arrival needs a separate human observation', t => {
    const r = rig(t, { mode });
    const { token } = r.send().directives[0];
    r.advance(hours(8));
    const reply = r.send('ProbeIntent', { token });
    const [trial] = r.report();
    assert.ok(JSON.stringify(reply.directives).includes(trial.code));
    assert.match(reply.outputSpeech.text, /^Codice del pannello/);
    assert.equal(summarize(trial).outcome, 'unconfirmed');
    assert.equal(summarize(trial).delaySeconds, 28800);
    assert.equal(summarize(trial).document, 'match');
    r.note(trial.id, 'visible', 'bare', trial.code);
    assert.equal(summarize(r.report()[0]).outcome, 'corroborated-at-checkpoint');
    assert.throws(() => r.note(trial.id, 'visible', 'bare', trial.code));
  });
}

test('absent requests never prove an Alexa timeout or a successful trial', t => {
  const r = rig(t);
  r.send();
  r.advance(hours(9));
  const [trial] = r.report();
  r.note(trial.id, 'gone', 'bare', 'none');
  const summary = summarize(r.report()[0]);
  assert.equal(summary.sameSession, null);
  assert.equal(summary.delaySeconds, null);
  assert.ok(summary.barriers.includes('no-delivery'));
  assert.ok(summary.barriers.includes('screen-not-confirmed'));
});

test('a session end before the question invalidates a later apparent success', t => {
  const r = rig(t);
  r.send();
  r.advance(30_000);
  r.send('end', { reason: 'EXCEEDED_MAX_REPROMPTS' });
  r.advance(hours(8));
  r.send('ProbeIntent');
  const [trial] = r.report();
  r.note(trial.id, 'visible', 'bare', trial.code);
  assert.ok(summarize(r.report()[0]).barriers.includes('session-ended'));
});

test('a warm-up question and later probe cannot count as eight uninterrupted hours', t => {
  const r = rig(t);
  r.send();
  r.advance(60_000);
  r.send('AMAZON.HelpIntent');
  r.advance(hours(8));
  r.send('ProbeIntent');
  const [trial] = r.report();
  assert.ok(summarize(trial).barriers.includes('first-request-not-probe'));
  assert.equal(summarize(trial).delaySeconds, 60);
});

test('named invocations, changed token, earlier test and wrong code stay inconclusive', t => {
  const r = rig(t);
  r.send();
  r.advance(hours(8) - 1);
  r.send('ProbeIntent', { token: 'trial-other' });
  const [trial] = r.report();
  r.note(trial.id, 'visible', 'named', '0000');
  assert.deepEqual(summarize(r.report()[0]).barriers.sort(),
    ['bare-phrase-not-confirmed', 'different-document', 'early', 'spoken-code-not-confirmed'].sort());
});

test('two sessions, retries and different devices are distinct', t => {
  const r = rig(t);
  const envelope = r.message('launch');
  r.submit(envelope);
  r.submit(envelope);
  r.send('ProbeIntent', { device: 'another-device' });
  r.send('ProbeIntent', { uid: 'another-user' });
  assert.equal(r.report().length, 1);
  assert.equal(r.report()[0].events.length, 1);
  r.advance(hours(8));
  const stale = r.send('ProbeIntent', { session: 'new-session', fresh: true });
  assert.doesNotMatch(stale.outputSpeech.text, /^Codice del pannello/);
  const [trial] = r.report();
  assert.equal(summarize(trial).sameSession, false);
  r.send('launch', { session: 'launched-again' });
  r.send('end');
  assert.equal(r.report().length, 2);
  assert.equal(r.report()[0].events.length, 1);
  assert.equal(r.report(trial.id)[0].events.at(-1).kind, 'end');
});

test('a fresh envelope never inherits a matching code from its embedded identifier', t => {
  const r = rig(t);
  r.send();
  r.send('ProbeIntent', { fresh: true });
  assert.ok(summarize(r.report()[0]).barriers.includes('different-session'));
});

test('a missing APL token is unknown, not evidence that the panel is gone', t => {
  const r = rig(t);
  r.send();
  r.send('ProbeIntent');
  assert.equal(summarize(r.report()[0]).document, 'unknown');
});

test('a late delivery cannot repair an earlier observation', t => {
  const r = rig(t);
  r.send();
  const [trial] = r.report();
  r.note(trial.id, 'visible', 'bare', trial.code);
  r.advance(hours(8));
  r.send('ProbeIntent');
  assert.ok(summarize(r.report()[0]).barriers.includes('observation-before-event'));
});

test('after a restart the original trial survives, then expires on access after a week', t => {
  const dir = mkdtempSync(join(tmpdir(), 'echorelay-'));
  const r = rig(t, { db: join(dir, 'test.sqlite') });
  const token = r.send().directives[0].token;
  r.advance(hours(4));
  r.restart();
  r.advance(hours(4));
  r.send('ProbeIntent', { token });
  assert.equal(summarize(r.report()[0]).sameSession, true);
  r.advance(hours(7 * 24));
  assert.deepEqual(r.report(), []);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
});

test('voice-only devices cannot accidentally pass a screen test', t => {
  const r = rig(t, { display: false });
  const launch = r.send();
  assert.equal(launch.directives, undefined);
  assert.equal(launch.shouldEndSession, true);
  assert.ok(summarize(r.report()[0]).barriers.includes('no-apl'));
});

test('stop, cancel, home, fallback and bad observations are handled', t => {
  const r = rig(t);
  r.send();
  const [trial] = r.report();
  for (const name of ['Stop', 'Cancel', 'NavigateHome']) {
    assert.equal(r.send('AMAZON.' + name + 'Intent').shouldEndSession, true);
  }
  assert.match(r.send('AMAZON.FallbackIntent').outputSpeech.text, /Non ho riconosciuto/);
  assert.throws(() => r.note(trial.id, 'visible', 'bare', 'free text'));
  assert.throws(() => r.note('does-not-exist', 'visible', 'bare', '1234'));
});
