// The site contains layout choices. Personal values live in a different store.
export const accents = { mint: 'Menta', peach: 'Pesca', ice: 'Ghiaccio', lilac: 'Lilla' };
export const catalog = [
  { type:'weather', id:'weather', title:'Meteo' },
  { type:'usage', id:'limits', title:'Limiti AI' },
  { type:'checklist', id:'todo', title:'Da fare' },
  { type:'note', id:'memo', title:'Nota' },
  { type:'calendar', id:'month', title:'Calendario' },
  { type:'world', id:'away', title:'New York', zone:'America/New_York' },
  { type:'counter', id:'tally', title:'Contatore' },
  { type:'links', id:'apps', title:'Collegamenti' },
  { type:'countdown', id:'event', title:'Conto alla rovescia' },
];
export const homeTypes = ['weather', 'calendar', 'world'];
export const fallback = () => ({
  version: 1,
  home: { accent:'mint', seconds:false, widgets:catalog.filter(w => homeTypes.includes(w.type)) },
  personal: { accent:'mint', seconds:false, widgets:catalog.slice(0,3) },
});

function check(value, error) {
  if (!value) throw Error(error);
}
function exact(obj, allowed) {
  check(obj && typeof obj === 'object' && !Array.isArray(obj), 'Serve un oggetto JSON.');
  check(Object.keys(obj).every(k => allowed.includes(k)), 'Campo non previsto. Controlla il formato.');
}
function label(value, limit) {
  return typeof value === 'string' && value.trim() && value.length <= limit && !/[\x00-\x1f]/.test(value);
}
export function widget(raw, home = false) {
  exact(raw, raw?.type === 'world' ? ['id','type','title','zone'] : ['id','type','title']);
  check(typeof raw.id === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(raw.id), 'Identificativo non valido.');
  check(catalog.some(w => w.type === raw.type), 'Tipo di widget sconosciuto.');
  check(!home || homeTypes.includes(raw.type), 'Questo widget richiede lo spazio personale.');
  check(label(raw.title,32), 'Usa un titolo fra 1 e 32 caratteri.');
  const result = { id:raw.id, type:raw.type, title:raw.title.trim() };
  if (raw.type === 'world') {
    check(label(raw.zone,64), 'Indica un fuso orario.');
    try { new Intl.DateTimeFormat('it-IT', {timeZone:raw.zone}); }
    catch { throw Error('Fuso orario non valido.'); }
    result.zone = raw.zone;
  }
  return result;
}

export function layout(raw, home = false) {
  exact(raw, ['accent','seconds','widgets']);
  check(Object.keys(accents).includes(raw.accent), 'Colore non valido.');
  check(typeof raw.seconds === 'boolean', 'Specifica se mostrare i secondi.');
  check(Array.isArray(raw.widgets) && raw.widgets.length >= 1 && raw.widgets.length <= 9, 'Scegli da 1 a 9 widget.');
  const widgets = raw.widgets.map(w => widget(w, home));
  check(new Set(widgets.map(w => w.id)).size === widgets.length, 'Ogni widget deve avere un identificativo diverso.');
  check(new Set(widgets.filter(w => w.type !== 'world').map(w => w.type)).size ===
    widgets.filter(w => w.type !== 'world').length, 'Usa una sola istanza per tipo, tranne gli orologi.');
  return { accent:raw.accent, seconds:raw.seconds, widgets };
}

export function dashboard(raw) {
  exact(raw, ['$schema','version','home','personal']);
  check(raw.version === 1, 'Versione non supportata.');
  return {version:1,home:layout(raw.home,true),personal:layout(raw.personal)};
}

export function readLayout(text) {
  check(typeof text === 'string' && text.length <= 8192, 'Configurazione troppo lunga.');
  let json;
  try { json = JSON.parse(text); } catch { throw Error('JSON non valido.'); }
  return layout(json);
}

export async function defaults() {
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), 5000);
  try {
    const response = await fetch('./dashboard.json', {credentials:'omit',signal:request.signal,redirect:'error'});
    if (response.ok) return dashboard(await response.json());
  } catch { /* Missing layout should never blank the display. */ }
  finally { clearTimeout(timeout); }
  return { ...fallback(), fallback:true };
}

// Keep these digit assignments stable. Short codes describe a preset only.
// No city, reading, list entry, deadline or other saved content is encoded.
const colors = ['mint','peach','ice','lilac'];
const kinds = ['weather','usage','checklist','note','calendar','world','counter','links','countdown'];
export function preset(code) {
  const clean = code.replace(/[ -]/g,'');
  if (!/^[1-4][01][1-9]{1,9}$/.test(clean)) throw Error('Controlla il codice della disposizione.');
  const widgets = Array.from(clean.slice(2), n => catalog.find(w => w.type === kinds[Number(n)-1]));
  return layout({accent:colors[Number(clean[0])-1],seconds:clean[1]==='1',widgets});
}

export function codeFor(config) {
  const value = layout(config);
  const items = value.widgets.map(w=>kinds.indexOf(w.type)+1);
  if (items.includes(0) || new Set(items).size !== items.length || !colors.includes(value.accent)) return null;
  const code = String(colors.indexOf(value.accent)+1) + (value.seconds?'1':'0') + items.join('');
  return JSON.stringify(preset(code)) === JSON.stringify(value) ? code : null;
}
