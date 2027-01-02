import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
// Exercise the actual IIFE sections without adding browser dependencies or test exports.
function section(from, to) {
  const start = source.indexOf(from), end = source.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${from}`);
  return source.slice(start, end);
}
function harness() {
  const frames = new Map(), timers = new Map(), elements = new Map(), delays = [];
  let id = 0;
  const element = () => {
    const classes = new Set();
    return {
    listeners: {}, style: {}, classList: {
      add(...names) { names.forEach(n => classes.add(n)); },
      remove(...names) { names.forEach(n => classes.delete(n)); },
      toggle(name, on = !classes.has(name)) { if (on) classes.add(name); else classes.delete(name); },
      contains(name) { return classes.has(name); },
      replace(a, b) { const had = classes.delete(a); if (had) classes.add(b); return had; },
    },
    addEventListener(name, fn) { this.listeners[name] = fn; },
    setAttribute() {}, setPointerCapture() {}, closest() { return null; },
    getBoundingClientRect() { return {bottom:100}; },
    };
  };
  const context = vm.createContext({
    $: selector => { if (!elements.has(selector)) elements.set(selector, element()); return elements.get(selector); },
    requestAnimationFrame: fn => { frames.set(++id, fn); return id; },
    cancelAnimationFrame: key => frames.delete(key),
    setTimeout: (fn, delay) => { delays.push(delay); timers.set(++id, fn); return id; },
    clearTimeout: key => timers.delete(key),
    performance: { now: () => 100 },
    worldLab: element(), saveView() {}, gesturing: false, updateScale() {},
  });
  const run = code => vm.runInContext(code, context);
  const tick = queue => { const jobs = [...queue.values()]; queue.clear(); jobs.forEach(fn => fn(100)); };
  return { context, run, element, frames, timers, delays, frame: () => tick(frames), settle: () => tick(timers) };
}
// A stand-in for window.ATLAS_TILES.current that records what app.js asks of it.
function tileEngine(calls = []) {
  const record = name => (...args) => { calls.push([name, ...args]); };
  return { calls, live: false, failed: false, view: record('view'), settle: record('settle'), resize: record('resize'),
    start: record('start'), suspend: record('suspend'), resume: record('resume'), index: record('index') };
}
const named = (calls, name) => calls.filter(c => c[0] === name);

test('viewport dimensions are cached until explicitly refreshed', () => {
  const h = harness();
  h.context.window = { innerWidth: 390, innerHeight: 844 };
  h.run(section('const viewport =', 'const reduceMotion ='));
  h.context.window.innerWidth = 1200;
  assert.equal(h.run('viewport.width'), 390);
  assert.equal(h.run('isDesktop()'), false);
  h.run('measureViewport()');
  assert.equal(h.run('viewport.width'), 1200);
  assert.equal(h.run('isDesktop()'), true);
});

test('mobile camera refreshes the provisional toolbar bounds after UI setup and toolbar resize', () => {
  const h = harness();
  let bottom = 9558, resized;
  h.context.$('#top').getBoundingClientRect = () => ({bottom});
  h.context.window = {innerWidth:393,innerHeight:659,addEventListener(){},ResizeObserver:true};
  h.context.ResizeObserver = class { constructor(callback){resized=callback;} observe(){} };
  h.run(section('const viewport =', 'const reduceMotion ='));
  assert.equal(h.run('viewport.chromeTop'),100,'Ignore provisional off-screen WebKit bounds');
  bottom = 96;
  h.run(section("  const top = $('#top');", '})();'));
  assert.equal(h.run('viewport.chromeTop'),96,'Refresh after the controls have been populated, before restoring a place URL');
  bottom = 124;
  resized();
  assert.equal(h.run('viewport.chromeTop'),124,'Font/layout changes must refresh the mobile cache too');
});

test('redundant mobile resize does not retarget an in-flight place selection', () => {
  const h=harness(); let resize, reads=0;
  Object.assign(h.context,{
    window:{innerWidth:393,innerHeight:659,addEventListener(name,callback){resize=callback;}},
    viewport:{width:393,height:659},V:{s:.24,tx:-90,ty:50},
    visibleCenter:()=>[166,214],measureToolbar(){reads++;},
    measureViewport(){},tiles:tileEngine(),
    clamp(){},apply(){},
  });
  h.run(section("window.addEventListener('resize', () => {", '// ---------- sheet ----------'));
  resize();
  assert.equal(h.frames.size,0,'A startup resize with unchanged dimensions must not replace the pending flight with an intermediate zoom');
  assert.equal(reads,1,'Still refresh toolbar layout');
  assert.equal(h.context.tiles.calls.length,0,'nothing for the tiles to redo');
});

test('a real resize lets the tiles re-plan for the new viewport before the view is applied', () => {
  const h=harness(), order=[]; let resize;
  const tiles=tileEngine(order);
  Object.assign(h.context,{
    window:{innerWidth:844,innerHeight:390,addEventListener(name,callback){resize=callback;}},
    viewport:{width:390,height:844},V:{s:.5,tx:0,ty:0},tiles,
    visibleCenter:()=>[195,422],measureToolbar(){},measureViewport(){order.push(['measure']);},
    clamp(){},apply(){order.push(['apply']);},activeChapter:null,selected:null,
  });
  h.run(section("window.addEventListener('resize', () => {", '// ---------- sheet ----------'));
  resize();
  assert.deepEqual(order.map(c=>c[0]),['measure','resize','apply']);
});

test('panning does not rewrite the scale indicator', () => {
  const h = harness();
  h.context.V = { s: 1 };
  h.run(section('const scaleBar =', '// ---------- pointer handling'));
  let writes = 0;
  Object.defineProperty(h.run('scaleText'), 'textContent', { set() { writes++; } });
  h.run('updateScale(); V.tx = 50; updateScale(); updateScale()');
  assert.equal(writes, 1);
  h.run('V.s = 2; updateScale()');
  assert.equal(writes, 2);
});
test('pinch defers scale-bar layout until the final zoom is restored', () => {
  const h = harness();h.context.V = {s:1};
  h.run(section('const scaleBar =', '// ---------- pointer handling'));
  let writes=0;
  Object.defineProperty(h.run('scaleText'),'textContent',{set(){writes++;}});
  h.run('updateScale(); gesturing=true; V.s=2; updateScale(); V.s=3; updateScale()');
  assert.equal(writes,1,'zoom frames do not resize the scale bar');
  h.run('gesturing=false; updateScale()');assert.equal(writes,2);
});

function applyHarness(vector) {
  const h = harness(), calls = [], tiles = tileEngine([]);
  const original = tiles.view;
  tiles.view = (...args) => { calls.push('tiles'); original(...args); };
  Object.assign(h.context, {
    V: { s: 4, tx: 20, ty: -30 }, viewport: { width: 390, height: 844 }, world: h.element(), mkLayer: h.element(),
    mapEl: h.element(), gesturing: true, gestureScale: 2, vector, tiles, flight: null,
    lastLodS: 2, lastLodRun: 0, lodTimer: null, routeS: 4, setRouteScale(s) { h.context.routeS = s; },
    placeMarkers: () => calls.push('markers'), lodPass: () => calls.push('collisions'),
    svgLabelLOD: () => calls.push('labels'), applyBase: () => calls.push('base'),
    applyZoom: () => calls.push('zoom'), updateScale() {},
  });
  h.run(section('const tileView =', '// ---------- transform'));
  h.run(section('function apply(){', 'function clamp(){'));
  return { h, calls, tiles };
}
test('gestures transform the marker layer without per-marker layout or collision work', () => {
  const { h, calls } = applyHarness(false);
  h.run('apply(); V.s = 5; apply()');
  assert.deepEqual(calls, ['tiles', 'tiles'], 'tiles only move; no zoom restyle, labels or markers mid-gesture');
  assert.equal(h.context.mkLayer.style.transform, 'translate3d(20.00px,-30.00px,0) scale(2.5)');
  assert.equal(h.context.worldLab.style.transform, h.context.world.style.transform, 'live lettering follows the overlay');
  assert.equal(h.timers.size, 0);
  h.run('gesturing = false; apply()');
  assert.equal(h.context.mkLayer.style.transform, 'translate3d(20.00px,-30.00px,0)');
  h.settle();
  assert.deepEqual(calls.slice(2), ['markers', 'tiles', 'zoom', 'labels', 'collisions']);
});

test('apply forwards the view and any flight target to the tile engine', () => {
  const { h, tiles } = applyHarness(false);
  const target = { tx: -900, ty: -700, s: 2, width: 390, height: 844 };
  h.run('V.tx = -12.5; V.ty = 7; V.s = 1.5');
  h.context.flight = target;
  h.run('apply()');
  const [, view, flight] = named(tiles.calls, 'view').at(-1);
  assert.deepEqual({ ...view }, { tx: -12.5, ty: 7, s: 1.5, width: 390, height: 844 });
  assert.equal(flight, target, 'tiles for a camera animation load at its destination');
  h.context.flight = null;
  h.run('apply()');
  assert.equal(named(tiles.calls, 'view').at(-1)[2], null);
});

test('until the tiles take over, the inline map keeps following every frame', () => {
  const { h, calls } = applyHarness(true);
  h.run('apply()');
  assert.deepEqual(calls, ['tiles', 'base']);
});

test('the inline terrain is retired once, after tiles are live and never mid-gesture', () => {
  const h = harness(), map = h.element(), tiles = tileEngine();
  let removed = 0, options;
  h.context.$('#base').remove = () => removed++;
  Object.assign(h.context, {
    mapEl: map, MAPW: 2600, MAPH: 2300, isDesktop: () => false, coarsePointer: { matches: true },
    BUCKETS: [{}, {}], gesturing: false,
    window: { ATLAS_TILES: { create(o) { options = o; return tiles; } } },
  });
  map.classList.add('boot');
  h.run(section('const baseEl =', 'const tileView ='));
  assert.ok(map.classList.contains('sketch') && !map.classList.contains('boot'), 'a light sketch until the tiles are there');
  assert.equal(options.root, h.context.$('#tiles'));
  assert.equal(options.coarse, true);
  assert.equal(typeof options.glyphs, 'string');
  assert.deepEqual(named(tiles.calls, 'index'), [['index', h.context.$('#tbase')]], 'measure the artwork before anything is culled');
  h.run('retireVector()');
  assert.equal(removed, 0, 'no tiles yet');
  tiles.live = true; h.context.gesturing = true;
  options.onLive();
  assert.equal(removed, 0, 'never detach the art mid-gesture');
  assert.ok(!map.classList.contains('tiled'));
  h.context.gesturing = false;
  h.run('retireVector()');
  assert.equal(removed, 1);
  assert.ok(map.classList.contains('tiled') && !map.classList.contains('sketch'));
  assert.equal(h.context.BUCKETS.length, 0, 'no culling work left for removed art');
  assert.equal(h.run('vector'), false);
  h.run('retireVector()'); options.onLive();
  assert.equal(removed, 1, 'only once');
});

test('without a usable tile module the inline map stays in charge', () => {
  const cases = {
    'tiles.js never loaded': {},
    'create throws': { ATLAS_TILES: { create() { throw new Error('no canvas'); } } },
    'index throws': { ATLAS_TILES: { create: () => ({ ...tileEngine(), live: true, index() { throw new Error('no bounds'); } }) } },
  };
  for (const [name, win] of Object.entries(cases)) {
    const h = harness(), map = h.element();
    let removed = 0;
    h.context.$('#base').remove = () => removed++;
    Object.assign(h.context, {
      mapEl: map, MAPW: 2600, MAPH: 2300, isDesktop: () => false, coarsePointer: { matches: true },
      BUCKETS: [{}], gesturing: false, window: win,
    });
    map.classList.add('boot');
    h.run(section('const baseEl =', 'const tileView ='));
    assert.equal(h.run('tiles.live'), false, name);
    assert.ok(!map.classList.contains('sketch') && !map.classList.contains('boot'), name + ': the full drawing shows');
    assert.equal(h.run('tiles.failed'), true, name);
    // Everything app.js asks of the engine is a harmless no-op.
    h.run("tiles.index(); tiles.start(); tiles.view({}, null); tiles.settle(); tiles.resize(); tiles.suspend(); tiles.resume()");
    h.run('retireVector()');
    assert.equal(removed, 0, name + ': the inline art is never detached');
    assert.ok(!map.classList.contains('tiled'), name);
    assert.equal(h.run('vector'), true, name);
  }
});

function gestureHarness(vector) {
  const h = harness(), map = h.element(), calls = [], tiles = tileEngine(calls);
  Object.assign(h.context, {
    mapEl: map, mkLayer: h.element(), V: { s: 2, tx: 10, ty: 20 }, viewport: { width: 390, height: 844 },
    lastPosS: 2, lodTimer: null, lastLodS: 0, lastLodRun: 0, vector, tiles,
    retireVector: () => calls.push(['retire']), applyBase: () => calls.push(['base']),
    applyZoom: () => calls.push(['zoom']), svgLabelLOD() {}, lodPass() {},
  });
  h.run(section('let gestureT =', 'let lodTimer ='));
  return { h, map, calls };
}
test('gestures only drop inline-map detail while the inline map is showing', () => {
  let { h, map } = gestureHarness(true);
  h.run('startGesture()');
  assert.ok(map.classList.contains('gesture') && map.classList.contains('moving') && map.classList.contains('fallback'));
  ({ h, map } = gestureHarness(false));
  h.run('startGesture()');
  assert.ok(map.classList.contains('moving'));
  assert.ok(!map.classList.contains('fallback'), 'tiles keep their detail while moving');
});

test('gesture end retires the inline map if due and settles the tiles; new input cancels it', () => {
  for (const vector of [true, false]) {
    const { h, map, calls } = gestureHarness(vector);
    h.run('flight = {s: 3}; startGesture()');
    assert.equal(h.run('flight'), null, 'a new gesture drops the previous flight target');
    h.run('endGesture(40)');
    assert.equal(h.delays.at(-1), 40);
    h.run('startGesture()');
    assert.equal(h.timers.size, 0, 'continued input cancels the pending end');
    h.run('endGesture()'); h.settle();
    const names = calls.map(c => c[0]);
    assert.deepEqual(names, ['retire', vector ? 'base' : 'zoom', 'settle']);
    assert.equal(h.run('gesturing'), false);
    for (const name of ['gesture', 'moving', 'fallback']) assert.ok(!map.classList.contains(name), name);
    assert.equal(h.context.mkLayer.style.transform, 'translate3d(10.00px,20.00px,0)');
  }
});

test('tiles start after first paint and are suspended while the page is hidden', () => {
  const h = harness(), calls = [], tiles = tileEngine(calls), idle = [], docs = {}, wins = {};
  let saves = 0;
  Object.assign(h.context, {
    tiles, saveView: () => saves++, warmDetails() {}, measureLabels() {}, lodPass() {},
    requestIdleCallback: fn => idle.push(fn),
    document: { hidden: false, addEventListener(name, fn) { docs[name] = fn; } },
    window: { requestIdleCallback: true, addEventListener(name, fn) { wins[name] = fn; } },
  });
  h.run(section('  // Let the inline map paint first', '})();\nrestoreURL();'));
  assert.equal(named(calls, 'start').length, 0, 'the inline map paints first');
  idle.forEach(fn => fn());
  assert.equal(named(calls, 'start').length, 1);
  h.context.document.hidden = true; docs.visibilitychange();
  assert.equal(named(calls, 'suspend').length, 1); assert.equal(saves, 1);
  wins.pageshow();
  assert.equal(named(calls, 'resume').length, 0, 'a hidden page stays suspended');
  h.context.document.hidden = false; docs.visibilitychange();
  assert.equal(named(calls, 'resume').length, 1);
  wins.pagehide();
  assert.equal(named(calls, 'suspend').length, 2); assert.equal(saves, 2);
  wins.pageshow();
  assert.equal(named(calls, 'resume').length, 2, 'back/forward cache restores resume the tiles');
  // A tab opened in the background does not start drawing until it is shown.
  const h2 = harness(), calls2 = [], idle2 = [];
  Object.assign(h2.context, {
    tiles: tileEngine(calls2), saveView() {}, warmDetails() {}, measureLabels() {}, lodPass() {},
    requestIdleCallback: fn => idle2.push(fn),
    document: { hidden: true, addEventListener() {} }, window: { requestIdleCallback: true, addEventListener() {} },
  });
  h2.run(section('  // Let the inline map paint first', '})();\nrestoreURL();'));
  idle2.forEach(fn => fn());
  assert.equal(named(calls2, 'start').length, 0);
});

test('sheet drags move only the sheet, batched per frame', () => {
  const h = harness(), map = h.element(), sheet = h.element(), states = [];
  let now = 100;
  sheet.getBoundingClientRect = () => ({ top: 500 });
  Object.assign(h.context, {
    mapEl: map, sheet, body: h.element(), viewport: { width: 390, height: 844 }, isDesktop: () => false,
    sheetState: 'half', setSheet: st => states.push(st), cancelSheetDrag: null,
    tiles: {}, performance: { now: () => now },
  });
  const mapClasses = [];
  map.classList.add = (...names) => mapClasses.push(...names);
  h.run(section('(function sheetDrag(){', 'function mode(id){'));
  const grab = h.context.$('#grab');
  const emit = (type, clientY) => grab.listeners[type]({ type, pointerId: 1, clientY, currentTarget: grab });
  emit('pointerdown', 500);
  assert.ok(sheet.classList.contains('drag'));
  now = 110; emit('pointermove', 400); emit('pointermove', 300);
  assert.equal(h.frames.size, 1);
  assert.equal(sheet.style.transform, undefined);
  h.frame();
  assert.equal(sheet.style.transform, 'translateY(300px)');
  now = 400; emit('pointerup', 300);
  assert.deepEqual(states, ['half']);
  assert.deepEqual(mapClasses, [], 'the map is left alone while the sheet moves');
  emit('pointerdown', 500); emit('pointermove', 450);
  h.run('cancelSheetDrag()');
  assert.equal(h.frames.size, 0); assert.ok(!sheet.classList.contains('drag'));
});

test('collision passes from other UI callbacks also defer until the gesture ends', () => {
  const h = harness();
  h.context.gesturing = true;
  h.run(section('function lodPass(quick){', '// Blink keeps charging'));
  // MK and all collision-layout dependencies are intentionally unavailable.
  h.run('lodPass(); lodPass(true)');
});

test('touch moves batch, pinch transitions flush, and cancellation does not tap', () => {
  const h = harness(), map = h.element();
  let renders = 0, taps = 0, starts = 0;
  Object.assign(h.context, {
    mapEl: map, V: { s: 1, tx: 0, ty: 0, min: 0.1, max: 9 }, anim: null,
    apply: () => renders++, clamp() {}, startGesture() { starts++; }, endGesture() {}, lodPass() {},
    reduceMotion: true, sheet: h.element(), selectPlace: () => taps++, MK: [{ p: {} }],
  });
  h.run(section('(function pointer(){', '  // Wheel / trackpad:') + '\n})();');
  const emit = (type, pointerId, clientX, clientY = 100) => map.listeners[type]({
    type, pointerId, clientX, clientY, pointerType: 'touch', target: map,
  });
  emit('pointerdown', 1, 100);
  assert.equal(starts,0,'touching the map without moving must not start a gesture');
  emit('pointermove', 1, 110); emit('pointermove', 1, 130);
  assert.equal(renders, 0);
  assert.equal(h.frames.size, 1);
  h.frame(); assert.equal(renders, 1);
  assert.equal(h.context.V.tx, 30);
  emit('pointerdown', 2, 230);
  emit('pointermove', 1, 120); emit('pointermove', 2, 240);
  assert.equal(h.frames.size, 1);
  assert.equal(h.context.V.s, 1.2);
  emit('pointerup', 2, 240);
  assert.equal(renders, 2); assert.equal(h.frames.size, 0);
  emit('pointermove', 1, 130);
  emit('pointerup', 1, 130);
  assert.equal(renders, 3); assert.equal(h.frames.size, 0);
  map.closest = selector => selector === '.mk' ? { dataset: { i: 0 } } : null;
  emit('pointerdown', 3, 100); emit('pointercancel', 3, 100);
  assert.equal(taps, 0);
});
test('paused drags and lost pointer capture cannot start stale inertia or activate places', () => {
  const h=harness(),map=h.element();let now=100,taps=0;
  Object.assign(h.context,{mapEl:map,V:{s:1,tx:0,ty:0,min:.1,max:9},anim:null,
    apply(){},clamp(){},startGesture(){},endGesture(){},lodPass(){},reduceMotion:false,
    sheet:h.element(),selectPlace:()=>taps++,MK:[{p:{}}],performance:{now:()=>now}});
  h.run(section('(function pointer(){','  // Wheel / trackpad:')+'\n})();');
  const emit=(type,x)=>map.listeners[type]({type,pointerId:1,clientX:x,clientY:100,pointerType:'touch',target:map});
  emit('pointerdown',100);now=110;emit('pointermove',140);now=500;emit('pointerup',140);
  assert.equal(h.frames.size,0,'a finger held still before release must not fling');
  map.closest=selector=>selector==='.mk'?{dataset:{i:0}}:null;
  emit('pointerdown',100);emit('lostpointercapture',100);emit('pointerup',100);
  assert.equal(taps,0);
});

test('timeline batches the latest year and cancels stale panels on commit or close', () => {
  const h = harness(), tl = h.element(), panels = [];
  Object.assign(h.context, {
    window: { ATLAS_URL: { dateFromYear: y => ({age:'TA',year:y}) } }, syncURL() {},
    tl, tlOn: true, tlYear: 3019, TIMELINE: [], EV: [], mapEl: h.element(), sheetState: 'half',
    esc: x => x, ageLabel: y => String(y), updateRealms() {}, svgLabelLOD() {}, lodPass() {},
    renderTimeline: y => panels.push(y), mode() {}, setSheet() {},
  });
  h.run(section('let timelineFrame =', 'function renderTimeline('));
  tl.value = 600; tl.listeners.input(); tl.value = 900; tl.listeners.input();
  assert.equal(h.frames.size, 1);
  h.frame();
  assert.equal(h.context.tlYear, h.run('sliderToYear(900)'));
  assert.equal(panels.length, 0);
  h.settle(); assert.equal(panels.length, 1);
  tl.value = 950; tl.listeners.input(); h.frame();
  tl.listeners.change();
  assert.equal(h.timers.size, 0);
  assert.equal(panels.length, 2);
  tl.value = 800; tl.listeners.input(); h.frame();
  h.run('setYear(3019)'); // A preset/event selection must supersede deferred scrubbing.
  h.settle(); assert.deepEqual(panels.slice(-1), [3019]);
  tl.listeners.input(); h.run('setTimeline(false)');
  h.frame(); h.settle(); assert.equal(panels.length, 3);
});


test('the page loads the tile engine first and keeps its layer hidden until it takes over', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
  const tilesAt = html.search(/<script[^>]+src="\/src\/tiles\.js/), appAt = html.search(/<script[^>]+src="\/src\/app\.js/);
  assert.ok(tilesAt > 0 && appAt > tilesAt, 'tiles.js before app.js');
  assert.match(html, /<div id="tiles"[^>]*>/);
  assert.ok(!/id="snap"/.test(html), 'the old snapshot canvas is gone');
  assert.ok(!/#snap\b/.test(css) && !/#snap\b/.test(source));
  assert.match(css.replace(/\s+/g, ''), /#map:not\(\.tiled\)#tiles\{display:none\}/);
  // Tile sources are built from map.css alone; zoom-dependent art must not hide in styles.css.
  assert.ok(!/(^|[}\s,])\.z-(lo|vlo|mid|hi)\b/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')));
});

test('map emphasis animations settle instead of repainting indefinitely', () => {
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
  for (const selector of ['.ev i', '.ring i', '.wp i::after']) {
    const rule = css.slice(css.indexOf(selector + '{')).split('}')[0];
    assert.ok(rule.includes('animation:'));
    assert.ok(!rule.includes('infinite'), selector);
  }
  assert.ok(!source.includes('setInterval('), 'idle view persistence must not poll storage');
});

test('routes grow gently with the zoom and always stay wider than a road', () => {
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
  const { h } = applyHarness(false);
  let px = 1 / 4;
  h.context.dyn = { style: { setProperty(name, value) { assert.equal(name, '--route-px'); px = +value; } } };
  h.context.landmarks = new Map(); h.context.LBL = []; h.context.landmarkScale = () => 1;
  delete h.context.setRouteScale; delete h.context.svgLabelLOD;
  h.run(source.slice(source.indexOf('function setRouteScale('), source.indexOf('function svgLabelLOD(')));
  h.context.svgLabelLOD = () => h.run('setRouteScale(V.s)');
  const steps = [4]; while (steps.at(-1) > 0.5) steps.push(steps.at(-1) * 0.93);
  for (const s of [...steps, ...steps.slice().reverse()]) {
    h.run(`V.s = ${s}; apply()`);
    const width = (3 * px + 0.9) * s;
    assert.ok(width > 2.3 && width < 3 * 1.52 + 0.9 * s, `${width.toFixed(2)} px at ${s.toFixed(2)}`);
    if (s > 0.8) assert.ok(width > 1.65 * s * (s > 2.2 ? 0.61 : 1), `thinner than a main road at ${s.toFixed(2)}`);
  }
  // At rest the label pass sets the exact value.
  h.context.gesturing = false; h.context.tlOn = false; h.context.V.s = 4;
  h.run(section('function svgLabelLOD(', '// ---------- scale bar ----------')); h.run('svgLabelLOD()'); assert.equal(px, 0.25);
  // non-scaling-stroke ignores the CSS transform on #world and let lines grow with the zoom.
  assert.doesNotMatch(css, /non-scaling-stroke/);
  for (const [name, width] of [['jr', '3px * var(--route-px) + .9px'], ['jr-glow', '6px * var(--route-px) + 1.1px'], ['jr-prog', '4px * var(--route-px) + .9px'], ['dirline', '2.5px * var(--route-px)']]) {
    assert.ok(css.split('\n').some(line => line.startsWith('.' + name + '{') && line.includes('stroke-width:calc(' + width + ')')), name);
  }
  assert.match(css, /\.jr\{[^}]*stroke-dasharray:calc\(/);
  assert.match(css, /\.jr-pt,\.dirend\{[^}]*transform:scale\(var\(--route-px\)\)/);
});
