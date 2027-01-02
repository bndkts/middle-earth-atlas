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

test('keyboard focus transfers to visible artwork when the marker is unavailable',()=>{
  const attrs=new Map();
  const landmark={hasAttribute:key=>attrs.has(key),setAttribute:(key,v)=>attrs.set(key,v),removeAttribute:key=>attrs.delete(key)};
  const marker={p:{x:50,y:50,n:'Edoras'},landmark,shown:true};
  const context=vm.createContext({illustratedMarkers:[marker],viewport:{width:100,height:100},
    V:{s:1,tx:0,ty:0},LAYERS:{labels:true},placeVisibleInTime:()=>true});
  vm.runInContext(app.slice(app.indexOf('function syncLandmarkFocus('),app.indexOf('function activateLandmark(')),context);
  context.syncLandmarkFocus();
  assert.equal(attrs.size,0);
  marker.shown=false;
  context.syncLandmarkFocus();
  assert.equal(attrs.get('tabindex'),'0');
  assert.equal(attrs.get('aria-label'),'Edoras');
  marker.shown=true;context.LAYERS.labels=false;
  context.syncLandmarkFocus();
  assert.equal(attrs.get('role'),'button');
  context.placeVisibleInTime=()=>false;
  context.syncLandmarkFocus();
  assert.equal(attrs.size,0);
});
test('the drawing styles of landmarks and creatures have no leftovers',()=>{
  const css=load('src/map.css').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\{[^}]*\}/g,'{}');
  const own=/^(moon|ag|gt|tw|vh|sm|eg|er|sk)-/;
  const styled=new Set([...css.matchAll(/\.([a-z][\w-]*)/g)].map(m=>m[1]).filter(c=>own.test(c)));
  const used=new Set([...html.matchAll(/class="([^"]+)"/g)].flatMap(m=>m[1].split(/\s+/)).filter(c=>own.test(c)));
  assert.ok(styled.size>40);
  assert.deepEqual([...styled].filter(c=>!used.has(c)),[],'styled but not drawn');
  assert.deepEqual([...used].filter(c=>!styled.has(c)),[],'drawn but not styled');
});
