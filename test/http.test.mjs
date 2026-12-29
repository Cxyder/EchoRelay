import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { endpoint, accepts } from '../src/http.mjs';
import { configuration } from '../src/model/config.mjs';
import { origin, rig, skill } from './fixtures.mjs';

test('a configured application ID is mandatory', () => {
  for (const id of ['', 'your-skill-id', 'amzn1.ask.skill.placeholder']) {
    assert.throws(() => configuration({ ALEXA_SKILL_ID: id }));
  }
  assert.equal(configuration({ ALEXA_SKILL_ID: skill }).skill, skill);
});

test('reject foreign skills, invalid timestamps, mismatched users and missing device', t => {
  const r = rig(t);
  const event = r.message();
  assert.ok(accepts(event, skill, origin));
  assert.equal(accepts(event, 'other', origin), false);
  assert.equal(accepts(event, skill, origin + 150001), false);
  assert.equal(accepts(event, skill, origin - 150001), false);
  for (const edit of [
    e => { e.request.timestamp = 'not a date'; },
    e => { e.context.System.device = {}; },
    e => { e.session.application = { applicationId: 'other' }; },
    e => { e.session.user = { userId: 'other' }; },
  ]) {
    const changed = r.message();
    edit(changed);
    assert.equal(accepts(changed, skill, origin), false);
  }
});

test('only signed Alexa requests can reach the controller, no public reports or demo', async t => {
  const r = rig(t);
  let count = 0;
  const app = endpoint(skill, () => { count++; return {}; });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => app.close());
  const base = 'http://127.0.0.1:' + app.address().port;
  const message = r.message();
  message.request.timestamp = new Date().toISOString();
  assert.deepEqual(await (await fetch(base + '/healthz')).json(), { ok: true });
  for (const path of ['/', '/demo', '/alexa', '/report', '/.env']) {
    assert.equal((await fetch(base + path)).status, 404);
  }
  for (const body of ['{', '{}', JSON.stringify(message)]) {
    const res = await fetch(base + '/alexa', { method: 'POST', headers: { 'content-type': 'application/json' }, body });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), {});
  }
  assert.equal((await fetch(base + '/alexa', { method: 'POST', body: 'a'.repeat(200 * 1024) })).status, 413);
  assert.equal(count, 0);
});
