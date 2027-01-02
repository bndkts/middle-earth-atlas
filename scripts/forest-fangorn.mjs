// Fangorn: one old, tangled roof of huge crowns; see docs/woodland-art-direction.md.
import {at,clamp,hash,near,noise,shape} from './canopy.mjs';
// ---------- drawing: coarse masses of leaves, flat below, with scallops of uneven size ----------
function mass(x,y,rx,ry,n,seed){
  const ring=Array.from({length:121},(_,i)=>[x+Math.cos(i*Math.PI/60)*rx,y+Math.sin(i*Math.PI/60)*ry*(i<60?.8:1)]),far=[0];
  for(let i=1;i<121;i++)far.push(far[i-1]+Math.hypot(ring[i][0]-ring[i-1][0],ring[i][1]-ring[i-1][1]));
  const knot=Array.from({length:n},(_,i)=>ring[far.findIndex(d=>d>=(i+hash(seed,n,i)*.6)/n*far[120])]); // clockwise from the right
  const arcs=knot.map((p,i)=>{const q=knot[(i+1)%n],w=q[0]-p[0],h=q[1]-p[1],k=.55+hash(seed,n,i+30)*.25;return{p,q,c:[p[0]+w/2+h*k,p[1]+h/2-w*k]}});
  const run=(a,b,...inner)=>{const s=Array.from({length:b-a},(_,i)=>arcs[(a+i+n)%n]);
    return`M${at(s[0].p)}`+s.map(o=>`Q${at(o.c)} ${at(o.q)}`).join('')+inner.map(([u,v,e,f])=>`Q${at([x+u*rx,y+v*ry])} ${at([x+e*rx,y+f*ry])}`).join('')+'Z'};
  const wide=n>10; // a great crown needs more folds
  return{line:run(0,n),shade:run(n>7?-1:0,Math.round(n*.4),...wide?[[-.4,.6,-.28,.3],[.05,.6,.15,.2],[.45,.45,.5,.02]]:[[-.3,.6,-.1,.25],[.35,.5,.5,0]]),
    lit:run(Math.round(n*.52),Math.round(n*.78),...wide?[[.3,-.55,0,-.55],[.05,-.15,-.35,-.28],[-.4,.15,-.75,0]]:[[.2,-.4,-.2,-.4],[-.3,.05,-.72,-.02]])};
}
const beard=([x,y,l])=>`M${at([x,y])}q${at([-.3,l*.5])} ${at([.1,l])}q${at([.3,-l*.2])} ${at([.3,-l*.5])}l${at([.3,l*.2])} ${at([.1,-l*.5])}Z`; // trailing lichen, ragged at the hem
const all=(list,k)=>list.map(o=>o[k]).join('');
// Repeated letters are left out, which saves a tenth.
const part=(cls,d)=>shape(cls,d).replace(/(?<=([ql])[-.\d ]*)\1(-?)/g,(m,c,minus)=>minus||' ').replace(/(\.\d) (?=\.)/g,'$1');
// An ancient tree: gloom under the boughs, the twisted stem with its roots, then pads of leaves with gaps between them.
const elder=(gloom,stem,hollow,pads,beards,marks)=>part('cng',gloom)+part('cnw',stem)+part('cnc',all(pads,'line'))+part('cns',hollow+all(pads,'shade'))
  +part('cnl',all(pads,'lit')+beards.map(beard).join(''))+part('cnt',marks);
export const symbols=[
  ['mkf0',elder('M-8-7Q-4-2.4 0-4.6Q5-2.8 8-7.4ZM-5 .2Q1-1.3 7 0Q4 1.6-1 1.3Z',
    'M-4.8 .7Q-2.8 .2-2.2-1.4Q-1.4-3.2-2.4-4.6Q-3.6-5.6-6-5.8L-5.9-6.9Q-3.4-7-1.9-6Q-1.4-7.8-2.6-9.6L-1.4-9.8Q.2-8.2 .5-6.6Q2-8.3 4.6-8.4L4.8-7.3Q2.6-6.8 1.9-5Q1.2-3.2 2.4-1.5Q3.4-.2 5.4 .5L2 0L.5 1.2L-.7 .1L-2.6 1.1Z',
    'M.8-6.6Q1.2-1.2 3.6 .2Q1.3-3 2.4-6.4Z',
    [mass(-1.5,-11.6,5,2.5,8,3),mass(-6.6,-7.5,3.1,1.7,6,5),mass(5.2,-8.7,3.8,2.1,7,7)],
    [[-8,-6.6,3.4],[3.6,-7.4,2.6],[6,-7.4,4]],
    'M-1.1-5Q-.2-3.2-1.2-1.2M.1-5.8Q.5-3.8-.2-1.8M.6-10.9l-.8 1M6.2-8.3l-.7 .9')],
  ['mkf1',elder('M-9-6.4Q-4-2.6 1-5.4Q5-3.6 8-5.4L4-9L-5-9ZM-4 .2Q2-1.2 6.6 0Q4 1.6-.6 1.2Z',
    'M-3.8 .9Q-1.7 .2-1.1-1.3Q.2-3-1-4.3Q-2.6-5.4-5.4-5.6L-5.2-6.8Q-2-6.8 0-5.6Q.9-7.4 .4-9.6L1.6-9.9Q2.4-8 2-6.4Q3.6-7.4 4.2-9.6L3.6-12L4.9-10.6L6.6-13L5.8-9.6Q4.8-7 3.2-5.6L6.4-5.8L6.5-4.8Q3.6-4.6 2.6-3.4Q2.2-2 3.2-.9Q4.4 .2 6 .6L2 .1L.8 1.1L-.2 .2L-2 1.2Z',
    'M1.2-5.6Q.6-1 4 .4Q1.8-2 3.4-4.8Z',
    [mass(-5.8,-8.4,4.7,2.5,8,12),mass(.8,-11.2,3.2,2.1,6,13),mass(6.8,-5.7,2.6,1.5,6,17)],
    [[-8.6,-7,2.8],[-6.4,-7,4.2],[6.4,-5,3]],
    'M-.3-4.6Q.9-3-.2-1.2M1-5.2Q1.4-3.6 .8-2M-3.9-7.8l-.8 1M2-10.8l-.7 .9')],
  ['mkf2',(([a,b,g,f])=>part('cnc',a.line+b.line)+part('cng',g.line)+part('cnc',f.line)+part('cns',f.shade+b.shade)+part('cnl',a.lit+b.lit+f.lit+beard([2.2,-4.6,3.4]))
    +part('cnt','M1.6-7.2q1.3-.9 2.2 .2M-2.6-5l-.9 1.1M5.4-6.6l-.9 1.2M5.8-4.8l-1 1.3M-5-9.4l-.8 1'))
    ([mass(-4.6,-9.6,4,3.2,7,19),mass(4.8,-9,3.8,3.1,7,23),mass(.5,-5.6,7.2,5.3,8,31),mass(0,-5.6,6.5,4.8,11,29)])],
  ['mkf3','<ellipse class="trs" cx="1" cy=".3" rx="2.4" ry=".6"/>'+part('tr-birch','M-.7 .2Q-.4-3.4-.3-5.6L-2.2-7.6L-.1-6.6L1.3-11L.9-6.2L2.9-7.6L1-4.8Q.5-2.6 .8 .2Z')
    +(p=>['line','shade','lit'].map((k,i)=>part(['cnc','cns','cnl'][i],all(p,k))).join(''))([mass(1,-10.9,2.9,2.5,7,37),mass(-2.4,-7.9,1.9,1.4,5,41),mass(3.6,-7.2,1.6,1.2,5,43)])
    +part('cnt','M-.5-1l.8 0M0-2.4l.6 0M-.4-3.8l.5 0M-3.1-6.6l0 1.5M2.1-8.7l0 1.3')],
];

// ---------- planting ----------
// Old trees with their feet in the open show stem and roots; nothing may grow in front of them.
const ELDERS=[[1296.9,1296.4],[1319.6,1316.4],[1298.1,1323.1],[1309.2,1348],[1272.8,1342.7],[1334.8,1369.4],[1361.7,1359.9],[1258.2,1372.1],
  [1304.7,1399.4],[1251.6,1395.9],[1333.3,1396.2],[1373.7,1334.2],[1319.5,1407.9]];
const BIRCHES=new Set([1291.2,1285.1,1300.2]); // three silver birches stand in Derndingle, as in the book
const DELL=[1290,1364];
// Little peaks, hills and springs that wide crowns would hide: foot and scale.
const LOW=[[1271.8,1310.3,.3],[1258.9,1318.3,.5],[1270.3,1320.1,.3],[1269.2,1338.7,.2],[1257,1342.5,.2],[1273.8,1351,.3],[1249.1,1343.2,.4],[1244.1,1328,.7],[1247.1,1314.5,.8],
  [1245.7,1303.1,.8],[1292.3,1292.4,.2],[1290.7,1304.1,.2],[1281.3,1352.3,.2],[1270,1373,.3],[1290,1367,.9]];
const swell=(x,y)=>noise(x,y,38,40)+.5*noise(x,y,17,41);
const tone=(x,y,lift,m)=>{
  const depth=clamp((m.depth(x,y)-4)/40,0,1),slope=clamp((swell(x-6,y-7)-swell(x+6,y+7))*1.5,-1,1),r=Math.hypot(x-DELL[0],y-4-DELL[1]);
  const hedge=Math.exp(-((r-17)**2)/40),clear=BIRCHES.has(x)?4:ELDERS.some(e=>e[0]===x)?.8:0;
  const v=.8+2*depth-slope*1.8+1.5*hedge-clear-2.2*near(x,y,1350,1342,21)-clamp((1306-y)/18,0,1)+(hash(x,y,5)-.5)*.9-lift;
  return(noise(x,y,44,43)+hedge+(hash(x,y,6)-.5)*.6>.1?'b':'a')+clamp(Math.round(v),0,5);
};
const pick=(x,y,m)=>{
  const k=hash(x,y,2),i=ELDERS.findIndex(e=>e[0]===x&&e[1]===y);
  if(i>=0)return i%2?'mkf1':'mkf0';
  if(BIRCHES.has(x))return'mkf3';
  if(m.wet(x,y-6)<9||LOW.some(([a,b,s])=>Math.abs(x-a)<8+9*s&&y>b-20*s&&y<b+13)||!m.within(x,y-4))return k<.35?'mk0':k<.55?'mk1':'mk2';
  return k<.6||x>1274&&x<1292&&y<1332?'mkf2':k<.8?'mk2':'mk0';
};
const kinds=(x,y,big)=>big?hash(x,y,14)<.6?['cn6','cn1','cn0']:['cn0','cn1','cn6']:['cn2','cn5'];
const scrub=r=>({cn5:[[{x:0,y:-2,rx:r}],[{x:-r,y:-2,rx:r*.6},{x:r,y:-2,rx:r*.6}]]}); // scrub claims more ground than it covers: hardly any young growth
const thin=(x,y,lift,m)=>{
  const v=.2+2.5*clamp((y-1195)/95,0,1)+.9*noise(x,y,24,44)+(hash(x,y,5)-.5)-lift;
  return(noise(x,y,30,45)-clamp((y-1262)/15,0,1)>0?'b':'a')+clamp(Math.round(v),0,5);
};
const birchwood=(x,y)=>{const k=hash(x,y,2),south=clamp((y-1200)/90,0,1);return x===1266.2?'mk0':k<.62-.45*south?'mkf3':k<.82-.35*south?'mk1':k<1.05-.5*south?'mk0':'mkf2'};
const flank=(x,y)=>x<1262&&y<1362?'b3':y>1274&&y<1302&&x<1318?'a3':'a'+Math.floor(hash(x,y,24)*2.6); // scrub sinks into the shade of the mountains and where both woods meet
export const forests=[{
  id:'woodland-fangorn',mark:'fang',fringe:'fringe-old',wash:/class="fwash f-deep(?: fang)?" d="(M1243\.3,[^"]+)"/,
  limit:130,tone,pick,kinds,clumps:scrub(4.4),hem:flank,size:id=>id==='cn2'?[.55,.5]:id==='cn5'?[.8,.4]:[1,.45],eaves:{mkf0:'mkf0',mkf1:'mkf1',mkf2:'mk7',mk0:'mk6',mk1:'mk6',mk2:'mk7'},rim:['mk7','mk6'],heart:[1280,1314],
  open:[[...DELL,10,7,7],[1291,1355,4,4,3],[1355,1345],[1270,1370],...ELDERS.map(([x,y])=>[x,y-2,3,2,3])],
},{
  // The thin wood under the mountains between Fangorn and Lothlórien.
  id:'woodland-celebrant',mark:'celb',wash:/class="fwash f-sparse(?: celb)?" d="(M1248\.8,[^"]+)"/,
  limit:35,tone:thin,pick:birchwood,kinds,clumps:scrub(8.5),spacing:7,hem:flank,eaves:{mkf3:'mkf3',mkf2:'mk7',mk0:'mk6',mk1:'mk6'},rim:['mk6','mkf3'],open:[[1294.7,1199.4,6,9,7],[1298,1206.7,7,6,7]],
}];
