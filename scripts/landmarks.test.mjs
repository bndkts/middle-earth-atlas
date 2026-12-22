import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const load = name => readFileSync(new URL('../' + name,import.meta.url),'utf8');
const html = load('index.html'), app = load('src/app.js');

test('illustrated landmarks use the same anchors and dates as their markers',()=>{
  const context = {window:{}};
  vm.runInNewContext(load('src/data.js'),context);
  const icons = [...html.matchAll(/<g class="deco landmark" data-pid="([^"]+)"[^>]+>/g)];
  assert.equal(new Set(icons.map(([,id])=>id)).size,8);
  for (const [tag,id] of icons) {
    const p = context.window.ATLAS_DATA.places.find(p=>p.id===id);
    assert.ok(p,id);
    assert.ok(tag.includes(`translate(${p.x} ${p.y})`),id);
    assert.ok(tag.includes(`data-from="${p.f}"`),id);
    if(p.to!=null) assert.ok(tag.includes(`data-to="${p.to}"`),id);
    assert.match(tag,/data-half-width="\d+" data-height="\d+"/);
  }
});
test('landmark engravings grow with zoom but keep a bounded footprint',()=>{
  const scale=vm.runInNewContext(app.slice(app.indexOf('function landmarkScale('),app.indexOf('const MK ='))+'\nlandmarkScale');
  let previous=0;
  for(const s of [.18,.3,.5,1,1.5,2,3,4,8,12]){
    const width=40*s*scale(s);
    assert.ok(width>=previous-1e-6 && width<=90.001);
    previous=width;
  }
});

test('the offline cache contains the exact URL imported for discoveries',()=>{
  const module=app.match(/import\('\.(\/details\.mjs[^']*)'\)/)[1];
  assert.ok(load('service-worker.js').includes(JSON.stringify('/src'+module)));
});

test('motion is finite and only enabled for visitors who allow it',()=>{
  const css=load('src/map.css').split('@media(prefers-reduced-motion:no-preference)')[1];
  assert.match(css,/animation:lift-smoke [^}]* 2}/);
  assert.match(css,/animation:dim-embers [^}]* 3}/);
  assert.doesNotMatch(css,/infinite/);
});
