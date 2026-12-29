import { contextPrompt, describeContext } from './context.mjs';
import { formatMinutes } from './interval.mjs';

// Device-native APL. Nothing on a timer calls the server.
const paper = '#F2F4F1';
const ink = '#0F191D';
const muted = '#B1C1C3';
const mint = '#85E0BF';
const amber = '#FFCE85';
const blue = '#A5C9FF';
const stroke = '#34464C';
const box = (items, options = {}) => ({ type: 'Container', items, ...options });
const text = (value, size, options = {}) => ({
  type: 'Text', text: value, fontFamily: 'Amazon Ember Display, sans-serif', fontSize: size + 'vh', color: paper,
  maxLines: 1, textAlignVertical: 'center', ...options,
});
const line = () => ({ type: 'Frame', height: '1dp', width: '100%', backgroundColor: stroke });
const gap = () => ({ type: 'Frame', grow: 1, height: 0, width: 0 });
const row = (items, options) => box(items, {
  width: '100%', direction: 'row', alignItems: 'center', ...options,
});

const elapsedText = "$" + "{Time.format('HH:mm:ss', elapsedTime)}";

export function duration(ms) {
  const secs = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60]
    .map(v => String(v).padStart(2, '0')).join(':');
}

function mark(color) {
  return box([2.6, 4.8, 6.4, 3.8, 2].map((h, i) => ({
    type: 'Frame', backgroundColor: color, width: '0.72vh', height: h + 'vh',
    borderRadius: '0.36vh', spacing: i ? '0.55vh' : 0,
  })), { direction: 'row', width: '6.5vh', alignItems: 'center' });
}

function heading(ref, highlight) {
  return row([mark(highlight), text('EchoRelay', 4.3, { fontWeight: 'bold', spacing: '1.6vh' }),
    gap(), text('PROVA   ' + ref.toUpperCase(), 3.2, { color: muted, fontWeight: 'medium' })],
  { height: '13vh' });
}

function track(target, highlight) {
  // 24 segments fill with local time. No handleTick, SendEvent or synthetic taps.
  return row(Array.from({ length: 24 }, (_, i) => ({
    type: 'Frame', height: '1.1vh', grow: 1, width: 0, spacing: i ? '0.52vw' : 0,
    backgroundColor: "$" + "{elapsedTime >= " + Math.floor((i + 1) * target / 24) +
      " ? '" + highlight + "' : '" + stroke + "'}",
  })), { height: '5vh' });
}

function running(trial, highlight) {
  const target = trial.minutes * 60_000;
  const label = trial.mode === 'held' ? 'B   ·   Attesa estesa' : 'A   ·   Attesa passiva';
  const ask = "$" + "{elapsedTime >= " + target + " ? 'ORA PRONUNCIA' : 'ALLA FINE PRONUNCIA'}";
  const prompt = trial.localContext ? contextPrompt : trial.word ? 'Alexa, cosa significa ' + plain(trial.word) + '?' : 'Alexa, qual è il codice del pannello?';
  return [
    gap(),
    row([text('TEMPO DAL CARICAMENTO', 3.1, { color: highlight, fontWeight: 'bold' }),
      gap(), text('Obiettivo   ' + formatMinutes(trial.minutes), 3.4, { color: muted })]),
    text(elapsedText, 18.5, { id: 'clock', width: '100%', height: '24vh', fontWeight: 'bold' }),
    track(target, highlight),
    text(label, 3.5, { color: muted, height: '7vh' }),
    gap(),
    line(),
    box([
      text(ask, 2.9, { color: highlight, fontWeight: 'bold' }),
      text(prompt, prompt.length > 49 ? 4.2 : 5.3, { width: '100%', spacing: '0.8vh', maxLines: 2 }),
    ], { height: '22vh', justifyContent: 'center' }),
  ];
}

const diagnosis = {
  literal: 'Parola nel dizionario',
  alias: 'Variante riconosciuta',
  entity: 'Associazione proposta da Alexa',
  ambiguous: 'Più risultati. Nessuna correzione.',
  unknown: 'Parola assente dal dizionario',
  missing: 'Valore non disponibile',
  free: 'Prova libera. Nessuna correzione.',
};

// Quote untrusted slot values as plain APL text, never as a data-binding expression.
function plain(value, limit = 76) {
  const safe = value.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim()
    .replace(/[^\p{L}\p{M}\p{N} .,;:!?'"’()/-]/gu, '·');
  const letters = Array.from(safe);
  return (letters.length > limit ? letters.slice(0, limit - 1).join('') + '…' : safe) || '—';
}

function comparison(trial, reading) {
  const suggested = reading.kind === 'suggested';
  const original = plain(reading.raw, 128);
  const proposed = suggested ? plain(reading.text, 140) : describeContext(reading);
  const size = value => value.length > 103 ? 3.65 : value.length > 65 ? 4.1 : 4.8;
  const phrase = (value, strong) => text(value, size(value), {
    width: '100%', maxLines: 3, height: '18vh', color: strong ? paper : muted,
    fontWeight: strong ? 'bold' : 'normal',
  });
  return [
    gap(),
    text('RICEVUTO DA ALEXA', 2.9, { color: blue, fontWeight: 'bold' }),
    phrase(original, false),
    gap(),
    text(suggested ? 'PROPOSTA LOCALE' : 'ESITO', 2.9, { color: suggested ? mint : blue, fontWeight: 'bold' }),
    phrase(proposed, true),
    gap(), line(),
    row([text(trial.same ? 'Codice del pannello' : 'Sessione diversa', 3.7, { color: muted }),
      gap(), text(trial.same ? trial.code : '—', 8, { fontWeight: 'bold' })], { height: '15vh' }),
  ];
}

function result(trial, kind, reading, highlight) {
  if (kind === 'context') return comparison(trial, reading);
  const matched = kind === 'probe' && trial.same;
  if (kind === 'meaning' && trial.same) {
    const value = plain(reading.raw);
    return [
      gap(), text('TESTO RICEVUTO DA ALEXA', 3.1, { color: highlight, fontWeight: 'bold' }),
      text(value, value.length > 23 ? 5.2 : 8.6, { width: '100%', height: '22vh', maxLines: 3, fontWeight: 'bold' }),
      text(diagnosis[reading.kind] + (reading.name ? '   ·   ' + plain(reading.name) : ''), 3.8, {
        width: '100%', maxLines: 2, color: muted,
      }),
      gap(), line(),
      row([box([text('CODICE DEL PANNELLO', 2.9, { color: highlight, fontWeight: 'bold' }),
        text('Stessa sessione   ·   ' + duration(trial.elapsed), 3.8, { spacing: '1vh' })]),
        gap(), text(trial.code, 9.2, { fontWeight: 'bold' })], { height: '22vh' }),
    ];
  }
  const message = matched ? 'CODICE DEL PANNELLO' :
    (reading ? 'TESTO RICEVUTO DA ALEXA' : 'PANNELLO VOCALE');
  const value = matched ? trial.code : (reading ? plain(reading.raw) :
    (kind === 'help' ? 'Prova una parola' : kind === 'fallback' ? 'Frase non riconosciuta' : 'Nuova sessione'));
  const detail = matched ? 'Stessa sessione   ·   ' + duration(trial.elapsed) + ' dal lancio' :
    (reading ? diagnosis[reading.kind] : 'Per misurare il silenzio, avvia una nuova prova.');
  const prompt = matched ? 'Annota il codice e verifica il registro.' :
    (reading?.name ? 'Parola associata   ·   ' + plain(reading.name) : 'Alexa, prova parola diorama');
  return [
    gap(), text(message, 3.1, { color: highlight, fontWeight: 'bold' }),
    text(value, matched ? 20 : (value.length > 24 ? 5.4 : 8.6), {
      id: 'result', width: '100%', height: '26vh', maxLines: 3, fontWeight: 'bold',
    }),
    text(detail, 3.8, { color: muted, width: '100%', maxLines: 2 }), gap(), line(),
    text(prompt, prompt.length > 42 ? 3.8 : 4.8, { height: '22vh', width: '100%', maxLines: 2 }),
  ];
}

export function panel(trial, kind, reading) {
  const launch = kind === 'launch';
  const highlight = reading ? blue : (trial.mode === 'held' ? amber : mint);
  const windowMs = (trial.minutes + 15) * 60_000;
  const document = {
    type: 'APL', version: '1.7', theme: 'dark',
    mainTemplate: {
      parameters: ['payload'],
      items: [{
        type: 'Frame', width: '100vw', height: '100vh', backgroundColor: ink,
        item: box([heading(trial.id, highlight), line(),
          ...(launch ? running(trial, highlight) : result(trial, kind, reading, highlight))], {
          width: '100%', height: '100%', paddingLeft: '6vw', paddingRight: '6vw',
          paddingTop: '3vh', paddingBottom: '3vh',
        }),
      }],
    },
  };
  if (launch) {
    document.settings = { idleTimeout: windowMs };
    if (trial.mode === 'held') {
      // One bounded APL command. A device may ignore it. No voice keepalive.
      document.onMount = [{
        type: 'Sequential', sequencer: 'trialWindow', screenLock: true,
        commands: [{ type: 'Idle', delay: windowMs }],
      }];
    }
  }
  return {
    type: 'Alexa.Presentation.APL.RenderDocument',
    token: (launch ? 'trial-' : 'result-') + trial.id, document, datasources: {},
  };
}
