import test from 'node:test';
import assert from 'node:assert/strict';
import { rig, hours } from './fixtures.mjs';
import { summarize } from '../src/model/evidence.mjs';
import { controller } from '../src/controller.mjs';
import { loadWords } from '../src/model/config.mjs';

for (const [value, resolution, comparison] of [
  ['diorama', 'literal', 'match'], ['dio ramo', 'alias', 'match'],
  ['panorama', 'literal', 'different'], ['cosa', 'unknown', 'unresolved'], ['', 'missing', 'unresolved'],
]) {
  test('natural question · delivery independent from term ' + (value || '(none)'), t => {
    const r = rig(t, {word: 'diorama'});
    const { token, document } = r.send().directives[0];
    assert.match(JSON.stringify(document), /Alexa, cosa significa diorama\?/);
    r.advance(hours(8));
    const reply = r.send('MeaningIntent', { token, slots: { termine: { value } } });
    const [trial] = r.report();
    assert.match(reply.outputSpeech.text, /^Codice del pannello/);
    assert.ok(JSON.stringify(reply.directives).includes(trial.code));
    r.note(trial.id, 'visible', 'bare', trial.code);
    const result = summarize(r.report()[0]);
    assert.equal(result.outcome, 'corroborated-at-checkpoint');
    assert.equal(result.prompt, 'meaning');
    assert.equal(result.wordResolution, resolution);
    assert.equal(result.wordComparison, comparison);
    assert.doesNotMatch(JSON.stringify(result), /diorama|dio ramo|panorama/);
  });
}

test('wrong question never substitutes for the expected one', t => {
  const r = rig(t, { word: 'diorama' });
  r.send();
  r.advance(hours(8));
  r.send('ProbeIntent');
  const [trial] = r.report();
  r.note(trial.id, 'visible', 'bare', trial.code);
  assert.ok(summarize(r.report()[0]).barriers.includes('first-request-not-probe'));
});

test('reject invalid trials before listening on a port', () => {
  for (const change of [{ minutes: 0 }, { minutes: 0.5 }, { minutes: 721 }, { minutes: 1.5 }, { mode: 'other' }, { word: 'unlisted' }]) {
    assert.throws(() => controller({ vocabulary: loadWords(), mode: 'held', minutes: 1, ...change }));
  }
});
