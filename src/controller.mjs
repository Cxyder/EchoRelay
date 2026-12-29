import { hear } from './model/words.mjs';
import { empty, reply } from './view/reply.mjs';

const routes = new Map([
  ['ProbeIntent', 'probe'], ['WordIntent', 'word'], ['QuestionIntent', 'question'],
  ['AMAZON.HelpIntent', 'help'], ['AMAZON.FallbackIntent', 'fallback'],
  ['AMAZON.StopIntent', 'stop'], ['AMAZON.CancelIntent', 'stop'], ['AMAZON.NavigateHomeIntent', 'stop'],
]);

export function controller({ journal, vocabulary, mode, minutes, now = Date.now }) {
  if (!['passive', 'held'].includes(mode)) throw Error('TRIAL_MODE must be passive or held');
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 720) throw Error('TRIAL_MINUTES must be 1–720');

  return envelope => {
    const { request, context } = envelope;
    let kind;
    switch (request.type) {
      case 'LaunchRequest': kind = 'launch'; break;
      case 'IntentRequest': kind = routes.get(request.intent?.name) ?? 'fallback'; break;
      case 'SessionEndedRequest': kind = 'end'; break;
      default: return empty();
    }
    const display = Boolean(context.System.device.supportedInterfaces?.['Alexa.Presentation.APL']);
    const reading = ['word', 'question'].includes(kind) ? hear(request.intent, vocabulary) : null;
    const trial = journal.record(envelope, now(), kind, reading?.kind, { mode, minutes, display });
    return reply(kind, trial, reading, display);
  };
}
