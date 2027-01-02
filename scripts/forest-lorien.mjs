// Lothlórien: the floor is golden, golden is the roof, and its pillars are of silver; see docs/woodland-art-direction.md.
import {at,c,clamp,hash,near,noise,shape} from './canopy.mjs';

// ---------- a mallorn carries its leaves in broad layers, each one overhanging the next ----------
// Leafy lobes along a line of points, always bulging to the left of its direction.
const lobes=(p,b=.46)=>p.slice(1).map((q,i)=>{const o=p[i];return`Q${at([(o[0]+q[0])/2+(q[1]-o[1])*b,(o[1]+q[1])/2-(q[0]-o[0])*b])} ${at(q)}`}).join('');
// tiers: the tips of each layer, [reach to the left, its height, reach to the right, its height], from the lowest layer up.
function crown({tiers,top,seed}){
  let k=0;const R=s=>1+(hash(seed,k++,40)-.5)*s,n=tiers.length,peak=[top[0],-top[1]];
  const tip=(i,d)=>d<0?[-tiers[i][0],-tiers[i][1]]:[tiers[i][2],-tiers[i][3]],mix=(a,b,u,v)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*v];
  const notch=(i,d)=>{const a=tip(i,d),b=tip(i-1,d);return[d*Math.min(d*a[0],d*b[0])*.82,a[1]+.4]};
  const side=d=>tiers.map((_,i)=>{const a=tip(i,d); // the tip of a layer, its back, the notch under the next one
    return i<n-1?[a,mix(a,notch(i+1,d),.3*R(.6),.6*R(.3)),notch(i+1,d)]:[a,mix(a,peak,.2*R(.5),.5*R(.2)),mix(a,peak,.62*R(.2),.93),peak]});
  const L=side(-1),Q=side(1).map(s=>[...s].reverse());
  const eave=i=>{const p=i?notch(i,1):tip(0,1),q=i?notch(i,-1):tip(0,-1),m=Math.round((p[0]-q[0])/2.3); // hangs towards the reader
    return Array.from({length:m+1},(_,j)=>{const t=j/m,u=j&&j<m?t+(R(.9)-1)/m:t;return[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u+Math.sin(Math.PI*u)*(i?.9:.54)*R(.5)]})};
  const E=tiers.map((_,i)=>eave(i)),cap=Q[n-1],M=p=>'M'+at(p[0]);
  return{
    line:M(L[0])+lobes(L.flat())+lobes([...Q].reverse().flat())+lobes(E[0])+'Z'+E.slice(1).map(e=>M(e)+lobes(e)).join(''),
    // Shade under every layer and along the lowest edge, deepest on the right.
    shade:E.map((e,i)=>{const p=e[0],q=e.at(-1);return M(e)+lobes(e)+`Q${at([p[0]*.6+q[0]*.4,(p[1]+q[1])/2+(i?2.9:-1.7)])} ${at([p[0]+(i?.6:-.1),p[1]+(i?1:-1)])}Z`}).join('')
      +M(cap)+lobes(cap)+`Q${at([cap[0][0]*.45+cap.at(-1)[0]*.4,(cap[0][1]+cap.at(-1)[1])/2+.4])} ${at(cap[0])}Z`,
    lit:L.map((s,i)=>{const a=s[0],z=s.at(-1),w=i===n-1?1.5:1,p=[z[0]+1.1*w,z[1]+1.1*w],q=mix(a,p,.55,.45);return M(s)+lobes(s)+lobes([z,p,q,a],-.3)+'Z'}).join(''),
    tick:tiers.map((_,i)=>`M${at([tip(i,1)[0]*(.1+.35*hash(seed,i,41)),tip(i,1)[1]-.9])}q${at([.4,-.8])} ${at([1.3,-.2])}`).join(''),
  };
}
const leaves=o=>{const all=crown(o);return['line','shade','lit','tick'].map((k,i)=>shape(['cnc','cns','cnl','cnt'][i],all[k])).join('')};
const mallorn=(trunk,o)=>'<ellipse class="trs" cx="1.2" cy=".3" rx="3" ry=".7"/>'+shape('tr-birch',trunk)+leaves(o);
const PILLAR='M-.9 .2Q-.4-.4-.4-2L-.3-4.4Q-1.2-5.9-3.2-6.8L-2.7-7.6Q-.9-6.9 0-5.6L.3-7 .9-7 .6-5.4Q1.6-6.8 3.4-7.4L3.7-6.7Q1.6-5.9.6-4.2L.5-2Q.5-.4 1 .2Z';
// Cerin Amroth: a green mound on its lawn with a double crown, white leafless trees around the mallorns. One glyph has
// three inks only, so hill and crowns are painted the other way round: the shade (--tc, --dead) first, the light on top.
// The lawn of Caras Galadhon belongs to the same glyph, painted before the trees around it.
const hill=(()=>{
  const leaf=(x,y,w,h)=>{const p=[[-1,0],[-.8,-.55],[-.25,-1],[.45,-.95],[.95,-.45],[.85,.1],[.1,.3],[-.5,.25],[-1,0]].map(([a,b])=>[x+a*w,y+b*h]);
    return[`M${at(p[0])}${lobes(p,.3)}Z`,`M${at(p[0])}${lobes(p.slice(0,4),.3)}Q${at([x+w*.75,y-h*.5])} ${at([x+w*.3,y-h*.25])}Q${at([x-w*.2,y-h*.35])} ${at([x-w*.45,y])}Z`]};
  const crowns=[leaf(.3,-2.5,2.1,2),leaf(7,-2.2,2,1.8),leaf(3.7,-3.2,2.6,2.5)],all=i=>crowns.map(o=>o[i]).join('');
  const bare=(x,y,s)=>'M'+[[0,0],[.1,-1.3],[-1,-2.3],[.1,-1.9],[.3,-5],[.45,-2.9],[1.5,-3.9],[.5,-2.2],[.6,0]].map(([a,b])=>at([x+a*s,y+b*s])).join('L')+'Z';
  return shape('cns','M-5 3.4Q-4.4 .8-2 .4Q2-1.8 6-1.4Q8.6-.6 10 1.2Q12.6 2.6 14.4 4.8Q13.4 7 9.4 7.2Q5.6 8.8 1.2 7.6Q-4.6 7-5 3.4ZM7.4 11.8Q9 7.4 15 6.8Q21.6 6.2 25.4 9.6Q27.6 13 24 16.4Q19 19.4 12 18Q6.6 16.2 7.4 11.8Z')
    +shape('cnc','M-2.8 3.4Q-.6 3.2.8 1.2Q2.4-1 4.4-1Q6.6-.9 8 1.3Q9.2 3.2 11.2 3.5Q4.2 4.7-2.8 3.4Z')+shape('cns','M-2.3 3.4Q-.6 3.1.9 1.2Q2.4-.9 4.4-.9Q5.6-.8 6-.4Q7.7 2 6.6 4Q2 4.2-2.3 3.4Z')
    +shape('tr-birch','M.3 1.9L.4-3 1-3 1.1 1.9ZM6.7 .7L6.8-2.5 7.4-2.5 7.5 .7ZM3.4-.3L3.5-3.4 4.2-3.4 4.3-.3Z'+bare(-1.6,3.2,.72)+bare(2.6,3.9,.84)+bare(9.2,3.3,.72))
    +shape('cnw',all(0))+shape('cnl',all(1));
})();
export const symbols=[
  ['mkg0',mallorn(PILLAR,{tiers:[[5.2,6.7,4.5,7.3],[3.9,9.5,5.1,9],[3.3,11.7,2.6,11.5]],top:[-.4,14],seed:1})],
  ['mkg1',mallorn('M-.8 .1L-.4-1-.3-4 .4-4 .5-1 .9 .1Z',{tiers:[[4.7,3.9,5.1,3.3],[4.1,6.4,3.3,6.1]],top:[-.2,9.2],seed:2})],
  ['cng0',shape('tr-birch','M-4.6 .2L-4.2-5-3.6-5-3.4 .2ZM-.5 .5L-.2-5 .5-5 .7 .5ZM3.3 .1L3.6-5 4.2-5 4.5 .1Z')+leaves({tiers:[[7.2,4,6.6,3.8],[4.6,6.6,5.8,6]],top:[-.9,9.4],seed:3})],
  ['mkg2',hill],
];

// ---------- the map ----------
const CERIN=[1282.7,1146.4],CARAS=[1303,1161],ring=(x,y)=>Math.hypot((x-CARAS[0])/12,(y-CARAS[1])/9); // 1 around the city
const swell=(x,y)=>noise(x,y,26,70)+.6*noise(x,y,13,71);
// Mirkwood turned inside out: a rich golden edge, and more light the deeper you go; the palest crowns stand around Caras Galadhon.
const tone=(x,y,lift,m)=>{
  if(x===CERIN[0]&&y===CERIN[1])return'am';
  const depth=clamp(m.depth(x,y)/26,0,1),slope=clamp((swell(x-4,y-5)-swell(x+4,y+5))*1.5,-1,1),city=near(x,y,CARAS[0],CARAS[1]+4,17);
  const v=2.1-1.2*depth-1.3*city-slope*1.5*(1-.6*city)+(hash(x,y,5)-.5)*.8-lift*.6;
  return(hash(x,y,6)<.4?'b':'a')+clamp(Math.round(v),0,3);
};
const pick=(x,y,m)=>{
  if(x===CERIN[0]&&y===CERIN[1])return'mkg2';
  // Low where a crown would hide the river or the glade behind it, tall around the city of the trees.
  if(m.water.some(([a,b])=>Math.abs(a-x)<5&&b<y&&y-b<9)||Math.abs(x-CARAS[0])<11&&y>CARAS[1]&&y<CARAS[1]+14)return'mkg1';
  return hash(x,y,2)<(ring(x,y)<2?1:m.depth(x,y)<7?.5:.25)?'mkg0':'mkg1';
};
export const forests=[{
  id:'woodland-lorien',mark:'gild',fringe:'fringe-gold',wash:/class="fwash f-gold(?: gild)?" d="([^"]+)"/,
  // Nothing low or tangled grows here: young mallorns hide the hem, and count as rim because their name is that of a tree.
  clumps:{cng0:[[c(-4,-5.2,3),c(4,-5,3)],[c(0,-6,3.4)]],mkg1:[[c(0,-2,4)]]},scrub:'mkg1',hem:(x,y,m)=>tone(x,y,0,m)+' rim',
  limit:60,tone,pick,kinds:()=>['cng0'],eaves:{},rim:['mkg0','mkg1'],heart:CARAS,
  open:[[1287,1147,8,8,4],[1304,1161,7,4,5],[1345,1170],[1283,1168,4,4,3]],
}];
