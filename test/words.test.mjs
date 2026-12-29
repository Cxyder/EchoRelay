import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadWords } from '../src/model/config.mjs';
import { interactionModel } from '../src/model/interaction.mjs';
import { Vocabulary, hear } from '../src/model/words.mjs';
import { rig } from './fixtures.mjs';

const words = loadWords();
const entity = (...ids) => ({
  resolutionsPerAuthority: [{ status: { code: 'ER_SUCCESS_MATCH' },
    values: ids.map(id => ({ value: { id } })) }],
});

test('Italian voice model is reproducible and has no naked SearchQuery utterances', () => {
  const model = JSON.parse(readFileSync(new URL('../skill/it-IT.json', import.meta.url)));
  assert.deepEqual(model, interactionModel(words));
  const { intents, types, invocationName } = model.interactionModel.languageModel;
  assert.equal(invocationName, 'pannello vocale');
  assert.ok(intents.find(i => i.name === 'ProbeIntent').samples.includes('qual è il codice del pannello'));
  assert.ok(types[0].values.find(i => i.id === 'diorama').name.synonyms.includes('dio ramo'));
  assert.ok(intents.find(i => i.name === 'QuestionIntent').samples.every(s => /\S+ \{frase\}$/.test(s)));
});

test('word mode preserves the exact slot and matches only whole dictionary aliases', () => {
  const raw = '  DIO   RAMO  ';
  assert.deepEqual(words.resolve({ value: raw }), {
    raw, kind: 'alias', name: 'diorama', id: 'diorama', entityMatched: false,
  });
  assert.equal(words.resolve({ value: 'Diorama' }).kind, 'literal');
  for (const value of ['dio', 'ramo', 'un dio ramo', 'diorami', 'dio ra mo', 'dio ramo antico']) {
    assert.equal(words.resolve({ value }).kind, 'unknown');
  }
  assert.equal(words.resolve({ value: '   ' }).kind, 'missing');
  assert.equal(words.resolve({ resolutions: entity('diorama') }).kind, 'missing');
});

test('ambiguous and conflicting resolutions are not silently accepted', () => {
  assert.equal(words.resolve({ value: 'dio ramo', resolutions: entity('panorama') }).kind, 'ambiguous');
  assert.equal(words.resolve({ value: 'x', resolutions: entity('diorama', 'panorama') }).kind, 'ambiguous');
  assert.equal(words.resolve({ value: 'x', resolutions: entity('nope') }).kind, 'unknown');
  assert.equal(words.resolve({ value: 'x', resolutions: entity('diorama') }).kind, 'entity');
  assert.equal(words.resolve({ value: 'dio ramo', resolutions: entity('diorama') }).entityMatched, true);
});

test('another name works without changing code, conflicting aliases fail at startup', () => {
  const custom = [{ id: 'castello', name: 'castello', aliases: ['cas tello'] }];
  assert.equal(new Vocabulary(custom).resolve({ value: 'cas tello' }).name, 'castello');
  assert.throws(() => new Vocabulary([...custom, { id: 'x', name: 'CAS TELLO', aliases: [] }]));
  assert.throws(() => new Vocabulary([...custom, { id: 'castello', name: 'altro', aliases: [] }]));
});

test('free speech is never rewritten, whether standalone or in context', () => {
  for (const value of ['dio ramo', 'voglio vedere il dio ramo']) {
    const heard = hear({ name: 'QuestionIntent', slots: { frase: { value } } }, words);
    assert.deepEqual(heard, { kind: 'free', raw: value });
  }
});

test('screen distinguishes source, proposed word, missing slot and free text', t => {
  const r = rig(t);
  r.send();
  const response = r.send('WordIntent', { slots: { termine: { value: 'dio ramo' } } });
  assert.match(JSON.stringify(response.directives), /dio ramo/);
  assert.match(response.outputSpeech.text, /diorama/);
  const none = r.send('WordIntent');
  assert.match(none.outputSpeech.text, /non ha passato/);
  const value = 'Frase di test <b> ' + '$' + '{localTime}';
  const display = r.send('QuestionIntent', { slots: { frase: { value } } });
  assert.doesNotMatch(JSON.stringify(display), /<b>|\$\{localTime\}/);
  const persisted = JSON.stringify(r.report());
  assert.doesNotMatch(persisted, /dio ramo|diorama|Frase di test|echo-alpha|user-alpha|session-alpha|message-1/);
  assert.deepEqual(r.report()[0].events.map(e => e.resolution), [null, 'alias', 'missing', 'free']);
});
