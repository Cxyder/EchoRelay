import { localUsage } from './lan.js';
import { endDictation } from './dictation.js';
import { defaults, fallback } from './config.js';
import { privateStore } from './storage.js';
import { climate } from './climate.js';
import { editLayout } from './editor.js';
import { widgets } from './widgets.js';
import { button, icon, line, node } from './elements.js';
import { closeSheet, el, notice, openSheet, say } from '../app/view.js';

export function dashboard(prefix) {
  const local = privateStore(prefix, () => notice('Il browser non conferma il salvataggio dei dati personali.'));
  let config = fallback();
  let active = false;
  let scene = 'home';
  let page = 0;
  let stamp = -1;
  let detailTick = null;
  let ready = false;
  const tiles = el('tiles');
  const box = el('detail');
  const weather = climate(local,draw);
  const lan = localUsage(local,draw);
  const current = () => scene === 'home' ? config.home : (local.get('layout') || config.personal);
  const visible = () => current().widgets.slice(page*3,page*3+3);
  const info = (w, now) => {
    const data = scene === 'personal' && !['world','calendar'].includes(w.type);
    return { descriptor:w, now, value:data ? local.get(w.type) : null };
  };

  function showDetail(w) {
    if (w.type === 'weather' && scene === 'home') {
      choose('personal');
      // Keep weather reachable if it was previously hidden in a private layout.
    }
    openSheet('detail');
    say('heading',w.title);
    box.replaceChildren();
    const update = value => {
      if (scene !== 'personal') return;
      local.set(w.type,value);
      draw();
    };
    detailTick = widgets[w.type].open({
      ...info(w,Date.now()), box, store:local, climate:weather, lan, update, close:closeSheet,
    });
  }
  el('sheet').addEventListener('panel-close',()=>{
    detailTick = null;
    endDictation();
    lan.leave();
    weather.leave();
    box.replaceChildren();
  });
  function draw() {
    if (!active) return;
    const layout = current();
    if (page*3 >= layout.widgets.length) page = 0;
    el('panel').dataset.accent = layout.accent;
    el('panel').classList.toggle('seconds',layout.seconds);
    for (const id of ['home','personal']) el(id).setAttribute('aria-pressed',String(scene === id));
    el('manage').hidden = scene !== 'personal';
    el('paging').hidden = layout.widgets.length <= 3;
    say('position',(page+1) + ' / ' + Math.ceil(layout.widgets.length/3));
    const list = visible();
    const now = Date.now();
    const focused = document.activeElement?.dataset?.tile;
    tiles.replaceChildren();
    for (const w of list) {
      const tile = button('',()=>showDetail(w),'tile');
      tile.dataset.tile = w.id;
      tile.dataset.type = w.type;
      tile.append(line('cap',icon(w.type),node('span','',w.title),icon('arrow')),
        widgets[w.type].face(info(w,now)));
      tiles.append(tile);
      if (focused === w.id) tile.focus({preventScroll:true});
    }
    const showUsage = scene === 'personal' && list.some(w=>w.type==='usage');
    if (!showUsage) lan.cancel();
    else if (el('overlay').hidden) lan.auto(true,now);
    checkWeather(now);
  }
  function checkWeather(now) {
    if (el('overlay').hidden) weather.auto(scene === 'personal' && visible().some(w=>w.type==='weather'),now);
  }
  function choose(name) {
    if (!active) return;
    weather.leave();
    scene = name;
    page = 0;
    local.set('view',scene);
    draw();
  }
  function move(delta) {
    const total = Math.ceil(current().widgets.length/3);
    if (total < 2) return;
    weather.cancel();
    page = (page + delta + total) % total;
    draw();
  }

  el('home').onclick = () => choose('home');
  el('personal').onclick = () => choose('personal');
  el('back-page').onclick = () => move(-1);
  el('next-page').onclick = () => move(1);
  let pointer = null;
  tiles.addEventListener('touchstart',event => {
    pointer = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  tiles.addEventListener('touchend',event => {
    const end = event.changedTouches[0];
    if (!pointer || !end || current().widgets.length <= 3) return;
    const dx = end.clientX-pointer.clientX, dy = Math.abs(end.clientY-pointer.clientY);
    pointer = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2*dy) {
      if (event.cancelable) event.preventDefault();
      move(dx < 0 ? 1 : -1);
    }
  },{passive:false});

  function save(draft) {
    const durable = local.set('layout',draft);
    page = 0;
    closeSheet();
    draw();
    if (durable) notice('Pagina personale aggiornata.');
  }
  el('manage').onclick = () => {
    if (!ready) return;
    openSheet('detail');
    say('heading','Personalizza');
    box.replaceChildren();
    editLayout({box,initial:current(),defaults:config.personal,apply:save,reset:()=>save(null)});
  };

  function show(enabled) {
    if (active === enabled) return;
    active = enabled;
    el('panel').classList.toggle('with-tiles',active);
    el('profiles').hidden = el('board').hidden = !active;
    if (active) {
      scene = local.get('view');
      draw();
    } else {
      scene = 'home';page=0;lan.cancel();weather.leave();tiles.replaceChildren();
      el('panel').classList.remove('seconds');
      el('manage').hidden = el('paging').hidden = true;
      delete el('panel').dataset.accent;
    }
  }

  el('manage').disabled = true;
  defaults().then(value=>{
    config = value;
    ready = true;
    el('manage').disabled = false;
    draw();
    if (value.fallback) notice('Configurazione non disponibile. Uso i widget di base.');
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) { weather.cancel();lan.cancel(); }
    else if (active) draw();
  });
  window.addEventListener('storage',event=>{
    if (event.key !== null && !event.key.startsWith(prefix)) return;
    local.invalidate();
    if (!active) return;
    if (scene === 'personal' && !el('detail').hidden) closeSheet();
    draw();
  });
  return {
    show,
    tick(now) {
      if (!active || document.hidden) return;
      const minute = Math.floor(now/60000);
      if (minute === stamp) return;
      stamp = minute;
      draw();
      if (typeof detailTick === 'function') detailTick();
    },
    clear() { endDictation();lan.cancel();weather.leave();return local.clear(); },
  };
}
