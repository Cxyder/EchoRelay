# Correggere una frase con il contesto

[Guida completa](INIZIA.it.md) · [Diagnostica del microfono in Silk](https://cxyder.github.io/EchoRelay/mic.html) · [Prove con una parola](WORDS.it.md)

«Dio ramo» da solo è ambiguo. In «come posso costruire un dio ramo per il mio plastico ferroviario» il modellismo fornisce un indizio. EchoRelay può proporre **diorama** senza una voce personale per quell’errore.

![Due versioni della stessa frase e codice di prova. Il testo ricevuto contiene dio ramo e la proposta locale contiene diorama.](images/context.png)

*Esempio sintetico del pannello APL. I test su CPU verificano il trattamento del testo. Il comportamento di ogni Echo va provato fisicamente.*

## Tre modi per provare la stessa frase

| Ingresso | Cosa avviene |
| --- | --- |
| `sh relay.sh interpret` dopo `sh relay.sh local` | Digiti una frase sul server. Funziona senza Amazon. La console attende il modello fino a 60 secondi. |
| «Alexa, prova libera come posso costruire un diorama per il mio plastico ferroviario?» | Il controllo `QuestionIntent` mostra il valore del campo `frase` senza modificarlo. |
| «Alexa, secondo te come posso costruire un diorama per il mio plastico ferroviario?» | `ContextIntent` con `--context` attiva la proposta locale. |

Sul dispositivo pronuncia la parola corretta. Per una prova controllata digita l’errore volutamente nella console. Il riconoscimento di Amazon può cambiare anche tra due ripetizioni identiche. Usa aperture separate quando confronti le prove.

La skill accetta anche domande che cominciano con «come», «perché», «dove», «quanto» e «quando». Per esempio, con «Alexa, come posso osservare le cellule al microscopio?» può arrivare solo «posso osservare le cellule al microscopio». La [documentazione di AMAZON.SearchQuery](https://developer.amazon.com/en-US/docs/alexa/custom-skills/slot-type-reference.html#amazonsearchquery) richiede una formula introduttiva per gli esempi di questo tipo. Se vuoi che il campo includa anche «come», anteponi «secondo te» o «interpreta». La domanda deve comunque arrivare alla skill.

## Come funziona

1. Il server accetta una richiesta Alexa verificata. Per la prova con il modello serve un pannello aperto con `--context` nella stessa sessione. La modalità libera e le prove a parola singola rimangono indipendenti.
2. EchoRelay prende il testo che Alexa ha assegnato al campo `frase`. Non ricostruisce le parole mancanti e non importa la cronologia di altri assistenti.
3. Il programma cerca alternative in un [lessico italiano precompilato](https://www.npmjs.com/package/dictionary-it). Applica le regole per alcune desinenze brevi, comprese forme plurali e verbali. Considera parole divise in due o tre parti, errori di una lettera e alcuni scambi di vocali. Se il primo frammento è una vocale isolata, richiede tre parti e una ricomposizione esatta presente nel lessico. Scarta alcune particelle grammaticali e non seleziona per la modifica frammenti con cifre o iniziali maiuscole. È un filtro prudenziale, non una garanzia per nomi propri, quantità o significato.
4. Se esistono alternative, [Qwen3 4B Instruct](https://ollama.com/library/qwen3:4b-instruct) confronta la frase completa ricevuta e al massimo due proposte. La scelta avviene tramite [risposta strutturata di Ollama](https://docs.ollama.com/capabilities/structured-outputs). Zero conserva l’originale. Le altre scelte corrispondono a una sola sostituzione. Il modello non può generare testo libero da pronunciare o eseguire azioni.
5. Il pannello mostra il valore ricevuto e la proposta. Il registro conserva l’esito, senza testo. Il risultato della prova temporale resta separato dalla qualità della parola.

Il metodo usa la frase corrente. Non richiede una lista personale di errori. Se la parola desiderata resta fuori dalle due alternative, il modello non può selezionarla. Due frammenti possono essere riuniti se nel lessico esiste una forma plurale compatibile. Le proposte vanno comunque controllate. Quando Alexa risponde da sola o inoltra la domanda altrove, EchoRelay non riceve testo da esaminare.

## Tempi ed esiti

[Alexa concede circa otto secondi](https://developer.amazon.com/en-US/docs/alexa/custom-skills/send-the-user-a-progressive-response.html) per rispondere. Il server riserva al modello al massimo 4800 ms, ridotti se la verifica precedente ha impiegato tempo. Riporta l’originale se il risultato non è disponibile. La CLI di testo usa un limite più lungo e riporta il tempo effettivo in `ms`. Quando il modello completa la scelta, `withinVoiceBudget` indica se il tempo rientra nei 4800 ms. Negli altri casi vale `null`. Il controllo locale esclude i tempi della rete e della verifica della richiesta Amazon.

| `contextResult` nel report | Interpretazione |
| --- | --- |
| `suggested` | Una proposta è arrivata. La correttezza va giudicata da chi ha parlato. |
| `retained` | Il modello ha scelto la frase originale. |
| `no-candidate` | Nessuna alternativa disponibile. Il modello non è stato chiamato. |
| `short` / `long` / `missing` | Il campo ha meno di cinque parole, supera 128 caratteri o è vuoto. |
| `busy` / `timeout` | Modello occupato o tempo esaurito. |
| `unavailable` / `invalid` | Modello non raggiungibile, versione diversa, input o risposta non validi. |
| `different-session` / `disabled` | Manca la sessione originale o la modalità locale è spenta. |
| `pending` | Evento ricevuto, risultato ancora assente. Può restare così dopo un arresto improvviso. |

`sh relay.sh benchmark` elabora le [40 frasi sintetiche](../tools/benchmark.mjs) usando il limite vocale. Conta a parte gli errori corretti, mancati e corretti male, i controlli alterati e le richieste incomplete. I tempi delle inferenze concluse escludono gli input che non richiedono il modello. Il gruppo è piccolo e usato durante lo sviluppo. Non misura la precisione della trascrizione di Alexa, la qualità italiana generale o la durata di una sessione reale.

### Verifica facoltativa delle sessioni

Dopo `sh relay.sh local`, dalla cartella del progetto, puoi eseguire un secondo controllo con 18 frasi diverse. La simulazione passa dal controller e dal registro in memoria, salta in avanti di 15 secondi e interroga il modello reale. Controlla l’identità della sessione e l’arrivo del comando. Non usa i microfoni, la console Amazon o l’endpoint HTTPS.

```sh
docker compose run --rm --no-deps -T relay node --input-type=module < test/local-session.mjs
```

Le righe `SESSION` mostrano ciascun risultato. `SESSION_TOTAL` riassume i casi. Le frasi di controllo e le risposte attese sono nel [file di prova](../test/local-session.mjs). Le risposte attese non vengono passate al modello.

### Risultati riproducibili

La [prova su GitHub Actions](https://github.com/Cxyder/EchoRelay/actions/runs/52612784758) ha eseguito il codice della [revisione 628e786](https://github.com/Cxyder/EchoRelay/commit/628e78622be2b0ed9ef677d84a54f8d4a5f1fd6c) su Linux x86-64 con quattro CPU logiche disponibili, Ollama 0.40.26 e `qwen3:4b-instruct`. I pesi erano già caricati durante le misure.

| Prova | Correzioni attese ottenute | Controlli invariati | Incomplete |
| --- | --- | --- | --- |
| Confronto di 40 frasi | 16 su 16 | 24 su 24 | 0 |
| 18 sessioni simulate | 9 su 9 | 9 su 9 | 0 |

Il modello ha valutato 50 frasi. Per le altre otto il programma non ha trovato alternative o ha chiesto più contesto. Sulle 33 inferenze del primo gruppo il tempo mediano è stato 2495 ms e il massimo 3725 ms. Nessuna prova misura la latenza fra un Echo fisico e Amazon.

**Sono esempi di sviluppo, non una stima di accuratezza.** Il secondo gruppo ha fatto emergere il caso «e ner gia». Il risultato riportato è successivo alla correzione della regola sulle vocali isolate. Una frase mai vista può ancora restare sbagliata o produrre un suggerimento errato. Per misurare l’utilità reale annota anche le richieste che Alexa non consegna e valuta altre frasi prima di adattare il codice.

## Dati e servizi

- Il download iniziale richiede Internet. I file dei pesi di Qwen occupano circa 2,5 GB, oltre alle immagini Docker. La modalità standard non li scarica.
- Il container che esegue Ollama è connesso solo alla rete Docker interna, senza porte pubblicate. La [modalità senza cloud](https://docs.ollama.com/faq) è abilitata. Il downloader temporaneo usa una rete separata e non riceve le frasi. Il modello viene tenuto in memoria tra le prove fino all’arresto del servizio. Dopo un riavvio controlla di nuovo i tempi.
- Per la prova in console il testo rimane sull’host. Non inserire dati personali nel terminale condiviso. L’audio originale dell’Echo non è disponibile agli sviluppatori di skill, come chiariscono le [FAQ Amazon](https://digprjsurvey.amazon.com/csad/help/node/201602230). Nel percorso vocale Amazon riceve anche la risposta contenente testo e istruzioni di visualizzazione. L’eventuale tunnel transita da Cloudflare.
- Il codice di EchoRelay è MIT. I dati opzionali `dictionary-it@2.0.0` sono forniti separatamente con licenza GPL-3.0. La modalità locale legge i lemmi e alcune regole di flessione dai file `index.dic` e `index.aff`. Conserva il file `license` del pacchetto. Il modello e il runtime mantengono le rispettive licenze.

Per un futuro assistente che capisca direttamente il significato della richiesta, conviene passare la frase originale e l’eventuale alternativa come ipotesi distinte. Per un’azione con conseguenze servirà confermare i dati incerti. Questo prototipo non collega servizi esterni di conversazione.
