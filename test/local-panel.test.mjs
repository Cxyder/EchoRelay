import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start, observe, readTrial, readState, duration, TARGET } from '../docs/app/state.js';

const at = Date.parse('2026-03-03T13:00:00Z');

test('only uninterrupted foreground samples reach the eight-hour checkpoint', () => {
  let trial = start(at);
  for (let second = 1; second <= 28_799; second++) {
    trial = observe(trial, at + 1000 * second);
    assert.equal(trial.reason, '');
  }
  assert.equal(duration(trial.last - trial.start), '07:59:59');
  trial = observe(trial, at + TARGET);
  assert.equal(trial.reason, 'complete');
  assert.equal(observe(trial, at + TARGET + 1, 'hidden'), trial);
  assert.deepEqual(readTrial(trial), trial);
  assert.equal(duration(TARGET), '08:00:00');
});

test('hidden pages, clock jumps and missing samples never count as a pass', () => {
  for (const [ms, event, result] of [[500, 'hidden', 'hidden'], [TARGET, '', 'gap'],
    [30001, '', 'gap'], [-100, '', 'clock'], [5000, 'stop', 'stop']]) {
    const s = observe(start(at), at + ms, event);
    assert.equal(s.reason, result);
    assert.equal(s.last, at);
    assert.equal(readTrial(s).reason, result);
    assert.equal(observe(s, at + TARGET), s);
  }
  assert.equal(observe(start(at), at + 30000).reason, '');
  assert.equal(readTrial(start(at)).reason, 'reload');
});

test('invalid saved values cannot fabricate a successful trial or broken timer', () => {
  assert.equal(readState('invalid'), null);
  assert.equal(readState('{"version":99}'), null);
  for (const trial of [null, {}, {start:at,last:at,reason:'complete'}, {start:at,last:at-1,reason:'stop'},
    {start:at,last:at + TARGET,reason:'hidden'}, {start:at,last:at,reason:'invalid'}]) {
    assert.deepEqual(readState(JSON.stringify({version:1,deadline:-1,trial})), {deadline:0,trial:null});
  }
  assert.equal(duration(-1000, false), '00:00');
  assert.equal(duration(30_000, false), '00:30');
  assert.equal(duration(3_600_000, false), '01:00:00');
});

const json = path => JSON.parse(readFileSync('docs/' + path, 'utf8'));
const dimensions = path => {
  const bytes = readFileSync('docs/' + path);
  assert.equal(bytes.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  return bytes.readUInt32BE(16) + 'x' + bytes.readUInt32BE(20);
};

test('the web app stays relative to its own directory, including in a fork', () => {
  const manifest = json('manifest.webmanifest');
  // A relative id resolves at the origin root. Without one, the default is
  // the resolved start_url, including the project path on a shared Pages host.
  assert.equal(manifest.id, undefined);
  assert.deepEqual([manifest.scope, manifest.start_url], ['./','./']);
  assert.equal(manifest.display, 'standalone');
  assert.deepEqual(manifest.icons.map(icon => dimensions(icon.src)), ['192x192', '512x512']);
  for (const icon of manifest.icons) assert.equal(icon.sizes, dimensions(icon.src));
});

test('the Alexa widget has an Italian package, one opt-in link and no skill callbacks', () => {
  const doc = json('widget/EchoRelay.json');
  const definition = json('widget/manifest.json');
  const [medium] = definition.publishingInformation.locales['it-IT'];
  const root = 'https://cxyder.github.io/EchoRelay/';
  assert.equal(medium.targetViewport, 'WIDGET_M');
  assert.equal(dimensions(medium.metadata.iconUri.slice(root.length)), '450x450');
  assert.equal(dimensions(medium.metadata.previews[0].slice(root.length)), '328x552');
  assert.equal(definition.manifest.installStateChanges, 'AUTOMATIC');
  assert.equal(definition.manifest.updateStateChanges, 'AUTOMATIC');
  const content = JSON.stringify(doc);
  assert.doesNotMatch(content, /SendEvent|onMount|handleTick|SpeakItem|SpeakList/);
  const items = doc.mainTemplate.items[0].item.items;
  const launch = items.find(item => item.onPress?.type === 'OpenURL');
  assert.equal(launch.onPress.source, root);
  assert.equal(launch.when, '$' + '{environment.allowOpenURL}');
  assert.equal(launch.onPress.onFail.type, 'SetValue');
  assert.equal(content.split('https://').length, 2);
});
