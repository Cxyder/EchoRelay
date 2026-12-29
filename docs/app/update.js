// The first cache knew only the directory and index.html. This separate URL
// lets an existing user take a new release without deleting personal data.
const base = new URL('./',location.href);
const script = new URL('sw.js',base).href;

export async function checkForUpdate() {
  const sw = navigator.serviceWorker;
  if (!sw) return 'web';
  const registration = await sw.getRegistration(base.href);
  if (!registration || registration.scope !== base.href || registration.active?.scriptURL !== script) return 'web';
  if (!registration.waiting && navigator.onLine) await registration.update();
  const next = registration.installing;
  if (next && next.scriptURL === script && next.state === 'installing') {
    await new Promise(resolve => {
      const changed = () => {
        if (next.state !== 'installing') {
          next.removeEventListener('statechange',changed);
          resolve();
        }
      };
      next.addEventListener('statechange',changed);
      changed();
    });
  }
  const waiting = registration.waiting;
  if (waiting?.scriptURL === script) {
    await new Promise(resolve => {
      sw.addEventListener('controllerchange',resolve,{once:true});
      waiting.postMessage('apply');
    });
    return 'new';
  }
  return navigator.onLine ? 'current' : 'offline';
}

export async function boundedUpdate() {
  let timer;
  try {
    return await Promise.race([checkForUpdate(), new Promise(resolve=>{
      timer = setTimeout(()=>resolve('late'),12000);
    })]);
  } catch { return 'offline'; }
  finally {clearTimeout(timer);}
}

if (document.body.id === 'entry') {
  boundedUpdate().finally(() => location.replace(new URL('./?v=4',base).href));
}
