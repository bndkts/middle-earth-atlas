import {
  fitCamera, panCamera, zoomCamera, captureView, restoreView, layoutLabels, landmarkCamera
} from './submap-camera.mjs?v=moria-9';

const $ = selector => document.querySelector(selector);
const viewport = $('#map-viewport');
const plate = $('#map-plate');
const pins = $('#map-pins');
const leaders = $('#map-leaders');
const index = $('.place-index');
const picker = $('#place-picker');
const status = $('#map-status');
const menu = $('.map-menu');
const expand = $('#expand-map');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let size, camera, selected = null, frame = null;
let edition = 'illustration', highlighted = null;
let namesVisible = false, pinsVisible = true;
// Keep the last intentional pan/zoom separately. A temporary letterbox after
// rotation or expansion can force the visible centre away from that point.
let manualView = null, historyTimer;
const pointers = new Map();
let gesture = null, moved = false, downPin = null;

function geometry(pin, target, bounds) {
  const [x,y] = pin.split(' ').map(Number);
  const [tx,ty] = target.split(' ').map(Number);
  const [left,top,width,height] = bounds.split(' ').map(Number);
  return {x,y,tx,ty,bounds:{x:left,y:top,width,height}};
}

// The static articles are also the source of the two registration points,
// camera frames and accessible names. Keep the two plates independent.
const places = [...document.querySelectorAll('.place-notes article')].map((article, i) => {
  const {id, dataset:d} = article;
  const title = article.querySelector('h3').textContent;
  const link = index.querySelector(`a[href="#${id}"]`);
  const pin = document.createElement('button');
  pin.className = 'map-pin';
  pin.dataset.place = id;
  pin.setAttribute('aria-label', 'Explore ' + title);
  pin.setAttribute('aria-controls', id);
  const number = document.createElement('span');
  number.className = 'pin-number';
  number.textContent = i+1;
  const name = document.createElement('span');
  name.className = 'pin-label';
  name.textContent = d.label;
  pin.append(number,name);
  pins.append(pin);
  const leader = document.createElementNS(leaders.namespaceURI,'line');
  leaders.append(leader);
  picker.add(new Option(`${i+1} · ${d.label}`, id));

  // Measure labels together after fonts load, never during a gesture.
  const place = {
    id, title, article, link, pin, name, leader, side:d.labelSide,
    illustration:geometry(d.artPin,d.artTarget,d.artBounds),
    survey:geometry(d.pin,d.target,d.bounds)
  };
  for (const control of [pin,link]) {
    const highlight = () => { if (!pointers.size) emphasize(place); };
    const clear = () => { if (highlighted === place) emphasize(null); };
    control.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') highlight(); });
    control.addEventListener('pointerleave', clear);
    control.addEventListener('focus', highlight);
    control.addEventListener('blur', clear);
  }
  // Pointer selection is handled on release so dragging a pin never opens it.
  pin.addEventListener('click', e => {
    if (e.detail === 0) choose(id,{focus:true});
  });
  link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    choose(id,{focus:e.detail === 0});
  });
  return place;
});

function measureNames() {
  const canvas = document.createElement('canvas').getContext('2d');
  if (canvas) canvas.font = '16px Fell, Georgia, serif';
  for (const p of places) {
    p.width = Math.ceil(canvas?.measureText(p.name.textContent).width ?? p.name.textContent.length*10)+23;
    p.height = 30;
  }
}
function emphasize(place) {
  for (const p of places) {
    p.pin.classList.toggle('emphasis',p===place);
    p.link.classList.toggle('emphasis',p===place);
  }
  highlighted = place;
  paint();
}

// Reserve particularly small details such as the bridge figures and the tomb.
const protectedScenes = {
  illustration:[[100,417,59,86],[404,211,405,159],[852,287,125,75],[1060,378,170,86],[1335,358,81,104],[730,5,72,177]],
  survey:[[634,332,327,86],[995,298,96,58],[933,531,235,77],[1100,495,195,115],[632,807,476,127],[310,597,192,45]]
};
function drawPins(ratio) {
  if (!pinsVisible) return;
  const {width,height} = size;
  const {x:ox,y:oy,scale} = camera;
  const points = [];
  for (const p of places) {
    const a = p[edition];
    const x = ox+a.x*scale, y = oy+a.y*scale;
    p.pin.hidden = x<15 || x>width-15 || y<15 || y>height-15;
    p.name.hidden = true;
    p.leader.style.display = p.pin.hidden ? 'none' : '';
    if (p.pin.hidden) continue;
    p.pin.style.transform = `translate(${x-22}px,${y-22}px)`;
    p.leader.setAttribute('x1',x);
    p.leader.setAttribute('y1',y);
    p.leader.setAttribute('x2',ox+a.tx*scale);
    p.leader.setAttribute('y2',oy+a.ty*scale);
    points.push({id:p.id,x,y,width:p.width,height:p.height,side:p.side});
  }
  if (!namesVisible && !highlighted) return;
  const protect = protectedScenes[edition].map(([x,y,w,h])=>({
    x:ox+x*scale,y:oy+y*scale,width:w*scale,height:h*scale
  }));
  const labels = layoutLabels(points,width,height,highlighted?.id || selected?.id,protect);
  for (const label of labels) {
    const place = places.find(p=>p.id === label.id);
    if (place !== highlighted && (!namesVisible || (ratio>2.2 && selected && selected!==place))) continue;
    const point = points.find(p=>p.id === label.id);
    place.name.hidden = false;
    place.name.style.left = (label.x-point.x+22)+'px';
    place.name.style.top = (label.y-point.y+22)+'px';
  }
}

function paint() {
  if (frame !== null) return;
  frame = requestAnimationFrame(() => {
    frame = null;
    plate.style.transform = `translate(${camera.x}px,${camera.y}px) scale(${camera.scale})`;
    const ratio = camera.scale/fitCamera(size.width,size.height).scale;
    drawPins(ratio);
    $('#zoom-level').textContent = Math.round(ratio*100)+'%';
    $('#zoom-out').disabled = ratio <= 1.001;
    $('#zoom-in').disabled = ratio >= 5.999;
  });
}

let flight = null;
function stopFlight() {
  if (flight === null) return;
  cancelAnimationFrame(flight);
  flight = null;
  camera = framePlace();
  paint();
}
function framePlace() {
  if (!selected) return fitCamera(size.width,size.height);
  const bounds = selected[edition].bounds;
  // The ink drawing can be enlarged freely. Leave some context around
  // the painted scenes instead of stretching a tiny crop over a large screen.
  const limit = edition==='survey' ? Infinity : 1.7;
  return landmarkCamera(bounds,size.width,size.height,limit);
}
function travel(target) {
  stopFlight();
  if (reducedMotion.matches) { camera = target; paint(); return; }
  const start = camera, time = performance.now();
  function step(now) {
    const t = Math.min(1,Math.max(0,(now-time)/380));
    const mix = t*t*(3-2*t);
    for (const k of ['x','y','scale']) camera[k] = start[k]+(target[k]-start[k])*mix;
    paint();
    flight = t<1 ? requestAnimationFrame(step) : null;
  }
  camera = {...start};
  flight = requestAnimationFrame(step);
}

function resetGesture() {
  stopFlight();
  const ids = [...pointers.keys()];
  pointers.clear(); gesture = null; moved = true; downPin = null;
  viewport.classList.remove('dragging');
  for (const id of ids) if (viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id);
}
function measure() {
  const rect = viewport.getBoundingClientRect();
  const next = {width:rect.width,height:rect.height,left:rect.left,top:rect.top};
  if (!next.width || !next.height) return;
  if (!size || size.width !== next.width || size.height !== next.height) {
    if (pointers.size && moved) saveHistory();
    resetGesture();
    size = next;
    camera = restoreView(manualView,size.width,size.height) || framePlace();
    paint();
  } else size = next;
}
function currentView(view = camera) {
  return {...captureView(view,size,selected?.id || null), edition, framed:!manualView};
}
function saveHistory() {
  clearTimeout(historyTimer);
  historyTimer = null;
  history.replaceState({submap:manualView || currentView()},'');
}
function storeMotion(repeating) {
  recordCamera();
  // Trackpad bursts and held keys can exceed WebKit's history update rate.
  if (!repeating) return saveHistory();
  clearTimeout(historyTimer);
  historyTimer = setTimeout(saveHistory,120);
}
function recordCamera() {
  manualView = {...currentView(),framed:false};
}
function setEdition(value) {
  edition = value === 'survey' ? 'survey' : 'illustration';
  viewport.classList.toggle('survey',edition==='survey');
  for (const button of document.querySelectorAll('[data-plate]')) {
    const active = button.dataset.plate===edition;
    button.setAttribute('aria-pressed',String(active));
    document.getElementById(button.dataset.plate).hidden = !active;
  }
}
function choose(id, {write=true, focus=false, view=null}={}) {
  const previous = selected;
  if (write && (historyTimer || (pointers.size && moved))) saveHistory();
  resetGesture();
  emphasize(null);
  selected = places.find(p=>p.id===id) || null;
  if (view) setEdition(view.edition);
  $('#map-overview').hidden = index.hidden = !!selected;
  $('#browsing').hidden = !selected;
  picker.value = selected?.id || '';
  for (const p of places) {
    p.article.hidden = p!==selected;
    p.pin.setAttribute('aria-pressed',String(p===selected));
  }
  const restored = !view?.framed && restoreView(view,size.width,size.height);
  manualView = restored ? view : null;
  const target = restored || framePlace();
  if (write) {
    const hash = selected ? '#'+selected.id : '';
    const url = location.pathname+location.search+hash;
    const state = {submap:currentView(target)};
    if (location.hash!==hash) history.pushState(state,'',url);
    else history.replaceState(state,'',url);
    travel(target);
  } else { camera = target; paint(); }

  $('.survey-notes').open = false;
  $('#gazetteer').scrollTop = 0;
  if (window.scrollY) window.scrollTo(0,0);
  status.textContent = selected ? 'Selected '+selected.title+'.' : 'Showing the whole map.';
  if (focus) {
    const heading = selected ? selected.article.querySelector('h3') : previous?.link;
    if (document.body.classList.contains('map-expanded')) viewport.focus({preventScroll:true});
    else heading?.focus();
  }
}
function restoreSelection(state) {
  clearTimeout(historyTimer);
  historyTimer = null;
  const id = location.hash.slice(1);
  const view = state?.submap;
  choose(id,{write:false,view:view?.place===(id || null) ? view : null});
}
window.addEventListener('popstate',e => restoreSelection(e.state));
for (const button of document.querySelectorAll('[data-plate]')) {
  button.onclick = () => {
    if (button.dataset.plate===edition) return;
    resetGesture();
    setEdition(button.dataset.plate);
    if (selected) {
      manualView = null;
      camera = framePlace();
    } else if (manualView) recordCamera();
    saveHistory();
    paint();
  };
}
picker.addEventListener('change',()=>choose(picker.value));
$('#show-index').onclick = e => choose(null,{focus:e.detail===0});
function stepPlace(delta) {
  const i = (places.indexOf(selected)+delta+places.length)%places.length;
  choose(places[i].id);
}
$('#previous').onclick = () => stepPlace(-1);
$('#next').onclick = () => stepPlace(1);
function zoom(factor, x=size.width/2, y=size.height/2, repeating=false) {
  resetGesture();
  camera = zoomCamera(camera,factor,x,y,size.width,size.height);
  storeMotion(repeating);
  paint();
}
$('#zoom-in').onclick = () => zoom(1.4);
$('#zoom-out').onclick = () => zoom(1/1.4);
$('#fit-map').onclick = () => choose(null);
function updateTools() {
  pins.hidden = !pinsVisible;
  leaders.style.display = pinsVisible ? '' : 'none';
  $('#toggle-labels').setAttribute('aria-pressed',String(namesVisible));
  $('#toggle-labels').title = (namesVisible?'Hide':'Show')+' place names';
  $('#toggle-pins').setAttribute('aria-pressed',String(pinsVisible));
  $('#toggle-pins').title = (pinsVisible?'Hide':'Show')+' markers';
  paint();
}
$('#toggle-labels').onclick = () => {
  namesVisible = !namesVisible;
  pinsVisible = true;
  updateTools();
};
$('#toggle-pins').onclick = () => {
  pinsVisible = !pinsVisible;
  if (!pinsVisible) namesVisible = false;
  updateTools();
};
function beginGesture() {
  const points = [...pointers.values()];
  if (points.length === 1) gesture = {camera:{...camera},point:points[0]};
  else if (points.length >= 2) {
    const [a,b] = points;
    gesture = {camera:{...camera},distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
  } else gesture = null;
}
viewport.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  stopFlight(); measure();
  pointers.set(e.pointerId,{x:e.clientX-size.left,y:e.clientY-size.top});
  viewport.setPointerCapture(e.pointerId);
  if (pointers.size === 1) { moved = false; downPin = e.target.closest('.map-pin'); }
  else { moved = true; downPin = null; }
  beginGesture();
});
viewport.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId) || !gesture) return;
  pointers.set(e.pointerId,{x:e.clientX-size.left,y:e.clientY-size.top});
  const [a,b] = [...pointers.values()];
  if (b && gesture.mid) {
    const mid = {x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    const zoomed = zoomCamera(gesture.camera,Math.hypot(a.x-b.x,a.y-b.y)/gesture.distance,gesture.mid.x,gesture.mid.y,size.width,size.height);
    camera = panCamera(zoomed,mid.x-gesture.mid.x,mid.y-gesture.mid.y,size.width,size.height);
  } else if (gesture.point) {
    const dx=a.x-gesture.point.x,dy=a.y-gesture.point.y;
    if (Math.hypot(dx,dy)>4) moved=true;
    if (moved) camera=panCamera(gesture.camera,dx,dy,size.width,size.height);
  }
  if (moved) {
    recordCamera();
    viewport.classList.add('dragging');
    paint();
  }
});
function cancelGesture() {
  if (pointers.size && moved) saveHistory();
  resetGesture();
}
function release(e) {
  if (!pointers.has(e.pointerId)) return;
  if (e.type !== 'pointerup') {cancelGesture();return;}
  pointers.delete(e.pointerId);
  if (viewport.hasPointerCapture(e.pointerId)) viewport.releasePointerCapture(e.pointerId);
  if (!pointers.size) {
    viewport.classList.remove('dragging');
    if (!moved && downPin) { choose(downPin.dataset.place); return; }
    downPin = null;
    saveHistory();
  } else moved = true;
  beginGesture();
  paint();
}
for (const type of ['pointerup','pointercancel','lostpointercapture']) viewport.addEventListener(type,release);
window.addEventListener('blur',cancelGesture);
document.addEventListener('visibilitychange',() => {if(document.hidden) cancelGesture();});
viewport.addEventListener('wheel',e => {
  // A normal wheel scroll still scrolls the page on mobile-sized layouts.
  if (window.innerWidth <= 700 && !e.ctrlKey && !e.metaKey) return;
  e.preventDefault(); measure();
  zoom(Math.exp(-Math.max(-100,Math.min(100,e.deltaY))*0.008),e.clientX-size.left,e.clientY-size.top,true);
},{passive:false});
viewport.addEventListener('keydown',e => {
  if (e.target !== viewport) return;
  const arrows = {ArrowLeft:[65,0],ArrowRight:[-65,0],ArrowUp:[0,65],ArrowDown:[0,-65]};
  if (arrows[e.key]) {
    e.preventDefault();
    resetGesture();
    camera = panCamera(camera,...arrows[e.key],size.width,size.height);
    storeMotion(e.repeat);
    paint();
  }
  else if (e.key==='+' || e.key==='=') {e.preventDefault();zoom(1.4,undefined,undefined,e.repeat);}
  else if (e.key==='-') {e.preventDefault();zoom(1/1.4,undefined,undefined,e.repeat);}
  else if (e.key==='0' || e.key==='Home') {e.preventDefault();choose(null);}
});
function expandMap(on) {
  resetGesture();
  document.body.classList.toggle('map-expanded',on);
  expand.setAttribute('aria-expanded',String(on));
  expand.querySelector('.expand-label').textContent = on?'Close':'Expand';
  expand.title = on?'Exit expanded map':'Expand map';
  expand.setAttribute('aria-label',expand.title);
  expand.querySelector('use').setAttribute('href',on?'#shrink':'#expand');
}
expand.onclick = () => expandMap(!document.body.classList.contains('map-expanded'));
document.addEventListener('keydown',e => {
  if (e.key!=='Escape' || e.defaultPrevented) return;
  if (menu.open) { menu.open=false; menu.querySelector('summary').focus(); }
  else if (document.body.classList.contains('map-expanded')) { expandMap(false); expand.focus(); }
  else if (selected && e.target!==picker) choose(null,{focus:true});
});
document.addEventListener('click',e => { if (!menu.contains(e.target)) menu.open = false; });
document.addEventListener('focusin',e => { if (!menu.contains(e.target)) menu.open = false; });
$('.skip').onclick = e => { e.preventDefault(); $('#gazetteer').focus(); };

document.documentElement.classList.add('enhanced');
$('.map-controls').hidden = false;
measureNames();
measure();
restoreSelection(history.state);
saveHistory();
new ResizeObserver(measure).observe(viewport);
document.fonts.ready.then(() => { measureNames(); paint(); });
