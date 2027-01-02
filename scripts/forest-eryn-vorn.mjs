// Eryn Vorn, the Black Wood: one dark stand of spruce and pine on the cape, bent and low towards the sea.
// See docs/woodland-art-direction.md.
import {at,clamp,hash,noise,shape} from './canopy.mjs';

// ---------- drawing ----------
// A spruce {x,y,h,w} in n uneven tiers of drooping boughs, never the same left and right; lean moves its leader.
const s=(x,y,h,w,seed,n=Math.round(h/3.05),lean=.1)=>({x,y,h,w,seed,n,lean});
const top=o=>[o.x+o.lean,o.y-o.h],spot=(o,a,b)=>[o.x+o.w*a+o.lean*b,o.y-o.h*b];
const tiers=(o,d,stop=o.y)=>{
  const p=[];
  for(let i=1;i<=o.n;i++){
    const t=(i-(d>0?.05:.35)+(hash(o.seed,i,d+3)-.5)*.3)/o.n,y=o.y-o.h+o.h*t,cx=o.x+o.lean*(1-t),tip=d*o.w*t**.9*(.8+hash(o.seed,i,d+5)*.4);
    if(y>stop)break;
    const from=p.at(-1)?.fork||top(o);
    p.push({tip:[cx+tip,y],bend:[from[0]*.55+(cx+tip)*.45,y-o.h/o.n*.26],fork:[cx+tip*.42,y-o.h/o.n*.22]});
  }
  return p;
};
const down=(o,d,stop)=>tiers(o,d,stop).map(t=>`Q${at(t.bend)} ${at(t.tip)}L${at(t.fork)}`).join('');
const up=(o,stop)=>tiers(o,-1,stop).reverse().map((t,i,a)=>`L${at(t.tip)}Q${at(t.bend)} ${at(a[i+1]?.fork||top(o))}`).join('');
const line=p=>p.map(q=>'L'+at(q)).join('');
// A stand: its skyline is ragged, its trees share one outline.
const mass=list=>{
  const dip=(a,b)=>Math.max(a.y-a.h,b.y-b.h)+Math.min(a.h,b.h)*.62,foot=[...list].reverse().flatMap(o=>[spot(o,.5,-.04),spot(o,0,.03),spot(o,-.5,-.03)]);
  return'M'+at(foot.at(-1))+list.map((o,i)=>up(o,i?dip(list[i-1],o):o.y)+down(o,1,i<list.length-1?dip(o,list[i+1]):o.y)).join('')+line(foot.slice(0,-1))+'Z';
};
// Shade fills the right half, hooks under the boughs and drowns the foot; light lies on the upper left boughs only.
const shade=o=>'M'+at(top(o))+line([...tiers(o,1).flatMap(t=>[t.tip,t.fork]),...[[.5,-.04],[-.5,-.03],[-.7,.1],[0,.26],[-.4,.34],[.05,.5]].map(q=>spot(o,...q))])+'Z';
const light=o=>tiers(o,-1).slice(0,3).map((t,i,a)=>`M${at(a[i-1]?.fork||top(o))}Q${at(t.bend)} ${at(t.tip)}L${at([t.fork[0]*.55+(o.x+o.lean)*.45,t.bend[1]])}Z`).join('');
const needles=o=>[[-.34,.34],[-.14,.5],[-.44,.18]].map(q=>`M${at(spot(o,...q))}l-.5 .8`).join('');
const stand=([back,front])=>shape('cnc',mass(back))+shape('cng','M'+front.flatMap(o=>[spot(o,-1.2,.3),[o.x+.3,o.y-o.h-1.6],spot(o,1.2,.4)]).map(at).join('L')+'Z')
  +shape('cnc',mass(front))+shape('cns',front.map(shade).join(''))+shape('cnl',[...back,...front].map(light).join(''));
const STAND=[[s(-4.6,-3.4,11,3.6,1),s(3.4,-3.8,13.4,4,2)],[s(-7,.3,8.8,3.5,4),s(-.8,.5,11,3.9,5),s(6,.2,9,3.6,6)]];
const BLACK=s(0,-.9,14.2,4.5,11,5,.2);
// Stunted growth along the hem, leaning away from the sea; its weather side is short, or it would hang over the coast.
const LOW=[s(-2.4,-.2,3.2,2,21,2,.9),s(.8,0,5.8,2.8,22,3,1.2),s(4,-.3,4,2.2,25,2,.9)];
export const symbols=[
  ['cne0',stand(STAND)],
  ['cne1',shape('cnc',mass(LOW))+shape('cns',LOW.map(shade).join(''))+shape('cnl',LOW.map(light).join(''))],
  ['mke0','<ellipse class="trs" cx="1" cy=".3" rx="2.6" ry=".7"/>'+shape('trb','M-.5 .1L-.3-2 .3-2 .5 .1Z')+shape('cnc',mass([BLACK]))+shape('cns',shade(BLACK))+shape('cnl',light(BLACK))+shape('cnt',needles(BLACK))],
  // A spruce in the sea wind: bare towards the water, its branches stream to the lee like a banner.
  ['mke1','<ellipse class="trs" cx="2" cy=".3" rx="3" ry=".6"/>'+shape('trb','M-.6 .1Q-.1-2 .5-4.4L1.3-4.2Q.7-2 .5.1Z')
    +shape('cnc','M3.7-11.2L4-9.9Q4.6-9.5 5.7-9.7L4-8.5Q5.3-7.8 6.9-8.1L4.3-6.7Q5.8-5.7 7.9-6L4.2-4.9Q5.3-3.9 6.8-3.9L2.9-3.5 1.9-2.9 1.1-3.5-.7-3.2.3-4.5-.2-5 .9-6.1.6-6.8 1.8-7.8 1.6-8.5 2.7-9.3Z')
    +shape('cns','M3.7-11.2L4-9.9Q4.6-9.5 5.7-9.7L4-8.5Q5.3-7.8 6.9-8.1L4.3-6.7Q5.8-5.7 7.9-6L4.2-4.9Q5.3-3.9 6.8-3.9L2.9-3.5 1.9-2.9 1.1-3.5 1.6-4.6 3-5.2 2.1-5.7 3.4-7.1 2.7-7.4 3.5-8.8Z')
    +shape('cnl','M3.4-10.3L3.1-8.9 1.7-7.5 2.3-8.5ZM1.5-7.1L2-7 .9-5.1.3-4.9Z')],
];

// ---------- planting ----------
// 1 on the shore in the south and west, 0 in the lee of the wood.
const sea=(x,y,m)=>clamp(((y-1210)*.8-(x-664)*.6)/34,0,1)*clamp(1.25-m.depth(x,y)/14,0,1);
// Lit on the flank towards the light, nearly black in the heart and in the lee; slow waves keep it from closing to a blot.
const tone=(x,y,lift,m)=>{
  const depth=clamp((m.depth(x,y)-2)/24,0,1),wave=Math.sin((y+9*noise(x,y,21,60))/4.2),lit=((664-x)*.6+(1210-y)*.8)/40;
  return(noise(x,y,23,62)>-.1?'b':'a')+clamp(Math.round(1.5+2.1*depth+wave-1.2*lit+(hash(x,y,5)-.5)*.5-lift),0,5);
};
// Tall spruces in the heart, bent ones at the shore, smaller ones along the other sides.
const pick=(x,y,m)=>{const k=hash(x,y,2);return sea(x,y,m)>.35+k*.5?'mke1':m.within(x,y-3)&&k<.3+m.depth(x,y)/18?'mke0':k<.5?'mk4':'mk3'};
const kinds=(x,y,big,m)=>sea(x,y,m)>.5?['cn4','cne1']:big?['cne0']:['cne0','cn4','cne1'];
// Few older trees stand in the west, so the gaps there close first. The tiny clearing only shifts the western
// eaves, which have to stay within 50 units of the name.
export const forests=[{
  id:'eryn-vorn-trees',mark:'vorn',wash:/id="eryn-vorn-wash" class="fwash f-std(?: vorn)?" d="([^"]+)"/,
  limit:70,tone,pick,kinds,heart:[626,1200],open:[[622,1186,.5,1,1]],spacing:3.3,
  scrub:'cne1',clumps:{cne0:STAND,cne1:[[{x:-3.2,y:-1.5,rx:2.7},{x:.4,y:-2,rx:3},{x:4,y:-1.6,rx:2.7}]]},
  size:id=>id==='cne1'?[.8,.5]:id==='cn4'?[.6,.45]:[.8,.35],hem:(x,y)=>(x<664?'a':'b')+(y<1205?1:3),
  eaves:{mke0:'mk8',mk3:'mk8',mk4:'mk8',mke1:'mke1'},rim:['mk8','mke1'],
}];
