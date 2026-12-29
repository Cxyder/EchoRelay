# Prova di durata con codice o parola singola

Per iniziare da zero segui la [guida completa](INIZIA.it.md). Per le frasi intere senza correzioni manuali usa il [modello locale](CONTESTO.it.md). Qui trovi il protocollo di controllo senza modello.

[Panoramica in inglese](../README.md) · [Dizionario](../vocabulary.json) · [Modello italiano](../skill/it-IT.json)

Il primo traguardo è verificare se, dopo otto ore senza interazioni, puoi dire **«Alexa, cosa significa diorama?»** e raggiungere la skill senza nominarla. EchoRelay risponde con un codice di quattro cifre e mostra come ha interpretato la parola. In questa versione la domanda serve a misurare il riconoscimento. La skill non fornisce definizioni.

> **Stato del prototipo**  
> I test automatici usano richieste sintetiche e un orologio virtuale. L'importazione nella console Alexa, il collegamento HTTPS reale e la durata sul dispositivo richiedono una prova fisica. È possibile che Alexa torni alla Home o risponda direttamente.

[Amazon indica fino a 30 secondi aggiuntivi](https://developer.amazon.com/en-US/docs/alexa/custom-skills/manage-skill-session-and-session-attributes.html) per una domanda con il microfono chiuso sui dispositivi con schermo. Un primo controllo a **15 secondi** serve a vedere se la frase funziona dentro quella finestra. Se fallisce, controlla il collegamento e la frase prima di aspettare otto ore.

## 1. Scegli come provarlo

| Percorso | Serve | Risultato |
| --- | --- | --- |
| Demo | Host Linux con Docker e Compose v2 | Una sessione simulata, senza account, microfono o porte pubbliche |
| Prova rapida | Stesso host, Internet, account Amazon Developer ed Echo Show | URL temporaneo fornito da Cloudflare Quick Tunnel |
| Prova controllata | Stesso host dietro un proxy HTTPS stabile | Indirizzo fisso, consigliato per la notte |

Il progetto non richiede AWS, Home Assistant, Windows, abbonamenti AI, credenziali Dot o Muse. Un NAS o un Raspberry Pi con Docker per Linux può ospitarlo. I test automatizzati coprono Linux x86-64. Altri processori richiedono verifica. Usa un host di tua proprietà, con orario sincronizzato e sospensione disattivata per tutta la prova.

Il codice di EchoRelay è MIT. Con hardware e connettività già disponibili, la prova rapida è progettata per costare **0 $ aggiuntivi**. Restano a tuo carico elettricità, connessione ed eventuali servizi scelti. La voce passa da Amazon anche con un server di proprietà.

## 2. Avvia la demo sul server scelto

Usa Git, Docker Engine e Docker Compose v2 con supporto per `--wait`. Tutti i comandi seguenti vanno lanciati dalla cartella del progetto **sul server Linux**.

```sh
git clone https://github.com/Cxyder/EchoRelay.git
cd EchoRelay
sh relay.sh demo
```

In alternativa scarica lo [ZIP di main](https://github.com/Cxyder/EchoRelay/archive/refs/heads/main.zip), estrailo e apri la cartella estratta. La prima compilazione scarica immagini e pacchetti. La demo lavora in memoria e non avvia il server Alexa. Dovresti leggere `SIMULAZIONE`, `delaySeconds` pari a `28800` e `outcome` pari a `unconfirmed`. È corretto, manca il riscontro umano.

## 3. Crea una skill di sviluppo

1. Accedi alla [console degli sviluppatori Alexa](https://developer.amazon.com/alexa/console/ask) con lo stesso account dell'Echo. La [registrazione è gratuita](https://developer.amazon.com/en-US/docs/alexa/ask-overviews/create-developer-account.html).
2. Crea una skill **Custom**, lingua **Italiano (IT)**, con hosting proprio (**Provision your own** o equivalente). Usa `EchoRelay` come nome visualizzato e parti da un modello vuoto. L'hosting Alexa-hosted per nuove skill [è stato ritirato](https://developer.amazon.com/en-US/docs/alexa/ask-overviews/deprecated-features.html).
3. In **Build → Interfaces** abilita **Alexa Presentation Language (APL)** e salva.
4. In **Interaction Model → JSON Editor** sostituisci tutto con il contenuto di [skill/it-IT.json](../skill/it-IT.json). Usa il file completo, senza delimitatori Markdown. Salva e avvia **Build Model**.
5. Copia lo **Skill ID** dalla pagina della skill. Inizia con `amzn1.ask.skill.`. Il nome da pronunciare sarà **pannello vocale**.

Se il modello non viene accettato, fermati e annota il messaggio esatto. La verifica locale di un file JSON non garantisce l'accettazione da parte del servizio italiano.

## 4. Collega l'endpoint

### Opzione rapida per il collaudo

```sh
sh relay.sh quick passive 15s -
```

Al primo avvio, incolla soltanto lo Skill ID quando richiesto. Lo script crea `.env` senza sovrascrivere file esistenti. Se hai già copiato `.env.example`, compila tu `ALEXA_SKILL_ID` nel file `.env`. Non servono password o chiavi Amazon.

Il comando avvia il container e apre **un tunnel pubblico temporaneo**. Copia l'indirizzo stampato, compreso `/alexa`. Un [Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) non richiede un account Cloudflare o un dominio. Cloudflare gestisce il traffico del tunnel. Il servizio non garantisce continuità, l'URL può cambiare al riavvio e va ricontrollato prima di ogni prova. La comparsa dell'URL conferma l'assegnazione, la prova con Alexa conferma la raggiungibilità.

### Opzione con proxy proprio

```sh
sh relay.sh start passive 15s -
```

Il server ascolta sulla porta `8080` del solo loopback dell'host. Inoltra esclusivamente `POST /alexa` dal tuo proxy HTTPS pubblico, porta `443`, con certificato attendibile e nome corrispondente. Preserva corpo e intestazioni originali, comprese `Signature-256` e `SignatureCertChainUrl`. Mantieni privato il resto del NAS. Il server deve poter raggiungere via HTTPS i certificati Amazon. [Requisiti Amazon per il servizio web](https://developer.amazon.com/en-US/docs/alexa/custom-skills/host-a-custom-skill-as-a-web-service.html).

### Torna nella console

1. In **Build → Endpoint** seleziona **HTTPS** e incolla l'URL completo nella regione predefinita. Con Quick Tunnel scegli il tipo di certificato wildcard corrispondente a `*.trycloudflare.com`. Con un dominio tuo scegli il tipo che corrisponde al certificato del proxy.
2. Salva. In **Test** abilita **Development**. Nell'app Alexa verifica che la tua skill di sviluppo sia abilitata. Lingua dell'Echo e modello devono coincidere. [Istruzioni Amazon](https://developer.amazon.com/en-US/docs/alexa/test/test-your-skill-overview.html).
3. Pronuncia **«Alexa, apri pannello vocale»**. Sul display devi vedere EchoRelay, un identificativo di otto caratteri, il tempo trascorso e l'obiettivo.
4. Alla fine della risposta avvia un cronometro. Dopo 15 secondi osserva lo schermo e chiedi **«Alexa, qual è il codice del pannello?»**. Annota le quattro cifre pronunciate o l'assenza del codice.
5. Controlla `sh relay.sh report`. Cerca `launch` e `probe` con la stessa sessione. Aggiungi la nota come descritto al punto 6. Se usi anche il simulatore, identifica la prova fisica tramite il codice di otto caratteri sullo schermo.

## 5. Esegui prove indipendenti

Ogni riga richiede **un nuovo lancio**. Prima di iniziare verifica lingua, firmware, modalità Alexa o Alexa+, profilo e connessione. Seleziona un ambiente silenzioso, con luminosità confortevole. Mantieni uguali le condizioni e usa un orologio separato per l'attesa.

| Avvio sul server | Obiettivo | Frase da dire dopo l'attesa |
| --- | --- | --- |
| `sh relay.sh quick passive 15s -` | 15 s, controllo del collegamento | Alexa, qual è il codice del pannello? |
| `sh relay.sh quick passive 15s diorama` | 15 s, controllo della domanda | Alexa, cosa significa diorama? |
| `sh relay.sh quick passive 1 -` | 1 min, verifica di base | Alexa, qual è il codice del pannello? |
| `sh relay.sh quick passive 1 diorama` | 1 min, domanda naturale | Alexa, cosa significa diorama? |
| `sh relay.sh quick passive 30 diorama` | 30 min, prova intermedia | Alexa, cosa significa diorama? |
| `sh relay.sh quick passive 480 diorama` | 8 ore, modalità A | Alexa, cosa significa diorama? |
| `sh relay.sh quick held 480 diorama` | 8 ore, modalità B | Alexa, cosa significa diorama? |

Il valore `15s` indica il controllo breve. I numeri interi da 1 a 720 indicano minuti. Sostituisci `quick` con `start` se gestisci il proxy. Per ripetere una prova con il codice al posto della parola, indica `-` come ultimo argomento. I parametri da riga di comando valgono per quell'avvio. Le impostazioni lasciate vuote provengono da `.env` e dal file Compose.

- **A · Passiva.** La skill suggerisce ad Alexa la durata della prova con 15 minuti di margine tramite `idleTimeout`.
- **B · Estesa.** Stessa durata, con un solo comando APL `screenLock` limitato alla finestra di prova. Amazon può interromperlo. Questo meccanismo riguarda il timer dello schermo.
- Entrambe le modalità mostrano il tempo trascorso sul dispositivo, senza ping periodici, audio silenzioso, rilanci automatici o richieste di ascolto continuo.

Se la domanda sul codice passa a 15 secondi e quella su «diorama» fallisce già a 15 secondi, indaga prima il riconoscimento e la scelta della skill. Se entrambe passano a 15 secondi e falliscono a un minuto, ripeti A e B a un minuto prima di programmare prove più lunghe.

Dopo aver scelto la riga, attendi che il server sia pronto, controlla l'URL e apri il pannello a voce. Annota l'ID. Fai partire il cronometro esterno alla fine della risposta. Non toccare lo schermo, non interrogare Alexa e non riavviare il server durante l'attesa. Per controllare più intervalli usa prove separate.

![Esempio simulato della domanda sullo schermo dopo otto ore virtuali](images/question.png)

*Anteprima con orologio virtuale. L'Echo fisico potrebbe aver già chiuso il pannello.*

**Prima di parlare** osserva se la stessa schermata e lo stesso ID sono visibili. Se vedi la Home, registralo e pronuncia comunque la domanda prevista. Non riaprire la skill prima della domanda. Annota il codice che hai sentito, anche se differisce da quello visualizzato. Se Alexa risponde con una definizione generica, verifica il registro senza presumere che sia intervenuta EchoRelay.

## 6. Registra l'osservazione

```sh
sh relay.sh report
sh relay.sh note 32db91a7 visible bare 4172
sh relay.sh report --json 32db91a7
```

Sostituisci ID e codice con quelli della prova. I numeri nell'esempio sono fittizi. La nota si aggiunge una sola volta. Se non hai sentito un codice usa `none`. Se non puoi verificarlo usa `unknown`. Un'osservazione non modifica gli eventi già raccolti.

| Campo | Valori |
| --- | --- |
| Schermo subito prima della domanda | `visible` stessa schermata e ID, `gone` assente, `unknown` non verificato |
| Invocazione | `bare` solo Alexa e domanda dopo silenzio ininterrotto, `named` nome della skill incluso, `interrupted` interazioni o rilanci, `unknown` incerta |
| Audio | Quattro cifre udite, `none` o `unknown` |

Leggi [come interpretare i dati](EVIDENCE.md) prima di pubblicare un risultato. Un esito positivo documenta il singolo istante osservato. Per dimostrare continuità visiva per otto ore servirebbe una misura indipendente lungo tutto l'intervallo.

## 7. Ferma il servizio

```sh
sh relay.sh stop
```

Il comando ferma anche il tunnel e conserva il volume con i dati. Per cambiare da tunnel a proxy esegui prima lo stop. Le prove più vecchie di sette giorni vengono eliminate logicamente alla successiva registrazione o lettura del report. Se vuoi cancellare tutti i dati inclusa la chiave locale, rimuovi il volume Compose del progetto solo dopo aver verificato il nome e salvato gli eventuali risultati necessari.

### Se qualcosa non funziona

- **Nessun pannello.** Controlla il modello in italiano, l'interfaccia APL, l'account e l'endpoint completo. Il nome vocale è «pannello vocale».
- **Nessun evento.** Sul server prova `curl -fsS http://127.0.0.1:8080/healthz` e `docker compose logs relay`. Il controllo locale non dimostra l'accessibilità da Amazon.
- **Richiesta rifiutata.** Verifica Skill ID, orario del server e intestazioni del proxy. Aprire `/alexa` nel browser produce intenzionalmente 404. Una POST senza firma valida deve essere rifiutata.
- **La Home ritorna.** È un possibile esito. Annota quando l'hai vista e verifica un controllo positivo separato con un nuovo lancio.
- **Alexa sbaglia una parola.** Segui la [prova del dizionario](WORDS.it.md). Per un confronto su frasi intere usa la modalità [locale](CONTESTO.it.md). La skill riceve i valori estratti da Alexa. L'audio dei microfoni rimane fuori dalla sua portata.
