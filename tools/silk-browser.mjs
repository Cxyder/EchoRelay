import assert from 'node:assert/strict';
import { sample, fits } from './panel-browser.mjs';

export async function checkSilk(browser,url) {
  const {ctx,page,tap,wait,screenshot,close,visit} = await sample(browser,url,960,600,'supported');
  const still = async () => assert.equal(await page.locator('audio,video').count(),0);
  const moving = async () => page.waitForFunction(()=>{
    const a = document.querySelector('audio');
    return a?.loop && !a.paused && a.duration === 16 && a.currentTime > .08;
  });
  const result = async text => {
    await wait('trial-label','Esito');
    await still();
    if (await page.locator('#report').isHidden()) await tap('trial');
    await wait('verdict',text);
    await wait('details','Silk · 15 min');
  };
  await tap('start');
  await wait('storage-label','offline pronta');
  await tap('personal');
  await ctx.setOffline(true);
  await visit(url);
  await tap('trial');
  await tap('wake-trial');
  await wait('trial-lock','Richiesta accettata');
  await screenshot('silk-options');
  await still();
  await tap('silk-trial');
  await moving();
  await wait('trial-label','Silk');
  await fits(page);
  await screenshot('silk-active');
  await page.evaluate(()=>{
    const a = document.querySelector('audio');
    window.lastClip = a;
    window.released = [];
    const revoke = URL.revokeObjectURL;
    URL.revokeObjectURL = source=>{window.released.push(source);revoke.call(URL,source);};
    window.clipURL = a.src;
    a.currentTime = a.duration - .18;
  });
  await page.waitForFunction(()=>window.lastClip.currentTime < 3 && !window.lastClip.paused);
  await page.evaluate(()=>window.lastClip.pause());
  await result('traccia si è fermata');
  assert.deepEqual(await page.evaluate(()=>[
    window.lastClip.paused,!window.lastClip.hasAttribute('src'),
    window.clipURL.startsWith('blob:'+location.origin+'/'),window.released.includes(window.clipURL),
  ]),[true,true,true,true]);
  await screenshot('silk-report');
  await tap('silk-trial');
  await moving();
  await page.evaluate(()=>document.dispatchEvent(new Event('freeze')));
  await result('sospeso');
  await tap('silk-trial');
  await moving();
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await result('nascosto');
  await tap('silk-trial');
  await moving();
  await visit(url);
  await result('nascosto');
  await tap('silk-trial');
  await moving();
  await tap('trial');
  await tap('start-trial');
  await result('interrotta da te');
  await page.evaluate(()=>{
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('Denied','NotAllowedError'));
  });
  await tap('silk-trial');
  await result('non ha avviato');
  await tap('start-trial');
  await still();
  await tap('trial');
  await tap('start-trial');
  await still();
  await close();
  console.log('Verified opt-in offline silent playback, wraparound, stop, pause, freeze, hide, reload, rejection and URL cleanup.');
}

export async function checkSilkSize(browser,url,width,height) {
  const {page,tap,wait,close,screenshot} = await sample(browser,url,width,height,'supported');
  await tap('start');
  await wait('storage-label','offline pronta');
  await tap('trial');
  await screenshot('silk-options');
  assert.ok(await page.evaluate(()=>document.querySelector('#sheet').scrollWidth <= document.querySelector('#sheet').clientWidth));
  await tap('silk-trial');
  await wait('trial-label','Silk');
  await fits(page);
  await screenshot('silk-active');
  await tap('trial');
  await tap('start-trial');
  await wait('verdict','interrotta da te');
  await close();
}
