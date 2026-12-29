export function interactionModel(vocabulary) {
  const builtins = ['Help', 'Stop', 'Cancel', 'NavigateHome', 'Fallback'];
  return {
    interactionModel: {
      languageModel: {
        invocationName: 'pannello vocale',
        intents: [
          {
            name: 'ProbeIntent',
            slots: [],
            samples: [
              'qual è il codice del pannello',
              'dimmi il codice del pannello',
              'codice del pannello',
              'codice di verifica',
              'leggi il codice di prova',
              'quale codice vedi',
              'che codice appare sul pannello',
              'dammi il codice della prova',
            ],
          },
          {
            name: 'WordIntent',
            slots: [{ name: 'termine', type: 'PROBE_WORD' }],
            samples: ['prova parola {termine}', 'verifica parola {termine}', 'prova la parola {termine}', 'verifica il termine {termine}'],
          },
          {
            name: 'MeaningIntent',
            slots: [{ name: 'termine', type: 'PROBE_WORD' }],
            samples: ['cosa significa {termine}', 'che cosa significa {termine}', 'cosa vuol dire {termine}', 'qual è il significato di {termine}'],
          },
          {
            name: 'QuestionIntent',
            slots: [{ name: 'frase', type: 'AMAZON.SearchQuery' }],
            samples: ['prova libera {frase}', 'la mia domanda è {frase}', 'trascrivi la frase {frase}'],
          },
          {
            name: 'ContextIntent',
            slots: [{ name: 'frase', type: 'AMAZON.SearchQuery' }],
            samples: [
              'interpreta {frase}', 'secondo te {frase}', 'correggi la frase {frase}', 'rileggi {frase}',
              'come {frase}', 'perché {frase}', 'dove {frase}', 'quando {frase}', 'quanto {frase}',
            ],
          },
          ...builtins.map(key => ({ name: 'AMAZON.' + key + 'Intent', samples: [] })),
        ],
        types: [{ name: 'PROBE_WORD', values: vocabulary.toSlotValues() }],
      },
    },
  };
}
