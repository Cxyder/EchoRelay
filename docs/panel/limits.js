// Strict boundary shared by the optional local exporters and the display.
// Only service, window, percent LEFT, sample time and reset time can cross it.
export const WINDOWS = [
  { key:'codex5', provider:'Codex', minutes:300 },
  { key:'codex7', provider:'Codex', minutes:10080 },
  { key:'claude5', provider:'Claude', minutes:300 },
  { key:'claude7', provider:'Claude', minutes:10080 },
];

const MINUTE = 60000;
const EPOCH = Date.UTC(2025,0,1);
const validTime = n => Number.isSafeInteger(n) && n >= EPOCH && n < EPOCH + 10000000 * MINUTE;
const percentage = p => Number.isFinite(p) && p >= 0 && p <= 100;
export function reading(key, left, at, reset = null) {
  const w = WINDOWS.find(item => item.key === key);
  if (!w || !percentage(left) || !validTime(at)) return null;
  if (reset !== null && (!validTime(reset) || reset <= at || reset - at > (w.minutes + 1) * MINUTE)) return null;
  return {key, left, at, reset};
}

export function remaining(key, used, now, resetSeconds) {
  if (!percentage(used)) return null;
  if (resetSeconds != null && !Number.isSafeInteger(resetSeconds)) return null;
  return reading(key, Math.round((100 - used) * 100) / 100, now,
    resetSeconds == null ? null : resetSeconds * 1000);
}

export function fromCodex(message, now) {
  const result = message?.result || message;
  const quota = result?.rateLimitsByLimitId?.codex ?? result?.rateLimits;
  if (!quota || (quota.limitId && quota.limitId !== 'codex')) return [];
  return [quota.primary, quota.secondary].map(window => {
    const key = WINDOWS.find(w => w.provider === 'Codex' && w.minutes === window?.windowDurationMins)?.key;
    return key ? remaining(key, window.usedPercent, now, window.resetsAt) : null;
  }).filter(Boolean);
}
export function fromClaude(message, now) {
  const limits = message?.rate_limits;
  return [['five_hour','claude5'],['seven_day','claude7']].map(([name,key]) => {
    const window = limits?.[name];
    return remaining(key, window?.used_percentage, now, window?.resets_at);
  }).filter(Boolean);
}
export function savedReadings(values) {
  if (!Array.isArray(values)) return [];
  const windows = new Map();
  for (const v of values.slice(0,8)) {
    const item = reading(v?.key,v?.left,v?.at,v?.reset);
    if (item) windows.set(item.key,item);
  }
  return [...windows.values()];
}
export function isExpired(item, now) {
  // A past reset never implies 100% is available. If reset time is unknown,
  // suppress the old figure after one window even when the clock is offline.
  const window = WINDOWS.find(w => w.key === item.key);
  return now < item.at - 5 * MINUTE || now >= (item.reset ?? (item.at + window.minutes * MINUTE));
}

// A short numeric representation for a touch keyboard, no opaque server token.
// kPPP TTTTTTT DDDDD = window + rounded percent, sample minute, reset delta.
function digits(n,size) { return String(n).padStart(size,'0'); }
export function encode(item) {
  if (!item || !reading(item.key,item.left,item.at,item.reset)) throw Error('Lettura non valida.');
  const kind = WINDOWS.findIndex(w => w.key === item.key) + 1;
  const minute = Math.floor((item.at - EPOCH) / MINUTE);
  const delta = item.reset ? Math.floor((item.reset - EPOCH) / MINUTE) - minute : 99999;
  if (!delta) throw Error('Ripeti dopo il rinnovo del limite.');
  return [kind + digits(Math.round(item.left),3), digits(minute,7), digits(delta,5)].join(' ');
}
export function decode(text, now) {
  const plain = text.replace(/[ -]/g,'');
  if (!/^[1-4]\d{15}$/.test(plain)) throw Error('Inserisci le 16 cifre di una sola lettura.');
  const key = WINDOWS[Number(plain[0]) - 1].key;
  const left = Number(plain.slice(1,4));
  const at = EPOCH + Number(plain.slice(4,11)) * MINUTE;
  const delta = Number(plain.slice(11));
  const item = reading(key, left, at, delta === 99999 ? null : at + delta * MINUTE);
  if (!item || at > now + 5 * MINUTE) throw Error('Controlla il codice e l’ora del dispositivo.');
  if (isExpired(item,now)) throw Error('Lettura scaduta. Serve una nuova misura.');
  return item;
}
