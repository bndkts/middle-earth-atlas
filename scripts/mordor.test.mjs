import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {refine,inside,REGION} from './refine-mordor.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/map.css',import.meta.url),'utf8');

test('Mordor is generated and a second pass changes nothing',()=>{
  assert.ok(refine(html)===html,'run node scripts/refine-mordor.mjs --write');
});

test('every peak and hill keeps its place, scale, cull bucket and zoom class',()=>{
  const relief=[...html.matchAll(/<g class="bk" data-b="([^"]+)">(.*?)<\/g>/g)].flatMap(([,bucket,body])=>
    [...body.matchAll(/<use href="#([\w-]+)" transform="([^"]+)"[^>]*>/g)].filter(m=>/^(hl|em)\d$/.test(m[1])||/\brg-/.test(m[0]))
      .map(m=>`${/^(hl|em)\d$/.test(m[1])?'hl':'pk'}|${bucket}|${m[2]}|${m[0].match(/\bd[23]\b/)?.[0]||''}`));
  assert.equal(relief.length,2292);
  assert.equal(createHash('sha256').update(relief.join('\n')).digest('hex').slice(0,16),'5bcde6801ff72b43',
    'relief moved; update this digest only for a deliberate change of the map');
});

test('only the ranges of Mordor carry its colours, and none keeps a snow cap',()=>{
  const relief=[...html.matchAll(/<use href="#([a-z]+)(\d?)" transform="translate\(([\d.]+) ([\d.]+)\)[^>]*>/g)].filter(m=>/\brg-/.test(m[0]));
  const mordor=relief.filter(m=>m[0].includes('rg-mordor'));
  assert.ok(mordor.length>400);
  for(const [tag,kind,,x,y] of relief){
    if(tag.includes('rg-mordor'))assert.ok(inside([+x,+y],REGION)&&/^(mp|hl|doom)$/.test(kind),tag);
    else assert.notEqual(kind,'mp',tag);
  }
  // Emyn Arnen rises in Ithilien, across the fence.
  const arnen=relief.filter(m=>m[1]==='hl'&&+m[3]>1540&&+m[3]<1590&&+m[4]>1650&&+m[4]<1720);
  assert.ok(arnen.length>5);
  assert.ok(arnen.every(m=>!m[0].includes('rg-mordor')));
});

test('regional colours are variables that reach into the glyphs',()=>{
  const rule=css.match(/^\.rg-mordor\{([^}]*)\}/m)?.[1]||'';
  for(const name of ['--peak','--peak-shade','--hill'])assert.ok(rule.includes(name+':'),name);
});

test('Mordor glyphs stay flat enough for the canvas renderer',()=>{
  for(const id of ['mp0','mp1','mp2','mp3','ash0','ash1','ash2','ash3','ash4','ash5','doom']){
    const body=html.match(new RegExp('<g id="'+id+'">([\\s\\S]*?)</g>'))?.[1];
    assert.ok(body,id);
    assert.doesNotMatch(body,/pksnow/,id);
    assert.doesNotMatch(body,/<g|<use|transform=|url\(|filter=|mask=/,id);
    for(const [,names] of body.matchAll(/class="([^"]+)"/g))for(const name of names.split(' '))
      assert.match(css,new RegExp('\\.'+name+'[{,.]'),id+' uses .'+name);
  }
});

test('ash details sit in the cull bucket that covers them, below the relief',()=>{
  const ash=html.match(/<g class="hills">\n<g class="ashland">([^\n]*)<\/g>\n/)?.[1];
  assert.ok(ash);
  let count=0;
  for(const [,bx,by,body] of ash.matchAll(/<g class="bk" data-b="(\d+),(\d+)">(.*?)<\/g>/g)){
    for(const [,x,y] of body.matchAll(/translate\(([\d.]+) ([\d.]+)\)/g)){
      assert.deepEqual([Math.floor(x/300),Math.floor(y/300)],[+bx,+by]);count++;
    }
  }
  assert.ok(count>50&&count<130,String(count));
});
