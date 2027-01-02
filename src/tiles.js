// Canvas tile basemap.
//
// The heavy terrain SVG is never painted live once this is running. It is used
// as a rasteriser instead: a parsed SVG image is drawn into fixed-size canvas
// tiles at power-of-two scales, and the tiles are only ever moved with CSS
// transforms. A coarse whole-map canvas sits underneath so that no part of the
// map is ever blank.
//
// Two things keep a tile cheap enough to make between frames:
//  - Parsing cost follows document size, and zoom-dependent artwork is a CSS
//    class on the SVG root, so every zoom variant needs its own parsed image.
//    Sources are therefore cut down to the map region in view and to what the
//    variant shows.
//  - Thousands of <use> glyphs (peaks, trees) dominate both parsing and
//    painting of an SVG image. Layers named by the `glyphs` option are taken
//    out of the SVG and stamped onto the tile with the 2D canvas instead, in
//    their original paint order and with the styles the stylesheet resolves.
(function (global) {
'use strict';

// ---------- policy (pure; unit-tested) ----------
const LMIN = -2, LMAX = 5;
const BOUNDS = [0.32, 0.75, 2.2], NAMES = ['vlo', 'lo', 'mid', 'hi'];
// Tile pixels wanted per CSS pixel. Dense screens hide a little upscaling.
const density = dpr => dpr <= 1.5 ? Math.max(1, dpr) * 0.95 : Math.max(1.5, dpr * 0.75);
const levelFor = (s, dpr) => Math.min(LMAX, Math.max(LMIN, Math.ceil(Math.log2(s * density(dpr)) - 0.15))) + 0; // + 0: never -0
// Same thresholds as the zoom classes on #map; a small dead band keeps a view
// resting on a threshold from redrawing its tiles back and forth.
function variantFor(s, prev) {
  const i = (s >= BOUNDS[0]) + (s >= BOUNDS[1]) + (s > BOUNDS[2]), p = NAMES.indexOf(prev);
  if (p >= 0 && Math.abs(i - p) === 1) {
    const ratio = s / BOUNDS[Math.min(i, p)];
    if (ratio > 1 / 1.06 && ratio < 1.06) return prev;
  }
  return NAMES[i];
}
// Stroke compensation for close zooms, fixed per level (see .z-hi in map.css).
function zsFor(L, dpr) {
  const s = Math.pow(2, L - 0.35) / density(dpr);
  return +(1 / Math.min(4, Math.max(1, s / 2.2))).toFixed(2);
}
// Inclusive tile indices covering the view (plus `pad` screen pixels), or null.
function tileRange(view, L, tile, mapW, mapH, pad) {
  const k = Math.pow(2, L) / tile, s = view.s;
  const x0 = Math.max(0, (-view.tx - pad) / s), y0 = Math.max(0, (-view.ty - pad) / s);
  const x1 = Math.min(mapW, (view.width - view.tx + pad) / s), y1 = Math.min(mapH, (view.height - view.ty + pad) / s);
  if (x1 <= x0 || y1 <= y0) return null;
  return { x0: Math.floor(x0 * k), y0: Math.floor(y0 * k), x1: Math.ceil(x1 * k) - 1, y1: Math.ceil(y1 * k) - 1 };
}
// "translate(x y) rotate(a) scale(s)" as [a, b, c, d, e, f]; null for anything fancier.
const FAST_TRANSFORM = /^translate\((-?[\d.]+)[ ,](-?[\d.]+)\)(?: rotate\((-?[\d.]+)\))? scale\((-?[\d.]+)\)$/;
function matrixOf(str) {
  let m = [1, 0, 0, 1, 0, 0];
  if (!str) return m;
  const f = FAST_TRANSFORM.exec(str); // the form every map glyph is written in
  if (f) {
    const k = +f[4], a = f[3] ? f[3] * Math.PI / 180 : 0, c = Math.cos(a) * k, s = Math.sin(a) * k;
    return [c, s, -s, c, +f[1], +f[2]];
  }
  const re = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  if (str.replace(re, '').replace(/[\s,]/g, '')) return null;
  for (let t; (t = re.exec(str));) {
    const n = t[2].split(/[\s,]+/).filter(Boolean).map(Number);
    let x = null;
    if (!n.length || n.some(isNaN)) return null;
    if (t[1] === 'translate' && n.length <= 2) x = [1, 0, 0, 1, n[0], n[1] || 0];
    else if (t[1] === 'scale' && n.length <= 2) x = [n[0], 0, 0, n.length > 1 ? n[1] : n[0], 0, 0];
    else if (t[1] === 'rotate' && n.length === 1) { const a = n[0] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); x = [c, s, -s, c, 0, 0]; }
    else if (t[1] === 'matrix' && n.length === 6) x = n;
    if (!x) return null;
    m = [m[0] * x[0] + m[2] * x[1], m[1] * x[0] + m[3] * x[1], m[0] * x[2] + m[2] * x[3], m[1] * x[2] + m[3] * x[3],
      m[0] * x[4] + m[2] * x[5] + m[4], m[1] * x[4] + m[3] * x[5] + m[5]];
  }
  return m;
}
// rim, hem and fr are notes of the woodland script: no style, so no colours of their own.
function inkClass(cls) { return cls.replace(/ (?:rim|hem|fr)(?= |$)/g, ''); }
const policy = { LMIN, LMAX, density, levelFor, variantFor, zsFor, tileRange, matrixOf, inkClass };

// ---------- engine ----------
const NS = 'http://www.w3.org/2000/svg';
const FIXED = /^(defs|clippath|mask|pattern|lineargradient|radialgradient|style|symbol|marker|filter|title|desc)$/;
const ROOT_CLASS = { vlo: 'z-lo z-vlo', lo: 'z-lo', mid: 'z-mid', hi: 'z-hi' };
const PLAIN = /^(class|id|style|data-[\w-]+)$/;               // a group that only names and styles
const USE_ATTR = /^(href|xlink:href|transform|x|y|class|style)$/;
const SHAPE_ATTR = /^(class|style|d|cx|cy|r|rx|ry)$/;
const SETTLE = 110, FADE = 200, BBOX_PAD = 30;

function create(o) {
  const root = o.root, W = o.mapW, H = o.mapH, doc = root.ownerDocument;
  const coarse = !!o.coarse, now = () => performance.now();
  const TILE = coarse ? 768 : 1024, MAX_TILES = coarse ? 24 : 40;
  const SRC_BYTES = coarse ? 1.5e6 : 2.7e6, BG_SCALE = coarse ? 0.5 : 0.75;
  const SPLIT = o.maxDocBytes || 150e3;                      // markup per source document
  const BG = { vkey: 'lo', variant: 'lo', zs: 1, bit: 2 };   // what the backdrop shows
  let dpr = global.devicePixelRatio || 1;

  let items = null, prog = null, css = '';
  let started = false, suspended = false, failed = false, live = false;
  const tiles = new Map(), layers = new Map(), pool = [];
  let sources = [], building = false, failures = 0, clock = 0, msPerKB = 0.05;
  let cur = null, hold = [], zc = 0, needed = new Set(), queue = [], fresh = [];
  let view = null, hint = null, lastMove = 0, lastScale = 0;
  let raf = 0, settleT = null, idleT = null, doneT = null, retryT = null, retryAt = 0;
  let bgReady = false, drawMs = 0, error = '';
  // Canvas glyphs: where they sit in the document, and how they are styled.
  const chains = new Map(), ctxs = [], ctxIndex = new Map(), sigs = [], sigIndex = new Map(), syms = new Map(), styles = new Map();

  // ----- index: the SVG split into always-present markup, spatially indexed
  // units and canvas glyphs, measured once while everything is still rendered.
  function bounds(el) {
    try {
      const b = el.getBBox(), m = el.getCTM();
      if (!m || !(b.width > 0 || b.height > 0)) return null;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [px, py] of [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]) {
        const X = m.a * px + m.c * py + m.e, Y = m.b * px + m.d * py + m.f;
        if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
      }
      if (!isFinite(x0 + y0 + x1 + y1)) return null;
      return [x0 - BBOX_PAD, y0 - BBOX_PAD, x1 + BBOX_PAD, y1 + BBOX_PAD];
    } catch (e) { return null; } // not rendered: keep it in every source
  }
  const only = (el, allowed) => { for (const a of el.attributes) if (!allowed.test(a.name)) return false; return true; };
  // clip-path="url(#id)" naming one plain <rect>: the only clip a canvas run can honour.
  function clipRect(el) {
    const m = /^url\(["']?#([^"')]+)["']?\)$/.exec((el.getAttribute('clip-path') || '').trim());
    const cp = m && el.ownerDocument.getElementById(m[1]), r = cp && cp.children.length === 1 && cp.children[0];
    if (!r || cp.tagName.toLowerCase() !== 'clippath' || !only(cp, /^id$/) || r.tagName.toLowerCase() !== 'rect' || !only(r, /^(x|y|width|height)$/)) return null;
    const x = +r.getAttribute('x') || 0, y = +r.getAttribute('y') || 0, w = +r.getAttribute('width'), h = +r.getAttribute('height');
    return w > 0 && h > 0 ? [x, y, x + w, y + h] : null;
  }
  // The ancestors of a glyph, kept so that its styles can be resolved later.
  function chainFor(up, el) {
    const bk = el.classList.contains('bk'); // buckets differ only in what they hold
    const key = (up ? up.i : '') + '>' + el.tagName + '|' + (el.getAttribute('class') || '') + '|' + (el.id || '') + '|' + (bk ? '' : el.getAttribute('style') || '');
    let n = chains.get(key);
    if (!n) {
      const own = el.hasAttribute('clip-path') ? clipRect(el) : null, c = up && up.clip;
      n = { i: chains.size, el, up, own: !!own, bad: !!(up && up.bad) || !only(el, own ? /^(class|id|style|data-[\w-]+|clip-path)$/ : PLAIN) };
      n.clip = own && c ? [Math.max(own[0], c[0]), Math.max(own[1], c[1]), Math.min(own[2], c[2]), Math.min(own[3], c[3])] : own || c || null;
      chains.set(key, n);
    }
    return n;
  }
  function sigOf(tag, cls, style) {
    const key = tag + '|' + cls + '|' + style;
    let i = sigIndex.get(key);
    if (i === undefined) { i = sigs.length; sigs.push({ tag, cls, style }); sigIndex.set(key, i); }
    return i;
  }
  function ctxOf(chain, cls, style, direct) {
    const key = chain.i + '|' + cls + '|' + style + '|' + (direct ? 1 : 0);
    let c = ctxIndex.get(key);
    if (!c) { c = { i: ctxs.length, chain, cls, style, direct, sigs: new Set(), syms: new Set() }; ctxs.push(c); ctxIndex.set(key, c); }
    return c;
  }
  // A shape the 2D canvas can draw exactly as SVG would: geometry and classes only.
  function shapeOf(el) {
    const tag = el.tagName.toLowerCase(), num = n => +el.getAttribute(n) || 0;
    if (!only(el, SHAPE_ATTR)) return null;
    let p;
    if (tag === 'path') { const d = el.getAttribute('d'); if (!d) return null; p = new Path2D(d); }
    else if (tag === 'ellipse') { p = new Path2D(); p.ellipse(num('cx'), num('cy'), num('rx'), num('ry'), 0, 0, 2 * Math.PI); }
    else if (tag === 'circle') { p = new Path2D(); p.arc(num('cx'), num('cy'), num('r'), 0, 2 * Math.PI); }
    else return null;
    return { p, sig: sigOf(tag, el.getAttribute('class') || '', el.getAttribute('style') || '') };
  }
  function symbolFor(svg, id) {
    if (syms.has(id)) return syms.get(id);
    let sym = null;
    const el = svg.ownerDocument.getElementById(id);
    if (el && svg.contains(el) && el.tagName.toLowerCase() === 'g' && only(el, /^id$/) && el.children.length) {
      const shapes = [];
      for (const kid of el.children) { const sh = shapeOf(kid); if (!sh) { shapes.length = 0; break; } shapes.push(sh); }
      if (shapes.length) {
        let r = Infinity; // reach from the glyph origin, for culling
        try {
          const b = el.getBBox();
          if (b.width > 0 || b.height > 0) r = Math.max(Math.hypot(b.x, b.y), Math.hypot(b.x + b.width, b.y), Math.hypot(b.x, b.y + b.height), Math.hypot(b.x + b.width, b.y + b.height)) + 4;
        } catch (e) {}
        sym = { shapes, r };
      }
    }
    syms.set(id, sym);
    return sym;
  }
  function glyphOf(svg, use, chain) {
    if (!only(use, USE_ATTR)) return null;
    const ref = use.getAttribute('href') || use.getAttribute('xlink:href');
    const sym = ref && ref[0] === '#' ? symbolFor(svg, ref.slice(1)) : null, m = sym && matrixOf(use.getAttribute('transform'));
    if (!m) return null;
    const x = +use.getAttribute('x') || 0, y = +use.getAttribute('y') || 0;
    const c = ctxOf(chain, inkClass(use.getAttribute('class') || ''), use.getAttribute('style') || '', false);
    if (!c.syms.has(sym)) { c.syms.add(sym); for (const sh of sym.shapes) c.sigs.add(sh.sig); }
    return { s: sym, c: c.i, m: [m[0], m[1], m[2], m[3], m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], k: Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1], m[2] * m[2] + m[3] * m[3])) };
  }
  // What the canvas can stamp for this element: a bucket of glyphs, a single
  // glyph, or a plain shape. Null leaves the element to the SVG documents.
  function glyphsOf(svg, el, chain) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'use') { const g = glyphOf(svg, el, chain); return g ? [g] : null; }
    if (tag === 'g') {
      const sub = chainFor(chain, el), glyphs = [];
      if (sub.bad) return null;
      for (const kid of el.children) { const g = kid.tagName.toLowerCase() === 'use' && glyphOf(svg, kid, sub); if (!g) return null; glyphs.push(g); }
      glyphs.chain = sub;
      return glyphs;
    }
    const sh = shapeOf(el);
    if (!sh) return null;
    const c = ctxOf(chain, '', '', true);
    c.sigs.add(sh.sig);
    return [{ s: { shapes: [sh], r: Infinity }, c: c.i, m: [1, 0, 0, 1, 0, 0], k: 1 }];
  }
  let source = null;
  function index(svg) {
    const list = [];
    let bands = [];
    try { if (o.glyphs && global.Path2D && root.attachShadow) bands = Array.from(svg.querySelectorAll(o.glyphs)); } catch (e) {}
    const walk = (node, chain, inBand) => {
      for (const el of node.children) {
        const tag = el.tagName.toLowerCase();
        if (FIXED.test(tag)) { list.push({ fixed: el }); continue; }
        const band = inBand || bands.includes(el), bk = tag === 'g' && el.classList.contains('bk');
        if (tag === 'g' && !bk && el.children.length && !el.hasAttribute('transform')) {
          const sub = chainFor(chain, el);
          list.push({ open: el, chain: sub }); walk(el, sub, band); list.push({ close: tag }); continue;
        }
        const it = { el, b: bounds(el) };
        // Candidates for the canvas; read in full once the page is idle (start).
        if (band && chain && !chain.bad && it.b && (bk ? el.children.length : tag !== 'g')) it.cand = chain;
        list.push(it);
      }
    };
    try { walk(svg, null, false); items = list; source = svg; } catch (e) { items = null; }
    return !!items;
  }
  function readGlyphs() {
    for (const it of items) {
      if (!it.cand) continue;
      const glyphs = glyphsOf(source, it.el, it.cand);
      if (glyphs) it.draw = { b: it.b, glyphs, chain: glyphs.chain || it.cand };
    }
    source = null;
  }

  // ----- style resolution for canvas glyphs: a throwaway SVG that repeats the
  // ancestors of every glyph, so the stylesheet answers exactly as it would.
  // The content of a <use> lives in a shadow tree: it inherits from the <use>,
  // but selectors never reach across (`.z-hi .pkl` does not match in there).
  // A real shadow root with the same stylesheet reproduces precisely that.
  let rules = '', adopted;
  function instanceRoot(parent) {
    const fo = doc.createElementNS(NS, 'foreignObject'), host = doc.createElement('div');
    fo.appendChild(host); parent.appendChild(fo);
    const sr = host.attachShadow({ mode: 'open' });
    if (adopted === undefined) {
      adopted = null;
      try { if ('adoptedStyleSheets' in sr) { adopted = new global.CSSStyleSheet(); adopted.replaceSync(rules); } } catch (e) { adopted = null; }
    }
    if (adopted) sr.adoptedStyleSheets = [adopted];
    else { const st = doc.createElement('style'); st.textContent = rules; sr.appendChild(st); }
    const svg = doc.createElementNS(NS, 'svg'), g = doc.createElementNS(NS, 'g');
    svg.appendChild(g); sr.appendChild(svg);
    return g;
  }
  function mount(cls, zs) {
    const svg = doc.createElementNS(NS, 'svg'), made = new Map();
    svg.setAttribute('class', cls); svg.setAttribute('aria-hidden', 'true');
    // Never rendered: computed styles resolve without layout or paint.
    svg.setAttribute('style', `--zs:${zs};display:none`);
    const clone = n => {
      let c = made.get(n);
      if (!c) {
        c = n.el.cloneNode(false);
        if (c.classList.contains('bk')) c.removeAttribute('style'); // viewport culling of the live map
        (n.up ? clone(n.up) : svg).appendChild(c); made.set(n, c);
      }
      return c;
    };
    return { svg, clone };
  }
  const some = v => !!v && v !== 'none';
  // Group effects cannot be reproduced once a group is split between SVG and canvas.
  function checkChains() {
    const used = new Set(chains.values());
    for (const v of NAMES) {
      const p = mount(ROOT_CLASS[v], 1);
      used.forEach(p.clone);
      doc.body.appendChild(p.svg);
      try {
        used.forEach(n => {
          const cs = global.getComputedStyle(p.clone(n));
          if (+cs.opacity !== 1 || some(cs.filter) || (some(cs.clipPath) && !n.own) || some(cs.transform) || some(cs.getPropertyValue('mask-image') || cs.getPropertyValue('-webkit-mask-image')) || (cs.mixBlendMode && cs.mixBlendMode !== 'normal')) n.bad = true;
        });
      } finally { p.svg.remove(); }
    }
    chains.forEach(n => { if (n.up && n.up.bad) n.bad = true; });
  }
  function styleOf(cs) {
    if (cs.display === 'none' || cs.visibility === 'hidden') return null;
    const paint = v => (!v || v === 'none' || /^url/.test(v)) ? null : v, unit = v => { v = parseFloat(v); return isNaN(v) ? 1 : v; };
    const op = unit(cs.opacity), lw = parseFloat(cs.strokeWidth);
    const fill = paint(cs.fill), stroke = lw > 0 ? paint(cs.stroke) : null;
    if (!(op > 0) || (!fill && !stroke)) return null;
    const dash = some(cs.strokeDasharray) ? cs.strokeDasharray.split(/[\s,]+/).map(parseFloat).filter(n => n >= 0) : [];
    return {
      fill, fa: op * unit(cs.fillOpacity), stroke, sa: op * unit(cs.strokeOpacity), lw,
      cap: cs.strokeLinecap || 'butt', join: cs.strokeLinejoin || 'miter', miter: parseFloat(cs.strokeMiterlimit) || 4,
      dash: dash.length ? dash : null, rule: cs.fillRule === 'evenodd' ? 'evenodd' : 'nonzero', first: /^stroke/.test(cs.paintOrder || ''),
    };
  }
  function stylesFor(layer) {
    let R = styles.get(layer.vkey);
    if (R) return R;
    R = new Array(ctxs.length).fill(null);
    const p = mount(ROOT_CLASS[layer.variant], layer.zs), held = [];
    ctxs.forEach((c, i) => {
      if (c.chain.bad) return;
      let h = p.clone(c.chain), into = h;
      if (!c.direct) { // stands in for the <use>: same classes, same inline style
        const u = doc.createElementNS(NS, 'g');
        if (c.cls) u.setAttribute('class', c.cls);
        if (c.style) u.setAttribute('style', c.style);
        h.appendChild(u); h = u; into = instanceRoot(u);
      }
      const els = [];
      c.sigs.forEach(si => {
        const s = sigs[si], e = doc.createElementNS(NS, s.tag);
        if (s.cls) e.setAttribute('class', s.cls);
        if (s.style) e.setAttribute('style', s.style);
        into.appendChild(e); els.push([si, e]);
      });
      held[i] = { h, els };
    });
    doc.body.appendChild(p.svg);
    let seen = 0, resolved = 0;
    try {
      const gcs = global.getComputedStyle, off = new Map();
      const hidden = n => {
        if (!n) return false;
        let v = off.get(n);
        if (v === undefined) { v = hidden(n.up) || gcs(p.clone(n)).display === 'none'; off.set(n, v); }
        return v;
      };
      ctxs.forEach((c, i) => {
        const hd = held[i];
        if (!hd || hidden(c.chain)) return;
        let alpha = 1;
        if (!c.direct) { const cs = gcs(hd.h); alpha = cs.display === 'none' ? 0 : parseFloat(cs.opacity); }
        if (!(alpha > 0)) return;
        const ops = [];
        for (const [si, e] of hd.els) { const cs = gcs(e); seen++; if (cs.fill || cs.stroke) resolved++; ops[si] = styleOf(cs); }
        R[i] = { alpha, ops };
      });
    } finally { p.svg.remove(); }
    // An engine that cannot resolve styles here would silently drop every glyph.
    if (seen && !resolved) throw new Error('glyph styles unavailable');
    if (styles.size >= 8) styles.delete(styles.keys().next().value);
    styles.set(layer.vkey, R);
    return R;
  }
  // Stamp one run of glyphs. Device pixels are (map - origin) * k.
  function drawRun(g, run, R, rect, k, ox, oy) {
    let fs = null, ss = null, lw = -1, cap = null, join = null, ml = -1, ga = 1, dash = null, clip = null, a;
    g.globalAlpha = 1; g.setLineDash([]);
    for (const it of run) {
      if (!hit(it.b, rect)) continue;
      const c = it.chain.clip && !inside(rect, it.chain.clip) ? it.chain.clip : null;
      if (c !== clip) {
        if (clip) g.restore();
        if ((clip = c)) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect((c[0] - ox) * k, (c[1] - oy) * k, (c[2] - c[0]) * k, (c[3] - c[1]) * k); g.clip(); }
        fs = ss = cap = join = dash = null; lw = ml = -1; ga = 1; g.globalAlpha = 1; g.setLineDash([]);
      }
      for (const gl of it.glyphs) {
        const r = R[gl.c];
        if (!r) continue;
        const m = gl.m, reach = gl.s.r * gl.k;
        if (m[4] + reach < rect[0] || m[4] - reach > rect[2] || m[5] + reach < rect[1] || m[5] - reach > rect[3]) continue;
        g.setTransform(k * m[0], k * m[1], k * m[2], k * m[3], k * (m[4] - ox), k * (m[5] - oy));
        for (const sh of gl.s.shapes) {
          const st = r.ops[sh.sig];
          if (!st) continue;
          // paint-order: fill, stroke — or stroke first when the stylesheet says so
          for (let pass = 0; pass < 2; pass++) {
            if ((pass === 0) !== st.first) {
              if (!st.fill) continue;
              a = r.alpha * st.fa;
              if (a !== ga) g.globalAlpha = ga = a;
              if (st.fill !== fs) g.fillStyle = fs = st.fill;
              g.fill(sh.p, st.rule);
            } else {
              if (!st.stroke) continue;
              a = r.alpha * st.sa;
              if (a !== ga) g.globalAlpha = ga = a;
              if (st.stroke !== ss) g.strokeStyle = ss = st.stroke;
              if (st.lw !== lw) g.lineWidth = lw = st.lw;
              if (st.cap !== cap) g.lineCap = cap = st.cap;
              if (st.join !== join) g.lineJoin = join = st.join;
              if (st.miter !== ml) g.miterLimit = ml = st.miter;
              if (st.dash !== dash) g.setLineDash((dash = st.dash) || []);
              g.stroke(sh.p);
            }
          }
        }
      }
    }
    if (clip) g.restore();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.setLineDash([]);
  }

  // ----- program: one SVG document per stretch of paint order between glyph
  // runs. A tile is painted as document, run, document, run, ...
  function lodClasses(sheet) {
    const map = new Map(); // class -> variants (bit per NAMES index) in which it is display:none
    for (const rule of sheet.cssRules) {
      if (!rule.style || rule.style.display !== 'none') continue;
      for (const sel of rule.selectorText.split(',')) {
        const m = /^\s*\.(z-[\w-]+)\s+\.([\w-]+)\s*$/.exec(sel);
        if (!m) continue;
        let bits = 0;
        NAMES.forEach((v, i) => { if (ROOT_CLASS[v].split(' ').includes(m[1])) bits |= 1 << i; });
        map.set(m[2], (map.get(m[2]) || 0) | bits);
      }
    }
    return map;
  }
  const idsOf = s => { const out = new Set(); s.replace(/\sid="([^"]+)"/g, (m, id) => { out.add(id); return m; }); return out; };
  const refsOf = s => { const out = new Set(); s.replace(/(?:url\((?:&quot;|["'])?|href=")#([^"')&\s]+)/g, (m, id) => { out.add(id); return m; }); return out; };
  function serialize() {
    const ser = new XMLSerializer(), lod = lodClasses(o.styles.sheet);
    const hideOf = el => { let h = 0; for (const c of el.classList) h |= lod.get(c) || 0; return h; };
    const vars = new Set(), note = s => { if (s.indexOf('var(') >= 0) s.replace(/var\(\s*(--[\w-]+)/g, (m, name) => { vars.add(name); return m; }); return s; };
    const unit = it => {
      let el = it.el;
      // Viewport culling of the live fallback map must not leak into sources.
      if (el.hasAttribute('style') && el.classList.contains('bk')) { el = el.cloneNode(true); el.removeAttribute('style'); }
      it.draw = null; it.s = note(ser.serializeToString(el));
    };
    // Artwork that is drawn in place and also referenced by a <use> elsewhere
    // must stay in one document with it: nothing may divide the stretch between.
    const defined = new Map(), joined = new Array(items.length).fill(false), opened = [];
    items.forEach((it, i) => {
      if (it.open) { it.s = note(ser.serializeToString(it.open.cloneNode(false))).replace(/\s*\/>\s*$|>\s*<\/[^>]+>\s*$/, '>'); opened.push(it.open.id ? [i, i] : null); }
      else if (it.close) { const span = opened.pop(); if (span) { span[1] = i; defined.set(items[span[0]].open.id, span); } }
      else if (it.el && !(it.draw && !it.draw.chain.bad)) { unit(it); if (it.s.indexOf(' id="') >= 0) idsOf(it.s).forEach(id => defined.set(id, [i, i])); }
    });
    items.forEach((it, i) => {
      if (!it.s || it.s.indexOf('href="#') < 0) return;
      it.s.replace(/href="#([^"]+)"/g, (m, id) => {
        const span = defined.get(id);
        if (span) for (let j = Math.min(i, span[0]) + 1; j <= Math.max(i, span[1]); j++) { joined[j] = true; if (items[j].draw) unit(items[j]); }
        return m;
      });
    });
    // A new document starts after every glyph run, and wherever one has grown
    // large: parsing is a single task, so its size is what a frame can stall on.
    // A group with an effect of its own (opacity, mask, ...) is never divided.
    const runs = [[]], whole = [];
    let n = 0, pending = false, size = 0;
    items.forEach((it, i) => {
      if (it.open) whole.push(it.chain.bad);
      else if (it.close) whole.pop();
      else if (it.draw) { runs[n].push(it.draw); pending = true; }
      else if (it.el) {
        if (pending || (size > SPLIT && !whole[whole.length - 1] && !joined[i])) { runs[++n] = []; pending = false; size = 0; }
        it.seg = n; size += it.s.length;
      }
    });
    const segs = runs.map((run, i) => ({ i, toks: [], parts: [], spatial: [], bytes: 0, acc: '', hide: 0 }));
    const all = tok => { for (const seg of segs) seg.toks.push(tok); };
    // Definitions are shared by every document but each needs only what it references.
    const fixed = s => all({ f: { s: note(s), ids: idsOf(s), refs: refsOf(s) } });
    const stack = [0];
    for (const it of items) {
      if (it.fixed) {
        if (it.fixed.tagName.toLowerCase() === 'defs' && !it.fixed.attributes.length) {
          all({ s: '<defs>', hide: 0 });
          for (const kid of it.fixed.children) fixed(ser.serializeToString(kid));
          all({ s: '</defs>', hide: 0 });
        } else fixed(ser.serializeToString(it.fixed));
      } else if (it.open) { stack.push(stack[stack.length - 1] | hideOf(it.open)); all({ s: it.s, hide: 0, open: true }); }
      else if (it.close) { stack.pop(); all({ s: '</' + it.close + '>', hide: 0, close: true }); }
      else if (!it.draw) segs[it.seg].toks.push({ s: it.s, b: it.b, hide: stack[stack.length - 1] | hideOf(it.el) });
    }
    const flush = seg => { if (seg.acc) { seg.parts.push({ s: seg.acc, b: null, hide: seg.hide }); seg.bytes += seg.acc.length; seg.acc = ''; } };
    const text = (seg, s, hide) => { if (hide !== seg.hide) { flush(seg); seg.hide = hide; } seg.acc += s; };
    const cssRefs = refsOf(rules);
    for (const seg of segs) {
      // A group with nothing of this document in it would only drag its clip
      // paths and masks along.
      const open = [], toks = [];
      for (const t of seg.toks) {
        if (t.open) open.push({ t, full: false });
        else if (t.close) { const g = open.pop(); if (g.full) { toks.push(t); if (open.length) open[open.length - 1].full = true; } else g.t.drop = true; }
        else if (open.length) open[open.length - 1].full = true;
        if (!t.close) toks.push(t);
      }
      seg.toks = toks.filter(t => !t.drop);
      for (const t of toks) t.drop = false;
      const need = new Set(cssRefs), used = new Set();
      for (const t of seg.toks) if (!t.f) refsOf(t.s).forEach(id => need.add(id));
      for (let grew = true; grew;) {
        grew = false;
        for (const t of seg.toks) {
          if (!t.f || used.has(t.f)) continue;
          let wanted = !t.f.ids.size;
          t.f.ids.forEach(id => { if (need.has(id)) wanted = true; });
          if (wanted) { used.add(t.f); t.f.refs.forEach(id => need.add(id)); grew = true; }
        }
      }
      for (const t of seg.toks) {
        if (t.f) { if (used.has(t.f)) text(seg, t.f.s, 0); }
        else if (t.b) { flush(seg); const part = { s: t.s, b: t.b, hide: t.hide }; seg.parts.push(part); seg.spatial.push(part); seg.bytes += t.s.length; }
        else text(seg, t.s, t.hide);
      }
      flush(seg);
      seg.toks = null;
    }
    items = null;
    prog = { segs, runs, bytes: segs.reduce((sum, seg) => sum + seg.bytes, 0), glyphs: runs.some(run => run.length) };
    return vars;
  }
  function readRules() {
    const sheet = o.styles && o.styles.sheet;
    const txt = sheet ? Array.from(sheet.cssRules, rule => rule.cssText).join('\n') : '';
    if (!txt) throw new Error('map stylesheet unavailable');
    return txt;
  }
  // The stylesheet for a source document: the map rules plus every custom
  // property they or the artwork's inline styles refer to, as resolved here.
  function readCss(txt, names) {
    for (const n of ['--land', '--paper', '--sea', '--ink']) names.add(n);
    txt.replace(/var\(\s*(--[\w-]+)/g, (m, n) => { names.add(n); return m; });
    const cs = global.getComputedStyle(doc.documentElement);
    let vars = '';
    names.forEach(n => { const v = cs.getPropertyValue(n); if (v) vars += n + ':' + v.trim() + ';'; });
    return ':root,svg{' + vars + '}' + txt + '\n*{transition:none!important;animation:none!important}';
  }

  // ----- sources: parsed SVG images, each one segment of a region in one variant
  const hit = (b, r) => b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1];
  const inside = (r, R) => r[0] >= R[0] && r[1] >= R[1] && r[2] <= R[2] && r[3] <= R[3];
  const shows = (seg, bit, rect) => seg.spatial.some(p => !(p.hide & bit) && (!rect || hit(p.b, rect)));
  function regionBytes(seg, bit, region) {
    let n = 0;
    for (const p of seg.parts) if (!(p.hide & bit) && (!p.b || !region || hit(p.b, region))) n += p.s.length;
    return n;
  }
  function release(src) {
    src.state = 'gone';
    src.img.onload = src.img.onerror = null;
    src.img.removeAttribute('src');
    URL.revokeObjectURL(src.url);
  }
  function trimSources() {
    const keep = sources.slice().sort((a, b) => b.used - a.used);
    let bytes = 0;
    sources = keep.filter((src, i) => {
      bytes += src.bytes;
      if (i < prog.segs.length || src.pin || src.state === 'loading' || bytes <= SRC_BYTES) return true;
      release(src); return false;
    });
  }
  function build(seg, layer, region) {
    building = true;
    const parts = [`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="${ROOT_CLASS[layer.variant]}" style="--zs:${layer.zs}"><style><![CDATA[${css}]]></style>`];
    let bytes = 0;
    for (const p of seg.parts) if (!(p.hide & layer.bit) && (!p.b || !region || hit(p.b, region))) { parts.push(p.s); bytes += p.s.length; }
    parts.push('</svg>');
    const img = new Image();
    let url;
    try { url = URL.createObjectURL(new Blob(parts, { type: 'image/svg+xml;charset=utf-8' })); } catch (e) { building = false; fail(e); return; }
    const src = { seg, vkey: layer.vkey, region, img, bytes, state: 'loading', used: ++clock, pin: layer === BG, url };
    sources.push(src);
    img.onload = () => {
      building = false;
      if (src.state !== 'loading') return;
      src.state = 'ready';
      // Lay out and record the document now, in the task that already parsed
      // it, instead of stalling the first tile in a later frame.
      try {
        const c = scratch(), t0 = now(), cx = region ? (region[0] + region[2]) / 2 : W / 2, cy = region ? (region[1] + region[3]) / 2 : H / 2;
        c.getContext('2d').drawImage(img, cx, cy, 4, 4, 0, 0, 8, 8);
        msPerKB = msPerKB * 0.5 + ((now() - t0) * 3.5 / (bytes / 1024)) * 0.5;
      } catch (e) { fail(); return; }
      failures = 0;
      trimSources();
      kick();
    };
    img.onerror = () => {
      building = false; release(src); sources = sources.filter(x => x !== src);
      if (++failures > 2) fail(); else armIdle();
    };
    img.src = src.url;
  }
  let scratchCv = null;
  function scratch() { if (!scratchCv) { scratchCv = doc.createElement('canvas'); scratchCv.width = scratchCv.height = 8; } return scratchCv; }
  // Ready sources for every segment this rectangle shows (null where a segment
  // has nothing there), or null after arranging for the missing one.
  function sourcesFor(layer, rect, region, interacting) {
    const out = [];
    for (const seg of prog.segs) {
      if (!shows(seg, layer.bit, rect)) { out.push(null); continue; }
      let found = null, loading = false;
      for (const src of sources) {
        if (src.seg !== seg || src.vkey !== layer.vkey || (src.region && !inside(rect, src.region))) continue;
        if (src.state === 'ready') { found = src; break; }
        loading = true;
      }
      if (found) { found.used = ++clock; out.push(found); continue; }
      if (!loading && !building) {
        let bytes = regionBytes(seg, layer.bit, region);
        if (region && bytes > regionBytes(seg, layer.bit, null) * 0.6) { region = null; bytes = regionBytes(seg, layer.bit, null); }
        // Parsing blocks the main thread: never start a slow one under a moving finger.
        if (interacting && bytes / 1024 * msPerKB > 12) armIdle(); else build(seg, layer, region);
      }
      return null;
    }
    return out;
  }
  // Document, glyph run, document, glyph run, ... for one rectangle of the map.
  function paint(g, layer, rect, k, ox, oy, srcs) {
    const R = prog.glyphs ? stylesFor(layer) : null, w = rect[2] - rect[0], h = rect[3] - rect[1];
    for (let i = 0; i < srcs.length; i++) {
      if (srcs[i]) g.drawImage(srcs[i].img, rect[0], rect[1], w, h, (rect[0] - ox) * k, (rect[1] - oy) * k, w * k, h * k);
      if (prog.runs[i].length) drawRun(g, prog.runs[i], R, rect, k, ox, oy);
    }
  }

  // ----- layers and tiles
  function layerFor(L, variant) {
    const key = L + ':' + variant;
    let layer = layers.get(key);
    if (!layer) {
      const zs = variant === 'hi' ? zsFor(L, dpr) : 1;
      const el = doc.createElement('div');
      el.className = 'lv'; el.style.transform = `scale(${1 / Math.pow(2, L)})`;
      root.appendChild(el);
      layer = { key, L, variant, zs, bit: 1 << NAMES.indexOf(variant), vkey: variant + (variant === 'hi' ? '@' + zs : ''), el, scale: Math.pow(2, L), shown: true };
      layers.set(key, layer);
    }
    return layer;
  }
  function show(layer, on) { if (layer.shown !== on) { layer.shown = on; layer.el.style.display = on ? '' : 'none'; } }
  function tileRect(layer, x, y) {
    const u = TILE / layer.scale;
    return [x * u, y * u, Math.min(W, (x + 1) * u), Math.min(H, (y + 1) * u)];
  }
  let want = null; // tile range currently requested in `cur`
  // The map region a new source should cover: the wanted tiles and a generous
  // margin, so that panning stays inside one source.
  function wantRegion(layer) {
    const u = TILE / layer.scale;
    const r = [want.x0 * u, want.y0 * u, Math.min(W, (want.x1 + 1) * u), Math.min(H, (want.y1 + 1) * u)], w = r[2] - r[0], h = r[3] - r[1];
    return [Math.max(0, r[0] - w * 0.75), Math.max(0, r[1] - h * 0.75), Math.min(W, r[2] + w * 0.75), Math.min(H, r[3] + h * 0.75)];
  }
  function dropTile(t) {
    tiles.delete(t.key);
    t.c.remove();
    if (pool.length < 4) { t.c.className = ''; pool.push(t.c); } else t.c.width = t.c.height = 0; // WebKit frees canvas memory on resize
  }
  function evict() {
    if (tiles.size <= MAX_TILES) return;
    const rank = t => t.layer === cur ? 2 : hold.includes(t.layer.key) ? 1 : 0;
    const list = Array.from(tiles.values()).filter(t => !needed.has(t.key)).sort((a, b) => rank(a) - rank(b) || a.used - b.used);
    for (const t of list) { if (tiles.size <= MAX_TILES) break; dropTile(t); }
    for (const layer of layers.values()) {
      if (layer === cur || hold.includes(layer.key) || layer.el.firstChild) continue;
      layer.el.remove(); layers.delete(layer.key);
    }
  }
  function drawTile(q, srcs) {
    const layer = q.layer, sc = layer.scale, r = q.rect, u = TILE / sc;
    const c = pool.pop() || doc.createElement('canvas');
    if (c.width !== TILE || c.height !== TILE) { c.width = c.height = TILE; }
    const g = c.getContext('2d');
    if (!g) { c.width = c.height = 0; return false; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, TILE, TILE);
    // The source rectangle stays inside the map; edge tiles are partly empty.
    const edge = prog.glyphs && (r[2] < (q.x + 1) * u || r[3] < (q.y + 1) * u);
    if (edge) { g.save(); g.beginPath(); g.rect(0, 0, (r[2] - r[0]) * sc, (r[3] - r[1]) * sc); g.clip(); }
    paint(g, layer, r, sc, q.x * u, q.y * u, srcs);
    if (edge) g.restore();
    // Tiles made before the takeover appear at once: the inline drawing, in which the woods are still
    // a sketch, goes in the same step, so a fade would show bare paper.
    c.className = live ? 'tl' : 'tl in'; c.style.left = q.x * TILE + 'px'; c.style.top = q.y * TILE + 'px';
    layer.el.appendChild(c);
    const t = { key: q.key, layer, x: q.x, y: q.y, c, used: ++clock, at: live ? now() : 0 };
    tiles.set(q.key, t); if (live) fresh.push(t);
    return true;
  }
  // The backdrop: the whole map, coarse, under every tile.
  function backdrop() {
    const srcs = [];
    for (const seg of prog.segs) {
      if (!shows(seg, BG.bit, null)) { srcs.push(null); continue; }
      const mine = sources.filter(src => src.seg === seg && src.vkey === BG.vkey && !src.region), src = mine.find(x => x.state === 'ready');
      if (!src) { if (!mine.length && !building) build(seg, BG, null); return; }
      srcs.push(src);
    }
    try {
      const c = doc.createElement('canvas');
      c.width = Math.round(W * BG_SCALE); c.height = Math.round(H * BG_SCALE);
      paint(c.getContext('2d'), BG, [0, 0, W, H], c.width / W, 0, 0, srcs);
      c.className = 'bg'; c.style.width = W + 'px'; c.style.height = H + 'px';
      root.insertBefore(c, root.firstChild);
      bgReady = true;
      for (const src of sources) src.pin = false;
      trimSources();
    } catch (e) { fail(); }
  }

  // ----- planning: which layer and tiles the current view wants
  function plan() {
    if (!started || suspended || failed || !view) return;
    const pv = hint || view, t = now();
    const L = levelFor(pv.s, dpr), variant = variantFor(pv.s, cur && cur.variant);
    if (!cur || cur.L !== L || cur.variant !== variant) {
      // Mid-zoom every intermediate level would be drawn and thrown away.
      if (cur && !hint && t - lastScale < SETTLE) {
        clearTimeout(settleT); settleT = setTimeout(plan, SETTLE + 10);
        queue = []; needed = new Set(); want = null;
        return;
      }
      const prev = cur;
      cur = layerFor(L, variant);
      cur.el.style.zIndex = ++zc; show(cur, true);
      hold = hold.filter(k => k !== cur.key);
      if (prev) { hold.push(prev.key); while (hold.length > 2) { const old = layers.get(hold.shift()); if (old) show(old, false); } }
    }
    const tsz = TILE * pv.s / cur.scale; // one tile in CSS pixels
    want = tileRange(pv, cur.L, TILE, W, H, tsz * 0.35);
    const core = tileRange(pv, cur.L, TILE, W, H, 0);
    needed = new Set(); queue = [];
    if (want) {
      const k = cur.scale / TILE, cx = ((pv.width / 2 - pv.tx) / pv.s) * k - 0.5, cy = ((pv.height / 2 - pv.ty) / pv.s) * k - 0.5;
      for (let y = want.y0; y <= want.y1; y++) for (let x = want.x0; x <= want.x1; x++) {
        const key = cur.key + ':' + x + ':' + y, t0 = tiles.get(key);
        needed.add(key);
        if (t0) { t0.used = ++clock; continue; }
        const inCore = core && x >= core.x0 && x <= core.x1 && y >= core.y0 && y <= core.y1;
        queue.push({ key, layer: cur, x, y, rect: tileRect(cur, x, y), d: Math.hypot(x - cx, y - cy) + (inCore ? 0 : 1e3) });
      }
      queue.sort((a, b) => a.d - b.d);
    }
    kick();
  }
  // Every tile of the resting view is drawn and has finished fading in.
  function complete() {
    const core = tileRange(view, cur.L, TILE, W, H, 0), t = now();
    if (!core) return true;
    let pending = false;
    for (let y = core.y0; y <= core.y1; y++) for (let x = core.x0; x <= core.x1; x++) {
      const tile = tiles.get(cur.key + ':' + x + ':' + y);
      if (!tile) return false;
      if (t - tile.at < FADE) pending = true;
    }
    if (pending) { clearTimeout(doneT); doneT = setTimeout(kick, FADE); return false; }
    return true;
  }
  function tick() {
    raf = 0;
    if (suspended || failed || !started || !view) return;
    const t0 = now(), interacting = t0 - lastMove < 120;
    for (const t of fresh) t.c.classList.add('in');
    fresh = [];
    const budget = interacting ? 5 : 10;
    let waiting = false;
    while (queue.length) {
      // Whatever became of the timer, a pending retry always has one armed.
      if (t0 < retryAt) { waiting = true; clearTimeout(retryT); retryT = setTimeout(kick, retryAt - t0 + 5); break; }
      const q = queue[0], srcs = sourcesFor(q.layer, q.rect, wantRegion(q.layer), interacting);
      if (!srcs) { waiting = true; break; }
      let ok = false;
      const t1 = now();
      try { ok = drawTile(q, srcs); } catch (e) { ok = false; error = String((e && e.stack) || e); }
      if (!ok) {
        // The tile stays queued, so a passing failure heals without a new plan.
        if (++failures > 4) { fail(); return; }
        const wait = 120 * failures;
        retryAt = t0 + wait; waiting = true;
        clearTimeout(retryT); retryT = setTimeout(kick, wait + 5);
        break;
      }
      queue.shift(); failures = 0;
      drawMs = drawMs ? drawMs * 0.7 + (now() - t1) * 0.3 : now() - t1;
      if (now() - t0 > budget) break;
    }
    evict();
    const served = !!cur && !hint && cur.L === levelFor(view.s, dpr) && cur.variant === variantFor(view.s, cur.variant) && complete();
    // The backdrop needs whole-map sources; fetch them once the view is served
    // and the map has come to rest.
    if (!bgReady && (served || !queue.length)) { if (interacting) armIdle(); else backdrop(); }
    if (failed) return;
    if (served) {
      for (const k of hold) { const layer = layers.get(k); if (layer) show(layer, false); }
      hold = [];
      if (bgReady && !live) { live = true; if (o.onLive) o.onLive(); }
    }
    if (fresh.length || (queue.length && !waiting)) kick();
  }
  function kick() { if (!raf && !suspended && !failed) raf = global.requestAnimationFrame(tick); }
  function armIdle() { clearTimeout(idleT); idleT = setTimeout(() => { if (now() - lastMove < 120) armIdle(); else kick(); }, 140); }
  function fail(e) {
    if (failed) return;
    failed = true; error = e ? String(e.stack || e) : error;
    for (const src of sources) release(src);
    sources = []; queue = [];
    if (!live && o.onFail) o.onFail();
  }

  const api = {
    policy, tile: TILE,
    get live() { return live; },
    get failed() { return failed; },
    // Measure the live SVG. Call once, before any of it is culled or hidden.
    index,
    start() {
      if (started || failed || !items) return;
      // WebKit may run deferred scripts before the page's styles apply. Colours
      // read now would all be missing and every tile black: the app calls
      // start() again on pageshow, once everything has loaded.
      if (doc.readyState === 'interactive' && !global.getComputedStyle(doc.documentElement).getPropertyValue('--land')) return;
      try { rules = readRules(); readGlyphs(); checkChains(); css = readCss(rules, serialize()); } catch (e) { fail(e); return; }
      started = true; plan();
    },
    // `target` is where a running camera animation will come to rest.
    view(v, target) {
      const t = now();
      if (!view || v.s !== view.s) lastScale = t;
      if (!view || v.s !== view.s || v.tx !== view.tx || v.ty !== view.ty) lastMove = t;
      view = { tx: v.tx, ty: v.ty, s: v.s, width: v.width, height: v.height };
      hint = target || null;
      root.style.transform = `translate3d(${v.tx.toFixed(2)}px,${v.ty.toFixed(2)}px,0) scale(${v.s})`;
      plan();
    },
    // The gesture is over: adopt the resting level without waiting.
    settle() { lastScale = 0; hint = null; plan(); },
    resize() { dpr = global.devicePixelRatio || 1; plan(); },
    // Parsed SVG documents are the expensive part; drop them in the background.
    suspend() {
      suspended = true;
      if (raf) { global.cancelAnimationFrame(raf); raf = 0; }
      clearTimeout(settleT); clearTimeout(idleT); clearTimeout(doneT);
      clearTimeout(retryT); retryAt = 0; // a returning tab retries at once
      for (const src of sources) release(src);
      sources = []; building = false;
    },
    resume() { if (!suspended) return; suspended = false; plan(); },
    stats() {
      return {
        live, failed, error, tiles: tiles.size, layers: layers.size, queue: queue.length, layer: cur && cur.key, hold: hold.slice(), bg: bgReady,
        sources: sources.map(src => ({ seg: src.seg.i, vkey: src.vkey, full: !src.region, kb: Math.round(src.bytes / 1024), state: src.state })),
        segs: prog ? prog.segs.map(seg => Math.round(seg.bytes / 1024)) : null, glyphs: prog ? prog.runs.map(run => run.reduce((n, it) => n + it.glyphs.length, 0)) : null,
        drawMs: +drawMs.toFixed(1), msPerKB: +msPerKB.toFixed(3),
      };
    },
  };
  // For benchmarks and the console: ATLAS_TILES.current.stats()
  if (global.ATLAS_TILES) global.ATLAS_TILES.current = api;
  return api;
}

global.ATLAS_TILES = { policy, create, current: null };
if (typeof module !== 'undefined' && module.exports) module.exports = { policy, create };
})(typeof window !== 'undefined' ? window : globalThis);
