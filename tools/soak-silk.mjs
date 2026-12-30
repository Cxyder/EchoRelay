// Optional wall-clock regression. A desktop browser cannot reproduce Amazon Home.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { server } from './panel-browser.mjs';

await mkdir('artifacts',{recursive:true});
const continuous = process.argv.includes('--continuous');
const host = await server();
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome'});
try {
  const ctx = await browser.newContext({hasTouch:true,viewport:{width:960,height:600},locale:'it-IT'});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  ctx.on('request',req=>{
    const location = new URL(req.url());
    if (location.origin !== new URL(host.url).origin || req.method() !== 'GET') errors.push(location.origin);
  });
  const tap = id => page.locator('#'+id).tap();
  const still = async () => assert.equal(await page.locator('audio,video').count(),0);
  await page.goto(host.url);
  await tap('start');
  await page.getByText('Copia offline pronta',{exact:true}).waitFor();
  await tap('personal');
  if (continuous) {
    await tap('settings');
    assert.equal(await page.locator('#keep-silk').getAttribute('aria-checked'),'false');
  } else {
    await tap('trial');
    if (await page.locator('#wake-trial').isVisible()) {
      await tap('wake-trial');
      await page.waitForFunction(()=>!document.querySelector('#wake-trial').disabled);
    }
    console.log('Browser screen lock result',await page.locator('#trial-lock').textContent());
    await page.locator('#length').selectOption('15');
  }
  await still();
  await ctx.setOffline(true);
  await page.evaluate(()=>{
    let previous = 0;
    window.wraps = 0;
    document.addEventListener('timeupdate',({target})=>{
      if (target.tagName !== 'AUDIO') return;
      if (previous>14 && target.currentTime<2) window.wraps++;
      previous=target.currentTime;
    },true);
  });
  const before = performance.now();
  await tap(continuous ? 'keep-silk' : 'silk-trial');
  if (continuous) {
    await page.waitForFunction(()=>document.querySelector('#silk-status').textContent.includes('Traccia attiva'));
    console.log('Continuous screen result',await page.locator('#silk-status').textContent());
    await tap('close');
  }
  await page.waitForFunction(()=>document.querySelector('audio')?.currentTime>0,{},{timeout:10000});
  const points=[5,60,120,180,240,300,360,420,480,540,590,610,660,720,780,840,895];
  if (continuous) points.push(910,960);
  for (const second of points) {
    await delay(Math.max(0,second*1000 - (performance.now()-before)));
    const check = await page.evaluate(()=>{
      const track = document.querySelector('audio');
      return {visible:!document.hidden,playing:!!track && !track.paused && track.loop,
        wraps:window.wraps, label:document.querySelector('#silk-quick').hidden ?
          document.querySelector('#trial-label').textContent : document.querySelector('#silk-quick-label').textContent};
    });
    console.log('Wall seconds',Math.round((performance.now()-before)/1000),JSON.stringify(check));
    assert.ok(check.visible && check.playing && check.label.startsWith('Silk'));
    assert.ok(check.wraps>=Math.floor(second/17)-1);
    if (second===610) await page.screenshot({path:'artifacts/after-ten-minutes.png'});
  }
  if (continuous) {
    assert.ok(performance.now()-before>=959900);
    assert.equal(await page.locator('#silk-quick-label').textContent(),'Silk attivo');
    assert.equal(await page.locator('#trial-label').textContent(),'Prova schermo');
    await page.screenshot({path:'artifacts/after-sixteen-minutes.png'});
    await tap('silk-quick');
    assert.equal(await page.locator('#keep-silk').getAttribute('aria-checked'),'true');
    await page.screenshot({path:'artifacts/continuous-options.png'});
    await tap('keep-silk');
    await still();
    await page.reload();
    await page.locator('#trial').waitFor();
    await still();
    assert.deepEqual(errors,[]);
    console.log('Completed 16 real minutes offline in Chrome, no trial deadline, stopped and reopened with mode disabled.');
  } else {
    await page.getByText('Esito prova',{exact:true}).waitFor({timeout:30000});
    const elapsed = (performance.now()-before)/1000;
    assert.ok(elapsed>=900 && elapsed<925);
    await still();
    await tap('trial');
    await page.getByText('Nessuna interruzione rilevata.',{exact:true}).waitFor();
    assert.doesNotMatch(await page.locator('#details').innerText(),/Interazione rilevata/);
    assert.match(await page.locator('#details').innerText(),/Silk · 15 min/);
    await page.screenshot({path:'artifacts/after-fifteen-minutes.png'});
    await page.reload();
    await tap('trial');
    await page.getByText('Nessuna interruzione rilevata.',{exact:true}).waitFor();
    await still();
    assert.deepEqual(errors,[]);
    console.log('Completed 15 real minutes in offline desktop Chrome, then verified stop and reload.',elapsed);
  }
} finally { await browser.close(); host.close(); }
