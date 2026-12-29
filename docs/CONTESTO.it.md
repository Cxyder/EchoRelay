# Correggere una frase con il contesto

[Guida completa](INIZIA.it.md) · [Test del microfono in Silk](https://cxyder.github.io/EchoRelay/) · [Prove con una parola](WORDS.it.md)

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
3. Il programma cerca alternative simili nel [lessico italiano precompilato](https://www.npmjs.com/package/dictionary-it). Considera parole divise in due o tre parti, errori di una lettera e alcuni scambi di vocali. Scarta alcune particelle grammaticali e non seleziona per la modifica frammenti con cifre o iniziali maiuscole. È un filtro prudenziale, non una garanzia per nomi propri, quantità o significato.
4. Se esistono alternative, [Qwen3 4B Instruct](https://ollama.com/library/qwen3:4b-instruct) confronta la frase completa ricevuta e al massimo due proposte. La scelta avviene tramite [risposta strutturata di Ollama](https://docs.ollama.com/capabilities/structured-outputs). Zero conserva l’originale. Le altre scelte corrispondono a una sola sostituzione. Il modello non può generare testo libero da pronunciare o eseguire azioni.
5. Il pannello mostra il valore ricevuto e la proposta. Il registro conserva l’esito, senza testo. Il risultato della prova temporale resta separato dalla qualità della parola.

Il metodo usa la frase corrente. Non richiede una lista personale di errori. Se la parola desiderata non esiste nel lessico o resta fuori dalle due alternative, il modello non può selezionarla. Non risolve una domanda che Alexa capisce male nella sua interezza, risponde da sola o invia ad altro software.

## Tempi ed esiti

[Alexa concede circa otto secondi](https://developer.amazon.com/en-US/docs/alexa/custom-skills/send-the-user-a-progressive-response.html) per rispondere. Il server riserva al modello al massimo 4800 ms, ridotti se la verifica precedente ha impiegato tempo. Riporta l’originale se il risultato non è disponibile. La CLI di testo usa un limite più lungo e riporta il tempo effettivo in `ms`.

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

## Dati e servizi

- Il download iniziale richiede Internet. I file dei pesi di Qwen occupano circa 2,5 GB, oltre alle immagini Docker. La modalità standard non li scarica.
- Il container che esegue Ollama è connesso solo alla rete Docker interna, senza porte pubblicate. La [modalità senza cloud](https://docs.ollama.com/faq) è abilitata. Il downloader temporaneo usa una rete separata e non riceve le frasi. Il modello viene tenuto in memoria tra le prove fino all’arresto del servizio. Dopo un riavvio controlla di nuovo i tempi.
- Per la prova in console il testo rimane sull’host. Non inserire dati personali nel terminale condiviso. L’audio originale dell’Echo non è disponibile agli sviluppatori di skill, come chiariscono le [FAQ Amazon](https://digprjsurvey.amazon.com/csad/help/node/201602230). Nel percorso vocale Amazon riceve anche la risposta contenente testo e istruzioni di visualizzazione. L’eventuale tunnel transita da Cloudflare.
- Il codice di EchoRelay è MIT. I dati opzionali `dictionary-it@2.0.0` sono forniti separatamente con licenza GPL-3.0. La modalità locale legge i lemmi dal file `index.dic` e conserva il file `license` del pacchetto. Il modello e il runtime mantengono le rispettive licenze.

Per un futuro assistente che capisca direttamente il significato della richiesta, conviene passare la frase originale e l’eventuale alternativa come ipotesi distinte. Per un’azione con conseguenze servirà confermare i dati incerti. Questo prototipo non collega servizi esterni di conversazione.
