// An install offer belongs to the browser. A cached app is never an install signal.
export function installation(update) {
  let deferred = null;
  let installed = false;
  let modern = typeof navigator.install === 'function';
  const display = window.matchMedia('(display-mode: standalone)');
  const standalone = () => display.matches || navigator.standalone === true;
  function refresh(message = '') {
    const canOffer = !installed && !standalone() && Boolean(deferred || modern);
    let status = 'Nessun invito a installare. Puoi salvare la pagina nei preferiti.';
    if (canOffer) status = 'Il browser può chiederti di installare l’app web.';
    if (message) status = message;
    if (installed) status = 'Installazione confermata dal browser.';
    if (standalone()) status = 'Aperta in una finestra autonoma.';
    update(status, canOffer);
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferred = event;
    refresh();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferred = null;
    refresh();
  });
  if (display.addEventListener) display.addEventListener('change', () => refresh());
  refresh();

  return async () => {
    if (standalone() || installed) return refresh();
    const offer = deferred;
    deferred = null;
    update('Attendo la conferma del browser…', false);
    try {
      if (modern) {
        await navigator.install();
        installed = true;
        refresh();
      } else if (offer) {
        const response = await offer.prompt() || await offer.userChoice;
        refresh(response && response.outcome === 'accepted'
          ? 'Richiesta accettata. Attendo la conferma del browser.'
          : 'Installazione annullata. Puoi continuare qui.');
      } else refresh();
    } catch (error) {
      if (error.name !== 'AbortError') {
        modern = false;
        deferred = offer && typeof navigator.install === 'function' ? offer : null;
      }
      refresh(error.name === 'AbortError' ? 'Installazione annullata.' : 'Installazione non riuscita. Puoi continuare qui.');
    }
  };
}

export function screenLock(update) {
  let manual = false;
  let silk = false;
  let lock = null;
  let pending = false;
  let generation = 0;
  const capable = Boolean(navigator.wakeLock && navigator.wakeLock.request);
  const wantsScreen = () => manual || silk;
  const status = () => ({capable,wanted:wantsScreen(),pending,held:Boolean(lock && !lock.released)});
  const show = text => update({...status(),text});

  async function acquire() {
    if (!capable || !wantsScreen() || lock || pending || document.hidden) return;
    const id = ++generation;
    pending = true;
    show('Richiesta in corso…');
    try {
      const current = await navigator.wakeLock.request('screen');
      // A late result cannot revive a disabled setting or own a newer request.
      if (id !== generation || !wantsScreen() || document.hidden || current.released) {
        if (!current.released) await current.release();
        if (id !== generation) return;
        if (!document.hidden) manual = false;
        show('Schermo gestito dal dispositivo.');
        return;
      }
      lock = current;
      current.addEventListener('release', () => {
        if (lock !== current) return;
        lock = null;
        if (!document.hidden) manual = false;
        show(document.hidden ? 'In pausa mentre la pagina è nascosta.' : 'Il dispositivo ha rilasciato lo schermo.');
      }, {once:true});
      show('Richiesta accettata. Il sistema può interromperla.');
    } catch {
      if (id !== generation) return;
      manual = false;
      show('Il browser ha rifiutato la richiesta.');
    } finally {
      if (id === generation) {
        pending = false;
        update(status());
      }
    }
  }

  async function drop() {
    const id = ++generation;
    pending = false;
    const previous = lock;
    lock = null;
    show(capable ? 'Schermo gestito dal dispositivo.' : 'Funzione non disponibile nel browser.');
    if (previous && !previous.released) {
      try { await previous.release(); }
      catch { if (id === generation) show('Rilascio non confermato. Chiudi la pagina.'); }
    }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && manual) acquire(); });
  show(capable ? 'Il sistema può tornare alla schermata Home.' : 'Funzione non disponibile nel browser.');
  return {
    release() {
      manual = false;
      silk = false;
      return drop();
    },
    toggle() {
      if (!capable || silk) return;
      manual = !manual;
      return manual ? acquire() : drop();
    },
    forSilk(value) {
      if (!capable || silk === value) return;
      silk = value;
      if (silk) return acquire();
      if (!manual) return drop();
      update(status());
    },
  };
}

export function fullscreen(button, notice) {
  if (!document.fullscreenEnabled || !document.documentElement.requestFullscreen) {
    button.hidden = true;
    return;
  }
  function sync() {
    const active = Boolean(document.fullscreenElement);
    const label = active ? 'Esci dallo schermo intero' : 'Schermo intero';
    button.setAttribute('aria-label', label);
    button.title = label;
    button.classList.toggle('shrink', active);
  }
  document.addEventListener('fullscreenchange', sync);
  button.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { notice('Schermo intero non disponibile.'); }
  };
  sync();
}
