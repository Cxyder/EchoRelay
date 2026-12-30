import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { observe, readTrial, start, recordLock } from '../docs/app/state.js';
import { dashboard, layout, catalog, readLayout, accents, homeTypes, preset, codeFor } from '../docs/panel/config.js';
import { savedReadings, reading, encode, decode, isExpired, fromClaude, fromCodex } from '../docs/panel/limits.js';
import { normalize, savedWeather, location, sky } from '../docs/panel/weather.js';
import { dayNumber, safeLink } from '../docs/panel/storage.js';

const source = path => JSON.parse(readFileSync('docs/' + path,'utf8'));
const config = source('dashboard.json');
const now = Date.UTC(2026,1,1,8);
const later = now + 180 * 60000;

test('the public layout, schema and widget catalog agree', () => {
  const shape = source('dashboard.schema.json');
  assert.equal(dashboard(config).version,1);
  assert.deepEqual(shape.$defs.widget.properties.type.enum, catalog.map(w=>w.type));
  assert.deepEqual(shape.properties.home.properties.accent.enum,Object.keys(accents));
  assert.deepEqual(shape.properties.home.properties.widgets.items.allOf[1].properties.type.enum,homeTypes);
  assert.deepEqual(layout({...config.personal,widgets:catalog}).widgets,catalog);
  assert.deepEqual(readLayout(JSON.stringify(config.personal)),config.personal);
});

test('reject private tiles on the public page, invalid settings and data inside layouts', () => {
  assert.throws(() => dashboard({...config,home:config.personal}));
  assert.throws(() => dashboard({...config,account:'extra'}));
  const w = config.personal.widgets[0];
  for (const widgets of [[],[w,w],[{...w,id:'bad id'}],[{...w,title:''}],[{...w,type:'unknown'}],
    [{...w,city:'example'}],[{...w,source:'external'}],[{...w,type:'world',zone:'Not/AZone'}]]) {
    assert.throws(() => layout({...config.personal,widgets}));
  }
  assert.throws(() => readLayout('x'.repeat(8193)));
});

test('Codex chooses the codex bucket and identifies windows by duration, not position', () => {
  const sample = {rateLimitsByLimitId:{codex:{primary:{windowDurationMins:10080,usedPercent:22,resetsAt:later/1000}}},
    rateLimits:{primary:{windowDurationMins:300,usedPercent:97}}};
  assert.deepEqual(fromCodex(sample,now),[{key:'codex7',left:78,at:now,reset:later}]);
  assert.deepEqual(fromCodex({rateLimits:{primary:null}},now),[]);
  assert.deepEqual(fromCodex({rateLimits:{primary:{windowDurationMins:300,usedPercent:null}}},now),[]);
  assert.deepEqual(fromCodex({rateLimits:{primary:{windowDurationMins:40,usedPercent:70}}},now),[]);
});

test('Claude limits can be independently absent, depleted, fractional or expired', () => {
  assert.deepEqual(fromClaude({},now),[]);
  assert.deepEqual(fromClaude({rate_limits:{five_hour:{used_percentage:100},seven_day:{used_percentage:0}}},now)
    .map(v => v.left),[0,100]);
  assert.equal(fromClaude({rate_limits:{five_hour:{used_percentage:26.8}}},now)[0].left,73.2);
  assert.equal(fromClaude({rate_limits:{seven_day:{used_percentage:16,resets_at:(now-1000)/1000}}},now).length,0);
});

test('numeric samples include their time and expire without fabricating a full quota', () => {
  for (const key of ['codex5','codex7','claude5','claude7']) {
    const value = reading(key,37,now,later);
    assert.deepEqual(decode(encode(value),now),value);
    assert.deepEqual(decode(encode(value).replaceAll(' ',''),now),value);
    assert.equal(isExpired(value,later),true);
    assert.throws(() => decode(encode(value),later));
    assert.throws(() => decode(encode(value),now-360000));
    assert.deepEqual(savedReadings([null,{...value,meta:'omitted'}]),[value]);
  }
  assert.equal(isExpired(reading('codex5',100,now),now+300*60000),true);
  assert.throws(() => decode('0123456789',now));
  assert.throws(() => decode('1999 1234567 00123',now));
  assert.equal(reading('unknown',42,now),null);
  assert.equal(reading('claude7',103,now),null);
});

test('exporters omit unrelated input, including on failure', () => {
  const invoke = (mode,input) => spawnSync(process.execPath,['tools/read-usage.mjs',mode],{input,encoding:'utf8'});
  for (const mode of ['codex-stdin','claude']) {
    const result = invoke(mode,JSON.stringify({other:'DO_NOT_COPY_THIS',
      rateLimits:{primary:{windowDurationMins:300,usedPercent:17}},
      rate_limits:{five_hour:{used_percentage:17}},
    }));
    assert.equal(result.status,0,result.stderr);
    assert.match(result.stdout,/83% residuo/);
    assert.doesNotMatch(result.stdout + result.stderr,/DO_NOT_COPY_THIS/);
    const failed = invoke(mode,'DO_NOT_COPY_THIS');
    assert.equal(failed.status,1);
    assert.doesNotMatch(failed.stdout + failed.stderr,/DO_NOT_COPY_THIS/);
  }
});

test('weather adapter requires finite values and preserves zero and missing precipitation', () => {
  const place = location({name:'Test',latitude:0.12345,longitude:-1.456});
  assert.equal(place.latitude,0.12);
  assert.equal(place.longitude,-1.46);
  const raw={current:{temperature_2m:0,weather_code:0,is_day:0},daily:{
    time:['2026-03-26','2026-03-27','2026-03-28'],weather_code:[0,80,61],
    temperature_2m_min:[-4,-3,0],temperature_2m_max:[5,9,10],precipitation_probability_max:[0,null,71],
  }};
  const weather=normalize(raw);
  assert.deepEqual(weather.days.map(d=>d.rain),[0,null,71]);
  assert.equal(sky(weather.code,weather.night)[0],'moon');
  assert.equal(savedWeather({place,weather,at:now}).weather.temperature,0);
  assert.equal(savedWeather({place,weather:{},at:now}).weather,null);
  raw.current.temperature_2m=null;
  assert.equal(normalize(raw),null);
});

test('countdowns use calendar days and links allow only explicit HTTPS destinations', () => {
  assert.equal(dayNumber('2026-03-30')-dayNumber('2026-03-28'),2);
  assert.equal(dayNumber('2026-02-29'),null);
  assert.equal(safeLink('https://example.com'), 'https://example.com/');
  for (const url of ['relative','http://example.com','data:,text','https://user@example.com/']) {
    assert.equal(safeLink(url),null);
  }
});

test('screen check preserves old measurements and compares requested lengths and wake lock changes', () => {
  const legacy = {start:now,last:now+15000,reason:''};
  assert.deepEqual(readTrial(legacy),{...legacy,reason:'reload',minutes:480,wake:'unknown',touched:false});
  assert.equal(readTrial({...legacy,minutes:0}),null);
  for (const minutes of [15,60,480]) {
    let trial = start(now,minutes,'on');
    for (let s=15;s<=minutes*60;s+=15) trial=observe(trial,now+s*1000);
    assert.equal(trial.reason,'complete');
    assert.deepEqual(readTrial(trial),trial);
    assert.equal(recordLock(trial,'off'),trial);
  }
  assert.equal(recordLock(start(now,15,'on'),'off').wake,'lost');
  assert.equal(recordLock(start(now,15,'off'),'on').wake,'mixed');
  assert.equal(observe(start(now,15,'on'),now+2000,'freeze').reason,'freeze');
  assert.throws(()=>start(now,30));
});

test('short layout codes represent only built-in settings and never private contents',()=>{
  assert.equal(codeFor(config.personal),'10123');
  assert.deepEqual(preset('10 1-2-3'),config.personal);
  assert.equal(codeFor(preset('311294')),'311294');
  assert.deepEqual(preset('10123456789').widgets,catalog);
  for (const invalid of ['','9','4111','000','10','19234','1090','https://example.com/']) {
    assert.throws(()=>preset(invalid));
  }
  const named = preset('1017');
  named.widgets[0].title = 'My private title';
  assert.equal(codeFor(named),null);
});

test('layout CLI round-trips the documented assistant preset',()=>{
  const invoke = (...args) => spawnSync(process.execPath,['tools/layout.mjs',...args],{encoding:'utf8'});
  const cli = invoke('weather','usage','checklist','note','--accent=mint');
  assert.equal(cli.status,0,cli.stderr);
  assert.match(cli.stdout,/\n101234\n$/);
  assert.equal(invoke('101234').stdout,cli.stdout);
  assert.equal(invoke('weather','weather').status,1);
});

test('public assets and the two Pages layouts carry no saved personal data',()=>{
  const raw = readFileSync('docs/sw.js','utf8');
  const list = raw.split('const shell = [')[1].split('].map(')[0];
  const shell = [...list.matchAll(/'([^']+)'/g)].map(m=>m[1]);
  assert.equal(new Set(shell).size,shell.length);
  for (const name of shell) {
    assert.doesNotMatch(name,/data\/|\.txt|^https?:/);
    const file = name === './' ? 'index.html' : name;
    assert.ok(readFileSync('docs/' + file).length > 0);
  }
  for (const scope of [config.home,config.personal]) {
    for (const w of scope.widgets) {
      assert.ok(Object.keys(w).every(k=>['type','id','title','zone'].includes(k)));
    }
  }
  assert.equal(readFileSync('docs/dashboard.json','utf8').includes('usedPercent'),false);
});
