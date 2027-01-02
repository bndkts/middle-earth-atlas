// Exposed ridges and the cut face share a silhouette. The layer beneath it
// carries the passage network. The three peaks catch light from the upper left.
const skyline = 'M83 527L96 509 104 507 116 486 139 471 150 460 169 465 177 450 203 441 231 403 243 405 260 423 280 407 286 392 296 391 308 364 328 348 341 323 353 333 377 301 388 273 399 268 416 222 424 215 435 188 444 189 457 149 465 158 476 185 483 181 495 216 516 223 531 256 545 263 558 287 581 260 596 253 601 243 614 248 630 271 651 242 662 213 669 218 687 191 704 208 718 178 728 170 736 155 760 166 766 164 780 132 793 126 801 111 823 109 829 126 838 121 850 138 862 133 874 142 894 192 901 185 915 220 934 228 948 242 970 211 977 210 996 192 1011 218 1023 214 1039 230 1050 209 1062 201 1072 170 1083 158 1090 178 1102 172 1116 207 1130 214 1145 239 1148 259 1175 285 1186 314 1195 318 1212 296 1225 316 1244 329 1262 367 1286 375 1299 409 1313 410 1323 429 1334 439 1349 424 1362 452 1371 452 1384 466 1405 471 1413 489 1427 496 1432 517 1445 540';
const fault = 'L1445 561 1434 577 1439 583 1427 617 1434 629 1423 648 1427 669 1412 688 1417 702 1404 730 1406 741 1394 759 1395 797 1407 811 1397 817 1409 844 1392 864 1390 879 1351 894 1319 898 1303 910 1260 917 1229 913 1215 921 1166 919 1119 939 1077 945 1062 938 1020 947 968 942 940 950 900 947 880 956 846 954 826 960 785 949 756 957 728 951 685 958 646 943 605 943 581 932 549 937 503 930 487 936 441 926 416 931 407 925 362 927 313 917 304 920 279 913 254 921 218 914 202 916 181 903 139 900 116 877 104 876 90 848 97 821 82 795 97 767 92 754 100 728 89 702 95 691 85 661 99 649 94 628 82 619 91 591 83 573 75 577 68 550Z';
export const mountain = skyline + fault;

export function drawLandscape({s,path,random,n}) {
  const ink=(d,width=1,opacity=1,colour='#443c32')=>
    path(d,`fill="none" stroke="${colour}" stroke-width="${width}" opacity="${opacity}"`);
  const wash=(d,colour,opacity=1)=>path(d,`fill="${colour}" opacity="${opacity}"`);

  s.push(`<defs>
 <linearGradient id="mist" x2="0" y2="1"><stop stop-color="#dbd6bd"/><stop offset=".62" stop-color="#dbd6bd"/><stop offset=".96" stop-color="#dbd6bd" stop-opacity="0"/></linearGradient>
 <linearGradient id="stone" x2="0" y2="1">
  <stop stop-color="#f8f2de"/><stop offset=".25" stop-color="#dfd0ad"/>
  <stop offset=".52" stop-color="#d8c39b"/><stop offset="1" stop-color="#b39e7a"/>
 </linearGradient>
 <linearGradient id="snow" x2="0" y2="1">
  <stop stop-color="#fffdf0"/><stop offset=".28" stop-color="#f3f0e2"/>
  <stop offset=".69" stop-color="#c1beb0"/><stop offset="1" stop-color="#a1a48e"/>
 </linearGradient>
 <pattern id="bedding" width="67" height="51" patternUnits="userSpaceOnUse" stroke="#584937" stroke-width=".58" fill="none" stroke-opacity=".44">
  <path d="M5 11l13-5 5-1m6-4-7 3M43 40l13-3m-7 4 5-2M9 29l5-3 6-1m16-9 4-2m-5 14 8-2 2 1m11-15 5-1m-47 34 3-1"/>
  <path d="M44 21l2-1M8 3h1m1 18 2-1m20 13 3-1m-4 9 2 1m16-36 1 4M6 39h3m50-12h2" stroke-width="1"/>
 </pattern>
 <pattern id="cross" width="11" height="19" patternUnits="userSpaceOnUse" stroke="#302d28" stroke-width=".72" fill="none">
  <path d="M-5 3l7 14L3 19M3 0l8 14 3 6M8 0l3 5 1 3M0 10l5 8M3 0l-3 7-5 10M5 19l7-15M2 14l5-9" stroke-opacity=".48"/>
 </pattern>
 <g id="distant-spur">
  <path d="M-75 76l6-12 9-9 11 3 10-19 6-2 5-16 7 11 6-4 9-23 6-5 8 20 4-4 15 26 9-3 5 10 5 1 6 13 14 2 15 17-70 5Z" fill="url(#mist)"/>
  <path d="M0 0l8 20 4-4 15 26 9-3 5 10 5 1 6 13-9 8-18-15 7 13-21-26 5 19L-2 31l4-13ZM-28 21l7 11-2 12 9 12-15-9Z" fill="#9ea296"/>
  <path d="M-69 64l9-9 11 3 10-19 6-2 5-16 7 11 6-4 9-23 6-5 8 20 4-4 15 26 9-3 5 10 5 1 6 13 14 2 15 17M-31 31l-4 9-9 13M1 4l-3 20-9 15 3-11-11 20m28-27 4 11 10 11m-20-19 2 8 8 11m1-19 7 13M-23 42l-12 17M4 35l-5 6-3 10" fill="none" stroke="#665f50" stroke-width="1.1"/>
  <path d="M0 5l2 9 2 3m-2 1 6 12 3 1M-1 24l8 13 1 4m-10-12 8 13m-8-10 4 10m12-21 7 13m-8-8 9 13m-7-8 4 9 8 9m-6-4 3 6m-50-23 2 11m-3-7 1 9m1-1 5 10m-9-13 3 9 4 4m6-4 10-14M-38 49l-6 10m78-16 7 11m-8-5 5 10m-13-10 12 13m-95-2 13 5m-6-2 7 5m28-14 3-7 5-4m-10 16 6-11" fill="none" stroke="#525046" stroke-width=".66"/>
 </g>
 <g id="eagle" stroke-linejoin="round">
  <path d="M-3-1Q-9-7-16-9l-10-8 3 6-5-3 6 7-5-2 8 6-5-1Q-12 3-3 2l-4 3 7 2 2-4Q8 9 19 8l-4-1h9l-4-2 9 1-7-3Q10 3 3-1l1-2-2-1-2 2Z" fill="#584c3c" stroke="#3b362e" stroke-width="1"/>
  <path d="M-19-7l7 6m-2-5 7 5M6 3l8 3m-4-3 8 2M0 1l2-1" fill="none" stroke="#cbaf80" stroke-width=".8"/>
 </g>
 <g id="fir">
  <path d="M-1 0l.6-31h.8L1 0Z" fill="#423d2d"/>
  <path d="M0-41l1 7 2 4-2-1 3 6-2-1 3 6-2-1 2 3 2 3-4-2 4 6-2-1 4 6-6-2 3 4-6-2-7 3 3-5-5 2 5-6-3 1 4-6-4 2 5-8-3 2 4-7-2 1 3-6Z" fill="currentColor" stroke="#3d4032" stroke-width=".65"/>
  <path d="M0-33v27l6 1-3-3 6 2-5-5 3 1-5-7 5 2-4-6 2 1-3-6 2 1Z" fill="#25382e" fill-opacity=".72"/>
  <path d="M-6-7l5-5m-4 0 5-6m-4-1 4-5M-2-26l2-4" fill="none" stroke="#ceca9f" stroke-width=".8"/>
 </g>
 <g id="cloud-bank">
  <path d="M1 25Q17 22 27 23Q35 17 42 17Q46 9 62 12Q74-4 90 4Q104 1 107 10Q126 9 134 16Q145 15 158 20L190 24 126 25 86 31 34 27Z" fill="#fffbed" fill-opacity=".88"/>
  <path d="M1 25Q17 22 27 23Q35 17 42 17Q46 9 62 12Q74-4 90 4Q104 1 107 10Q126 9 134 16Q145 15 158 20L190 24M35 25l46 1 10-2 53-1M52 29l23 1m-15-15q9-4 18 1m26 3q8-6 19-4m-47-6 3-1" fill="none" stroke="#695942" stroke-width=".8"/>
  <path d="M26 26h34m4-5h12m4 0 23-2m39 5h58M9 29h30m5 3h13m24-1h43m-10-3h40m-41 6h21" stroke="#897a61" stroke-width=".65"/>
 </g>
</defs>`);

  // Small cuts behind the peaks give scale. Leave both corners clear for the atlas.
  s.push('<g stroke-linecap="round" stroke-linejoin="round">');
  for(const [x,y,scale] of [[255,219,1.15],[1129,211,.84],[506,124,.67],[1350,297,.55],[127,309,.69]])
    s.push(`<use href="#cloud-bank" transform="translate(${x} ${y}) scale(${scale})" opacity=".58"/>`);

  s.push('<g opacity=".48">');
  for(const [x,y,width,height] of [
    [189,339,1.5,1.7],[311,274,1.32,1.5],[392,246,1,1.3],[548,213,1.4,1.4],[618,180,1.3,1.6],
    [924,146,1.77,1.5],[1024,181,1.23,1.3],[1199,233,1.28,1.32],[1263,274,1,1.2],[1325,330,1.3,1.3]
  ]) s.push(`<use href="#distant-spur" transform="translate(${x} ${y}) scale(${width} ${height})"/>`);
  s.push('</g>');
  s.push('<use href="#eagle" transform="translate(255 185) scale(.93)"/><use href="#eagle" transform="translate(1213 165) scale(-.64 .64)"/>');
  ink('M293 194q5-1 8 3l8-5M247 208q4-1 8 2l6-3M1186 173q5 0 8 3l5-4',1.24,.88);

  // Soft folds of lower country recede beyond the two entrances.
  const foothills=[
    'M56 505Q75 476 88 471T146 432L159 434 187 420 203 420 231 403 251 397 277 381 332 368',
    'M1280 376Q1338 388 1386 436L1406 442 1419 452 1429 449 1453 464'
  ];
  wash(foothills[0]+'L298 457 82 524 45 534 49 525 39 527 51 515 39 520Z','#acb091',.56);
  wash(foothills[1]+'L1449 469 1454 474 1448 476 1456 488 1469 498 1453 496 1456 505 1433 516 1333 480Z','#b6b790',.61);
  for(const d of foothills)ink(d,.93,.74,'#696453');
  ink('M60 506q61-55 104-55m-66 16 41-17m-3 8 60-27M161 438l33-6m-9-5 33-10M42 478l80-3m-51-3 15-2m24 0 25-2M1370 436l38 16 7 9 33 4m-19-7 13 2m-65-5 29 9m-16-3 34 15m-17 1 34 3',.79,.65);
  for(const [x,y,w,h] of [[85,451,1.08,.61],[212,371,.63,.54],[1251,391,.71,.62],[1367,424,.5,.5]])
    s.push(`<use href="#cloud-bank" transform="translate(${x} ${y}) scale(${w} ${h})" opacity=".8"/>`);

  path(mountain,'fill="url(#stone)" stroke="#4e4536" stroke-width="1.6"');
  s.push('<g clip-path="url(#mountain)">');
  // The cut follows bedding rather than a horizontal baseline. The darker edge
  // is a broken etcher's burr, more pronounced on the shaded eastern side.
  const exposed=skyline+'L1417 546 1341 472 1292 433 1244 420 1201 366 1143 349 1099 285 1047 270 981 285 942 266 880 256 844 230 777 240 733 271 694 263 621 295 549 300 496 332 453 373 393 396 317 428 266 450 205 486Z';
  path(exposed,'fill="url(#snow)"');

  const spurs = [
    // In each triplet the third coordinate is the projected width of the shadow.
    [[234,401,0],[233,415,16],[204,454,22],[176,477,4]],
    [[341,321,0],[337,353,32],[324,383,27],[288,419,28],[272,441,0]],
    [[457,149,0],[451,198,28],[451,224,43],[422,267,52],[432,268,48],[408,320,43],[382,353,34],[348,379,30],[327,418,0]],
    [[434,189,0],[422,233,10],[387,286,23],[365,345,0]],
    [[482,179,0],[485,215,16],[502,242,22],[514,275,29],[498,320,8]],
    [[600,242,0],[583,270,24],[551,298,0]],
    [[686,187,0],[678,216,18],[641,273,0]],
    [[736,154,0],[734,180,38],[718,214,21],[701,239,16],[666,270,0]],
    [[802,109,0],[794,146,12],[775,177,20],[780,185,13],[754,218,14],[726,261,0]],
    [[822,104,10],[842,158,22],[844,183,42],[859,232,57],[848,230,51],[883,259,40],[927,276,6]],
    [[862,128,0],[880,165,11],[872,167,15],[903,218,10],[900,220,14],[930,246,0]],
    [[996,190,0],[988,226,28],[966,265,14],[955,277,0]],
    [[1083,157,0],[1086,187,26],[1079,212,37],[1093,244,36],[1092,260,32],[1112,281,34],[1147,342,36],[1193,370,0]],
    [[1073,171,0],[1056,222,21],[1018,263,7],[1006,279,0]],
    [[1212,296,0],[1200,338,38],[1227,391,47],[1267,413,19],[1281,435,0]],
    [[1265,370,0],[1283,405,15],[1310,434,2]],
    [[1348,421,0],[1348,446,19],[1377,471,0]]
  ];
  for (const spine of spurs) {
    const crest='M'+spine.map(([x,y])=>x+' '+y).join(' ');
    const shadow=crest+' '+spine.toReversed().map(([x,y,w])=>(x+w)+' '+y).join(' ')+'Z';
    wash(shadow,'#536065',.49);
    ink(crest,1.3,.96);
    let dark='',light='',snow='',shards='';
    for (let i=1;i<spine.length;i++) {
      const [x0,y0,w0]=spine[i-1],[x1,y1,w1]=spine[i];
      const count=Math.ceil(Math.hypot(x1-x0,y1-y0)/2.9);
      for (let j=0;j<count;j++){
        const t=(j+random()*.35)/count;
        const x=n(x0+(x1-x0)*t),y=n(y0+(y1-y0)*t),w=(w0+(w1-w0)*t)*(.4+random()*.7);
        const h=w*(.62+random()*.5);
        // The small interrupted stroke at a fault line catches the snow.
        dark+=`M${x} ${y}l${n(w*.34)} ${n(h*.52)} ${n(w*.26)} ${n(h*.08)} ${n(w*.4)} ${n(h*.4)}`;
        if(w>12&&j%3===0)shards+=`M${x} ${y}l${n(w*.39)} ${n(h*.49)} ${n(w*.25)} ${n(h*.08)} ${n(-w*.26)} ${n(-h*.03)}Z`;
        const len=n(5+random()*15);
        if(random()>.5) light+=`M${n(x-1)} ${y}l-${n(len*.7)} ${len}`;
        if(w>12&&random()>.55) snow+=`M${n(x+w*.6)} ${n(y+h*.6)}l${n(w*.33)} ${n(h*.44)}`;
      }
    }
    if(shards)wash(shards,'#303a3e',.76);
    ink(dark,.93,.91,'#343638');
    if(light)ink(light,.75,.73);
    if(snow)ink(snow,1,.84,'#fffcec');
  }
  // Narrow gullies and pools of snow cross the spurs.
  wash('M455 151l-16 56 1-12-19 31 3-15 16-33ZM451 197l-15 44-27 32 10-25 6 3 11-32 5 3ZM429 269l-22 59-4-16-33 42 18-40 7 3ZM797 114l-8 25-35 45 4-13-37 34 11-27 5 4 8-23ZM818 111l14 55-4-7 7 52-12-21-6 15-3-50ZM1073 181l-20 52-33 31 18-37 4 3 18-31Z','#fffef2',.92);
  ink('M450 186l-15 40-12 7-11 30-7 6m14-20-21 56-23 39m65-135 4-9M402 268l-8 28-17 19-4 13-13 18M348 332l9 17-11 45m73-67-31 39-2 10-48 38m50-56-8 6M659 246l16-40-7 11M792 132l-11 26-21 27 2 6-27 36-4 16M784 131l-7 21-4-3-23 31M841 153l-3 14 13 42m-11-63 7 12M1076 180l-17 51-8 4-21 26m47-68-10 42-16 18m-29-24-9-9m103 32 15 25 1 15 21 24m75 34 24 44 14 7',1.05,.95);
  ink(skyline,1.85);
  path(mountain,'fill="url(#bedding)" opacity=".55"');

  // Fine shadows taper across the snow. Lines break intermittently at faults
  // and resume on the other side, leaving the steepest slopes in white.
  let shadowCuts='',scars='';
  for(const [x,y,dx,dy,width,sign] of [
    [300,393,40,-66,14,1],[336,373,40,-62,21,1],[393,287,38,-80,18,1],
    [411,266,45,-112,11,.6],[444,206,-75,141,18,1],[470,190,41,98,24,-.33],
    [513,244,27,51,13,1],[548,294,43,-35,7,.6],[625,283,66,-91,16,1.1],
    [716,224,31,-54,16,.91],[738,238,58,-112,18,.74],[839,140,31,86,24,-.73],
    [864,140,64,111,12,-.45],[944,264,53,-68,12,.7],[1023,249,55,-76,17,.57],
    [1085,162,20,103,23,.81],[1124,220,68,124,17,-.41],[1201,319,35,53,18,1],
    [1233,340,56,63,12,-.3],[1345,439,20,32,8,-.25]
  ]){
    const count=Math.ceil(Math.hypot(dx,dy)/3.35);
    for(let i=0;i<count;i++){
      const t=i/count,px=n(x+t*dx+random()*3),py=n(y+t*dy+random()*3);
      const len=n(width*Math.sin(Math.PI*t)*(.32+random()*.9));
      shadowCuts+=`M${px} ${py}l${n(len*sign)} ${len}`;
      if(i%2===0)scars+=`M${n(px+3)} ${py}l${n(2*sign)} 3`;
    }
  }
  ink(shadowCuts,.67,.67,'#3f403b');ink(scars,.93,.77,'#fef9dd');

  // Long shallow folds describe geology, deliberately distinct from passages.
  for(let i=0;i<16;i++){
    const y=370+39*i,offset=41*Math.sin(i*.47);
    let d=`M51 ${y}`;
    for(let x=71;x<=1480;x+=23){
      const py=y+offset+Math.sin(x/143+i*.31)*25+Math.cos(x/62+i*.32)*7;
      d+=`L${x} ${n(py+random()*6)}`;
    }
    wash(d+'v22H51Z','#76664a',.046);
    ink(d,.94,.33);
    s.push(`<g transform="translate(-5 ${n(2+random()*5)})">`);
    ink(d,.57,.29);
    s.push('</g>');
  }
  for(const [width,opacity] of [[128,.14],[71,.24],[28,.45]]) {
    ink('M1445 540'+fault.slice(0,-1),width,opacity,'url(#cross)');
  }
  let cracks='';
  for(let i=0;i<84;i++){
    const x=56+random()*1392,y=311+random()*605;
    const dx=Math.round(random()*38-19),dy=Math.round(random()*22+13);
    cracks+=`M${n(x)} ${n(y)}l${dx} ${dy} -5 9 12 13-1 7m-11-20-10 1-2 5`;
  }
  ink(cracks,.85,.38);

  // Narrow, uneven bands of shale end in the exposed outer edges. Keep the
  // centre open so the mine galleries still read at the scale of a phone.
  const shelves=[
    'M66 635l54-20 23 5 39-12 93-4-58 7-20 6-45 3-34 11Z',
    'M68 714l32 2 52-21 31-4 49-18 25 3-71 21-48 12-61 27Z',
    'M61 789l59-17 17 2 39-11-25 11-68 30Z',
    'M74 866l76-15-50 24Zm44 32 126-20 26 3 67-8-35 9-51 1-104 25Z',
    'M257 929l47-18 126-15 51-12-47 20-84 6-65 19Z',
    'M326 951l119-30 137-11 38 1-104 13-38 10-28-3-93 24Z',
    'M547 955l71-34 32-5 80 10-63-4-28 5-28 16Z',
    'M1032 947l64-19 91-16-29 12-75 21Z',
    'M1224 912l93-42 21 7 28-14 54-45-38 49-21 8-84 29Z',
    'M1248 856l86-45 34-32 19 2 34-68-15 61-16 21-24-3-41 28Z',
    'M1264 790l59-36 35-45 26-9 47-49-31 50-42 21-12 20-38 33Z',
    'M1254 702l57-40 27-48 67-54-53 56-23 42-33 13Z',
    'M1204 414l31 12 48 10-27 4-36-14Z',
    'M179 485l57-35 49-5-47 9-26 21Z'
  ];
  wash(shelves.join(''),'#755635',.21);
  wash(shelves.join(''),'url(#hewn)',.73);
  s.push('</g>');

  // Conifers cluster at the passes. They shrink and pale with distance.
  for(const [x1,y1,x2,y2,h] of [
    [44,530,93,517,32],[85,518,110,493,38],[138,478,173,460,29],
    [92,516,152,485,45],[166,475,228,417,21],[232,419,274,431,21],
    [278,413,338,355,15],[348,362,388,328,9],[1198,339,1232,354,12],
    [1248,378,1300,426,17],[1304,423,1332,452,23],[1351,457,1429,509,40],
    [1411,480,1453,498,31],[1427,499,1461,528,23]
  ]){
    const steps=Math.round((x2-x1)/4.5);
    for(let i=0;i<=steps;i++){
      const t=i/steps,x=n(x1+(x2-x1)*t),y=n(y1+(y2-y1)*t+random()*6);
      const scale=Math.round(h*(.5+random()*.7)/.41)/100;
      s.push(`<use href="#fir" transform="translate(${x} ${y}) scale(${scale})" color="${i%3===0?'#6a785a':'#879066'}"/>`);
    }
  }
  s.push('</g>');

  // Broken traces of a dry nib on the rough edge of the section.
  let burr='';
  const rim=fault.slice(1,-1).split(' ').map(Number);
  for(let i=2;i<rim.length;i+=2){
    const ax=rim[i-2],ay=rim[i-1],dx=rim[i]-ax,dy=rim[i+1]-ay;
    const length=Math.hypot(dx,dy);
    for(let d=random()*6;d<length;d+=3+random()*5){
      const t=d/length,z=3+random()*8;
      burr+=`M${n(ax+dx*t)} ${n(ay+dy*t)}l${n(z*(dx*.7-dy)/length)} ${n(z*(dy*.7+dx)/length)}`;
    }
  }
  ink(burr,.78,.79);
}

// These three elevations face the reader. Unlike the underground rooms,
// the portals show the outside of the lintel and the stair to the threshold.
export function drawGateways({s,path,random,n}) {
  const ink=(d,width=.9,colour='#493f31')=>path(d,`stroke="${colour}" stroke-width="${width}" fill="none"`);
  const paint=(d,colour,width=0)=>path(d,`fill="${colour}"`+(width?` stroke="#41392f" stroke-width="${width}"`:''));
  s.push('<g stroke-linecap="round" stroke-linejoin="round"><g id="durins-tower">');
  // A rocky plinth, battered walls, an open bell stage and the crown.
  paint('M780 144l7-21 7 3 2-16 8-7 12 4 9-9 12 25 4 4 2 17-11-8-7-19h-24l-8 21-4-4Z','#d4cbb2',1.2);
  paint('M818 107l7-9 12 25 4 4 2 17-11-8-7-19-4-3Z','#676d68');
  ink('M788 126l1 5 5-5m1 4 1-8 3-7m33 4 8 17-4-3 6 8M802 115l-3 13m26-11 3 14',.75);
  paint('M793 116v-5h3l5-44-5-7V46h4l3 9h4l4-15h4l4 15h4l3-9h4v14l-5 7 5 44h3v5Z','#b6ac8b',1.45);
  paint('M796 110l5-43h5l-2 43Zm1-51V47h2l2 11Zm12-4 3-13 1 11-2 2Z','#fcf0cf');
  paint('M818 81l5-5-1-12-5-5h8l2-13h3v14l-5 7 5 44h-9l-3-19Zm-19-18h25l-4 5h-19Z','#635947');
  paint('M803 83V71l3-4 2 4v12Zm7-1V70l3-5 3 5v12Zm8 0V71l2-4 3 4v11Zm-10 29V96l5-6 5 6v15Z','#363830',.65);
  paint('M805 87h16l-2 4-6-3-6 3Z','#7f6b40');
  ink('M796 57h34m-34 3h34m-32 3h30m-28 19h26m-27 4h28m-31 25h34m-37 3h39M805 90l-2 20m18-20 1 20M798 100h6m-5-6h5m-6 11h5m19-8h6m-6 7h7',.82);
  ink('M813 94v12m-4-47h10m-18 25h24',1.1,'#ecd19a');
  ink('M802 53l-2-9m24 9 2-9M813 40v-8m-4 5h8m-3 0 2 3m-6-6 2 2',.84);
  s.push('</g><g id="west-water">');
  // Shore etched across the strata. Ripples stretch toward the open margin.
  paint('M32 537l13-10 5 1 10-4 8 3 4-7 11 2 5-6 10-2 4 16-11 13-38 4Z','#a79875',.73);
  ink('M42 533l10-2 11-4 5 3 6-1m2-5 7 1 4-4 4 1',.84);
  paint('M23 543q16-10 31-8l10-6 22 4 14-7 23 5 19 1 13 9-8 8 18 2-16 6-28 1-10 9-25-3-6 4-22-6-12 1-15-7 16-2 10-5Z','#769695',.88);
  paint('M29 543l56-3 10-7 27 3-3 6 18 2-32 5-26-5-17 1-8-2Z','#4a6863');
  ink('M30 541h31m5-2h10m13 4h17m8 3h10m-80 14h21m5-2h24m-18-8h17m2 3h29m-65-5h10m29 14h10m9-5h18m4-15h11',1,'#e0e0c3');
  ink('M38 546l18 1m11 5h46m9-3h16m-12 6h13m-41 4h12m-36 4h14m-32-8h8m-20 11h14m-5 5h7m9-1 27 2m4-4 21-2m10-6 30-2m0-4h14',.65);
  for(const [x,y] of [[52,537],[92,535],[112,540],[143,556],[81,564],[61,542]]) {
    paint(`M${x} ${y}l4-6 5 1 2 5-5 1Z`,'#94886c',.66);
    ink(`M${x+4} ${y-5}l2 5 3-3`,.72);
  }
  ink('M44 537l-6-8 7 5v-15l3 9 6-6-3 10m-13-3-4-2m39 5-2-9 6 7 1-16 3 10 5-3-4 9m45 7 5-10-1 9m-86 23-5 4',1.1,'#495844');
  s.push('</g><g id="doors-of-durin">');
  // Recessed arch and the silver trees of the closed Doors. All its marks are
  // pictorial. The names and the reading notes live in the surrounding page.
  paint('M116 529l5-29-2-16 9-16 12-4 10-8 17 6 11-2 13 16 7 6-11 26-9 2-5 19Z','#94927c',1);
  paint('M125 511l-2-20 9-17 17-10 14 2 9 6-17 8-22 11Zm-3 18 4-19 6-3 2 22Z','#d7cba7');
  ink('M130 475l-4 14 5-6 9-13m30-5 6 8 2 9 11 8m-13 4 9 9 8-11m-21 7 6 9-1 9m-55-26-4 19M140 467l10-6 4 1',.77);
  paint('M128 531v-36c0-32 44-32 44 0v36Z','#3c504b',1.55);
  paint('M131 530v-35c0-28 38-28 38 0v35Z','#203936',.7);
  const silver='#e1ece0';
  ink('M133 528v-32c0-26 34-26 34 0v32M135 528v-32c0-22 30-22 30 0v32M150 495v33',.84,silver);
  for(const dir of [-1,1]) {
    s.push(`<g transform="translate(150 528) scale(${dir} 1)">`);
    ink('M5-1q8-2 4-14Q4-25 9-32M13-1Q8-4 10-12l3-6m-4 1-5-3 1-4m3 2 5-6m-6 0-3-4m3 21-2-3-2 1m3-12-3-2',.8,silver);
    paint('M5-29q-4 1-3-5Zm4-4q0-5 3-5Zm1 7q-1-4 3-5ZM5-18q-4-2-3-5Zm7-1q-2-4 1-6Z',silver);
    s.push('</g>');
  }
  ink('M144 488l3 1 3-4 3 4 3-1-2 4h-8ZM146 494h8M147 506l3-3 3 3-3 3Zm3 1v6m-2 0h4',.85,silver);
  for(const [x,y] of [[142,491],[145,485],[147,483],[150,482],[153,483],[155,485],[158,491]]) {
    ink(`M${x} ${y-1}v2m-1-1h2`,.55,silver);
  }
  // Old hollies stand on the rocky shelf, one on either side of the door.
  for(const [x,y,dir] of [[117,533,1],[180,531,-1]]) {
    s.push(`<g transform="translate(${x} ${y}) scale(${dir} 1)">`);
    paint('M-8 1l8-6 1-15-8-16 3-2 6 8 1-27 3-1-2 33 8-8 1 3-8 13-1 14 5 5-8-2Z','#584b33',.8);
    ink('M-4-2l6-3 1-16-3-5m3 2 2-11',.65,'#d7c49b');
    for(const [dx,dy] of [[-13,-38],[3,-58],[-4,-48],[7,-37],[1,-42]]) {
      const foliage=`M${dx-8} ${dy+2}q-6-6 0-9l3-5 3 2q4-6 8 1l5-1-2 5q6 4-1 8l-1 5-4-2q-5 5-8 0l-3 2Z`;
      paint(foliage,'#647554',.86);
      paint(`M${dx-8} ${dy+2}l4 1 1-4 3 2 4-5 1 2 3-5 1 3 2 2-2 5-1 5-5-2-5 2Z`,'#415443');
      ink(`M${dx-7} ${dy-4}l2-3 2 2m1-3 3-1 2 2m-6 8 2-2 1 1`,.85,'#bfd090');
    }
    s.push('</g>');
  }
  paint('M124 528h52v3h5v3h-62v-3h5ZM139 534h44v3h-40Z','#d4c6a9',.9);
  ink('M125 531h50m-43-2v2m26-2v2m6 1v2m-19-3v3',.64);
  s.push('</g><g id="east-portal">');
  // Broad carved stone piers and a cut-back porch over the eastern road.
  paint('M1377 543v-46l-4-5v-17h11v-7h9v-6h13v6h9v7h10v17l-4 5v46Z','#bfaf8a',1.45);
  paint('M1404 463l2 5 5 7v17h10v51h-22v-79Z','#897855');
  paint('M1384 541v-44l10-12h11l10 12v44Z','#252f2c',1.35);
  ink('M1389 538v-39l7-8h8l6 8v39m-16-2v-32l4-5h4l3 5v32',.88,'#847558');
  // A glint of the Dimrill Dale beyond the far set of doors.
  paint('M1392 536v-34l5-7h4l6 7v34Z','#fdf0be');
  paint('M1392 518l4-6 2 3 5-9 4 5v18h-15Z','#869992');
  paint('M1392 513l5 8 2-1 8 3v13h-15Z','#9f9e5e');
  paint('M1392 526l5-4 3 3 7-6v17h-15Z','#55664b');
  paint('M1393 529l6-3 3-4-1 4 4 3Z','#f3d996');
  ink('M1391 526l2-7 1 4 4-2m4 0 2-8 1 5 2-2',.78,'#3f5744');
  paint('M1391 529h16v7h-16Z','#907a53');
  ink('M1373 478h52m-51 4h50m-51 10h13m27 0h12m-47 4h5m33 0h5M1387 473h25m-18-6h10M1377 535h7m31 0h6M1377 539h7m31 0h6',.81);
  ink('M1376 480h47m-44 20v33m38-33v33M1385 493l8-9h13l9 9',1.15,'#efe0b3');
  for(const x of [1380,1419]) {
    ink(`M${x-4} 486l4-3 4 3-4 4ZM${x} 500v33m-2-30 4 4-4 4 4 4-4 4 4 4-4 4`,.76);
  }
  paint('M1373 544v-4h50v4h4v4h-57v-4Z','#dbccab',.87);
  ink('M1373 544h50m-32-6h16m-14-4h12m-11-4h10m-10-3h10m-10-3h10m-10-2h10',.82,'#a49368');
  // Narrow, falling eastern road.
  paint('M1424 487l17 4 16 6 2 7 7 4 6 14-8 9 3 10-4 8 13 6 6 15-12-2-4 7-9-4-9 5-14-6-4-10Z','#b5a485');
  ink('M1427 493l14 3 7 6 7 1 9 12m-15-5 11 16m8-3-5 11m3 4-9 6m-15 17 7 5m-6-21 9 6m-3 5 6 5',.84);
  ink('M1435 519l10 10 9 6 5 15 14 6 3 7m-31-32 6 8-2 11 8 4 1 5m-4-2 10 8m-23-4 6 6m14 5 12-2m-30 6h14m-19 8 9-2',.86);
  paint('M1410 549l17-2 12 3 4 10 19 7-6 5-24-9-5-9Z','#eadab9',.84);
  ink('M1430 548l-3 3m6-2-4 4m7-3-6 6m8-4-6 6m8-3-7 5m8-2-6 5m9-3-5 4m8-3-4 5m8-3-4 4m8-3-4 5',.7);
  ink('M1365 549l23 1m-45-3 9-2 10 3-7 3m74-16 7-10 1 11 4-8 5-2-3 13m-48 18 21-3 7 3',1);
  s.push('<use href="#fir" transform="translate(1459 551) scale(.92)" color="#627655"/><use href="#fir" transform="translate(1469 557) scale(.65)" color="#55634a"/>');
  // Scattered stone chips at the plinths.
  let chips='';
  for(const [x,y] of [[108,533],[177,533],[1374,552],[1418,552]]){
    for(let i=0;i<6;i++)chips+=`M${n(x+random()*11-5)} ${n(y+random()*4-2)}l1-2 2 1 1 1Z`;
  }
  paint(chips,'#9b8e73',.52);
  s.push('</g></g>');
}
