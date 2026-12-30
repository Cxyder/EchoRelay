// Opt-in cache. Keep this worker scoped to the EchoRelay directory on shared hosts.
const base = new URL(self.registration.scope);
const prefix = 'EchoRelay/' + encodeURIComponent(base.pathname) + '/';
const name = prefix + '4';
const shell = [
  './',
  'app.css',
  'icon.svg',
  'lagoon.svg',
  'manifest.webmanifest',
  'images/app.png',
  'images/app-large.png',
  'dashboard.json',
  'apri.html',
  'app/continuous.js',
  'app/device.js',
  'app/main.js',
  'app/offline.js',
  'app/state.js',
  'app/silk.js',
  'app/update.js',
  'app/view.js',
  'panel/board.css',
  'panel/climate.js',
  'panel/config.js',
  'panel/controller.js',
  'panel/dictation.js',
  'panel/editor.js',
  'panel/elements.js',
  'panel/lan.js',
  'panel/limits.js',
  'panel/storage.js',
  'panel/usage-view.js',
  'panel/weather.js',
  'panel/widgets.js',
].map(path => new URL(path, base).href);
const pages = new Set([base.pathname, base.pathname + 'index.html']);

async function complete() {
  if (!await caches.has(name)) return false;
  const cache = await caches.open(name);
  const responses = await Promise.all(shell.map(url => cache.match(url)));
  return responses.every(response => response && response.ok);
}

async function save() {
  const cache = await caches.open(name);
  // addAll is atomic. An incomplete download must never replace a working set.
  await cache.addAll(shell.map(url => new Request(url, {
    cache: 'reload', credentials: 'omit', redirect: 'error',
  })));
}

self.addEventListener('install', event => event.waitUntil(save()));

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== name)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (!event.source || !event.source.url.startsWith(base.href)) return;
  if (event.data === 'apply') {
    event.waitUntil(self.skipWaiting());
    return;
  }
  if (!event.ports[0] || !['check', 'restore'].includes(event.data)) return;
  const result = event.data === 'restore' ? save().then(complete) : complete();
  event.waitUntil(result.catch(() => false).then(ok => event.ports[0].postMessage(ok)));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== base.origin) return;
  // Only an actual navigation to the panel can use its cached HTML.
  // Never substitute it for the diagnostic, widget, a document, or another project.
  const key = request.mode === 'navigate' && pages.has(url.pathname) ? base.href : url.href;
  if (!shell.includes(key)) return;
  event.respondWith(caches.match(key, { cacheName: name }).catch(() => null)
    .then(hit => hit || fetch(request)));
});
