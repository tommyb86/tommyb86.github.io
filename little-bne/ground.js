// Little BNE: paints the ground from real OpenStreetMap shapes (land, water, suburbs,
// roads, airfield) onto 2D canvases, and lists where 3D trees and houses stand.
import {MAP,pts,R1,R2,RUNWAYS,GATES} from './core.js?v=23';

const BOX=MAP.box;
// decode once
export const LAND=MAP.land.map(a=>pts(a));
export const COVER=MAP.cover.map(([c,o,i])=>({c,o:pts(o),i:(i||[]).map(r=>pts(r))}));
export const STREAMS=MAP.streams.map(([w,p])=>({w,p:pts(p)}));
export const ROADS=MAP.roads.map(([c,b,l,p])=>({c,b,l,p:pts(p)}));
export const RAIL=MAP.rail.map(([b,p])=>({b,p:pts(p)}));
export const STREETS=MAP.streets.map(([p,s])=>({s:!!s,p:pts(p)}));
export const TAXI=MAP.taxi.map(t=>({w:t.w,r:t.r,p:pts(t.p,10)}));
export const LEADS=MAP.leads.map(l=>pts(l.p,10));
export const APRONS=MAP.aprons.map(a=>({o:pts(a.o,10),i:(a.i||[]).map(r=>pts(r,10))}));
export const AERODROME=MAP.aerodrome.map(a=>pts(a));
export const STOPWAYS=MAP.stopways.map(a=>pts(a,10));
export const BRIDGES=MAP.bridges.map(a=>pts(a,10));
export const HOLDS=[];for(let i=0;i<MAP.holds.length;i+=2)HOLDS.push([MAP.holds[i],MAP.holds[i+1]]);
export const BLD=MAP.bld.map(([h,k,n,o,i,name])=>({h,k,o:pts(o,n?10:1),i:(i||[]).map(r=>pts(r,n?10:1)),name}));
export const AIRTRAIN=RAIL.filter(r=>r.b).map(r=>r.p);

// ---------- colours ----------
const COL={sea:'#3f86b4',sea2:'#4f96c2',land:'#86a862',grass:'#8ab463',park:'#7fb35c',wood:'#4f7f45',scrub:'#6e9150',wet:'#6f9473',mang:'#3f6b3e',mud:'#9a9468',sand:'#dccf9e',
  farm:'#a9ad6c',bare:'#b9ab8d',res:'#b7b29a',ind:'#aba8a1',com:'#bfaea6',golf:'#93c46c',pitch:'#9dcc76',park_lot:'#8d8f93',pier:'#a6a39c',tank:'#c9c6be',water:'#3f86b4',
  air:'#86ae60',air2:'#7da657',asph:'#4a4c53',asph2:'#56585f',asphDark:'#3f4147',conc:'#c4c2bb',mark:'#f6f6f2',yellow:'#f1c232',road:'#5c5e64',roadEdge:'#e9e4d6',motor:'#55575d',street:'#d8d3c2',rail:'#8a847a'};
const ROOFS=['#b5654a','#c77a5a','#8e9499','#d8d6d0','#6d7378','#a8533e','#e5e1d8','#7c8a95'];

// ---------- helpers ----------
export function rng(seed){let x=seed>>>0||1;return()=>(x=(x*16807)%2147483647)/2147483647}
export function inPoly(s,d,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[si,di]=P[i],[sj,dj]=P[j];if((di>d)!==(dj>d)&&s<(sj-si)*(d-di)/(dj-di)+si)c=!c}return c}
const bbox=P=>{let a=1e9,b=-1e9,c=1e9,e=-1e9;for(const[s,d]of P){if(s<a)a=s;if(s>b)b=s;if(d<c)c=d;if(d>e)e=d}return[a,b,c,e]};

// ---------- land-cover grid (10 m) used to place trees and houses ----------
export const CLS={sea:0,land:1,res:2,ind:3,com:4,park:5,wood:6,scrub:7,wet:8,mang:9,farm:10,water:11,golf:12,air:13,road:14,bld:15,grass:16,sand:17,lot:18,apron:19};
const CODE={res:2,ind:3,com:4,park:5,wood:6,scrub:7,wet:8,mang:9,farm:10,water:11,golf:12,grass:16,pitch:5,park_lot:18,sand:17,mud:8,bare:3,pier:3,tank:3};
let GRID=null;
export function buildGrid(makeCanvas){const R=10,W=Math.ceil((BOX.s1-BOX.s0)/R),H=Math.ceil((BOX.d1-BOX.d0)/R);const c=makeCanvas(W,H),x=c.getContext('2d');x.imageSmoothingEnabled=false;
  x.setTransform(1/R,0,0,-1/R,-BOX.s0/R,BOX.d1/R);const fill=(P,v)=>{x.fillStyle=`rgb(${v},0,0)`;x.beginPath();P.forEach(([s,d],i)=>i?x.lineTo(s,d):x.moveTo(s,d));x.closePath();x.fill()};
  x.fillStyle='rgb(0,0,0)';x.fillRect(BOX.s0,BOX.d0,BOX.s1-BOX.s0,BOX.d1-BOX.d0);LAND.forEach(P=>fill(P,1));
  for(const cv of COVER){const v=CODE[cv.c];if(v==null)continue;fill(cv.o,v);cv.i.forEach(h=>fill(h,v===11?1:1))}
  AERODROME.forEach(P=>fill(P,13));APRONS.forEach(a=>fill(a.o,19));
  const line=(P,w,v)=>{x.strokeStyle=`rgb(${v},0,0)`;x.lineWidth=w;x.beginPath();P.forEach(([s,d],i)=>i?x.lineTo(s,d):x.moveTo(s,d));x.stroke()};
  STREAMS.forEach(s=>line(s.p,Math.max(s.w,6),11));STREETS.forEach(s=>line(s.p,14,14));ROADS.forEach(r=>line(r.p,r.c<=2?30:20,14));RAIL.forEach(r=>line(r.p,12,14));TAXI.forEach(t=>line(t.p,t.w+10,19));
  RUNWAYS.forEach(r=>line([[r.s0,r.d],[r.s1,r.d]],r.w+20,19));BLD.forEach(b=>fill(b.o,15));
  const img=x.getImageData(0,0,W,H).data;const g=new Uint8Array(W*H);for(let i=0;i<g.length;i++)g[i]=img[i*4];GRID={g,W,H,R};return GRID}
export function clsAt(s,d){if(!GRID)return 1;const i=Math.floor((s-BOX.s0)/GRID.R),j=Math.floor((BOX.d1-d)/GRID.R);if(i<0||j<0||i>=GRID.W||j>=GRID.H)return 1;return GRID.g[j*GRID.W+i]}
export const isWater=(s,d)=>{const c=clsAt(s,d);return c===0||c===11};

// ---------- 3D object placements ----------
export function placements(makeCanvas){buildGrid(makeCanvas);const R=rng(42);const out={trees:[],houses:[],tanks:[]};
  const C0={s:1700,d:900};// airport centre
  // houses along real residential streets, facing the street
  for(const st of STREETS){if(st.s)continue;const p=st.p;for(let i=1;i<p.length;i++){const[a,b]=p[i-1],[c,e]=p[i];const L=Math.hypot(c-a,e-b);if(L<8)continue;
      const ux=(c-a)/L,uy=(e-b)/L,nx=-uy,ny=ux;const mid=Math.hypot((a+c)/2-C0.s,(b+e)/2-C0.d);if(mid>7500)continue;const step=mid<4500?17:24;
      for(let t=step/2;t<L;t+=step)for(const sg of[-1,1]){const s=a+ux*t+nx*sg*15,d=b+uy*t+ny*sg*15;if(clsAt(s,d)!==2)continue;if(R()<.12)continue;
        if(clsAt(s+nx*sg*8,d+ny*sg*8)===15)continue;
        const w=10+R()*5,l=9+R()*5;out.houses.push([s,d,w,l,3.8+R()*2.2,R(),Math.atan2(uy,ux)]);if(R()<.4){const q=t+step*.5;out.trees.push([a+ux*q+nx*sg*(22+R()*8),b+uy*q+ny*sg*(22+R()*8),3.5+R()*3.5,R()])}}}}
  // trees in woods, parks, mangroves and along creeks
  const P={6:.9,7:.5,5:.25,9:.85,8:.18,12:.12,16:.06,1:.08,10:.03};let tries=0;
  while(out.trees.length<14000&&tries<160000){tries++;const s=C0.s-7500+R()*15000,d=C0.d-7000+R()*14000;const c=clsAt(s,d);const p=P[c];if(!p||R()>p)continue;
    out.trees.push([s,d,c===9?3.5+R()*3:5+R()*7,R()])}
  for(const cv of COVER)if(cv.c==='tank'){const[a,b,c,e]=bbox(cv.o);const r=Math.max(4,Math.min((b-a),(e-c))/2);if(r<40)out.tanks.push([(a+b)/2,(c+e)/2,r,10+Math.min(14,r*.6)])}
  return out}

// ---------- painting ----------
export function paint(ctx,B,W,H,opt){
  const m=(B.s1-B.s0)/W,my=(B.d1-B.d0)/H,hi=!!opt.hi;const R=rng(opt.seed||7);
  ctx.setTransform(1/m,0,0,-1/my,-B.s0/m,B.d1/my);
  const px=Math.max(m,my);// metres per pixel
  const vis=(P,r=0)=>{const[a,b,c,e]=P.bb||(P.bb=bbox(P));return b>B.s0-r&&a<B.s1+r&&e>B.d0-r&&c<B.d1+r};
  const poly=(P,holes)=>{ctx.beginPath();P.forEach(([s,d],i)=>i?ctx.lineTo(s,d):ctx.moveTo(s,d));ctx.closePath();if(holes)for(const h of holes){h.forEach(([s,d],i)=>i?ctx.lineTo(s,d):ctx.moveTo(s,d));ctx.closePath()}};
  const line=P=>{ctx.beginPath();P.forEach(([s,d],i)=>i?ctx.lineTo(s,d):ctx.moveTo(s,d))};
  const stroke=(P,w,c)=>{if(!vis(P,w))return;ctx.strokeStyle=c;ctx.lineWidth=Math.max(w,px*.8);line(P);ctx.stroke()};
  ctx.lineCap='round';ctx.lineJoin='round';
  // sea, land
  ctx.fillStyle=COL.sea;ctx.fillRect(B.s0-10,B.d0-10,B.s1-B.s0+20,B.d1-B.d0+20);
  for(let i=0;i<(hi?500:1600);i++){const s=B.s0+R()*(B.s1-B.s0),d=B.d0+R()*(B.d1-B.d0);ctx.fillStyle=R()<.5?COL.sea2:'#3a7eaa';ctx.globalAlpha=.25;ctx.beginPath();ctx.ellipse(s,d,80+R()*300,20+R()*60,.3,0,7);ctx.fill()}
  ctx.globalAlpha=1;
  // shore band then land
  ctx.strokeStyle=COL.sand;ctx.lineWidth=Math.max(14,px*2);for(const P of LAND){if(!vis(P,50))continue;poly(P);ctx.stroke()}
  ctx.fillStyle=COL.land;for(const P of LAND){if(!vis(P))continue;poly(P);ctx.fill('evenodd')}
  // soft patches on open land
  ctx.save();ctx.beginPath();for(const P of LAND){P.forEach(([s,d],i)=>i?ctx.lineTo(s,d):ctx.moveTo(s,d));ctx.closePath()}ctx.clip();
  for(let i=0;i<(hi?700:2400);i++){const s=B.s0+R()*(B.s1-B.s0),d=B.d0+R()*(B.d1-B.d0);ctx.fillStyle=[COL.grass,COL.farm,COL.scrub,'#93ad6a'][Math.floor(R()*4)];ctx.globalAlpha=.25+R()*.3;ctx.beginPath();ctx.ellipse(s,d,(hi?20:60)+R()*(hi?80:220),(hi?15:40)+R()*(hi?60:160),R()*3,0,7);ctx.fill()}ctx.globalAlpha=1;ctx.restore();
  // land cover
  for(const cv of COVER){if(!vis(cv.o))continue;const col=COL[cv.c];if(!col)continue;ctx.fillStyle=col;poly(cv.o,cv.i);ctx.fill('evenodd');
    if(cv.c==='wood'||cv.c==='mang'||cv.c==='scrub'){ctx.save();poly(cv.o,cv.i);ctx.clip('evenodd');const[a,b,c,e]=cv.o.bb;const n=Math.min(4000,(b-a)*(e-c)/(hi?120:900));
      for(let k=0;k<n;k++){const s=a+R()*(b-a),d=c+R()*(e-c);ctx.fillStyle=R()<.5?'#3d6a37':'#5f8f4c';ctx.globalAlpha=.6;ctx.beginPath();ctx.arc(s,d,(hi?3:8)+R()*(hi?4:10),0,7);ctx.fill()}ctx.restore();ctx.globalAlpha=1}
    if(cv.c==='res'&&!hi){ctx.save();poly(cv.o,cv.i);ctx.clip('evenodd');const[a,b,c,e]=cv.o.bb;const n=Math.min(9000,(b-a)*(e-c)/700);
      for(let k=0;k<n;k++){const s=a+R()*(b-a),d=c+R()*(e-c);ctx.fillStyle=R()<.35?'rgba(70,115,60,.55)':ROOFS[Math.floor(R()*ROOFS.length)];ctx.fillRect(s,d,12,11)}ctx.restore()}
    if(cv.c==='golf'){ctx.save();poly(cv.o,cv.i);ctx.clip('evenodd');const[a,b,c,e]=cv.o.bb;for(let k=0;k<(b-a)*(e-c)/20000;k++){ctx.fillStyle='#a9d683';ctx.beginPath();ctx.ellipse(a+R()*(b-a),c+R()*(e-c),40+R()*40,14+R()*10,R()*3,0,7);ctx.fill()}ctx.restore()}}
  // airfield grass with mowing stripes
  for(const P of AERODROME){if(!vis(P))continue;ctx.save();poly(P);ctx.clip();
    for(const cv of COVER){if(cv.c!=='grass'||!vis(cv.o))continue;if(!inPoly(cv.o[0][0],cv.o[0][1],P))continue;ctx.fillStyle=COL.air;poly(cv.o,cv.i);ctx.fill('evenodd')}
    ctx.globalAlpha=.35;ctx.fillStyle=COL.air2;for(let d=B.d0-(B.d0%60);d<B.d1;d+=60)ctx.fillRect(B.s0,d,B.s1-B.s0,30);ctx.globalAlpha=1;ctx.restore();
    ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=Math.max(1.5,px*.6);poly(P);ctx.stroke()}
  // water bodies and creeks
  ctx.fillStyle=COL.water;for(const cv of COVER){if(cv.c!=='water'||!vis(cv.o))continue;poly(cv.o,cv.i);ctx.fill('evenodd')}
  for(const s of STREAMS)stroke(s.p,s.w,COL.water);
  // streets, roads, rail
  // near the airport roads are drawn as sharp 3D strips instead, so the close-up ground image leaves them out
  if(!hi){for(const s of STREETS)stroke(s.p,s.s?5:7,COL.street);
  for(const r of ROADS.filter(r=>r.c>2).sort((a,b)=>b.c-a.c))stroke(r.p,r.c<=3?15:12,COL.roadEdge);
  for(const r of ROADS.filter(r=>r.c>2).sort((a,b)=>b.c-a.c))stroke(r.p,r.c<=3?12:9,COL.road);
  for(const r of ROADS.filter(r=>r.c<=2))stroke(r.p,r.c===1?14:9,COL.roadEdge);
  for(const r of ROADS.filter(r=>r.c<=2))stroke(r.p,r.c===1?11:7,COL.motor);}
  for(const r of RAIL){stroke(r.p,7,'rgba(0,0,0,.25)');stroke(r.p,5,COL.rail)}
  // aprons
  for(const a of APRONS){if(!vis(a.o))continue;ctx.fillStyle=COL.conc;poly(a.o,a.i);ctx.fill('evenodd');
    if(hi){ctx.save();poly(a.o,a.i);ctx.clip('evenodd');const[s0,s1,d0,d1]=a.o.bb;ctx.strokeStyle='rgba(0,0,0,.07)';ctx.lineWidth=.4;
      for(let s=s0-(s0%10);s<s1;s+=10){line([[s,d0],[s,d1]]);ctx.stroke()}for(let d=d0-(d0%10);d<d1;d+=10){line([[s0,d],[s1,d]]);ctx.stroke()}
      for(let i=0;i<(s1-s0)*(d1-d0)/1500;i++){ctx.fillStyle=`rgba(60,60,60,${.04+R()*.06})`;ctx.beginPath();ctx.ellipse(s0+R()*(s1-s0),d0+R()*(d1-d0),5+R()*14,3+R()*8,R()*3,0,7);ctx.fill()}ctx.restore()}}
  // taxiways: asphalt off the aprons only (on aprons, taxi lanes are painted lines on concrete)
  ctx.save();{ctx.beginPath();const[a0,a1,b0,b1]=[B.s0,B.s1,B.d0,B.d1];ctx.moveTo(a0,b0);ctx.lineTo(a1,b0);ctx.lineTo(a1,b1);ctx.lineTo(a0,b1);ctx.closePath();
    for(const a of APRONS){const P=a.o;ctx.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++)ctx.lineTo(P[i][0],P[i][1]);ctx.closePath()}ctx.clip('evenodd')}
  for(const t of TAXI)stroke(t.p,t.w+6,COL.asph2);for(const t of TAXI)stroke(t.p,t.w,COL.asph);ctx.restore();
  for(const S of STOPWAYS)stroke(S,60,COL.asph2);
  // runways
  for(const R0 of RUNWAYS){const{s0,s1,d,w}=R0;ctx.fillStyle=COL.asph2;ctx.fillRect(s0-8,d-w/2-8,s1-s0+16,w+16);ctx.fillStyle=COL.asphDark;ctx.fillRect(s0,d-w/2,s1-s0,w);
    if(!hi)continue;for(let i=0;i<500;i++){const s=s0+R()*(s1-s0);ctx.fillStyle=`rgba(255,255,255,${.015+R()*.03})`;ctx.fillRect(s,d-w/2+R()*w,20+R()*80,.6)}
    for(const[e,g]of[[s0,1],[s1,-1]])for(let i=0;i<260;i++){const s=e+g*(300+R()*650);ctx.fillStyle=`rgba(10,10,12,${.05+R()*.08})`;ctx.fillRect(s,d+(R()-.5)*14,g*(10+R()*40),.8)}}
  if(hi){// taxiway centre lines, lead-in lines, edge lines, holding points
    ctx.fillStyle=COL.yellow;for(const[s,d]of HOLDS){let best=null,bd=40;for(const t of TAXI)for(let i=1;i<t.p.length;i++){const[a,b]=t.p[i-1],[c,e]=t.p[i];const L=Math.hypot(c-a,e-b)||1;let u=((s-a)*(c-a)+(d-b)*(e-b))/(L*L);u=Math.max(0,Math.min(1,u));const q=Math.hypot(a+(c-a)*u-s,b+(e-b)*u-d);if(q<bd){bd=q;best=[(c-a)/L,(e-b)/L,t.w]}}
      if(!best)continue;const[ux,uy,w]=best,nx=-uy,ny=ux;for(let k=0;k<4;k++){const o=(k-1.5)*.9;ctx.beginPath();ctx.moveTo(s+ux*o-nx*w/2,d+uy*o-ny*w/2);ctx.lineTo(s+ux*o+nx*w/2,d+uy*o+ny*w/2);ctx.lineWidth=.3;ctx.strokeStyle=COL.yellow;ctx.stroke()}}
    }
  // building contact shadows (OSM footprints)
  if(hi){ctx.fillStyle='rgba(0,0,0,.25)';for(const b of BLD){if(!vis(b.o,10))continue;ctx.save();ctx.translate(2.5,-2.5);poly(b.o);ctx.fill();ctx.restore()}}
  else{ctx.fillStyle='#9a958a';for(const b of BLD){if(!vis(b.o))continue;poly(b.o);ctx.fill()}}
  if(opt.houses&&!hi){for(const[s,d,w,l,,r]of opt.houses){if(s<B.s0||s>B.s1||d<B.d0||d>B.d1)continue;ctx.fillStyle=ROOFS[Math.floor(r*ROOFS.length)];ctx.fillRect(s-w/2,d-l/2,w,l)}}
  // painted text: runway designators and stand numbers
  ctx.setTransform(1,0,0,1,0,0);const P2=(s,d)=>[(s-B.s0)/m,(B.d1-d)/my];
  if(hi){ctx.fillStyle=COL.mark;ctx.textAlign='center';ctx.textBaseline='middle';
    for(const R0 of RUNWAYS)for(const[e,g,nm]of[[R0.s0,1,R0.name[0]],[R0.s1,-1,R0.name[1]]]){const num=nm.slice(0,2),lr=nm[2];const[x,y]=P2(e+g*110,R0.d);const[x2,y2]=P2(e+g*150,R0.d);
      ctx.font=`bold ${Math.round(18/m)}px "Arial Narrow",Arial,sans-serif`;for(const[xx,yy,t]of[[x,y,lr],[x2,y2,num]]){ctx.save();ctx.translate(xx,yy);ctx.rotate(g>0?Math.PI/2:-Math.PI/2);ctx.scale(1,1.9);ctx.fillText(t,0,0);ctx.restore()}}
  }
}
