import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

// Sample the absolute SVG curves used by the coastline and forest washes.
function outline(d) {
  const points = [];
  let current = [0, 0];
  for (const [, command, values] of d.matchAll(/([MCQLZ])([^MCQLZ]*)/g)) {
    const v = (values.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    if (command === 'Z') continue;
    if (command === 'M' || command === 'L') {
      current = v; points.push(current); continue;
    }
    const start = current;
    for (let step = 1; step <= 16; step++) {
      const t = step / 16, u = 1 - t;
      current = [0, 1].map(axis => command === 'C'
        ? u ** 3 * start[axis] + 3 * u ** 2 * t * v[axis] + 3 * u * t ** 2 * v[axis + 2] + t ** 3 * v[axis + 4]
        : u ** 2 * start[axis] + 2 * u * t * v[axis] + t ** 2 * v[axis + 2]);
      points.push(current);
    }
  }
  return points;
}

function inside([x, y], polygon) {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) result = !result;
  }
  return result;
}

test('Anduin reaches its delta without a protruding overlay connector', () => {
  const rivers = [...html.matchAll(/<path class="rv"[^>]* d="([^"]+)"/g)];
  const upstream = outline(rivers.find(([, d]) => d.startsWith('M1440.4,1458.2'))[1]);
  assert.ok(inside([1500, 1846], upstream), 'The main river must reach its delta branches');
  assert.ok(!inside([1504.3, 1833.5], upstream), 'Keep the original upstream bank free of the protrusion');
  assert.doesNotMatch(html, /data-join="anduin-delta"/, 'Do not layer a second, misaligned river over the junction');
});

test('river mouths retain channel-scale widths instead of triangular flares', () => {
  const mouths = [...html.matchAll(/class="river-mouth" fill="url\(#([^)]*)\)" d="([^"]+)"/g)];
  assert.equal(mouths.length, 12);
  for (const [, id, d] of mouths) {
    const v = d.match(/-?\d+(?:\.\d+)?/g).map(Number);
    const inlet = Math.hypot(v[0] - v[16], v[1] - v[17]);
    const outlet = Math.hypot(v[6] - v[10], v[7] - v[11]);
    assert.ok(outlet <= inlet * 2, `Mouth at ${v.slice(0, 2)} flares from ${inlet} to ${outlet}`);
    const [, x, y] = html.match(new RegExp(`id="${id}"[^>]*x2="([\\d.]+)" y2="([\\d.]+)"`));
    assert.ok(Math.hypot((v[6] + v[10]) / 2 - x, (v[7] + v[11]) / 2 - y) < .02,
      `${id}: narrowing the flare must retain the mapped outlet and gradient alignment`);
  }
});

test('Eryn Vorn stays on the coastal landmass', () => {
  const coast = outline(html.match(/<path id="landp"[^>]* d="([^"]+)"/)[1]);
  const layers = [...html.matchAll(/<path id="eryn-vorn-[^"]+"[^>]*>/g)];
  assert.equal(layers.length, 1, 'only the ground of the forest lies under its trees');
  for (const [element] of layers) {
    const [dx, dy] = element.match(/transform="translate\((\S+) (\S+)\)"/)?.slice(1).map(Number) || [0, 0];
    for (const [x, y] of outline(element.match(/ d="([^"]+)"/)[1])) {
      assert.ok(inside([x + dx, y + dy], coast), `Forest artwork spills into the sea at ${x},${y}`);
    }
  }
  const trees = html.split('\n').find(line => line.startsWith('<g id="eryn-vorn-trees"'));
  for (const [, x, y] of trees.matchAll(/translate\((\S+) (\S+)\)/g)) {
    assert.ok(inside([+x, +y], coast), 'Every tree must be rooted on land');
  }
  for (const [, bucket, content] of trees.matchAll(/data-b="([^"]+)"[^>]*>(.*?)<\/g>/g)) {
    for (const [, x, y] of content.matchAll(/translate\((\S+) (\S+)\)/g)) {
      assert.equal(bucket, `${Math.floor(x / 300)},${Math.floor(y / 300)}`, 'Moved trees must use the correct visibility bucket');
    }
  }
});

test('tree silhouettes render above hill and mountain fills but below rivers and landmarks', () => {
  const layers = [
    '<g class="forests">',
    '<g class="hills">',
    '<g class="mountains">',
    '<g id="forest-trees" class="forests">',
    '<g class="rivers">',
    '<g class="glyphs">',
    '<g class="decor">',
  ].map(marker => {
    const index = html.indexOf(marker);
    assert.ok(index >= 0, `Missing terrain layer: ${marker}`);
    return index;
  });
  assert.deepEqual(layers, [...layers].sort((a, b) => a - b));

  const trees = [...html.matchAll(/<g(?: id="[^"]+")? class="trees\b[^"]*"[^>]*>/g)];
  assert.ok(trees.length > 0, 'Tree artwork must remain present');
  for (const tree of trees) {
    assert.ok(tree.index > layers[3] && tree.index < layers[4],
      'Every tree group, including small copses, belongs above relief');
    assert.match(tree[0], /style="--tc:var\(--tree-[a-z]+\)"/,
      'Moving tree groups must preserve their regional palette');
  }
});

test('regional watercolours have transparent edges and stay under the lakes',()=>{
  const washes=[...html.matchAll(/<radialGradient id="(wash-[a-z-]+)">(.*?)<\/radialGradient>/g)];
  assert.ok(washes.length>=7);
  for(const [,id,stops] of washes){
    assert.match(stops,/offset="1"[^>]+stop-opacity="0"/);
    assert.match(stops,/<stop stop-color="[^"]+" stop-opacity="0?\.\d+"\/>/,id);
    const paint=html.indexOf('fill="url(#'+id+')"');
    assert.ok(paint>html.indexOf('<g class="tones" clip-path="url(#landclip)">') && paint<html.indexOf('<g class="lakes">'));
  }
});

test('every reference in the sheet finds its symbol, path or paint',()=>{
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]),known=new Set(ids);
  assert.equal(known.size,ids.length,'an id is used twice');
  for(const [,href,url] of html.matchAll(/\shref="#([^"]+)"|url\(#([^)]+)\)/g))assert.ok(known.has(href||url),'missing #'+(href||url));
});

test('river banks lie below the relief without tying the sheet together',()=>{
  const at=html.indexOf('<g id="river-channels">'),banks=html.indexOf('<use href="#river-channels" class="river-banks"/>'),water=html.indexOf('<use href="#river-channels"/>');
  assert.ok(at>0&&html.lastIndexOf('<defs>',at)>html.lastIndexOf('</defs>',at),'the channels belong in defs');
  assert.ok(at<banks&&banks<html.indexOf('<g class="hills">')&&water>html.indexOf('<g class="rivers">'));
});

test('glyph parts never carry an effect of their own',()=>{
  // `opacity` on thousands of parts slows the first paint in Chrome; fill-opacity and stroke-opacity do not.
  const css=readFileSync(new URL('../src/map.css',import.meta.url),'utf8');
  for(const [,rule,body] of css.matchAll(/(?<=^|\})\s*(\.(?:pk|hl|gd-|tr-|ash-|trs|ms|cn)[^{}]*)\{([^}]*)\}/gm))
    if(!rule.includes('wisp'))assert.doesNotMatch(body,/(?:^|;)opacity:/,rule); // the smoke is live artwork
});

test('each peak has a distinct ridge, shade and hatching for the canvas renderer',()=>{
  const crests=new Set();
  const families=['mm','wm','gm','bm','mp'].flatMap(art=>[0,1,2,3].map(n=>art+n));
  for(const id of families){
    const group=html.split('<g id="'+id+'">')[1].split('</g>')[0];
    const ridge=group.match(/class="pkl" d="([^"]+)"/)[1];
    crests.add(ridge);
    assert.ok(group.includes('class="pkf" d="'+ridge+'Z"'));
    for(const layer of ['pks','pkh','pkk']) assert.ok(group.includes('class="'+layer+'"'));
  }
  assert.equal(crests.size,families.length);
});

test('both road bridges follow their recorded timeline window',()=>{
  const bridges=[...html.matchAll(/<use href="#stone-crossing"[^>]+>/g)];
  assert.equal(bridges.length,2);
  for(const [bridge] of bridges) assert.match(bridge,/class="deco" data-from="-121"/);
});

test('glyph contours scale through inherited variables, not selectors that never match',()=>{
  const css=readFileSync(new URL('../src/map.css',import.meta.url),'utf8');
  // Parts of a <use> live in a shadow tree: `.z-hi .pkl` cannot reach them.
  for(const part of ['pkl','pkh','pkk','hll','hlh','hml','hmh','grl']){
    assert.match(css,new RegExp('^\\.'+part+'\\{[^}]*stroke-width:calc\\(var\\(--zs,1\\)','m'),part);
    assert.doesNotMatch(css,new RegExp('\\.z-\\w+ \\.'+part+'[^{]*\\{stroke-width'),part);
  }
  // Crowns thin out only partly, or dark woods would run together.
  assert.match(css,/^\.cnc\{[^}]*stroke-width:calc\(\.08px \+ var\(--zs,1\)/m);
});

test('regional washes are soft gradients without a cut-out outline',()=>{
  assert.doesNotMatch(html,/class="tone"|url\(#tone\d/);
  assert.match(html,/fill="url\(#wash-brown\)"/);
  assert.doesNotMatch(html,/class="(?:fcanopy|fshadow|fwash2)|class="[^"]*\bcw"/,'no drawn outline, cast shadow or oval around woods');
});
