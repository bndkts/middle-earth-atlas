import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';

const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');

test('landing help starts expanded while discovery sections stay collapsible',()=>{
  const el={innerHTML:'',addEventListener(){}};
  const context=vm.createContext({$:()=>el,FEATURED:[],PLACES:[],TIMELINE:[],JOURNEYS:[],ico:()=>''});
  vm.runInContext(source.slice(source.indexOf('function renderExplore(){'),source.indexOf('function wander(){')),context);
  vm.runInContext('renderExplore()',context);
  assert.match(el.innerHTML,/<details class="atlas-help" open>/);
  assert.equal((el.innerHTML.match(/<details class="entry-section">/g)||[]).length,2);
});

test('links from atlas entries and itineraries point to real Moria scenes',()=>{
  const c=vm.createContext({window:{}});
  for(const name of ['data','chapters']){
    vm.runInContext(readFileSync(new URL(`../src/${name}.js`,import.meta.url),'utf8'),c);
  }
  const {places,journeys,chapters}=c.window.ATLAS_DATA;
  const html=readFileSync(new URL('../maps/moria/index.html',import.meta.url),'utf8');
  vm.runInContext(source.slice(source.indexOf('const MORIA_SCENES'),source.indexOf('const mapEl =')),c);
  for(const [id,scene] of Object.entries(vm.runInContext('MORIA_SCENES',c))){
    assert.ok(places.some(p=>p.id===id),id);
    assert.ok(html.includes(`id="${scene}"`),scene);
    assert.ok(c.moriaLink(id).includes(`href="/maps/moria/#${scene}"`),id);
  }
  assert.match(c.moriaLink('moria'),/href="\/maps\/moria\/"/);
  assert.match(c.moriaLink('bridge-of-khazad-dum'),/moria\/#bridge/);
  assert.equal(c.moriaLink('rivendell'),'');
  assert.match(c.moriaPassage(journeys.find(j=>j.id==='fellowship').legs),/href="\/maps\/moria\/"/);
  assert.equal(c.moriaPassage(journeys.find(j=>j.id==='bilbo').legs),'');
  for(const id of ['lotr-b2-c04','lotr-b2-c05']){
    assert.match(c.moriaPassage(chapters.find(ch=>ch.id===id).locations),/href="\/maps\/moria\/"/);
  }
});

test('returning from Moria keeps the same world location after a rotation',()=>{
  const saved={s:1.55,tx:-1500,ty:-1200,width:390,height:844};
  const origin='https://atlas.bag-end.eu';
  const c=vm.createContext({
    viewport:{width:844,height:390}, store:{get:()=>saved}, homeView:()=>null,
    document:{referrer:origin+'/maps/moria/'}, location:{origin},
    performance:{getEntriesByType:()=>[{type:'back_forward'}]}
  });
  vm.runInContext(source.slice(source.indexOf('function initialWorldView('),source.indexOf('// ---------- init')),c);
  const result=c.initialWorldView();
  assert.equal(result.s,saved.s);
  assert.equal(c.viewport.width/2-result.tx,saved.width/2-saved.tx);
  assert.equal(c.viewport.height/2-result.ty,saved.height/2-saved.ty);
  c.document.referrer='';
  assert.deepEqual(c.initialWorldView(),result,'Back retains the view even with an empty referrer');
  c.performance.getEntriesByType=()=>[{type:'navigate'}];
  assert.equal(c.initialWorldView(),null,'a fresh visit at a new screen size still fits the whole atlas');
  Object.assign(c.viewport,{width:saved.width,height:saved.height});
  assert.equal(c.initialWorldView().tx,saved.tx);
});

test('cancelling an endpoint search releases the next atlas selection',()=>{
  const c=vm.createContext({
    dirPick:'a',activeChapter:null,restoringURL:true,body:{},
    $$:()=>[],setMapOnly(){},setFolded(){},syncURL(){}
  });
  vm.runInContext(source.slice(source.indexOf('function mode(id){'),source.indexOf('// ---------- little discoveries')),c);
  c.mode('search');
  assert.equal(c.dirPick,'a');
  c.mode('explore');
  assert.equal(c.dirPick,null,'choosing Moria after Escape should open its map');
});
