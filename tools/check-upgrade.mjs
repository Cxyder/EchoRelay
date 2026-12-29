// Run against a second, read-only checkout of the last pre-widget release.
// Two versions share the same origin. No real Echo or personal data is used.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { server, sample, published } from './panel-browser.mjs';

const previous = process.env.PREVIOUS_DOCS;
assert.ok(previous && !published,'Set PREVIOUS_DOCS to the previous checkout, do not use --published.');
assert.ok((await readFile(previous + '/sw.js','utf8')).includes("prefix + '1'"));
let root = previous;
const host = await server(()=>root);
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome'});
try {
  const {ctx,page,wait,visit,close,tap} = await sample(browser,host.url,960,600);
  await tap('start');
  await wait('storage-label','offline pronta');
  assert.equal(await page.locator('#profiles').count(),0);
  await tap('timer');
  await page.locator('[data-minutes="25"]').tap();
  await tap('trial');
  await tap('start-trial');
  await tap('trial');
  await tap('start-trial');
  await tap('close');
  await wait('trial-label','Esito');
  const data = await page.evaluate(()=>localStorage.getItem(Object.keys(localStorage)[0]));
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
  await tap('close');
  await tap('personal');
  await ctx.setOffline(true);
  await visit(host.url);
  await page.locator('#tiles [data-type="usage"]').waitFor();
  await wait('clock','25:00');
  const names = await page.evaluate(()=>caches.keys());
  assert.equal(names.length,1);
  assert.ok(!names[0].endsWith('/1'));
  await close();
  console.log('Verified upgrade from the previous release, timer, old trial and offline personal page.');
} finally { await browser.close();host.close(); }
