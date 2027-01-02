import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';

const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
function selectHarness(overrides = {}, options = {}) {
  const calls = [];
  const c = vm.createContext({activeChapter:null, reading:{guard:false}, restoringURL:false,
    clearTimeout(){}, qTimer:null, dirPick:null, selected:null, MK:[],
    saveView(){calls.push('saved');}, location:{assign(url){calls.push(url);}},
    ringEl:{classList:{add(){}}}, renderPlace(){calls.push('place');}, mode(){},
    syncURL(){}, focusPanel(){}, sheetState:'half', lodPass(){},
    toast(){calls.push('warning');}, setDirSlot(slot,p){calls.push([slot,p.id]);}, ...overrides});
  vm.runInContext(app.slice(app.indexOf('function selectPlace('), app.indexOf('function nearby(')), c);
  c.selectPlace({id:'moria'},options);
  return calls;
}
test('clicking Moria loads its own map after saving the world viewport', () => {
  assert.deepEqual(selectHarness(), ['saved','/maps/moria/']);
});
test('restoring a world-map URL and choosing a directions endpoint do not redirect', () => {
  assert.deepEqual(selectHarness({restoringURL:true}), ['place']);
  assert.deepEqual(selectHarness({dirPick:'to'}), [['to','moria']]);
  assert.deepEqual(selectHarness({}, {stayOnMap:true}), ['place']);
  assert.deepEqual(selectHarness({activeChapter:{},reading:{guard:true}}), ['warning']);
});

test('submap camera preserves the zoom anchor, bounds pans and handles resize', async () => {
  const { fitCamera, zoomCamera, panCamera } = await import('../src/submap-camera.mjs');
  const fit = fitCamera(900,600);
  assert.equal(fit.scale, .6);
  const zoom = zoomCamera(fit,2,450,300,900,600);
  assert.equal((450-zoom.x)/zoom.scale, (450-fit.x)/fit.scale);
  assert.equal((300-zoom.y)/zoom.scale, (300-fit.y)/fit.scale);
  const edge = panCamera(zoom,10000,-10000,900,600);
  assert.equal(edge.x,0);
  assert.equal(edge.y,600-1000*edge.scale);
  const minimum = zoomCamera(zoom,0.001,450,300,900,600);
  assert.deepEqual(minimum, fit);
  const phone = panCamera(zoom,0,0,390,500);
  assert.ok(phone.x <= 0 && phone.y <= 0);
  assert.ok(Number.isFinite(fitCamera(0,0).scale));
});

test('Moria index remains readable without JavaScript and every landmark is addressable', () => {
  const html=readFileSync(new URL('../maps/moria/index.html',import.meta.url),'utf8');
  const articles=[...html.matchAll(/<article id="([^"]+)"[^>]*>/g)];
  assert.equal(articles.length,9);
  assert.equal(new Set(articles.map(a=>a[1])).size,9);
  for(const [,id] of articles){
    assert.ok(html.includes(`href="#${id}"`));
  }
  assert.ok(html.includes('href="/"'));
  assert.ok(html.includes('connecting passages, architecture and relative scale are reconstructed'));
  assert.ok(!/<article[^>]*\bhidden\b/.test(html));
});

test('both plates have nine distinct, visible targets, even on a narrow phone', async () => {
  const {fitCamera,landmarkCamera,WIDTH,HEIGHT}=await import('../src/submap-camera.mjs');
  const html=readFileSync(new URL('../maps/moria/index.html',import.meta.url),'utf8');
  for (const prefix of ['','art-']) {
    const points=[...html.matchAll(/<article id="([^"]+)"[^>]*>/g)].map(([tag,id])=>{
      function coords(field) {
        return tag.split('data-'+prefix+field+'="')[1].split('"')[0].split(' ').map(Number);
      }
      const [x,y]=coords('pin'), [tx,ty]=coords('target');
      const [left,top,width,height]=coords('bounds');
      assert.ok(left>=0 && top>=0 && left+width<=WIDTH && top+height<=HEIGHT,id);
      assert.ok(tx>=left && tx<=left+width && ty>=top && ty<=top+height,id);
      return {id,x,y,bounds:{x:left,y:top,width,height}};
    });
    for (const width of [290,345,360,738,1100]) {
      const height=width*HEIGHT/WIDTH;
      const {scale}=fitCamera(width,height);
      for (const p of points) {
        const message=prefix+p.id+' at '+width;
        const inset=(x,y)=>Math.min(x,y,width-x,height-y);
        assert.ok(inset(p.x*scale,p.y*scale)>=15,message);
        for(const q of points) if(p!==q) {
          assert.ok(Math.hypot(p.x-q.x,p.y-q.y)*scale>=35,message+' too close to '+q.id);
        }
        const view=landmarkCamera(p.bounds,width,height,prefix?1.7:Infinity);
        assert.ok(inset(p.x*view.scale+view.x,p.y*view.scale+view.y)>=15,'Selected '+message);
      }
    }
  }
});

test('the vector plate is self-contained, reproducible and shipped with the submap', async () => {
  const { drawMoria } = await import('./draw-moria.mjs');
  const svg = drawMoria();
  assert.equal(svg,drawMoria());
  assert.ok(svg.includes('viewBox="0 0 1500 1000"'));
  assert.ok(svg.includes('<title'));
  assert.ok(!/<image|<script|<foreignObject|<filter/.test(svg));
  assert.ok(Buffer.byteLength(svg)<600000, 'Keep the vector plate below 600 KB');
  assert.ok(readFileSync(new URL('../Dockerfile',import.meta.url),'utf8').includes('COPY maps /usr/share/nginx/html/maps'));
});

test('production serves both submap ES modules as JavaScript', () => {
  const nginx=readFileSync(new URL('../nginx.conf',import.meta.url),'utf8');
  for(const file of ['submap.mjs','submap-camera.mjs']){
    assert.ok(nginx.includes(`location = /src/${file} {\n    types { application/javascript mjs; }`),file);
  }
});

test('all Moria illustrations have provenance and are available offline', () => {
  const c={window:{}};
  vm.runInNewContext(readFileSync(new URL('../src/images.js',import.meta.url),'utf8'),c);
  const worker=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
  const html=readFileSync(new URL('../maps/moria/index.html',import.meta.url),'utf8');
  const css=readFileSync(new URL('../src/submap.css',import.meta.url),'utf8');
  const viewer=readFileSync(new URL('../src/submap.mjs',import.meta.url),'utf8');
  const rev=html.match(/submap\.css\?v=([\w-]+)/)[1];
  const files=['/maps/moria/', ...['submap.mjs','submap-camera.mjs','submap.css'].map(f=>'/src/'+f+'?v='+rev)];
  for(const key of ['moria','moriaPainting','moriaScenes']){
    const plate=c.window.ATLAS_MAP_IMAGES[key];
    for(const field of ['creator','source','rights','attribution']) assert.ok(plate[field]);
    const data=readFileSync(new URL('../'+plate.d,import.meta.url));
    if(key==='moria') assert.equal(data.toString('utf8',0,4),'<svg');
    else {
      assert.equal(data.toString('ascii',8,16),'WEBPVP8 ');
      assert.equal(data.readUInt16LE(26)&16383,plate.w);
      assert.equal(data.readUInt16LE(28)&16383,plate.h);
      assert.equal(plate.w/plate.h,1.5);
    }
    files.push('/'+plate.d+'?v='+rev);
  }
  for(const [,font] of css.matchAll(/url\('(\/assets\/fonts\/[^']+)'\)/g)) files.push(font);
  for(const file of files) {
    assert.ok(worker.includes(JSON.stringify(file)),file);
    assert.ok((html+css+viewer).includes(file.split('/').pop()),file);
  }
});

test('the Moria reading page offers a direct link to the regional map', async () => {
  const {buildOutputs}=await import('./generate-content.mjs');
  assert.ok(buildOutputs().get('places/moria/index.html').includes('href="/maps/moria/"'));
});

test('history restores the viewed place, centre and zoom after visiting another hall', async () => {
  const {captureView,restoreView,fitCamera,zoomCamera,panCamera}=await import('../src/submap-camera.mjs');
  const camera=panCamera(zoomCamera(fitCamera(900,600),3,650,300,900,600),-100,-80,900,600);
  const saved=captureView(camera,{width:900,height:600},'mazarbul');
  assert.equal(saved.place,'mazarbul');
  const restored=restoreView(saved,900,600);
  for(const key of ["x","y","scale"]) assert.ok(Math.abs(restored[key]-camera[key])<1e-9);
  const phone=restoreView(saved,390,500);
  assert.ok(Math.abs(phone.scale/fitCamera(390,500).scale-3)<1e-9);
  assert.equal(restoreView({zoom:NaN},900,600),null);
});

test('a panned view at maximum zoom survives fractional fit scales', async () => {
  const {captureView,restoreView,fitCamera,zoomCamera,panCamera}=await import('../src/submap-camera.mjs');
  const size={width:570,height:380};
  const zoomed=zoomCamera(fitCamera(570,380),6,285,190,570,380);
  const camera=panCamera(zoomed,65,0,570,380);
  const saved=captureView(camera,size,'bridge');
  assert.equal(saved.zoom,6);
  const restored=restoreView(saved,570,380);
  for(const key of ['x','y','scale']) assert.ok(Math.abs(restored[key]-camera[key])<1e-9);
});

test('map names stay within the viewport and do not cover each other or neighbouring pins', async () => {
  const {layoutLabels}=await import('../src/submap-camera.mjs');
  const points=[{id:'gate',x:15,y:100,width:100,height:20},{id:'hall',x:200,y:200,width:100,height:20},{id:'bridge',x:238,y:206,width:95,height:20},{id:'east',x:382,y:130,width:70,height:20}];
  const labels=layoutLabels(points,390,300,'bridge');
  assert.ok(labels.find(l=>l.id==='bridge'));
  const overlaps=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
  for(const a of labels){
    assert.ok(a.x>=4&&a.y>=4&&a.x+a.width<=386&&a.y+a.height<=296);
    for(const b of labels)if(a!==b)assert.ok(!overlaps(a,b),a.id+' / '+b.id);
    for(const p of points)assert.ok(!overlaps(a,{x:p.x-13,y:p.y-13,width:26,height:26}),a.id+' covers '+p.id);
  }
});

test('a zoom command cancels an in-progress drag before changing the camera', async () => {
  const source=readFileSync(new URL('../src/submap.mjs',import.meta.url),'utf8');
  const {fitCamera,zoomCamera}=await import('../src/submap-camera.mjs');
  const calls=[];
  const c=vm.createContext({size:{width:900,height:600},camera:fitCamera(900,600),zoomCamera,
    resetGesture(){calls.push('cancel');},storeMotion(){calls.push('save');},paint(){calls.push('paint');}});
  vm.runInContext(source.slice(source.indexOf('function zoom('),source.indexOf("$('#zoom-in').onclick")),c);
  c.zoom(2);
  assert.deepEqual(calls,['cancel','save','paint']);
  assert.equal(c.camera.scale,1.2);
});

test('new Moria pages cannot pair new markup with the previous cached viewer or artwork', () => {
  const html=readFileSync(new URL('../maps/moria/index.html',import.meta.url),'utf8');
  for(const asset of ['submap.css','submap.mjs','moria-section.svg'])assert.ok(html.includes(asset+'?v='),asset);
  const source=readFileSync(new URL('../src/submap.mjs',import.meta.url),'utf8');
  assert.match(source,/submap-camera\.mjs\?v=/);
});

test('bridge label can sit below its marker to leave the Balrog vignette visible', async () => {
  const {layoutLabels}=await import('../src/submap-camera.mjs');
  const [label]=layoutLabels([{id:'bridge',x:250,y:250,width:100,height:23,side:'below'}],500,500,'bridge');
  assert.ok(label.y>250,'Place the label below the encounter, not over the figures');
});

test('drawn hall passages join another passage, a room, or a gate instead of ending in open rock', () => {
  const source=readFileSync(new URL('./draw-moria.mjs',import.meta.url),'utf8');
  const passages=vm.runInNewContext(source.match(/const passages=(\[[\s\S]*?\n  \]);/)[1]);
  const mines=vm.runInNewContext(source.match(/const minePaths=(\[[\s\S]*?\n  \]);/)[1]);
  const halls=[...source.matchAll(/hall\((\d+),(\d+),(\d+),(\d+),/g)].map(m=>m.slice(1).map(Number));
  const points=d=>{let x=0,y=0;return [...d.matchAll(/([MLHV])([^MLHV]+)/g)].map(([,command,values])=>{
    const numbers=values.trim().split(/[ ,]+/).map(Number);
    if(command==='H')x=numbers[0];else if(command==='V')y=numbers[0];else [x,y]=numbers;
    return [x,y];
  });};
  const lines=[...passages,...mines.map(d=>[d,7])].map(([d,width])=>({points:points(d),width}));
  const distance=([x,y],[ax,ay],[bx,by])=>{
    const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(x-ax-t*dx,y-ay-t*dy);
  };
  const gaps=[];
  for(let i=0;i<passages.length;i++){
    const line=lines[i];
    for(const endpoint of [line.points[0],line.points.at(-1)]){
      const inRoom=halls.some(([x,y,w,h])=>endpoint[0]>=x&&endpoint[0]<=x+w&&endpoint[1]>=y&&endpoint[1]<=y+h);
      const atGateOrBridge=[[149,518],[1270,604]].some(p=>Math.hypot(p[0]-endpoint[0],p[1]-endpoint[1])<2);
      const joins=lines.some((other,j)=>j!==i&&other.points.slice(1).some((p,k)=>distance(endpoint,other.points[k],p)<=(line.width+other.width)/2));
      if(!inRoom&&!atGateOrBridge&&!joins)gaps.push(endpoint.join(','));
    }
  }
  assert.deepEqual(gaps,[],'Unconnected corridor ends in the rendered plate');
});

test('room doorways follow actual corridor crossings, including floor shafts', async () => {
  const {roomOpenings}=await import('./moria-geometry.mjs');
  const room={x:100,y:100,w:100,h:60,outline:[[100,160],[100,100],[200,100],[200,160]]};
  const routes=[['M80 140H130',12],['M170 150V190',8],['M50 70H90',12]];
  const openings=roomOpenings(routes,[room]);
  assert.deepEqual(openings.map(({x,y})=>[x,y]),[[100,140],[170,160]]);
  assert.equal(openings[0].width,12);
  assert.equal(openings[1].dy,1);
});

test('every hall and mine branch is reachable from the western entrance', async () => {
  const {passagePoints,roomOpenings}=await import('./moria-geometry.mjs');
  const source=readFileSync(new URL('./draw-moria.mjs',import.meta.url),'utf8');
  const passages=vm.runInNewContext(source.match(/const passages=(\[[\s\S]*?\n  \]);/)[1]);
  const mines=vm.runInNewContext(source.match(/const minePaths=(\[[\s\S]*?\n  \]);/)[1]);
  // The bridge is a separately drawn span between the second hall and exit stairs.
  const routes=[...passages,...mines.map(d=>[d,7]),['M1150 601H1270',8]];
  const rooms=[...source.matchAll(/hall\((\d+),(\d+),(\d+),(\d+),/g)].map(m=>{
    const [x,y,w,h]=m.slice(1).map(Number);return {x,y,w,h,outline:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]};
  });
  const points=routes.map(([d])=>passagePoints(d));
  const distance=([x,y],[ax,ay],[bx,by])=>{
    const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(x-ax-t*dx,y-ay-t*dy);
  };
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const close=(a,b,c,d,pad)=>{
    if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return true;
    return Math.min(distance(a,c,d),distance(b,c,d),distance(c,a,b),distance(d,a,b))<=pad;
  };
  const edges=Array.from({length:routes.length+rooms.length},()=>[]);
  const join=(a,b)=>{edges[a].push(b);edges[b].push(a);};
  for(let i=0;i<routes.length;i++){
    for(let j=i+1;j<routes.length;j++)if(points[i].slice(1).some((b,k)=>points[j].slice(1).some((d,l)=>close(points[i][k],b,points[j][l],d,(routes[i][1]+routes[j][1])/2))))join(i,j);
    for(const [j,room]of rooms.entries())if(points[i].some(([x,y])=>x>=room.x&&x<=room.x+room.w&&y>=room.y&&y<=room.y+room.h)||roomOpenings([routes[i]],[room]).length)join(i,routes.length+j);
  }
  const reached=new Set([0]),queue=[0];
  while(queue.length)for(const next of edges[queue.shift()])if(!reached.has(next)){reached.add(next);queue.push(next);}
  const disconnected=edges.flatMap((_,i)=>reached.has(i)?[]:[i<routes.length?routes[i][0]:`hall ${rooms[i-routes.length].x},${rooms[i-routes.length].y}`]);
  assert.deepEqual(disconnected,[],'Disconnected chambers or mine networks');
});

test('vertical walking passages have access flights, including the exit below the small arch hall', async () => {
  const {verticalAccess}=await import('./moria-geometry.mjs');
  assert.equal(typeof verticalAccess,'function');
  const room={x:618,y:492,w:132,h:30};
  const access=verticalAccess([['M740 515V548',9],['M445 482V557',13],['M396 695V746',7]],[room]);
  assert.ok(access.some(a=>a.x===740&&a.top<=523&&a.bottom>=547&&a.kind==='stairs'));
  assert.ok(access.some(a=>a.x===445&&a.top===482&&a.bottom===557));
  const crossing=verticalAccess([['M740 480V548',9]],[room]);
  assert.ok(crossing.some(a=>a.top<=492&&a.bottom>=522),'A roof entrance needs stairs continuing through the room to its floor');
  assert.ok(access.some(a=>a.x===396&&a.kind==='ladder'),'Mine shafts use a distinct ladder symbol');
});

test('the cave troll fits beneath the gallery vault and inside its end wall', async () => {
  const {moriaFigureScenes}=await import('./draw-moria-figures.mjs');
  const [,x,y,scale]=moriaFigureScenes().match(/id="cave-troll" transform="translate\((\d+) (\d+)\) scale\(([\d.]+)\)"/).map(Number);
  // Conservative bounds of the actual silhouette, including the raised club.
  assert.ok(x+50*scale<1015,'Troll overlaps the end wall');
  const roofAt=px=>{const t=(px-854)/176;return 452-62*t*(1-t);};
  assert.ok(y-90*scale>=Math.max(roofAt(x-50*scale),roofAt(x+50*scale)),'Troll protrudes through the sloping vault');
  assert.ok(y<=469,'Feet must rest within the gallery floor');
});

test('labels protect illustrated scenes even when their usual preferred position is free', async () => {
  const {layoutLabels}=await import('../src/submap-camera.mjs');
  const protectedArt={x:100,y:100,width:260,height:170};
  const labels=layoutLabels([{id:'bridge',x:230,y:280,width:100,height:23}],500,500,'bridge',[protectedArt]);
  assert.equal(labels.length,1);
  assert.ok(labels[0].y>=273,'A label must not cover the figures above the bridge');
});

test('landmark framing makes mobile details readable while keeping the complete scene in view', async () => {
  const {landmarkCamera,fitCamera}=await import('../src/submap-camera.mjs');
  assert.equal(typeof landmarkCamera,'function');
  const scene={x:1100,y:495,width:210,height:180};
  for(const [width,height]of [[390,350],[1100,600]]){
    const camera=landmarkCamera(scene,width,height);
    assert.ok(camera.scale>fitCamera(width,height).scale*2);
    assert.ok(scene.x*camera.scale+camera.x>=19);
    assert.ok((scene.x+scene.width)*camera.scale+camera.x<=width-19);
    assert.ok(scene.y*camera.scale+camera.y>=19);
    assert.ok((scene.y+scene.height)*camera.scale+camera.y<=height-19);
  }
  assert.ok(landmarkCamera({x:0,y:0,width:0,height:0},390,350).scale>0);
});

test('furnishing bays leave roof stairs and raised side entrances clear', async () => {
  const {furnishingFits}=await import('./moria-geometry.mjs');
  assert.equal(typeof furnishingFits,'function');
  const room={x:394,y:550,w:130,h:35};
  const openings=[{x:394,y:561,dx:1,dy:0,width:11,room},{x:445,y:550,dx:0,dy:1,width:13,room},{x:524,y:561,dx:1,dy:0,width:13,room}];
  assert.equal(furnishingFits(402,24,openings),false,'Left entrance landing');
  assert.equal(furnishingFits(429,24,openings),false,'Central descending stairs');
  assert.equal(furnishingFits(483,24,openings),false,'Right entrance stair');
  assert.equal(furnishingFits(460,16,openings),true,'Remaining storage space');
});

test('the drummer fits below the complete curved vault without standing in the floor opening', async () => {
  const {moriaFigureScenes}=await import('./draw-moria-figures.mjs');
  const [,x,y,scale]=moriaFigureScenes().match(/id="orc-drummer" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"/).map(Number);
  const roofAt=px=>{const t=(px-859)/83;return 642-62*t*(1-t);};
  assert.ok(y-92*scale>Math.max(roofAt(x-25*scale),roofAt(x+39*scale))+1,'Drummer crosses the curved roof');
  assert.ok(y>=651&&y<=655,'Drummer must stand at the room floor');
  assert.ok(x-25*scale>905||x+39*scale<895,'Keep the floor opening at x900 clear');
});

test('all mine carts stand on the floor of a drawn horizontal mine passage', async () => {
  const {drawMoriaScenes}=await import('./draw-moria-scenes.mjs');
  const {passagePoints}=await import('./moria-geometry.mjs');
  const source=readFileSync(new URL('./draw-moria.mjs',import.meta.url),'utf8');
  const mines=vm.runInNewContext(source.match(/const minePaths=(\[[\s\S]*?\n  \]);/)[1]);
  const segments=mines.flatMap(d=>{const ps=passagePoints(d);return ps.slice(1).map((p,i)=>[ps[i],p]);});
  const carts=[...drawMoriaScenes().matchAll(/href="#mine-cart" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"/g)];
  assert.equal(carts.length,4);
  for(const [,sx,sy,ss]of carts){
    const x=+sx,y=+sy,scale=+ss;
    assert.ok(segments.some(([[ax,ay],[bx,by]])=>ay===by&&x-13*scale>Math.min(ax,bx)&&x+13*scale<Math.max(ax,bx)&&Math.abs(y+1.5*scale-(ay+2.6))<.7),`Cart at ${x},${y} is not grounded on a mine floor`);
  }
});

test('storage vessels rest on the room floor and leave access routes clear', async () => {
  const {drawMoria}=await import('./draw-moria.mjs');
  const svg=drawMoria();
  const vessels=[...svg.matchAll(/d="M([\d.]+) ([\d.]+)q-2-8 4-10v-3h5v3q6 3 4 10z"/g)];
  assert.equal(vessels.length,7);
  for(const [,x,y]of vessels){
    assert.ok(+y>=649&&+y<=651,`Vessel at ${x},${y} floats above the floor`);
    assert.ok(+x>594&&+x+13<694,'Vessels must leave both stair entrances and the floor shaft clear');
  }
});

test('every Endless Stair tread mark remains within its narrowed flight', () => {
  const source=readFileSync(new URL('./draw-moria.mjs',import.meta.url),'utf8');
  const loop=source.slice(source.indexOf('for(let k=1;k<10;k++){'),source.indexOf("path(`M${n(cx-2)}"));
  const strokes=[];vm.runInNewContext(loop,{cx:810,y:500,line:(x,y,x2,y2)=>strokes.push([x,y,x2,y2])});
  assert.equal(strokes.length,9);
  for(const [x]of strokes)assert.ok(x>801&&x<819,`Tread at ${x} protrudes outside the 18-unit flight`);
});

test('stair landings meet corridor floors instead of ending at their centre lines', async () => {
  const {accessLandings}=await import('./moria-geometry.mjs');
  assert.equal(typeof accessLandings,'function');
  const routes=[['M340 449H446',17],['M356 449V492H574',12]];
  const flight=accessLandings({x:356,top:449,bottom:492,width:12},routes,[]);
  assert.ok(Math.abs(flight.top-456.6)<.01);
  assert.ok(Math.abs(flight.bottom-497.1)<.01);
  const room={x:327,y:500,w:184,h:35};
  const floor=accessLandings({x:445,top:535,bottom:557,width:13},[['M445 557H575',13]],[room]);
  assert.equal(floor.top,535,'A room floor is already the correct landing height');
});

test('freestanding braziers rest on hall floors and leave the store shaft clear', async () => {
  const {drawMoriaScenes}=await import('./draw-moria-scenes.mjs');
  const source=readFileSync(new URL('./draw-moria.mjs',import.meta.url),'utf8');
  const rooms=[...source.matchAll(/hall\((\d+),(\d+),(\d+),(\d+),/g)].map(m=>m.slice(1).map(Number));
  const fires=[...drawMoriaScenes().matchAll(/href="#brazier" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"/g)].filter(m=>+m[1]>0);
  assert.equal(fires.length,3);
  for(const [,sx,sy,ss]of fires){
    const x=+sx,y=+sy;
    assert.ok(rooms.some(([rx,ry,w,h])=>x>=rx&&x<=rx+w&&Math.abs(y-ry-h)<1),`Brazier at ${x},${y} floats above its floor`);
    if(y>640&&y<660)assert.ok(x-4*ss>706,'Brazier blocks the store floor shaft');
  }
});
