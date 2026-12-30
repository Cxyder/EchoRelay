import assert from 'node:assert/strict';
import { fits, sample } from './panel-browser.mjs';

const still = async page => {
  await page.waitForFunction(()=>!document.querySelector('audio'));
  assert.equal(await page.locator('audio,video').count(),0);
};
const playing = async page => {
  await page.waitForFunction(()=>{
    const a=document.querySelector('audio');
    return a?.loop && a.duration===16 && !a.paused && a.currentTime>0 &&
      document.querySelector('#silk-quick-label')?.textContent==='Silk attivo';
  });
  assert.equal(await page.locator('audio').count(),1);
};
const show = (page,hidden)=>page.evaluate(value=>{
  Object.defineProperty(document,'hidden',{value,configurable:true});
  document.dispatchEvent(new Event('visibilitychange'));
},hidden);

export async function continuousTest(browser,url) {
  const {ctx,page,tap,wait,screenshot,close,visit,start}=await sample(browser,url,960,600,'silk');
  await still(page);
  await tap('start');
  await wait('storage-label','offline pronta');
  await tap('personal');
  await tap('settings');
  const toggle=page.getByRole('switch',{name:'Silk sempre attivo'});
  assert.equal(await toggle.getAttribute('aria-checked'),'false');
  await screenshot('switch-off');
  await toggle.focus();
  assert.ok(await page.evaluate(()=>{
    const header = document.querySelector('#sheet header').getBoundingClientRect();
    const box = document.querySelector('#keep-silk').getBoundingClientRect();
    return box.top >= header.bottom+6;
  }),'The keyboard focus ring must clear the sticky header.');
  await page.keyboard.press('Space');
  await playing(page);
  assert.equal(await toggle.getAttribute('aria-checked'),'true');
  await wait('silk-status','Schermo acceso.');
  await screenshot('switch-on');
  assert.equal(await page.evaluate(()=>window.testLock.released),false);
  await tap('close');
  await fits(page);
  await screenshot('continuous');
  assert.equal(await page.locator('#trial').isVisible(),false);
  await page.clock.setFixedTime(start+9*3600000);
  await page.waitForFunction(()=>document.querySelector('#clock').textContent==='03:42');
  await playing(page);
  await page.evaluate(()=>window.testLock.release());
  await wait('silk-status','gestito dal dispositivo');
  await playing(page);
  await show(page,true);
  await still(page);
  await show(page,false);
  await playing(page);
  await page.evaluate(()=>document.dispatchEvent(new Event('freeze')));
  await still(page);
  await page.evaluate(()=>document.dispatchEvent(new Event('resume')));
  await playing(page);
  await page.evaluate(()=>document.querySelector('audio').pause());
  await wait('silk-quick-label','Riprendi Silk');
  await still(page);
  assert.equal(await page.evaluate(()=>window.testLock.released),true);
  await screenshot('continuous-resume');
  await tap('silk-quick');
  await playing(page);

  // Honor the actual browser's autoplay policy on an offline reload.
  await ctx.setOffline(true);
  await visit(url);
  await page.waitForFunction(()=>!document.querySelector('#silk-quick').hidden &&
    ['Riprendi Silk','Silk attivo'].includes(document.querySelector('#silk-quick-label').textContent));
  if (await page.locator('#silk-quick-label').textContent()==='Riprendi Silk') await tap('silk-quick');
  await playing(page);
  await tap('silk-quick');
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute('aria-checked'),'true');
  await tap('keep-silk');
  await still(page);
  assert.equal(await page.evaluate(()=>window.testLock.released),true);
  await tap('close');
  await visit(url);
  await page.locator('#trial').waitFor();
  await still(page);
  assert.equal(await page.locator('#trial-label').innerText(),'Prova schermo');

  // Retain a separate manual lock across opt-in and opt-out.
  await tap('settings');
  await tap('wake');
  await wait('awake-info','Richiesta accettata');
  await tap('keep-silk');
  await playing(page);
  await tap('keep-silk');
  await still(page);
  assert.equal(await page.evaluate(()=>window.testLock.released),false);
  await tap('wake');
  await tap('close');
  await tap('trial');
  await tap('silk-trial');
  await wait('trial-label','Silk');
  await tap('settings');
  assert.equal(await toggle.isDisabled(),true);
  await tap('close');
  await tap('trial');
  await tap('start-trial');
  await tap('close');
  await tap('settings');
  assert.equal(await toggle.isDisabled(),false);
  await tap('keep-silk');
  await playing(page);
  await tap('keep-silk');
  await tap('close');
  await wait('trial-label','Esito prova');
  await ctx.setOffline(false);
  await tap('settings');
  await tap('keep-silk');
  await playing(page);
  await tap('remove');
  await tap('erase');
  await page.locator('#start').waitFor();
  await still(page);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.endsWith('/silk'))),false);
  await close();
  console.log('Verified continuous foreground audio, wake ownership, hidden, frozen, reload, simulated 9h clock change, trial separation and erase.');
}

export async function blockedTest(browser,url) {
  const {page,ctx,tap,wait,visit,close,screenshot}=await sample(browser,url,960,600,'silk');
  await tap('start');
  await wait('storage-label','offline pronta');
  await tap('settings');
  await tap('keep-silk');
  await playing(page);
  await ctx.setOffline(true);
  await ctx.addInitScript(()=>{
    window.attempts=0;
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      window.attempts++;
      if (!navigator.userActivation.isActive) return Promise.reject(new DOMException('Denied','NotAllowedError'));
      return play.call(this);
    };
  });
  await visit(url);
  await wait('silk-quick-label','Riprendi Silk');
  await still(page);
  await page.evaluate(()=>{
    document.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('resume'));
  });
  assert.equal(await page.evaluate(()=>window.attempts),1);
  await tap('settings');
  await screenshot('switch-retry');
  await tap('silk-resume');
  await playing(page);
  assert.equal(await page.evaluate(()=>window.attempts),2);
  await tap('close');
  await page.evaluate(()=>{
    const key=Object.keys(localStorage).find(k=>k.endsWith('/silk'));
    localStorage.removeItem(key);
    window.dispatchEvent(new StorageEvent('storage',{key,newValue:null}));
  });
  await still(page);
  await page.locator('#trial').waitFor();
  await close();
  console.log('Verified autoplay denial, one tap recovery, no repeated attempts and remote-tab disable.');
}

export async function continuousSize(browser,url,width,height) {
  const {page,tap,wait,close,screenshot}=await sample(browser,url,width,height,'silk');
  await tap('start');
  await wait('storage-label','offline pronta');
  await tap('settings');
  await tap('keep-silk');
  await playing(page);
  await screenshot('switch-on');
  assert.ok(await page.evaluate(()=>{
    const sheet=document.getElementById('sheet');
    return sheet.scrollWidth<=sheet.clientWidth && document.getElementById('keep-silk').offsetHeight>=44;
  }));
  await tap('close');
  await fits(page);
  await screenshot('continuous');
  await page.evaluate(()=>document.querySelector('audio').pause());
  await wait('silk-quick-label','Riprendi Silk');
  await fits(page);
  await close();
}

export async function degradedContinuousTest(browser,url) {
  const {page,tap,wait,close,screenshot}=await sample(browser,url,800,480,'silk-limited');
  await tap('start');
  await tap('settings');
  await tap('keep-silk');
  await playing(page);
  await wait('silk-status','gestito dal dispositivo');
  assert.equal(await page.locator('#silk-unsaved').isVisible(),true);
  await screenshot('switch-temporary');
  await tap('keep-silk');
  await still(page);
  await close();
  console.log('Verified explicit session-only mode without storage or a wake lock.');
}

export async function interruptedStart(browser,url) {
  const {page,tap,wait,close}=await sample(browser,url,960,600,'silk');
  await tap('start');
  await wait('storage-label','offline pronta');
  await tap('settings');
  await page.evaluate(()=>{
    // Pause on the first playing event, before the next timer callback.
    document.addEventListener('playing',event=>event.target.pause(),{capture:true,once:true});
    window.late=[];
    navigator.wakeLock.request=()=>new Promise(resolve=>{
      const lock=new EventTarget();
      lock.released=false;
      lock.release=async ()=>{lock.released=true;lock.dispatchEvent(new Event('release'));};
      window.late.push({lock,finish:()=>resolve(lock)});
    });
  });
  await tap('keep-silk');
  await wait('silk-status','Riproduzione interrotta');
  await still(page);
  await tap('silk-resume');
  await playing(page);
  await page.evaluate(()=>window.late[1].finish());
  await wait('silk-status','Schermo acceso.');
  await page.evaluate(()=>window.late[0].finish());
  await page.waitForFunction(()=>window.late[0].lock.released);
  assert.equal(await page.evaluate(()=>window.late[1].lock.released),false);
  await tap('keep-silk');
  await still(page);
  assert.equal(await page.evaluate(()=>window.late.every(entry=>entry.lock.released)),true);
  await close();
  console.log('Verified immediate pause, late screen-lock resolution and independent release after restart.');
}
