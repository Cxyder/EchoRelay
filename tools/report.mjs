import { openJournal } from '../src/model/journal.mjs';
import { summarize } from '../src/model/evidence.mjs';
import { formatMinutes } from '../src/view/interval.mjs';
import { existsSync } from 'node:fs';

const usage = 'report [--json] [id] | report note <id> visible|gone|unknown bare|named|interrupted|unknown 1234|none|unknown';
const args = process.argv.slice(2);
const dbPath = process.env.DB_PATH || './echorelay.sqlite';
if (!existsSync(dbPath)) {
  console.error('Nessun archivio. Avvia prima il servizio.');
  process.exit(1);
}
const journal = openJournal(dbPath);
try {
  const write = args[0] === 'note';
  const json = args[0] === '--json';
  const id = args[write || json ? 1 : 0];
  if ((write && args.length !== 5) || (!write && args.length > (json ? 2 : 1)) ||
      (id !== undefined && !/^[a-f0-9]{8}$/i.test(id))) throw Error(usage);
  const now = Date.now();
  if (write) journal.observe(id.toLowerCase(), args[2], args[3], args[4], now);
  const rows = journal.list(now, id?.toLowerCase()).map(summarize);
  if (!rows.length && id) throw Error('Prova inesistente o scaduta.');
  if (json) console.log(JSON.stringify(rows, null, 2));
  else if (!rows.length) console.log('Nessuna prova ricevuta negli ultimi 7 giorni.');
  else for (const r of rows) {
    console.log('\n' + r.id + '   ' + r.startUtc + '   ' + r.mode + '   ' + formatMinutes(r.targetMinutes) + '   ' + r.prompt);
    for (const e of r.events) {
      console.log('  +' + e.elapsedSeconds + 's   ' + e.kind +
        '   session=' + (e.same ? 'same' : 'other') + '   document=' + e.document +
        (e.resolution ? (e.kind === 'context' ? '   context=' : '   word=') + e.resolution : '') +
        (e.comparison ? '   target=' + e.comparison : '') + (e.reason ? '   ' + e.reason : ''));
    }
    console.log('  ' + r.outcome + (r.barriers.length ? '   ' + r.barriers.join(', ') : ''));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  journal.close();
}
