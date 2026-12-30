import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { fits, sample, server } from './panel-browser.mjs';
import { encode, reading } from '../docs/panel/limits.js';
import { continuousTest, blockedTest, continuousSize, degradedContinuousTest, interruptedStart } from './continuous-browser.mjs';
import { checkSilk, checkSilkSize } from './silk-browser.mjs';
import { catalog } from '../docs/panel/config.js';

await mkdir('artifacts',{recursive:true});
const host = await server();
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome'});
const tile = type => '#tiles [data-type="' + type + '"]';
const hit = (page,text) => page.getByRole('button',{name:text,exact:true}).tap();

async function configure() {
  const { page,ctx,close,tap,wait,screenshot,visit } = await sample(browser,host.url,960,600);
  await tap('start');
  await wait('storage-label','offline pronta');
  await tap('personal');
  await page.locator(tile('checklist')).tap();
  const task = 'Leggere un capitolo <b>domani</b>';
  await page.getByLabel('Nuova attività').fill(task);
  await hit(page,'Aggiungi');
  await hit(page,task);
  assert.equal(await page.locator('.task').getAttribute('aria-pressed'),'true');
  await tap('close');
  await wait('tiles','Tutto fatto');
  await tap('manage');
  await page.locator('.preset summary').click();
  await page.locator('#layout-code').fill('30213');
  await hit(page,'Mostra anteprima');
  assert.equal(await page.getByLabel('Titolo 1').inputValue(),'Limiti AI');
  await hit(page,'Ripristina disposizione del progetto');
  await hit(page,'Sposta su Da fare');
  await hit(page,'+ Nota');
  await page.getByRole('combobox',{name:'Colore'}).selectOption('peach');
  await page.getByLabel('Mostra i secondi').check();
  await page.locator('details:not(.preset) summary').click();
  await page.waitForFunction(()=>document.querySelector('#layout-json').value.length > 1);
  const code=await page.locator('#layout-json').inputValue();
  const config=JSON.parse(code);
  assert.ok(!code.includes(task));
  assert.deepEqual(config.widgets.map(i=>i.type),['weather','checklist','usage','note']);
  await page.locator('#layout-json').fill('{"widgets":[]}');
  await hit(page,'Carica bozza');
  assert.match(await page.locator('details:not(.preset) .feedback').innerText(),/Colore/);
  const title='<i>Promemoria</i>';
  config.widgets[1].title=title;
  await page.locator('#layout-json').fill(JSON.stringify(config));
  await hit(page,'Carica bozza');
  await hit(page,'Salva disposizione');
  await wait('tiles',title);
  assert.equal(await page.locator('#tiles i').count(),0);
  await wait('clock','18:42:00');
  await tap('next-page');
  await page.locator(tile('note')).tap();
  await page.getByLabel('Nota per questo schermo').fill('Nota di prova');
  await hit(page,'Salva nota');
  await tap('home');
  assert.doesNotMatch(await page.locator('#panel').innerText(),/Nota di prova|Promemoria|Da fare|Limiti AI/);
  await tap('personal');
  await ctx.setOffline(true);
  await visit();
  await wait('tiles',title);
  assert.equal(await page.locator('#panel').getAttribute('data-accent'),'peach');
  await tap('next-page');
  await wait('tiles','Nota di prova');
  await screenshot('custom');
  await tap('manage');
  await page.locator('details:not(.preset) summary').click();
  const custom = JSON.stringify({accent:'mint',seconds:false,widgets:catalog});
  await page.locator('#layout-json').fill(custom);
  await hit(page,'Carica bozza');
  await hit(page,'Salva disposizione');
  await wait('position','1 / 3');
  await tap('next-page');
  await page.locator(tile('calendar')).tap();
  await hit(page,'Mese successivo');
  await hit(page,'Oggi');
  assert.equal(await page.locator('.today').innerText(),'19');
  await tap('close');
  await page.locator(tile('world')).tap();
  await wait('detail','America/New_York');
  await tap('close');
  await tap('next-page');
  await page.locator(tile('counter')).tap();
  await hit(page,'+1');
  await hit(page,'+1');
  await tap('close');
  assert.equal(await page.locator(tile('counter')+' .metric-value').innerText(),'2');
  await page.locator(tile('countdown')).tap();
  await page.getByLabel('Nome evento').fill('Esempio');
  await page.locator('#detail input[type=date]').fill('2026-03-26');
  await hit(page,'Salva evento');
  await wait('tiles','7 giorni');
  await page.locator(tile('links')).tap();
  await page.locator('#detail input[type=text]').fill('Sito');
  await page.getByLabel('Indirizzo HTTPS').fill('http://example.org/');
  await hit(page,'Aggiungi collegamento');
  await wait('detail','indirizzo HTTPS valido');
  await page.getByLabel('Indirizzo HTTPS').fill('https://example.org/');
  await hit(page,'Aggiungi collegamento');
  assert.equal(await page.locator('#detail a').getAttribute('href'),'https://example.org/');
  await tap('close');
  await ctx.setOffline(false);
  await tap('storage');
  await tap('remove');
  await tap('erase');
  await page.locator('#welcome').waitFor();
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
  await close();
  console.log('Verified local widget edits, JSON, literal text, nine widgets, offline restore and deletion.');
}

async function weatherAndLimits(w,h) {
  const {ctx,page,tap,wait,screenshot,start,visit,close}=await sample(browser,host.url,w,h,'weather');
  const sent=[];
  const request = async route=>{
    const url=new URL(route.request().url());
    const params=url.searchParams;
    sent.push(url);
    assert.equal(route.request().headers().cookie,undefined);
    assert.equal(route.request().headers().referer,undefined);
    const geo=url.hostname.startsWith('geocoding');
    if (geo) assert.equal(params.get('name'),'Torino');
    else assert.equal(params.get('latitude'),'45.07');
    await route.fulfill({status:200,headers:{'access-control-allow-origin':'*'},json:geo?{
      results:[{name:'Torino',country:'Italia',admin1:'Piemonte',latitude:45.07049,longitude:7.6868}],
    }:{
      current:{temperature_2m:18,weather_code:2,is_day:1},
      daily:{time:['2026-03-19','2026-03-20','2026-03-21'],weather_code:[2,61,0],
        temperature_2m_min:[8,10,9],temperature_2m_max:[19,16,20],precipitation_probability_max:[10,60,0]},
    }});
  };
  await ctx.route('https://*.open-meteo.com/**',request);
  await tap('start');
  await wait('storage-label','offline pronta');
  await page.locator(tile('weather')).tap();
  const city = page.locator('#detail input[type=search]');
  await city.fill('Torino');
  assert.equal(sent.length,0);
  await hit(page,'Cerca città');
  await page.locator('.search-results button').tap();
  await wait('detail','18 °C');
  await screenshot('forecast');
  await tap('close');
  assert.equal(sent.length,2);
  assert.equal(await page.locator('#personal').getAttribute('aria-pressed'),'true');
  await page.locator(tile('usage')).tap();
  for (const [index,key] of ['codex7','codex5','claude7','claude5'].entries()) {
    const sample=reading(key,[79,65,21,48][index],start,start+(index+1)*3600000);
    await page.locator('#usage-code').fill(encode(sample));
    await hit(page,'Controlla codice');
    await hit(page,'Salva lettura');
  }
  await page.locator('#sheet').evaluate(s=>s.scrollTop=0);
  await screenshot('usage');
  await tap('close');
  await page.locator(tile('checklist')).tap();
  await page.getByLabel('Nuova attività').fill('Annaffiare le piante');
  await hit(page,'Aggiungi');
  await tap('close');
  await wait('tiles','79%');
  await wait('tiles','Torino');
  await screenshot('sample');
  await fits(page);
  await tap('home');
  assert.doesNotMatch(await page.locator('#tiles').innerText(),/Torino|79%|Annaffiare/);
  await tap('personal');
  await ctx.setOffline(true);
  await visit();
  await wait('tiles','Torino');
  await page.clock.setFixedTime(start+61*60000);
  await wait('tiles','scaduta');
  await wait('tiles','Salvato');
  assert.doesNotMatch(await page.locator('#tiles').innerText(),/79%/);
  assert.equal(sent.length,2);
  await page.locator(tile('usage')).tap();
  await page.locator('summary').click();
  await page.getByLabel('Percentuale rimasta (0–100)').fill('0');
  await hit(page,'Salva percentuale');
  await tap('close');
  await wait('tiles','5 h 0%');
  await close();
  console.log('Verified user opt-in and offline expiry with synthetic weather and quota data',w,h);
}

async function dictationTest() {
  const {page,close,tap,wait} = await sample(browser,host.url,960,600,'speech');
  await tap('start');
  await wait('storage-label','offline pronta');
  await tap('personal');
  await page.locator(tile('checklist')).tap();
  const field = page.getByLabel('Nuova attività');
  await page.getByText('Detta in italiano',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.localSpeechCalls),0);
  await hit(page,'Detta in italiano');
  await page.evaluate(()=>window.dictationSession.onerror({error:'not-allowed'}));
  await wait('detail','microfono non è accessibile');
  await hit(page,'Detta in italiano');
  await page.evaluate(()=>window.dictationSession.onresult({results:[[{transcript:'Una frase di prova'}]]}));
  assert.equal(await field.inputValue(),'Una frase di prova');
  assert.equal(await page.locator('#detail .task').count(),0);
  await hit(page,'Detta in italiano');
  await tap('close');
  assert.equal(await page.evaluate(()=>window.localStops),3);
  assert.doesNotMatch(await page.locator('#tiles').innerText(),/Una frase di prova/);
  await close();
  console.log('Verified opt-in device-only dictation with simulated permission denial and a synthetic result.');
}

async function durationTest() {
  const {page,close,tap,start,visit,wait,screenshot} = await sample(browser,host.url,960,600,'supported');
  await tap('start');
  await wait('storage-label','offline pronta');
  await tap('trial');
  await page.locator('#length').selectOption('15');
  await tap('wake-trial');
  await wait('trial-lock','Richiesta accettata');
  await tap('start-trial');
  await page.clock.setFixedTime(start+17000);
  await wait('trial-label','00:00:17');
  await page.evaluate(()=>window.testLock.release());
  await page.clock.setFixedTime(start+70000);
  await wait('trial-label','Esito');
  await tap('trial');
  await wait('details','Blocco rilasciato');
  await page.locator('#length').selectOption('60');
  await tap('start-trial');
  await visit();
  await tap('trial');
  await wait('past','15 min');
  await wait('verdict','nascosto');
  await screenshot('history');
  await close();
  console.log('Verified two trial lengths, retention across reload and a simulated system lock release.');
}

try {
  const cases = [configure, durationTest, dictationTest,
    () => continuousTest(browser,host.url), () => blockedTest(browser,host.url),
    () => degradedContinuousTest(browser,host.url), () => interruptedStart(browser,host.url),
    ...[[320,568],[390,844],[800,480],[1280,800]].map(([w,h]) => () => continuousSize(browser,host.url,w,h)),
    () => checkSilk(browser,host.url), () => checkSilkSize(browser,host.url,320,568),
    () => checkSilkSize(browser,host.url,800,480), ...[[960,600],[1280,800],[800,480],[390,844],[320,568]]
    .map(([w,h]) => () => weatherAndLimits(w,h))];
  const errors = [];
  for (let i=0;i<cases.length;i+=3) {
    const results = await Promise.allSettled(cases.slice(i,i+3).map(run=>run()));
    for (const result of results) if (result.status === 'rejected') errors.push(result.reason);
  }
  if (errors.length) throw new AggregateError(errors,'Widget checks failed');
} finally { await browser.close();host.close(); }
