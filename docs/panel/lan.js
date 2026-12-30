import { decode, savedReadings } from './limits.js';
import { button, line, node } from './elements.js';

// Only the separate LAN export switches this flag. GitHub Pages never reads
// private files. The LAN export also requires an explicit tap on this device.
export const localEdition = false;
export function canReadLocal(url, edition = localEdition) {
  return edition && url.protocol === 'https:' && url.hostname !== 'github.io' &&
    !url.hostname.endsWith('.github.io');
}

export function mergeCodes(current, source, text, now) {
  if (!['codex','claude'].includes(source) || text.length > 128) throw Error('Formato non valido.');
  const map = new Map(savedReadings(current).map(item=>[item.key,item]));
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length > 2) throw Error('Troppe letture.');
  for (const line of lines) {
    const item = decode(line,now);
    if (!item.key.startsWith(source)) throw Error('Fonte errata.');
    const saved = map.get(item.key);
    if (!saved || saved.at <= item.at) map.set(item.key,item);
  }
  return [...map.values()];
}

export function localUsage(store, redraw) {
  const available = canReadLocal(location);
  let request = null;
  let next = 0;
  let status = '';
  let render = null;
  const enabled = () => available && store.get('lan') === true;
  function cancel() {
    if (request) request.abort();
    request = null;
    status = '';
  }
  async function pull() {
    if (!enabled() || request || document.hidden || !navigator.onLine) return;
    const local = new AbortController();
    request = local;
    next = Date.now()+300000;
    const timeout = setTimeout(()=>local.abort(),10000);
    try {
      const reads = await Promise.all(['codex','claude'].map(async provider => {
        const address = new URL('./data/' + provider + '.txt',location.href);
        const response = await fetch(address,{signal:local.signal,redirect:'error',
          cache:'no-store',credentials:'same-origin',referrerPolicy:'no-referrer'});
        if (!response.ok || response.url !== address.href) throw Error();
        return [provider,await response.text()];
      }));
      if (request !== local || !enabled() || document.hidden) return;
      let values = store.get('usage');
      let any = false;
      let problem = false;
      for (const [service,text] of reads) {
        try {
          values = mergeCodes(values,service,text,Date.now());
          any ||= Boolean(text.trim());
        } catch { problem = true; }
      }
      if (any) store.set('usage',values);
      status = problem ? 'Alcuni dati sono scaduti o non validi.' :
        any ? 'Letture locali controllate.' : 'Nessuna lettura nei due file.';
      redraw();
    } catch { if (request === local) status = 'Sorgente locale non raggiungibile.'; }
    finally {
      clearTimeout(timeout);
      if (request === local) {
        request = null;
        if (render) render();
      }
    }
  }
  function controls(refresh) {
    const host = line('lan-control');
    if (!available) { host.hidden=true;return host; }
    render = () => {
      refresh();
      const toggle = button(enabled() ? 'Disattiva letture LAN' : 'Attiva letture LAN',()=>{
        if (enabled()) {
          cancel();store.set('lan',null);
        } else {
          store.set('lan',true);pull();
        }
        render();
      });
      const refreshButton = button('Verifica ora',pull);
      refreshButton.disabled = Boolean(request);
      refreshButton.hidden = !enabled();
      host.replaceChildren(node('h3','','Rete locale'),
        node('p','source','Leggi le percentuali dai file del tuo sito ogni 5 minuti mentre il widget è visibile. I dati già salvati si rimuovono separatamente.'),
        toggle,refreshButton,node('p','source',status));
    };
    render();
    return host;
  }
  return {
    controls,cancel, refresh() { if (render) render(); }, leave() {render=null;},
    auto(visible,now) {if (visible && enabled() && now >= next) pull();},
  };
}
