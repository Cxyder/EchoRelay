export const contextPrompt = 'Alexa, secondo te come posso costruire un diorama per un plastico ferroviario?';

const labels = {
  'different-session': 'Sessione diversa. Apri di nuovo pannello vocale.',
  disabled: 'Per questa prova il modello locale è disattivato.',
  missing: 'Alexa non ha consegnato la frase.',
  short: 'Serve più contesto. Aggiungi un dettaglio alla domanda.',
  long: 'La frase è troppo lunga. Prova con una più breve.',
  'no-candidate': 'Nessuna alternativa trovata. Mantengo la frase.',
  retained: 'Il modello ha mantenuto la frase.',
  busy: 'Modello occupato. Mantengo la frase.',
  timeout: 'Tempo scaduto. Mantengo la frase.',
  unavailable: 'Modello non disponibile. Mantengo la frase.',
  invalid: 'Risultato non valido. Mantengo la frase.',
};

export function describeContext(decision) {
  return decision.kind === 'suggested' ? 'Forse intendevi ' + decision.word + '?' :
    labels[decision.kind] ?? labels.invalid;
}
