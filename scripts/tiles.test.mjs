import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

// src/tiles.js is a browser IIFE that also exports its pure policy under CommonJS.
const require = createRequire(import.meta.url);
const { policy, create } = require('../src/tiles.js');
const { LMIN, LMAX, levelFor, variantFor, zsFor, tileRange, matrixOf } = policy;

const ZOOMS = Array.from({ length: 120 }, (_, i) => 0.05 * Math.pow(1.08, i)); // ~0.05 .. ~450
const DPRS = [1, 1.25, 1.5, 2, 2.625, 3];
const near = (actual, expected, label) => {
  assert.equal(actual.length, expected.length, label);
  actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < 1e-9, `${label}: [${i}] ${v} != ${expected[i]}`));
};

test('the tile engine loads under Node without a DOM', () => {
  assert.equal(typeof create, 'function');
  assert.equal(typeof policy, 'object');
  assert.ok(LMIN < LMAX);
});

test('the notes of the woodland script are dropped, the colour classes stay', () => {
  for (const [given, kept] of [['a2 rim', 'a2'], ['b3 hem', 'b3'], ['b3 fr', 'b3'], ['a2 rim hem', 'a2'], ['a1 d3', 'a1 d3'], ['b1 d3 hem', 'b1 d3'], ['frost', 'frost'], ['', '']])
    assert.equal(policy.inkClass(given), kept);
  assert.match(readFileSync(new URL('../src/tiles.js', import.meta.url), 'utf8'), /ctxOf\(chain, inkClass\(use\.getAttribute\('class'\) \|\| ''\)/);
});

test('tile levels rise with zoom and stay within LMIN..LMAX', () => {
  for (const dpr of DPRS) {
    let prev = -Infinity;
    for (const s of ZOOMS) {
      const L = levelFor(s, dpr);
      assert.ok(Number.isInteger(L), `integer level at s=${s}`);
      assert.ok(L >= LMIN && L <= LMAX, `level ${L} at s=${s}, dpr=${dpr}`);
      assert.ok(L >= prev, `level must not drop when zooming in (s=${s}, dpr=${dpr})`);
      prev = L;
    }
    assert.equal(levelFor(ZOOMS[0], dpr), LMIN);
    assert.equal(levelFor(ZOOMS.at(-1), dpr), LMAX);
  }
});

test('denser screens never get coarser tiles', () => {
  for (const s of ZOOMS) {
    for (let i = 1; i < DPRS.length; i++) {
      assert.ok(levelFor(s, DPRS[i]) >= levelFor(s, DPRS[i - 1]), `s=${s}, dpr ${DPRS[i - 1]} -> ${DPRS[i]}`);
    }
  }
});

test('stroke compensation only thins strokes at close levels', () => {
  for (const dpr of DPRS) {
    let prev = Infinity;
    for (let L = LMIN; L <= LMAX; L++) {
      const zs = zsFor(L, dpr);
      assert.ok(zs > 0 && zs <= 1, `zs ${zs} at L=${L}`);
      assert.ok(zs <= prev, 'deeper levels never get thicker compensated strokes');
      prev = zs;
    }
    assert.equal(zsFor(LMIN, dpr), 1);
  }
});

test('LOD variants follow the #map zoom-class thresholds', () => {
  // vlo below 0.32, lo below 0.75, hi strictly above 2.2 (same as applyZoom in app.js).
  for (const [s, v] of [[0.1, 'vlo'], [0.3199, 'vlo'], [0.32, 'lo'], [0.5, 'lo'], [0.7499, 'lo'],
    [0.75, 'mid'], [1.5, 'mid'], [2.2, 'mid'], [2.2001, 'hi'], [10, 'hi']]) {
    assert.equal(variantFor(s, null), v, `s=${s}`);
  }
});

test('LOD hysteresis keeps a view resting on a threshold from flip-flopping', () => {
  for (const [edge, below, above] of [[0.32, 'vlo', 'lo'], [0.75, 'lo', 'mid'], [2.2, 'mid', 'hi']]) {
    // Within ~6% of the threshold the previous variant is kept, from either side.
    assert.equal(variantFor(edge * 1.03, below), below, `stay ${below} just above ${edge}`);
    assert.equal(variantFor(edge * 0.97, above), above, `stay ${above} just below ${edge}`);
    // Jittering across the threshold never changes a settled variant.
    let v = below;
    for (const f of [1.01, 0.99, 1.04, 0.96, 1.02, 0.98]) v = variantFor(edge * f, v);
    assert.equal(v, below);
    // Beyond the dead band the variant switches.
    assert.equal(variantFor(edge * 1.1, below), above);
    assert.equal(variantFor(edge * 0.9, above), below);
  }
  // Hysteresis only applies between neighbours: a jump two variants away switches at once.
  assert.equal(variantFor(0.76, 'vlo'), 'mid');
});

const MAPW = 2600, MAPH = 2300, TILE = 1024;
const view = (tx, ty, s, width = 390, height = 844) => ({ tx, ty, s, width, height });

test('tile ranges cover the viewport at every level', () => {
  for (const v of [view(0, 0, 1), view(-550, -300, 0.65), view(-4000, -2500, 3.3), view(-900, -700, 1.5, 1440, 900)]) {
    for (let L = LMIN; L <= LMAX; L++) {
      const r = tileRange(v, L, TILE, MAPW, MAPH, 0);
      assert.ok(r, `range at L=${L}`);
      // One tile spans TILE / 2^L map units; the range must contain the visible map rectangle.
      const unit = TILE / Math.pow(2, L);
      const vx0 = Math.max(0, -v.tx / v.s), vy0 = Math.max(0, -v.ty / v.s);
      const vx1 = Math.min(MAPW, (v.width - v.tx) / v.s), vy1 = Math.min(MAPH, (v.height - v.ty) / v.s);
      assert.ok(r.x0 * unit <= vx0 + 1e-9 && r.y0 * unit <= vy0 + 1e-9, `top-left covered at L=${L}`);
      assert.ok((r.x1 + 1) * unit >= vx1 - 1e-9 && (r.y1 + 1) * unit >= vy1 - 1e-9, `bottom-right covered at L=${L}`);
      assert.ok(r.x0 <= r.x1 && r.y0 <= r.y1);
    }
  }
});

test('tile ranges are clamped to the map', () => {
  for (let L = LMIN; L <= LMAX; L++) {
    const k = Math.pow(2, L) / TILE;
    const r = tileRange(view(500, 400, 0.1, 4000, 4000), L, TILE, MAPW, MAPH, 200);
    assert.deepEqual([r.x0, r.y0], [0, 0]);
    assert.equal(r.x1, Math.ceil(MAPW * k) - 1);
    assert.equal(r.y1, Math.ceil(MAPH * k) - 1);
  }
});

test('views entirely off the map have no tile range', () => {
  assert.equal(tileRange(view(5000, 0, 1), 0, TILE, MAPW, MAPH, 0), null, 'map is right of the screen');
  assert.equal(tileRange(view(0, -3000, 1), 0, TILE, MAPW, MAPH, 0), null, 'map is above the screen');
  assert.equal(tileRange(view(-2700, 0, 1), 0, TILE, MAPW, MAPH, 0), null, 'map is left of the screen');
});

test('padding grows the tile range', () => {
  const v = view(-3000, -2400, 2), L = 2;
  const a = tileRange(v, L, TILE, MAPW, MAPH, 0), b = tileRange(v, L, TILE, MAPW, MAPH, 600);
  assert.ok(b.x0 <= a.x0 && b.y0 <= a.y0 && b.x1 >= a.x1 && b.y1 >= a.y1);
  assert.ok((b.x1 - b.x0) * (b.y1 - b.y0) > (a.x1 - a.x0) * (a.y1 - a.y0), 'a large pad adds tiles');
  // Just off the map, a pad reaches back onto it.
  const off = view(395, 0, 1);
  assert.equal(tileRange(off, 0, TILE, MAPW, MAPH, 0), null);
  assert.ok(tileRange(off, 0, TILE, MAPW, MAPH, 10));
});

test('glyph transforms parse into canvas matrices', () => {
  const rad = d => d * Math.PI / 180;
  near(matrixOf('translate(10 20)'), [1, 0, 0, 1, 10, 20], 'translate');
  near(matrixOf('translate(10,20)'), [1, 0, 0, 1, 10, 20], 'translate with comma');
  near(matrixOf('translate(1624 1660) scale(0.7)'), [0.7, 0, 0, 0.7, 1624, 1660], 'translate + scale');
  const c = Math.cos(rad(10)) * 0.7, s = Math.sin(rad(10)) * 0.7;
  near(matrixOf('translate(1624 1660) rotate(10) scale(0.7)'), [c, s, -s, c, 1624, 1660], 'translate + rotate + scale');
  const c2 = Math.cos(rad(-15)) * 0.5, s2 = Math.sin(rad(-15)) * 0.5;
  near(matrixOf('translate(1420 760) rotate(-15) scale(0.5)'), [c2, s2, -s2, c2, 1420, 760], 'negative angle');
  // General path: translate(1 2) scale(2) rotate(90) = T * S * R.
  near(matrixOf('translate(1,2) scale(2) rotate(90)'), [0, 2, -2, 0, 1, 2], 'composed general form');
  near(matrixOf('matrix(1 2 3 4 5 6)'), [1, 2, 3, 4, 5, 6], 'matrix');
  near(matrixOf(''), [1, 0, 0, 1, 0, 0], 'no transform is the identity');
});

test('unsupported transforms return null', () => {
  for (const str of ['skewX(10)', 'translate(10 20) foo', 'rotate(10 5 5)', 'scale()', 'translate(a b)', 'matrix(1 2 3)', 'translate(1 2) junk']) {
    assert.equal(matrixOf(str), null, str);
  }
});
