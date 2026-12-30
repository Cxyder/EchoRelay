# EchoRelay sul tuo Echo Show

[Apri il pannello in Silk](https://cxyder.github.io/EchoRelay/apri.html) · [Prova il widget Alexa](https://cxyder.github.io/EchoRelay/widget/) · [Codice sorgente](../README.md)

## Parti dallo Show

1. Di’ **«Alexa, apri Silk»** e digita `cxyder.github.io/echorelay`. Sul sito originale puoi usare anche le maiuscole. Se usi una versione precedente, termina prima la prova che vuoi conservare e apri [l’aggiornamento](https://cxyder.github.io/EchoRelay/apri.html) con Internet attivo. Non cancellare i dati di Silk.
2. Quando vedi l’orologio sul lago, tocca **Avvia in locale**. Se avevi già attivato il pannello, trovi direttamente le schede **Oggi** e **Personale**. L’Echo esegue il codice nel browser. Per il primo accesso serve Internet. Puoi tenere il PC spento.
3. Tocca la scritta in basso a destra per leggere cosa ha salvato il browser. Su uno schermo stretto la trovi sotto i pulsanti. Salva nei preferiti, se disponibili, l’indirizzo finale `https://cxyder.github.io/EchoRelay/`. L’indirizzo breve deve prima passare da un’altra pagina e può richiedere la rete.
4. Se trovi **Installa app**, puoi chiedere al browser di aggiungere l’app web. Conferma nel riquadro di sistema se compare. Se il tasto manca, puoi usare il pannello in Silk. Avviarlo nel browser non installa software di sistema.

![Orologio e comandi di EchoRelay nel browser](images/panel.png)

*Anteprima in Chromium. Il tuo dispositivo può mostrare pulsanti diversi.*

| Cosa leggi | Cosa ha verificato il pannello |
| --- | --- |
| Copia offline pronta | Il browser ha confermato i file necessari alla pagina principale. Può rimuoverli per liberare spazio. Il widget Amazon e la sua guida richiedono la rete. |
| Solo online | Il codice funziona nella scheda aperta. Per riaprirla serve Internet. |
| Copia da verificare | Il salvataggio non è confermato. Con la rete attiva tocca la scritta e poi **Riprova il salvataggio**. |
| Installazione confermata | Il browser ha comunicato che ha installato la web app. Alexa mantiene il controllo del sistema. |

Usa l’icona con i cursori per aprire **Impostazioni**. Le quattro parentesi aprono lo schermo intero se disponibile. **Timer** avvia un conto alla rovescia visivo da 5, 15, 25 o 60 minuti. È silenzioso e non può svegliare il dispositivo. Per tornare all’orologio tocca **Azzera**.

## Crea la tua pagina personale

**Oggi** mostra un calendario, un orologio di esempio e l’accesso al meteo. **Personale** conserva i dati su questo browser. Quando torni a Oggi non vedi città, consumi o attività. Chiunque abbia accesso allo schermo può riaprire Personale. L’ultima scheda resta selezionata. Non è previsto un account né un PIN.

1. Tocca **Personale** e la matita. Puoi cambiare titoli, ordine, colore e visualizzazione dei secondi. Tocca la croce per nascondere un widget, il più per aggiungerlo. Salva. Se hai più di tre widget, scorri di lato o usa le frecce.
2. Per una modifica assistita descrivi la disposizione desiderata a un agente che abbia letto [le istruzioni del progetto](../AGENTS.md). Scegli **Codice disposizione**. Prova `101234` per meteo, limiti AI, lista e nota. Controlla l’anteprima e salva. Il codice non contiene i dati personali. I nomi e il fuso orario tornano ai valori standard.
3. Per titoli e fusi personalizzati usa **Configura con un assistente AI**. Il JSON contiene solo la struttura. Controlla comunque che i titoli non contengano informazioni riservate. Carica la bozza, controlla il risultato e salva. Per tornare ai valori del progetto usa **Ripristina disposizione del progetto** e salva.

![Esempio in Chromium con città, letture e attività di prova](images/personal.png)

*Dati sintetici. Nessuna lettura è precompilata sulla pagina pubblica.*

**Meteo** cerca una città quando premi Cerca. La ricerca invia il testo a [Open-Meteo](https://open-meteo.com/en/docs/geocoding-api). Dopo la scelta, la pagina chiede le [previsioni](https://open-meteo.com/en/docs) per le coordinate approssimate della città mentre il widget è visibile, normalmente ogni 30 minuti. Non chiede il GPS. Senza rete mostra l’ultima lettura disponibile. Tocca **Dimentica città** per rimuoverla. Dati meteo e località da Open-Meteo e [GeoNames](https://www.geonames.org/), con [attribuzione CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). La [versione gratuita](https://open-meteo.com/en/terms) è per uso non commerciale.

**Limiti AI** mostra la quota rimasta di Codex e Claude per le finestre disponibili. Inserisci una percentuale o controlla il codice di 16 cifre della lettura. Non sono valori in tempo reale. [Come ottenere i dati e usare la versione per rete locale](USAGE.it.md).

**Note e attività** restano nel browser. Su dispositivi con [riconoscimento italiano locale](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally) già disponibile appare **Detta in italiano**. Dopo il tocco puoi dettare una sola frase, per un massimo di 15 secondi. Controlla e salva. Un blocco del microfono può impedire il funzionamento. Non ci sono ascolto continuo o invio dell’audio a un assistente.

## Silk sempre attivo

1. Apri **Impostazioni** con l’icona dei cursori e attiva **Silk sempre attivo**. Se stai misurando la durata di una prova, concludila prima. L’interruttore è spento alla prima apertura, anche se hai già eseguito una prova Silk.
2. Quando la traccia avanza, al posto del tasto delle prove compare **Silk attivo**. Toccalo per tornare alle impostazioni. Lì puoi controllare l’ora di avvio e se il browser ha concesso il blocco dello schermo.
3. La preferenza resta in questo browser. Quando torni o riapri la pagina, EchoRelay prova a ripartire. Se vedi **Riprendi Silk**, toccalo una volta. Il browser può [richiedere un gesto](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) o interrompere la riproduzione. Se non riesce a salvare la scelta, EchoRelay lo segnala.
4. Per fermare la modalità continua spegni lo stesso interruttore. Tornano disponibili le prove a tempo e i risultati precedenti. Se avevi già attivato **Tieni acceso** a mano, la tua scelta separata rimane valida.

La modalità continua ripete la stessa traccia di silenzio della prova, senza scadenza, e richiede di tenere acceso lo schermo. Può interrompere musica o radio. Non chiede il microfono e non modifica il volume. Quando il browser segnala che la pagina è nascosta o sospesa, la traccia si ferma. Se Alexa mostra la Home, EchoRelay non può riaprire Silk da solo. Un’eventuale interruzione del blocco dello schermo è distinta dallo stato della traccia.

## Verifica quanto dura

Su un Echo Show 8 di terza generazione, Alexa ha mostrato di nuovo la Home dopo circa dieci minuti con **Tieni acceso** attivo. È un riscontro su un dispositivo. Il [blocco dello schermo](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API) riguarda l’oscuramento. Amazon può comunque mettere in secondo piano Silk.

1. Tieni aperta una sola scheda. Scegli **Prova schermo** o **Esito prova** e seleziona **15 minuti**. Per una misura senza traccia audio tocca **Prova normale**. Se vuoi provare **Tieni acceso**, attivalo prima di partire. Annota l’ora con un altro orologio.
2. Se hai già visto tornare la Home, ripeti con le stesse impostazioni e tocca **Prova Silk**. Scegli un momento in cui non stai ascoltando musica o radio, perché il browser può occuparne il canale audio. Controlla che il pulsante in basso mostri **Silk** con il tempo trascorso. Lascia fermo lo Show. Guarda che cosa compare dopo dieci e quindici minuti.
3. Se torna la Home, segna l’orario prima di riaprire Silk. Tocca **Esito prova**. Il pannello distingue pagina nascosta, interruzione, riapertura e problemi di riproduzione. Non può vedere la schermata di Amazon o sapere se il browser è stato chiuso. Se la prova riesce anche a vista, ripetila per un’ora e infine per otto ore. Le quattro prove precedenti restano nel browser quando la memoria è disponibile.

**Come funziona Prova Silk.** È un esperimento facoltativo ispirato ad [altre esperienze su Echo Show](https://github.com/immichFrame/ImmichFrame/issues/476). Nella prova a tempo il tocco su **Prova Silk** avvia una traccia WAV di 16 secondi, generata in memoria e composta interamente da zeri. Si ripete fino alla durata scelta. Non scarica file audio, non apre il microfono e non modifica il volume. Non garantisce che Silk resti visibile. Per fermarla tocca il tempo trascorso e poi **Ferma prova e traccia**. Si arresta anche quando il browser segnala che la pagina è nascosta o sospesa. Se manca un avanzamento per otto secondi la prova segnala un problema. Una prova a tempo non si riavvia da sola.

La misurazione si ferma se la pagina viene nascosta o sospesa, se l’orologio arretra o se mancano aggiornamenti per oltre 30 secondi. Durante la prova salva un punto di controllo ogni 15 secondi. Dopo un arresto improvviso il tempo indicato può essere inferiore a quello reale. Il pannello segnala se ha rilevato un tocco o un tasto. Un esito completo significa che non ha rilevato interruzioni. Controlla anche a vista. La prova non misura la voce o la durata di una sessione Alexa.

**Impostazioni → Cerca aggiornamenti** permette di verificare le nuove versioni. **Rimuovi dati locali** elimina anche la preferenza di Silk, liste, note, città, letture, timer, prove e file offline del pannello. Un’altra pagina sulla stessa origine può condividere la memoria del browser. Evita segreti e credenziali.

## Il widget sulla Home

Apri [la guida al widget](https://cxyder.github.io/EchoRelay/widget/). Puoi copiare il codice o scaricare il file JSON da un browser. L’editor Amazon permette di inviare un’anteprima temporanea a un dispositivo idoneo. Per installarla devi associarla a una skill e costruire il modello di interazione. La presenza del tuo Show tra i dispositivi selezionabili va verificata. Il progetto non è pubblicato nella galleria Amazon.

Il widget mostra l’ora e ha il suo timer visivo da cinque minuti. L’esecuzione di questi due comandi non richiede un server personale. Se il dispositivo permette l’apertura di URL, mostra anche **Apri EchoRelay**. La Home resta quella di Amazon. Il widget APL non abilita il microfono, non cambia assistente e non trasferisce il contesto di Dot o Muse.

## Se pubblichi una tua copia

Su un fork pubblico attiva GitHub Pages da **Settings → Pages → Deploy from a branch → main → /docs**. Apri l’indirizzo HTTPS esatto fornito da GitHub e scegli **Impostazioni → Aggiungi il widget Alexa**. La guida adatta i file del widget al tuo indirizzo. I JSON grezzi della repository e l’immagine di anteprima mostrano il sito originale. Per le varianti di maiuscole e minuscole serve anche il controllo del dominio principale.

## Esperimenti vocali facoltativi

Il pannello e il widget si possono usare senza il servizio vocale qui sotto. Il test del microfono è separato. Le sezioni da 2 a 7 riguardano il laboratorio con un host Linux. Puoi saltarle se vuoi solo il pannello.

## 1. Diagnostica del microfono

1. Apri [il test del microfono](https://cxyder.github.io/EchoRelay/mic.html) nel browser che vuoi misurare. Verifica che la pagina indichi **Test microfono · v2**.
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

## 2. Scegli un host per il laboratorio vocale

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

1. Copia l’intero indirizzo HTTPS stampato dal server, compreso `/alexa`. **GitHub Pages ospita solo file statici.** Il suo URL non può ricevere le richieste della skill.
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

## Puoi sostituire Alexa sullo Show 8?

Per lo Show 8 di terza generazione, R85SD6, non abbiamo verificato un percorso ufficiale che consenta a una pagina Silk di installare un servizio di sistema o di leggere i microfoni riservati ad Alexa. [Amazon descrive un widget](https://developer.amazon.com/en-US/docs/alexa/alexa-presentation-language/about-widgets-and-apl.html) come un pacchetto APL collegato a una skill. L’installazione di una [web app](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing) dipende dal browser. Entrambe restano soggette ai permessi del dispositivo.

La skill vocale riceve comandi già interpretati da Amazon. Il modello facoltativo può proporre una correzione sul testo disponibile. Non recupera l’audio originale e non sostituisce la trascrizione di Alexa.
