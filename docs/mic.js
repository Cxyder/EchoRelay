// One visible, user-initiated test. No recordings, storage, network calls or playback.
(function () {
  'use strict';
  var el = function (id) { return document.getElementById(id); };
  var button = el('toggle');
  var live = null;
  var lastAttempt = null;
  var currentPermission;
  var permissionLabels = { granted: 'Consentito', denied: 'Negato', prompt: 'Da chiedere' };

  // Reading the browser's permission state never requests audio. Silk may
  // implement getUserMedia but not the Permissions API for the microphone.
  function queryPermission(callback) {
    var unknown = function () { callback('unknown'); };
    try {
      if (!navigator.permissions || !navigator.permissions.query) return unknown();
      navigator.permissions.query({ name: 'microphone' }).then(function (value) {
        currentPermission = value;
        callback(value.state);
      }, unknown);
    } catch (error) { unknown(); }
  }

  function pagePolicy() {
    try {
      var policy = document.permissionsPolicy || document.featurePolicy;
      if (!policy || !policy.allowsFeature) return 'Non indicata';
      if (policy.features && policy.features().indexOf('microphone') < 0) return 'Non indicata';
      return policy.allowsFeature('microphone') ? 'Permette' : 'Blocca';
    } catch (error) { return 'Non indicata'; }
  }

  function diagnostics(t, name, message, after) {
    var policy = pagePolicy();
    var before = t.before;
    var refusal = name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError';
    if (refusal) {
      var title = 'Accesso negato';
      var detail = 'Il browser non ha aperto il microfono. Controlla i permessi di questo sito in Silk, se disponibili.';
      if (policy === 'Blocca') {
        title = 'Pagina bloccata';
        detail = 'Il browser segnala che questa pagina non può usare il microfono. Un altro tocco non cambia la regola.';
      } else if (after === 'granted' || /denied by (the )?system/i.test(message)) {
        title = 'Microfono bloccato';
        detail = after === 'granted'
          ? 'Il sito ha il consenso, ma la traccia non si apre. Controlla il tasto muto e il permesso di Silk sul dispositivo, se presente.'
          : 'Il browser indica un blocco di sistema. Controlla i permessi del dispositivo per Silk, se presenti.';
      } else if (after === 'denied') {
        detail = 'Silk segnala un rifiuto. Se disponibile, reimposta solo il permesso Microfono di questo sito, poi riprova.';
      } else if (before === 'prompt' && after === 'prompt' && policy === 'Permette' && !t.stream) {
        title = 'Nessuna traccia';
        detail = 'Silk non conferma il permesso. Se hai già accettato, riapri Silk una volta. Se si ripete, la pagina non può ricevere audio.';
      } else if (after === 'prompt') {
        detail = 'Silk non conferma il consenso. Riapri la pagina in primo piano e consenti il microfono se richiesto.';
      }
      paint('Bloccato', title, detail, 'warn');
    }
    el('err-name').textContent = name;
    el('err-text').textContent = message || 'Il browser non ha fornito altri dettagli.';
    el('perm-before').textContent = permissionLabels[before] || 'Non indicato';
    el('perm-after').textContent = permissionLabels[after] || 'Non indicato';
    el('policy').textContent = policy;
    el('track').textContent = t.stream ? 'Non attiva' : 'Mai aperta';
    document.body.className = 'diagnostic';
    el('diagnosis').hidden = false;
  }
  var bars = [];
  var duration = 4000;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (var i = 0; i < 17; i++) {
    var bar = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    bar.setAttribute('x1', 88 + 9 * i);
    bar.setAttribute('x2', 88 + 9 * i);
    bars.push(bar);
    el('wave').appendChild(bar);
  }

  function paint(code, title, detail, state) {
    document.body.setAttribute('data-state', state || 'normal');
    el('status').textContent = code;
    el('title').textContent = title;
    el('detail').textContent = detail;
    el('action').textContent = live ? 'Interrompi' : 'Riprova';
  }

  function closeTracks(stream) {
    if (stream) stream.getTracks().forEach(function (track) { track.stop(); });
  }

  function end(t, code, title, detail, state) {
    if (!t || live !== t) return;
    live = null;
    clearTimeout(t.timer);
    cancelAnimationFrame(t.frame || 0);
    closeTracks(t.stream);
    try { if (t.input) t.input.disconnect(); } catch (error) {}
    try {
      var closing = t.ctx && t.ctx.close && t.ctx.close();
      if (closing && closing.catch) closing.catch(function () {});
    } catch (error) {}
    document.body.className = '';
    el('progress').setAttribute('stroke-dashoffset', '0');
    el('pulse').setAttribute('opacity', '.06');
    el('clock').textContent = code === 'Segnale' ? 'Rilevato' : '4 s';
    paint(code, title, detail, state);
  }

  function stop() {
    end(live, 'Interrotto', 'Test fermato', 'La prova è terminata prima della misura. Puoi riprovare.', 'idle');
  }

  function fail(t, error) {
    if (live !== t) return;
    var name = (error && error.name) || 'Errore';
    var message = String(error && error.message || '').replace(/\s+/g, ' ')
      .replace(/https?:\/\/\S+|[a-z0-9_-]{30,}/ig, '…').slice(0, 105);
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      end(t, 'Assente', 'Nessun ingresso', 'Il browser non ha trovato un ingresso audio utilizzabile.', 'warn');
    } else if (name === 'NotReadableError' || name === 'TrackStartError') {
      end(t, 'Occupato', 'Microfono in uso?', 'Termina eventuali chiamate o altre prove audio e riprova.', 'warn');
    } else {
      end(t, 'Errore', 'Accesso fallito', 'Il browser non è riuscito ad aprire una traccia audio.', 'warn');
    }
    diagnostics(t, name, message, 'unknown');
    queryPermission(function (after) {
      if (!live && lastAttempt === t) diagnostics(t, name, message, after);
    });
  }

  function listen(t, stream) {
    // A permission request may finish long after the tab was hidden or the test stopped.
    if (live !== t) { closeTracks(stream); return; }
    t.stream = stream;
    clearTimeout(t.timer);
    var track = stream.getAudioTracks()[0];
    if (!track || track.readyState !== 'live') { fail(t, { name: 'NotFoundError' }); return; }
    track.onended = function () { if (t === live) stop(); };
    function accessOnly() {
      end(t, 'Solo accesso', 'Misura assente', 'Il browser ha aperto il microfono, ma non ha potuto misurare il segnale.', 'warn');
    }
    // Keep the permission request independent of Web Audio. Do not start
    // audio processing until a live track has actually been returned.
    try {
      var Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) {
        t.ctx = new Audio();
        var resuming = t.ctx.resume && t.ctx.resume();
        if (resuming && resuming.catch) resuming.catch(function () {});
      }
    } catch (error) { accessOnly(); return; }
    if (!t.ctx) { accessOnly(); return; }
    var analyser;
    try {
      analyser = t.ctx.createAnalyser();
      analyser.fftSize = 1024;
      t.input = t.ctx.createMediaStreamSource(stream);
      t.input.connect(analyser);
    } catch (error) { accessOnly(); return; }
    var samples = new Uint8Array(analyser.fftSize);
    var start = performance.now();
    var hits = 0;
    var frames = 0;
    var lastHit = -Infinity;
    var history = bars.map(function () { return 0; });
    var rendered = -Infinity;
    document.body.className = 'active listening';
    paint('In ascolto', 'Parla adesso', 'Conta da uno a quattro a voce normale. Il test si ferma da solo.');
    t.timer = setTimeout(function () {
      if (live !== t) return;
      if (frames < 3 || t.ctx.state !== 'running') { accessOnly(); return; }
      if (hits >= 3) {
        end(t, 'Segnale', 'Audio rilevato', 'Il browser riceve un segnale. Anche il rumore conta. Il test non verifica le parole né l’ascolto in background.');
      } else {
        end(t, 'Silenzio', 'Segnale debole', 'Il microfono si apre. Controlla il tasto muto e riprova parlando più vicino.', 'warn');
      }
    }, duration);
    function measure() {
      if (live !== t) return;
      var ms = performance.now() - start;
      if (t.ctx.state === 'running') {
        try { analyser.getByteTimeDomainData(samples); } catch (error) { accessOnly(); return; }
        frames++;
        var sum = 0;
        var mean = 0;
        for (var k = 0; k < samples.length; k++) mean += samples[k];
        mean /= samples.length;
        for (var j = 0; j < samples.length; j++) sum += Math.pow((samples[j] - mean) / 128, 2);
        var rms = Math.sqrt(sum / samples.length);
        if (rms > 0.006 && ms - lastHit >= 60) { hits++; lastHit = ms; }
        if (!reduce && ms - rendered >= 55) {
          rendered = ms;
          history.shift();
          history.push(Math.min(1, rms * 14));
          bars.forEach(function (line, index) {
            var v = 2 + 46 * history[index];
            line.setAttribute('y1', 140 - v);
            line.setAttribute('y2', 140 + v);
          });
          el('pulse').setAttribute('opacity', .06 + history[16] * .12);
          el('progress').setAttribute('stroke-dashoffset', Math.min(1, ms / duration) * 835.66);
        }
      }
      el('clock').textContent = Math.max(0, Math.ceil((duration - ms) / 1000)) + ' s';
      t.frame = requestAnimationFrame(measure);
    }
    measure();
  }

  function start() {
    if (live) { stop(); return; }
    lastAttempt = null;
    el('diagnosis').hidden = true;
    document.body.className = '';
    if (window.self !== window.top || !window.isSecureContext) {
      paint('Contesto', 'Apri in HTTPS', 'Apri direttamente l’indirizzo HTTPS del test nel browser.', 'warn'); return;
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      paint('API assente', 'Accesso non disponibile', 'Questa pagina non può chiedere il microfono in questo browser.', 'warn'); return;
    }
    var t = { before: currentPermission && currentPermission.state };
    lastAttempt = t;
    live = t;
    document.body.className = 'active';
    el('clock').textContent = '4 s';
    paint('Permesso', 'Consenti l’accesso', 'Se compare la richiesta del browser, scegli Consenti. La misura comincia subito dopo.');
    t.timer = setTimeout(function () {
      end(t, 'Attesa', 'Nessuna risposta', 'La richiesta di permesso non si è conclusa. Riprova con la pagina in primo piano.', 'warn');
    }, 25000);
    try {
      navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        .then(function (stream) { listen(t, stream); })
        .catch(function (error) { fail(t, error); });
    } catch (error) { fail(t, error); }
  }
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  button.addEventListener('click', start);
  queryPermission(function () {});
  button.disabled = false;
})();
