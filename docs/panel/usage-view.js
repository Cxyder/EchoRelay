import { WINDOWS, decode, isExpired, reading, savedReadings } from './limits.js';
import { button, entry, field, line, message, node, smallTime } from './elements.js';

const period = w => w.minutes === 300 ? '5 h' : '7 g';
const label = w => w.provider + ' · ' + period(w);
const fmt = value => new Intl.NumberFormat('it-IT',{maximumFractionDigits:2}).format(value) + '%';
const find = (items,key) => items.find(i=>i.key === key);

export function usageFace({value,now}) {
  const box = node('div','usage-glance');
  const items = savedReadings(value);
  for (const service of ['Codex','Claude']) {
    const row = line('quota-row',node('b','',service));
    let any = false;
    for (const window of WINDOWS.filter(w => w.provider === service)) {
      const current = find(items,window.key);
      if (!current) continue;
      any = true;
      const text = isExpired(current,now) ? 'scaduta' : fmt(current.left);
      row.append(node('span','window-value',period(window) + ' ' + text));
    }
    if (!any) row.append(node('span','unknown','Da inserire'));
    box.append(row);
  }
  return box;
}

export function usageDetail({store,box,update,lan}) {
  const saved = () => savedReadings(store.get('usage'));
  const detail = node('div','usage-body');
  const showReadings = () => {
    detail.replaceChildren();
    for (const item of saved()) {
      const window = find(WINDOWS,item.key);
      const old = isExpired(item,Date.now());
      const info = node('div','record');
      info.append(line('align',node('b','',label(window)),node('strong','',old ? 'Scaduta' : fmt(item.left))));
      if (!old) {
        const bar = node('progress','quota-meter');
        bar.max = 100;
        bar.value = item.left;
        bar.setAttribute('aria-label',label(window) + ' residuo');
        info.append(bar);
      }
      const when = item.reset ? ' · Rinnovo ' + smallTime(item.reset) : ' · Rinnovo sconosciuto';
      info.append(node('p','source','Lettura ' + smallTime(item.at) + when));
      detail.append(info);
    }
  };
  const error = message();
  const code = field('text','',24);
  code.inputMode = 'numeric';
  code.placeholder = '16 cifre';
  code.id = 'usage-code';
  const review = node('div','review');
  function commit(item) {
    const items = saved().filter(row=>row.key !== item.key);
    if (isExpired(item,Date.now())) {
      error.textContent = 'Misura scaduta. Aggiorna il valore.';
      return;
    }
    update([...items,item]);
    code.value = '';
    clear.hidden = false;
    review.replaceChildren();
    error.textContent = 'Lettura salvata sul pannello.';
    showReadings();
  }
  function preview() {
    review.replaceChildren();
    error.textContent = '';
    try {
      const item = decode(code.value,Date.now());
      const w = find(WINDOWS,item.key);
      const newer = find(saved(),item.key);
      if (newer && newer.at > item.at + 60000) throw Error('Hai già una lettura più recente.');
      review.append(node('h3','',label(w) + ' · ' + fmt(item.left) + ' residuo'),
        node('p','',smallTime(item.at) + (item.reset ? ' · Rinnovo ' + smallTime(item.reset) : '')),
        button('Salva lettura',()=>commit(item),'primary'));
    } catch (e) { error.textContent = e.message; }
  }
  code.oninput = () => {review.replaceChildren();error.textContent = '';};
  code.onkeydown = e => { if (e.key === 'Enter') {e.preventDefault();preview();} };
  const manual = node('details');
  const which = node('select');
  for (const w of WINDOWS) which.add(new Option(label(w),w.key));
  const amount = field('number');
  amount.min = 0;
  amount.max = 100;
  amount.inputMode = 'decimal';
  amount.step = '0.01';
  const reset = field('datetime-local');
  const warning = message();
  manual.append(node('summary','','Inserisci a mano'),entry('Servizio e intervallo',which),
    entry('Percentuale rimasta (0–100)',amount),entry('Rinnovo facoltativo, ora locale',reset), warning,
    button('Salva percentuale',() => {
      const item = reading(which.value,amount.valueAsNumber,Date.now(),
        reset.value ? new Date(reset.value).getTime() : null);
      if (!item || !amount.validity.valid) {
        warning.textContent = 'Controlla percentuale e orario di rinnovo nella finestra scelta.';
        return;
      }
      commit(item);
      manual.open = false;
      amount.value = '';
      reset.value = '';
      warning.textContent = '';
    },'primary'));
  const clear = button('Elimina le letture',() => {
    if (!clear.dataset.confirm) {
      clear.dataset.confirm = 'yes';
      clear.textContent = 'Conferma eliminazione';
      return;
    }
    lan.cancel();
    store.set('lan',null);
    update(null);
    lan.refresh();
    clear.hidden = true;
    clear.textContent = 'Elimina le letture';
    delete clear.dataset.confirm;
    showReadings();
    review.replaceChildren();
    code.value = '';
    error.textContent = 'Letture eliminate.';
  },'danger');
  clear.hidden = !saved().length;
  showReadings();
  box.append(node('p','','Percentuali residue, senza collegamento continuo agli account. Ogni lettura fotografa un solo intervallo.'),
    detail,entry('Codice lettura EchoRelay',code),
    node('p','source','Usa il codice numerico fornito dall’assistente o dal convertitore locale. Non inserire password o chiavi API.'),
    button('Controlla codice',preview), error, review, manual, lan.controls(()=>{
      showReadings();clear.hidden = !saved().length;
    }), clear);
  return showReadings;
}
