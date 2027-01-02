// The small woods: what Mirkwood has in depth they have in character; see docs/woodland-art-direction.md.
import {clamp,hash,noise,uses} from './canopy.mjs';
// dark: tone of the heart, rise: how fast it darkens, spruce: share of spruces, old: share of bent old trees,
// cool: share of blue-green, air: share of spots for clumps that stay open
const grove=(name,start,limit,{dark=2,rise=14,spruce=0,old=.2,cool=.4,air=0,open=[],...more}={})=>{
  const swell=(x,y)=>noise(x,y,22,80)+.6*noise(x,y,11,81);
  const pick=(x,y,m)=>{const h=hash(x,y,1),k=hash(x,y,2);return m.steep(x,y)?'mk4':h<spruce?(k<.55?'mk3':'mk4'):h<spruce+(1-spruce)*old?'mk2':k<.55?'mk0':'mk1'};
  return{
    id:'woodland-'+name,mark:'grove',wash:new RegExp(`class="fwash f-\\w+(?: grove)?(?: ithil)?" d="(M${start.replace('.','\\.')},[^"]+)"`),
    limit,pick,open,roads:'road road-(?:old|path|main|dark)',spacing:5,
    tone:(x,y,lift,m)=>{
      const depth=clamp((m.depth(x,y)-2)/rise,0,1),slope=clamp((swell(x-4,y-5)-swell(x+4,y+5))*1.4,-1,1);
      return(hash(x,y,6)<cool?'b':'a')+clamp(Math.round(dark-1.4+1.6*depth-slope+(hash(x,y,5)-.5)-lift),0,5);
    },
    kinds:(x,y,big)=>{
      if(noise(x,y,26,82)*.5+.5<air)return[];
      if(hash(x,y,13)<spruce)return big?['cn3','cn4']:['cn4'];
      return big?(hash(x,y,14)<.5?['cn1','cn2']:['cn6','cn2']):['cn2','cn5'];
    },
    hem:(x,y)=>(hash(x,y,25)<cool?'b':'a')+clamp(Math.round(dark-1+hash(x,y,24)),0,5),
    ...more,
  };
};
export const symbols=[];
export const forests=[
  grove('old-forest','780.0',16,{dark:3.6,old:.7,cool:.75,open:[[786,924,7,9,3],[799,908,6,7,3],[779,916,3,2,2],[771,918,4,2,2],[773,914,1,2,2],[770,905,1,2,2],[776,945]]}),
  grove('chetwood','828.9',7,{open:[[828,890]]}),
  grove('trollshaws','1019.8',20,{dark:2.7,spruce:.25,old:.3,cool:.5,open:[[1045,860]]}),
  grove('druadan','1439.4',14,{dark:3,spruce:.6,old:.5,cool:.6,open:[[1470,1615],[1455,1612]]}),
  grove('firien','1396.1',8,{dark:2.6,old:.4,open:[[1411,1602]]}),
  grove('ithilien','1548.1',70,{dark:1.3,spruce:.12,old:.45,cool:.25,air:.3,mark:'grove ithil',spacing:13,sparse:11,open:[[1571,1600],[1578,1652],[1579.5,1775.7,6,9,1]]}),
  grove('bindbole','688.8',6,{dark:1.8}),
  grove('woody-end','732.2',6,{dark:1.8,open:[[746,933],[733,928],[760,932,2,2,2]]}),
  grove('lossarnach','1455.1',14,{dark:1.2,old:.1,cool:.3,sparse:10,open:[[1462,1695],[1465,1680]]}),
  grove('grey-wood','1496.0',7,{dark:2.2,cool:.8,open:[[1518,1609],[1528,1600]]}),
  grove('carrock','1223.0',14,{dark:1.8,old:.35,open:[[1235,850],[1230,862],[1222,850],[1237,862,2,2,2]]}),
  grove('eregion','1126.4',30,{dark:2.6,old:.15,cool:.85,open:[[1140,1075]]}),
];

// Trees outside the woods, in copses and orchards, only take the drawing and the inks of the others.
export function copses(html){
  const tree=(o,orchard)=>{
    const k=hash(o.x,o.y,2),id=orchard?(k<.5?'mk0':'mk6'):k<.34?'mk0':k<.6?'mk1':k<.78?'mk2':k<.92?'mk6':'mk4';
    const cls=(hash(o.x,o.y,6)<.35?'b':'a')+(1+Math.floor(hash(o.x,o.y,5)*2));
    return`<use href="#${id}" transform="translate(${o.x} ${o.y})${o.a==='0'?'':` rotate(${o.a})`} scale(${o.s})" class="${cls}"/>`;
  };
  const south=list=>uses(list).sort((p,q)=>p.y-q.y||p.x-q.x);
  return html
    .replace(/^<g(?: id="woodland-copses")? (class="trees f-std d2".*)$/m,(m,line)=>'<g id="woodland-copses" '+line.replace(/(<g class="bk"[^>]*>)(.*?)<\/g>/g,(b,open,list)=>open+south(list).map(o=>tree(o)).join('')+'</g>'))
    .replace(/(<g class="fringe-orchard"[^>]*>\n)([\s\S]*?)(<\/g>\n)/,(m,open,list,end)=>open+south(list).map(o=>` ${tree(o,true)}\n`).join('')+end);
}
