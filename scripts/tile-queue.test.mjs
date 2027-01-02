// The tile engine's work queue, run against a minimal stand-in for the DOM:
// enough to index a tiny map, build sources and "draw" tiles, with time,
// frames and timers under the test's control. Nothing is rasterised.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/tiles.js', import.meta.url), 'utf8');
const MAPW = 2600, MAPH = 2300;

function world() {
  let clock = 1000, id = 0, failNext = 0;
  const frames = new Map(), timers = new Map(), canvases = [], colours = {};
  const ctx2d = new Proxy({}, { get: () => () => {} });
  function node(tag, attrs = {}, children = []) {
    const classes = String(attrs.class || '').split(/\s+/).filter(Boolean);
    const n = {
      tagName: tag, children, style: {}, parentNode: null, id: attrs.id || '', width: 0, height: 0,
      attributes: Object.entries(attrs).filter(([k]) => k !== 'box').map(([name, value]) => ({ name, value })),
      classList: Object.assign(classes, { contains: c => classes.includes(c), add(c) { if (!classes.includes(c)) classes.push(c); }, remove(c) { const i = classes.indexOf(c); if (i >= 0) classes.splice(i, 1); } }),
      set className(v) { classes.length = 0; classes.push(...String(v).split(/\s+/).filter(Boolean)); },
      get className() { return classes.join(' '); },
      get firstChild() { return children[0] || null; },
      getAttribute: name => (name in attrs && name !== 'box' ? String(attrs[name]) : null),
      hasAttribute: name => name in attrs && name !== 'box',
      setAttribute(name, value) { attrs[name] = value; }, removeAttribute(name) { delete attrs[name]; },
      cloneNode: () => node(tag, { ...attrs }, []),
      getBBox: () => { if (!attrs.box) throw new Error('not rendered'); const [x, y, width, height] = attrs.box; return { x, y, width, height }; },
      getCTM: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
      querySelectorAll: () => [],
      appendChild(c) { if (c.parentNode) c.remove(); children.push(c); c.parentNode = n; return c; },
      insertBefore(c, ref) { const i = ref ? children.indexOf(ref) : -1; if (i < 0) children.push(c); else children.splice(i, 0, c); c.parentNode = n; return c; },
      remove() { const p = n.parentNode; if (p) { const i = p.children.indexOf(n); if (i >= 0) p.children.splice(i, 1); } n.parentNode = null; },
      getContext() { if (n.width >= 512 && failNext > 0) { failNext--; return null; } return ctx2d; },
      attachShadow: () => node('#shadow'),
    };
    if (tag === 'canvas') canvases.push(n);
    return n;
  }
  const document = { createElement: tag => node(tag), createElementNS: (ns, tag) => node(tag), body: node('body'), documentElement: node('html') };
  document.getElementById = () => null;
  const stamp = n => { n.ownerDocument = document; n.children.forEach(stamp); return n; };
  // A land mass over the whole map and a few scattered shapes.
  const shapes = [node('path', { class: 'land', box: [0, 0, MAPW, MAPH] })];
  for (let i = 0; i < 12; i++) shapes.push(node('path', { class: 'river', box: [i * 200 + 40, i * 170 + 40, 120, 90] }));
  const svg = stamp(node('svg', { id: 'tbase' }, [node('g', { id: 'base' }, shapes)]));
  const root = stamp(node('div', { id: 'tiles' }));
  const sheet = { cssRules: [{ cssText: '.land{fill:#d9c9a3}', selectorText: '.land', style: { display: '' } }, { cssText: '.river{stroke:#58a}', selectorText: '.river', style: { display: '' } }] };
  const images = [];
  class Image {
    constructor() { this.onload = this.onerror = null; images.push(this); }
    set src(v) { this._src = v; const t = ++id; timers.set(t, { at: clock, fn: () => this.onload && this.onload() }); }
    get src() { return this._src; }
    removeAttribute() { this._src = undefined; }
  }
  const sandbox = {
    document, Image, Blob: class { constructor(parts) { this.size = parts.join('').length; } },
    URL: { createObjectURL: () => 'blob:test/' + (++id), revokeObjectURL() {} },
    XMLSerializer: class { serializeToString(el) { return `<${el.tagName}${el.attributes.map(a => ` ${a.name}="${a.value}"`).join('')}></${el.tagName}>`; } },
    getComputedStyle: () => ({ getPropertyValue: name => colours[name] || '', opacity: '1' }),
    performance: { now: () => clock }, devicePixelRatio: 2,
    requestAnimationFrame: fn => { frames.set(++id, fn); return id; }, cancelAnimationFrame: key => frames.delete(key),
    setTimeout: (fn, delay = 0) => { timers.set(++id, { at: clock + delay, fn }); return id; }, clearTimeout: key => timers.delete(key),
    console,
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  let lives = 0;
  const engine = sandbox.ATLAS_TILES.create({ root, mapW: MAPW, mapH: MAPH, styles: { sheet }, coarse: false, onLive() { lives++; } });
  // Advance the clock in small steps, running due timers and one frame per step.
  const run = (ms, step = 16) => {
    for (const end = clock + ms; clock < end;) {
      clock += step;
      for (const [key, t] of [...timers]) if (t.at <= clock && timers.delete(key)) t.fn();
      const due = [...frames.values()]; frames.clear(); due.forEach(fn => fn(clock));
    }
  };
  return {
    engine, svg, root, run, timers, frames, document, colours,
    get lives() { return lives; },
    failNextTile(n = 1) { failNext = n; },
    view: (s, tx = -400, ty = -500) => engine.view({ s, tx, ty, width: 1280, height: 800 }),
    shownLayers: () => root.children.filter(c => c.tagName === 'div' && c.style.display !== 'none').length,
  };
}
function boot() {
  const w = world();
  assert.equal(w.engine.index(w.svg), true);
  w.view(0.9);
  w.engine.start();
  w.run(1500);
  const s = w.engine.stats();
  assert.equal(s.error, '');
  assert.equal(s.live, true, 'tiles take over once the view and the backdrop are drawn');
  assert.equal(s.queue, 0);
  assert.equal(w.lives, 1);
  return w;
}

test('the engine fills the view, goes live once and follows a zoom', () => {
  const w = boot(), before = w.engine.stats();
  w.view(2.6, -2600, -2400); w.engine.settle();
  w.run(1500);
  const s = w.engine.stats();
  assert.notEqual(s.layer, before.layer, 'a new zoom level has its own layer');
  assert.equal(s.queue, 0);
  assert.equal(s.hold.length, 0, 'the previous level is released once the new one covers the view');
  assert.equal(w.shownLayers(), 1);
  assert.equal(w.lives, 1);
});

test('tiles wait for the page colours instead of drawing a black map', () => {
  const w = world();
  assert.equal(w.engine.index(w.svg), true);
  w.view(0.9);
  w.document.readyState = 'interactive'; // stylesheets still pending, as WebKit allows
  w.engine.start(); w.run(1500);
  assert.equal(w.engine.stats().segs, null, 'nothing is built without colours');
  assert.equal(w.engine.live, false); assert.equal(w.engine.failed, false);
  w.document.readyState = 'complete'; w.colours['--land'] = '#f2e3bf';
  w.engine.start(); w.run(1500); // pageshow
  assert.equal(w.engine.live, true);
});

test('a tile whose canvas fails once is drawn again while the view rests', () => {
  const w = boot();
  w.failNextTile();
  w.view(2.6, -2600, -2400); w.engine.settle();
  w.run(40);
  assert.ok(w.engine.stats().queue > 0, 'the failed tile is still queued');
  w.run(2000);
  const s = w.engine.stats();
  assert.equal(s.failed, false);
  assert.equal(s.queue, 0, 'nothing is left waiting');
  assert.equal(s.hold.length, 0);
  assert.equal(w.shownLayers(), 1, 'the previous zoom layer is no longer shown');
});

test('hiding and showing the tab before a retry is due does not stall the queue', () => {
  const w = boot();
  w.failNextTile();
  w.view(2.6, -2600, -2400); w.engine.settle();
  w.run(40);
  const waiting = w.engine.stats().queue;
  assert.ok(waiting > 0, 'a retry is pending');
  // Well inside the back-off: the retry timer has not fired yet.
  w.engine.suspend(); w.engine.resume();
  w.run(3000);
  const s = w.engine.stats();
  assert.equal(s.failed, false);
  assert.equal(s.queue, 0, `${waiting} tiles were waiting; none may be left`);
  assert.equal(s.hold.length, 0);
  assert.equal(w.shownLayers(), 1);
});

test('a retry survives its timer being lost', () => {
  const w = boot();
  w.failNextTile();
  w.view(2.6, -2600, -2400); w.engine.settle();
  w.run(40);
  assert.ok(w.engine.stats().queue > 0);
  w.timers.clear(); // e.g. timers dropped by a frozen page
  w.view(2.6, -2601, -2400); // any later frame re-arms it
  w.run(2000);
  assert.equal(w.engine.stats().queue, 0);
});

test('a canvas that never works ends in a clean failure, not a loop', () => {
  const w = boot();
  w.failNextTile(1000);
  w.view(2.6, -2600, -2400); w.engine.settle();
  w.run(6000);
  const s = w.engine.stats();
  assert.equal(s.failed, true);
  assert.equal(w.frames.size, 0, 'no frame is requested after giving up');
});
