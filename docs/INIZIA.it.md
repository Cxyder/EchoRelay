# Provare EchoRelay in italiano

[Apri il test in Silk](https://cxyder.github.io/EchoRelay/?v=2) · [Modello per Alexa](../skill/it-IT.json) · [Come funziona la correzione](CONTESTO.it.md) · [Come leggere il registro](EVIDENCE.md)

**Parti dal test del microfono.** Bastano l’Echo e quattro secondi. Poi puoi scegliere se provare il modello locale con testo digitato o collegare una skill di sviluppo. Le tre prove sono indipendenti.

| Prova | Che cosa puoi verificare | Cosa ti serve |
| --- | --- | --- |
| Browser | Se Silk riceve un segnale dal microfono in primo piano | Echo Show con accesso a Internet |
| Frase locale | Se il modello trova una correzione in tempo | Server Linux con Docker |
| Skill italiana | Se il servizio riceve la domanda, in quale sessione e con quale testo | Echo Show, server Linux, account Amazon Developer e HTTPS |

EchoRelay è un prototipo diagnostico. La skill legge un codice di controllo e può proporre una parola in base alla frase. Non fornisce risposte generali, non si collega a Dot o Muse e non installa un altro sistema operativo.

## 1. Controlla il microfono senza server

1. Sull’Echo Show di’ **«Alexa, apri Silk»**. Digita `cxyder.github.io/echorelay` nella barra degli indirizzi. Le maiuscole e le minuscole del nome del progetto portano alla stessa pagina. Se vedi una copia precedente, apri [il test v2](https://cxyder.github.io/EchoRelay/?v=2) e verifica la dicitura **Test microfono · v2**. Controlla di aver aperto la pagina sull’Echo, perché la prova misura il dispositivo che la esegue.
2. Lascia libero il microfono, tocca **Avvia il test** e consenti l’accesso se richiesto. Conta da uno a quattro.
3. Leggi la dicitura sopra il titolo. Ripeti in silenzio per vedere se il rumore di fondo basta a far scattare il test.

![Schermata iniziale della prova del microfono](images/silk.png)

| Esito | Significato e passo successivo |
| --- | --- |
| Segnale | Sono arrivate variazioni audio. Ripeti con voce e silenzio. Resta da verificare la qualità del parlato e cosa succede quando Silk perde il primo piano. |
| Silenzio | Il browser ha aperto una traccia con segnale debole o nullo. Controlla il tasto muto e riprova da vicino. |
| Solo accesso | È arrivata una traccia, ma Web Audio non ne ha misurato i campioni. |
| Bloccato | Permesso negato dal sito, dal browser o dal sistema. Controlla i permessi di Silk, se disponibili. |
| API assente / Assente | Il browser non offre la richiesta di accesso oppure non trova un ingresso audio utilizzabile. |
| Occupato | Il browser non riesce a leggere l’ingresso. Termina eventuali chiamate o altre prove audio e ripeti. |
| Contesto / Attesa / Interrotto / Errore | Apri direttamente l’indirizzo HTTPS, lascia la pagina in primo piano e ripeti. |

Il test chiede solo l’audio e misura il livello in memoria. Ferma le tracce alla fine, all’interruzione e quando la pagina viene nascosta. Non registra file, non invia campioni e non trascrive. GitHub serve i file della pagina. Un segnale può provenire da rumori anche senza voce. Il test non dimostra l’ascolto continuo, il riconoscimento di una parola di attivazione o il funzionamento in background.

### Se hai accettato il microfono ma Silk lo nega

Un consenso nella finestra del browser e l’apertura di una traccia audio sono due passaggi distinti. Tocca **Avvia il test** una volta e attendi l’esito. **Interrompi** ferma la prova corrente. Non devi toccarlo per concludere i quattro secondi.

1. Controlla che il tasto fisico del microfono non sia su muto. La fotocamera non serve.
2. Leggi il nome e il messaggio dell’errore. Confronta **Permesso prima**, **Permesso dopo**, **Regola pagina** e **Traccia audio**.
3. Se leggi **Da chiedere** prima e dopo, **Permette**, **Mai aperta** e `NotAllowedError · Permission denied`, il consenso non risulta confermato. La regola della pagina consente la richiesta. L’errore non distingue un blocco di sistema da una decisione del browser. Se hai già accettato, prova una sola riapertura di Silk. Se si ripete, la registrazione via browser non è disponibile in quella configurazione. Il modello non può intervenire.
4. Con **Negato** cerca nel menu del sito o nelle impostazioni di Silk il permesso Microfono di `cxyder.github.io`, se presente. Reimposta solo quello, riapri la pagina in primo piano e riprova. Non serve cancellare tutti i dati del browser.
5. Con **Consentito**, **Permette** e **Mai aperta**, il browser espone un consenso, ma non ha consegnato la traccia. Se appare `Permission denied by system`, controlla i permessi di Silk sul dispositivo, se disponibili. Chiudi le chiamate, esci da Silk e riaprilo una volta. Ripetere il consenso del sito può non servire.
6. Con **Blocca** il browser segnala una regola che impedisce la richiesta. **Non indicato** significa che il dato non è disponibile. Nessuno di questi messaggi prova da solo che tutti gli Echo della stessa generazione si comportino allo stesso modo.

Il nome [NotAllowedError](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) copre più cause. Le informazioni mostrate dipendono dalle [funzioni del browser](https://developer.mozilla.org/en-US/docs/Web/API/Permissions/query). Il test non tenta di modificare i permessi. L’indirizzo breve è gestito da [una repo separata](https://github.com/Cxyder/cxyder.github.io) per il dominio originale. Chi clona il progetto può usare direttamente l’URL del proprio sito.

**Un esito negativo non impedisce di provare la skill.** Il sistema Alexa gestisce i propri microfoni separatamente dal browser.

## 2. Scegli un host per le prove successive

Usa un host Linux sempre acceso con Docker Engine, Git, Compose v2 con supporto per `--wait` e orologio sincronizzato. I test su GitHub usano Linux x86-64. Il modello richiede più risorse della sola dashboard. Per il primo tentativo consigliamo un mini PC o NAS con almeno 8 GB di RAM disponibili e 20 GB di disco libero. È un margine pratico, non una specifica minima verificata. La prova locale ti dice se la tua CPU è abbastanza veloce. Non serve Windows.

Con hardware e connettività già disponibili puoi effettuare le prove senza costi aggiuntivi per API o hosting. Restano a tuo carico il server, la corrente e la connessione. Non servono un account AWS, una carta per le API AI o un account Cloudflare per la prova temporanea.

Esegui tutti i comandi sul server, dalla cartella del progetto.

```sh
docker compose version
git clone https://github.com/Cxyder/EchoRelay.git
cd EchoRelay
sh relay.sh demo
```

Se avevi già clonato il progetto, entra nella tua copia pulita del ramo `main` e usa `git pull --ff-only`. La [demo](../tools/demo.mjs) usa solo eventi e tempo simulati. Controlla che mostri `delaySeconds` pari a 28800 e `unconfirmed`. Non dimostra otto ore di funzionamento dell’Echo.

## 3. Prova frasi intere senza Alexa

Salta questo punto se vuoi misurare soltanto la durata della dashboard. Il primo comando scarica Ollama e circa 2,5 GB di pesi del modello. Il server può impiegare alcuni minuti. Il comando non apre porte pubbliche.

```sh
sh relay.sh local
sh relay.sh interpret
```

Al prompt scrivi **come funziona il micro scopio per vedere le cellule** e premi Invio. Il testo contiene un errore simulato. Cerca `suggested` e `microscopio`. Esegui di nuovo `sh relay.sh interpret` con una frase già corretta e con un tuo esempio. Non è necessario modificare il dizionario.

```sh
sh relay.sh benchmark
```

Il confronto usa 40 frasi sintetiche. Leggi anche `incomplete` e `falseSuggestion`. Se il modello supera spesso 4800 ms, la skill potrebbe non riuscire a mostrare una proposta in tempo. Se compare `unavailable`, riprova `sh relay.sh local`. Con `short` aggiungi dettagli finché la parte ricevuta contiene almeno cinque parole. La prova digitata può attendere più a lungo. [Dettagli e limiti del modello](CONTESTO.it.md).

## 4. Crea la skill di sviluppo

1. Apri la [console Alexa Developer](https://developer.amazon.com/alexa/console/ask) con lo stesso account Amazon usato sull’Echo. Se necessario, completa la [registrazione gratuita](https://developer.amazon.com/en-US/docs/alexa/ask-overviews/create-developer-account.html).
2. Crea una skill **Custom**, lingua **Italiano (IT)**, nome visualizzato **EchoRelay**. Scegli hosting proprio (**Provision your own**) e un modello vuoto.
3. In **Build → Interfaces** abilita **Alexa Presentation Language** e salva.
4. In **Interaction Model → JSON Editor** incolla tutto il [JSON italiano](../skill/it-IT.json). Salva e avvia **Build Model**. Se avevi creato la prima versione della skill, sostituisci il vecchio modello e ricostruiscilo. Cerca `ContextIntent` per confermare l’aggiornamento.
5. Copia lo **Skill ID**. Inizia con `amzn1.ask.skill.`. Torna sul server. Tieni riservati ID, file `.env` e indirizzo temporaneo.

## 5. Collega l’Echo

```sh
sh relay.sh quick passive 15s --context
```

Se vuoi la sola dashboard usa `sh relay.sh quick passive 15s -`. Alla prima richiesta incolla solo lo Skill ID. Il file `.env` rimane sull’host. Il comando `quick` apre un [tunnel HTTPS temporaneo](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). Cloudflare gestisce il traffico. L’indirizzo e la disponibilità possono cambiare. Se disponi già di un dominio e di un proxy, usa `start` e segui le [istruzioni HTTPS](PROVA.it.md#opzione-con-proxy-proprio).

1. Copia l’intero indirizzo HTTPS stampato dal server, compreso `/alexa`. **GitHub Pages ospita solo il test del microfono.** Il suo URL non può ricevere le richieste della skill.
2. In **Build → Endpoint** scegli **HTTPS**, inserisci l’URL nella regione predefinita e seleziona l’opzione wildcard per un certificato `*.trycloudflare.com`. Salva.
3. In **Test** attiva **Development**. Verifica che la skill di sviluppo sia abilitata sull’account dell’Echo e che la lingua sia italiano. Non serve pubblicarla sullo store.
4. Di’ **«Alexa, apri pannello vocale»**. Annota l’ID di otto caratteri. Al termine della risposta avvia un cronometro indipendente.
5. Dopo 15 secondi guarda se è visibile lo stesso pannello e chiedi **«Alexa, come posso osservare le cellule al microscopio?»**. Pronuncia normalmente la parola intera. Puoi iniziare anche con «perché», «dove», «quando», «quanto», «secondo te» o «interpreta». Il modello riceve solo la parte dopo l’inizio della domanda. Usa almeno cinque parole dopo il prefisso.
6. Annota il codice di quattro cifre udito. Serve a verificare che EchoRelay abbia ricevuto la domanda nella stessa sessione. Se Alexa risponde per conto suo, annota l’assenza del codice e verifica il registro prima di riaprire la skill.

## 6. Registra una prova e ripetila

```sh
sh relay.sh report
sh relay.sh note 32db91a7 visible bare 4172
sh relay.sh report --json 32db91a7
```

Sostituisci ID e codice con quelli effettivi. Usa `gone` se il pannello è sparito, `named` se hai detto il nome della skill e `none` se non hai sentito il codice. La nota si inserisce una sola volta. [Tutti i campi e gli esiti](EVIDENCE.md).

Controlla `sameSession`, `delaySeconds` e `contextResult` separatamente. Una proposta sbagliata non esclude che la domanda sia arrivata alla skill. Un esito `corroborated-at-checkpoint` conferma i riscontri a quell’istante. Non dimostra visibilità continua.

Per ogni riga apri una **nuova prova**, verifica l’URL e ripeti i punti 5 e 6. Per isolare un errore di riconoscimento o di configurazione, prova anche `sh relay.sh quick passive 15s -` con «Alexa, qual è il codice del pannello?».

| Comando sul server | Attesa prima di parlare |
| --- | --- |
| `sh relay.sh quick passive 1 --context` | 1 minuto |
| `sh relay.sh quick held 1 --context` | 1 minuto con blocco temporaneo del timer dello schermo |
| `sh relay.sh quick passive 30 --context` | 30 minuti |
| `sh relay.sh quick passive 480 --context` | 8 ore, prova A |
| `sh relay.sh quick held 480 --context` | 8 ore, prova B |

Se a un minuto entrambe le modalità falliscono regolarmente, chiarisci prima il motivo. [Amazon descrive fino a 30 secondi aggiuntivi](https://developer.amazon.com/en-US/docs/alexa/custom-skills/manage-skill-session-and-session-attributes.html) per una sessione con microfono chiuso. [Il timer dello schermo](https://developer.amazon.com/en-US/docs/alexa/alexa-presentation-language/apl-base-command-properties.html#screenlock) e la sessione vocale sono separati. La skill non può imporsi come assistente italiano predefinito.

## 7. Ferma il servizio

```sh
sh relay.sh stop
```

Il comando chiude anche il tunnel e spegne il modello. Conserva i pesi e il registro nei volumi Docker. Quando concludi le prove, disattiva **Development** nella console ed elimina o sostituisci l’endpoint temporaneo. Evita di condividere il database, l’URL, screenshot con identificativi o frasi personali.

## Se vuoi proprio sostituire Alexa

L’[elenco dei modelli di Echo Dot Assist](https://github.com/Gamer92000/echo-dot-assist/blob/main/devices/MODELS.md) distingue l’Echo Show 8 di terza generazione, R85SD6, dalle prime due. Al momento della verifica la terza generazione non è supportata. Un fork della skill non installa software sul dispositivo.

Se Silk dà **Segnale**, il passo successivo è verificare la trascrizione di un campione volontario in primo piano. La pagina pubblicata si limita a misurare il livello audio. Non sostituisce Alexa, neppure se il test riesce.

Se vuoi togliere Amazon dal percorso vocale e puoi usare il microfono di un vecchio telefono Android, esiste una strada separata. Il telefono raccoglie la voce. Puoi usare l’Echo come pannello finché resta visibile.

1. Su un’istanza compatibile di Home Assistant installa e avvia **Whisper** per la trascrizione libera e **Piper** per la voce. Abbinali tramite l’integrazione Wyoming. Le [istruzioni ufficiali per la voce locale](https://www.home-assistant.io/voice_control/voice_remote_local_assistant/) descrivono i requisiti della piattaforma.
2. In **Impostazioni → Assistenti vocali** crea un assistente italiano, scegli il motore di conversazione e seleziona Whisper e Piper in italiano. Per domande generali puoi valutare [l’integrazione Ollama](https://www.home-assistant.io/integrations/ollama/) con un suo server locale. L’istanza privata di EchoRelay è isolata e serve solo a scegliere correzioni.
3. Sul telefono prova prima Assist con il pulsante. Se vuoi attivarlo a voce, segui la [procedura Android](https://www.home-assistant.io/voice_control/android/). La funzione è sperimentale, richiede Assist come assistente predefinito e aumenta il consumo di batteria.

Questa configurazione non trasferisce il contesto di Dot o Muse. Non richiede di modificare il firmware dell’Echo.
