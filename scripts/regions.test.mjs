import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {refine,readPlaces,RANGES,HILLS,SUMMITS,GROUND} from './refine-regions.mjs';
import {inside} from './refine-mordor.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/map.css',import.meta.url),'utf8');
const symbol=id=>html.match(new RegExp('<g id="'+id+'">([\\s\\S]*?)</g>'))?.[1];
const layer=name=>html.match(new RegExp('^<g class="'+name+'"[^\\n]*','m'))?.[0]||'';
const uses=line=>[...line.matchAll(/<use href="#([\w-]+)" transform="translate\(([\d.]+) ([\d.]+)\)([^"]*)"([^>]*)\/>/g)]
  .map(([tag,id,x,y,rest,attrs])=>({tag,id,x:+x,y:+y,scale:+(rest.match(/scale\(([\d.]+)/)?.[1]??1),region:attrs.match(/\brg-(?!low|ash)([a-z]+)/)?.[1],low:/\brg-low\b/.test(attrs)}));

test('the regions are generated and a second pass changes nothing',()=>{
  assert.ok(refine(html,readPlaces())===html,'run node scripts/refine-regions.mjs --write');
});

test('every peak outside Mordor is drawn in the stone of its own range',()=>{
  const peaks=uses(layer('peaks')).filter(p=>p.region!=='mordor');
  assert.equal(peaks.length,1195);
  const named=new Set(Object.values(SUMMITS)),seen=new Set();
  for(const p of peaks){
    const range=RANGES.find(r=>inside([p.x,p.y],r.area));
    assert.equal(p.region,range?.id,p.tag);
    if(named.has(p.id)){assert.equal(SUMMITS[`${p.x} ${p.y}`],p.id);seen.add(p.id);}
    else assert.match(p.id,new RegExp('^'+range.art+'\\d$'),p.tag);
    assert.equal(p.low,p.scale<.5,'foothills step back: '+p.tag);
  }
  assert.deepEqual([...seen].sort(),[...named].sort());
  assert.doesNotMatch(html,/href="#pk\w"|<g id="pk[0-3s]">/,'the shared alpine peaks are gone');
});

test('every hill wears the colour of the country or range it stands in',()=>{
  const countries=new Set([...HILLS,...RANGES].map(r=>r.id));
  for(const name of ['hillglyphs','fringe'])for(const h of uses(layer(name))){
    if(h.region==='mordor')continue;
    assert.ok(countries.has(h.region),h.tag);
    assert.ok([...HILLS,...RANGES].some(r=>r.id===h.region&&inside([h.x,h.y],r.area)),h.tag);
  }
});

test('a relief glyph outside every region is reported, not skipped',()=>{
  const lost=html.replace(/(<g class="hillglyphs">.*?<use href="#hl\d" transform="translate\()[\d.]+ [\d.]+/,'$12300 300');
  assert.notEqual(lost,html);
  assert.throws(()=>refine(lost,readPlaces()),/Hill at 2300,300 belongs to no region/);
});

test('ranges differ in drawing and in colour',()=>{
  const ridge=id=>symbol(id)?.match(/class="pkl[^"]*" d="([^"]+)"/)?.[1];
  const ridges=[...new Set(RANGES.map(r=>r.art))].flatMap(art=>[0,1,2,3].map(n=>ridge(art+n))).concat(Object.values(SUMMITS).map(ridge));
  assert.ok(ridges.every(Boolean));
  assert.equal(new Set(ridges).size,ridges.length,'two peaks share one silhouette');
  const stones=RANGES.map(({id})=>css.match(new RegExp('^\\.rg-'+id+'\\{([^}]*)\\}','m'))?.[1].match(/--peak:([^;]+)/)?.[1]);
  assert.ok(stones.every(Boolean));
  assert.equal(new Set(stones).size,stones.length);
  for(const {id} of HILLS)assert.match(css,new RegExp('^\\.rg-'+id+'\\{[^}]*--hill:','m'),id);
});

test('regional glyphs stay flat enough for the canvas renderer and use known styles',()=>{
  const ids=new Set([...uses(layer('peaks')),...uses(layer('fringe')),...uses(layer('hillglyphs')+layer('wilds'))].map(u=>u.id).filter(id=>id!=='doom'&&id!=='erebor'));
  for(const {symbols} of GROUND)symbols.forEach(id=>ids.add(id));
  for(const id of ids){
    const body=symbol(id);
    assert.ok(body,id);
    assert.doesNotMatch(body,/<(?!path|ellipse|circle|\/)|transform=|style=|url\(|filter=|mask=|stroke-width=/,id);
    for(const [,names] of body.matchAll(/class="([^"]+)"/g))for(const name of names.split(' '))
      assert.match(css,new RegExp('\\.'+name+'[{,. ]'),id+' uses .'+name);
  }
});

test('ground details keep to land, to their cull bucket and to a calm number',()=>{
  const wilds=layer('wilds'),coast=[...html.match(/<path id="landp"[^>]* d="([^"]+)"/)[1].matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(m=>[+m[1],+m[2]]);
  let count=0;
  for(const [,bx,by,body] of wilds.matchAll(/<g class="bk" data-b="(\d+),(\d+)">(.*?)<\/g>/g))for(const u of uses(body)){
    count++;
    assert.deepEqual([Math.floor(u.x/300),Math.floor(u.y/300)],[+bx,+by],u.tag);
    assert.ok(inside([u.x,u.y],coast),u.tag);
    assert.match(u.tag,/class="d2"/,'details vanish in the phone overview');
  }
  assert.ok(count>150&&count<=420,String(count));
});

test('the shade below the ranges is soft: no filled outline outside Mordor',()=>{
  for(const [,d] of html.matchAll(/<path class="menv" d="([^"]+)"/g)){
    const xs=[...d.matchAll(/(-?[\d.]+),-?[\d.]+/g)].map(m=>+m[1]);
    assert.ok(Math.min(...xs)>1580,'hard-edged range shadow at x '+Math.min(...xs));
  }
  for(const {id} of RANGES)assert.match(html,new RegExp('fill="url\\(#wash-foot-'+id+'\\)"'),id);
});
