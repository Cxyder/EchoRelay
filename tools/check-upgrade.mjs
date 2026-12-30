// Use a second, read-only checkout with the clock or first widget cache.
// Two versions share the same origin. No real Echo or personal data is used.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { server, sample, published } from './panel-browser.mjs';

const previous = process.env.PREVIOUS_DOCS;
assert.ok(previous && !published,'Set PREVIOUS_DOCS to the previous checkout, do not use --published.');
const oldWorker = await readFile(previous + '/sw.js','utf8');
const withWidgets = oldWorker.includes("prefix + '2'");
assert.ok(withWidgets || oldWorker.includes("prefix + '1'"));
let root = previous;
const host = await server(()=>root);
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome'});
try {
  const {ctx,page,wait,visit,close,tap} = await sample(browser,host.url,960,600);
  await tap('start');
  await wait('storage-label','offline pronta');
  assert.equal(await page.locator('#profiles').count(),withWidgets ? 1 : 0);
  assert.equal(await page.locator('#silk-trial').count(),0);
  if (withWidgets) {
    await tap('personal');
    await page.locator('#tiles [data-type="checklist"]').tap();
    await page.getByLabel('Nuova attività').fill('Esempio da conservare');
    await page.getByRole('button',{name:'Aggiungi',exact:true}).tap();
    await tap('close');
    await wait('tiles','Esempio da conservare');
  }
  await tap('timer');
  await page.locator('[data-minutes="25"]').tap();
  await tap('trial');
  await tap('start-trial');
  await tap('trial');
  await tap('start-trial');
  await tap('close');
  await wait('trial-label','Esito');
  const data = await page.evaluate(()=>localStorage.getItem(Object.keys(localStorage).find(k=>k.endsWith('/state'))));
  const old = JSON.parse(data);
  assert.equal(old.trial.reason,'stop');
  root = 'docs';
  await page.goto(host.url+'apri.html',{waitUntil:'commit'});
  await page.waitForURL(host.url+'?v=4',{timeout:24000});
  await page.locator('#personal').waitFor();
  await wait('storage-label','offline pronta');
  await wait('clock','25:00');
  await tap('trial');
  await wait('verdict','interrotta da te');
  await page.locator('#silk-trial').waitFor();
  assert.equal(await page.locator('audio,video').count(),0);
  await tap('close');
  if (withWidgets) await wait('tiles','Esempio da conservare');
  else await tap('personal');
  await ctx.setOffline(true);
  await visit(host.url);
  await page.locator('#tiles [data-type="usage"]').waitFor();
  await wait('clock','25:00');
  const names = await page.evaluate(()=>caches.keys());
  assert.equal(names.length,1);
  assert.ok(names[0].endsWith('/3'));
  if (withWidgets) await wait('tiles','Esempio da conservare');
  await tap('trial');
  await page.locator('#silk-trial').waitFor();
  assert.equal(await page.locator('audio,video').count(),0);
  await close();
  console.log('Verified upgrade, timer, old trial, offline personal page and opt-in Silk button from cache',withWidgets ? 2 : 1);
} finally { await browser.close();host.close(); }
