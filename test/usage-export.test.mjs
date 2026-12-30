import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { decode, reading, encode } from '../docs/panel/limits.js';
import { canReadLocal, localEdition, mergeCodes } from '../docs/panel/lan.js';

test('private readings are disabled on Pages and in the public build', () => {
  assert.equal(localEdition,false);
  const local = new URL('https://dashboard.example.test/');
  assert.equal(canReadLocal(local),false);
  assert.equal(canReadLocal(local,true),true);
  assert.equal(canReadLocal(new URL('http://dashboard.example.test/'),true),false);
  assert.equal(canReadLocal(new URL('https://cxyder.github.io/EchoRelay/'),true),false);
});

test('reject mixed providers, stale snapshots and attempts to downgrade a newer value',()=>{
  const at=Date.UTC(2026,1,1,12);
  const earlier=encode(reading('codex7',94,at));
  const recent=reading('codex7',88,at+120000);
  assert.deepEqual(mergeCodes([recent],'codex',earlier,at+180000),[recent]);
  assert.throws(()=>mergeCodes([],'claude',earlier,at));
  assert.throws(()=>mergeCodes([],'codex',earlier,at+864000000));
  assert.throws(()=>mergeCodes([],'codex','a'.repeat(129),at));
  assert.deepEqual(mergeCodes([],'claude','',at),[]);
});

test('local Codex reader performs only the documented initialization and limits calls', {skip:process.platform==='win32'},t=>{
  const dir=mkdtempSync(join(tmpdir(),'relay-stdio-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  // A synthetic child stands in for the CLI. Its fixed path and empty PATH
  // isolate this exchange from any account or local Codex installation.
  writeFileSync(join(dir,'codex'),[
    '#!' + process.execPath,
    "if (process.argv.slice(2).join()!=='app-server') process.exit(2);",
    "const rl=require('node:readline').createInterface({input:process.stdin});",
    "const steps=['initialize','initialized','account/rateLimits/read'];",
    "rl.on('line',line=>{",
    "  const m=JSON.parse(line);",
    "  if (steps.shift()!==m.method) process.exit(3);",
    "  if (m.id===1) console.log(JSON.stringify({id:1,result:{}}));",
    "  if (m.id===2) console.log(JSON.stringify({id:2,result:{privateLabel:'EXCLUDE_ME',rateLimits:{secondary:{usedPercent:36,windowDurationMins:10080}}}}));",
    "});",
  ].join('\n'),{mode:0o700});
  const result=spawnSync(process.execPath,['tools/read-usage.mjs','codex','--codes'],{
    encoding:'utf8',timeout:8000,env:{PATH:dir,HOME:dir},
  });
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/^\d{4} \d{7} \d{5}$/);
  assert.equal(decode(result.stdout,Date.now()).left,64);
  assert.doesNotMatch(result.stdout + result.stderr,/EXCLUDE_ME/);
});
