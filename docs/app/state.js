// Time runs on the display. Nothing is scheduled outside this page.
export const TARGET = 8 * 60 * 60 * 1000;
const GAP = 30_000;
const finiteDate = n => Number.isSafeInteger(n) && n > 0;
const reasons = ['hidden', 'gap', 'clock', 'reload', 'stop', 'complete', 'freeze', 'media', 'blocked'];

const durations = [15,60,480];
const locks = ['unknown','off','on','lost','mixed','unsupported'];
export function start(now, minutes = 480, wake = 'unknown', silk = false) {
  if (!durations.includes(minutes) || !locks.includes(wake)) throw Error('Invalid trial options');
  return { start:now, last:now, reason:'', minutes, wake, touched:false, ...(silk ? {silk:true} : {}) };
}

export function recordLock(trial, state) {
  if (!trial || trial.reason || trial.wake === state || !locks.includes(state)) return trial;
  if (trial.wake === 'lost' || trial.wake === 'mixed') return trial;
  return { ...trial, wake:trial.wake === 'on' ? 'lost' : 'mixed' };
}

// Only observed ticks count. A return from sleep after the target is not a pass.
export function observe(trial, now, reason = '') {
  if (!trial || trial.reason) return trial;
  const delta = now - trial.last;
  if (delta < 0 || delta > GAP) {
    return { ...trial, reason: delta < 0 ? 'clock' : 'gap' };
  }
  if (reason) return { ...trial, reason };
  if (now - trial.start >= (trial.minutes || 480) * 60000) return { ...trial, last: now, reason: 'complete' };
  return { ...trial, last: now };
}

export function readTrial(value) {
  if (!value || !finiteDate(value.start) || !finiteDate(value.last)) return null;
  const minutes = value.minutes === undefined ? 480 : value.minutes;
  if (!durations.includes(minutes)) return null;
  const target = minutes * 60000;
  if (value.start > value.last || value.last - value.start > target + GAP) return null;
  const { start, last, reason } = value;
  if (reason && !reasons.includes(reason)) return null;
  if ((reason === 'complete') !== (last - start >= target)) return null;
  const wake = locks.includes(value.wake) ? value.wake : 'unknown';
  const silk = value.silk === true;
  if (!silk && (reason === 'media' || reason === 'blocked')) return null;
  return {start,last,reason:reason || 'reload',minutes,wake,touched:value.touched === true,
    ...(silk ? {silk:true} : {})};
}

export function readState(raw) {
  let obj;
  try { obj = JSON.parse(raw); } catch { return null; }
  if (!obj || obj.version !== 1) return null;
  const deadline = finiteDate(obj.deadline) ? obj.deadline : 0;
  const history = Array.isArray(obj.history) ? obj.history.slice(0,4).map(readTrial).filter(Boolean) : [];
  return { deadline, trial:readTrial(obj.trial), ...(history.length ? {history} : {}) };
}

export function localData(key) {
  return {
    read() {
      try { return readState(localStorage.getItem(key)); } catch { return null; }
    },
    save(state) {
      const record = JSON.stringify({ version: 1, deadline: state.deadline, trial: state.trial, history:state.history });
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
