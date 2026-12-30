import { layout } from './config.js';

const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
export const MAX_ITEMS = 30;

export function safeLink(text) {
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || url.username || url.password || url.href.length > 512) return null;
    return url.href;
  } catch { return null; }
}

export function dayNumber(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const ms = Date.parse(iso + 'T00:00:00Z');
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0,10) !== iso) return null;
  return ms / 86400000;
}

export function localDay(ms) {
  const d = new Date(ms);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}

// Restrict every write to keys belonging to this deployment. Never enumerate
// or export arbitrary localStorage entries from the shared Pages origin.
export function privateStore(prefix, onFailure) {
  const names = ['view','layout','weather','usage','lan','checklist','note','links','counter','countdown'];
  const memory = new Map();
  let durable = true;
  function id(key) {
    if (!names.includes(key)) throw Error('Unknown preference');
    return prefix + key;
  }
  function failed() {
    if (durable) onFailure();
    durable = false;
  }
  function read(key) {
    const k = id(key);
    if (memory.has(key)) return memory.get(key);
    let raw;
    try { raw = localStorage.getItem(k); } catch { failed(); return null; }
    if (!raw || raw.length > 48000) return null;
    try { return JSON.parse(raw); } catch { return null; }
  }
  function set(key, value) {
    const k = id(key);
    memory.set(key, value);
    try {
      if (value === null) localStorage.removeItem(k);
      else localStorage.setItem(k, JSON.stringify(value));
      return true;
    } catch { failed(); return false; }
  }
  function get(key) {
    const v = read(key);
    if (key === 'layout') {
      try { return layout(v); } catch { return null; }
    }
    if (key === 'view') return v === 'personal' ? v : 'home';
    if (key === 'note') return typeof v === 'string' ? v.slice(0,900) : '';
    if (key === 'counter') return Number.isInteger(v) && Math.abs(v) <= 99999 ? v : 0;
    if (key === 'countdown') return v && dayNumber(v.day) !== null && typeof v.name === 'string'
      ? {day:v.day, name:v.name.slice(0,64)} : null;
    if (key === 'checklist' || key === 'links') {
      if (!Array.isArray(v)) return [];
      const items = v.filter(item => item && own(item,'text') && typeof item.text === 'string' && item.text.trim());
      if (key === 'links') return items.filter(i => typeof i.url === 'string' && safeLink(i.url)).slice(0,8)
        .map(i => ({text:i.text.slice(0,40), url:safeLink(i.url)}));
      return items.slice(0,MAX_ITEMS).map(i => ({text:i.text.slice(0,140),done:i.done === true}));
    }
    // Weather and usage are validated by their own adapters.
    return v;
  }
  function clear() {
    memory.clear();
    let ok = true;
    for (const key of names) {
      try { localStorage.removeItem(id(key)); } catch { ok = false; }
    }
    return ok;
  }
  return { get, set, clear, durable:() => durable, invalidate() { memory.clear(); } };
}
