// Browser-only QA. Chromium provides a synthetic tone. Never use a host microphone.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const site = process.argv[2] === '--published';
const files = new Map([
  ['/mic.html', ['mic.html', 'text/html']], ['/mic.js', ['mic.js', 'text/javascript']], ['/mic.css', ['mic.css', 'text/css']],
]);
const server = createServer(async (req, res) => {
  const entry = files.get(req.url.split('?')[0]);
  if (!entry || req.method !== 'GET') return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': entry[1] + '; charset=utf-8' });
  res.end(await readFile('docs/' + entry[0]));
});
if (!site) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
}
const base = site ? 'https://cxyder.github.io/EchoRelay/' : 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  args: ['--use-fake-device-for-media-stream'],
});
const url = base + 'mic.html';
const allowed = new Set([url, base + 'mic.js?v=2.1', base + 'mic.css?v=2']);
const errors = [];
await mkdir('artifacts', { recursive: true });

async function open(width, height, mode = 'tone') {
  const page = await browser.newPage({ viewport: { width, height }, permissions: ['microphone'] });
  await page.route('**/*', route => {
    const req = route.request();
    if (req.method() === 'GET' && allowed.has(req.url())) return route.continue();
    errors.push('Unexpected request ' + req.url());
    return route.abort();
  });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', line => { if (line.type() === 'error') errors.push(line.text()); });
  await page.addInitScript(test => {
    window.inputs = [];
    window.requests = 0;
    window.starts = 0;
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor() { super(); window.starts++; }
    };
    if (['prompt','denied','system','unsupported','policy','retry'].includes(test)) {
      Object.defineProperty(navigator, 'permissions', { value: {
        query: async () => {
          if (test === 'prompt') return { state: 'prompt' };
          if (test === 'unsupported') throw new TypeError('Not supported');
          if (test === 'system' || test === 'retry') return { state: 'granted' };
          return { state: window.requests ? 'denied' : 'prompt' };
        },
      }});
    }
    if (test === 'policy') Object.defineProperty(document, 'permissionsPolicy',
      { value: { allowsFeature: () => false } });
    const api = navigator.mediaDevices;
    if (test === 'absent') {
      Object.defineProperty(navigator, 'mediaDevices', { value: undefined });
      return;
    }
    const acquire = api.getUserMedia.bind(api);
    api.getUserMedia = async constraints => {
      window.requests++;
      if (constraints.audio !== true || constraints.video !== false) throw Error('Unexpected input');
      if (['prompt', 'denied', 'policy', 'unsupported', 'block'].includes(test)) throw new DOMException('Permission denied', 'NotAllowedError');
      if (test === 'system' || (test === 'retry' && window.requests === 1)) {
        throw new DOMException('Permission denied by system', 'NotAllowedError');
      }
      if (test === 'busy') throw new DOMException('Could not start audio source', 'NotReadableError');
      if (test === 'missing') throw new DOMException('Missing', 'NotFoundError');
      if (test === 'delay') await new Promise(resolve => { window.release = resolve; });
      const stream = await acquire(constraints);
      window.inputs.push(...stream.getTracks());
      return stream;
    };
    if (test === 'mute') AnalyserNode.prototype.getByteTimeDomainData = samples => samples.fill(128);
    if (test === 'access') {
      window.AudioContext = undefined;
      window.webkitAudioContext = undefined;
    }
  }, mode);
  const response = await page.goto(url, { waitUntil: 'load' });
  assert.equal(response.status(), 200);
  assert.equal(await page.evaluate(() => window.requests), 0);
  assert.equal(await page.locator('#toggle').isEnabled(), true);
  assert.match(await page.locator('.label').innerText(), /v2/);
  return page;
}

async function shot(page, name) {
  const bounds = await page.evaluate(() => {
    const button = document.querySelector('button').getBoundingClientRect();
    return { noX: document.documentElement.scrollWidth <= innerWidth, visible: button.bottom <= innerHeight,
      height: document.body.scrollHeight };
  });
  await page.screenshot({path: 'artifacts/mic-' + name + '.png', fullPage: true});
  assert.ok(bounds.noX && bounds.visible, name + ' ' + JSON.stringify(bounds));
}

async function result(page, text, count) {
  await page.waitForFunction(status => document.querySelector('#status').textContent === status, text, {timeout: 9000})
    .catch(async err => {console.error(await page.locator('body').innerText()); throw err;});
  const tracks = await page.evaluate(() => window.inputs.map(track => track.readyState));
  assert.equal(tracks.length, count);
  assert.ok(tracks.every(track => track === 'ended'));
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
  console.log('Microphone check', text, 'closed tracks', tracks.length);
}

try {
  for (const [width, height] of [[1280,800],[960,600],[800,480],[390,844],[320,568]]) {
    const page = await open(width,height);
    await shot(page, 'ready-' + width);
    if (width === 960) {
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await page.waitForSelector('body.listening');
      await shot(page, 'live');
      await result(page, 'Segnale', 1);
      await shot(page, 'signal');
    }
    await page.close();
  }
  for (const [mode, text, count] of [['block','Bloccato',0], ['absent','API assente',0],
    ['missing','Assente',0], ['access','Solo accesso',1], ['mute','Silenzio',1],
    ['delay','Interrotto',1], ['stop','Interrotto',1], ['leave','Interrotto',1]]) {
    const page = await open(800, 480, mode);
    await page.locator('#toggle').click();
    if (mode === 'delay') {
      await page.locator('#toggle').click();
      await page.evaluate(() => window.release());
      await page.waitForFunction(() => window.inputs.length > 0);
    }
    if (mode === 'stop' || mode === 'leave') {
      await page.waitForSelector('body.listening');
      if (mode === 'leave') await page.evaluate(() => dispatchEvent(new Event('pagehide')));
      else await page.locator('#toggle').click();
    }
    await result(page, text, count);
    await shot(page, mode);
    await page.close();
  }
  for (const [mode, before, after, screen] of [
    ['prompt','Da chiedere','Da chiedere','Nessuna traccia'],
    ['denied','Da chiedere','Negato','Accesso negato'],
    ['system','Consentito','Consentito','Microfono bloccato'],
    ['policy','Da chiedere','Negato','Pagina bloccata'],
    ['unsupported','Non indicato','Non indicato','Accesso negato'],
    ['retry','Consentito','Consentito','Microfono bloccato'],
    ['busy','Consentito','Consentito','Microfono in uso?'],
  ]) {
    const page = await open(mode === 'retry' ? 390 : 800, mode === 'retry' ? 844 : 480, mode);
    await page.locator('#toggle').click();
    await result(page, mode === 'busy' ? 'Occupato' : 'Bloccato', 0);
    await page.waitForFunction(value => document.querySelector('#perm-after').textContent === value, after);
    assert.equal(await page.locator('#title').innerText(), screen);
    assert.equal(await page.locator('#perm-before').innerText(), before);
    assert.equal(await page.locator('#err-name').innerText(), mode === 'busy' ? 'NotReadableError' : 'NotAllowedError');
    assert.equal(await page.locator('#track').innerText(), 'Mai aperta');
    assert.equal(await page.evaluate(() => window.starts), 0);
    if (mode === 'prompt') {
      assert.equal(await page.locator('#policy').innerText(), 'Permette');
      assert.equal(await page.locator('#err-text').innerText(), 'Permission denied');
      await page.locator('#toggle').click();
      await page.waitForFunction(() => document.querySelector('#perm-after').textContent === 'Da chiedere');
      await result(page, 'Bloccato', 0);
      assert.equal(await page.evaluate(() => window.requests), 2);
      assert.equal(await page.evaluate(() => window.starts), 0);
      assert.equal(await page.locator('#title').innerText(), screen);
    }
    if (mode === 'policy') assert.equal(await page.locator('#policy').innerText(), 'Blocca');
    await shot(page, mode);
    if (mode === 'retry') {
      await page.locator('#toggle').click();
      await page.waitForSelector('body.listening');
      assert.equal(await page.locator('#diagnosis').isVisible(), false);
      await page.locator('#toggle').click();
      await result(page, 'Interrotto', 1);
      assert.equal(await page.evaluate(() => window.requests), 2);
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('No capture on load. No unexpected web requests. All tracks closed.', url);
} finally {
  await browser.close();
  if (server.listening) server.close();
}
