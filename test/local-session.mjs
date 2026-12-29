// Opt-in local integration check. Run from the repository root after sh relay.sh local.
// docker compose run --rm --no-deps -T relay node --input-type=module < test/local-session.mjs
// All inputs are synthetic. No network listener, user data or real passage of time.
import assert from 'node:assert/strict';
import { localReviewer } from './src/model/local.mjs';
import { controller } from './src/controller.mjs';
import { openJournal } from './src/model/journal.mjs';
import { loadWords } from './src/model/config.mjs';
import { summarize } from './src/model/evidence.mjs';
import { contextPrompt } from './src/view/context.mjs';

const examples = [
  ["posso cambiare la lampadina del lamp adario in cucina","lampadario"],
  ["quanto dura la carica del tele fono in viaggio","telefono"],
  ["mi spieghi cosa sono i raggi ultra violetti","ultravioletti"],
  ["vorrei provare il para cadute in tandem","paracadute"],
  ["dove trovo una ricetta per gli spaghetti alla carbo nara","carbonara"],
  ["il volume è basso quando parlo al micro fono","microfono"],
  ["devo raggiungere la stazione con il mio mono pattino","monopattino"],
  ["in che modo si può risparmiare e ner gia elettrica","energia"],
  ["come faccio a stampare un foglio dal por tattile","portatile"],
  ["voglio un consiglio per dipingere un vaso da fiori",null],
  ["un amico si chiama Piero e vive a Como",null],
  ["come funziona il filo di ferro in una scultura",null],
  ["la mamma ha messo il latte nel frigo",null],
  ["sto scrivendo un articolo sulla prima guerra mondiale",null],
  ["come faccio a caricare le foto dello scorso anno",null],
  ["ho preso un paio di occhiali da sole",null],
  ["perché il sole sembra più grande al tramonto",null],
  ["il pacco deve arrivare entro le 16 di venerdì",null],
];
const reviewer = localReviewer();
const journal = openJournal(':memory:');
let clock = Date.now();
const ctrl = controller({ reviewer, journal, minutes: 0.25, mode: 'passive', vocabulary: loadWords(), now: () => clock });
const user = { userId: 'synthetic' };
const application = { applicationId: 'simulation' };
const device = { deviceId: 'mock', supportedInterfaces: { 'Alexa.Presentation.APL': {} } };
let id = 0;
const results = { corrected: 0, missed: 0, unexpected: 0, retained: 0, incomplete: 0 };
for (const [raw, target] of examples) {
  const sessionId = 'sample-' + ++id;
  const envelope = (type, token) => ({
    context: { System: { user, application, device }, 'Alexa.Presentation.APL': { token } },
    session: { user, application, sessionId, new: type === 'LaunchRequest' },
    request: { requestId: type + id, type, ...(type === 'IntentRequest' ? {
      intent: { name: 'ContextIntent', slots: { frase: { value: raw } } },
    } : {}) },
  });
  const launched = await ctrl(envelope('LaunchRequest'));
  assert.ok(JSON.stringify(launched).includes(contextPrompt));
  clock += 15100;
  const at = performance.now();
  const reply = await ctrl(envelope('IntentRequest', launched.response.directives[0].token), { deadline: at + 6200 });
  const ms = Math.round(performance.now() - at);
  const [rec] = journal.list(clock);
  assert.ok(!JSON.stringify(rec).includes(raw));
  const summary = summarize(rec);
  const spoken = reply.response.outputSpeech.text;
  assert.equal(summary.outcome, 'unconfirmed');
  assert.equal(summary.firstRequest, 'context');
  assert.equal(summary.delaySeconds, 15);
  assert.equal(summary.sameSession, true);
  assert.equal(summary.document, 'match');
  assert.match(spoken, /Codice del pannello/);
  const state = summary.contextResult;
  const expected = target && state === 'suggested' && spoken.endsWith('intendevi ' + target + '?');
  let score;
  if (state === 'suggested') score = expected ? 'corrected' : 'unexpected';
  else if (['retained', 'no-candidate', 'short'].includes(state)) score = target ? 'missed' : 'retained';
  else score = 'incomplete';
  results[score]++;
  console.log('SESSION', score, ms + 'ms', state, raw, spoken.split('. ').slice(2).join('. '));
  clock += 100;
}
journal.close();
console.log('SESSION_TOTAL', JSON.stringify(results));
if (results.incomplete) process.exitCode = 1;
