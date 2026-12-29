import { readFileSync, writeFileSync } from 'node:fs';
import { Vocabulary } from '../src/model/words.mjs';
import { interactionModel } from '../src/model/interaction.mjs';

const vocab = new Vocabulary(JSON.parse(readFileSync(new URL('../vocabulary.json', import.meta.url))));
const target = new URL('../skill/it-IT.json', import.meta.url);
const result = JSON.stringify(interactionModel(vocab), null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== result) throw Error('Run npm run model after changing vocabulary.json');
} else if (process.argv.includes('--stdout')) {
  process.stdout.write(result);
} else {
  writeFileSync(target, result);
}
