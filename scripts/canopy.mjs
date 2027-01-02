// Closed canopies: how crowns are drawn and how a roof grows between trees that never move.
// Each forest brings its own character as a profile; see docs/woodland-art-direction.md.
const BUCKET=300;

function random(seed){ // mulberry32
  return()=>{
    seed=seed+0x6D2B79F5|0;
    let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return((t^t>>>14)>>>0)/4294967296;
  };
}
export const hash=(x,y,k=0)=>random(Math.round(x*10)*73856093^Math.round(y*10)*19349663^k*83492791)();
export const noise=(x,y,size,k)=>{ // smooth swells between -1 and 1
  const i=Math.floor(x/size),j=Math.floor(y/size),ease=t=>t*t*(3-2*t),u=ease(x/size-i),v=ease(y/size-j),h=(a,b)=>hash(a,b,k);
  return((h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v)*2-1;
};
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),near=(x,y,cx,cy,r)=>Math.exp(-((x-cx)**2+(y-cy)**2)/(r*r));

// ---------- drawing: crowns are scalloped blobs, lit from the upper left ----------
export const n1=v=>String(Math.round(v*10)/10).replace(/^(-?)0\./,'$1.'),at=p=>`${n1(p[0])} ${n1(p[1])}`;
export const DEG=Math.PI/180;
export function crown({x,y,rx,ry=rx*.86,seed=1}){
  const R=random(seed*97+13),n=Math.round((rx+ry)*.7)+5,a0=R()*360/n,polar=(a,k)=>[x+Math.cos(a*DEG)*rx*k,y+Math.sin(a*DEG)*ry*k];
  const a=Array.from({length:n},(_,i)=>a0+(i+(R()-.5)*.5)*360/n-180),bulge=a.map(()=>1.24+R()*.2),knot=a.map(()=>.94+R()*.1);
  const arc=i=>{const j=(i+1)%n,b=a[j]+(j?0:360);return{mid:((a[i]+b)/2+540)%360-180,ctrl:polar((a[i]+b)/2,bulge[i]),end:polar(b,knot[j]),start:polar(a[i],knot[i]),from:a[i],to:b}};
  const arcs=a.map((_,i)=>arc(i));
  // A part of the crown between two angles, closed by a scalloped inner edge.
  const part=(from,to,depth,sag)=>{
    const pick=arcs.map(s=>({...s,m:(s.mid-from+720)%360})).filter(s=>s.m<=to-from).sort((p,q)=>p.m-q.m);
    if(!pick.length)return'';
    const back=[...pick].reverse(),inner=back.slice(0,-1).map(s=>polar(s.from,depth));
    return`M${at(pick[0].start)}`+pick.map(s=>`Q${at(s.ctrl)} ${at(s.end)}`).join('')
      +back.map((s,i)=>`Q${at(polar((s.from+s.to)/2,sag))} ${at(inner[i]||pick[0].start)}`).join('')+'Z';
  };
  const leaf=(a,k,s)=>`M${at(polar(a,k))}q${at([.35*s,-.9*s])} ${at([1.3*s,-.35*s])}`; // a tuft of leaves
  const hatch=(a,k,s)=>`M${at(polar(a,k))}l${at([.75*s,-.95*s])}`; // an engraver's stroke on the shaded side
  return{
    line:`M${at(arcs[0].start)}`+arcs.map(s=>`Q${at(s.ctrl)} ${at(s.end)}`).join('')+'Z',
    shade:part(-38,128,.52,.8),lit:part(-200,-65,.5,.28),
    tick:leaf(-150+R()*30,.58,1.1)+leaf(20+R()*50,.16,.7)+hatch(78,.86,.8)+hatch(56,.84,1.1)+hatch(34,.83,1.2)+hatch(12,.82,.9),
  };
}
export function spire({x,y,h,w,seed=1}){
  const R=random(seed*53+7),n=4,side=d=>Array.from({length:n},(_,i)=>{const t=(i+1)/n,k=.88+R()*.24;return{tip:[x+d*w*t**.85*k,y-h+h*t],in:[x+d*w*t*.36,y-h+h*t-h*.045]}});
  const r=side(1),l=side(-1),top=[x+.05*w,y-h];
  const half=s=>s.map((t,i)=>`Q${at([(i?s[i-1].in[0]:x)*.6+t.tip[0]*.4,t.tip[1]-h/n*.3])} ${at(t.tip)}L${at(t.in)}`).join('');
  const up=s=>[...s].reverse().map((t,i,a)=>`L${at(t.tip)}Q${at([(a[i+1]?.in[0]??x)*.6+t.tip[0]*.4,t.tip[1]-h/n*.3])} ${at(a[i+1]?.in||top)}`).join('');
  return{
    line:`M${at(top)}${half(r)}L${at([x,y+.35])}L${at(l[n-1].in)}${up(l)}Z`,
    shade:`M${at(top)}${half(r)}L${at([x+.1*w,y+.2])}Z`,
    lit:l.map((t,i)=>`M${at(i?l[i-1].in:top)}Q${at([(i?l[i-1].in[0]:x)*.6+t.tip[0]*.4,t.tip[1]-h/n*.3])} ${at(t.tip)}L${at([x-w*.12*(i+1)/n,t.tip[1]-h/n*.55])}Z`).join(''),
    tick:l.slice(1).map(t=>`M${at([x-w*.1,t.tip[1]-h/n*.7])}l${at([-w*.16,h/n*.42])}`).join('')+r.slice(1).map(t=>`M${at([x+w*.2,t.tip[1]-h/n*.6])}l${at([w*.16,h/n*.4])}`).join(''),
  };
}
const draw=c=>c.h?spire(c):crown(c),join=(list,k)=>list.map(c=>draw(c)[k]).join('');
// Written with relative steps, which are a third shorter.
function relative(d){
  let x=0,y=0,mx=0,my=0;
  return d.replace(/([MLQZlq])([^MLQZlq]*)/g,(m,c,rest)=>{
    if(c==='Z'){[x,y]=[mx,my];return'z'}
    const v=(rest.match(/-?(?:\d+\.?\d*|\.\d+)/g)||[]).map(Number),size=/q/i.test(c)?4:2,out=[];
    for(let i=0;i<v.length;i+=size){
      const step=v.slice(i,i+size).map((n,k)=>c<'a'?n-(k%2?y:x):n);
      x+=step.at(-2);y+=step.at(-1);out.push(...step);
    }
    if(c==='M')[mx,my]=[x,y];
    return((c==='M'?'M':c.toLowerCase())+(c==='M'?[x,y]:out).map(n1).join(' ')).replace(/ -/g,'-');
  });
}
export const shape=(cls,d)=>`<path class="${cls}" d="${relative(d)}"/>`;
// Clumps: a back row, the gloom between the rows, a front row. The origin is the foot of the clump.
export const c=(x,y,rx,seed)=>({x,y,rx,seed}),t=(x,y,h,w,seed)=>({x,y,h,w,seed});
export const CLUMPS={
  cn0:[[c(-7,-8.2,3.5,1),c(-.4,-9.4,3.7,2),c(6.4,-8,3.4,3)],[c(-9.3,-3.5,3.1,4),c(-3.3,-4.2,3.6,5),c(3.6,-4.3,3.8,6),c(9.6,-3.3,2.9,7)]],
  cn1:[[c(-4.6,-8.8,3.9,8),c(3.2,-8.2,3.3,9)],[c(-7.6,-3.9,3.4,10),c(-.9,-4.4,3.7,11),c(6,-3.7,3.6,12)]],
  cn2:[[c(-1.6,-7.4,3.4,13)],[c(-4,-3.3,3,14),c(2.3,-3.7,3.5,15)]],
  cn3:[[t(-6.2,-3.2,8,3.1,1),t(-.2,-4.4,10.8,3.4,2),t(6,-3.4,7.6,3,3)],[t(-8.9,.1,7,2.9,4),t(-3.4,.4,9.6,3.4,5),t(2.6,.3,7.4,2.9,6),t(8.2,.2,8.8,3.2,7)]],
  cn5:[[c(1.4,-2.9,2,16)],[c(-1.6,-1.8,2.1,17),c(2.9,-1.4,1.6,18)]],
  cn4:[[t(-.9,-2.6,9.4,3.2,8)],[t(-3.9,.2,6.8,2.7,9),t(2.3,.4,7.9,3.1,10)]],
  cn6:[[c(-4.2,-8,3.1,40),c(4.6,-7.2,2.9,41)],[c(.3,-5,5.5,42)]],
  cn7:[[t(-3.4,-4.4,9.4,3.1,43),c(3.4,-7.9,3.1,44)],[c(-4.9,-3.5,3,45),c(1.1,-4,3.5,46),t(6.4,.1,7.2,2.7,47)]],
};
// The crowns of a glyph on the map, as circles: centre and radius. A single tree counts as one.
export const discsOf=({id,x,y,s},clumps=CLUMPS)=>clumps[id]?clumps[id].flat().map(o=>o.h?[x+o.x*s,y+(o.y-o.h*.36)*s,o.w*s*1.05]:[x+o.x*s,y+o.y*s,o.rx*s]):[[x,y-7*s,3.4*s]];
// Scrub farther than this from every other crown is no edge of a wood but a lonely bush.
export const LONE=3.5;
export const lonely=(o,others,clumps)=>{const own=discsOf(o,clumps);return !others.some(t=>t!==o&&discsOf(t,clumps).some(([u,v,q])=>own.some(([x,y,r])=>Math.hypot(x-u,y-v)<r+q+LONE)))};
export const canopy=([back,front])=>{
  const gloom=front.map(o=>o.h?draw({...o,x:o.x+.4,y:o.y+.2,h:o.h*1.12,w:o.w*1.22}).line:draw({...o,x:o.x+.35,y:o.y-.1,rx:o.rx*1.17}).line).join('');
  return shape('cnc',join(back,'line'))+shape('cng',join(back,'shade')+gloom)+shape('cnc',join(front,'line'))
    +shape('cns',join(front,'shade'))+shape('cnl',join([...back,...front],'lit'))+shape('cnt',join([...back,...front],'tick'));
};
export const TRUNK={
  oak:'M-.6 .1L-.3-3.6-2-5.6-.4-4.6.2-6 .6-3.8.7 .1Z',tall:'M-.5 .1L-.2-4-1.3-5.8-.1-5 .5-6.4.4-4 .5 .1Z',
  old:'M-1 .1Q.2-1.8-.5-3.6L-2.4-5.4-1-4.7-.2-3.6 1.2-5.8 1.2-3.6Q.2-1.8.9.1L1.6.4.2.2-.6.4Z',pole:'M-.4 .1L-.2-3 .2-3 .4 .1Z',
};
export const TREES={ // the last three stand at the eaves and show more of their stems
  mk0:['oak',{x:.1,y:-7.6,rx:4.4,ry:3.7,seed:21}],mk1:['tall',{x:0,y:-8.2,rx:3.2,ry:4,seed:22}],mk2:['old',{x:.1,y:-7.1,rx:5,ry:2.9,seed:23}],
  mk3:['pole',t(0,-1.9,10,3.6,24)],mk4:['pole',t(0,-1.9,9.2,2.8,25)],
  mk6:['oak',{x:0,y:-8,rx:3.9,ry:3.4,seed:26}],mk7:['old',{x:.2,y:-7.8,rx:4.8,ry:2.6,seed:27}],mk8:['pole',t(0,-2.4,9.8,3.3,28)],
};
export const tree=([trunk,o])=>`<ellipse class="trs" cx="1" cy=".3" rx="${n1((o.rx||o.w)*.68)}" ry=".7"/>`
  +shape('trb',TRUNK[trunk]||trunk)+['line','shade','lit','tick'].map((k,i)=>shape(['cnc','cns','cnl','cnt'][i],draw(o)[k])).join('');
// ---------- the map around the trees ----------
const USE=/<use href="#([\w-]+)" transform="translate\(([\d.]+) ([\d.]+)\)(?: rotate\((-?[\d.]+)\))? scale\(([\d.]+)\)"(?: class="([^"]*)")?\/>/g;
export const uses=s=>[...s.matchAll(USE)].map(([,id,x,y,a,s,cls])=>({id,x:+x,y:+y,a:a||'0',s:+s,cls:cls||''}));
function outline(d,steps=1){ // points along a path of cubic curves
  const v=d.match(/-?\d+(?:\.\d+)?/g).map(Number),out=[[v[0],v[1]]];
  for(let i=2;i+5<v.length;i+=6){const [px,py]=out.at(-1);for(let k=1;k<=steps;k++){const t=k/steps,u=1-t,b=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];
    out.push([b[0]*px+b[1]*v[i]+b[2]*v[i+2]+b[3]*v[i+4],b[0]*py+b[1]*v[i+1]+b[2]*v[i+3]+b[3]*v[i+5]])}}
  return out;
}
const inside=(x,y,P)=>{let hit=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[d,e]=P[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)hit=!hit}return hit};
const gap=(x,y,P)=>{let m=1e9;for(const p of P)m=Math.min(m,(p[0]-x)**2+(p[1]-y)**2);return Math.sqrt(m)};

const EAVES={mk0:'mk6',mk1:'mk6',mk2:'mk7',mk3:'mk8',mk4:'mk8'};
// A profile names the wash of the forest and answers, for any spot: which tone, which tree, which clump.
//   wash    pattern whose first group is the path of the boundary
//   limit   stops the last step, which closes wide holes, once roof and rim have this many glyphs
//   tone    (x,y,lift,m) => class, pick (x,y,m) => tree, kinds (x,y,big,m) => clumps to try in turn
//   eaves   tree => its sibling for the rim, rim: kinds that may stand in for a neighbour of the same kind
//   size    clump => [smallest scale, spread], clumps: clumps drawn for this forest only
//   strict  false only for Mirkwood, which grew before these rules: new growth also keeps off rivers and roads that pass
//           just outside the wash, off the flanks of mountains, and the hem and the rim respect open spots
//   sparse  least distance between two bushes of the hem
//   open    spots that stay clear, [x,y] or [x,y,half width,height above,depth below], heart: where the last holes
//           close first, ground: what lies under the trees, hem: (x,y,m) => class of the scrub that hides the hem
export function plant(html,trees,profile){
  const {limit:LIMIT,clumps:own={},roads:ways='road road-(?:old|path)',scrub='cn5',rim:stand=['mk6','mk8','mk7'],size=()=>[.8,.48],spacing=4.3,strict=true,sparse=4.4,hem=(x,y)=>'a'+Math.floor(hash(x,y,24)*2.6)}=profile,CLUMP={...CLUMPS,...own};
  const edge=outline(html.match(profile.wash)[1]),eaves=edge.filter((_,i)=>i%3===0),within=(x,y)=>inside(x,y,edge);
  const lane=(kind,steps,far)=>[...html.matchAll(new RegExp(`class="${kind}"[^>]* d="([^"]+)"`,'g'))].map(([,d])=>outline(d,steps).filter(([x,y])=>within(x,y)||strict&&gap(x,y,edge)<far)).filter(l=>l.length);
  // Road curves are up to 130 units long: with 12 steps a bush still fits between two points.
  const water=lane('rv',strict?6:1,15).flat(),roads=lane(ways,strict?60:12,10).flat();
  // Hills, webs and doors that the roof must leave open: centre, half width, height above, depth below.
  const relief=[...html.matchAll(/<use href="#(gm|mm|bm|wm|mp|hl|web|raft)\d?" transform="translate\(([\d.]+) ([\d.]+)\)[^"]*scale\(([\d.]+)\)/g)].map(([,k,x,y,s])=>({x:+x,y:+y,...{gm:{w:14.5*s+1,up:23*s,down:3},mm:{w:14.5*s+1,up:23*s,down:3},bm:{w:14.5*s+1,up:20*s,down:3},wm:{w:14.5*s+1,up:23*s,down:3},mp:{w:14.5*s+1,up:23*s,down:3},hl:{w:8*s+1,up:7*s,down:3},web:{w:7,up:6,down:6},raft:{w:5,up:6,down:3}}[k]}));
  const clear=relief.concat((profile.open||[]).map(([x,y,w=5,up=4,down=4])=>({x,y,w,up,down}))).filter((o,i)=>strict&&i>=relief.length||within(o.x,o.y));
  const peaks=!strict?[]:[...html.matchAll(/<use href="#(methedras|mindolluin)" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/g)].map(([,id,x,y,s])=>({x:+x,y:+y,w:(id==='methedras'?15:17)*s,up:(id==='methedras'?25:24)*s}));
  const flank=(list,x,y)=>list.some(o=>y<o.y&&y>o.y-o.up&&Math.abs(x-o.x)<o.w*(1-(o.y-y)/o.up)),steep=(x,y)=>flank(peaks,x,y);
  const slope=(x,y)=>strict&&(flank(relief,x,y)||steep(x,y)); // a flank covers the ground anyway
  // Rivers keep wide banks; the crowns close in on both roads.
  const glade=(x,y,r,k=1)=>gap(x,y,water)<r+4*k||gap(x,y,roads)<r+2.2*k||clear.some(o=>Math.hypot(Math.max(0,Math.abs(x-o.x)-o.w),y<o.y?Math.max(0,o.y-o.up-y):Math.max(0,y-o.y-o.down))<r-.8);

  const m={edge,eaves,water,roads,within,steep,depth:(x,y)=>gap(x,y,eaves),wet:(x,y)=>gap(x,y,water)};
  const tone=(x,y,lift=0)=>profile.tone(x,y,lift,m),pick=(x,y)=>profile.pick(x,y,m);
  const all=trees.map(o=>{const id=pick(o.x,o.y);return{...o,id,cls:tone(o.x,o.y,-.5)+(o.cls.includes('fr')?' fr':'')}});
  for(const o of all)if(o.id==='mk5'&&all.some(t=>t!==o&&t.id==='mk5'&&t.y>o.y&&t.y-o.y<14&&Math.abs(t.x-o.x)<3))o.id='mk4';
  // Rim: single trees in loose groups, up to 4 units outside the wash, with their stems in sight.
  const rim=[];
  for(let i=0;i<edge.length-1;i++){
    const p=edge[i],q=edge[(i+6)%edge.length],o=edge.at(i-6),l=Math.hypot(q[0]-o[0],q[1]-o[1])||1;
    let nx=(q[1]-o[1])/l,ny=-(q[0]-o[0])/l;
    if(within(p[0]+nx*4,p[1]+ny*4)){nx=-nx;ny=-ny}
    const out=hash(p[0],p[1],4)*3.6-.6,s=Math.round((.72+hash(p[0],p[1],3)*.5)*20)/20;
    const x=Math.round(p[0]+nx*out),y=Math.round(p[1]+Math.max(0,ny)*out+Math.max(0,-ny)*(6-out)+(hash(p[0],p[1],7)-.5)*2);
    if([...all,...rim].some(t=>Math.hypot(t.x-x,(t.y-y)*.7)<spacing+hash(p[0],p[1],8)*2.6)||glade(x,y-1,strict?1.5:.5,.6)||glade(x,y-7*s,1.5,.5)||strict&&(gap(x,y-7.5*s,water)<4.8*s+1.5||steep(x,y)))continue;
    if(rim.filter(t=>Math.abs(t.x-x)<15&&Math.abs(t.y-y)<1.5).length>1)continue; // no row of three on one line
    const near=rim.filter(t=>Math.hypot(t.x-x,t.y-y)<15).map(t=>t.id),kind=pick(x,y),first=(profile.eaves||EAVES)[kind]||kind;
    rim.push({id:[first,...stand].find(id=>!near.includes(id))||first,x,y,a:String(Math.round(hash(x,y,9)*8-4)),s,cls:tone(x,y)+' rim'});
  }
  all.push(...rim);

  // Roof: big clumps first, then whatever still fits into the holes.
  const xs=edge.map(p=>p[0]),ys=edge.map(p=>p[1]),[X0,Y0,X1,Y1]=profile.box||[Math.floor(Math.min(...xs))-8,Math.floor(Math.min(...ys))-8,Math.ceil(Math.max(...xs))+8,Math.ceil(Math.max(...ys))+8];
  const W=X1-X0,H=Y1-Y0,cover=new Uint8Array(W*H);
  const stamp=(x,y,r)=>{for(let j=Math.ceil(y-r);j<=y+r;j++)for(let i=Math.ceil(x-r);i<=x+r;i++)if((i-x)**2+(j-y)**2<=r*r&&i>=X0&&i<X0+W&&j>=Y0&&j<Y0+H)cover[(j-Y0)*W+i-X0]=1};
  const discs=(id,x,y,s)=>discsOf({id,x,y,s},CLUMP);
  for(const o of all)stamp(...discsOf(o,{})[0]);
  const roof=[];
  const behind=(t,x,y)=>t.y<y||t.y===y&&t.x<=x; // as painted below
  const fits=(id,x,y,s)=>discs(id,x,y,s).every(([cx,cy,r])=>within(cx,cy)&&within(cx+r-1.8,cy)&&within(cx-r+1.8,cy)&&!steep(cx,cy)&&!glade(cx,cy,r,id===scrub?.6:1)
    &&!rim.some(t=>behind(t,x,y)&&Math.hypot(t.x-cx,t.y-2-cy)<r+.5)&&!all.some(t=>!behind(t,x,y)&&Math.hypot(t.x-cx,t.y-.6-cy)<r-.6)&&!all.some(t=>behind(t,x,y)&&(Math.hypot(t.x-cx,t.y-7.4*t.s-cy)<r+.4||Math.hypot(t.x-cx,t.y-10*t.s-cy)<r)));
  const bare=(x,y)=>{let n=0,m=0;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){m++;n+=!cover[(Math.round(y)+j-Y0)*W+Math.round(x)+i-X0]}return n/m};
  // Share of a clump's crowns that would still fall on open ground: a clump that hides nothing is wasted.
  const gain=(id,x,y,s)=>{const d=discs(id,x,y,s);return d.filter(([cx,cy])=>bare(cx,cy)>.3).length/d.length};
  const put=(ids,x,y,least=0)=>{
    x=Math.round(x);y=Math.round(y);
    for(const id of ids){
      const [least0,spread]=size(id),s=Math.round((least0+hash(x,y,11)*spread)*20)/20;
      if(id===scrub&&roof.some(o=>o.id===id&&Math.hypot(o.x-x,o.y-y)<(o.cls.includes('hem')?6:13+hash(x,y,18)*12)))continue; // never a row of scrub
      if(!fits(id,x,y,s)||gain(id,x,y,s)<least)continue;
      const o={id,x,y,a:String(Math.round(hash(x,y,12)*7-3.5)),s,cls:tone(x,y-5)+(id===scrub?' d3':'')};
      roof.push(o);for(const d of discs(id,o.x,o.y,s))stamp(...d);
      return true;
    }
  };
  for(let row=0,y=Y0+20;y<Y1-2;y+=7.8,row++)for(let x=X0+6+(row%2)*10;x<X1-3;x+=20){
    const px=x+(hash(x,y,15)-.5)*11,py=y+(hash(x,y,16)-.5)*6;
    if(within(px,py-5))for(const [dx,dy] of [[0,0],[4,2],[-4,2],[0,-3],[3,-2],[-3,4]])if(put(profile.kinds(px,py,true,m),px+dx,py+dy,.4))break;
  }
  // Low scrub hides the hem of the wash wherever no crown reaches it.
  for(const [x,y] of edge){
    if(bare(x,y)<.62||glade(x,y,strict?1.5:.5,.6)||slope(x,y)||roof.some(o=>Math.hypot(o.x-x,o.y-1.5-y)<sparse)||[...all].some(t=>Math.hypot(t.x-x,t.y-y)<2))continue;
    const s=Math.round((.8+hash(x,y,23)*.4)*20)/20,o={id:scrub,x:Math.round(x),y:Math.round(y+1.5),a:strict?String(Math.round(hash(x,y,26)*24-12)):'0',s,cls:hem(x,y,m)+' hem'};
    roof.push(o);for(const d of discs(scrub,o.x,o.y,s))stamp(...d);
  }
  // The rest of the budget closes the wide holes, the dark heart first.
  const holes=[],heart=profile.heart||[(X0+X1)/2,(Y0+Y1)/2];
  for(let y=Y0+16;y<Y1-4;y+=2)for(let x=X0+6;x<X1-5;x+=2)if(within(x,y)&&!glade(x,y,1.6,.6))holes.push([x,y,Math.hypot(x-heart[0],y-heart[1])]);
  holes.sort((p,q)=>p[2]-q[2]);
  for(const limit of [.8,.55])for(const [x,y] of holes)if(roof.length+rim.length<LIMIT&&bare(x,y)>=limit)put(profile.kinds(x,y,false,m),x,y+4+hash(x,y,17)*1.5);
  const grown=[...all,...roof];
  all.push(...roof.filter(o=>!strict||!o.cls.includes('hem')||!lonely(o,grown,CLUMP)));

  // Painted from north to south. A glyph joins the last group of its bucket unless a crown painted
  // since then reaches it, so no seam shows where two buckets meet.
  const groups=[];
  for(const o of all.sort((p,q)=>p.y-q.y||p.x-q.x)){
    const key=`${Math.floor(o.x/BUCKET)},${Math.floor(o.y/BUCKET)}`;
    let i=groups.length-1;
    while(i>=0&&groups[i].key!==key&&!groups[i].list.some(q=>Math.abs(q.x-o.x)<34&&Math.abs(q.y-o.y)<26))i--;
    if(groups[i]?.key!==key)i=groups.push({key,list:[]})-1;
    groups[i].list.push(o);
  }
  const use=o=>`<use href="#${o.id}" transform="translate(${o.x} ${o.y}) rotate(${o.a}) scale(${o.s})" class="${o.cls}"/>`;
  // A soft shade on the ground that never spills over the boundary.
  const ring=Array.from({length:36},(_,i)=>[Math.cos(i*10*DEG),Math.sin(i*10*DEG)*.8]);
  const shadow=(id,cx,cy,r)=>{while(ring.some(([a,b])=>!within(cx+a*r,cy+b*r)))r--;return`<ellipse class="${id}" cx="${cx}" cy="${cy}" rx="${r}" ry="${n1(r*.8)}" fill="url(#${id})"/>\n`};
  const ground=(profile.ground||[]).map(g=>shadow(...g)).join('');
  return{ground,trees:groups.map(g=>`<g class="bk" data-b="${g.key}">${g.list.map(use).join('')}</g>`).join('')};
}

// Grows one forest into the sheet. The group of its trees and its wash are found by their markers, so a
// second pass starts from the same older trees and changes nothing.
//   id      group of trees, mark: class the wash carries from now on, fringe: trees set by hand that join the order
export function grow(html,forest){
  const {id,mark,fringe}=forest;
  let extra=[],wood;
  if(fringe)html=html.replace(new RegExp(`<g class="${fringe}"[^>]*>\\n([\\s\\S]*?)</g>\\n`),(m,list)=>{extra=uses(list).map(o=>({...o,cls:'fr'}));return''});
  html=html.replace(new RegExp(`^(<g id="${id}"[^>]*>)(.*)(</g>)$`,'m'),(m,a,s,z)=>{
    wood=plant(html,[...uses(s).filter(o=>!/^cn/.test(o.id)&&!/\brim\b/.test(o.cls)),...extra],forest);
    return a+wood.trees+z;
  });
  if(!wood)throw new Error('Missing the trees of '+id);
  // Single trees make the edge now: no cast shadow, inner pools or drawn outline around the wash.
  const lines=html.split('\n'),at=lines.findIndex(l=>forest.wash.test(l)),same=(l,c)=>l.match(new RegExp(` d="M([^${c}]+)${c}`))?.[1].split(',').map(Number).join(),start=same(lines[at],'C');
  lines[at]=lines[at].replace(/class="(fwash f-\w+)[^"]*"/,`class="$1 ${mark}"`);
  let end=at+1;while(/^<(?:path|ellipse)[^>]* class="(?:fwash2|\w+-shade)"|^<path class="fwash2"/.test(lines[end]))end++;
  lines.splice(at+1,end-at-1,...wood.ground.split('\n').filter(Boolean));
  if(/class="fshadow"/.test(lines[at-1])&&same(lines[at-1],'C')===start)lines.splice(at-1,1);
  return lines.filter(l=>!(l.includes('class="fcanopy"')&&same(l,'Q')===start)).join('\n');
}
