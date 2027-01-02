import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {refine} from './refine-woodland.mjs';
import {LIMIT} from './mirkwood.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/map.css',import.meta.url),'utf8');
const wood=html.split('\n').find(line=>line.startsWith('<g id="woodland-mirkwood"'));
const glyphs=[...wood.matchAll(/<use href="#(\w+)" transform="translate\((\S+) (\S+)\) rotate\((\S+)\) scale\((\S+)\)" class="([^"]+)"\/>/g)]
  .map(([,id,x,y,turn,scale,cls])=>({id,x:+x,y:+y,turn:+turn,scale:+scale,added:id.startsWith('cn')||/\brim\b/.test(cls)}));
const numbers=d=>d.match(/-?\d+(?:\.\d+)?/g).map(Number);
const ends=d=>{const v=numbers(d),out=[[v[0],v[1]]];for(let i=6;i<v.length;i+=6)out.push([v[i],v[i+1]]);return out;};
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
  for(const [,id,art] of html.matchAll(/^ <g id="((?:cn|mk)\d)">(.*)<\/g>$/gm)){
    assert.ok(art.split('<').length-1<=6,id+' has too many parts');
    assert.match(art,/^(?:<path class="\w+" d="[^"]+"\/>|<ellipse class="\w+" cx="\S+" cy="\S+" rx="\S+" ry="\S+"\/>)+$/,id+' must stay plain enough for the canvas');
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
  assert.match(css,/\.boot #woodland-mirkwood :is\(\[href\^="#cn"\],\.rim\)[^{]*\{display:none\}/);
  const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8'),shown=app.indexOf("classList.remove('boot')");
  assert.ok(shown>0&&shown<app.indexOf('engine.index('),'everything is shown before the tiles read the map');
});
