# Riconoscimento di parole singole

Questa prova verifica come Alexa associa una variante esplicita a una parola. Per interpretare una frase senza gestire un elenco di errori, segui la [guida del modello locale](CONTESTO.it.md).

[Guida alla prova](PROVA.it.md) · [Dizionario di esempio](../vocabulary.json)

EchoRelay riceve un comando strutturato. Il valore che Alexa mette nel campo della parola, chiamato *slot*, può essere già stato interpretato. La skill non riceve la registrazione né una trascrizione integrale. Se Alexa risponde direttamente o sceglie un'altra skill, EchoRelay non può recuperare ciò che hai detto.

![Caso simulato con il valore dio ramo e la parola associata diorama](images/recognition.png)

*Esempio prodotto con dati sintetici. Il codice in basso serve a riconoscere una risposta di EchoRelay.*

## Tre prove diverse

Lancia «Alexa, apri pannello vocale» prima di ciascuna prova. Per studiare le parole puoi fare la domanda subito dopo il lancio. Riserva una sessione indipendente alla misura delle otto ore.

| Frase pronunciata | Dato che cerchiamo |
| --- | --- |
| Alexa, prova libera diorama | Controllo con `AMAZON.SearchQuery`. La skill lascia intatto il valore ricevuto. |
| Alexa, prova parola diorama | Controllo con dizionario. Confronta il valore ricevuto e la parola associata. |
| Alexa, cosa significa diorama? | Domanda naturale della prova con `TRIAL_WORD=diorama`. L'arrivo della domanda e la corrispondenza della parola sono misure separate. |

Ripeti il confronto con «panorama» e una parola che manca nel dizionario. Alterna l'ordine delle frasi e mantieni distanza e rumore simili. Le due frasi di controllo hanno prefissi diversi e possono influire sull'interpretazione di Alexa. Annota anche le mancate consegne. Per esempio, otto risposte corrette sulle dieci richieste ricevute rappresentano un risultato diverso da otto risposte corrette su venti tentativi totali.

## Come leggere il risultato

| Registro | Interpretazione |
| --- | --- |
| `literal` | Il valore consegnato coincide con la parola dopo normalizzazione di maiuscole e spazi. |
| `alias` | Il valore intero coincide con una variante esplicita, come «dio ramo». |
| `entity` | Alexa propone un solo identificativo conosciuto. Controlla se è davvero quello atteso. |
| `ambiguous` | Più candidati, oppure conflitto tra il valore e la proposta di Alexa. Nessuna correzione. |
| `unknown` / `missing` | Parola sconosciuta o assente. |
| `free` | Controllo senza correzioni locali. |

Il valore mostrato sullo schermo è ripulito dai caratteri di controllo, limitato a 76 caratteri e protetto da espressioni APL. Il registro conserva solo la categoria. Durante la domanda naturale il campo `wordComparison` indica `match`, `different` oppure `unresolved` rispetto alla voce del dizionario scelta per la prova. Un `match` insieme a `alias` indica che la variante è stata riconosciuta. Non dimostra che Alexa avesse già trascritto correttamente.

## Aggiungi un termine senza cambiare il codice

Sul server crea una copia personale. Lo script la monta in sola lettura. I due file locali sono esclusi da Git e dall'immagine Docker.

```sh
cp vocabulary.json vocabulary.local.json
```

Aggiungi alla lista un oggetto come questo, separandolo dai precedenti con una virgola. Scegli una variante che hai osservato davvero e mantieni il nome canonico identico per le prove comparabili.

```json
{
  "id": "castello",
  "name": "castello",
  "aliases": ["cas tello"]
}
```

Genera il modello italiano corrispondente e sostituisci il JSON nella console Alexa. Salva e ricostruisci il modello prima di iniziare. Per il server lancia il comando del percorso che hai scelto.

```sh
sh relay.sh model > it-IT.local.json
# Dopo aver caricato il file nella console e completato la build
sh relay.sh quick passive 1 castello
```

Con proxy tuo usa `start` al posto di `quick`. Il file deve essere leggibile dall'utente del container. Non inserire password, nomi sensibili o segreti nel dizionario. Le parole e i sinonimi inclusi nel modello caricato sono inviati ad Amazon. Il server ferma l'avvio per ID ripetuti, sinonimi condivisi o ID configurati che non esistono.

Le associazioni valgono per la parola intera. Aggiungere «dio ramo» non trasforma tutte le occorrenze di «dio» o «ramo» dentro una frase. Nella modalità libera non viene sostituita nessuna parola.

Riferimenti Amazon per [sinonimi e risoluzione delle entità](https://developer.amazon.com/en-US/docs/alexa/custom-skills/entity-resolution-for-custom-slot-types.html) e [ricerche libere con una frase introduttiva](https://developer.amazon.com/en-US/docs/alexa/custom-skills/slot-type-reference.html#amazonsearchquery).
