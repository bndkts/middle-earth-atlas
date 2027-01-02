// Lindon: airy Elvish woods between the Blue Mountains and the sea; see docs/woodland-art-direction.md.
// Forlindon is a birch wood along one winding glade, Harlindon a sunnier park of beeches. Both are low and
// sea-green in the west wind, and fuller towards the mountains.
import {DEG,at,c,clamp,hash,noise,shape} from './canopy.mjs';

// ---------- drawing: birches on pale stems, thickets, flowers in the grass ----------
// An outline through the given points, clockwise, every step bulging outwards.
function leaves(v){
  const n=v.length/2,p=i=>[v[i%n*2],v[i%n*2+1]];
  return`M${at(p(0))}`+Array.from({length:n},(_,i)=>{
    const [x,y]=p(i),[X,Y]=p(i+1),k=.34+.1*Math.sin(i*2.4);
    return`Q${at([(x+X)/2+(Y-y)*k,(y+Y)/2-(X-x)*k])} ${at([X,Y])}`;
  }).join('')+'Z';
}
const stem=(x,y,h,lean=.3,w=.36)=>`M${at([x-w,y])}L${at([x+lean-.1,y-h])} ${at([x+lean+.1,y-h])} ${at([x+w,y])}Z`;
// An egg of leaves in few, large scallops: a light in the upper left, a scalloped shade to the lower right.
function egg({x,y,w,h,turn,n=8}){
  const p=(a,k)=>{const s=Math.sin(a*DEG);return[x+Math.cos(a*DEG)*w*k*(1+.12*s),y+s*h*k]},a=i=>turn+i*360/n;
  const q=i=>`Q${at(p(a(i+.5),1.25+.09*Math.sin(i*2.3+turn)))} ${at(p(a(i+1),.95+.05*Math.sin(i*1.9+turn)))}`,start=i=>at(p(a(i),.95+.05*Math.sin((i-1)*1.9+turn)));
  return{
    line:`M${start(0)}`+Array.from({length:n},(_,i)=>q(i)).join('')+'Z',
    shade:`M${start(-1)}`+[-1,0,1,2].map(q).join('')+`Q${at(p(turn+95,.62))} ${at(p(turn+55,.66))}Q${at(p(turn+20,.34))} ${at(p(turn-6,.62))}Z`,
    lit:`M${at(p(-196,.8))}Q${at(p(-165,1.05))} ${at(p(-142,.85))}Q${at(p(-118,1.1))} ${at(p(-88,.82))}Q${at(p(-112,.5))} ${at(p(-140,.55))}Q${at(p(-168,.32))} ${at(p(-196,.8))}Z`,
  };
}
const STAND=[{x:-4.4,y:-9.3,w:3.1,h:3.6,turn:12,n:7},{x:3.5,y:-10.7,w:3.3,h:4.1,turn:30},{x:-.5,y:-7.4,w:3.2,h:3.5,turn:3,n:7}];
const LONE=[{x:1.1,y:-10,w:2.9,h:3.9,turn:30},{x:-1.4,y:-7.2,w:2.4,h:2.6,turn:3}],boughs=(k,list)=>list.map(o=>egg(o)[k]).join('');
const ROW=shape('tr-birch',stem(-5,0,8,.4)+stem(-2,-.7,8,.5)+stem(.9,.3,6,-.6)+stem(4.2,-.2,8))+shape('cnc',boughs('line',STAND))+shape('cns',boughs('shade',STAND))+shape('cnl',boughs('lit',STAND))
  +shape('cnt','M-6-8l.8-.8M-.9-6l.8-.8M2.6-8.8l.8-.9');
// One birch: a tall head and a lower bough in front of it, never three in a clover leaf.
const BIRCH='<ellipse class="trs" cx="1" cy=".3" rx="2.4" ry=".6"/>'
  +shape('tr-birch',stem(0,.1,9,.9,.44)+'M0-3.2L-1.7-5.8.3-4ZM.3-3.8L2.7-6.4.5-4.7Z')+shape('cnc',boughs('line',LONE))+shape('cns',boughs('shade',LONE)+'M-.4-1.3l.5-.1-.1.3ZM0-2.5l.5-.1-.1.3Z')
  +shape('cnl',boughs('lit',LONE))+shape('cnt','M1.6-8.2l.8-.9M.6-10.4l.8-.9M-1.8-6.2l.8-.8M2.7-9.9l.6-.7');
// Thicket clipped by the sea wind: three low domes that rise to leeward.
const SHORN=shape('cnc',leaves([-6,.1,-6.9,-.9,-6.3,-2.2,-4.9,-2.7,-3.7,-2.2,-3.1,-3.4,-1.7,-4.1,-.3,-3.4,.7,-4.6,2.2,-5.4,3.9,-5.1,4.9,-4,6.2,-3.4,6.8,-1.9,6.1,-.3,4.4,.3,2.6,-.1,.9,.4,-1,0,-2.7,.4,-4.4,0]))
  +shape('cns','M-3.8-2.2Q-3.4-1-4.8-.6-5.8-.4-6 .1-5 .5-4.4 0-3.5.7-2.7.4-2.9-.9-3.8-2.2ZM-.4-3.4Q.3-1.8-.9-.9-1.9-.6-2.2.2-1.7.3-1 0 0 .6.9.4.7-2-.4-3.4ZM4.9-4Q5.6-2.4 4.3-1.5 2.8-1.2 2.4-.1 3.4.5 4.4.3 5.5.3 6.1-.3 6.6-1 6.8-1.9 6.5-3 4.9-4Z')
  +shape('cnl','M-6-1.2Q-5.7-2.3-4.5-2.2-4.8-1.1-6-1.2ZM-2.9-2.3Q-2.5-3.5-1.2-3.5-1.5-2.2-2.9-2.3ZM1-3.2Q1.5-4.9 3.4-4.7 3-3 1-3.2Z')+shape('cnt','M-1.8-1.5l.7-.7M1.6-1.6l.7-.8M2.9-2l.7-.8');
// Grass and white flowers in the glades.
const LAWN=shape('cnt','M-6.1 0L-6.5-1.2M-5.8 0L-5.7-1.5M-5.5 0L-5-1.1M-.6-.9L-.9-2M-.3-.9L0-2.1M5.2.1L4.9-1.1M5.5.1L5.7-1.3M5.8.1L6.3-.9')
  +shape('tr-birch','M-4-1.1l.4-.4.5.3-.4.4ZM-2.6-.1l.4-.4.5.3-.4.4ZM1.3-.6l.4-.4.5.3-.4.4ZM2.9-1.6l.4-.4.5.3-.4.4ZM3.3.1l.4-.4.5.3-.4.4Z');
export const symbols=[['cnl0',ROW],['cnl1',LAWN],['cnl2',SHORN],['mkl0',BIRCH]];
const spots=list=>[list.map(s=>c(...s))];
const clumps={cnl0:spots([[-4.4,-9.3,3.2],[3.5,-10.6,3.5],[-.5,-7.4,3.2]]),cnl2:spots([[-4,-1.2,2.6],[0,-2,3.2],[4,-2.2,3.3]]),
  cnl1:spots([[-4,-.8,.7],[0,-.8,.7],[4,-.8,.7]])}; // so small that grass may grow where crowns may not

// ---------- light: swells in the roof, and glades whose far side stands in the sun ----------
const swell=(x,y)=>noise(x,y,44,50)+.55*noise(x,y,21,51);
const lawn=(x,y,open,r=0)=>open.some(([gx,gy,w=5,up=4,down=4])=>Math.abs(x-gx)<w+r&&y>gy-up-r&&y<gy+down+r);
function wood({open,name,west,east,birch,warm,gloom,...rest}){
  const lee=x=>clamp((x-west)/(east-west),0,1);
  const tone=(x,y,lift,m)=>{
    const depth=clamp((m.depth(x,y)-3)/38,0,1),slope=clamp((swell(x-5,y-6)-swell(x+5,y+6))*1.5,-1,1);
    const v=.1+.9*depth+2*lee(x)*(.35+.65*depth)-slope*2.2+.5*noise(x,y,50,52)+(hash(x,y,5)-.5)*.6
      -1.2*lawn(x-8,y-9,open)+.7*lawn(x+8,y+9,open)-1.1*name(x,y)-lift;
    const cool=.55-.95*lee(x)-warm+.5*noise(x,y,46,53)+(hash(x,y,6)-.5)*.9;
    return(cool>0?'b':'a')+clamp(Math.round(v),0,gloom);
  };
  const birches=(x,y)=>birch+.25*noise(x,y,40,54)+.2*lawn(x,y,open,9);
  const pick=(x,y)=>{const k=hash(x,y,2);return hash(x,y,1)<birches(x,y)?'mkl0':k<.5?'mk0':k<.8?'mk1':'mk2'};
  const kinds=(x,y,big)=>{
    if(lawn(x,y,open,-1))return hash(x,y,20)<.6?['cnl1']:[];
    if(hash(x,y,22)<.15-.15*lee(x))return[];
    if(!big)return hash(x,y,19)<.6?['cn2']:['cnl2'];
    if(hash(x,y,21)>.45+lee(x)*1.2)return['cnl2'];
    return hash(x,y,13)<birches(x,y)*.8?['cnl0']:hash(x,y,14)<.6?['cn6','cn1']:['cn1','cn6'];
  };
  return{mark:'lind',clumps,scrub:'cnl2',open,tone,pick,kinds,eaves:{mk0:'mk6',mk1:'mkl0',mk2:'mk7'},rim:['mkl0','mk6','mk7'],spacing:7,
    size:id=>id==='cnl0'?[.9,.25]:id==='cn6'?[.85,.4]:[.8,.4],hem:(x,y)=>(lee(x)+(hash(x,y,25)-.5)*.5<.5?'b':'a')+Math.floor(hash(x,y,24)*1.9),...rest};
}
// The glades lie where few older trees stand, the long ones under the names; each box sets the planting grid so
// that no thicket falls into the sea.
export const forests=[
  wood({id:'woodland-forlindon',wash:/class="fwash f-sparse(?: lind)?" d="(M391\.4,[^"]+)"/,box:[379,608,544,834],limit:165,west:395,east:520,birch:.55,warm:0,gloom:4,
    open:[[449,655,11,6,8],[446,664,8,18,14],[443,690,7,16,16],[449,718,6,14,12],[453,737,6,10,7],[489,694,10,7,7],[483,697,6,5,5],[472,800,6,6,6],[486,801,17,6,7]],
    name:(x,y)=>x>426&&x<462&&y>630&&y<752}),
  wood({id:'woodland-harlindon',wash:/class="fwash f-sparse(?: lind)?" d="(M410\.9,[^"]+)"/,box:[388,934,535,1093],limit:95,heart:[436,990],west:405,east:530,birch:.25,warm:.12,gloom:3,
    open:[[500,960],[512,961,10,5,5],[462,980,8,7,6],[453,1019,8,8,13],[453,1039,5,8,6],[486,1041,12,7,7],[497,1006,7,8,8]],
    name:(x,y)=>Math.abs(x-454-(1020-y)*.17)<10&&y>962&&y<1078}),
];
