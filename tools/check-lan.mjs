import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { encode, reading } from '../docs/panel/limits.js';

const root='artifacts/EchoRelay-LAN/';
const origin = 'https://display.example.test/screen/';
const time = Date.UTC(2026,1,1,12);
const type = {html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',
  webmanifest:'application/manifest+json',png:'image/png',txt:'text/plain'};
for (const name of ['codex','claude']) assert.equal(await readFile(root+'data/'+name+'.txt','utf8'),'');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome'});
try {
  const page=await browser.newPage({viewport:{width:960,height:600},hasTouch:true,locale:'it-IT'});
  await page.clock.setFixedTime(time);
  const errors=[],sources=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(7500);
  await page.addInitScript(()=>Object.defineProperty(navigator,'serviceWorker',{value:undefined}));
  await page.route('**/*',async route=>{
    const url=route.request().url();
    const path=url.slice(origin.length).split('?')[0] || 'index.html';
    if (!url.startsWith(origin) || !/^[\w./-]+$/.test(path) || path.includes('..') || route.request().method() !== 'GET') {
      errors.push(url);return route.abort();
    }
    let body;
    if (path === 'data/codex.txt' || path === 'data/claude.txt') {
      sources.push(path);
      const codex = path.includes('codex');
      body=encode(reading(codex?'codex5':'claude7',codex?66:34,time,time+7200000));
    } else body=await readFile(root+path);
    return route.fulfill({body,status:200,contentType:type[path.split('.').pop()]});
  });
  const click=name=>page.getByRole('button',{name,exact:true}).tap();
  const tile=page.locator('[data-type=usage]');
  await page.goto(origin);
  await click('Avvia in locale');
  await click('Personale');
  await tile.tap();
  assert.equal(sources.length,0);
  await click('Attiva letture LAN');
  await page.getByText('Letture locali controllate.').waitFor();
  assert.deepEqual(sources.slice().sort(),['data/claude.txt','data/codex.txt']);
  await click('Chiudi');
  assert.match(await tile.innerText(),/66%[\s\S]*34%/);
  await click('Oggi');
  await page.clock.setFixedTime(time+360000);
  await page.waitForFunction(()=>document.getElementById('clock').innerText.endsWith(':06'));
  assert.equal(sources.length,2);
  assert.doesNotMatch(await page.locator('#tiles').innerText(),/66%|34%/);
  await Promise.all([page.waitForResponse(r=>r.url().endsWith('/data/claude.txt')), click('Personale')]);
  await tile.tap();
  await click('Disattiva letture LAN');
  await click('Chiudi');
  await page.clock.setFixedTime(time+780000);
  await page.waitForFunction(()=>document.getElementById('clock').innerText.endsWith(':13'));
  assert.equal(sources.length,4);
  assert.deepEqual(errors,[]);
  console.log('Verified empty LAN package, explicit opt-in, two synthetic same-site feeds, and pause on public view or opt-out.');
} finally { await browser.close(); }
