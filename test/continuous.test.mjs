import test from 'node:test';
import assert from 'node:assert/strict';
import { silkPreference, continuousSilk } from '../docs/app/continuous.js';

function setup() {
  const values = new Map([['other','untouched']]);
  const area = {
    getItem:key=>values.get(key) ?? null,
    setItem:(key,value)=>values.set(key,value),
    removeItem:key=>values.delete(key),
  };
  const preference = silkPreference('panel/silk',()=>area);
  const seen = {visible:true,progress:false,problem:'',playing:false,screen:false,starts:0};
  const controller = continuousSilk({
    preference, visible:()=>seen.visible, notify:()=>{},
    wake:{forSilk(value){seen.screen=value;}},
    player:interrupt=>{
      seen.interrupt=interrupt;
      return {
        begin(){seen.playing=true;seen.starts++;},
        stop(){seen.playing=false;},
        problem:()=>seen.problem,
        advancing:()=>seen.progress,
      };
    },
  });
  return {seen,values,controller,preference};
}

test('continuous playback requires a specific local opt-in and defaults off on read failure', () => {
  const {seen,values,controller}=setup();
  for(const entry of [null,'false','true','0','enabled','{}']) {
    values.set('panel/silk',entry);
    controller.restore();
    controller.resume();
    controller.retry();
    assert.equal(seen.starts,0);
  }
  const blocked=silkPreference('key',()=>{throw Error('Storage disabled');});
  assert.equal(blocked.read(),false);
  assert.equal(blocked.save(true),false);
  assert.equal(blocked.save(false),false);
  assert.equal(values.get('other'),'untouched');
});

test('one visible session keeps playing independently of the 15 minute, 1 hour and 8 hour checks', () => {
  const {seen,controller,values}=setup();
  controller.set(true);
  assert.equal(controller.state().phase,'starting');
  assert.equal(values.get('panel/silk'),'1');
  assert.equal(seen.screen,true);
  controller.tick();
  assert.equal(controller.state().phase,'starting');
  seen.progress=true;
  for(let i=0;i<28801;i++) controller.tick();
  assert.equal(controller.state().phase,'playing');
  assert.equal(seen.starts,1);
  controller.set(false);
  assert.equal(seen.screen,false);
  assert.equal(seen.playing,false);
  assert.deepEqual([...values],[['other','untouched']]);
  controller.resume();
  controller.restore();
  assert.equal(seen.starts,1);
});

test('an opted-in hidden page waits and rechecks consent after a freeze', () => {
  const {seen,controller,preference}=setup();
  preference.save(true);
  seen.visible=false;
  controller.restore();
  controller.tick();
  controller.resume();
  assert.equal(seen.starts,0);
  seen.visible=true;
  controller.resume();
  controller.resume();
  assert.equal(seen.starts,1);
  seen.visible=false;
  controller.tick();
  assert.equal(seen.playing,false);
  assert.equal(seen.screen,false);
  preference.save(false);
  seen.visible=true;
  controller.resume();
  assert.equal(seen.starts,1);
  assert.equal(controller.state().enabled,false);
});

test('denial and stalled playback release the screen and never spin on retry', () => {
  const {seen,controller}=setup();
  controller.set(true);
  seen.interrupt('blocked');
  assert.equal(controller.state().phase,'blocked');
  assert.equal(seen.screen,false);
  for(let i=0;i<100;i++){ controller.tick();controller.resume(); }
  assert.equal(seen.starts,1);
  controller.retry();
  assert.equal(seen.starts,2);
  seen.progress=true;
  controller.tick();
  seen.problem='media';
  controller.tick();
  assert.equal(controller.state().phase,'paused');
  assert.equal(seen.playing,false);
  assert.equal(seen.screen,false);
  controller.set(false);
  seen.interrupt('media');
  assert.equal(controller.state().phase,'off');
});
