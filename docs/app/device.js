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
  let wanted = false;
  let lock = null;
  let pending = false;
  const capable = Boolean(navigator.wakeLock && navigator.wakeLock.request);
  const status = () => ({capable,wanted,pending,held:Boolean(lock && !lock.released)});
  const show = text => update({...status(),text});

  async function acquire() {
    if (!wanted || lock || pending || document.hidden) return;
    pending = true;
    show('Richiesta in corso…');
    try {
      const current = await navigator.wakeLock.request('screen');
      if (!wanted || document.hidden || current.released) {
        if (!current.released) await current.release();
        if (!document.hidden) wanted = false;
        show('Schermo gestito dal dispositivo.');
        return;
      }
      lock = current;
      current.addEventListener('release', () => {
        if (lock !== current) return;
        lock = null;
        if (!document.hidden) wanted = false;
        show(wanted ? 'In pausa mentre la pagina è nascosta.' : 'Il dispositivo ha rilasciato lo schermo.');
      }, {once:true});
      show('Richiesta accettata. Il sistema può interromperla.');
    } catch {
      wanted = false;
      show('Il browser ha rifiutato la richiesta.');
    } finally {
      pending = false;
      update(status());
    }
  }

  async function release() {
    wanted = false;
    const previous = lock;
    if (previous) {
      try { await previous.release(); }
      catch { show('Rilascio non confermato. Chiudi la pagina.'); return; }
      lock = null;
    }
    show(capable ? 'Schermo gestito dal dispositivo.' : 'Funzione non disponibile nel browser.');
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wanted) acquire(); });
  show(capable ? 'Il sistema può tornare alla schermata Home.' : 'Funzione non disponibile nel browser.');
  return {
    release,
    toggle() {
      if (wanted) return release();
      if (capable) { wanted = true; return acquire(); }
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
