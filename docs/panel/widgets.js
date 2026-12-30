import { button, control, entry, external, field, formatTime, line, message, node, values } from './elements.js';
import { dayNumber, localDay, MAX_ITEMS, safeLink } from './storage.js';
import { dictation } from './dictation.js';
import { weatherFace } from './climate.js';
import { usageFace, usageDetail } from './usage-view.js';

const label = (now, settings) => new Intl.DateTimeFormat('it-IT', settings).format(now);
function monthFace({now}) {
  const d = new Date(now);
  const end = new Date(d.getFullYear(), d.getMonth()+1,0).getDate();
  const left = end - d.getDate();
  return values(label(d,{month:'long',year:'numeric'}),left === 0 ? 'Ultimo giorno del mese'
    : left === 1 ? '1 giorno a fine mese' : left + ' giorni a fine mese');
}

function calendar({box,now}) {
  const date = new Date(now);
  let page = 0;
  const header = node('h3');
  const grid = node('div','month-grid');
  function draw() {
    grid.replaceChildren();
    const first = new Date(date.getFullYear(),date.getMonth()+page,1);
    header.textContent = label(first,{month:'long',year:'numeric'});
    const total = new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
    for (const d of ['Lu','Ma','Me','Gi','Ve','Sa','Do']) grid.append(node('b','day-name',d));
    for (let i=0;i<(first.getDay()+6)%7;i++) grid.append(node('span'));
    for (let n=1;n<=total;n++) {
      const current = page === 0 && n === date.getDate();
      const cell = node('span',current?'today':'',n);
      if (current) cell.setAttribute('aria-current','date');
      grid.append(cell);
    }
  }
  box.append(line('align',control('arrow','Mese precedente',()=>{page--;draw();}),header,
    control('arrow','Mese successivo',()=>{page++;draw();})),grid,button('Oggi',()=>{page=0;draw();}));
  draw();
}

function worldFace({now,descriptor}) {
  const timeZone = descriptor.zone;
  return values(formatTime(now,{timeZone}),label(now,{weekday:'short',day:'numeric',month:'long',timeZone}));
}
function world({box,descriptor}) {
  function draw() {
    const now = Date.now();
    const clock = worldFace({now,descriptor});
    box.replaceChildren(clock,node('p','source',descriptor.zone),
      line('record',node('b','','Ora del dispositivo'),node('p','',formatTime(now))));
  }
  draw();
  return draw;
}

function checklist({store,box,update}) {
  let items = store.get('checklist');
  const input = field('text');
  input.placeholder = 'Aggiungi alla lista';
  const list = node('div','checklist');
  const feedback = message();
  function save() { update(items); draw(); }
  function draw() {
    list.replaceChildren();
    items.forEach((item,index) => {
      const toggle = button(item.text,() => {
        item.done = !item.done;
        update(items);
        toggle.setAttribute('aria-pressed',String(item.done));
      },'task');
      toggle.setAttribute('aria-pressed',String(item.done));
      list.append(line('list-item',toggle,control('cross','Elimina ' + item.text,() => {
        items.splice(index,1);
        save();
        input.focus();
      })));
    });
    feedback.textContent = items.length ? '' : 'Nessuna attività. Aggiungi la prima qui sopra.';
  }
  function add() {
    if (items.length >= MAX_ITEMS) {feedback.textContent='Hai raggiunto 30 attività.';return;}
    if (!input.value.trim()) {feedback.textContent='Scrivi un’attività.';return;}
    items = [...items,{text:input.value.trim(),done:false}];
    input.value = '';
    save();
    input.focus();
  }
  input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) {e.preventDefault();add();} };
  box.append(entry('Nuova attività',input),dictation(input),button('Aggiungi',add,'primary'),feedback,list);
  draw();
}
function listFace({value}) {
  const open = value.filter(item=>!item.done);
  return values(open.length ? open[0].text : value.length ? 'Tutto fatto' : 'Lista vuota',
    value.length ? (value.length-open.length) + ' di ' + value.length + ' completate' : 'Aggiungi un’attività');
}

function note({value,box,update,close}) {
  const input = field('textarea',value,900);
  input.rows = 7;
  box.append(entry('Nota per questo schermo',input),dictation(input),button('Salva nota',()=>{
    update(input.value.trim());close();
  },'primary'));
}

function counter({value,box,update}) {
  const output = node('output','total',value);
  function set(n) {
    value = Math.max(-99999,Math.min(99999,n));
    output.textContent = value;
    update(value);
  }
  box.append(output,line('pair',button('−1',()=>set(value-1)),button('+1',()=>set(value+1),'primary')),
    button('Azzera',()=>set(0),'danger'));
}

function links({value,box,update}) {
  const list = node('div');
  const title = field('text','',40);
  const address = field('url','',512);
  address.placeholder = 'https://';
  const warning = message();
  function draw() {
    list.replaceChildren();
    value.forEach((link,index) => {
      const action = external(link.text,link.url);
      action.append(node('small','',new URL(link.url).hostname));
      list.append(line('list-item',action, control('cross','Rimuovi ' + link.text,()=>{
        value.splice(index,1);update(value);draw();
      })));
    });
  }
  box.append(node('p','','Il sito si apre solo con un tocco. Non inserire URL con chiavi o credenziali.'),
    list,entry('Nome',title),entry('Indirizzo HTTPS',address),warning,
    button('Aggiungi collegamento',()=>{
      const url = safeLink(address.value.trim());
      if (!title.value.trim() || !url) {warning.textContent = 'Servono un nome e un indirizzo HTTPS valido.';return;}
      if (value.length >= 8) {warning.textContent = 'Puoi salvare fino a otto collegamenti.';return;}
      value = [...value,{text:title.value.trim(),url}];
      title.value = '';address.value = '';warning.textContent = '';
      update(value);draw();
    },'primary'));
  draw();
}

function eventFace({value,now}) {
  if (!value) return values('Scegli una data','Giorni mancanti');
  const days = dayNumber(value.day)-localDay(now);
  const number = Math.abs(days) + (Math.abs(days) === 1 ? ' giorno' : ' giorni');
  return values(days === 0 ? 'Oggi' : days < 0 ? number + ' fa' : number,value.name);
}
function countdown({value,box,update,close}) {
  const text = field('text',value?.name || '',64);
  const date = field('date',value?.day || '');
  const feedback = message();
  box.append(entry('Nome evento',text),entry('Data',date),feedback,
    button('Salva evento',()=>{
      if (!text.value.trim() || dayNumber(date.value) === null) {
        feedback.textContent='Inserisci un nome e una data valida.';return;
      }
      update({name:text.value.trim(),day:date.value});close();
    },'primary'));
  if (value) box.append(button('Rimuovi evento',()=>{update(null);close();},'danger'));
}

// Extension point for reviewed, bundled code. Layout data never loads JavaScript.
export const widgets = {
  weather:{ face:weatherFace, open: ctx => ctx.climate.detail(ctx) },
  usage:{ face:usageFace, open:usageDetail },
  calendar:{ face:monthFace, open:calendar },
  world:{ face:worldFace, open:world },
  checklist:{ face:listFace, open:checklist },
  note:{ face:({value})=>values(value || 'Scrivi una nota',value ? 'Tocca per modificare' : 'Solo sul dispositivo'),open:note },
  counter:{ face:({value})=>values(String(value),'Tocca per contare'),open:counter },
  links:{ face:({value})=>values(value[0]?.text || 'Aggiungi sito', value.length ? value.length + ' salvati' : 'Accesso rapido'),open:links },
  countdown:{ face:eventFace, open:countdown },
};
