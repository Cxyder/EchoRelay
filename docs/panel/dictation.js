import { button, line, message } from './elements.js';

// Only offer an explicit, short dictation when the browser can enforce local
// processing and already has Italian available. Never fall back to a cloud API.
const recognitionType = () => window.SpeechRecognition || window.webkitSpeechRecognition;
let cleanup = () => {};
export function endDictation() { cleanup(); }

export function dictation(input) {
  endDictation();
  const host = line('dictation');
  host.hidden = true;
  const Speech = recognitionType();
  if (!Speech || !('processLocally' in Speech.prototype) || typeof Speech.available !== 'function') return host;
  const settings = {langs:['it-IT'],processLocally:true,quality:'dictation'};
  let live = null;
  let timer = 0;
  let closed = false;
  const feedback = message();
  const mic = button('Detta in italiano',()=>{
    if (live) { stop('Dettatura interrotta.');return; }
    if (closed || document.hidden || !input.isConnected) return;
    try {
      const session = new Speech();
      session.lang = 'it-IT';
      session.processLocally = true;
      if (session.processLocally !== true) throw Error();
      if ('quality' in session) session.quality = 'dictation';
      session.continuous = false;
      session.interimResults = false;
      live = session;
      const before = input.value;
      session.onresult = event => {
        if (closed || document.hidden || !input.isConnected || live !== session) return;
        const text = event.results?.[0]?.[0]?.transcript?.trim();
        if (!text || input.value !== before) {stop('Testo non modificato.');return;}
        const next = [before.trim(),text].filter(Boolean).join(' ');
        if (next.length > input.maxLength) {stop('Testo troppo lungo.');return;}
        input.value = next;
        input.dispatchEvent(new Event('input',{bubbles:true}));
        stop('Controlla il testo prima di salvarlo.');
      };
      session.onerror = e => {
        if (live !== session) return;
        const blocked = ['not-allowed','service-not-allowed','audio-capture'].includes(e.error);
        stop(blocked ? 'Il microfono non è accessibile. Usa la tastiera.' : 'Dettatura non riuscita.');
      };
      session.onend = () => {if (live === session) stop('Dettatura terminata.');};
      mic.textContent = 'Interrompi dettatura';
      feedback.textContent = 'Ascolto una frase, per un massimo di 15 secondi.';
      timer = setTimeout(()=>stop('Tempo concluso.'),15000);
      session.start();
    } catch {stop('Dettatura locale non disponibile.');}
  });
  function stop(text) {
    const current = live;
    live = null;
    clearTimeout(timer);
    if (current) {try {current.abort();} catch { /* Already ended. */ }}
    mic.textContent = 'Detta in italiano';
    feedback.textContent = text;
  }
  host.append(mic,feedback);
  Promise.resolve().then(()=>Speech.available(settings)).then(result=>{
    if (!closed && result === 'available') host.hidden = false;
  }).catch(()=>{ /* Unsupported or disallowed by this platform. */ });
  const visibility = () => {if (document.hidden && live) stop('Dettatura interrotta.');};
  document.addEventListener('visibilitychange',visibility);
  cleanup = () => {
    closed = true;
    document.removeEventListener('visibilitychange',visibility);
    stop('');
    cleanup = () => {};
  };
  return host;
}
