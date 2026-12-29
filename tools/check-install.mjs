// Run only on a disposable Linux CI runner with its own desktop and Chrome profile.
// This checks the actual app manifest and installed window, without a Silk emulation.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { server } from './panel-browser.mjs';

assert.equal(process.platform, 'linux');
assert.equal(process.env.GITHUB_ACTIONS, 'true');
assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted');
const home = await mkdtemp(join(process.env.RUNNER_TEMP, 'echorelay-browser-'));
await mkdir('artifacts', {recursive:true});
const host = await server();
const manifestId = host.url;
const context = await chromium.launchPersistentContext(join(home, 'chrome'), {
  executablePath:'/usr/bin/google-chrome', headless:false, viewport:null,
  env:{...process.env, HOME:home, XDG_DATA_HOME:join(home,'data'), XDG_CONFIG_HOME:join(home,'config')},
  args:['--window-size=960,650'],
});
context.setDefaultTimeout(20000);
const page = context.pages()[0];
const session = await context.newCDPSession(page);
let installed = false;
try {
  await page.goto(manifestId);
  await page.locator('#start').click();
  await page.getByText('Copia offline pronta').waitFor();
  const report = await session.send('Page.getAppManifest');
  assert.equal(report.url, manifestId + 'manifest.webmanifest');
  assert.deepEqual(report.errors.filter(entry => entry.critical), []);
  const identity = await session.send('Page.getAppId');
  console.log('Resolved install identity', identity);
  assert.equal(identity.appId, manifestId);
  const eligibility = await session.send('Page.getInstallabilityErrors');
  console.log('Chrome installation checks', eligibility.installabilityErrors);
  await session.send('PWA.install', {manifestId,installUrlOrBundleUrl:manifestId});
  installed = true;
  await session.send('PWA.getOsAppState', {manifestId});
  const launch = async () => {
    const [window] = await Promise.all([
      context.waitForEvent('page'), session.send('PWA.launch', {manifestId}),
    ]);
    await window.locator('#tools').waitFor();
    assert.equal(window.url(), manifestId);
    return window;
  };
  let window = await launch();
  const isStandalone = () => window.evaluate(() => matchMedia('(display-mode: standalone)').matches);
  const defaultStandalone = await isStandalone();
  console.log('Chrome default opened in a standalone window:', defaultStandalone);
  if (!defaultStandalone) {
    // Browser-level preference on the disposable test profile only.
    await window.close();
    await session.send('PWA.changeAppUserSettings', {manifestId,displayMode:'standalone'});
    window = await launch();
  }
  assert.equal(await isStandalone(), true);
  await window.locator('#settings').click();
  await window.getByText('Aperta in una finestra autonoma.').waitFor();
  assert.ok(await window.locator('#install').isHidden());
  await window.locator('#close').click();
  await window.screenshot({path:'artifacts/standalone.png'});
  await window.close();
  console.log('Installed and launched EchoRelay in a standalone Chrome window on Linux.');
} finally {
  try {
    if (installed) {
      await session.send('PWA.uninstall', {manifestId});
      console.log('Removed the test installation.');
    }
  } finally { await context.close(); host.close(); }
}
