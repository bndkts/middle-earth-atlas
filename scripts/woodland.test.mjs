import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {FORESTS,refine} from './refine-woodland.mjs';
import {LIMIT} from './mirkwood.mjs';
import {CLUMPS,lonely,uses} from './canopy.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const atlas={};atlas.window=atlas;vm.runInNewContext(readFileSync(new URL('../src/data.js',import.meta.url),'utf8'),atlas);
const {places}=atlas.ATLAS_DATA;
const css=readFileSync(new URL('../src/map.css',import.meta.url),'utf8');
const wood=html.split('\n').find(line=>line.startsWith('<g id="woodland-mirkwood"'));
const glyphs=[...wood.matchAll(/<use href="#(\w+)" transform="translate\((\S+) (\S+)\) rotate\((\S+)\) scale\((\S+)\)" class="([^"]+)"\/>/g)]
  .map(([,id,x,y,turn,scale,cls])=>({id,x:+x,y:+y,turn:+turn,scale:+scale,added:id.startsWith('cn')||/\brim\b/.test(cls)}));
const numbers=d=>d.match(/-?\d+(?:\.\d+)?/g).map(Number);
const ends=d=>{const v=numbers(d),out=[[v[0],v[1]]];for(let i=6;i<v.length;i+=6)out.push([v[i],v[i+1]]);return out;};
// Close enough that nothing fits between two points: a road curve is up to 130 units long.
const curve=(d,steps=60)=>{const v=numbers(d),out=[[v[0],v[1]]];for(let i=2;i+5<v.length;i+=6){const [px,py]=out.at(-1);for(let k=1;k<=steps;k++){const t=k/steps,u=1-t;
  out.push([0,1].map(a=>u*u*u*[px,py][a]+3*u*u*t*v[i+a]+3*u*t*t*v[i+2+a]+t*t*t*v[i+4+a]));}}return out;};
const inside=(x,y,P)=>{let hit=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[d,e]=P[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)hit=!hit;}return hit;};
const boundary=ends(html.match(/class="fwash f-dark mirk" d="([^"]+)"/)[1]);

test('the woodland is generated and a second pass changes nothing',()=>{
  assert.ok(refine(html)===html,'run node scripts/refine-woodland.mjs --write');
});

test('the roof of Mirkwood grows between trees that never move',()=>{
  assert.equal(glyphs.length,wood.split('<use ').length-1,'every glyph is written in the form the canvas can stamp');
  const old=glyphs.filter(g=>!g.added);
  assert.equal(old.length,740,'615 trees and 125 pines along the eaves');
  assert.equal(createHash('sha256').update(old.map(g=>[g.x,g.y,g.turn,g.scale].join()).sort().join('\n')).digest('hex').slice(0,16),'decaa4c2d77fce3b','a tree of Mirkwood moved');
  assert.ok(glyphs.length-old.length<=LIMIT,`${glyphs.length-old.length} new glyphs`);
  for(const [,id,art] of html.matchAll(/^ <g id="((?:cn|mk)[a-z]?\d)">(.*)<\/g>$/gm)){
    assert.ok(art.split('<').length-1<=6,id+' has too many parts');
    assert.match(art,/^(?:<path class="[\w-]+" d="[^"]+"\/>|<ellipse class="\w+" cx="\S+" cy="\S+" rx="\S+" ry="\S+"\/>)+$/,id+' must stay plain enough for the canvas');
  }
});

test('southern crowns overlap northern ones, also where two buckets meet',()=>{
  for(const [,bucket,content] of wood.matchAll(/<g class="bk" data-b="([^"]+)">(.*?)<\/g>/g))
    for(const [,x,y] of content.matchAll(/translate\((\S+) (\S+)\)/g))assert.equal(bucket,`${Math.floor(x/300)},${Math.floor(y/300)}`);
  glyphs.forEach((g,i)=>{for(let j=i+1;j<glyphs.length;j++){const t=glyphs[j];
    if(t.y<g.y&&Math.abs(t.x-g.x)<34&&g.y-t.y<26)assert.fail(`${t.id} at ${t.x} ${t.y} is painted over ${g.id} at ${g.x} ${g.y}`);}});
});

test('the roof leaves rivers, Dol Guldur and the paper outside open',()=>{
  const water=[...html.matchAll(/class="rv"[^>]* d="([^"]+)"/g)].flatMap(([,d])=>ends(d)).filter(([x,y])=>inside(x,y,boundary));
  assert.ok(water.length>20,'the rivers of Mirkwood are found');
  const [hx,hy]=[1440,1085]; // Dol Guldur in src/data.js
  for(const g of glyphs.filter(g=>g.id.startsWith('cn'))){
    assert.ok(inside(g.x,g.y-4,boundary)||g.id==='cn5',`${g.id} at ${g.x} ${g.y} stands outside the forest`);
    assert.ok(water.every(([x,y])=>Math.hypot(x-g.x,y-g.y+4*g.scale)>3),`${g.id} at ${g.x} ${g.y} stands in a river`);
    assert.ok(Math.hypot(g.x-hx,g.y-hy)>6,`${g.id} hides Dol Guldur`);
  }
  for(const [,cx,cy,rx,ry] of html.matchAll(/class="mirk-gloom" cx="(\S+)" cy="(\S+)" rx="(\S+)" ry="(\S+)"/g))
    for(let a=0;a<360;a+=10)assert.ok(inside(+cx+Math.cos(a*Math.PI/180)*rx,+cy+Math.sin(a*Math.PI/180)*ry,boundary),'shade spills onto the paper');
});

test('the new growth stays out of the first paint',()=>{
  assert.match(css,/\.boot #forest-trees :is\(\[href\^="#cn"\],\.rim\)[^{]*\{display:none\}/);
  const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8'),shown=app.indexOf("classList.replace('boot', 'sketch')");
  assert.ok(shown>0&&shown<app.indexOf('engine.index('),'everything is laid out before the tiles read the map');
  assert.match(css,/\.sketch #forest-trees :is\(\[href\^="#cn"\],\.rim\)\{visibility:hidden\}/,'hidden, but measured');
  assert.match(css,/:is\(\.boot,\.sketch\) #forest-trees\{--fine:hidden\}/,'the sketch asks for light trees');
  assert.match(css,/^\.cng,\.cns,\.cnl,\.cnt,\.trs\{visibility:var\(--fine,inherit\)\}/m,'and the marks of the crowns listen');
  assert.match(readFileSync(new URL('../src/tiles.js',import.meta.url),'utf8'),/if \(!live && o\.onFail\) o\.onFail\(\);/,'an engine that fails says so');
  for(const end of ['onFail: finishSketch','catch (e) { finishSketch(); return noTiles; }',"add('tiled'); finishSketch()",'setTimeout(finishSketch'])
    assert.ok(app.includes(end),'the sketch ends with '+end);
});

// ---------- the other woods ----------
const trees=html.slice(html.indexOf('<g id="forest-trees"'),html.indexOf('<g class="rivers">'));
const group=id=>trees.split('\n').find(line=>line.startsWith(`<g id="${id}"`));
const read=s=>[...s.matchAll(/<use href="#(\w+)" transform="translate\((\S+) (\S+)\)(?: rotate\((\S+)\))? scale\((\S+)\)"(?: class="([^"]*)")?\/>/g)]
  .map(([,id,x,y,turn,scale,cls=''])=>({id,x:+x,y:+y,turn:+(turn||0),scale:+scale,cls,added:id.startsWith('cn')||/\brim\b/.test(cls)}));

test('no older tree of any wood, copse or orchard moves',()=>{
  const old=read(trees).filter(g=>!g.added);
  assert.equal(read(trees).length,trees.split('<use ').length-1,'every glyph is written in the form the canvas can stamp');
  assert.equal(old.length,1927);
  assert.equal(createHash('sha256').update(old.map(g=>[g.x,g.y,g.turn,g.scale].join()).sort().join('\n')).digest('hex').slice(0,16),'8023e1d0e9ac00ea','an older tree moved');
});

// Most new glyphs per wood: together they cost the start of the map time.
const TOTALS={'woodland-fangorn':130,'woodland-celebrant':35,'woodland-forlindon':170,'woodland-harlindon':95,'eryn-vorn-trees':70,'woodland-lorien':50,
  'woodland-old-forest':18,'woodland-chetwood':8,'woodland-trollshaws':40,'woodland-druadan':28,'woodland-firien':18,'woodland-ithilien':90,'woodland-bindbole':8,
  'woodland-woody-end':8,'woodland-lossarnach':20,'woodland-grey-wood':8,'woodland-carrock':24,'woodland-eregion':30};

// Places with a marker that no new crown may cover.
const OPEN=['derndingle','treebeards-hill','entwash-source','forlond','caras-galadhon','cerin-amroth','the-tongue','hay-gate','high-hay','bonfire-glade','tom-bombadils-house',
  'crickhollow','combe','forsaken-inn','trolls-cave','eilenach','halifirien','imloth-melui','crossings-of-erui','henneth-annun','forbidden-pool','cross-roads','stock','woodhall',
  'rammas-echor','carrock','old-ford','beorns-house','ost-in-edhil','haysend','breredon'];

test('every wood keeps to its ground and leaves water, roads, places and the great peaks open',()=>{
  const lanes=cls=>[...html.matchAll(new RegExp(`class="${cls}"[^>]* d="([^"]+)"`,'g'))].flatMap(([,d])=>curve(d));
  const rivers=lanes('rv'),roads=lanes('road road-(?:old|path|main|dark)');
  assert.ok(rivers.length>500&&roads.length>200,'rivers and roads are found');
  const symbols=new Set([...html.matchAll(/^ <g id="([\w-]+)">/gm)].map(m=>m[1]));
  const open=OPEN.map(id=>places.find(p=>p.id===id)||assert.fail('no place '+id));
  const peaks=[...html.matchAll(/<use href="#(methedras|mindolluin)" transform="translate\((\S+) (\S+)\) scale\((\S+)\)"/g)]
    .map(([,id,x,y,k])=>({id,x:+x,y:+y,w:(id==='methedras'?14:16)*k,h:(id==='methedras'?24:23)*k}));
  assert.equal(peaks.length,2);
  const wrong=[];
  for(const forest of FORESTS){
    const line=group(forest.id),list=read(line),added=list.filter(g=>g.added),edge=ends(html.match(forest.wash)[1]);
    assert.ok(added.length>0&&added.length<=TOTALS[forest.id],`${forest.id}: ${added.length} new glyphs`);
    for(const g of list)assert.ok(symbols.has(g.id),`${g.id} is not drawn`);
    for(const [,bucket,content] of line.matchAll(/<g class="bk" data-b="([^"]+)">(.*?)<\/g>/g))
      for(const g of read(content))assert.equal(bucket,`${Math.floor(g.x/300)},${Math.floor(g.y/300)}`);
    list.forEach((g,i)=>{for(let j=i+1;j<list.length;j++){const t=list[j];
      if(t.y<g.y&&Math.abs(t.x-g.x)<34&&g.y-t.y<26)assert.fail(`${forest.id}: ${t.id} at ${t.x} ${t.y} is painted over ${g.id} at ${g.x} ${g.y}`);}});
    for(const g of added){
      const low=/hem/.test(g.cls)||g.id==='cn5',clump=/^cn/.test(g.id),middle=g.y-(low?2:clump?4:8)*g.scale; // of the crown
      const far=(list,y)=>list.reduce((m,[x,z])=>Math.min(m,Math.hypot(x-g.x,z-y)),1e9),fail=what=>wrong.push(`${forest.id}: ${g.id} at ${g.x} ${g.y} ${what}`);
      if(!edge.some(([x,y])=>Math.hypot(x-g.x,y-g.y)<9)&&!inside(g.x,g.y-4,edge))fail('stands outside its ground');
      if(far(rivers,clump?middle:g.y)<2.5||far(rivers,middle)<2.5)fail('stands in a river');
      if(clump&&far(roads,middle)<2.5||!clump&&far(roads,g.y)<1.5)fail('stands on a road');
      for(const p of open)if(Math.hypot(g.x-p.x,middle-p.y)<4)fail('hides '+p.id);
      for(const p of peaks)if(g.y<p.y&&Math.abs(g.x-p.x)<p.w*(1-(p.y-g.y)/p.h))fail('climbs '+p.id);
    }
  }
  assert.deepEqual(wrong,[]);
});

test('no scrub stands alone and no new growth hides a peak of Mordor',()=>{
  const wrong=[],peaks=[...html.matchAll(/<use href="#mp\d" transform="translate\((\S+) (\S+)\)[^"]*scale\((\S+)\)/g)].map(([,x,y,k])=>({x:+x,y:+y,k:+k}));
  assert.ok(peaks.length>100,'the peaks of Mordor are found');
  for(const forest of FORESTS){
    const list=uses(group(forest.id)),clumps={...CLUMPS,...forest.clumps};
    for(const g of list.filter(g=>g.id.startsWith('cn'))){
      if(/hem/.test(g.cls)&&lonely(g,list,clumps))wrong.push(`${forest.id}: ${g.id} at ${g.x} ${g.y} stands alone`);
      for(const p of peaks)if(Math.hypot(g.x-p.x,g.y-4*g.s-(p.y-13*p.k))<5)wrong.push(`${forest.id}: ${g.id} at ${g.x} ${g.y} hides the peak at ${p.x} ${p.y}`);
    }
  }
  assert.deepEqual(wrong,[]);
});

test('touching woods are painted from north to south',()=>{
  const order=[...trees.matchAll(/^<g id="([\w-]+)"/gm)].map(m=>m[1]);
  for(const [north,south] of [['woodland-lorien','woodland-celebrant'],['woodland-celebrant','woodland-fangorn'],['woodland-grey-wood','woodland-druadan']])
    assert.ok(order.indexOf(north)>=0&&order.indexOf(north)<order.indexOf(south),`${north} lies behind ${south}`);
});
