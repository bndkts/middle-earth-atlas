// The closed roof of Mirkwood, drawn from fixed seeds; see docs/woodland-art-direction.md.
// The older trees and the forest boundary never move.
export const LIMIT=890; // new glyphs, roof and rim together
const BUCKET=300;

function random(seed){ // mulberry32
  return()=>{
    seed=seed+0x6D2B79F5|0;
    let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return((t^t>>>14)>>>0)/4294967296;
  };
}
const hash=(x,y,k=0)=>random(Math.round(x*10)*73856093^Math.round(y*10)*19349663^k*83492791)();
const noise=(x,y,size,k)=>{ // smooth swells between -1 and 1
  const i=Math.floor(x/size),j=Math.floor(y/size),ease=t=>t*t*(3-2*t),u=ease(x/size-i),v=ease(y/size-j),h=(a,b)=>hash(a,b,k);
  return((h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v)*2-1;
};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),near=(x,y,cx,cy,r)=>Math.exp(-((x-cx)**2+(y-cy)**2)/(r*r));

// ---------- drawing: crowns are scalloped blobs, lit from the upper left ----------
const n1=v=>String(Math.round(v*10)/10).replace(/^(-?)0\./,'$1.'),at=p=>`${n1(p[0])} ${n1(p[1])}`;
const DEG=Math.PI/180;
function crown({x,y,rx,ry=rx*.86,seed=1}){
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
function spire({x,y,h,w,seed=1}){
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
const shape=(cls,d)=>`<path class="${cls}" d="${relative(d)}"/>`;
// Clumps: a back row, the gloom between the rows, a front row. The origin is the foot of the clump.
const c=(x,y,rx,seed)=>({x,y,rx,seed}),t=(x,y,h,w,seed)=>({x,y,h,w,seed});
const CLUMPS={
  cn0:[[c(-7,-8.2,3.5,1),c(-.4,-9.4,3.7,2),c(6.4,-8,3.4,3)],[c(-9.3,-3.5,3.1,4),c(-3.3,-4.2,3.6,5),c(3.6,-4.3,3.8,6),c(9.6,-3.3,2.9,7)]],
  cn1:[[c(-4.6,-8.8,3.9,8),c(3.2,-8.2,3.3,9)],[c(-7.6,-3.9,3.4,10),c(-.9,-4.4,3.7,11),c(6,-3.7,3.6,12)]],
  cn2:[[c(-1.6,-7.4,3.4,13)],[c(-4,-3.3,3,14),c(2.3,-3.7,3.5,15)]],
  cn3:[[t(-6.2,-3.2,8,3.1,1),t(-.2,-4.4,10.8,3.4,2),t(6,-3.4,7.6,3,3)],[t(-8.9,.1,7,2.9,4),t(-3.4,.4,9.6,3.4,5),t(2.6,.3,7.4,2.9,6),t(8.2,.2,8.8,3.2,7)]],
  cn5:[[c(1.4,-2.9,2,16)],[c(-1.6,-1.8,2.1,17),c(2.9,-1.4,1.6,18)]],
  cn4:[[t(-.9,-2.6,9.4,3.2,8)],[t(-3.9,.2,6.8,2.7,9),t(2.3,.4,7.9,3.1,10)]],
  cn6:[[c(-4.2,-8,3.1,40),c(4.6,-7.2,2.9,41)],[c(.3,-5,5.5,42)]],
  cn7:[[t(-3.4,-4.4,9.4,3.1,43),c(3.4,-7.9,3.1,44)],[c(-4.9,-3.5,3,45),c(1.1,-4,3.5,46),t(6.4,.1,7.2,2.7,47)]],
};
const canopy=([back,front])=>{
  const gloom=front.map(o=>o.h?draw({...o,x:o.x+.4,y:o.y+.2,h:o.h*1.12,w:o.w*1.22}).line:draw({...o,x:o.x+.35,y:o.y-.1,rx:o.rx*1.17}).line).join('');
  return shape('cnc',join(back,'line'))+shape('cng',join(back,'shade')+gloom)+shape('cnc',join(front,'line'))
    +shape('cns',join(front,'shade'))+shape('cnl',join([...back,...front],'lit'))+shape('cnt',join([...back,...front],'tick'));
};
const TRUNK={
  oak:'M-.6 .1L-.3-3.6-2-5.6-.4-4.6.2-6 .6-3.8.7 .1Z',tall:'M-.5 .1L-.2-4-1.3-5.8-.1-5 .5-6.4.4-4 .5 .1Z',
  old:'M-1 .1Q.2-1.8-.5-3.6L-2.4-5.4-1-4.7-.2-3.6 1.2-5.8 1.2-3.6Q.2-1.8.9.1L1.6.4.2.2-.6.4Z',pole:'M-.4 .1L-.2-3 .2-3 .4 .1Z',
};
const TREES={ // the last three stand at the eaves and show more of their stems
  mk0:['oak',{x:.1,y:-7.6,rx:4.4,ry:3.7,seed:21}],mk1:['tall',{x:0,y:-8.2,rx:3.2,ry:4,seed:22}],mk2:['old',{x:.1,y:-7.1,rx:5,ry:2.9,seed:23}],
  mk3:['pole',t(0,-1.9,10,3.6,24)],mk4:['pole',t(0,-1.9,9.2,2.8,25)],
  mk6:['oak',{x:0,y:-8,rx:3.9,ry:3.4,seed:26}],mk7:['old',{x:.2,y:-7.8,rx:4.8,ry:2.6,seed:27}],mk8:['pole',t(0,-2.4,9.8,3.3,28)],
};
const tree=([trunk,o])=>`<ellipse class="trs" cx="1" cy=".3" rx="${n1((o.rx||o.w)*.68)}" ry=".7"/>`
  +shape('trb',TRUNK[trunk])+['line','shade','lit','tick'].map((k,i)=>shape(['cnc','cns','cnl','cnt'][i],draw(o)[k])).join('');
const SYMBOLS=[...Object.entries(CLUMPS).map(([id,o])=>[id,canopy(o)]),...Object.entries(TREES).map(([id,o])=>[id,tree(o)]),
  ['mk5','<ellipse class="trs" cx="1" cy=".3" rx="2" ry=".6"/>'+shape('cnw','M-.8 .1Q0-2-.5-4.2L-2.6-6.2-2.8-8-2.2-6.6-1.6-6-1.8-7.6-.6-5.2-.2-7.4-1-9.8.2-8 .6-10.4.7-7.4.5-5.4 2-7.2 2.2-8.6 2.4-7 3.6-7.8 1.9-5.9.8-4Q.4-2 .9.1L1.5.4 0 .2-1 .4Z')
    +shape('cnt','M0-1.2Q.3-2.6 0-4M.2-5.6L.2-7.2')]].map(([id,art])=>` <g id="${id}">${art}</g>\n`).join('');

// The Necromancer's shadow on the ground of his clearing, under the trees.
const GLOOM=' <radialGradient id="mirk-gloom"><stop stop-color="#1d2620" stop-opacity=".6"/><stop offset=".5" stop-color="#1d2620" stop-opacity=".34"/><stop offset="1" stop-color="#1d2620" stop-opacity="0"/></radialGradient>\n';

// ---------- the map around the trees ----------
const USE=/<use href="#([\w-]+)" transform="translate\(([\d.]+) ([\d.]+)\)(?: rotate\((-?[\d.]+)\))? scale\(([\d.]+)\)"(?: class="([^"]*)")?\/>/g;
const uses=s=>[...s.matchAll(USE)].map(([,id,x,y,a,s,cls])=>({id,x:+x,y:+y,a:a||'0',s:+s,cls:cls||''}));
function outline(d,steps=1){ // points along a path of cubic curves
  const v=d.match(/-?\d+(?:\.\d+)?/g).map(Number),out=[[v[0],v[1]]];
  for(let i=2;i+5<v.length;i+=6){const [px,py]=out.at(-1);for(let k=1;k<=steps;k++){const t=k/steps,u=1-t,b=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];
    out.push([b[0]*px+b[1]*v[i]+b[2]*v[i+2]+b[3]*v[i+4],b[0]*py+b[1]*v[i+1]+b[2]*v[i+3]+b[3]*v[i+5]])}}
  return out;
}
const inside=(x,y,P)=>{let hit=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[d,e]=P[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)hit=!hit}return hit};
const gap=(x,y,P)=>{let m=1e9;for(const p of P)m=Math.min(m,(p[0]-x)**2+(p[1]-y)**2);return Math.sqrt(m)};

function plant(html,trees){
  const edge=outline(html.match(/class="fwash f-dark[^"]*" d="([^"]+)"/)[1]),eaves=edge.filter((_,i)=>i%3===0),within=(x,y)=>inside(x,y,edge);
  const lane=(kind,steps)=>[...html.matchAll(new RegExp(`class="${kind}"[^>]* d="([^"]+)"`,'g'))].map(([,d])=>outline(d,steps).filter(([x,y])=>within(x,y))).filter(l=>l.length);
  const water=lane('rv',1).flat(),roads=lane('road road-(?:old|path)',12).flat();
  // Hills, webs and doors that the roof must leave open: centre, half width, height above, depth below.
  const open=[...html.matchAll(/<use href="#(gm|hl|web|raft)\d?" transform="translate\(([\d.]+) ([\d.]+)\)[^"]*scale\(([\d.]+)\)/g)].map(([,k,x,y,s])=>({x:+x,y:+y,...{gm:{w:14.5*s+1,up:23*s,down:3},hl:{w:8*s+1,up:7*s,down:3},web:{w:7,up:6,down:6},raft:{w:5,up:6,down:3}}[k]}))
    .concat([[1306,826],[1545,690],[1520,980],[1480,1050],[1510,725]].map(([x,y])=>({x,y,w:5,up:4,down:4}))).filter(o=>within(o.x,o.y));
  // Rivers keep wide banks; the crowns close in on both roads.
  const glade=(x,y,r,k=1)=>gap(x,y,water)<r+4*k||gap(x,y,roads)<r+2.2*k||open.some(o=>Math.hypot(Math.max(0,Math.abs(x-o.x)-o.w),y<o.y?Math.max(0,o.y-o.up-y):Math.max(0,y-o.y-o.down))<r-.8);

  // Shade of the roof: a warm light rim, uneven swells lit from the upper left, a gloomy heart that deepens towards Dol Guldur.
  const swell=(x,y)=>noise(x,y,41,20)+.62*noise(x,y,19,21);
  const tone=(x,y,lift=0)=>{
    const depth=clamp((gap(x,y,eaves)-5)/58,0,1),slope=clamp((swell(x-5,y-6)-swell(x+5,y+6))*1.5,-1,1),gloom=near(x,y,1438,1060,108),realm=near(x,y,1545,690,75);
    const v=.35+2.3*depth+3.1*gloom*(.4+.6*depth)+1.9*near(x,y,1440,1082,42)-1.9*realm-slope*1.7*(1-.6*gloom)+.7*noise(x,y,58,22)+(hash(x,y,5)-.5)*1.1-lift;
    const cool=Math.sin(x/41+2)+Math.sin(y/53+x/90)+(hash(x,y,6)-.5)*.9+2.4*realm-1.5*gloom-1.6*(1-depth)*(1-realm);
    return(cool>.45?'b':'a')+clamp(Math.round(v),0,5);
  };
  const spruce=(x,y)=>clamp(.36-(y-760)/420,.06,.5)+.5*near(x,y,1540,690,85);
  const pick=(x,y)=>{
    const h=hash(x,y,1),k=hash(x,y,2);
    if(near(x,y,1440,1082,30)>k*1.3+.1)return'mk5';
    if(gap(x,y-5,water)<6||h<.8&&!within(x,y)&&gap(x,y,eaves)>8)return k<.4?'mk3':'mk4'; // narrow at the water, spruces out in the open
    return h<spruce(x,y)?(k<.6?'mk3':'mk4'):y<800?(k<.45?'mk1':k<.8?'mk0':'mk2'):(k<.42?'mk2':k<.8?'mk0':'mk1');
  };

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
    if([...all,...rim].some(t=>Math.hypot(t.x-x,(t.y-y)*.7)<4.3+hash(p[0],p[1],8)*2.6)||glade(x,y-1,.5,.6)||glade(x,y-7*s,1.5,.5))continue;
    if(rim.filter(t=>Math.abs(t.x-x)<15&&Math.abs(t.y-y)<1.5).length>1)continue; // no row of three on one line
    const near=rim.filter(t=>Math.hypot(t.x-x,t.y-y)<15).map(t=>t.id),first={mk0:'mk6',mk1:'mk6',mk2:'mk7',mk3:'mk8',mk4:'mk8'}[pick(x,y)]||'mk5';
    rim.push({id:[first,'mk6','mk8','mk7'].find(id=>!near.includes(id))||first,x,y,a:String(Math.round(hash(x,y,9)*8-4)),s,cls:tone(x,y)+' rim'});
  }
  all.push(...rim);

  // Roof: big clumps first, then whatever still fits into the holes.
  const X0=1290,Y0=580,W=325,H=530,cover=new Uint8Array(W*H);
  const stamp=(x,y,r)=>{for(let j=Math.ceil(y-r);j<=y+r;j++)for(let i=Math.ceil(x-r);i<=x+r;i++)if((i-x)**2+(j-y)**2<=r*r&&i>=X0&&i<X0+W&&j>=Y0&&j<Y0+H)cover[(j-Y0)*W+i-X0]=1};
  const discs=(id,x,y,s)=>CLUMPS[id].flat().map(o=>o.h?[x+o.x*s,y+(o.y-o.h*.36)*s,o.w*s*1.05]:[x+o.x*s,y+o.y*s,o.rx*s]);
  for(const o of all)stamp(o.x,o.y-7*o.s,3.4*o.s);
  const roof=[];
  const behind=(t,x,y)=>t.y<y||t.y===y&&t.x<=x; // as painted below
  const fits=(id,x,y,s)=>discs(id,x,y,s).every(([cx,cy,r])=>within(cx,cy)&&within(cx+r-1.8,cy)&&within(cx-r+1.8,cy)&&!glade(cx,cy,r,id==='cn5'?.6:1)
    &&!rim.some(t=>behind(t,x,y)&&Math.hypot(t.x-cx,t.y-2-cy)<r+.5)&&!all.some(t=>!behind(t,x,y)&&Math.hypot(t.x-cx,t.y-.6-cy)<r-.6)&&!all.some(t=>behind(t,x,y)&&(Math.hypot(t.x-cx,t.y-7.4*t.s-cy)<r+.4||Math.hypot(t.x-cx,t.y-10*t.s-cy)<r)));
  const bare=(x,y)=>{let n=0,m=0;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){m++;n+=!cover[(Math.round(y)+j-Y0)*W+Math.round(x)+i-X0]}return n/m};
  // Share of a clump's crowns that would still fall on open ground: a clump that hides nothing is wasted.
  const gain=(id,x,y,s)=>{const d=discs(id,x,y,s);return d.filter(([cx,cy])=>bare(cx,cy)>.3).length/d.length};
  const put=(ids,x,y,least=0)=>{
    x=Math.round(x);y=Math.round(y);
    for(const id of ids){
      const s=Math.round((id==='cn3'||id==='cn4'?.86+hash(x,y,11)*.36:.8+hash(x,y,11)*.48)*20)/20;
      if(id==='cn5'&&roof.some(o=>o.id===id&&Math.hypot(o.x-x,o.y-y)<(o.cls.includes('hem')?6:13+hash(x,y,18)*12)))continue; // never a row of scrub
      if(!fits(id,x,y,s)||gain(id,x,y,s)<least)continue;
      const o={id,x,y,a:String(Math.round(hash(x,y,12)*7-3.5)),s,cls:tone(x,y-5)+(id==='cn5'?' d3':'')};
      roof.push(o);for(const d of discs(id,o.x,o.y,s))stamp(...d);
      return true;
    }
  };
  const BIG=['cn0','cn6','cn1','cn7'];
  const kinds=(x,y,big)=>{
    if(hash(x,y,13)<spruce(x,y)*.75)return big?['cn3']:['cn4','cn5'];
    if(!big)return hash(x,y,19)<.5?['cn2']:['cn2','cn5'];
    const i=Math.floor(hash(x,y,14)*4);return[...BIG.slice(i),...BIG.slice(0,i)];
  };
  for(let row=0,y=600;y<1108;y+=7.8,row++)for(let x=1296+(row%2)*10;x<1612;x+=20){
    const px=x+(hash(x,y,15)-.5)*11,py=y+(hash(x,y,16)-.5)*6;
    if(within(px,py-5))for(const [dx,dy] of [[0,0],[4,2],[-4,2],[0,-3],[3,-2],[-3,4]])if(put(kinds(px,py,true),px+dx,py+dy,.4))break;
  }
  // Low scrub hides the hem of the wash wherever no crown reaches it.
  for(const [x,y] of edge){
    if(bare(x,y)<.62||glade(x,y,.5,.6)||roof.some(o=>Math.hypot(o.x-x,o.y-1.5-y)<4.4)||[...all].some(t=>Math.hypot(t.x-x,t.y-y)<2))continue;
    const s=Math.round((.8+hash(x,y,23)*.4)*20)/20,o={id:'cn5',x:Math.round(x),y:Math.round(y+1.5),a:'0',s,cls:'a'+Math.floor(hash(x,y,24)*2.6)+' hem'};
    roof.push(o);for(const d of discs('cn5',o.x,o.y,s))stamp(...d);
  }
  // The rest of the budget closes the wide holes, the dark heart first.
  const holes=[];
  for(let y=596;y<1106;y+=2)for(let x=1296;x<1610;x+=2)if(within(x,y)&&!glade(x,y,1.6,.6))holes.push([x,y,Math.hypot(x-1438,y-1040)]);
  holes.sort((p,q)=>p[2]-q[2]);
  for(const limit of [.8,.55])for(const [x,y] of holes)if(roof.length+rim.length<LIMIT&&bare(x,y)>=limit)put(kinds(x,y,false),x,y+4+hash(x,y,17)*1.5);
  all.push(...roof);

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
  // On the ground: the Necromancer's shadow in the heart and on his clearing, kept inside the boundary.
  const ring=Array.from({length:36},(_,i)=>[Math.cos(i*10*DEG),Math.sin(i*10*DEG)*.8]);
  const shadow=(cx,cy,r)=>{while(ring.some(([a,b])=>!within(cx+a*r,cy+b*r)))r--;return`<ellipse class="mirk-gloom" cx="${cx}" cy="${cy}" rx="${r}" ry="${n1(r*.8)}" fill="url(#mirk-gloom)"/>\n`};
  const ground=shadow(1432,1002,90)+shadow(1440,1062,54);
  return{ground,trees:groups.map(g=>`<g class="bk" data-b="${g.key}">${g.list.map(use).join('')}</g>`).join('')};
}

export function mirkwood(html){
  html=html.replace(/^ <radialGradient id="mirk-gloom">.*\n/m,'').replace(/^ <g id="(?:cn|mk)\d">.*\n/gm,'').replace(/^ <g id="tr0">\n/m,m=>GLOOM+SYMBOLS+m);
  // The hand-set pines along the eaves join the sorted trees, or they would stand on top of the roof.
  let pines=[],wood;
  html=html.replace(/<g class="fringe-pine"[^>]*>\n([\s\S]*?)<\/g>\n/,(m,list)=>{pines=uses(list).map(o=>({...o,cls:'fr'}));return''});
  html=html.replace(/^(<g id="woodland-mirkwood"[^>]*>)(.*)(<\/g>)$/m,(m,a,s,z)=>{
    wood=plant(html,[...uses(s).filter(o=>!/^cn/.test(o.id)&&!/\brim\b/.test(o.cls)),...pines]);
    return a+wood.trees+z;
  });
  if(!wood)throw new Error('Missing the trees of Mirkwood');
  // Single trees make the edge now: no cast shadow, inner pools or drawn outline around the wash.
  return html.replace(/(<g class="forests">\n)(?:<path class="fshadow".*\n)?<path class="fwash f-dark(?: mirk)?"(.*\n)(?:<\w+ class="(?:mirk-\w+|fwash2)".*\n)*/,
    (m,g,d)=>`${g}<path class="fwash f-dark mirk"${d}${wood.ground}`).replace(/<path class="fcanopy" d="M1313,611Q.*\n/,'');
}
