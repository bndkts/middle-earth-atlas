// One continuous cut connects the chamber at the far end of the Second Hall
// with the cold water and the foot of the Endless Stair.
export function drawCaverns({s,path,random,n}) {
  const ink=(d,width=.8,colour='#e5cb94',opacity=1)=>path(d,`stroke="${colour}" stroke-width="${width}" opacity="${opacity}" fill="none"`);
  const paint=(d,colour,opacity=1)=>path(d,`fill="${colour}" opacity="${opacity}"`);
  const ravine='M1141 554L1148 529 1155 526 1163 502 1182 496 1193 485 1206 487 1212 479 1225 485 1233 479 1241 489 1255 492 1261 510 1272 515 1270 530 1281 548 1275 572 1281 582 1268 599 1271 622 1259 638 1259 653 1244 666 1239 686 1242 708 1232 726 1237 745 1247 756 1241 770 1249 779 1235 802 1238 823 1226 834 1229 846 1203 880 1184 882 1172 898 1129 905 1115 902 1087 912 1041 905 1018 910 1003 921 977 926 948 919 919 930 900 930 863 940 836 927 791 930 768 919 741 920 726 910 704 913 672 905 659 892 643 890 633 875 638 851 650 834 670 832 682 825 700 827 710 819 732 825 745 805 769 802 781 809 795 804 802 811 818 803 826 816 844 820 855 814 878 821 891 817 904 837 932 828 946 842 968 838 978 830 992 841 1015 844 1036 860 1050 856 1069 866 1081 866 1102 878 1127 866 1140 841 1150 837 1162 809 1156 791 1164 783 1153 767 1170 741 1165 721 1171 699 1168 677 1158 668 1168 655 1161 644 1165 619 1155 598Z';
  s.push(`<defs>
 <clipPath id="ravine"><path d="${ravine}"/></clipPath>
 <linearGradient id="depth" x2="0" y2="1">
  <stop stop-color="#272b26"/><stop offset=".18" stop-color="#66553d"/>
  <stop offset=".36" stop-color="#44382c"/><stop offset=".55" stop-color="#172626"/>
  <stop offset=".67" stop-color="#102120"/><stop offset=".88" stop-color="#4f7772"/>
  <stop offset="1" stop-color="#222d2e"/>
 </linearGradient>
 <radialGradient id="fire" gradientUnits="userSpaceOnUse" cx="1184" cy="573" r="78">
  <stop stop-color="#fff5c3"/><stop offset=".41" stop-color="#ffbb5c"/>
  <stop offset=".68" stop-color="#ca572d"/><stop offset="1" stop-color="#9f4231" stop-opacity="0"/>
 </radialGradient>
 <radialGradient id="staff" gradientUnits="userSpaceOnUse" cx="1238" cy="558" r="59">
  <stop stop-color="#fffde3"/><stop offset=".42" stop-color="#e1dec1"/>
  <stop offset="1" stop-color="#a7baa9" stop-opacity="0"/>
 </radialGradient>
 <linearGradient id="underground-water" x2="0" y2="1">
  <stop stop-color="#a7c7b4"/><stop offset=".23" stop-color="#5a928c"/>
  <stop offset=".62" stop-color="#3c6971"/><stop offset="1" stop-color="#1b383b"/>
 </linearGradient>
 <g id="cave-column">
  <path d="M-12 0l7 10 5 36 4-28 9-18" fill="#162425"/>
  <path d="M-8 0l6 10 2 36-4-25Z" fill="#795f49"/>
  <path d="M-1 35l2-14 3-9m-6 7 1-13" stroke="#adab85" stroke-width=".79" fill="none"/>
 </g>
</defs>
<g id="chasm" stroke-linecap="round" stroke-linejoin="round">`);
  ink(ravine,5.5,'#786440',.6);
  ink(ravine,3.8,'#d4c397');
  path(ravine,'fill="url(#depth)" stroke="#332d23" stroke-width="2.25"');
  s.push('<g clip-path="url(#ravine)">');
  // Steep broken planes and a few scattered glints of the fire below the span.
  paint('M1160 623l19 11 11 38 6 9-4 23 10 44-13-7-14 39 5 14-9 37 4 25-64 44-5-5 36-46-17 1 4-72Z','#54493a');
  paint('M1242 615l-19 64 6 13-14 10 9 10-16 20-6 52 9-27 6 19-17 47-3 17 10-5-13 25-31 13-10 26 54-5 72-177Z','#535240');
  paint('M1182 636l-7 13 14 67-10-12-3-18 2 30-10 32-28-63ZM1242 628l-4 36-11 38 12-10-11 23-8 29 10-6 9 11 30-43-1-80ZM1147 792l26 12-5 24-31 28-23 23 31-4 34-32 19-58-4 35 18-21-20 52-45 32-82 24Z','#181d1b',.72);
  paint('M1170 619l7 51 9-6-4-13 10-5Zm87 4-23 19-8 39 14-24 2 6 5-28 5-3Z','#af7143');
  ink('M1183 630l7 17-11-3m56-15-6 21 3-5m-38 15 3 12m-5 15 3 10m13-42-2 7m6-31-3 11m9 44-3 13m-33-10-2 18m0 8-8 18 2-4m53-44 3 11M1173 768l8-10 1-7m34-37 14 30-12 3m-12 38-8 23m-40 44-18 19 13-6m41-12-16 11m5-53-4 16',1.3,'#c9a677',.68);
  let verticals='';
  for(let i=0;i<195;i++) {
    const x=n(1142+random()*112),y=n(610+random()*265);
    verticals+=`M${x} ${y}l${n(random()*7-4)} ${n(random()*37+9)}`;
  }
  ink(verticals,.74,'#181f1c',.48);
  for(const [x,y,w] of [[1164,652,17],[1234,694,14],[1154,767,22],[1211,793,24],[1168,829,19],[1132,866,24]]) {
    paint(`M${x} ${y}l${w} 3-5 6-4 15-3-14-6-2Z`,'#142124');
    ink(`M${x} ${y}l${w} 3-5 2-12-1`,1,'#b89a6b');
  }

  // The light and the fire meet in a vault behind the two small figures.
  s.push('<path d="M1110 467h192v213h-192Z" fill="url(#fire)"/><path d="M1160 480h145v150h-145Z" fill="url(#staff)"/>');
  paint('M1140 545l25-29 1 15 13-20 8-1 9-9 4 12 11-6 7 14 9-13 11 9 16-6-5 8 15 14 11 29 16-7-7-121-153 20ZM1268 540l-5 16 6-6 2 17 6-4 8 9v-53Z','#252f2c',.75);
  ink('M1158 519l12-10 3-8m3 17 19-20-2 5m10-12 6 5 4-1 6 12 4-8 6 5 6-6 15 15m-33-25 3 6m23 6 12 11 7 18m12 18-6-17m-11 49 9-13m-98-28 7-14m5 7 9-6m14-4 4 10m13-11 6 9',.9,'#e5ac65',.61);
  ink('M1165 586q-26-41-12-68M1257 578l11-16-2 11',1.7,'#ede7bd');
  // Narrow pen strokes break up the washes and describe the broken ceiling
  // above the confrontation. Keep clear of the lash and the staff.
  paint('M1142 530l21 8 6-14 3 6 13-13 8 10-1-8 9 10 5 19q-4-23 13-22l-5-7 14 9 3-8 1 11 8-7 3 8 12-6 7 15 1 11 4-5 1 15 5-7 2-20-19-60-89 1Z','url(#cross)',.72);
  let roofCuts='';
  for(let i=0;i<48;i++){
    const x=1147+i*2.7,y=n(482+Math.pow((x-1213)/10,2)+random()*8);
    roofCuts+=`M${n(x)} ${y}l${n(random()*6)} ${n(9+random()*15)}`;
  }
  ink(roofCuts,.75,'#dfc792',.35);
  const fires='M1156 601q-8-20 1-27-4 9 3 15-1-16 8-20-4 25 6 22 17-28 1-48 12 4 14 17 2-13-3-26 13 10 12 25 1-12 9-16-12 26 6 30 7 13-5 23 7-1 14-7-3 10-14 11Z';
  paint(fires,'#c04223',.86);
  ink('M1156 600q-2-10 2-15m39-35-3-8 1 16m10 4 4 13m0 14-1 4M1172 527l-7-5m1 18 2-3m33 7-2-8m19 51 3-5m-68-10 3-4m39 12-4 11',1.3,'#f5ba56');
  ink('M1198 527l-3-7m8 16-1-4m5 7 3-5m-10 45-4 11m20 5-3 2m4-8 2-4m-65-5 2-2m3 13-2 3',1,'#ffdea2');
  ink('M1238 513v21m-14-12 7 14m-21-3 14 12m-13 6 9 1m36-24-9 12m15 17-12 1m12 16-11-8m-43 4 14-6',.81,'#fbeeca',.76);
  ink('M1181 607l10 9 10 13-6-3 7 14m-13-24 4 6m5 2 6 15m-4-33 10 16m17-14-5 10 2 5-8 13m16-26-4 10m8-7-5 15m13-10-12 13m20-8-12 11 4 5m-61-4 3 8m-13-4 2 7',1.12,'#723922',.6);
  // Receding rock needles, a narrow cascade and low shelves beside the water.
  paint('M635 856l47-18 10 15 11 11 6-11 4 9 12-5 14 13 16-13 4-20 6 26 20-4 7 4 8-6 14 7 22-4 12 8 7-19 6 12 4 7 18-22 8 13 11-34 7 30 18-1 10 8 14-11 37-3 26 12 27-9 18 9 34 9-9 19-114-2-231-8Z','#385650');
  paint('M632 854l40 6 8 11 9-21 7 22 17-4 13 6 12-9 23 6 15-2 7-15 5 15 20-4 16 4 34-2 13-15 2 13 14-3 13 6 4-12 3 16 13-4 7 9 16-5 14 4 13-29 8 19 5-7 3 10 10-4 6 11 18 3 10-4 23 4 12-2 40 6-12 15-440 23Z','#1d3432');
  // The cascades spill from shelves. Some water slips down the outer faces
  // in long threads. The foot of the stair stands in the gap between them.
  paint('M655 857l18-12 25-2 5 5 13-7 14 2 6 17 10 5 13-20 4 16 11 4-55 12-27-10-19 6-8-10ZM850 869l13-14 3-26 9-11 15-3 15 7 2 8 13 1 8 20 9 10 35 5-17 12-50 2Z','#1b2f2c');
  ink('M671 852l15-5 9 1 6-5 7 5 6-3 11 1 5 10m-33-6-8 7-2 6m6-4 3-7M855 866l9-10 5-15 9-9 8-1 4-6 20 3 12 13m-4-9 8 13 4-2 6 12 18 2m4 8 3-17m3 14 7-5 6 3m-12-6 6-2 6 2',1,'#76887b');
  paint('M878 832l15-3 11 1-7 3-2 18 2 10 6 9-27 1 5-12 2-22Z','#92b5a8');
  ink('M883 831l9-1 9 1m-15 2q-1 25-7 34m14-35q-4 19 1 36m-7-34q-3 27-6 33m15-34-1 15m-4-13-2 17 2 12m-5-9-3 12M872 868l6-3 6 1 7-1 6 4 3-2 2 4m-19-3h10',1.31,'#eef5da');
  paint('M691 847l8-2 4 1-3 1 4 18 8 12h-21l5-12-1-15Z','#82a79d');
  ink('M691 848l6-2 6 1m-5 2-1 12-2 6m4-18 2 14 4 7m-17 4 3-2 5 2 3-4 6 4 3-1 3 3m-13-10-2 4',1.13,'#deebd5');
  ink('M964 855l7-1 4 2m-5-1-1 11-3 11m5-19 1 10 4 12m-11-3 3-1 3 1 4-2',.96,'#adc6b1');
  // Fine fluting on the wet stone.
  let crags='';
  for(let i=0;i<137;i++){
    const x=n(641+random()*418),y=n(811+random()*42);
    if((x>691&&x<708)||(x>879&&x<900))continue;
    crags+=`M${x} ${y}l${n(random()*5-3)} ${n(2+random()*11)}`;
  }
  ink(crags,.63,'#7c9786',.72);
  ink('M688 877l10-2 6 1 5-2 6 2m158-4 12-2 10 3 8-1m59 7 11 1 8-2',1.25,'#dbe3c9');
  for(const [x,y,w,h] of [[661,828,1,.75],[670,826,.8,.55],[684,820,.8,.84],[717,815,.6,.62],[732,818,.91,.85],[749,794,1.35,1.15],[763,794,.7,.62],[782,790,.62,1.13],[812,795,.85,.77],[827,800,1.24,1.21],[846,810,.6,.56],[859,808,.58,.67],[871,805,.74,.77],[910,824,.78,.85],[938,824,.64,.54],[952,832,.6,.65],[981,823,1.39,1.15],[991,828,.7,.8],[1007,838,.8,.71],[1039,851,.74,.57]]) {
    s.push(`<use href="#cave-column" transform="translate(${x} ${y}) scale(${w} ${h})"/>`);
  }
  const water='M640 885l42-4 15-6 45-1 29-8 21 4 24-1 17 3 19-4 19 3 20-4 9 10 27-1 7 3 27-4 16 3 19-4 27 9 17-1 24 6 34-3 37 6-13 11-72 2-29-2-21 14-32-3-15-5-38 16-35 3-14 6-19-14-17 1-42-9-24 2-23-8-28-3-41-11Z';
  path(water,'fill="url(#underground-water)" stroke="#acbfb0" stroke-width=".9"');
  s.push(`<clipPath id="still-water"><path d="${water}"/></clipPath><g clip-path="url(#still-water)">`);
  for (const [x,y,h] of [[700,874,17],[889,867,41],[970,876,19]]){
    let reflection='';
    for(let i=0;i<h;i+=2){
      const w=n(1+random()*8+10*(h-i)/h);
      reflection+=`M${n(x-w/2+random()*4-2)} ${y+i}h${w}`;
    }
    ink(reflection,1.4,'#e3edcc',.72);
  }
  let waves='',white='';
  for(let i=0;i<298;i++){
    const x=n(654+random()*466),y=n(867+random()*59);
    const ripple=`M${x} ${y}h${n(2+random()*15)}`;
    if(i%3===0) white+=ripple;
    else waves+=ripple;
  }
  ink(waves,.72,'#224447',.68);ink(white,.87,'#d3dfbc',.91);
  s.push('</g>');
  for(const [x,y,w] of [[682,900,20],[711,894,22],[746,907,9],[840,916,20],[1003,910,16],[1018,909,24],[1067,902,26],[1095,897,9]]){
    paint(`M${x} ${y}l${w*.25}-9 5-2 6 7 6 3-7 2Z`,'#303a32');
    ink(`M${x} ${y}l${w*.25}-9 5-2 -3 8`,.82,'#b3b283');
  }
  s.push('</g></g>');
}

// A narrow stone arch springs from solid rock on either side. Wedge-shaped
// joints radiate outwards from the crown. The top meets both landings.
export function drawBridge({s,path,n}) {
  s.push('<g id="stone-bridge" stroke-linejoin="round">');
  path('M1158 602Q1218 595 1275 603L1272 637 1261 637C1242 596 1191 596 1173 637L1165 636Z','fill="#987654" stroke="#413526" stroke-width="1.5"');
  path('M1163 632C1182 587 1253 587 1272 632L1266 630C1247 593 1188 593 1170 630Z','fill="#e1c38f" stroke="#5b452f" stroke-width=".96"');
  let joints='';
  for(let i=-9;i<=9;i++){
    const x=i*5.45,y=603+x*x*.0105;
    joints+=`M${n(1217+x)} ${n(y)}l${n(x*.064)} -4.5`;
  }
  path(joints,'stroke="#4a3726" stroke-width=".78"');
  path('M1158 602Q1218 595 1275 603L1274 606Q1218 598 1158 606Z','fill="#ebd5a5" stroke="#493627" stroke-width=".93"');
  path('M1159 603Q1218 596 1274 604','fill="none" stroke="#fef2c6" stroke-width="1"');
  path('M1213 599h9l-2 7h-5Z','fill="#e8c994" stroke="#624e38" stroke-width=".87"');
  path('M1161 609h17m-15 4h11m-9 6h7m88-9h13m-10 4h9m-7 6h7m-105-10v4m102-5v5','stroke="#4d3625" stroke-width=".91"');
  s.push('</g>');
}
