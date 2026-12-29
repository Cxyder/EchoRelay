import { createInterface } from 'node:readline';
import { localChoice, localReviewer, model } from '../src/model/local.mjs';
import { modelBudget } from '../src/model/reviewer.mjs';

const op = process.argv[2];
try {
  const parser = localReviewer();
  if (op === 'warm') {
    // Preload weights and cache the actual instruction before Alexa starts its clock.
    const choose = localChoice();
    const options = ['oggi il cielo è sereno', 'oggi il cielo è sereno e limpido'];
    const index = await choose(options, AbortSignal.timeout(120000));
    if (index === null) throw Error('Risposta locale non valida');
    const start = performance.now();
    const second = await choose(['quanti minuti ha un giorno', 'quanti minuti ha un forno'], AbortSignal.timeout(60000));
    if (second === null) throw Error('Seconda risposta non valida');
    const ms = Math.round(performance.now() - start);
    console.log(model + ' pronto · prova a caldo ' + ms + ' ms · limite vocale ' + modelBudget + ' ms');
    if (ms > modelBudget) console.warn('Host lento per Alexa. Prova alcune frasi con sh relay.sh interpret.');
  } else if (op === 'interpret') {
    const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
    let phrase;
    for await (const line of input) { phrase = line; break; }
    input.close();
    process.stdin.pause();
    const start = performance.now();
    const result = await parser.review(phrase, { timeout: 60000 });
    const ms = Math.round(performance.now() - start);
    const completed = ['suggested', 'retained'].includes(result.kind);
    console.log(JSON.stringify({ ...result, ms, withinVoiceBudget: completed ? ms <= modelBudget : null }, null, 2));
    if (['timeout', 'unavailable', 'invalid', 'missing'].includes(result.kind)) process.exitCode = 1;
  } else throw Error('Comando locale sconosciuto');
} catch {
  console.error('Controlla il modello e i dati con sh relay.sh local. Servono Docker e memoria sufficiente.');
  process.exitCode = 1;
}
