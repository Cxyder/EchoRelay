// Print a portable personal preset. Never edit a deployed default implicitly.
import { readFileSync } from 'node:fs';
import { catalog, codeFor, dashboard, layout, preset, readLayout } from '../docs/panel/config.js';

const args = process.argv.slice(2);
try {
  let profile;
  if (!args.length) {
    const source = JSON.parse(readFileSync(new URL('../docs/dashboard.json',import.meta.url),'utf8'));
    profile = dashboard(source).personal;
  } else if (args.length === 1 && args[0] === '--stdin') {
    profile = readLayout(readFileSync(0,'utf8'));
  } else if (args.length === 1 && /^\d+$/.test(args[0])) {
    profile = preset(args[0]);
  } else {
    const accent = args.find(arg=>arg.startsWith('--accent='))?.slice(9) || 'mint';
    const seconds = args.includes('--seconds');
    const names = args.filter(arg=>!arg.startsWith('--accent=') && arg !== '--seconds');
    const widgets = names.map(name=>catalog.find(w=>w.type === name));
    if (widgets.includes(undefined)) throw Error('Tipo non riconosciuto.');
    profile = layout({accent,seconds,widgets});
  }
  console.log(JSON.stringify(profile,null,2));
  console.log(codeFor(profile) || 'Usa il JSON per mantenere i dettagli personalizzati.');
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Controlla il JSON.' : error.message);
  process.exitCode = 1;
}
