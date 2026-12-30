// Optional one-shot exporter. stdout contains only human-readable, numeric snapshots.
// No login manager, cookies, account files, network listener or persistent storage.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fromCodex, fromClaude, encode } from '../docs/panel/limits.js';

async function input() {
  let text = '';
  for await (const part of process.stdin) {
    text += part;
    if (text.length > 256000) throw Error();
  }
  return JSON.parse(text);
}

async function codex() {
  const agent = spawn('codex',['app-server'],{
    stdio:['pipe','pipe','ignore'], windowsHide:true,
  });
  const reader = createInterface({input:agent.stdout});
  function send(command) { agent.stdin.write(JSON.stringify(command) + '\n'); }
  let opened = false;
  try {
    return await new Promise((resolve,reject) => {
      const timer = setTimeout(() => reject(Error()), 20000);
      timer.unref();
      agent.once('error',reject);
      agent.stdin.once('error',reject);
      agent.once('exit',() => {clearTimeout(timer);reject(Error());});
      reader.on('line',line => {
        let reply;
        try { reply = JSON.parse(line); } catch { return; }
        if (reply.method) return;
        if (reply.id === 1 && !opened) {
          if (!reply.result || reply.error) return reject(Error());
          opened = true;
          send({method:'initialized', params:{}});
          send({method:'account/rateLimits/read', id:2});
        } else if (reply.id === 2 && opened) {
          if (reply.error || !reply.result) return reject(Error());
          resolve(reply.result);
        }
      });
      send({method:'initialize',id:1,params:{clientInfo:{name:'echorelay_local',title:'EchoRelay',version:'1.0.0'}}});
    });
  } finally {
    reader.close();
    agent.stdin.end();
    if (agent.exitCode === null) agent.kill();
  }
}

try {
  const kind = process.argv[2];
  if (!['codex','codex-stdin','claude'].includes(kind)) throw Error();
  const raw = kind === 'codex' ? await codex() : await input();
  const items = (kind === 'claude' ? fromClaude : fromCodex)(raw,Date.now());
  const plain = process.argv[3] === '--codes';
  const output = items.map(item => {
    if (plain) return encode(item);
    const window = item.key.endsWith('5') ? '5 h' : '7 g';
    return window + ' · ' + Math.round(item.left) + '% residuo · ' + encode(item);
  });
  if (plain) process.stdout.write(output.join('\n'));
  else console.log(output.join(' | ') || 'Limiti non disponibili');
} catch {
  // Keep the entire input, arbitrary child-process errors and account information private.
  console.error('Lettura non riuscita. Scegli codex, codex-stdin o claude e verifica la fonte locale.');
  process.exitCode = 1;
}
