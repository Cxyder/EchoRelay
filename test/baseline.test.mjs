import test from 'node:test';
import assert from 'node:assert/strict';
import { rig, skill } from './fixtures.mjs';
import { configuration } from '../src/model/config.mjs';
import { summarize } from '../src/model/evidence.mjs';
import { formatMinutes } from '../src/view/interval.mjs';

const config = configuration({ ALEXA_SKILL_ID: skill, TRIAL_MINUTES: '0.25', TRIAL_MODE: 'passive' });

for (const [ms, outcome] of [[14_999, 'unconfirmed'], [15_000, 'corroborated-at-checkpoint']]) {
  test('15-second baseline accepts only a complete wait · ' + ms + ' ms', t => {
    const r = rig(t, config);
    const { document, token } = r.send().directives[0];
    assert.match(JSON.stringify(document), /Obiettivo\s+15 s/);
    assert.equal(document.onMount, undefined);
    r.advance(ms);
    r.send('ProbeIntent', { token });
    const [trial] = r.report();
    r.note(trial.id, 'visible', 'bare', trial.code);
    const summary = summarize(r.report()[0]);
    assert.equal(summary.outcome, outcome);
    assert.equal(summary.targetSeconds, 15);
    assert.equal(summary.targetMinutes, 0.25);
    assert.equal(summary.barriers.includes('early'), ms < 15000);
  });
}

test('the 15-second control is distinct from any minute-based trial', t => {
  for (const [minutes, label] of [[0.25, '15 s'], [1, '1 min'], [90, '1 h 30 min'], [480, '8 h']]) {
    assert.equal(formatMinutes(minutes), label);
  }
  const r = rig(t, { minutes: 1 });
  r.send();
  r.advance(15_000);
  r.send('ProbeIntent');
  const [trial] = r.report();
  r.note(trial.id, 'visible', 'bare', trial.code);
  assert.deepEqual(summarize(r.report()[0]).barriers, ['early']);
});
