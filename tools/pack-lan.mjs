// Build a standalone copy from an explicit list. Never copy a checkout,
// a browser profile, user-generated readings or the contents of a data directory.
import assert from 'node:assert/strict';
import { mkdir, readFile, copyFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const root = 'artifacts/EchoRelay-LAN';
await mkdir('artifacts',{recursive:true});
await mkdir(root); // Deliberately refuse to overwrite a previously populated site.
const worker = await readFile('docs/sw.js','utf8');
const list = worker.split('const shell = [')[1].split('].map(')[0];
const files = [...list.matchAll(/'([^']+)'/g)].map(m=>m[1] === './' ? 'index.html' : m[1]);
files.push('sw.js','widget/index.html','widget/EchoRelay.json','widget/manifest.json',
  'widget/files.js','widget/guide.css','widget/guide.js','images/widget-icon.png','images/widget-preview.png',
  'dashboard.schema.json');
assert.ok(files.includes('panel/lan.js') && files.includes('index.html'));
for (const rel of files) {
  assert.match(rel,/^(?:(?:panel|images|widget|app)\/)?[a-zA-Z0-9.-]+\.(?:html|css|js|json|svg|png|webmanifest)$/);
  const target = join(root,rel);
  await mkdir(dirname(target),{recursive:true});
  if (rel === 'panel/lan.js') {
    const source = await readFile('docs/' + rel,'utf8');
    assert.ok(source.includes('export const localEdition = false;'));
    await writeFile(target,source.replace('export const localEdition = false;','export const localEdition = true;'));
  } else await copyFile('docs/' + rel,target);
}
await copyFile('LICENSE',join(root,'LICENSE'));
await mkdir(join(root,'data'));
for (const service of ['codex','claude']) await writeFile(join(root,'data',service+'.txt'),'');
console.log('Packaged',files.length,'static assets plus the license and empty usage files.');
