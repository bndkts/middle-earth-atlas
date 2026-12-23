// Deterministic art direction for every range and hill country outside Mordor;
// see docs/regional-art-direction.md. Swaps symbols and classes of existing relief,
// shades the foot of each range and scatters ground details from fixed seeds.
// It never moves, scales or removes a peak or hill.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {inside,REGION as MORDOR} from './refine-mordor.mjs';

const LOW=.5,BUCKET=300; // peaks below this scale are foothills, quieter than the ridge
const box=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];

// First match wins. `art` is the symbol family; digits of the shared symbols carry over.
export const RANGES=[
  {id:'iron',art:'gm',area:box(1750,550,1920,700)},
  {id:'duir',art:'gm',area:box(1405,730,1520,830)},
  {id:'angmar',art:'mm',area:box(900,580,1046,745)},
  {id:'grey',art:'gm',area:box(1096,390,1730,640)},
  {id:'misty',art:'mm',area:box(1046,600,1330,1440)},
  {id:'white',art:'wm',area:box(930,1440,1530,1780)},
  {id:'blue',art:'bm',area:box(480,530,660,1130)},
];
export const HILLS=[
  {id:'shire',art:'hl',area:box(596,835,768,960)},
  {id:'downs',art:'hl',area:box(596,680,960,985)},
  {id:'moor',art:'hl',area:box(960,690,1180,880)},
  {id:'dun',art:'hl',area:box(1080,1180,1215,1290)},
  {id:'brown',art:'hl',area:box(1470,1240,1560,1310)},
  {id:'wold',art:'hl',area:box(1345,1290,1505,1350)}, // grass, not rock
  {id:'muil',art:'em',area:box(1345,1350,1505,1475)},
  {id:'green',art:'hl',area:box(1170,1650,1600,1780)},
  {id:'green',art:'hl',area:box(1420,1595,1500,1630)}, // the beacon hills
  {id:'duir',art:'hl',area:box(1420,1070,1460,1100)}, // Dol Guldur
  {id:'steppe',art:'hl',area:box(1840,755,1915,905)},
];
// Named mountains with a drawing of their own, by the anchor they already have.
export const SUMMITS={
  '1090 652':'gundabad','1226 1090':'caradhras','1246 1088':'celebdil','1236 1097':'fanuidhol',
  '1236 1360':'methedras','1255 1462':'thrihyrne','1330 1580':'irensaga','1300 1592':'starkhorn','1493 1642':'mindolluin',
};
// Peaks that stand right in front of something small take the low crest of their family.
const LOW_CREST={'1241.1 1120.3':2,'1248.5 1114.2':2}; // Mirrormere
// Ground details: symbols, area, how many, distance between them, scale range and tilt.
export const GROUND=[
  // Rohan: grass laid over by the west wind
  {symbols:['gd-grass0','gd-grass1'],area:[[1195,1428],[1290,1424],[1340,1432],[1345,1500],[1300,1535],[1262,1470],[1225,1470],[1190,1450]],count:15,gap:19,scale:[.8,1.15],tilt:4,seed:157},
  {symbols:['gd-grass0','gd-grass1'],area:[[1345,1425],[1378,1432],[1412,1470],[1470,1515],[1500,1552],[1440,1565],[1395,1575],[1360,1560],[1330,1535],[1350,1500]],count:17,gap:20,scale:[.8,1.15],tilt:4,seed:306},
  {symbols:['gd-grass2'],area:[[1205,1425],[1345,1425],[1420,1480],[1480,1550],[1400,1575],[1320,1535],[1250,1470]],count:5,gap:55,scale:[.9,1.3],tilt:5,seed:277},
  // Withered Heath
  {symbols:['gd-scar0','gd-burnt0','gd-burnt1','gd-burnt0'],area:[[1562,498],[1600,478],[1640,450],[1692,466],[1705,540],[1655,562],[1632,536],[1560,545]],count:14,gap:21,scale:[.7,1.05],tilt:6,seed:299},
  // Forodwaith and the Northern Waste
  {symbols:['gd-drift0','gd-drift1'],area:[[995,215],[1300,200],[1700,210],[1860,250],[1800,310],[1620,360],[1420,385],[1200,420],[1000,420]],count:19,gap:62,scale:[.9,1.5],tilt:3,seed:348},
  {symbols:['gd-wind0'],area:[[1000,195],[1500,185],[2050,195],[2150,330],[1850,430],[1250,430],[1000,440]],count:13,gap:95,scale:[.9,1.4],tilt:4,seed:56},
  // Brown Lands
  {symbols:['gd-stub0','gd-stub0','gd-stub1'],area:[[1425,1225],[1500,1205],[1600,1225],[1650,1290],[1625,1365],[1540,1395],[1490,1370],[1455,1320]],count:20,gap:24,scale:[.75,1.05],tilt:5,flip:true,seed:23},
  {symbols:['gd-rut0'],area:[[1440,1225],[1500,1210],[1600,1235],[1628,1300],[1605,1365],[1530,1385],[1470,1330]],count:8,gap:42,scale:[.8,1.2],tilt:9,flip:true,seed:92},
  // Dagorlad and the Noman-lands
  {symbols:['gd-stone0','gd-stone1','gd-stone2','gd-stone1'],area:[[1500,1400],[1600,1385],[1690,1400],[1720,1440],[1680,1462],[1640,1480],[1622,1520],[1606,1500],[1618,1462],[1580,1436],[1505,1436]],count:18,gap:22,scale:[.8,1.15],tilt:6,seed:137},
  {symbols:['gd-mound0'],area:[[1505,1395],[1620,1395],[1700,1420],[1690,1450],[1620,1470],[1590,1436],[1510,1432]],count:4,gap:45,scale:[.75,.95],tilt:3,seed:289},
  // Harad
  {symbols:['gd-sand0','gd-sand1'],area:[[1500,2090],[1560,1985],[1700,1955],[1950,1960],[2200,1975],[2330,2040],[2330,2120],[2100,2130],[1850,2130],[1550,2140]],count:32,gap:44,scale:[.85,1.4],tilt:7,flip:true,seed:348},
  {symbols:['gd-slab0'],area:[[1560,2040],[1700,1965],[1950,1975],[2200,1985],[2300,2060],[2100,2125],[1800,2130],[1560,2125]],count:9,gap:90,scale:[.7,1.05],tilt:3,seed:203},
  // Rhûn and Khand
  {symbols:['gd-feather0','gd-feather0','gd-feather1'],area:[[2045,1230],[2200,1225],[2330,1200],[2400,1260],[2380,1420],[2280,1530],[2130,1520],[2050,1430],[2030,1320]],count:25,gap:36,scale:[.75,1.15],tilt:4,flip:true,seed:370},
  {symbols:['gd-feather0','gd-feather1'],area:[[2080,1690],[2200,1700],[2270,1770],[2260,1870],[2130,1880],[2095,1800]],count:10,gap:32,scale:[.75,1.1],tilt:4,flip:true,seed:218},
  // Ettenmoors and Coldfells
  {symbols:['gd-boulder0','gd-heather0','gd-heather0'],area:[[945,705],[1000,695],[1070,705],[1110,740],[1115,800],[1090,850],[1050,850],[1010,825],[975,800],[950,760]],count:16,gap:20,scale:[.65,1],tilt:4,seed:297},
  // Feet of the Misty Mountains, west and east
  {symbols:['gd-scree0','gd-scree1'],area:[[1100,850],[1125,900],[1150,990],[1185,1080],[1200,1200],[1205,1330],[1180,1330],[1165,1200],[1140,1080],[1110,990],[1085,890]],count:14,gap:22,scale:[.8,1.15],tilt:5,seed:125},
  {symbols:['gd-scree0','gd-scree1'],area:[[1110,650],[1148,690],[1183,780],[1218,870],[1250,960],[1285,1040],[1296,1130],[1262,1130],[1240,1050],[1205,960],[1165,870],[1130,770],[1090,680]],count:9,gap:22,scale:[.8,1.15],tilt:5,seed:263},
  // Shire and Bree-land have their fields already
  {symbols:['gd-hedge0'],area:[[618,872],[640,850],[700,845],[770,858],[775,960],[740,992],[680,998],[638,982],[616,940]],count:4,gap:40,scale:[.6,.8],tilt:8,seed:1},
  {symbols:['gd-wall0'],area:[[800,852],[880,850],[880,872],[850,872],[815,905],[795,900]],count:2,gap:26,scale:[.6,.8],tilt:8,seed:3},
];

const FAMILIES='pk|mm|wm|gm|bm|hl|em',NAMES=Object.values(SUMMITS).join('|');
const USE=new RegExp(`<use href="#(?:(${FAMILIES})(\\d)|(pks|${NAMES}))" transform="translate\\(([\\d.]+) ([\\d.]+)\\)([^"]*)"([^>]*)/>`,'g');

function random(seed){ // mulberry32
  return()=>{
    seed=seed+0x6D2B79F5|0;
    let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return((t^t>>>14)>>>0)/4294967296;
  };
}
const find=(list,x,y)=>list.find(r=>inside([x,y],r.area));

function restyle(line,layer){
  return line.replace(USE,(tag,family,digit,summit,x,y,rest,attrs)=>{
    if(attrs.includes('rg-mordor'))return tag;
    const lod=(attrs.match(/class="([^"]*)"/)?.[1]||'').split(' ').filter(c=>c&&!c.startsWith('rg-'));
    const scale=+(rest.match(/scale\(([\d.]+)/)?.[1]??1);
    // Hills belong to a hill country first; the foothills around a peak belong to its range first.
    const order=layer==='peaks'?[RANGES]:layer==='fringe'?[RANGES,HILLS]:[HILLS,RANGES];
    const region=order.map(list=>find(list,+x,+y)).find(Boolean);
    if(!region)throw new Error(`${layer==='peaks'?'Peak':'Hill'} at ${x},${y} belongs to no region: `
      +(inside([+x,+y],MORDOR)?'run refine-mordor.mjs --write first':`add it to ${layer==='peaks'?'RANGES':'RANGES or HILLS'}`));
    const name=summit?SUMMITS[`${x} ${y}`]:null;
    if(summit&&!name)throw new Error(`Summit at ${x},${y} has no name in SUMMITS`);
    // Foothill bumps keep the shared hill drawings and take the colour of their range.
    const symbol=name||(family==='hl'||family==='em'?(region.art==='em'&&layer==='hillglyphs'?'em':'hl'):region.art)+(LOW_CREST[`${x} ${y}`]??digit);
    const classes=[...lod,'rg-'+region.id,layer==='peaks'&&scale<LOW&&'rg-low'].filter(Boolean);
    return `<use href="#${symbol}" transform="translate(${x} ${y})${rest}" class="${classes.join(' ')}"/>`;
  });
}

function parse(html){
  const out=[];
  for(const [,family,,,x,y,rest,attrs] of html.matchAll(USE))
    out.push({x:+x,y:+y,hill:family==='hl'||family==='em',scale:+(rest.match(/scale\(([\d.]+)/)?.[1]??1),region:attrs.match(/\brg-(?!low|ash)([a-z]+)/)?.[1]});
  return out;
}

// Soft shade under the main ridge: it hugs the tall peaks and falls to the lee, right-hand side.
const CELL=32;
function feet(relief){
  const painted=RANGES.map(({id})=>{
    const cells=new Map();
    for(const p of relief){
      if(p.region!==id||p.hill||p.scale<LOW)continue; // foothill bumps cast none
      const gx=Math.floor(p.x/CELL),gy=Math.floor(p.y/CELL),key=`${gx},${gy}`;
      const c=cells.get(key)||{gx,gy,x:0,y:0,s:0,n:0};
      c.x+=p.x*p.scale;c.y+=p.y*p.scale;c.s+=p.scale;c.n++;cells.set(key,c); // tall peaks pull the shade
    }
    // A cell counts with its neighbours; a single peak beside a ridge leaves no blot.
    const ridge=[...cells.values()].some(c=>c.n>1);
    const mass=c=>[-1,0,1].reduce((sum,i)=>sum+[-1,0,1].reduce((t,j)=>t+(cells.get(`${c.gx+i},${c.gy+j}`)?.s||0),0),0);
    const most=Math.max(...[...cells.values()].map(mass));
    return [...cells].sort(([a],[b])=>a<b?-1:1).map(([,c])=>{
      const weight=Math.min(1,(mass(c)/most-.1)/.5);
      if(weight<=0||ridge&&c.n<2)return '';
      const size=c.s/c.n;
      return `<ellipse cx="${(c.x/c.s+8+11*size).toFixed(0)}" cy="${(c.y/c.s).toFixed(0)}" rx="${(18+16*weight).toFixed(0)}" ry="${(17+15*weight).toFixed(0)}" fill="url(#wash-foot-${id})"/>`;
    }).join('');
  }).join('');
  return `<g class="feet" clip-path="url(#landclip)">${painted}</g>\n`;
}

const pairs=d=>[...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(m=>[+m[1],+m[2]]);
const paths=(html,test)=>[...html.matchAll(/<path\b[^>]*>/g)].map(m=>m[0]).filter(t=>test.test(t)).map(t=>pairs(t.match(/ d="([^"]+)"/)?.[1]||''));

// Everything the details must leave clear: water, roads, woods, places and lettering.
function obstacles(html,relief,places){
  const spots=relief.map(p=>[p.x,p.y-4*p.scale,5+9*p.scale]);
  for(const p of places)spots.push([p.x,p.y,11]);
  for(const line of paths(html,/class="[^"]*\b(rv|road|lfl|fcell|marshwash)\b/))for(const [x,y] of line)spots.push([x,y,9]);
  const grid=new Map(),size=40;
  for(const s of spots){
    const key=`${Math.floor(s[0]/size)},${Math.floor(s[1]/size)}`;
    if(!grid.has(key))grid.set(key,[]);
    grid.get(key).push(s);
  }
  const boxes=[...html.matchAll(/<text class="ml ml-(?:sub|mtn|reg)[^"]*"([^>]*)>([^<]+)</g)].flatMap(([,a,text])=>{
    const at=k=>+(a.match(new RegExp(`\\b${k}="(-?[\\d.]+)"`))?.[1]??NaN),x=at('x'),y=at('y'),size=at('font-size');
    if(!(size>0)||Number.isNaN(x)||a.includes('rotate'))return [];
    const half=text.length*size*.46;
    return [[x-half,y-size,x+half,y+size*.35]];
  });
  const woods=paths(html,/class="(fwash|lake)\b/).filter(p=>p.length>2);
  const land=pairs(html.match(/<path id="landp"[^>]* d="([^"]+)"/)[1]);
  return (x,y)=>{
    if(!inside([x,y],land)||boxes.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])||woods.some(w=>inside([x,y],w)))return true;
    const gx=Math.floor(x/size),gy=Math.floor(y/size);
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if((grid.get(`${gx+i},${gy+j}`)||[]).some(s=>Math.hypot(x-s[0],y-s[1])<s[2]))return true;
    return false;
  };
}

function ground(html,relief,places){
  const blocked=obstacles(html,relief,places),buckets=new Map();
  for(const {symbols,area,count,gap,scale:[small,large],tilt=0,flip=false,seed} of GROUND){
    const next=random(seed),placed=[],xs=area.map(p=>p[0]),ys=area.map(p=>p[1]);
    const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0;
    for(let tries=0;placed.length<count&&tries<count*60;tries++){
      const x=x0+next()*w,y=y0+next()*h,pick=next(),size=next(),turn=next();
      if(!inside([x,y],area)||blocked(x,y)||placed.some(p=>Math.hypot(x-p.x,y-p.y)<gap))continue;
      placed.push({x,y,id:symbols[Math.floor(pick*symbols.length)],scale:small+size*(large-small),turn:(turn-.5)*2*tilt,flip:flip&&Math.floor(size*50)%2});
    }
    for(const p of placed){
      p.x=+p.x.toFixed(1);p.y=+p.y.toFixed(1); // the bucket must match the written position
      const key=`${Math.floor(p.x/BUCKET)},${Math.floor(p.y/BUCKET)}`;
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push(p);
    }
  }
  return '<g class="wilds">'+[...buckets].sort(([a],[b])=>a<b?-1:1).map(([key,list])=>`<g class="bk" data-b="${key}">${list.sort((a,b)=>a.y-b.y).map(p=>
    `<use href="#${p.id}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})${p.turn?` rotate(${p.turn.toFixed(1)})`:''} scale(${p.flip?'-'+p.scale.toFixed(2)+' ':''}${p.scale.toFixed(2)})" class="d2"/>`).join('')}</g>`).join('')+'</g>\n';
}

export function refine(before,places){
  let html=before.replace(/<g class="(?:wilds|feet)"[^\n]*\n/g,'').split('\n').map(line=>{
    const layer=line.match(/^<g class="(hillglyphs|fringe|peaks)">/)?.[1];
    return layer?restyle(line,layer):line;
  }).join('\n');
  const relief=parse(html);
  for(const anchor of ['<g class="lakes">\n','<g class="hillglyphs">'])if(!html.includes(anchor))throw new Error('Missing layer '+anchor.trim());
  html=html.replace('<g class="lakes">\n',m=>feet(relief)+m);
  return html.replace('<g class="hillglyphs">',m=>ground(html,relief,places)+m);
}

export function readPlaces(){
  const context={window:{}};
  vm.runInNewContext(readFileSync(new URL('../src/data.js',import.meta.url),'utf8'),context);
  return context.window.ATLAS_DATA.places;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const file=fileURLToPath(new URL('../index.html',import.meta.url));
  const before=readFileSync(file,'utf8'),after=refine(before,readPlaces());
  if(process.argv.includes('--write'))writeFileSync(file,after);
  else if(after!==before){console.error('Regions need regeneration: node scripts/refine-regions.mjs --write');process.exitCode=1;}
  else console.log('Regional profiles are up to date.');
}
