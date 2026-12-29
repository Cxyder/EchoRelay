// Time runs on the display. Nothing is scheduled outside this page.
export const TARGET = 8 * 60 * 60 * 1000;
const GAP = 30_000;
const finiteDate = n => Number.isSafeInteger(n) && n > 0;
const reasons = ['hidden', 'gap', 'clock', 'reload', 'stop', 'complete'];

export function start(now) {
  return { start: now, last: now, reason: '' };
}

// Only observed ticks count. A return from sleep after the target is not a pass.
export function observe(trial, now, reason = '') {
  if (!trial || trial.reason) return trial;
  const delta = now - trial.last;
  if (delta < 0 || delta > GAP) {
    return { ...trial, reason: delta < 0 ? 'clock' : 'gap' };
  }
  if (reason) return { ...trial, reason };
  if (now - trial.start >= TARGET) return { ...trial, last: now, reason: 'complete' };
  return { ...trial, last: now };
}

export function readTrial(value) {
  if (!value || !finiteDate(value.start) || !finiteDate(value.last)) return null;
  if (value.start > value.last || value.last - value.start >= TARGET + GAP + 1) return null;
  const { start, last, reason } = value;
  if (reason && !reasons.includes(reason)) return null;
  if ((reason === 'complete') !== (last - start >= TARGET)) return null;
  return { start, last, reason: reason || 'reload' };
}

export function readState(raw) {
  let obj;
  try { obj = JSON.parse(raw); } catch { return null; }
  if (!obj || obj.version !== 1) return null;
  const deadline = finiteDate(obj.deadline) ? obj.deadline : 0;
  return { deadline, trial: readTrial(obj.trial) };
}

export function localData(key) {
  return {
    read() {
      try { return readState(localStorage.getItem(key)); } catch { return null; }
    },
    save(state) {
      const record = JSON.stringify({ version: 1, deadline: state.deadline, trial: state.trial });
      try {
        localStorage.setItem(key, record);
        return localStorage.getItem(key) === record;
      } catch { return false; }
    },
    remove() {
      try { localStorage.removeItem(key); return localStorage.getItem(key) === null; }
      catch { return false; }
    },
  };
}

export function duration(ms, hours = true) {
  const count = Math.max(0, Math.floor(ms / 1000));
  const parts = [Math.floor(count / 60) % 60, count % 60];
  if (hours || count >= 3600) parts.unshift(Math.floor(count / 3600));
  return parts.map(n => String(n).padStart(2, '0')).join(':');
}
