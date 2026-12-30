import { foregroundAudio } from './silk.js';

// A single scoped preference, independent of the test clock and personal widgets.
// Neither a previous test nor an interrupted session can grant consent.
export function silkPreference(key, storage = () => window.localStorage) {
  function read() {
    try { return storage().getItem(key) === '1'; }
    catch { return false; }
  }
  function save(enabled) {
    try {
      const area = storage();
      if (enabled) area.setItem(key,'1');
      else area.removeItem(key);
      return area.getItem(key) === (enabled ? '1' : null);
    } catch { return false; }
  }
  return {key,read,save};
}

// Only a saved opt-in or the user's explicit switch can enter this controller.
// Screen ownership is separate from the manual wake request and timed checks.
export function continuousSilk({preference, wake, notify, visible, player = foregroundAudio}) {
  let enabled = false;
  let durable = true;
  let phase = 'off';
  let since = 0;
  const audio = player(interrupt);
  const state = () => ({enabled,durable,phase,since});
  const running = () => phase === 'starting' || phase === 'playing';
  function stop(next) {
    phase = next;
    since = 0;
    audio.stop();
    wake.forSilk(false);
    notify();
  }
  function interrupt(reason) {
    if (!running()) return;
    stop(!visible() || reason === 'hidden' ? 'away' : reason === 'media' ? 'paused' : 'blocked');
  }
  function begin() {
    if (!enabled || !visible() || running()) return;
    phase = 'starting';
    notify();
    // Keep play() synchronous with a tap, even if requesting the screen is slow.
    audio.begin();
    if (running()) wake.forSilk(true);
  }
  function set(value, write = true) {
    enabled = value === true;
    durable = !write || preference.save(enabled);
    if (!enabled) return stop('off');
    if (!visible()) return stop('away');
    begin();
  }
  function restore() { set(preference.read(),false); }
  function suspend() {
    if (enabled && phase !== 'away') stop('away');
  }
  function resume() {
    if (phase === 'away' && visible()) {
      // A cached page can miss a storage event while it is frozen.
      if (durable && !preference.read()) return set(false,false);
      begin();
    }
  }
  function tick() {
    if (!running()) return;
    if (!visible()) return suspend();
    const problem = audio.problem();
    if (problem) return interrupt(problem);
    if (phase === 'starting' && audio.advancing()) {
      phase = 'playing';
      since = Date.now();
      notify();
    }
  }
  function retry() {
    if (phase === 'away') resume();
    else if (phase === 'blocked' || phase === 'paused') begin();
  }
  return {state, set, restore, suspend, resume, retry, tick};
}
