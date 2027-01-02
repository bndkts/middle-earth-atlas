import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawMoria } from './draw-moria.mjs';
import { passagePoints } from './moria-geometry.mjs';

const plate = drawMoria();

test('the engraved survey leaves all visible lettering to the viewer', () => {
  assert.doesNotMatch(plate, /<text(?:Path)?\b|font-family=/);
  assert.match(plate, /aria-labelledby="title desc"/);
  assert.match(plate, /<title id="title">[^<]+<\/title>/);
  assert.match(plate, /<desc id="desc">[^<]+<\/desc>/);
});

test('every mark in the survey has finite coordinates and resolves its local references', () => {
  const invalid = plate.split('\n').find(line => /NaN|Infinity|undefined|d=""/.test(line));
  assert.equal(invalid, undefined);
  const ids = [...plate.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  const unique = new Set(ids);
  assert.equal(unique.size, ids.length, 'A duplicate SVG id changes which drawing is used');
  for (const [, target] of plate.matchAll(/(?:href="|url\()([^")]+)/g)) {
    assert.ok(target.startsWith('#') && unique.has(target.slice(1)), target);
  }
});

test('the western stair and lower drift meet the paths on their left without a strip of rock', () => {
  // Each cut is painted in several widths. Inspect the centreline only once.
  const network = plate.match(/<g id="passages">([\s\S]+?)<\/g>/)[1];
  const paths = new Set([...network.matchAll(/<path d="([^"]+)"/g)].map(match => match[1]));
  const segments = [...paths].flatMap(d => {
    const points = passagePoints(d);
    return points.slice(1).map((b, i) => [points[i], b]);
  });
  for (const [x, y, direction] of [[445, 449, 1], [265, 794, -1]]) {
    const left = segments.some(([[x1,y1],[x2,y2]]) =>
      y1 === y && y2 === y && Math.min(x1,x2) < x && Math.max(x1,x2) >= x);
    const shaft = segments.some(([[x1,y1],[x2,y2]]) =>
      x1 === x && x2 === x && (y1-y)*(y2-y) <= 0 && Math.max((y1-y)*direction,(y2-y)*direction) > 0);
    assert.ok(left && shaft, `Gap at ${x},${y}`);
  }
});
