import { describeContext } from './context.mjs';
import { panel } from './panel.mjs';

const digits = ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove'];

function say(kind, trial, reading) {
  if (kind === 'launch') return 'Prova avviata. Al termine, pronuncia la domanda sullo schermo.';
  if (kind === 'context' && !trial.same) return describeContext(reading);
  if (['probe', 'meaning', 'context'].includes(kind) && trial.same) {
    const code = [...trial.code].map(digit => digits[Number(digit)]).join(', ');
    const detail = kind === 'context' ? describeContext(reading) : reading && say('word', trial, reading);
    return 'Codice del pannello. ' + code + '.' + (detail ? ' ' + detail : '');
  }
  if (['probe', 'meaning'].includes(kind)) return 'La domanda è arrivata in una sessione diversa. Apri pannello vocale per una nuova prova.';
  if (reading?.kind === 'ambiguous') return 'Più risultati. Non ho scelto una parola.';
  if (reading?.kind === 'missing') return 'Alexa non ha passato le parole alla skill.';
  if (reading?.kind === 'free') return 'Frase ricevuta senza correzioni.';
  if (reading?.kind === 'unknown') return 'Parola fuori dal dizionario.';
  if (reading?.name) {
    const intro = { alias: 'Variante riconosciuta. ', literal: 'Parola riconosciuta. ', entity: 'Alexa suggerisce. ' };
    return intro[reading.kind] + reading.name + '.';
  }
  if (kind === 'help' && trial.localContext) return 'Prova a dire, Alexa, come posso osservare le cellule al microscopio?';
  if (kind === 'help') return 'Chiedi qual è il codice del pannello. Per il dizionario, di’ prova parola diorama.';
  return 'Non ho riconosciuto il comando. Prova con codice del pannello.';
}

export const empty = () => ({ version: '1.0', response: {} });

export function reply(kind, trial, reading, display) {
  if (kind === 'end' || trial.duplicate) return empty();
  if (kind === 'stop') return { version: '1.0', response: { shouldEndSession: true } };
  const response = {
    outputSpeech: { type: 'PlainText', text: say(kind, trial, reading) },
  };
  if (display) {
    response.directives = [panel({ id: '—', ...trial }, kind, reading)];
    // Omit shouldEndSession. Alexa may allow wake-word follow-ups with the mic closed.
  } else {
    response.shouldEndSession = true;
  }
  return { version: '1.0', response };
}
