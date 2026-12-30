import { accents, catalog, layout, readLayout, preset, codeFor } from './config.js';
import { button, entry, field, line, node, control, message, icon } from './elements.js';

export function editLayout({box, initial, apply, reset, defaults}) {
  let draft = layout(initial);
  let custom = true;
  const note = message();
  const quick = node('details','preset');
  const short = field('text','',13);
  short.autocomplete = 'off';
  short.inputMode = 'numeric';
  short.placeholder = 'Es. 10123';
  short.id = 'layout-code';
  const explain = message();
  quick.append(node('summary','','Codice disposizione'),entry('Codice breve dell’assistente',short),
    node('p','source','Modifica ordine, colore e secondi. Ripristina nomi e fuso orario standard. I tuoi dati restano qui.'),
    button('Mostra anteprima',()=>{
      try {
        draft = preset(short.value);
        dirty();
        pasted = false;
        json.value = '';
        draw();
        quick.open = false;
        note.textContent = 'Anteprima caricata. Salva per applicarla.';
      } catch (e) { explain.textContent = e.message; }
    }),explain);
  quick.ontoggle = () => {
    if (!quick.open) return;
    try {
      const code = codeFor(draft);
      explain.textContent = code ? 'Codice attuale · ' + code : 'Per conservare i nomi personalizzati usa il JSON.';
    } catch (e) {explain.textContent=e.message;}
  };
  const options = node('div','editors');
  const choices = node('div','add-choices');
  const colors = node('select');
  const seconds = field('checkbox');
  const json = field('textarea','',8192);
  json.spellcheck = false;
  json.rows = 7;
  json.id = 'layout-json';
  let pasted = false;
  json.oninput = () => { pasted = true; };
  const dirty = () => {
    custom = true;
    note.textContent = '';
    if (!pasted && !json.closest('details')?.open) json.value = '';
  };
  for (const [k,v] of Object.entries(accents)) colors.add(new Option(v,k));
  seconds.onchange = () => {dirty(); draft.seconds = seconds.checked;};
  colors.onchange = () => {dirty(); draft.accent = colors.value;};
  function draw() {
    seconds.checked = draft.seconds;
    colors.value = draft.accent;
    options.replaceChildren();
    choices.replaceChildren();
    const items = draft.widgets;
    function move(index, delta) {
      dirty();
      const [item] = items.splice(index,1);
      items.splice(index + delta,0,item);
      draw();
      options.querySelectorAll('input')[index+delta].focus({preventScroll:true});
    }
    items.forEach((widget, index) => {
      const row = node('div','edit-row');
      const name = field('text',widget.title,32);
      name.setAttribute('aria-label','Titolo ' + (index + 1));
      name.oninput = () => {dirty(); widget.title = name.value;};
      const up = control('up','Sposta su ' + widget.title,()=>move(index,-1));
      const down = control('down','Sposta giù ' + widget.title,()=>move(index,1));
      const remove = control('cross','Nascondi ' + widget.title,()=>{
        dirty();items.splice(index,1);draw();
      });
      up.disabled = index === 0;
      down.disabled = index === items.length - 1;
      remove.disabled = items.length === 1;
      row.append(icon(widget.type),name,up,down,remove);
      options.append(row);
      if (widget.type === 'world') {
        const zone = field('text',widget.zone,64);
        zone.oninput = () => {dirty();widget.zone = zone.value.trim();};
        options.append(entry('Fuso orario, es. Europe/Rome',zone));
      }
    });
    for (const item of catalog) {
      if (items.some(w => w.type === item.type) || items.length >= 9) continue;
      choices.append(button('+ ' + (item.type === 'world' ? 'Fuso orario' : item.title),()=>{
        dirty();
        let id = item.id;
        let i = 1;
        while (items.some(w => w.id === id)) id = item.id + '-' + i++;
        items.push({...item,id});
        draw();
      }));
    }
    if (!choices.children.length) choices.append(node('p','','Hai aggiunto tutti i widget disponibili.'));
  }
  const transfer = node('details');
  const feedback = message();
  function exportConfig() {
    try { json.value = JSON.stringify(layout(draft),null,2); }
    catch (e) {feedback.textContent = e.message;}
  }
  transfer.ontoggle = () => {if (transfer.open && !pasted) exportConfig();};
  const copy = button('Copia JSON',async () => {
    try {
      json.value = JSON.stringify(layout(draft), null, 2);
      pasted = false;
      await navigator.clipboard.writeText(json.value);
      feedback.textContent = 'Configurazione copiata.';
    } catch {
      json.focus();json.select();
      feedback.textContent = 'Controlla i campi e copia manualmente il testo.';
    }
  });
  const preview = button('Carica bozza',()=>{
    try {
      draft = readLayout(json.value);
      pasted = false;
      dirty();draw();
      feedback.textContent = 'Bozza caricata. Controllala, poi salva.';
    } catch (e) {feedback.textContent = e.message;}
  });
  transfer.append(node('summary','','Configura con un assistente AI'),
    node('p','','Puoi passare all’assistente la disposizione dei widget. Include titoli e fusi orari. Non include note, località meteo, limiti, attività o link.'),
    entry('Disposizione in JSON',json), line('pair',copy,preview), feedback);
  const save = button('Salva disposizione',()=>{
    try {
      if (custom) apply(layout(draft)); else reset();
    } catch (e) { note.textContent = e.message; }
  },'primary');
  box.append(node('p','source','Le modifiche restano in questo browser. Chi usa lo schermo può leggere la pagina personale.'),quick,
    node('h3','','In ordine di visualizzazione'),options,
    node('p','source','Tre widget per schermata. Nasconderli conserva i dati.'),
    node('h3','','Aggiungi'),choices,
    entry('Colore',colors),entry('Mostra i secondi',seconds),transfer,
    button('Ripristina disposizione del progetto',()=>{
      draft = layout(defaults);
      draw();custom = false;
      json.value = '';
      note.textContent = 'Premi Salva per tornare alla disposizione del progetto.';
    }),line('stick',note,save));
  draw();
}
