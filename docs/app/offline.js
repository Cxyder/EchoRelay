const scope = new URL('./', location.href);
const workerURL = new URL('sw.js', scope).href;
const prefix = 'EchoRelay/' + encodeURIComponent(scope.pathname) + '/';
export const dataKey = prefix + 'state';

// Avoid global registrations or origin-wide cleanup. All GitHub Pages projects
// for one owner can share an origin.
function own(worker) {
  return worker && worker.scriptURL === workerURL;
}

async function current() {
  const match = await navigator.serviceWorker.getRegistration(scope.href);
  if (!match || match.scope !== scope.href) return null;
  const workers = [match.active, match.waiting, match.installing].filter(Boolean);
  if (!workers.length || !workers.every(own)) throw Error('Different worker in this scope');
  return match;
}

function bounded(promise, ms) {
  let timer;
  const stop = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error('Timeout')), ms);
  });
  return Promise.race([promise, stop]).finally(() => clearTimeout(timer));
}

async function check(sw) {
  if (!own(sw.controller)) return false;
  const channel = new MessageChannel();
  try {
    const reply = new Promise(resolve => {
      channel.port1.onmessage = event => resolve(event.data === true);
    });
    sw.controller.postMessage('check', [channel.port2]);
    return await bounded(reply, 3500);
  } finally { channel.port1.close(); }
}

async function load(copy) {
  const sw = navigator.serviceWorker;
  if (!sw || !window.caches) return 'unavailable';
  const registration = await current();
  if (registration && own(sw.controller) && await check(sw)) return 'ready';
  if (!copy) return registration ? 'partial' : 'absent';
  // If the cache was evicted, registering an unchanged script would not
  // re-trigger install. Restore the named files through the active worker.
  if (registration && own(registration.active)) {
    const channel = new MessageChannel();
    try {
      const result = new Promise(resolve => {
        channel.port1.onmessage = event => resolve(event.data === true);
      });
      registration.active.postMessage('restore', [channel.port2]);
      if (!await bounded(result, 12000)) return 'partial';
    } finally { channel.port1.close(); }
  } else {
    await sw.register(workerURL, { scope: scope.href, updateViaCache: 'none' });
  }
  const active = await sw.ready;
  if (active.scope !== scope.href || !own(active.active)) return 'partial';
  if (!own(sw.controller)) await new Promise(resolve => {
    sw.addEventListener('controllerchange', resolve, {once:true});
  });
  return await check(sw) ? 'ready' : 'partial';
}

export async function offline(copy = false) {
  try { return await bounded(load(copy), 16000); }
  catch { return 'partial'; }
}

export async function forgetOffline() {
  try {
    if (navigator.serviceWorker) {
      const registration = await current();
      if (registration) await registration.unregister();
      if (await current()) return false;
    }
    if (!window.caches) return true;
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix)).map(key => caches.delete(key)));
    return !(await caches.keys()).some(key => key.startsWith(prefix));
  } catch { return false; }
}
