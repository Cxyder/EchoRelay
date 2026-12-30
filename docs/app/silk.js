// Shared foreground player. The caller owns consent, visibility and lifetime.
// 16-bit signed PCM, mono, 8 kHz, 16 seconds. Every audio sample is zero.
export function silentWave() {
  const size = 8000 * 2 * 16;
  const bytes = new Uint8Array(44 + size);
  const view = new DataView(bytes.buffer);
  const tag = (offset, text) => {
    for (let i=0; i<text.length; i++) bytes[offset+i] = text.charCodeAt(i);
  };
  const word = (offset,n) => view.setUint16(offset,n,true);
  const long = (offset,n) => view.setUint32(offset,n,true);
  tag(0,'RIFF'); long(4,size+36); tag(8,'WAVE');
  tag(12,'fmt '); long(16,16); word(20,1); word(22,1);
  long(24,8000); long(28,16000); word(32,2); word(34,16);
  tag(36,'data'); long(40,size);
  return bytes;
}

export function foregroundAudio(interrupt) {
  let session = null;
  function stop() {
    const current = session;
    if (!current) return;
    session = null;
    const { audio, source } = current;
    audio.onplaying = audio.onpause = audio.onended = audio.onerror = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    audio.remove();
    URL.revokeObjectURL(source);
  }

  function begin() {
    stop();
    if (document.hidden) return interrupt('hidden');
    try {
      const audio = document.createElement('audio');
      audio.loop = true;
      const source = URL.createObjectURL(new Blob([silentWave()],{type:'audio/wav'}));
      const current = {audio,source,position:0,advanced:performance.now(),began:false,started:false};
      session = current;
      // The OS can pause playback before the first one-second progress sample.
      // Keep that distinct from a refusal to start in the first place.
      audio.onplaying = () => { current.began = true; };
      const fail = () => {
        if (session !== current) return;
        interrupt(document.hidden ? 'hidden' : (current.began || current.started) ? 'media' : 'blocked');
      };
      audio.onpause = audio.onended = audio.onerror = fail;
      audio.src = source;
      document.body.append(audio);
      // Never force autoplay. Let the caller offer a real tap after a refusal.
      const playback = audio.play();
      if (playback) playback.catch(fail);
    } catch { interrupt('blocked'); }
  }

  function problem() {
    if (!session) return 'blocked';
    const {audio} = session;
    const now = performance.now();
    const played = session.began || session.started;
    const bad = played ? 'media' : 'blocked';
    if (audio.error || audio.ended || (played && audio.paused)) return bad;
    if (!audio.paused && audio.currentTime !== session.position) {
      session.started = true;
      session.advanced = now;
      session.position = audio.currentTime;
    }
    return now - session.advanced >= 8000 ? bad : '';
  }
  return {begin,stop,problem, advancing:()=>Boolean(session && session.started)};
}
