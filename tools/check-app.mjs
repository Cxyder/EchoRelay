import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { fits, published, sample, server } from './panel-browser.mjs';

await mkdir('artifacts', {recursive:true});
const host = await server();
const { url } = host;
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome'});
const open = (w, h, mode) => sample(browser, url, w, h, mode);

async function offline() {
  const { ctx, page, visit, tap, wait, close, screenshot, start } = await open(960,600);
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  await page.evaluate(async () => {
    localStorage.setItem('different-project', 'untouched');
    await caches.open('different-project');
  });
  await tap('start');
  await wait('storage-label','offline pronta');
  await screenshot('home');
  const files = await page.evaluate(async () => {
    const key = (await caches.keys()).find(k => k.startsWith('EchoRelay/'));
    return (await (await caches.open(key)).keys()).map(k => k.url);
  });
  assert.equal(files.length, 12);
  assert.ok(files.every(path => path.startsWith(url) && !path.includes('/mic.')));
  await tap('timer');
  await page.locator('[data-minutes="5"]').tap();
  await wait('clock','05:00');
  await ctx.setOffline(true);
  await visit(url + '?v=2');
  await wait('storage-label', 'offline pronta');
  await wait('clock', '05:00');
  await page.clock.setFixedTime(start + 30000);
  await wait('clock', '04:30');
  await screenshot('timer');
  const other = await ctx.newPage();
  const response = await other.goto(url + 'index.html');
  assert.ok(response.fromServiceWorker());
  await other.locator('#tools').waitFor();
  await other.close();
  await ctx.setOffline(false);
  await page.clock.setFixedTime(start + 301000);
  await wait('date','Tempo scaduto');
  await tap('timer');
  await tap('trial');
  await tap('start-trial');
  await page.clock.setFixedTime(start + 301000 + 8 * 3600000);
  await wait('trial-label','Esito');
  await tap('trial');
  await wait('verdict','30 secondi');
  await screenshot('interrupted');
  await tap('start-trial');
  await visit();
  await tap('trial');
  await wait('verdict','nascosto');
  await page.keyboard.press('Escape');
  await page.evaluate(async () => {
    const name = (await caches.keys()).find(key => key.startsWith('EchoRelay/'));
    await (await caches.open(name)).delete('./app.css');
  });
  await tap('storage');
  await wait('cache-info','non ha confermato');
  await tap('retry');
  await wait('cache-info','File verificati');
  await tap('remove');
  await tap('keep');
  await tap('remove');
  await tap('erase');
  await page.locator('#start').waitFor();
  const after = await page.evaluate(async () => [
    await caches.keys(), Object.keys(localStorage), (await navigator.serviceWorker.getRegistrations()).length,
  ]);
  assert.deepEqual(after, [['different-project'], ['different-project'], 0]);
  await close();
  console.log('Verified offline reload, second tab, interrupted trial, cache repair and scoped removal.');
}

async function graceful() {
  const limited = await open(800,480,'limited');
  await limited.tap('start');
  await limited.wait('storage-label','Solo online');
  assert.ok(await limited.page.locator('#full').isHidden());
  await limited.tap('settings');
  await limited.wait('state-info','non conserva');
  assert.ok(await limited.page.locator('#wake').isHidden());
  assert.ok(await limited.page.locator('#install').isHidden());
  await limited.screenshot('limited');
  await limited.page.keyboard.press('Escape');
  await limited.visit();
  assert.ok(await limited.page.locator('#welcome').isVisible());
  await limited.close();

  const declined = await open(960,600,'decline');
  await declined.tap('offer');
  await declined.wait('install-info','annullata');
  await declined.tap('wake');
  await declined.wait('awake-info','rifiutato');
  await declined.close();

  const offer = await open(960,600,'offer');
  await offer.page.evaluate(() => {
    const event = new Event('beforeinstallprompt', {cancelable:true});
    event.prompt = async () => ({outcome:'accepted'});
    dispatchEvent(event);
  });
  await offer.tap('offer');
  await offer.wait('install-info','Richiesta accettata');
  await offer.page.evaluate(() => dispatchEvent(new Event('appinstalled')));
  await offer.wait('install-info','Installazione confermata');
  await offer.close();
  console.log('Checked unavailable features and simulated responses to both web installation APIs.');
}

try {
  for (const [w,h] of [[1280,800],[960,600],[800,480],[390,844],[320,568],[740,360]]) {
    const {page, tap, screenshot, wait, close} = await open(w,h);
    await screenshot('launch');
    await fits(page);
    await wait('clock','18:42');
    await tap('start');
    await wait('storage-label','offline pronta');
    await screenshot('panel');
    await fits(page);
    await tap('settings');
    await screenshot('options');
    await page.keyboard.press('Escape');
    await tap('trial');
    await screenshot('report');
    await tap('start-trial');
    await fits(page);
    await tap('timer');
    await page.locator('[data-minutes="60"]').tap();
    await wait('clock','01:00:00');
    await fits(page);
    await close();
    console.log('Panel layout',w,h);
  }
  await offline();
  await graceful();
  console.log('EchoRelay panel verified', published ? 'on Pages' : 'on the test runner');
} finally {
  await browser.close();
  host.close();
}
