// Render the exact skill document in Amazon's reference viewhost on a Linux runner.
// This tool is only for development. The Echo downloads no web page or WASM.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { panel } from '../src/view/panel.mjs';
import { renderWidget } from './widget-preview.mjs';

const url = 'https://d2o906d8ln7ui1.cloudfront.net/apl-viewhost-web-2024.3.js';
const source = await fetch(url, { signal: AbortSignal.timeout(30_000) });
if (!source.ok) throw Error('APL renderer unavailable: ' + source.status);
const bundle = Buffer.from(await source.arrayBuffer());
assert.equal(createHash('sha256').update(bundle).digest('hex'),
  'e19cc25eb2424bfc6ea60a96aefa93c0b7b31f037462c6a35e4558a5ff13c164',
  'Unexpected APL reference renderer. Review the upstream package before updating.');
const trial = { id: '32db91a7', code: '4172', mode: 'held', minutes: 480, same: true, elapsed: 28_866_000 };
const cases = {
  sentence: panel({ ...trial, minutes: 0.25, mode: 'passive', localContext: true }, 'launch'),
  context: panel(trial, 'context', {
    kind: 'suggested', raw: 'come posso costruire un dio ramo per un plastico ferroviario',
    word: 'diorama', text: 'come posso costruire un diorama per un plastico ferroviario',
  }),
  retained: panel(trial, 'context', { kind: 'retained', raw: 'come faccio a disegnare una casa in prospettiva' }),
  unavailable: panel(trial, 'context', { kind: 'timeout', raw: 'come posso costruire un plastico ferroviario' }),
  baseline: panel({ ...trial, minutes: 0.25, mode: 'passive' }, 'launch'),
  wait: panel(trial, 'launch'),
  passive: panel({ ...trial, mode: 'passive' }, 'launch'),
  natural: panel({ ...trial, word: 'diorama' }, 'launch'),
  meaning: panel(trial, 'meaning', { kind: 'alias', raw: 'dio ramo', name: 'diorama' }),
  code: panel(trial, 'probe'),
  alias: panel(trial, 'word', { kind: 'alias', raw: 'dio ramo', name: 'diorama' }),
  control: panel(trial, 'question', {kind: 'free', raw: 'La mia domanda è come si costruisce un diorama?'}),
};
await mkdir('artifacts', { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
});
try {
  for (const [width, height] of [[1280, 800], [960, 600], [800, 480]]) {
    const page = await browser.newPage({ viewport: { width, height }, offline: true });
    const errors = [];
    let clock = Date.parse('2026-01-03T22:30:00Z');
    await page.clock.setFixedTime(clock);
    page.on('pageerror', e => errors.push(e.message));
    // The device font is proprietary. The offline preview intentionally renders
    // the sans-serif fallback and never fetches fonts, imagery or third-party assets.
    page.on('console', line => {
      if (['error','warning'].includes(line.type()) &&
          !/FontUtils|ERR_INTERNET_DISCONNECTED/.test(line.text())) console.log(line.type(), line.text().slice(0, 260));
    });
    await page.evaluate(script => {
      const library = document.createElement('script');
      library.textContent = script;
      document.head.append(library);
      window.ready = window.AplRenderer.initEngine();
    }, bundle.toString());
    await page.evaluate(() => Promise.race([window.ready, new Promise((_, reject) =>
      setTimeout(() => reject(Error('APL initialization timed out')), 15000))]));
    for (const [name, directive] of Object.entries(cases)) {
      await page.evaluate(async ({ width, height, doc }) => {
        const lib = window.AplRenderer;
        window.viewhost?.destroy();
        const view = document.createElement('div');
        view.style.cssText = 'position:fixed;inset:0';
        document.body.replaceChildren(view);
        window.presentationErrors = [];
        const onError = e => window.presentationErrors.push(JSON.stringify(e));
        const renderer = lib.default.create({
          view, content: lib.Content.create(JSON.stringify(doc), '{}'),
          environment: { lang: 'it-IT' }, theme: 'dark', mode: 'HUB',
          viewport: { width, height, dpi: 160, shape: 'RECTANGLE' },
          utcTime: Date.now(), localTimeAdjustment: 0,
          onPEGTLError: onError, onRunTimeError: onError, onSendEvent: onError,
        });
        window.viewhost = renderer;
        await renderer.init();
      }, { width, height, doc: directive.document });
      await page.waitForFunction(() => document.body.innerText.includes('EchoRelay'), null, {timeout: 5000});
      // Viewhost starts elapsedTime on its first animation frame, after init().
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const jumps = {
        sentence: [15, '00:00:15'], baseline: [15, '00:00:15'], natural: [8 * 3600 + 34, '08:00:34'],
        wait: [4 * 3600 + 12 * 60 + 30, '04:12:30'], passive: [4 * 3600 + 12 * 60 + 30, '04:12:30'],
      };
      if (jumps[name]) {
        const [seconds, time] = jumps[name];
        clock += seconds * 1000;
        await page.clock.setFixedTime(clock);
        await page.waitForFunction(expected => document.body.innerText.includes(expected),
          time, {timeout: 5000})
          .catch(async error => { console.log(name, await page.locator('body').innerText()); throw error; });
      }
      const result = await page.evaluate(() => ({ text: document.body.innerText, errors: window.presentationErrors }));
      console.log(width, name, result.text.replace(/\s+/g,' '));
      await page.screenshot({path: 'artifacts/' + name + '-' + width + '.png'});
      assert.deepEqual(errors.concat(result.errors), []);
      assert.match(result.text, /32DB91A7/);
      if (name === 'sentence') assert.match(result.text, /come posso osservare le cellule/);
      if (name === 'context') assert.match(result.text, /dio ramo[\s\S]*PROPOSTA LOCALE[\s\S]*diorama[\s\S]*4172/);
      if (name === 'retained') assert.match(result.text, /mantenuto/);
      if (name === 'unavailable') assert.match(result.text, /Tempo scaduto/);
      if (name === 'baseline') assert.match(result.text, /Obiettivo\s+15 s[\s\S]*ORA PRONUNCIA[\s\S]*codice del pannello/);
      if (name === 'code') assert.match(result.text, /4172/);
      if (['alias','meaning'].includes(name)) assert.match(result.text, /dio ramo[\s\S]*diorama/);
      if (name === 'control') assert.match(result.text, /diorama\?/);
      if (name === 'natural') assert.match(result.text, /ORA PRONUNCIA[\s\S]*cosa significa diorama/);
      if (name === 'meaning') assert.match(result.text, /4172/);
      if (name === 'wait' || name === 'passive') assert.match(result.text, /codice del pannello/);
    }
    await page.close();
  }
  await renderWidget(browser, bundle);
} finally {
  await browser.close();
}
