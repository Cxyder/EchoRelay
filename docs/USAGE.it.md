# Limiti AI e rete locale

Sul tuo Echo Show apri [il pannello](https://cxyder.github.io/EchoRelay/apri.html) e scegli **Personale → Limiti AI**. Per la versione pubblica bastano Silk e il valore da inserire. La pagina non richiede una chiave e non accede ai tuoi account.

## Inserisci una lettura

Puoi inserire la percentuale **rimasta** a mano. Scegli il servizio, la finestra di 5 ore o 7 giorni e, se disponibile, la data di rinnovo nell’ora locale dello Show. Se il servizio indica il consumo, sottrailo da 100. Un consumo del 31% lascia il 69%.

Puoi anche incollare o digitare un codice lettura di 16 cifre. Tocca **Controlla codice**, verifica servizio, intervallo, percentuale e orario. Tocca **Salva lettura** solo se sono giusti. Inserisci un codice per ciascuna finestra disponibile.

- Il codice contiene solo il servizio, la finestra, la percentuale residua arrotondata, il minuto della misura e il rinnovo al minuto, se noto. È leggibile da chiunque lo riceva. Non pubblicarlo in una issue.
- Il dato rimane quello dell’ultima misura. Dopo il rinnovo compare **Scaduta**. Se manca la data di rinnovo, la misura scade dopo la durata della finestra. **Da inserire** significa che il pannello non ha dati per quel servizio.
- Il codice breve della disposizione serve a cambiare i widget. Non trasferisce consumi o altri dati personali.

## Codex

Un assistente che può leggere i limiti dell’account corrente può generare il codice dalla lettura privata con [le funzioni di conversione](panel/limits.js). Se hai già il client Codex autenticato e Node 24, puoi farlo anche dal progetto.

```sh
node tools/read-usage.mjs codex
```

Il comando avvia il [client ufficiale tramite stdio](https://developers.openai.com/codex/app-server/), inizializza la sessione, esegue `account/rateLimits/read` e chiude il processo. Non avvia conversazioni né apre porte. Preferisce la voce `codex` del risultato per bucket. Usa la durata della finestra, perché un account può riportare anche solo la settimana. Le finestre con altre durate non vengono convertite.

## Claude Code

Il comando seguente legge da standard input il JSON che [Claude Code fornisce alla barra di stato](https://code.claude.com/docs/en/statusline). È un convertitore, quindi va eseguito come parte di quella barra o con un input valido.

```sh
node tools/read-usage.mjs claude
```

Se usi già una barra di stato, mantieni quella configurazione. Il convertitore usa solo `rate_limits.five_hour` e `rate_limits.seven_day`. Questi campi dipendono dal piano e dalla disponibilità dei dati nella sessione. In alternativa leggi `/usage` in Claude Code e inserisci la percentuale a mano. Non incollare nel pannello il JSON originale, che può includere altre informazioni della sessione.

## Edizione LAN facoltativa

Usala solo se disponi già di un sito HTTPS privato che lo Show può raggiungere. **Non serve per usare la pagina Personale sullo Show.** La versione su GitHub Pages non consulta la tua rete. Una nuova origine avrà dati locali separati da quelli del sito pubblico.

1. Dalla [verifica più recente riuscita](https://github.com/Cxyder/EchoRelay/actions/workflows/ci.yml) scarica l’artefatto **EchoRelay-LAN**. GitHub può richiedere l’accesso. L’artefatto resta disponibile 30 giorni. In alternativa, dalla cartella del progetto usa `node tools/pack-lan.mjs`. La destinazione `artifacts/EchoRelay-LAN/` deve essere nuova.
2. Servi il contenuto su un’origine HTTPS dedicata e accessibile solo alle persone autorizzate. Non pubblicare questa cartella su GitHub Pages. I due file iniziali in `data/` sono vuoti. Chi può leggere il sito può leggere anche quei file. Evita cache condivise e conserva i file personali separatamente quando aggiorni la copia.
3. Sul dispositivo dove hai già Codex autenticato puoi produrre le sole cifre con `node tools/read-usage.mjs codex --codes`. Per Claude usa `node tools/read-usage.mjs claude --codes` nella barra di stato. Copia il solo output numerico nel file `data/codex.txt` o `data/claude.txt` del sito privato. Un codice per riga, al massimo due. Non pubblicare log, profili o file di sessione.
4. Sullo Show apri il sito privato. Scegli **Personale → Limiti AI → Attiva letture LAN**. Il pannello legge solo quei due percorsi sulla stessa origine, subito e poi a intervalli di circa cinque minuti mentre il widget è visibile. Con **Verifica ora** puoi rileggere i file. Il pannello non aggiorna i file sul computer. I valori cambiano quando la fonte produce nuove letture.
5. Con **Disattiva letture LAN** interrompi le richieste. Con **Elimina le letture** rimuovi i dati del widget nel browser. Per una rimozione completa svuota anche i due file del sito privato.

Per il solo pannello statico non installare un servizio. Non occorre ritoccare il firewall o il sistema operativo dell’Echo.
