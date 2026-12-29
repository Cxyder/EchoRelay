// One visible, user-initiated test. No recordings, storage, network calls or playback.
(function () {
  'use strict';
  var el = function (id) { return document.getElementById(id); };
  var button = el('toggle');
  var live = null;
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
    if (t.input) t.input.disconnect();
    if (t.ctx && t.ctx.close) t.ctx.close().catch(function () {});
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
    var name = error && error.name;
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      end(t, 'Bloccato', 'Accesso negato', 'Controlla i permessi del sito. Anche Silk o il sistema potrebbero bloccare il microfono.', 'warn');
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      end(t, 'Assente', 'Nessun ingresso', 'Il browser non ha trovato un ingresso audio utilizzabile.', 'warn');
    } else {
      end(t, 'Errore', 'Accesso fallito', 'Il microfono potrebbe essere occupato. Chiudi le altre app audio e riprova.', 'warn');
    }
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
    if (window.self !== window.top || !window.isSecureContext) {
      paint('Contesto', 'Apri in HTTPS', 'Apri direttamente l’indirizzo HTTPS del test nel browser.', 'warn'); return;
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      paint('API assente', 'Accesso non disponibile', 'Questa pagina non può chiedere il microfono in questo browser.', 'warn'); return;
    }
    var t = {};
    live = t;
    document.body.className = 'active';
    el('clock').textContent = '4 s';
    paint('Permesso', 'Consenti l’accesso', 'Se compare la richiesta del browser, scegli Consenti. La misura comincia subito dopo.');
    t.timer = setTimeout(function () {
      end(t, 'Attesa', 'Nessuna risposta', 'La richiesta di permesso non si è conclusa. Riprova con la pagina in primo piano.', 'warn');
    }, 25000);
    try {
      var Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) {
        t.ctx = new Audio();
        if (t.ctx.resume) t.ctx.resume().catch(function () {});
      }
    } catch (error) { /* Access to the track can still be checked. */ }
    try {
      navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        .then(function (stream) { listen(t, stream); })
        .catch(function (error) { fail(t, error); });
    } catch (error) { fail(t, error); }
  }
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  button.addEventListener('click', start);
  button.disabled = false;
})();
