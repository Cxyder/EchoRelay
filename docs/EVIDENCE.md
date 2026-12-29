# Leggere una prova

[Procedura completa](INIZIA.it.md) · [Riconoscimento di parole](WORDS.it.md) · [Modello locale](CONTESTO.it.md)

L'esperimento separa quattro fatti. Uno schermo ancora acceso, una domanda arrivata alla skill, una risposta nella stessa sessione e una parola interpretata correttamente possono dare quattro risultati diversi.

## Registro locale

```sh
sh relay.sh report
sh relay.sh report --json
sh relay.sh report --json 32db91a7
```

Il comando elenca le 50 prove più recenti. Passa l'ID del display per leggerne una specifica. Il primo evento `launch` corrisponde alla ricezione di una richiesta di apertura. I tempi sono misurati dal server rispetto al lancio. La durata sullo schermo parte dal caricamento del documento, qualche istante dopo. Usa anche un orologio indipendente.

| Segnale | Come interpretarlo |
| --- | --- |
| `aplRequested` | Il dispositivo ha dichiarato APL e la skill ha preparato un pannello. Verifica a vista che sia comparso. |
| `firstRequest` | Primo comando ricevuto dopo il lancio. `probe` per il codice, `meaning` per la domanda sulla parola, `context` per la frase. |
| `targetSeconds` | Durata impostata, ad esempio 15 per il controllo breve o 28800 per otto ore. `targetMinutes` esprime la stessa durata in minuti. |
| `delaySeconds` | Secondi trascorsi sul server fino al primo comando. Non misura il rumore né l'attività di altre skill. |
| `sameSession` | Coincidenza dell'identificativo Amazon e flag `new=false`. |
| `document` | `match` per lo stesso token APL, `different` per un altro documento, `unknown` se manca il token. Il token da solo non certifica la visibilità. |
| `endBeforeRequest` | La skill ha ricevuto un evento di fine prima della domanda. La sua assenza lascia aperta la possibilità di una chiusura non segnalata. |
| `wordResolution` e `wordComparison` | Tipo di associazione e confronto con la parola attesa. Sono indipendenti dall'esito della sessione. |
| `contextResult` | Esito del primo comando se è una frase con `ContextIntent`. Vedi gli [esiti del modello](CONTESTO.it.md#tempi-ed-esiti). Il tempo viene rilevato all’arrivo del comando, prima dell’inferenza. |
| `observation` | Nota inserita manualmente. Amazon non indica alla skill la formula precisa usata per invocarla. |

EchoRelay collega un comando in una nuova sessione alla prova recente dello stesso utente e dispositivo solo per spiegare l'accaduto. In questa circostanza non restituisce il vecchio codice. L'apertura di un altro pannello sullo stesso dispositivo interrompe una prova senza domanda.

## Interpretazione

`corroborated-at-checkpoint` indica che il primo comando atteso è arrivato dopo la durata prevista nella stessa sessione, senza fine o rilancio precedente né token discordante. L'operatore deve aver visto la schermata giusta subito prima della domanda, usato solo «Alexa» e la domanda prevista, e annotato il codice pronunciato. Un token assente resta `unknown` anche quando gli altri riscontri concordano.

`unconfirmed` invita a leggere `barriers`. Una prova incompleta può essere utile anche se Alexa non risponde.

| Barriera | Motivo |
| --- | --- |
| `no-apl` | Dispositivo senza supporto APL dichiarato. |
| `no-delivery` | Il server non ha ricevuto un comando associabile alla prova. Controlla rete e instradamento con un nuovo lancio separato. |
| `first-request-not-probe` | Prima del comando atteso è arrivato un altro intento o un fallback. |
| `different-session` / `different-document` | L'identità della sessione o il documento non coincidono. |
| `session-ended` / `relaunch` | Fine comunicata da Amazon o nuova apertura prima della domanda. |
| `early` | Il primo comando è arrivato prima dell'intervallo scelto. |
| `missing-observation` / `observation-before-event` | Osservazione assente o registrata prima dell'arrivo. |
| `screen-not-confirmed` | L'operatore ha visto un'altra schermata o non ha potuto controllare. |
| `bare-phrase-not-confirmed` | Nome della skill usato, prova interrotta o invocazione incerta. |
| `spoken-code-not-confirmed` | Codice mancante o diverso. Il codice ha solo scopo diagnostico e non autentica nessuno. |

Una sessione può ottenere `corroborated-at-checkpoint` anche con `contextResult` pari a `timeout`. Significa che la domanda ha raggiunto EchoRelay e l’utente ha sentito il codice, ma il modello non ha risposto in tempo. Per la prova di riconoscimento conta separatamente le proposte corrette, gli errori, le astensioni e i tentativi senza consegna.

Il risultato riguarda un singolo istante, un modello, una versione software e una configurazione. La presenza continua del pannello durante l'intera attesa non è deducibile dal registro. Una risposta corretta di Alexa fuori dalla skill non convalida la prova.

## Protocollo consigliato

1. Esegui due controlli a 15 secondi, uno con la domanda sul codice e uno con la domanda naturale. Apri un pannello nuovo per ciascuna prova. Fai anche una prova separata con «Alexa, chiedi a pannello vocale il codice di verifica» per osservare la differenza di instradamento. Marca `named`.
2. Cerca il primo intervallo in cui il comportamento cambia, ripartendo da zero ogni volta. Prova 1, 5, 30, 60 e 480 minuti.
3. Confronta A e B a parità di dispositivo, versione, ora e domanda. Alterna l'ordine e ripeti almeno tre volte prima di descrivere un comportamento come riproducibile.
4. Appena possibile dopo una mancata consegna effettua un altro controllo positivo, senza alterare la nota della prova precedente.
5. Condividi dati aggregati, compresi i tentativi falliti. Il [modello di segnalazione](../.github/ISSUE_TEMPLATE/hardware.yml) esclude identificativi personali e collegamenti del tunnel.

## Riferimenti

- [La durata di sessione e il nome della skill](https://developer.amazon.com/en-US/docs/alexa/custom-skills/manage-skill-session-and-session-attributes.html) spiegano la finestra aggiuntiva fino a 30 secondi con microfono chiuso.
- [idleTimeout](https://developer.amazon.com/en-US/docs/alexa/alexa-presentation-language/apl-document.html#idletimeout) è un valore suggerito al dispositivo.
- [screenLock](https://developer.amazon.com/en-US/docs/alexa/alexa-presentation-language/apl-base-command-properties.html#screenlock) riguarda il timer di interazione durante un comando. Amazon non garantisce il mantenimento della sessione vocale.
- [Richieste di Alexa](https://developer.amazon.com/en-US/docs/alexa/custom-skills/request-types-reference.html) descrive i dati ricevuti dal servizio.
