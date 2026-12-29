import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// This test uses the same pinned APL Web Viewhost as the full-screen skill.
// No Amazon account, physical Echo, microphone, or live URL is involved.
export async function renderWidget(browser, bundle) {
  const doc = JSON.parse(await readFile('docs/widget/EchoRelay.json', 'utf8'));
  const icon = await readFile('docs/icon.svg', 'utf8');
  const page = await browser.newPage({ offline: true, hasTouch: true });
  const errors = [];
  page.on('console', line => { if (!/FontUtils|ERR_INTERNET_DISCONNECTED/.test(line.text())) console.log(line.type(), line.text().slice(0,200)); });
  page.on('pageerror', err => errors.push(err.message));
  page.on('request', req => {
    // The reference renderer probes its own default fonts even in offline mode.
    if (/^https:\/\/d1gkjrhppbyzyh\.cloudfront\.net\/[\w-]+\.ttf$/.test(req.url())) return;
    if (req.url().startsWith('http')) errors.push(req.url());
  });
  for (const size of [192, 450, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent('<style>body{margin:0}svg{display:block;width:100%;height:auto}</style>' + icon);
    await page.screenshot({path: 'artifacts/icon-' + size + '.png'});
  }
  await page.setContent('<body style="margin:0"></body>');
  await page.evaluate(script => {
    const tag = document.createElement('script');
    tag.textContent = script;
    document.head.append(tag);
    window.ready = window.AplRenderer.initEngine();
  }, bundle.toString());
  await page.evaluate(() => window.ready);

  for (const [width, height] of [[264,384], [352,512], [360,504], [328,552]]) {
    await page.setViewportSize({ width, height });
    for (const allow of [false, true]) {
      const start = Date.parse('2026-02-28T18:42:00Z');
      await page.clock.setFixedTime(start);
      await page.evaluate(async ({doc, allow, width, height}) => {
        const library = window.AplRenderer;
        window.renderer?.destroy();
        const view = document.createElement('div');
        view.style.cssText = 'position:fixed;inset:0';
        document.body.replaceChildren(view);
        window.events = [];
        window.errors = [];
        const error = event => window.errors.push(JSON.stringify(event));
        const host = library.default.create({
          view, content: library.Content.create(JSON.stringify(doc), '{}'),
          environment: { lang: 'it-IT', allowOpenUrl: allow },
          theme: 'dark', mode: 'HUB', utcTime: Date.now(), localTimeAdjustment: 0,
          viewport: { width, height, dpi: 160, shape: 'RECTANGLE' },
          onPEGTLError: error, onRunTimeError: error, onSendEvent: error,
          onOpenUrl: async url => { window.events.push(url); return false; },
        });
        window.renderer = host;
        await host.init();
      }, {doc, allow, width, height});
      const label = () => page.locator('body').innerText();
      await page.waitForFunction(() => document.body.innerText.includes('EchoRelay'), null, {timeout: 5000});
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const suffix = width === 328 ? '' : '-' + width;
      await page.screenshot({path: (allow ? 'artifacts/widget' : 'artifacts/widget-manual') + suffix + '.png'});
      console.log('Widget', {width, height, allow, body: await label(), errors: await page.evaluate(() => window.errors)});
      assert.match(await label(), /18:42/);
      await page.getByText('Avvia 5 minuti', {exact:true}).first().tap({timeout: 4000});
      await page.clock.setFixedTime(start + 350);
      await page.waitForFunction(() => document.body.innerText.includes('Azzera timer'), null, {timeout: 3000});
      await page.clock.setFixedTime(start + 18000);
      await page.waitForFunction(() => document.body.innerText.includes('04:42'), null, {timeout: 3000});
      await page.screenshot({path:'artifacts/widget-running' + suffix + '.png'});
      await page.clock.setFixedTime(start + 301000);
      await page.waitForFunction(() => document.body.innerText.includes('Tempo scaduto'), null, {timeout: 3000});
      await page.getByText('Azzera timer', {exact:true}).first().tap({timeout: 4000});
      await page.clock.setFixedTime(start + 302000);
      await page.waitForFunction(() => document.body.innerText.includes('Timer visivo'), null, {timeout: 3000});
      assert.equal((await label()).includes('Apri EchoRelay'), allow);
      if (allow) {
        await page.getByText('Apri EchoRelay', {exact:true}).first().tap({timeout:4000});
        await page.clock.setFixedTime(start + 303000);
        await page.waitForFunction(() => document.body.innerText.includes('Apertura fallita'), null, {timeout:3000});
        await page.screenshot({path: 'artifacts/widget-denied' + suffix + '.png'});
      }
      assert.deepEqual(await page.evaluate(() => window.events), allow ? ['https://cxyder.github.io/EchoRelay/'] : []);
      assert.deepEqual(errors.concat(await page.evaluate(() => window.errors)), []);
    }
  }
  await page.close();
}
