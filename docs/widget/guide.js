const button = document.getElementById('copy');
const note = document.getElementById('result');
const plain = document.getElementById('plain');

async function load() {
  const response = await fetch('./EchoRelay.json', {credentials:'omit'});
  if (!response.ok) return;
  const source = await response.text();
  if (JSON.parse(source).type !== 'APL') return;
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

load().catch(() => { note.textContent = 'Copia non disponibile. Riprova il download con una connessione attiva.'; });
