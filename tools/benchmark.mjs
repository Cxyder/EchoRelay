// Synthetic text only. Never read a real user's journal or microphone.
import { localReviewer, model } from '../src/model/local.mjs';
import { modelBudget } from '../src/model/reviewer.mjs';

// Each target describes the desired word, or null when the input should stay unchanged.
// No expected word or label is passed to the selector.
const fixtures = [
  ["come posso costruire un dio ramo per il mio plastico ferroviario","diorama"],
  ["nel modellismo come si realizza un diorama in scala",null],
  ["come funziona il micro scopio per vedere le cellule","microscopio"],
  ["quali colori posso usare per il mio acque rello","acquerello"],
  ["come si fa il pane con il lievito madre",null],
  ["chi ha inventato la stampa a caratteri mobili",null],
  ["quanto ci mette un treno a leva tazione magnetica per arrivare a destinazione","levitazione"],
  ["cosa significa dio ramo",null],
  ["come devo potare un ramo del mio ulivo",null],
  ["perché un dio greco tiene in mano un ramo di ulivo",null],
  ["con il cielo sereno come osservo le stelle al tele scopio","telescopio"],
  ["non impostare il timer da 15 minuti",null],
  ["quanto consumo con un impianto foto voltaico sul tetto","fotovoltaico"],
  ["dove trovo una biblio teca comunale aperta il sabato","biblioteca"],
  ["come imposto la temperatura del frigo rifero in estate","frigorifero"],
  ["come faccio a disegnare una casa in prospettiva",null],
  ["è meglio un obiettivo fisso o uno zoom per i ritratti",null],
  ["come si può risolvere il problema del traffico in città",null],
  ["come funzionano le batterie dei telefoni cellulari",null],
  ["come si costruisce una barca con la carta",null],
  ["perché il cielo è blu se visto dalla terra",null],
  ["voglio preparare una torta senza uova e senza burro",null],
  ["per vedere il pianeta ho scelto un telesscopio economico","telescopio"],
  ["quali sono le regole della palla canestro in italia","pallacanestro"],
  ["voglio ascoltare la voce di un dio romano nella storia",null],
  ["esiste un modo per misurare la quantità di pioggia",null],
  ["vorrei una porta finestra con i doppi vetri",null],
  ["come faccio a scaricare un documento sul tele fonino","telefonino"],
  ["come fa un astro nauta a dormire nello spazio","astronauta"],
  ["quanto ci vuole per sostituire la batteria del tele comando","telecomando"],
  ["voglio leggere un libro di fanta scienza sullo spazio","fantascienza"],
  ["come devo cuocere la pazza nel forno a legna","pizza"],
  ["mi spieghi come funziona il riscalda mento a pavimento","riscaldamento"],
  ["come fare una foto con il cellulare",null],
  ["durante la partita il portiere ha parato un rigore",null],
  ["vorrei andare a San Remo domani sera",null],
  ["ho lasciato sul tavolo una tazza di caffè",null],
  ["non spegnere le luci prima delle 22",null],
  ["come posso fare una torta senza latte",null],
  ["dove si trova il mare più vicino a Roma",null],
];

const review = localReviewer();
const changed = { expected: 0, correct: 0, missed: 0, wrong: 0 };
const controls = { expected: 0, kept: 0, falseSuggestion: 0 };
const states = {};
let incomplete = 0;
const times = [];
for (const [value, target] of fixtures) {
  const started = performance.now();
  const decision = await review.review(value);
  const ms = Math.round(performance.now() - started);
  const done = ['suggested', 'retained', 'no-candidate', 'short'].includes(decision.kind);
  if (decision.kind === 'suggested' || decision.kind === 'retained') times.push(ms);
  if (target) changed.expected++;
  else controls.expected++;
  states[decision.kind] = (states[decision.kind] ?? 0) + 1;
  let outcome;
  if (!done) { outcome = 'incomplete'; incomplete++; }
  else if (target) {
    outcome = decision.word === target ? 'correct' : decision.kind === 'suggested' ? 'wrong' : 'missed';
    changed[outcome]++;
  } else {
    outcome = decision.kind === 'suggested' ? 'falseSuggestion' : 'kept';
    controls[outcome]++;
  }
  console.log(outcome, ms + 'ms', decision.kind, value, decision.word ?? '');
}
times.sort((a,b) => a - b);
const diagnostics = {
  model, synthetic: true, modelBudget, cases: fixtures.length, changed, controls, incomplete, states,
  completedInferenceMs: { count: times.length, median: times[Math.floor(times.length / 2)] ?? null, max: times.at(-1) ?? null },
};
console.log(JSON.stringify(diagnostics, null, 2));
if (incomplete) process.exitCode = 1;
