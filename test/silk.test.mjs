import test from 'node:test';
import assert from 'node:assert/strict';
import { silentWave } from '../docs/app/silk.js';
import { start, observe, recordLock, readTrial, readState } from '../docs/app/state.js';

const at = Date.parse('2026-03-19T13:00:00Z');

test('local clip contains sixteen seconds of zero-valued signed PCM and no metadata', () => {
  const b = Buffer.from(silentWave());
  assert.equal(b.subarray(0,4).toString(),'RIFF');
  assert.equal(b.readUInt32LE(4),b.length-8);
  assert.equal(b.subarray(8,16).toString(),'WAVEfmt ');
  assert.equal(b.readUInt32LE(16),16);
  assert.equal(b.readUInt16LE(20),1);
  assert.equal(b.readUInt16LE(22),1);
  assert.equal(b.readUInt32LE(24),8000);
  assert.equal(b.readUInt32LE(28),16000);
  assert.equal(b.readUInt16LE(32),2);
  assert.equal(b.readUInt16LE(34),16);
  assert.equal(b.subarray(36,40).toString(),'data');
  assert.equal(b.readUInt32LE(40),16*16000);
  assert.deepEqual(b.subarray(44),Buffer.alloc(16*16000));
});

test('a Silk observation survives reload only as evidence and cannot switch on future playback', () => {
  const trial = start(at,15,'on',true);
  assert.equal(readTrial(trial).reason,'reload');
  assert.equal(start(at,15,'on').silk,undefined);
  assert.equal(readTrial({...trial,silk:'true'}).silk,undefined);
  const old = observe(start(at,15,'on'),at+1000,'hidden');
  const state = readState(JSON.stringify({version:1,trial,history:[old]}));
  assert.deepEqual(state.history,[old]);
  assert.deepEqual(state.trial,{...trial,reason:'reload'});
  assert.equal(recordLock(trial,'off').silk,true);
});

test('refusal and media interruption never count as a completed check', () => {
  for (const reason of ['blocked','media']) {
    const trial = observe(start(at,15,'off',true),at+1000,reason);
    assert.deepEqual(readTrial(trial),trial);
    assert.equal(readTrial({...trial,silk:false}),null);
    assert.equal(observe(trial,at+900000).reason,reason);
  }
  let trial = start(at,15,'on',true);
  for (let second=1;second<=900;second++) trial = observe(trial,at+second*1000);
  assert.equal(trial.reason,'complete');
  assert.deepEqual(readTrial(trial),trial);
});
