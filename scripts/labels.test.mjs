import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
function run(expression){
  const context=vm.createContext({selected:{id:'chosen'}});
  const start=source.indexOf('function markerPriority(');
  assert.ok(start>=0,'A shared marker priority policy is required');
  vm.runInContext(source.slice(start,source.indexOf('function lodPass(',start)),context);
  return vm.runInContext(expression,context);
}
test('selected minor places precede stable major places, even in quick layout',()=>{
  assert.ok(run("markerPriority({p:{id:'chosen',t:'house'},k:4},true) < markerPriority({p:{id:'city',t:'city'},k:1,was:true},true)"));
});
test('settled town labels precede regions at the same detail rank',()=>{
  assert.ok(run("markerPriority({p:{id:'town',t:'town'},k:2},false) < markerPriority({p:{id:'region',t:'region',_area:true},k:2},false)"));
});
test('even major region lettering yields to a selected marker or major city',()=>{
  assert.equal(run('labelYieldsToMarker({major:true,size:40},{k:4,selected:true})'),true);
  assert.equal(run('labelYieldsToMarker({major:true,size:40},{k:1})'),true);
  assert.equal(run('labelYieldsToMarker({major:true,size:40},{k:3})'),false);
  assert.equal(run('labelYieldsToMarker({size:12},{k:2})'),true);
});
test('lettering hidden by a city no longer blocks a distant town in the same layout pass',()=>{
  const classes=()=>{const values=new Set();return {add:n=>values.add(n),remove:n=>values.delete(n),toggle:(n,on)=>on?values.add(n):values.delete(n),contains:n=>values.has(n)};};
  const marker=(id,x,k,t)=>({p:{id,x,y:100,k,t},w:35,el:{classList:classes()}});
  const city=marker('city',20,1,'city'),town=marker('town',180,2,'town');
  const label={on:true,major:true,size:40,boxes:[[0,95,60,105],[100,95,250,105]],el:{classList:classes()}};
  const context=vm.createContext({selected:null,activeCat:null,tlOn:false,gesturing:false,updateDetails(){},V:{s:1,tx:0,ty:0},viewport:{width:1200,height:800},MK:[city,town],RANK_MIN:{1:0,2:.65},LBL:[label],LBL_MEASURED:true,EV:[],placeMarkers(){},placeVisibleInTime:()=>true});
  vm.runInContext(source.slice(source.indexOf('function markerPriority('),source.indexOf('// Blink keeps')),context);
  vm.runInContext('lodPass(false)',context);
  assert.equal(label.el.classList.contains('hid'),true);
  assert.equal(town.el.classList.contains('off'),false,'Invisible region lettering must release every glyph obstacle immediately');
  assert.equal(town.shown,true);
});
const page=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/map.css',import.meta.url),'utf8');
const lettering=[...page.matchAll(/<text class="(ml [^"]*)"([^>]*)>(?:<textPath href="#([^"]+)"[^>]*>)?([^<]+)/g)].map(([,cls,attrs,path,name])=>({cls,path,name,min:+attrs.match(/data-zmin="([^"]+)"/)[1],max:+attrs.match(/data-zmax="([^"]+)"/)[1]}));
const GREAT=['ERIADOR','RHOVANION','GONDOR','ROHAN','MORDOR','HARAD','RHÛN','FORODWAITH','LINDON'];
test('great region names stay from the widest view until their districts take over, never twice',()=>{
  for(const name of GREAT){
    const seats=lettering.filter(l=>l.name===name&&/\bml-reg\b/.test(l.cls)).sort((a,b)=>a.min-b.min);
    assert.ok(seats.length,name);
    assert.equal(seats[0].min,0,`${name} must show in the widest view`);
    assert.equal(seats.at(-1).max,1.25,`${name} must outlast the start view of a large screen`);
    for(let i=1;i<seats.length;i++)assert.ok(seats[i].min>seats[i-1].max&&seats[i].min-seats[i-1].max<.001,`${name} is printed twice or missing between two seats`);
  }
  for(const name of ['LEBENNIN','LAMEDON','WESTFOLD','EASTFOLD','EASTEMNET','WESTEMNET','NURN','WILDERLAND','NEAR HARAD','FORLINDON','HARLINDON'])assert.equal(lettering.find(l=>l.name===name)?.min,1.25,`${name} crowds the great name of its land`);
});
test('great region names run over their land, not over the sea',()=>{
  const inside=([x,y],ring)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;}return hit;};
  const coast=[...page.match(/id="landp"[^>]* d="([^"]+)"/)[1].matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(([,x,y])=>[+x,+y]);
  for(const {name,path} of lettering.filter(l=>GREAT.includes(l.name)&&/\bml-reg\b/.test(l.cls))){
    const d=page.match(new RegExp(`id="${path}"[^>]* d="M([-\\d.]+),([-\\d.]+)Q([-\\d.]+),([-\\d.]+) ([-\\d.]+),([-\\d.]+)"`));
    assert.ok(d,`${name} needs one calm curve`);
    const [x0,y0,x1,y1,x2,y2]=d.slice(1).map(Number);
    for(let t=.1;t<.95;t+=.1)assert.ok(inside([(1-t)**2*x0+2*t*(1-t)*x1+t*t*x2,(1-t)**2*y0+2*t*(1-t)*y1+t*t*y2],coast),`${name} leaves the land`);
  }
});
test('names of past realms appear with the time slider, each in its own years',()=>{
  const years=vm.runInNewContext(`(${source.match(/const HIST = (\{.*?\});/)[1]})`);
  for(const {name} of lettering.filter(l=>/\bml-hist\b/.test(l.cls)))assert.ok(years[name],`${name} would block other names in every year`);
  assert.match(css,/\.tl-on \.ml-hist\{opacity:\.\d+\}/);
});
test('a place named by lettering is reached at a zoom that shows its name',()=>{
  const app=source;
  const at=vm.runInNewContext(app.slice(app.indexOf('function letteringZoom('),app.indexOf('function selectPlace('))+'\nletteringZoom');
  assert.equal(at([{zmin:.5,zmax:2}],1.2),1.2);
  assert.ok(at([{zmin:.5,zmax:2}],.45)>.5);
  assert.ok(at([{zmin:0,zmax:.345},{zmin:.3451,zmax:1.25},{zmin:1.25,zmax:3}],1.3)===1.3);
  assert.equal(at([{zmin:.5,zmax:2}],3),3,'never zooms out');
  assert.equal(at([],1.2),1.2);
});
