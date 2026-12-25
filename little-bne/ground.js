// Little BNE: paints the ground (land, water, airfield, markings) onto 2D canvases,
// and lists where 3D trees, houses, sheds and tanks stand so they match the paint.
import {R1,R2,N,ADJ,GATES,GAPS,DL,PIERS,IG,taxiSegments} from './core.js?v=7';

// ---------- scenery shapes (s,d metres) ----------
export const BAY=[[8000,14000],[7000,9000],[5500,6500],[4400,4600],[3844,3476],[4300,2500],[4737,1609],[4812,568],[4648,237],[4880,-380],[5170,-950],[5450,-1500],[5823,-2068],[5700,-2600],[6400,-3300],[14000,-4300],[14000,14000]];
export const RIVER=[[5800,-1500],[4500,-1300],[3305,-1359],[2100,-1950],[983,-2501],[-500,-3200],[-2500,-4000],[-4500,-4300],[-6500,-4000],[-9000,-4600],[-12000,-4600],
  [-12000,-5300],[-9000,-5300],[-6500,-4700],[-4300,-5000],[-2500,-4700],[1403,-3325],[2600,-2750],[3708,-2150],[4700,-2350],[5900,-2500]];
export const BROOK=[[3780,3600],[3400,3100],[2900,2620],[2300,2520],[1500,2480],[900,2350],[300,2150],[-400,1950],[-1100,1850],[-2000,1900],[-3200,2300],[-4500,2500],[-7000,2900]];
const MOTORWAY=[[7600,9500],[6000,6600],[4700,4700],[3600,3350],[2200,2900],[800,2750],[-400,2600],[-1600,2200],[-2600,1400],[-3400,300],[-4200,-1500],[-5200,-3600],[-5600,-4600],[-6200,-7000]];
const ROADS=[
  [[-2600,1400],[-1800,1500],[-900,1180],[-200,1000],[600,980],[1300,1050],[1800,1000],[2300,1100],[2900,1250]],       // Airport Dr / Moreton Dr
  [[-900,1180],[-700,800],[-500,600]],
  [[-3400,300],[-2400,-300],[-1600,-500],[-400,-650],[400,-900],[900,-1100],[1600,-1250],[2600,-1500]],               // Lomandra / Pandanus
  [[-6000,-1200],[-4000,-2400],[-2500,-3300],[-800,-3000]],                                                         // Kingsford Smith Dr
  [[-12000,800],[-4200,600],[-3400,300]],[[-12000,-2200],[-5200,-2500],[-4200,-1500]],[[1403,-3600],[1000,-6000],[400,-10000]],[[3000,-3000],[6000,-4200],[9000,-5000]]];
export const AIRTRAIN=[[-5000,1900],[-3400,1500],[-1900,900],[-700,800],[-200,850],[500,880],[1200,980],[1700,950]];
export const SUBURBS=[
  [[-12000,2900],[-2000,2900],[1500,3400],[3800,3900],[4900,5000],[6300,7500],[7500,12000],[-12000,12000]],
  [[-12000,600],[-4200,750],[-3000,900],[-2200,1700],[-1700,2900],[-12000,2900]],
  [[-12000,-5600],[-6000,-5400],[-2200,-5200],[1000,-4800],[2400,-4700],[2600,-12000],[-12000,-12000]]];
export const INDUSTRY=[
  [[-3200,-100],[-1800,-450],[400,-650],[1500,-1350],[1700,-2050],[983,-2650],[-500,-3350],[-2500,-3900],[-4000,-3600],[-4000,-1200]],
  [[1403,-3500],[2600,-2900],[3708,-2300],[4800,-2500],[6200,-3400],[9000,-4300],[9000,-6000],[2600,-6000],[1300,-4600]]];
const GOLF=[[-6000,-500],[-4600,-300],[-4300,500],[-5800,600]];
const WETLAND=[[3300,3650],[3850,3550],[4300,4500],[5200,5900],[4700,6100],[3700,4600]];
export const AIRFIELD=[[-1300,-1050],[4700,-1050],[4900,-300],[4700,250],[4780,1600],[4500,2300],[3600,2450],[2300,2350],[1400,2300],[500,2150],[-400,1850],[-1300,1600]];

// ---------- helpers ----------
export function rng(seed){let x=seed>>>0||1;return()=>(x=(x*16807)%2147483647)/2147483647}
export function inPoly(s,d,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[si,di]=P[i],[sj,dj]=P[j];if((di>d)!==(dj>d)&&s<(sj-si)*(d-di)/(dj-di)+si)c=!c}return c}
function distToLine(s,d,L){let m=1e9;for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,e]=L[i];const vx=c-a,vy=e-b,l=vx*vx+vy*vy;let t=((s-a)*vx+(d-b)*vy)/l;t=Math.max(0,Math.min(1,t));m=Math.min(m,Math.hypot(s-a-vx*t,d-b-vy*t))}return m}
export function isWater(s,d){return inPoly(s,d,BAY)||inPoly(s,d,RIVER)||distToLine(s,d,BROOK)<40}
function nearRoad(s,d,w){return distToLine(s,d,MOTORWAY)<w+30||ROADS.some(r=>distToLine(s,d,r)<w)}

// ---------- 3D object placements (shared by paint and scene) ----------
export function placements(){
  const R=rng(42);const out={trees:[],houses:[],sheds:[],tanks:[]};
  // houses in street grids
  for(const P of SUBURBS){for(let s=-7000;s<9000;s+=34){for(let d=-9000;d<9000;d+=26){
    const row=Math.floor(d/26),col=Math.floor(s/34);if(row%3===0)continue;// street every third row
    if(col%9===0)continue;
    const near=Math.abs(s-1900)<4800&&d<5000&&d>-6200;if(!near)continue;
    if(R()<.55)continue;if(!inPoly(s,d,P)||isWater(s,d)||nearRoad(s,d,24))continue;
    out.houses.push([s+R()*6-3,d+R()*4-2,8+R()*7,7+R()*5,3.5+R()*2.5,R()]);
    if(R()<.35)out.trees.push([s+12,d+(R()-.5)*14,4+R()*4,R()]);}}}
  // industrial sheds & tanks
  for(const P of INDUSTRY){for(let s=-4000;s<9000;s+=130){for(let d=-6000;d<0;d+=105){
    if(!inPoly(s,d,P)||isWater(s,d)||nearRoad(s,d,30))continue;
    if(Math.hypot(s-820,d+1911)<380||Math.hypot(s-2900,d+3200)<700){if(R()<.85)out.tanks.push([s+R()*10,d+R()*10,14+R()*14,10+R()*8]);continue}
    if(R()<.75)out.sheds.push([s+R()*10,d+R()*10,40+R()*40,30+R()*35,8+R()*8,R()])}}}
  // trees: parkland, creek and coast edges, outside the airfield
  let tries=0;while(out.trees.length<5200&&tries<60000){tries++;const s=-6500+R()*14000,d=-6500+R()*12500;
    if(Math.abs(s-1900)>7000)continue;if(isWater(s,d)||inPoly(s,d,AIRFIELD)||nearRoad(s,d,20))continue;
    const sub=SUBURBS.some(P=>inPoly(s,d,P)),ind=INDUSTRY.some(P=>inPoly(s,d,P));
    const brook=Math.abs(distToLine(s,d,BROOK)-70)<45,golf=inPoly(s,d,GOLF);
    const p=brook?.9:golf?.5:sub?.05:ind?.03:.35;if(R()>p)continue;
    out.trees.push([s,d,6+R()*7,R()]);}
  // a few clumps on the airport's landside
  for(let i=0;i<160;i++){const s=-1100+R()*3600,d=900+R()*1200;if(inPoly(s,d,AIRFIELD)&&!(d>1150))continue;if(nearRoad(s,d,22)||isWater(s,d))continue;
    if(s>-900&&s<2300&&d>350&&d<1300)continue;out.trees.push([s,d,6+R()*6,R()])}
  return out;
}

// ---------- painting ----------
const COL={grass:'#7aa25a',grass2:'#6f9850',grass3:'#86ad63',field:'#8fb36a',dry:'#b5b475',air:'#86ae60',air2:'#7da657',
  water:'#3f86b4',water2:'#4f96c2',shore:'#cdbf93',mud:'#9a9468',mangrove:'#3f6b3e',mangrove2:'#4c7a46',
  suburb:'#a9ab8c',street:'#cfcab8',ind:'#a9a69f',ind2:'#bdbab2',road:'#5c5e64',roadEdge:'#e9e4d6',motor:'#55575d',
  asph:'#4a4c53',asph2:'#55575e',asphDark:'#3f4147',conc:'#c4c2bb',conc2:'#b9b7b0',mark:'#f6f6f2',yellow:'#f1c232',park:'#5a5c62',golf:'#8cc068',rail:'#bdb6a8'};
const ROOFS=['#b5654a','#c77a5a','#8e9499','#d8d6d0','#6d7378','#a8533e','#e5e1d8','#7c8a95'];

export function paint(ctx,B,W,H,opt){
  const m=(B.s1-B.s0)/W,my=(B.d1-B.d0)/H,hi=!!opt.hi;const R=rng(opt.seed||7);
  const T=()=>ctx.setTransform(1/m,0,0,-1/my,-B.s0/m,B.d1/my);T();
  const poly=P=>{ctx.beginPath();P.forEach(([s,d],i)=>i?ctx.lineTo(s,d):ctx.moveTo(s,d));ctx.closePath()};
  const line=P=>{ctx.beginPath();P.forEach(([s,d],i)=>i?ctx.lineTo(s,d):ctx.moveTo(s,d))};
  const smooth=P=>{ctx.beginPath();ctx.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length-1;i++){const mx=(P[i][0]+P[i+1][0])/2,my=(P[i][1]+P[i+1][1])/2;ctx.quadraticCurveTo(P[i][0],P[i][1],mx,my)}const l=P[P.length-1];ctx.lineTo(l[0],l[1])};
  const rect=(s0,d0,s1,d1)=>ctx.fillRect(Math.min(s0,s1),Math.min(d0,d1),Math.abs(s1-s0),Math.abs(d1-d0));
  const vis=(s,d,r=0)=>s>B.s0-r&&s<B.s1+r&&d>B.d0-r&&d<B.d1+r;
  ctx.lineCap='round';ctx.lineJoin='round';
  // base land with patches
  ctx.fillStyle=COL.grass;ctx.fillRect(B.s0-10,B.d0-10,B.s1-B.s0+20,B.d1-B.d0+20);
  const patch=hi?900:2600;for(let i=0;i<patch;i++){const s=B.s0+R()*(B.s1-B.s0),d=B.d0+R()*(B.d1-B.d0),w=(hi?20:60)+R()*(hi?90:260),h=(hi?15:40)+R()*(hi?60:180);
    ctx.fillStyle=[COL.grass2,COL.grass3,COL.field,COL.dry][Math.floor(R()*4)];ctx.globalAlpha=.35+R()*.4;ctx.beginPath();ctx.ellipse(s,d,w,h,R()*3,0,7);ctx.fill()}ctx.globalAlpha=1;
  // farmland strips far west & south
  for(let i=0;i<(hi?0:140);i++){const s=-11000+R()*4500,d=-9000+R()*18000;if(SUBURBS.some(P=>inPoly(s,d,P)))continue;ctx.fillStyle=R()<.5?COL.field:COL.dry;rect(s,d,s+200+R()*300,d+120+R()*200)}
  // wetland
  ctx.fillStyle=COL.mud;poly(WETLAND);ctx.fill();
  // golf
  ctx.fillStyle=COL.golf;poly(GOLF);ctx.fill();ctx.fillStyle='#a7d07f';for(let i=0;i<9;i++){const s=-5800+i*150,d=-200+((i*137)%600);ctx.beginPath();ctx.ellipse(s,d,60,22,i,0,7);ctx.fill()}
  // suburbs: base, street grid, roofs
  for(const P of SUBURBS){ctx.save();poly(P);ctx.clip();ctx.fillStyle=COL.suburb;rect(-14000,-14000,14000,14000);
    ctx.fillStyle=COL.street;for(let d=-9000;d<9000;d+=78)rect(-14000,d-4,14000,d+4);for(let s=-14000;s<14000;s+=306)rect(s-4,-14000,s+4,14000);
    if(!hi){ctx.fillStyle='rgba(70,115,60,.55)';for(let i=0;i<26000;i++){ctx.beginPath();ctx.arc(B.s0+R()*(B.s1-B.s0),B.d0+R()*(B.d1-B.d0),8+R()*8,0,7);ctx.fill()}
      for(let i=0;i<60000;i++){const s=B.s0+R()*(B.s1-B.s0),d=B.d0+R()*(B.d1-B.d0);if(((d%78)+78)%78<12)continue;ctx.fillStyle=ROOFS[Math.floor(R()*ROOFS.length)];ctx.fillRect(s,d,13,11)}}
    ctx.restore()}
  for(const P of INDUSTRY){ctx.save();poly(P);ctx.clip();ctx.fillStyle=COL.ind;rect(-14000,-14000,14000,14000);
    ctx.fillStyle=COL.ind2;for(let i=0;i<(hi?300:900);i++){const s=B.s0+R()*(B.s1-B.s0),d=B.d0+R()*(B.d1-B.d0);rect(s,d,s+40+R()*80,d+30+R()*50)}ctx.restore()}
  if(opt.houses){for(const[s,d,w,l,,r]of opt.houses){if(!vis(s,d,20))continue;ctx.fillStyle='rgba(0,0,0,.25)';rect(s-w/2-2,d-l/2-2,s+w/2+2,d+l/2+1);ctx.fillStyle=ROOFS[Math.floor(r*ROOFS.length)];rect(s-w/2,d-l/2,s+w/2,d+l/2)}}
  // airfield grass with mowing stripes
  ctx.save();poly(AIRFIELD);ctx.clip();ctx.fillStyle=COL.air;rect(-2000,-2000,6000,3000);
  ctx.fillStyle=COL.air2;for(let d=-1100;d<2700;d+=60)rect(-2000,d,6000,d+30);ctx.restore();
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;poly(AIRFIELD);ctx.stroke();// perimeter fence
  // water: brook, river, bay with shores
  ctx.strokeStyle=COL.mangrove;ctx.lineWidth=90;smooth(BROOK);ctx.stroke();
  ctx.strokeStyle=COL.water;ctx.lineWidth=36;smooth(BROOK);ctx.stroke();
  ctx.fillStyle=COL.mud;poly(RIVER);ctx.fill();ctx.strokeStyle=COL.mud;ctx.lineWidth=50;ctx.stroke();
  ctx.fillStyle=COL.water;poly(RIVER);ctx.fill();
  ctx.fillStyle=COL.shore;poly(BAY);ctx.fill();ctx.strokeStyle=COL.mud;ctx.lineWidth=140;ctx.stroke();ctx.strokeStyle=COL.shore;ctx.lineWidth=50;ctx.stroke();
  ctx.fillStyle=COL.water;poly(BAY);ctx.fill();
  // water shading and ripples
  ctx.save();poly(BAY);ctx.clip();for(let i=0;i<(hi?400:1200);i++){const s=B.s0+R()*(B.s1-B.s0),d=B.d0+R()*(B.d1-B.d0);ctx.fillStyle=R()<.5?COL.water2:'#3a7eaa';ctx.globalAlpha=.25;ctx.beginPath();ctx.ellipse(s,d,80+R()*300,20+R()*60,.3,0,7);ctx.fill()}ctx.restore();ctx.globalAlpha=1;
  // mangrove belt along the bay shore
  const shoreN=60;for(let i=0;i<BAY.length-1;i++){const[a,b]=BAY[i],[c,e]=BAY[i+1];if(a>13000||c>13000||b>11000||e>11000)continue;const L=Math.hypot(c-a,e-b);
    for(let k=0;k<L/shoreN;k++){const t=k*shoreN/L,s=a+(c-a)*t,d=b+(e-b)*t;for(let j=0;j<3;j++){ctx.fillStyle=R()<.5?COL.mangrove:COL.mangrove2;ctx.beginPath();ctx.arc(s+(R()-.5)*120-(e-b)/L*90,d+(R()-.5)*120+(c-a)/L*90,25+R()*30,0,7);ctx.fill()}}}
  // roads, motorway, airtrain
  ctx.strokeStyle=COL.roadEdge;ctx.lineWidth=44;smooth(MOTORWAY);ctx.stroke();ctx.strokeStyle=COL.motor;ctx.lineWidth=38;smooth(MOTORWAY);ctx.stroke();
  ctx.strokeStyle='#8c8f95';ctx.lineWidth=3;smooth(MOTORWAY);ctx.stroke();
  ctx.strokeStyle=COL.roadEdge;ctx.lineWidth=20;ROADS.forEach(r=>{smooth(r);ctx.stroke()});ctx.strokeStyle=COL.road;ctx.lineWidth=16;ROADS.forEach(r=>{smooth(r);ctx.stroke()});
  if(hi){ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=.6;ctx.setLineDash([6,9]);ROADS.forEach(r=>{smooth(r);ctx.stroke()});smooth(MOTORWAY);ctx.stroke();ctx.setLineDash([])}
  ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=14;smooth(AIRTRAIN);ctx.stroke();ctx.strokeStyle=COL.rail;ctx.lineWidth=10;smooth(AIRTRAIN);ctx.stroke();
  ctx.strokeStyle='#8a847a';ctx.lineWidth=1;smooth(AIRTRAIN);ctx.stroke();
  // car parks
  const lots=[[-650,880,-160,1080],[1450,950,2150,1150],[-1100,1250,-700,1500],[2350,1150,2700,1400],[-1350,600,-1000,900]];
  const CAR=['#d94f45','#f2f2f2','#3f6fb5','#2c2c2c','#e6b33a','#9aa0a6','#f2f2f2','#5a6570'];
  for(const[a,b,c,e]of lots){ctx.fillStyle=COL.park;rect(a,b,c,e);if(!hi)continue;
    for(let d=b+8;d<e-6;d+=16){ctx.fillStyle='rgba(255,255,255,.6)';rect(a+4,d-.2,c-4,d+.2);for(let s=a+6;s<c-6;s+=2.8){if(R()<.3)continue;ctx.fillStyle=CAR[Math.floor(R()*CAR.length)];rect(s,d+.8,s+1.9,d+5.2);rect(s,d-5.2,s+1.9,d-.8)}}}
  // aprons
  const aprons=[[1360,360,2240,900],[-820,430,100,760],[2950,930,3260,1200],[4250,1110,4560,1330],[520,-560,960,-660],[-1150,480,-850,760]];
  for(const[a,b,c,e]of aprons){ctx.fillStyle=COL.conc;rect(a,b,c,e);if(!hi)continue;ctx.strokeStyle='rgba(0,0,0,.08)';ctx.lineWidth=.4;
    for(let s=Math.min(a,c);s<Math.max(a,c);s+=10){line([[s,b],[s,e]]);ctx.stroke()}for(let d=Math.min(b,e);d<Math.max(b,e);d+=10){line([[a,d],[c,d]]);ctx.stroke()}
    for(let i=0;i<40;i++){ctx.fillStyle=`rgba(60,60,60,${.04+R()*.06})`;ctx.beginPath();ctx.ellipse(a+R()*(c-a),b+R()*(e-b),5+R()*14,3+R()*8,R()*3,0,7);ctx.fill()}}
  // taxiways
  const segs=taxiSegments().filter(([a,b])=>!/^(R1_|R2_)/.test(a)||!/^(R1_|R2_)/.test(b)).filter(([a,b])=>!(a[0]==='G'||b[0]==='G'||(a[0]==='I'&&b[0]==='I')||(a[0]==='D'&&b[0]==='D')));
  const draw=(w,c)=>{ctx.strokeStyle=c;ctx.lineWidth=w;for(const[a,b]of segs){line([[N[a].s,N[a].d],[N[b].s,N[b].d]]);ctx.stroke()}};
  draw(42,COL.asph2);draw(30,COL.asph);
  if(hi){draw(31,'rgba(241,194,50,.9)');draw(29.4,COL.asph);// edge lines
    ctx.strokeStyle=COL.yellow;ctx.lineWidth=.5;for(const[a,b]of segs){line([[N[a].s,N[a].d],[N[b].s,N[b].d]]);ctx.stroke()}}
  // runways
  for(const R0 of[R1,R2]){const{s0,s1,d,w}=R0;
    ctx.fillStyle=COL.asph2;rect(s0-70,d-w/2-10,s1+70,d+w/2+10);ctx.fillStyle=COL.asphDark;rect(s0-60,d-w/2,s1+60,d+w/2);
    if(!hi)continue;
    // texture streaks and rubber at touchdown zones
    for(let i=0;i<500;i++){const s=s0+R()*(s1-s0);ctx.fillStyle=`rgba(255,255,255,${.015+R()*.03})`;rect(s,d-w/2+R()*w,s+20+R()*80,d-w/2+R()*w+.6)}
    for(const[e,g]of[[s0,1],[s1,-1]])for(let i=0;i<260;i++){const s=e+g*(250+R()*650);ctx.fillStyle=`rgba(10,10,12,${.05+R()*.08})`;rect(s,d+(R()-.5)*14,s+g*(10+R()*40),d+(R()-.5)*14+.8)}
    ctx.fillStyle=COL.mark;
    rect(s0-60,d-w/2+.5,s1+60,d-w/2+1.4);rect(s0-60,d+w/2-1.4,s1+60,d+w/2-.5);// side stripes
    for(let s=s0+420;s<s1-400;s+=60)rect(s,d-.45,s+30,d+.45);// centreline
    for(const[e,g]of[[s0,1],[s1,-1]]){
      const n=w>50?16:12;for(let k=0;k<n;k++){const dd=d-w/2+3+k*(w-6)/n+(k>=n/2?2:0);rect(e+g*6,dd,e+g*51,dd+(w-6)/n*.55)}// piano keys
      rect(e+g*2,d-w/2+.5,e+g*3.5,d+w/2-.5);// threshold bar
      for(const off of[150,450,600,750,900])for(const sd of[-1,1]){const n2=off<450?3:off<750?2:1;for(let j=0;j<n2;j++)rect(e+g*off,d+sd*(w*.14+j*2.2),e+g*(off+22.5),d+sd*(w*.14+j*2.2+1.2))}
      for(const sd of[-1,1])rect(e+g*300,d+sd*w*.16,e+g*360,d+sd*w*.32);// aiming point
    }}
  // holding position markings where taxiways meet runways
  if(hi){ctx.fillStyle=COL.yellow;for(const id in N){if(!/^(R1_|R2_)/.test(id))continue;const r=N[id];const t=N[ADJ[id][0]];const dir=Math.sign(t.d-r.d);const hd=r.d+dir*(id.startsWith('R1')?75:90);
    for(let k=0;k<4;k++)rect(r.s-15,hd+dir*k*.9,r.s+15,hd+dir*k*.9+.3)}}
  // apron lines, stand markings
  if(hi){ctx.strokeStyle=COL.yellow;ctx.lineWidth=.35;
    GATES.forEach(g=>{const v=N[g.via];line([[v.s,v.d],[g.s,g.d]]);ctx.stroke();ctx.fillStyle=COL.yellow;rect(g.s-(g.hd?5:0)-(g.hs?0:0),g.d,g.s+(g.hd?5:0),g.d+.4)});
    line(DL.map(s=>[s,420]));ctx.stroke();line([[-750,480],[60,480]]);ctx.stroke();GAPS.forEach(g=>{line([[g,420],[g,700]]);ctx.stroke()});
    ctx.strokeStyle='rgba(255,255,255,.8)';ctx.setLineDash([3,3]);line([[1360,395],[2240,395]]);ctx.stroke();line([[-820,455],[100,455]]);ctx.stroke();ctx.setLineDash([]);
    // red safety boxes at stands
    ctx.strokeStyle='rgba(200,40,40,.7)';GATES.forEach(g=>{const s=g.s+(g.hs?g.hs*20:0),d=g.d+(g.hd?g.hd*20:0);ctx.strokeRect(s-6,d-6,12,12)})}
  // building contact shadows
  ctx.fillStyle='rgba(0,0,0,.28)';
  for(const p of PIERS)rect(p-24,455,p+28,805);rect(-770,630,-30,730);rect(-570,715,-230,870);
  // painted text: runway designators and stand numbers
  ctx.setTransform(1,0,0,1,0,0);
  const P2=(s,d)=>[(s-B.s0)/m,(B.d1-d)/my];
  if(hi){ctx.fillStyle=COL.mark;ctx.textAlign='center';ctx.textBaseline='middle';
    for(const R0 of[R1,R2])for(const[e,g,nm]of[[R0.s0,1,R0.name[0]],[R0.s1,-1,R0.name[1]]]){
      const num=nm.slice(0,2),lr=nm[2];const[x,y]=P2(e+g*85,R0.d);const[x2,y2]=P2(e+g*125,R0.d);
      ctx.font=`bold ${Math.round(18/m)}px "Arial Narrow",Arial,sans-serif`;
      for(const[xx,yy,t]of[[x,y,lr],[x2,y2,num]]){ctx.save();ctx.translate(xx,yy);ctx.rotate(g>0?Math.PI/2:-Math.PI/2);ctx.scale(1,1.9);ctx.fillText(t,0,0);ctx.restore()}}
    ctx.fillStyle=COL.yellow;ctx.font=`bold ${Math.round(4/m)}px Arial,sans-serif`;
    GATES.forEach((g,i)=>{const[x,y]=P2(g.s+(g.hs?-g.hs*-14:0),g.d+(g.hd?-26:-28));ctx.fillText(String(g.intl?80+i-18:10+i),x,y)})}
}
