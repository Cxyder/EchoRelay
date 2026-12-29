import { hear } from './model/words.mjs';
import { empty, reply } from './view/reply.mjs';

const routes = new Map([
  ['ProbeIntent', 'probe'], ['MeaningIntent', 'meaning'], ['WordIntent', 'word'], ['QuestionIntent', 'question'],
  ['AMAZON.HelpIntent', 'help'], ['AMAZON.FallbackIntent', 'fallback'],
  ['AMAZON.StopIntent', 'stop'], ['AMAZON.CancelIntent', 'stop'], ['AMAZON.NavigateHomeIntent', 'stop'],
]);

export function controller({ journal, vocabulary, mode, minutes, word, now = Date.now }) {
  if (!['passive', 'held'].includes(mode)) throw Error('TRIAL_MODE must be passive or held');
  // A 15-second control fits inside the documented follow-up window.
  if (minutes !== 15 / 60 && (!Number.isInteger(minutes) || minutes < 1 || minutes > 720)) {
    throw Error('TRIAL_MINUTES must be 0.25 or 1–720 whole minutes');
  }

  const target = vocabulary.word(word);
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
    const reading = ['word', 'meaning', 'question'].includes(kind) ? hear(request.intent, vocabulary) : null;
    const metadata = reading && { kind: reading.kind, id: reading.id };
    const trial = journal.record(envelope, now(), kind, metadata, { mode, minutes, display, wordId: target?.id });
    if (kind === 'launch') trial.word = target?.name;
    return reply(kind, trial, reading, display);
  };
}
