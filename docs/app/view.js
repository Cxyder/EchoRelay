import { duration } from './state.js';

export const el = id => document.getElementById(id);
export function say(id, text) {
  if (el(id).textContent !== text) el(id).textContent = text;
}

const titles = {
  detail: 'Widget', options: 'Impostazioni', minutes: 'Timer visivo', report: 'Prova dello schermo', confirm: 'Rimuovere i dati?',
};
let previous;
export function openSheet(name) {
  if (name === 'report') {
    clearTimeout(toast);
    el('toast').hidden = true;
  }
  if (el('overlay').hidden) previous = document.activeElement;
  for (const id of Object.keys(titles)) el(id).hidden = id !== name;
  say('heading', titles[name]);
  el('overlay').hidden = false;
  document.body.classList.add('modal');
  el('sheet').scrollTop = 0;
  el('sheet').focus();
  el('panel').setAttribute('inert', '');
  el('panel').setAttribute('aria-hidden', 'true');
}

export function closeSheet() {
  el('sheet').dispatchEvent(new Event('panel-close'));
  el('overlay').hidden = true;
  el('panel').removeAttribute('aria-hidden');
  el('panel').removeAttribute('inert');
  document.body.classList.remove('modal');
  if (previous && previous.offsetWidth) previous.focus({preventScroll:true});
  else el('settings').focus({preventScroll:true});
}

el('close').onclick = closeSheet;
el('overlay').onclick = event => { if (event.target === el('overlay')) closeSheet(); };
document.addEventListener('keydown', event => {
  if (el('overlay').hidden) return;
  if (event.key === 'Escape') closeSheet();
  if (event.key !== 'Tab') return;
  const items = Array.from(el('sheet').querySelectorAll('button:enabled, a[href], input:enabled, textarea:enabled, select:enabled, summary')).filter(node => node.offsetWidth);
  const first = items[0], last = items[items.length - 1];
  if (event.shiftKey && [first, el('sheet')].includes(document.activeElement)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

let toast;
export function notice(text) {
  clearTimeout(toast);
  say('toast', text);
  el('toast').hidden = false;
  toast = setTimeout(() => { el('toast').hidden = true; }, 4000);
}

const labels = {
  loading: ['Salvataggio…', 'Il browser sta scaricando i file del pannello.'],
  ready: ['Copia offline pronta', 'File verificati nel browser. Riapri lo stesso indirizzo per usarli. Il sistema può eliminarli per liberare spazio.'],
  unavailable: ['Solo online', 'Il browser non offre il salvataggio dei file offline. Per riaprire il pannello serve la rete.'],
  partial: ['Copia da verificare', 'Il browser non ha confermato tutti i file. Riprova con una connessione attiva.'],
  absent: ['Solo online', 'Avvia il pannello per provare a salvare i file nel browser.'],
};
export function showStorage(active, saved, mode) {
  el('welcome').hidden = active;
  el('tools').hidden = !active;
  say('storage-label', labels[mode][0]);
  say('cache-info', labels[mode][1]);
  say('state-info', !active ? '' : saved
    ? 'Timer e prova dello schermo sono salvati in questo browser.'
    : 'Il browser non conserva timer e prova alla chiusura.');
  el('remove').hidden = !active && mode !== 'ready';
  el('remove').disabled = mode === 'loading';
  el('retry').hidden = !active || !['partial', 'absent'].includes(mode);
}

export function showContinuous({enabled,durable,phase,since}, trialRunning, screen) {
  const running = enabled && !trialRunning;
  const retry = phase === 'blocked' || phase === 'paused' || phase === 'away';
  const toggle = el('keep-silk');
  toggle.disabled = trialRunning;
  toggle.setAttribute('aria-checked',String(enabled));
  el('silk-unsaved').hidden = durable;
  el('wake-setting').hidden = running;
  el('silk-resume').hidden = !running || !retry;
  el('silk-quick').hidden = !running;
  el('trial').hidden = running;
  el('silk-quick').classList.toggle('retry',retry);
  el('silk-status').classList.toggle('retry',retry);
  const started = phase === 'playing';
  say('silk-quick-label',retry ? 'Riprendi Silk' : started ? 'Silk attivo' : 'Avvio Silk…');
  el('silk-quick').title = retry ? 'Riprendi Silk' : 'Impostazioni di Silk';
  let message = '';
  if (trialRunning) message = 'Disponibile al termine della prova in corso.';
  else if (phase === 'away') message = 'In pausa finché il pannello resta nascosto.';
  else if (phase === 'starting') message = 'Avvio della traccia…';
  else if (phase === 'blocked') message = 'Avvio bloccato. Tocca Riprendi Silk per riprovare.';
  else if (phase === 'paused') message = 'Riproduzione interrotta. Tocca Riprendi Silk.';
  else if (started) {
    const status = screen === 'on' ? 'Schermo acceso.' : screen === 'pending'
      ? 'Richiesta schermo in corso.' : 'Schermo gestito dal dispositivo.';
    message = 'Traccia attiva dalle ' + hour(since) + '. ' + status;
  }
  say('silk-status',message);
}

const verdicts = {
  hidden: 'Il browser ha nascosto la pagina.',
  gap: 'Oltre 30 secondi senza aggiornamenti.',
  clock: 'L’orologio è tornato indietro.',
  reload: 'La pagina è stata riaperta.',
  stop: 'Prova interrotta da te.',
  complete: 'Nessuna interruzione rilevata.',
  freeze: 'Il browser ha sospeso la pagina.',
  blocked: 'Il browser non ha avviato la traccia silenziosa.',
  media: 'La traccia si è fermata prima della fine.',
  '': 'Prova in corso.',
};
const locks = {
  on:'Blocco schermo attivo',off:'Schermo automatico',lost:'Blocco rilasciato',mixed:'Blocco cambiato',
  unknown:'Stato schermo sconosciuto',unsupported:'Blocco non disponibile',
};
function trialSummary(t) {
  const target = t.minutes === 480 ? '8 ore' : t.minutes === 60 ? '1 ora' : '15 min';
  return (t.silk ? 'Silk · ' : '') + target + ' · ' + locks[t.wake] + (t.touched ? ' · Interazione rilevata' : '');
}
export function showHistory(trials = []) {
  const past = el('past');
  past.replaceChildren();
  if (!trials.length) return;
  const heading = document.createElement('h3');
  heading.textContent = 'Prove precedenti';
  past.append(heading);
  for (const t of trials) {
    const row = document.createElement('p');
    const date = new Date(t.start).toLocaleDateString('it-IT',{day:'numeric', month:'short'});
    row.textContent = date + ' ' + hour(t.start) + ' · ' + duration(t.last - t.start) +
      ' su ' + trialSummary(t) + '. ' + verdicts[t.reason];
    past.append(row);
  }
}
function showTrial(trial) {
  const running = trial && !trial.reason;
  const time = trial ? duration(trial.last - trial.start) : '00:00:00';
  say('trial-label', running ? (trial.silk ? 'Silk · ' : '') + time : trial ? 'Esito prova' : 'Prova schermo');
  el('trial').classList.toggle('silk-active', Boolean(running && trial.silk));
  if (el('report').hidden) return;
  el('reading').hidden = !trial;
  el('trial-choices').hidden = Boolean(running);
  el('silk-trial').hidden = Boolean(running);
  el('trial-actions').classList.toggle('running',Boolean(running));
  say('elapsed', time);
  say('verdict', trial ? verdicts[trial.reason] : '');
  say('details', trial
    ? trialSummary(trial) + '. Inizio ' + hour(trial.start) + '. Ultimo riscontro ' + new Date(trial.last).toTimeString().slice(0,8) + '.'
    : '');
  say('start-trial', running ? (trial.silk ? 'Ferma prova e traccia' : 'Interrompi prova') : 'Prova normale');
}

const date = new Intl.DateTimeFormat('it-IT', { weekday: 'long', month: 'long', day: 'numeric' });
const hour = ms => new Date(ms).toTimeString().slice(0, 5);
export function paint({ deadline, trial }, now) {
  const timer = deadline ? duration(Math.max(0, deadline - now) + 999, false) : '';
  const expired = deadline > 0 && deadline <= now;
  const seconds = el('panel').classList.contains('seconds');
  const clock = timer || (seconds ? new Date(now).toTimeString().slice(0,8) : hour(now));
  say('clock', clock);
  if (!deadline) el('clock').dateTime = clock;
  else el('clock').removeAttribute('datetime');
  el('clock').classList.toggle('long', clock.length > 5);
  el('clock').classList.toggle('done', expired);
  say('date', deadline ? (expired ? 'Tempo scaduto' : 'Timer') + ' · ' + hour(now) : date.format(now));
  say('timer-label', deadline ? 'Azzera' : 'Timer');
  showTrial(trial);
}
