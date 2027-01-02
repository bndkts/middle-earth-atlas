// The closed roof of Mirkwood, drawn from fixed seeds; see docs/woodland-art-direction.md.
// The older trees and the forest boundary never move.
import {CLUMPS,TREES,canopy,clamp,hash,near,noise,plant,shape,tree,uses} from './canopy.mjs';
export const LIMIT=890; // new glyphs, roof and rim together

const SYMBOLS=[...Object.entries(CLUMPS).map(([id,o])=>[id,canopy(o)]),...Object.entries(TREES).map(([id,o])=>[id,tree(o)]),
  ['mk5','<ellipse class="trs" cx="1" cy=".3" rx="2" ry=".6"/>'+shape('cnw','M-.8 .1Q0-2-.5-4.2L-2.6-6.2-2.8-8-2.2-6.6-1.6-6-1.8-7.6-.6-5.2-.2-7.4-1-9.8.2-8 .6-10.4.7-7.4.5-5.4 2-7.2 2.2-8.6 2.4-7 3.6-7.8 1.9-5.9.8-4Q.4-2 .9.1L1.5.4 0 .2-1 .4Z')
    +shape('cnt','M0-1.2Q.3-2.6 0-4M.2-5.6L.2-7.2')]].map(([id,art])=>` <g id="${id}">${art}</g>\n`).join('');

// The Necromancer's shadow on the ground of his clearing, under the trees.
const GLOOM=' <radialGradient id="mirk-gloom"><stop stop-color="#1d2620" stop-opacity=".6"/><stop offset=".5" stop-color="#1d2620" stop-opacity=".34"/><stop offset="1" stop-color="#1d2620" stop-opacity="0"/></radialGradient>\n';

// Shade of the roof: a warm light rim, uneven swells lit from the upper left, a gloomy heart that deepens towards Dol Guldur.
const swell=(x,y)=>noise(x,y,41,20)+.62*noise(x,y,19,21);
const tone=(x,y,lift,m)=>{
  const depth=clamp((m.depth(x,y)-5)/58,0,1),slope=clamp((swell(x-5,y-6)-swell(x+5,y+6))*1.5,-1,1),gloom=near(x,y,1438,1060,108),realm=near(x,y,1545,690,75);
  const v=.35+2.3*depth+3.1*gloom*(.4+.6*depth)+1.9*near(x,y,1440,1082,42)-1.9*realm-slope*1.7*(1-.6*gloom)+.7*noise(x,y,58,22)+(hash(x,y,5)-.5)*1.1-lift;
  const cool=Math.sin(x/41+2)+Math.sin(y/53+x/90)+(hash(x,y,6)-.5)*.9+2.4*realm-1.5*gloom-1.6*(1-depth)*(1-realm);
  return(cool>.45?'b':'a')+clamp(Math.round(v),0,5);
};
const spruce=(x,y)=>clamp(.36-(y-760)/420,.06,.5)+.5*near(x,y,1540,690,85);
const pick=(x,y,m)=>{
  const h=hash(x,y,1),k=hash(x,y,2);
  if(near(x,y,1440,1082,30)>k*1.3+.1)return'mk5';
  if(m.wet(x,y-5)<6||h<.8&&!m.within(x,y)&&m.depth(x,y)>8)return k<.4?'mk3':'mk4'; // narrow at the water, spruces out in the open
  return h<spruce(x,y)?(k<.6?'mk3':'mk4'):y<800?(k<.45?'mk1':k<.8?'mk0':'mk2'):(k<.42?'mk2':k<.8?'mk0':'mk1');
};
const BIG=['cn0','cn6','cn1','cn7'];
const kinds=(x,y,big)=>{
  if(hash(x,y,13)<spruce(x,y)*.75)return big?['cn3']:['cn4','cn5'];
  if(!big)return hash(x,y,19)<.5?['cn2']:['cn2','cn5'];
  const i=Math.floor(hash(x,y,14)*4);return[...BIG.slice(i),...BIG.slice(0,i)];
};
const PROFILE={
  wash:/class="fwash f-dark[^"]*" d="([^"]+)"/,box:[1290,580,1615,1110],limit:LIMIT,tone,pick,kinds,heart:[1438,1040],
  size:id=>id==='cn3'||id==='cn4'?[.86,.36]:[.8,.48],
  open:[[1306,826],[1545,690],[1520,980],[1480,1050],[1510,725]],
  flanks:false,
  ground:[['mirk-gloom',1432,1002,90],['mirk-gloom',1440,1062,54]],
};

export function mirkwood(html){
  html=html.replace(/^ <radialGradient id="mirk-gloom">.*\n/m,'').replace(/^ <g id="(?:cn|mk)\d">.*\n/gm,'').replace(/^ <g id="ms0">/m,m=>GLOOM+SYMBOLS+m);
  // The hand-set pines along the eaves join the sorted trees, or they would stand on top of the roof.
  let pines=[],wood;
  html=html.replace(/<g class="fringe-pine"[^>]*>\n([\s\S]*?)<\/g>\n/,(m,list)=>{pines=uses(list).map(o=>({...o,cls:'fr'}));return''});
  html=html.replace(/^(<g id="woodland-mirkwood"[^>]*>)(.*)(<\/g>)$/m,(m,a,s,z)=>{
    wood=plant(html,[...uses(s).filter(o=>!/^cn/.test(o.id)&&!/\brim\b/.test(o.cls)),...pines],PROFILE);
    return a+wood.trees+z;
  });
  if(!wood)throw new Error('Missing the trees of Mirkwood');
  // Single trees make the edge now: no cast shadow, inner pools or drawn outline around the wash.
  return html.replace(/(<g class="forests">\n)(?:<path class="fshadow".*\n)?<path class="fwash f-dark(?: mirk)?"(.*\n)(?:<\w+ class="(?:mirk-\w+|fwash2)".*\n)*/,
    (m,g,d)=>`${g}<path class="fwash f-dark mirk"${d}${wood.ground}`).replace(/<path class="fcanopy" d="M1313,611Q.*\n/,'');
}
