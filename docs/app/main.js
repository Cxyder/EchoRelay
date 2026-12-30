import { foregroundAudio } from './silk.js';
import { boundedUpdate } from './update.js';
import { dashboard } from '../panel/controller.js';
import { localData, observe, start, recordLock } from './state.js';
import { closeSheet, el, notice, openSheet, paint, say, showStorage, showHistory } from './view.js';
import { fullscreen, installation, screenLock } from './device.js';
import { dataKey, forgetOffline, offline } from './offline.js';

const silk = foregroundAudio(reason => tick(reason));
const record = localData(dataKey);
const board = dashboard(dataKey + '/personal/');
const empty = () => ({ deadline: 0, trial: null });
let state = record.read();
let active = Boolean(state);
let saved = active;
let mode = 'absent';
let revision = 0;
let lastSaved = 0;
if (!state) state = empty();

function save() {
  if (!active) return;
  saved = record.save(state);
  lastSaved = Date.now();
  showStorage(active, saved, mode);
}

async function refresh(copy = false) {
  const request = ++revision;
  if (copy) {
    mode = 'loading';
    showStorage(active, saved, mode);
  }
  const result = await offline(copy);
  if (request !== revision) return;
  mode = result;
  showStorage(active, saved, mode);
}

function launch() {
  if (active) return;
  active = true;
  board.show(true);
  save();
  refresh(true);
  el('timer').focus({preventScroll:true});
}

const install = installation((status, offer) => {
  say('install-info', status);
  el('install').hidden = !offer;
  el('offer').hidden = !offer;
});
let wakeState = 'unknown';
const wake = screenLock(({ capable, wanted, pending, held, text }) => {
  if (!pending) {
    wakeState = !capable ? 'unsupported' : held ? 'on' : 'off';
    const trial = recordLock(state.trial,wakeState);
    if (trial !== state.trial) {state.trial = trial;save();}
  }
  el('wake-trial').hidden = !capable;
  el('wake-trial').disabled = pending;
  el('wake-trial').setAttribute('aria-pressed',String(wanted));
  el('start-trial').disabled = pending && !(state.trial && !state.trial.reason);
  el('silk-trial').disabled = pending;
  say('wake-trial',wanted ? 'Rilascia schermo' : 'Tieni acceso');
  if (text) say('trial-lock',text);
  el('wake').hidden = !capable;
  el('wake').disabled = pending;
  el('wake').setAttribute('aria-pressed', String(wanted));
  say('wake', wanted ? 'Lascia spegnere lo schermo' : 'Tieni acceso');
  if (text) say('awake-info', text);
});

fullscreen(el('full'), notice);
el('start').onclick = launch;
el('start').disabled = false;
el('settings').onclick = el('storage').onclick = () => {
  openSheet('options');
  if (mode !== 'loading') refresh();
};
el('install').onclick = el('offer').onclick = () => {
  if (!active) launch();
  openSheet('options');
  install();
};
el('retry').onclick = () => refresh(true);
el('update').onclick = async () => {
  if (state.trial && !state.trial.reason) {
    say('update-status','Concludi la prova prima di aggiornare.');
    return;
  }
  el('update').disabled = true;
  say('update-status','Verifico la versione…');
  const result = await boundedUpdate();
  el('update').disabled = false;
  if (result === 'new') location.reload();
  else if (result === 'web' && navigator.onLine) location.reload();
  else say('update-status',result === 'current' ? 'Pannello aggiornato.' : 'Verifica non riuscita. Riprova con la rete attiva.');
};
el('wake').onclick = el('wake-trial').onclick = wake.toggle;
el('remove').onclick = () => {
  say('reset-info', '');
  openSheet('confirm');
};
el('keep').onclick = () => openSheet('options');

function reset() {
  silk.stop();
  revision++;
  active = false;
  board.show(false);
  saved = false;
  state = empty();
  mode = 'absent';
  wake.release();
  showStorage(active, saved, mode);
  paint(state, Date.now());
}

el('erase').onclick = async () => {
  el('erase').disabled = true;
  if (state.trial && !state.trial.reason) tick('stop');
  const cleared = record.remove();
  const personalCleared = board.clear();
  const removed = await forgetOffline();
  el('erase').disabled = false;
  if (!removed || ((!cleared || !personalCleared) && saved)) {
    say('reset-info', 'Rimozione incompleta. Chiudi le altre schede del pannello e riprova.');
    return;
  }
  reset();
  closeSheet();
  notice('Dati locali di EchoRelay rimossi.');
};

function updateTimer(deadline) {
  state.deadline = deadline;
  save();
  paint(state, Date.now());
}

el('timer').onclick = () => {
  if (state.deadline) updateTimer(0);
  else openSheet('minutes');
};
for (const button of document.querySelectorAll('[data-minutes]')) {
  button.onclick = () => {
    updateTimer(Date.now() + Number(button.dataset.minutes) * 60000);
    closeSheet();
  };
}

function tick(reason = '') {
  const now = Date.now();
  if (state.trial && !state.trial.reason) {
    const fault = reason || (state.trial.silk ? silk.problem() : '');
    state.trial = observe(state.trial, now, fault);
    if (state.trial.reason || now - lastSaved >= 15000) save();
    if (state.trial.silk && !document.hidden && el('overlay').hidden) {
      if (state.trial.reason === 'blocked') notice('Traccia non avviata. Apri Esito prova.');
      if (state.trial.reason === 'media') notice('Traccia interrotta. Apri Esito prova.');
      if (state.trial.reason === 'complete') notice('Prova Silk conclusa. Traccia fermata.');
    }
  }
  if (!state.trial || state.trial.reason) silk.stop();
  board.tick(now);
  paint(state, now);
}

el('trial').onclick = () => {
  openSheet('report');
  showHistory(state.history);
  tick();
};
function runTrial(useSilk) {
  if (!active || document.hidden) return;
  if (state.trial && !state.trial.reason) {
    if (!useSilk) tick('stop');
    return;
  }
  if (state.trial) state.history = [state.trial,...(state.history || [])].slice(0,4);
  state.trial = start(Date.now(),Number(el('length').value),wakeState,useSilk);
  // A media session only starts from this explicit button, never from saved state.
  if (useSilk) silk.begin();
  save();
  tick();
  if (!state.trial.reason) closeSheet();
}
el('start-trial').onclick = () => runTrial(false);
el('silk-trial').onclick = () => runTrial(true);

function interaction(event) {
  if (!event.isTrusted || !state.trial || state.trial.reason || state.trial.touched) return;
  tick();
  if (state.trial.reason) return;
  state.trial.touched = true;
  save();
}
document.addEventListener('pointerdown',interaction,{passive:true,capture:true});
document.addEventListener('keydown',interaction,true);
document.addEventListener('freeze',()=>tick('freeze'));
document.addEventListener('visibilitychange', () => {
  tick(document.hidden ? 'hidden' : '');
  if (!document.hidden && active && mode !== 'loading') refresh();
});
window.addEventListener('pagehide', () => tick('hidden'));
window.addEventListener('pageshow', event => { if (event.persisted) tick('hidden'); });
window.addEventListener('storage', event => {
  if (event.key !== dataKey && event.key !== null) return;
  if (!event.newValue) {
    reset();
    closeSheet();
  } else if (active && state.trial && !state.trial.reason) {
    state.trial = observe(state.trial, Date.now(), 'reload');
    tick();
  }
});

showStorage(active, saved, mode);
board.show(active);
paint(state, Date.now());
if (active) refresh();
setInterval(() => tick(), 1000);
