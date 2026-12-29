// An isolated controller exercise. No listener, device, timer, service or credentials.
import { controller } from '../src/controller.mjs';
import { loadWords } from '../src/model/config.mjs';
import { openJournal } from '../src/model/journal.mjs';
import { summarize } from '../src/model/evidence.mjs';

console.log('SIMULAZIONE · nessun Echo o servizio Alexa · tempo virtuale');
const journal = openJournal(':memory:');
let clock = Date.parse('2026-01-01T10:00:00Z');
const control = controller({ journal, vocabulary: loadWords(), mode: 'passive', minutes: 480, now: () => clock });
let count = 0;
const user = { userId: 'demo' };
const application = { applicationId: 'simulation' };
const device = { deviceId: 'virtual', supportedInterfaces: { 'Alexa.Presentation.APL': {} } };
function send(request, token) {
  return control({
    context: { System: { device, user, application }, 'Alexa.Presentation.APL': { token } },
    session: { sessionId: 'simulated', application, user, new: request.type === 'LaunchRequest' },
    request: { ...request, requestId: 'demo-' + ++count, timestamp: new Date(clock).toISOString() },
  }).response;
}
const opened = send({ type: 'LaunchRequest' });
console.log(opened.outputSpeech.text);
clock += 8 * 60 * 60 * 1000;
const probe = send({ type: 'IntentRequest', intent: { name: 'ProbeIntent' } }, opened.directives[0].token);
console.log('+8 h virtuali · ' + probe.outputSpeech.text);
for (const [name, key] of [['WordIntent', 'termine'], ['QuestionIntent', 'frase']]) {
  const result = send({ type: 'IntentRequest', intent: { name, slots: { [key]: { value: 'dio ramo' } } } });
  console.log(name + ' · dio ramo · ' + result.outputSpeech.text);
}
const [sample] = journal.list(clock).map(summarize);
console.log(JSON.stringify(sample, null, 2));
journal.close();
