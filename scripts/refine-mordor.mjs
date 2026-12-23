// Deterministic art direction for Mordor; see docs/mordor-art-direction.md.
// Swaps symbols, classes and opacity of existing relief and draws the ash ground.
// It never moves, scales or removes a peak or hill.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

// Both sides of the Ephel Dúath and Ered Lithui, and everything they enclose.
export const REGION=[[1600,1440],[2130,1440],[2130,1580],[1960,1920],[1750,1945],[1640,1935],[1560,1790],[1560,1600],[1590,1540]];
// The open ground inside the fence, clear of its foothills.
const GROUND=[[1660,1545],[1760,1535],[1900,1545],[2010,1580],[2040,1650],[1985,1760],[1900,1830],[1760,1825],[1690,1790],[1660,1720],[1668,1640]];
const DOOM=[1700,1595];
// Ground dark enough that low relief has to darken with it.
const INNER=[[1640,1530],[1700,1515],[1900,1512],[1990,1540],[2010,1640],[1960,1800],[1880,1850],[1740,1845],[1680,1800],[1640,1740],[1632,1640]];
// Lettering, landmarks and water that the ground details leave clear: x0,y0,x1,y1.
const KEEP=[[1640,1622,1806,1650],[1850,1545,1965,1568],[1790,1772,1876,1798],[1764,1688,1902,1778],[1664,1548,1738,1604],[1728,1512,1764,1568],[1790,1755,1880,1822]];
const COUNT=92,BUCKET=300,LOW=.5; // foothills below this scale stay paler than the wall

export function inside([x,y],polygon){
  let hit=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [xi,yi]=polygon[i],[xj,yj]=polygon[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit;
  }
  return hit;
}
// Emyn Arnen's hills stand on the Ithilien side of the same strip.
const inMordor=(kind,x,y)=>inside([x,y],REGION)&&!(kind==='hl'&&x<1592);

function random(seed){ // mulberry32
  return()=>{
    seed=seed+0x6D2B79F5|0;
    let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return((t^t>>>14)>>>0)/4294967296;
  };
}

function restyle(html){
  // Neighbours already carry the symbols of refine-regions.mjs: a wider REGION takes them over.
  return html.replace(/<use href="#(pk|mp|mm|wm|gm|bm|hl|em)(\d)" transform="translate\(([\d.]+) ([\d.]+)\)([^"]*)"([^>]*)\/>/g,(tag,art,n,x,y,rest,attrs)=>{
    const kind=art==='em'?'hl':art;
    if(!inMordor(kind,+x,+y)){
      if(kind==='mp'||attrs.includes('rg-mordor'))throw new Error(`Styled for Mordor but outside REGION at ${x},${y}: restore the relief in index.html from git, then run --write again`);
      return tag;
    }
    const lod=(attrs.match(/class="([^"]*)"/)?.[1]||'').split(' ').filter(c=>c&&!c.startsWith('rg-'));
    const scale=+(rest.match(/scale\(([\d.]+)/)?.[1]??1);
    const low=kind!=='hl'&&scale<LOW;
    const region=['rg-mordor',low&&'rg-low',(low||kind==='hl')&&inside([+x,+y],INNER)&&'rg-ash'].filter(Boolean);
    const symbol=kind==='hl'?'hl'+n:'mp'+Math.round(+x*17+ +y*31)%4;
    return `<use href="#${symbol}" transform="translate(${x} ${y})${rest}" class="${[...lod,...region].join(' ')}"/>`;
  });
}

function ground(relief){
  const next=random(3019),placed=[],xs=GROUND.map(p=>p[0]),ys=GROUND.map(p=>p[1]);
  const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0;
  for(let tries=0;placed.length<COUNT&&tries<20000;tries++){
    const x=x0+next()*w,y=y0+next()*h,chance=next(),pick=next(),size=next(),turn=next();
    const d=Math.hypot(x-DOOM[0],y-DOOM[1]),heat=Math.exp(-((d/150)**2));
    if(!inside([x,y],GROUND)||KEEP.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]))continue;
    if(relief.some(p=>Math.hypot(x-p.x,y-p.y)<p.r))continue;
    // Dense and broken under the volcano, sparse in Lithlad, almost bare in Nurn.
    if(chance>heat+(y>1735?.07:.2))continue;
    if(placed.some(p=>Math.hypot(x-p.x,y-p.y)<11+(1-heat)*13))continue;
    const kind=d<72?[1,1,0,1,3,5][Math.floor(pick*6)]:heat>.42?[0,0,2,3,4,5][Math.floor(pick*6)]:y>1735?4:[0,2,3,4,4,5][Math.floor(pick*6)];
    const scale=.65+size*.55+heat*.25,crack=kind<2;
    if(crack&&placed.some(p=>p.kind<2&&Math.hypot(x-p.x,y-p.y)<9*(scale+p.scale)))continue;
    placed.push({x,y,kind,scale,flip:crack&&Math.floor(size*50)%2,turn:kind===3||kind===5?0:(turn-.5)*26});
  }
  const buckets=new Map();
  for(const p of placed.sort((a,b)=>a.y-b.y)){
    const key=`${Math.floor(p.x/BUCKET)},${Math.floor(p.y/BUCKET)}`;
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(`<use href="#ash${p.kind}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.turn.toFixed(1)}) scale(${p.flip?'-'+p.scale.toFixed(2)+' ':''}${p.scale.toFixed(2)})" class="d2"/>`);
  }
  return '<g class="ashland">'+[...buckets].sort(([a],[b])=>a<b?-1:1).map(([key,uses])=>`<g class="bk" data-b="${key}">${uses.join('')}</g>`).join('')+'</g>\n';
}

export function refine(before){
  const html=restyle(before).replace(/<g class="ashland">[^\n]*\n/,'');
  const relief=[...html.matchAll(/<use href="#(mp|hl)\d" transform="translate\(([\d.]+) ([\d.]+)\)[^>]*rg-mordor/g)].map(m=>({x:+m[2],y:+m[3],r:m[1]==='hl'?13:9}));
  if(!html.includes('<g class="hills">\n'))throw new Error('Missing hills layer');
  return html.replace('<g class="hills">\n',m=>m+ground(relief));
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const file=fileURLToPath(new URL('../index.html',import.meta.url));
  const before=readFileSync(file,'utf8'),after=refine(before);
  if(process.argv.includes('--write'))writeFileSync(file,after);
  else if(after!==before){console.error('Mordor needs regeneration: node scripts/refine-mordor.mjs --write');process.exitCode=1;}
  else console.log('Mordor profile is up to date.');
}
