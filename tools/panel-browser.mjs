import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';

const mime = {
  html:'text/html', css:'text/css', js:'text/javascript', svg:'image/svg+xml',
  webmanifest:'application/manifest+json', png:'image/png', json:'application/json',
};
const prefix = '/EchoRelay/';
export const published = process.argv.includes('--published');

export async function server(root = () => 'docs') {
  if (published) return { url: 'https://cxyder.github.io' + prefix, close() {} };
  const host = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (!pathname.startsWith(prefix) || req.method !== 'GET') return res.writeHead(404).end();
    const relative = pathname.slice(prefix.length);
    const path = relative.endsWith('/') || !relative ? relative + 'index.html' : relative;
    if (!/^[\w/-]+\.[a-z]+$/.test(path)) return res.writeHead(404).end();
    try {
      const file = await readFile(root() + '/' + path);
      res.writeHead(200, { 'Content-Type': mime[path.split('.').pop()] || 'text/plain' });
      res.end(file);
    } catch { res.writeHead(404).end(); }
  });
  host.listen(0, '127.0.0.1');
  await once(host, 'listening');
  return { url: 'http://127.0.0.1:' + host.address().port + prefix, close() {host.close();} };
}

export async function sample(browser, url, width, height, mode = 'normal') {
  const errors = [];
  const ctx = await browser.newContext({
    viewport: {width, height}, timezoneId: 'Europe/Rome', locale: 'it-IT', hasTouch: true,
  });
  ctx.on('request', request => {
    if ((mode === 'silk' || mode === 'silk-limited') && request.resourceType()==='media' && request.method()==='GET' &&
        request.url().startsWith('blob:'+new URL(url).origin+'/')) return;
    if (mode === 'weather' && request.method() === 'GET' &&
        ['https://geocoding-api.open-meteo.com','https://api.open-meteo.com'].includes(new URL(request.url()).origin)) return;
    if (!request.url().startsWith(url) || request.method() !== 'GET' || /mic\.(html|css|js)/.test(request.url())) {
      errors.push('Unexpected request ' + request.url());
    }
  });
  ctx.on('response',response => {
    if (response.status() >= 400) errors.push('HTTP ' + response.status() + ' ' + new URL(response.url()).pathname);
  });
  ctx.on('page', page => {
    page.setDefaultTimeout(7500);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', line => {
      if (line.type() === 'error' && !line.text().includes('ERR_INTERNET_DISCONNECTED')) errors.push(line.text());
    });
  });
  await ctx.addInitScript(test => {
    const mock = (target, key, value) => Object.defineProperty(target,key,{configurable:true,value});
    if (navigator.mediaDevices) mock(navigator.mediaDevices, 'getUserMedia', () => { throw Error('Microphone requested'); });
    mock(navigator, 'install', undefined);
    const real = window.addEventListener;
    window.addEventListener = function(event, listener, options) {
      if (event === 'beforeinstallprompt' && test !== 'offer') return;
      return real.call(window, event, listener, options);
    };
    if (test === 'limited' || test === 'silk-limited') {
      mock(navigator,'serviceWorker',undefined);
      mock(navigator,'wakeLock',undefined);
      mock(document,'fullscreenEnabled',false);
      Object.defineProperty(window, 'localStorage', { get() {throw new DOMException('Denied','SecurityError');} });
    }
    if (test === 'speech') {
      window.localSpeechCalls = 0;
      window.localStops = 0;
      class LocalRecognizer {
        get processLocally() { return this.local; }
        set processLocally(flag) { this.local=flag; }
        static async available(opts) {
          if (!opts.processLocally || opts.langs[0] !== 'it-IT') return 'unavailable';
          return 'available';
        }
        start() {
          if (this.processLocally !== true || this.lang !== 'it-IT' || this.continuous) throw Error('Wrong dictation mode');
          window.localSpeechCalls++;
          window.dictationSession = this;
        }
        abort() {window.localStops++;}
      }
      mock(window,'SpeechRecognition', LocalRecognizer);
    } else {
      mock(window,'SpeechRecognition',undefined);
      mock(window,'webkitSpeechRecognition',undefined);
    }
    if (test === 'supported' || test === 'silk') {
      mock(navigator,'install',async () => ({}));
      mock(navigator,'wakeLock',{request:async type => {
        if (type !== 'screen') throw Error('Unexpected lock type');
        const lock = new EventTarget();
        lock.released = false;
        lock.release = async () => {
          lock.released = true;
          lock.dispatchEvent(new Event('release'));
        };
        window.testLock = lock;
        return lock;
      }});
    }
    if (test === 'decline') {
      mock(navigator,'install',async () => {throw new DOMException('Dismissed','AbortError');});
      mock(navigator,'wakeLock',{request:async () => {throw new DOMException('Denied','NotAllowedError');}});
    }
  }, mode);
  const page = await ctx.newPage();
  const start = Date.parse('2026-03-19T17:42:00Z');
  await page.clock.setFixedTime(start);
  const visit = async (target = url) => {
    const response = await page.goto(target, {waitUntil:'load', timeout:30000});
    assert.equal(response.status(), 200);
    await page.waitForFunction(() => document.getElementById('start')?.disabled === false);
  };
  await visit(url + '?v=3');
  return {
    ctx, page, start, visit,
    close: async () => {await ctx.close(); assert.deepEqual(errors, []);},
    tap: id => page.locator('#' + id).tap(),
    screenshot: name => page.screenshot({path:'artifacts/' + name + '-' + width + '.png'}),
    wait: (id, value) => page.waitForFunction(([key, match]) =>
      document.getElementById(key)?.textContent.includes(match), [id,value], {timeout: 20000}),
  };
}

export async function fits(page) {
  const overflow = await page.evaluate(() => {
    const elements = [...document.querySelectorAll('main button,main h1,#clock,#date,#intro,#tiles .quota-row')];
    const visible = elements.filter(el => el.offsetWidth > 0);
    return visible.filter(el => {
      const {top, left, bottom, right, width, height} = el.getBoundingClientRect();
      return top < -1 || left < -1 || right > innerWidth + 1 || bottom > innerHeight + 1 ||
        el.scrollWidth > el.clientWidth + 2 || (el.tagName === 'BUTTON' && (width < 44 || height < 44));
    }).map(el => [el.id || el.dataset.type || el.tagName,
      Object.values(el.getBoundingClientRect().toJSON()).map(Math.round), el.scrollWidth, el.clientWidth]);
  });
  assert.deepEqual(overflow, [], JSON.stringify(await page.viewportSize()) + ' ' + overflow.join(' '));
}
