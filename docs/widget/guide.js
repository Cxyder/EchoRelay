import { widgetFiles } from './files.js';

const button = document.getElementById('copy');
const note = document.getElementById('result');
const plain = document.getElementById('plain');

async function file(path) {
  const response = await fetch(path, {credentials:'omit'});
  if (!response.ok) throw Error(path);
  return response.text();
}

function download(id, text, name) {
  const link = document.getElementById(id);
  link.href = URL.createObjectURL(new Blob([text], {type:'application/json'}));
  link.download = name;
}

async function load() {
  const [doc, meta] = await Promise.all([file('./EchoRelay.json'),file('./manifest.json')]);
  const {source,metadata,target,custom} = widgetFiles(doc, meta, location.href);
  if (custom) {
    document.getElementById('manual').textContent = target;
    download('document-file',source,'EchoRelay.json');
    download('metadata',metadata,'manifest.json');
    note.textContent = 'Il widget aprirà ' + target;
  }
  button.hidden = false;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(source);
      note.textContent = 'Codice copiato. Incollalo nell’editor di widget Amazon.';
      plain.hidden = true;
    } catch {
      note.textContent = 'Copia il testo selezionato o scarica il file JSON.';
      plain.value = source;
      plain.hidden = false;
      plain.focus();
      plain.select();
    }
  };
}

load().catch(() => {
  note.textContent = 'Personalizzazione non disponibile. I file originali aprono cxyder.github.io/EchoRelay/.';
});
