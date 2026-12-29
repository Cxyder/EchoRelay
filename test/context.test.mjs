import test from 'node:test';
import assert from 'node:assert/strict';
import { alternatives } from '../src/model/candidates.mjs';
import { headwords } from '../src/model/italian.mjs';
import { reviewer } from '../src/model/reviewer.mjs';
import { localChoice, digest, model } from '../src/model/local.mjs';
import { rig, hours, skill } from './fixtures.mjs';
import { summarize } from '../src/model/evidence.mjs';
import { configuration, loadWords } from '../src/model/config.mjs';
import { interactionModel } from '../src/model/interaction.mjs';
import { contextPrompt } from '../src/view/context.mjs';

const words = headwords('7\n/ Header\nmicroscopio/O\nfotovoltaico/p\ndiorama/R\nRoma/Q\npallacanestro\npizza/Q\ncanto/O');
const raw = 'come posso costruire un dio ramo per il mio plastico ferroviario';
const slots = { frase: { value: raw } };
const choose = async rows => rows.findIndex(text => text.includes('diorama'));
const review = reviewer({ words, choose });

test('context is opt-in and does not change manual or free controls', async t => {
  assert.equal(configuration({ ALEXA_SKILL_ID: skill }).localContext, false);
  assert.equal(configuration({ ALEXA_SKILL_ID: skill, RELAY_CONTEXT: '1' }).localContext, true);
  const a = rig(t);
  a.send();
  const off = await a.dispatch(a.message('ContextIntent', { slots }));
  assert.match(off.outputSpeech.text, /disattivato/);
  const b = rig(t, { reviewer: review });
  b.send();
  assert.match(b.send('QuestionIntent', { slots }).outputSpeech.text, /senza correzioni/);
  assert.match(b.send('WordIntent', { slots: { termine: { value: 'dio ramo' } } }).outputSpeech.text, /Variante/);
});

test('generic joins, single-letter errors and unchanged alternatives need no alias map', async () => {
  assert.deepEqual([...words], ['microscopio', 'fotovoltaico', 'diorama', 'pallacanestro', 'pizza', 'canto']);
  for (const [value, expected] of [
    [raw, 'diorama'], ['come funziona il micro scopio per vedere le cellule', 'microscopio'],
    ['quanto produce un pannello foto voltaico al giorno', 'fotovoltaico'],
    ['come si gioca a palla cane stro con gli amici', 'pallacanestro'],
    ['come si usa un microscopoi per ingrandire', 'microscopio'],
    ['come devo cuocere la pazza nel forno a legna', 'pizza'],
    ['voglio sentire il conto degli uccelli nel bosco', 'canto'],
  ]) {
    const choices = alternatives(value, words).choices;
    assert.ok(choices.some(c => c.word === expected));
  }
  assert.equal((await reviewer({ words, choose: async () => 0 }).review(raw)).kind, 'retained');
});

test('a change is local to the selected span and never crosses punctuation, digits or negation', async () => {
  for (const piece of ['micro, scopio', 'micro 42 scopio', 'Micro Scopio', 'micro non scopio']) {
    assert.equal(alternatives('ora usa il ' + piece + ' per le cellule', words).kind, 'no-candidate');
  }
  const input = 'non usare 15 ' + raw;
  assert.equal((await review.review(input)).text, input.replace('dio ramo', 'diorama'));
});

test('insufficient data, excessive length and valid input do not trigger inference', async () => {
  let calls = 0;
  const r = reviewer({ words, choose: () => { calls++; } });
  for (const [value, expected] of [['', 'missing'], ['cosa significa dio ramo', 'short'],
    ['a'.repeat(129), 'long'], ['lascio tutto come si trova', 'no-candidate'], ['ciao\nciao', 'invalid']]) {
    assert.equal((await r.review(value)).kind, expected);
  }
  assert.equal(calls, 0);
});

test('deadline, cancellation, model errors and concurrent requests always keep the original', async () => {
  const hung = reviewer({ words, choose: (_, signal) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(Error('aborted')), { once: true });
  }) });
  assert.equal((await hung.review(raw, { deadline: -1 })).kind, 'timeout');
  const running = hung.review(raw, { timeout: 15 });
  assert.equal((await hung.review(raw)).kind, 'busy');
  assert.equal((await running).kind, 'timeout');
  for (const value of [-1, 100, '1', null, false, 1.5, 'testo inventato']) {
    assert.deepEqual(await reviewer({ words, choose: () => value }).review(raw), { kind: 'invalid' });
  }
  const down = reviewer({ words, choose: async () => { throw Error('offline'); } });
  assert.deepEqual(await down.review(raw), { kind: 'unavailable' });
});

test('local HTTP client pins its endpoint, checks model identity and accepts an index only', async () => {
  const rows = [raw, raw.replace('dio ramo','diorama')];
  let calls = 0;
  const transport = (content, hash = digest) => async (url, opts) => {
    assert.equal(opts.redirect, 'error');
    if (url === 'http://ollama:11434/api/tags') return Response.json({ models: [{ name: model, digest: hash }] });
    calls++;
    assert.equal(url, 'http://ollama:11434/api/chat');
    const body = JSON.parse(opts.body);
    assert.deepEqual(body.format.properties.scelta.enum, [0, 1]);
    assert.equal(body.stream, false);
    assert.equal(body.think, false);
    assert.equal(body.messages.length, 2);
    assert.equal(body.messages[1].content, '0 ' + rows[0] + '\n1 ' + rows[1]);
    assert.doesNotMatch(body.messages[0].content, /diorama|dio ramo/i);
    assert.equal(body.tools, undefined);
    return Response.json({ model, done: true, done_reason: 'stop', message: { role: 'assistant', content } });
  };
  await assert.rejects(localChoice(transport('{"scelta":1}', 'not-pinned'))(rows));
  assert.equal(calls, 0);
  assert.equal(await localChoice(transport('{"scelta":1}'))(rows), 1);
  for (const content of ['no', '{}', '{"scelta":2}', '{"scelta":"1"}', '{"scelta":1,"text":"no"}']) {
    assert.equal(await localChoice(transport(content))(rows), null);
  }
});

test('routing evidence survives asynchronous review without storing a sentence', async t => {
  const r = rig(t, { reviewer: review });
  const { token, document } = r.send().directives[0];
  assert.match(JSON.stringify(document), /come posso osservare le cellule/);
  r.advance(hours(8));
  const msg = r.message('ContextIntent', { slots, token });
  const answer = await r.dispatch(msg);
  assert.match(answer.outputSpeech.text, /Forse intendevi diorama/);
  assert.match(JSON.stringify(answer.directives), /dio ramo[\s\S]+PROPOSTA LOCALE[\s\S]+diorama/);
  const [trial] = r.report();
  assert.equal(trial.events[1].resolution, 'suggested');
  assert.doesNotMatch(JSON.stringify(trial), /diorama|dio ramo|plastico/);
  assert.deepEqual(await r.dispatch(msg), {});
  r.note(trial.id, 'visible', 'bare', trial.code);
  const result = summarize(r.report()[0]);
  assert.equal(result.outcome, 'corroborated-at-checkpoint');
  assert.equal(result.prompt, 'context');
  assert.equal(result.contextResult, 'suggested');
  assert.equal(result.wordComparison, null);
  assert.equal(result.wordResolution, null);
  assert.equal(result.delaySeconds, 28800);
  assert.equal(result.events.length, 2);
});

test('new sessions, duplicates and free utterances cannot silently call the model', async t => {
  let count = 0;
  const r = rig(t, { reviewer: reviewer({ words, choose: () => { count++; return 0; } }) });
  await r.dispatch(r.message('ContextIntent', { slots }));
  r.send();
  const wrong = await r.dispatch(r.message('ContextIntent', { session: 'other', fresh: true, slots }));
  assert.doesNotMatch(wrong.outputSpeech.text, /Codice del pannello/);
  const msg = r.message('ContextIntent', { slots });
  const first = r.dispatch(msg);
  assert.deepEqual(await r.dispatch(msg), {});
  await first;
  r.send('QuestionIntent', { slots });
  assert.equal(count, 1);
});

test('expired HTTP budget is visible on the panel without hiding a successful delivery', async t => {
  const r = rig(t, { reviewer: review });
  r.send();
  r.advance(hours(8));
  const response = await r.dispatch(r.message('ContextIntent', { slots }), { deadline: 0 });
  assert.match(response.outputSpeech.text, /Tempo scaduto/);
  const [trial] = r.report();
  r.note(trial.id, 'visible', 'bare', trial.code);
  const result = summarize(r.report()[0]);
  assert.equal(result.contextResult, 'timeout');
  assert.equal(result.outcome, 'corroborated-at-checkpoint');
});

test('the spoken example supplies enough words after Alexa removes the carrier phrase', () => {
  const language = interactionModel(loadWords()).interactionModel.languageModel;
  const intent = language.intents.find(choice => choice.name === 'ContextIntent');
  assert.deepEqual(intent.slots, [{ name: 'frase', type: 'AMAZON.SearchQuery' }]);
  assert.ok(intent.samples.includes('secondo te {frase}'));
  assert.ok(intent.samples.every(sample => /^.+ \{frase\}$/.test(sample)));
  for (const prefix of ['come', 'perché', 'quanto', 'quando', 'dove']) assert.ok(intent.samples.includes(prefix + ' {frase}'));
  const question = contextPrompt.split('Alexa, come ')[1];
  assert.ok(question);
  assert.notEqual(alternatives(question, words).kind, 'short');
});

test('different clocks cannot let slow processing inflate a silence measurement', async t => {
  let r;
  const slow = reviewer({ words, choose: () => { r.advance(5000); return 1; } });
  r = rig(t, { minutes: 0.25, reviewer: slow });
  r.send();
  r.advance(12000);
  await r.dispatch(r.message('ContextIntent', { slots }));
  const [rec] = r.report();
  assert.equal(summarize(rec).delaySeconds, 12);
  assert.ok(summarize(rec).barriers.includes('early'));
});

test('suggested replacements remain advisory on voice-only hardware', async t => {
  const r = rig(t, { reviewer: review, display: false });
  r.send();
  const response = await r.dispatch(r.message('ContextIntent', { slots }));
  assert.match(response.outputSpeech.text, /Forse intendevi/);
  assert.equal(response.directives, undefined);
  assert.equal(response.shouldEndSession, true);
});
