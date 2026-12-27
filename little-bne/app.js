// Little BNE: the 3D scene, planes, cameras and interface.
import * as THREE from 'three';
import {MapControls} from 'three/addons/controls/MapControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFly} from './fly.js?v=26';
import {MAP,R1,R2,RUNWAYS,GATES,ARP,BRG,cls,airline,city,sdToTrack,makeSim,makeLive,PROVIDERS,getJSON,sun,llToSD,standPos} from './core.js?v=26';
import {paint,placements,AIRTRAIN,TAXI,LEADS,APRONS,BLD,BRIDGES,STOPWAYS,ROADS,STREETS,COVER} from './ground.js?v=26';

const $=id=>document.getElementById(id);
const V=(s,d,y=0)=>new THREE.Vector3(s,y,-d);
const PHC={arr:'#f2a51d',dep:'#22b8b0',roll:'#ec5b4a',taxi:'#f3ead7',park:'#9aa3ad',fly:'#b59be0'};
const PHN={arr:'Arriving',dep:'Departing',roll:'On the runway',taxi:'Taxiing',park:'At the gate',fly:'Flying nearby'};
const isTouch=matchMedia('(pointer:coarse)').matches;

// ---------- renderer, scene, camera ----------
const canvas=$('gl');
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',logarithmicDepthBuffer:true})}
catch(e){const el=$('loading');el.textContent='This browser has 3D graphics (WebGL) turned off, so little BNE cannot draw the airport here.';
  const L=makeLive();L.poll().then(ok=>{const p=document.createElement('p');p.style.cssText='font:14px Inter,sans-serif;color:#f3ead7;max-width:340px;text-align:center';
    p.textContent=ok?`Live feed check: ${L.map.size} aircraft near BNE from ${PROVIDERS[L.prov].name}.`:'Live feed check failed: '+Object.entries(L.errs).map(([k,v])=>k+' '+v).join(', ');el.style.display='flex';el.style.flexDirection='column';el.append(p)});throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(50,1,1.5,60000);
scene.fog=new THREE.Fog(0xbcd3e6,9000,30000);
const hemi=new THREE.HemisphereLight(0xdfefff,0x6d7a52,1.1);scene.add(hemi);
const sunL=new THREE.DirectionalLight(0xfff1d6,2.2);scene.add(sunL);scene.add(sunL.target);
const controls=new MapControls(camera,renderer.domElement);
controls.enableDamping=true;controls.dampingFactor=.09;controls.screenSpacePanning=false;
controls.maxPolarAngle=1.38;controls.minDistance=22;controls.maxDistance=16000;controls.zoomToCursor=true;
const HOME={t:V(900,650),p:V(-600,-1250,1900)};
controls.target.copy(HOME.t);camera.position.copy(HOME.p);

// sky dome
const skyGeo=new THREE.SphereGeometry(40000,24,12);
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:{top:{value:new THREE.Color()},mid:{value:new THREE.Color()},low:{value:new THREE.Color()}},
  vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top,mid,low;varying float h;void main(){vec3 c=h>0.?mix(mid,top,smoothstep(0.,.5,h)):mix(mid,low,smoothstep(0.,-.1,h));gl_FragColor=vec4(c,1.);}'});
const sky=new THREE.Mesh(skyGeo,skyMat);sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);

// ---------- ground ----------
const FB=MAP.box,NB={s0:-2900,s1:5700,d0:-1300,d1:2900};
const mkCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const PL=placements(mkCanvas);
const groundMats=[];
function groundPlane(B,tex,y,off){const g=new THREE.PlaneGeometry(B.s1-B.s0,B.d1-B.d0,48,48);g.rotateX(-Math.PI/2);
  const m=new THREE.MeshLambertMaterial({map:tex,polygonOffset:off,polygonOffsetFactor:-2,polygonOffsetUnits:-2});groundMats.push(m);
  const mesh=new THREE.Mesh(g,m);mesh.position.set((B.s0+B.s1)/2,y,-(B.d0+B.d1)/2);scene.add(mesh);return mesh}
function makeTex(B,W,H,hi){const c=mkCanvas(W,H);paint(c.getContext('2d'),B,W,H,{hi,houses:PL.houses});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t}
const outer=new THREE.Mesh(new THREE.PlaneGeometry(240000,240000).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0x86a862}));outer.position.y=-8;scene.add(outer);
const seaMat=new THREE.MeshLambertMaterial({color:0x3f86b4});const sea=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),seaMat);
// open water beyond the mapped area: east of it, and north-east where the bay continues
for(const[s0,s1,d0,d1]of[[-120000,120000,-130000,FB.d0+40],[FB.s1-40,130000,-130000,8000]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(s1-s0,d1-d0).rotateX(-Math.PI/2),seaMat);m.position.set((s0+s1)/2,-4,-(d0+d1)/2);scene.add(m)}
const FT=globalThis.__FT||Math.min(4096,renderer.capabilities.maxTextureSize||4096);
groundPlane(FB,makeTex(FB,FT,FT,false),0,false);
groundPlane(NB,makeTex(NB,4096,2048,true),.15,true);

// crisp surfaces and markings over the painted ground (sharp up close)
const crisp={};
{const q=(k,s0,d0,s1,d1,w,y)=>{const L=Math.hypot(s1-s0,d1-d0);if(L<.01)return;const g=new THREE.PlaneGeometry(L,w).rotateX(-Math.PI/2);g.rotateY(Math.atan2(d1-d0,s1-s0));g.translate((s0+s1)/2,y,-(d0+d1)/2);(crisp[k]=crisp[k]||[]).push(g)};
  const disc=(k,s,d,r,y)=>{const g=new THREE.CircleGeometry(r,14).rotateX(-Math.PI/2);g.translate(s,y,-d);(crisp[k]=crisp[k]||[]).push(g)};
  const polyG=(k,P,holes,y)=>{const sh=new THREE.Shape(P.map(([s,d])=>new THREE.Vector2(s,d)));for(const h of holes||[])sh.holes.push(new THREE.Path(h.map(([s,d])=>new THREE.Vector2(s,d))));
    const g=new THREE.ShapeGeometry(sh);g.rotateX(-Math.PI/2);g.translate(0,y,0);(crisp[k]=crisp[k]||[]).push(g)};
  for(const a of APRONS)polyG('apron',a.o,a.i,.24);
  // on aprons, taxi lanes are just yellow lines painted on the concrete: no dark asphalt strip there
  const inPoly=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
  const AB=APRONS.map(a=>{let s0=1e9,s1=-1e9,d0=1e9,d1=-1e9;for(const[x,y]of a.o){s0=Math.min(s0,x);s1=Math.max(s1,x);d0=Math.min(d0,y);d1=Math.max(d1,y)}return{a,s0,s1,d0,d1}});
  const onApron=(x,y,m=0)=>AB.some(({a,s0,s1,d0,d1})=>x>s0-m&&x<s1+m&&y>d0-m&&y<d1+m&&inPoly(a.o,x,y)&&!a.i.some(h=>inPoly(h,x,y)));
  for(const t of TAXI){for(let i=1;i<t.p.length;i++){const[a,b]=t.p[i-1],[c,e]=t.p[i];q('line',a,b,c,e,.45,.36);
      const L=Math.hypot(c-a,e-b),n=Math.max(1,Math.ceil(L/6));let st=-1;
      for(let k=0;k<=n;k++){const open=k<n&&!onApron(a+(c-a)*(k+.5)/n,b+(e-b)*(k+.5)/n);if(open&&st<0)st=k;if(!open&&st>=0){q('asph',a+(c-a)*st/n,b+(e-b)*st/n,a+(c-a)*k/n,b+(e-b)*k/n,t.w,.3);st=-1}}}
    for(const[s,d]of t.p)if(!onApron(s,d))disc('asph',s,d,t.w/2,.3)}
  for(const L of LEADS)for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,e]=L[i];q('line',a,b,c,e,.35,.36)}
  for(const S of STOPWAYS)for(let i=1;i<S.length;i++){const[a,b]=S[i-1],[c,e]=S[i];q('asph',a,b,c,e,60,.3)}
  for(const R of RUNWAYS){const{s0,s1,d,w}=R;q('rwy',s0,d,s1,d,w,.32);
    q('mark',s0,d-w/2+1,s1,d-w/2+1,.9,.38);q('mark',s0,d+w/2-1,s1,d+w/2-1,.9,.38);
    for(let s=s0+460;s<s1-440;s+=60)q('mark',s,d,s+30,d,.9,.38);
    for(const[e,g]of[[s0,1],[s1,-1]]){const n=w>50?16:12;for(let k=0;k<n;k++){const dd=d-w/2+3+(k+.27)*(w-6)/n+(k>=n/2?1:-1);q('mark',e+g*6,dd,e+g*51,dd,(w-6)/n*.55,.38)}
      for(const off of[190,490,640,790,940])for(const sd of[-1,1]){const n2=off<490?3:off<790?2:1;for(let j=0;j<n2;j++)q('mark',e+g*off,d+sd*(w*.14+j*2.2+.6),e+g*(off+22.5),d+sd*(w*.14+j*2.2+.6),1.2,.38)}
      for(const sd of[-1,1])q('mark',e+g*340,d+sd*w*.24,e+g*400,d+sd*w*.24,w*.16,.38)}}
  const CM={apron:new THREE.MeshLambertMaterial({color:0xc4c2bb,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),
    asph:new THREE.MeshLambertMaterial({color:0x4b4d54,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),
    rwy:new THREE.MeshLambertMaterial({color:0x404248,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),
    line:new THREE.MeshLambertMaterial({color:0xf1c232,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),
    mark:new THREE.MeshLambertMaterial({color:0xf4f4f0,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6})};
  for(const k in crisp){const m=new THREE.Mesh(mergeGeometries(crisp[k].map(g=>{g=g.index?g.toNonIndexed():g;if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));return g})),CM[k]);scene.add(m);crisp[k]=m}}

// ---------- buildings (real footprints from OpenStreetMap) ----------
const M={wall:new THREE.MeshLambertMaterial({color:0xd9d4cb}),roof:new THREE.MeshLambertMaterial({color:0xf2efe8}),roof2:new THREE.MeshLambertMaterial({color:0xb8bcc2}),
  glass:new THREE.MeshLambertMaterial({color:0x6f9cc0,emissive:0x000000}),dark:new THREE.MeshLambertMaterial({color:0x5a5d63}),conc:new THREE.MeshLambertMaterial({color:0xc9c6be}),
  bld:new THREE.MeshLambertMaterial({vertexColors:true}),tank:new THREE.MeshLambertMaterial({color:0xeeeeea}),house:new THREE.MeshLambertMaterial({color:0xf1ebdf}),
  roofs:new THREE.MeshLambertMaterial({color:0xffffff}),plant:new THREE.MeshLambertMaterial({color:0x9aa0a6}),bridge:new THREE.MeshLambertMaterial({color:0xd4d7db}),tree:new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),trunk:new THREE.MeshLambertMaterial({color:0x6b5440})};
// window textures: a grid of windows for offices and homes, sparse high windows for hangars and warehouses; some light up at night
const WIN=(()=>{const mk=(ind)=>{const C=512,cell=32,a=document.createElement('canvas'),b=document.createElement('canvas');a.width=a.height=b.width=b.height=C;
    const x=a.getContext('2d'),y=b.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,C,C);y.fillStyle='#000';y.fillRect(0,0,C,C);let sd=ind?7:3;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
    for(let row=0;row<16;row++)for(let col=0;col<16;col++){const X=col*cell,Y=C-(row+1)*cell;
      if(ind){if(row%3!==1||col%2)continue;x.fillStyle='#7f8a96';x.fillRect(X+4,Y+12,24,8);if(r()<.18){y.fillStyle=r()<.6?'#ffd9a0':'#dceaff';y.fillRect(X+4,Y+12,24,8)}continue}
      x.fillStyle='#7d8b99';x.fillRect(X+7,Y+7,18,17);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(X+7,Y+7,18,4);
      if(r()<.32){y.fillStyle=r()<.65?'#ffd08a':'#d6e8ff';y.fillRect(X+7,Y+7,18,17)}}
    const ta=new THREE.CanvasTexture(a),tb=new THREE.CanvasTexture(b);for(const t of[ta,tb]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8}
    return new THREE.MeshLambertMaterial({vertexColors:true,map:ta,emissiveMap:tb,emissive:0xffffff,emissiveIntensity:0,side:THREE.DoubleSide})};
  // car park levels: a concrete edge band over an open, dimly lit deck with parked cars and pillars
  const mkP=()=>{const C=512,cell=32,a=document.createElement('canvas'),b=document.createElement('canvas');a.width=a.height=b.width=b.height=C;const x=a.getContext('2d'),y=b.getContext('2d');
    x.fillStyle='#fff';x.fillRect(0,0,C,C);y.fillStyle='#000';y.fillRect(0,0,C,C);let sd=5;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;const CC=['#e8e8e6','#2a2c30','#9aa1a8','#c0c4c8','#3c5a86','#a33a32','#5d6066'];
    for(let row=0;row<16;row++){const Y=C-(row+1)*cell;x.fillStyle='#35383d';x.fillRect(0,Y+10,C,22);y.fillStyle='#3a4048';y.fillRect(0,Y+10,C,22);
      for(let X=0;X<C;X+=8)if(r()<.55){x.fillStyle=CC[Math.floor(r()*CC.length)];x.fillRect(X+1,Y+22,6,7);y.fillStyle='#000';y.fillRect(X+1,Y+22,6,7)}
      for(let X=0;X<C;X+=64){x.fillStyle='#d8d6d0';x.fillRect(X,Y+10,5,22);y.fillStyle='#000';y.fillRect(X,Y+10,5,22)}}
    const ta=new THREE.CanvasTexture(a),tb=new THREE.CanvasTexture(b);for(const t of[ta,tb]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8}
    return new THREE.MeshLambertMaterial({vertexColors:true,map:ta,emissiveMap:tb,emissive:0xffffff,emissiveIntensity:0,side:THREE.DoubleSide})};
  return{o:mk(false),i:mk(true),p:mkP()}})();
// painted parking bays: 2.6 m wide bays either side of a 6 m aisle, tile 2.6 x 16 m
const BAYS=(()=>{const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');x.fillStyle='#8f9297';x.fillRect(0,0,64,256);
  x.fillStyle='rgba(0,0,0,.06)';for(let i=0;i<40;i++)x.fillRect(Math.random()*64,Math.random()*256,3,3);
  x.fillStyle='#f3f3ef';x.fillRect(0,0,3,80);x.fillRect(0,176,3,80);x.fillRect(0,78,64,2);x.fillRect(0,176,64,2);
  const t=new THREE.CanvasTexture(x.canvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t})();
const DECKS=[];const parts={};const add=(k,g)=>(parts[k]=parts[k]||[]).push(g.index?g.toNonIndexed():g);
function boxG(s0,d0,s1,d1,y0,y1){const g=new THREE.BoxGeometry(Math.abs(s1-s0),y1-y0,Math.abs(d1-d0));g.translate((s0+s1)/2,(y0+y1)/2,-(d0+d1)/2);return g}
{const pos=[],nor=[],colr=[];const WALL={t:[.86,.85,.83],h:[.80,.82,.84],r:[.94,.91,.86],i:[.78,.79,.80],c:[.70,.72,.74],o:[.88,.85,.80]},ROOF={t:[.93,.93,.91],h:[.70,.74,.78],r:[.72,.44,.34],i:[.74,.77,.80],c:[.62,.64,.67],o:[.80,.79,.76]};
  const RR=[[.71,.40,.29],[.78,.48,.35],[.56,.58,.60],[.85,.84,.82],[.43,.45,.47],[.66,.33,.24]];
  const tri=(a,b,c,n,col)=>{pos.push(...a,...b,...c);for(let i=0;i<3;i++){nor.push(...n);colr.push(...col)}};
  // walls carry window uvs: one window bay is 4 m wide, one floor 3.5 m; the texture repeats every 16 bays and 16 floors
  const WS={o:{pos:[],nor:[],col:[],uv:[]},i:{pos:[],nor:[],col:[],uv:[]},p:{pos:[],nor:[],col:[],uv:[]}};
  const wq=(st,a,c,e,g,h,n,col,u0,u1,vs=56)=>{const P=[[a,0,-c],[e,0,-g],[e,h,-g],[a,h,-c]],U=[[u0,0],[u1,0],[u1,h/vs],[u0,h/vs]];for(const k of[0,1,2,0,2,3]){st.pos.push(...P[k]);st.nor.push(...n);st.col.push(...col);st.uv.push(...U[k])}};
  const inP=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
  let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(const b of BLD){const P=b.o.slice();if(P.length>1&&P[0][0]===P[P.length-1][0]&&P[0][1]===P[P.length-1][1])P.pop();if(P.length<3)continue;
    let ar=0;for(let i=0,j=P.length-1;i<P.length;j=i++)ar+=(P[j][0]+P[i][0])*(P[j][1]-P[i][1]);if(ar>0)P.reverse();// make counter-clockwise
    const h=Math.max(3,Math.min(b.h,90)),wc=WALL[b.k]||WALL.o;const rc=b.k==='r'?RR[Math.floor(rnd()*RR.length)]:(ROOF[b.k]||ROOF.o);const shade=.94+rnd()*.1;const wcol=wc.map(v=>v*shade);
    const st=b.k==='p'?WS.p:(b.k==='i'||b.k==='h')?WS.i:WS.o;let run=rnd()*64;const vs=b.k==='p'?48:56;if(b.k==='p')DECKS.push({P,I:b.i||[],h});
    for(let i=0;i<P.length;i++){const[a,c]=P[i],[e,g]=P[(i+1)%P.length];const dx=e-a,dz=g-c,L=Math.hypot(dx,dz)||1;const n=[dz/L,0,dx/L];// outward for ccw in (s,d)
      const u0=Math.round(run/4)/16;run+=L;wq(st,a,c,e,g,h,n,wcol,u0,u0+L/64,vs)}
    // rooftop plant on big flat roofs
    if(b.k!=='r'&&b.k!=='p'&&!(b.i&&b.i.length)){let s0=1e9,s1=-1e9,d0=1e9,d1=-1e9;for(const[x,y]of P){s0=Math.min(s0,x);s1=Math.max(s1,x);d0=Math.min(d0,y);d1=Math.max(d1,y)}const area=Math.abs(ar)/2;
      const n=Math.min(b.k==='t'?40:12,Math.floor(area/(b.k==='t'?900:1400)));for(let k=0,tries=0;k<n&&tries<n*6;tries++){const x=s0+rnd()*(s1-s0),y=d0+rnd()*(d1-d0),w=2+rnd()*4,l=2+rnd()*5,hh=1.2+rnd()*1.6;
        if(!inP(P,x,y)||!inP(P,x+w/2+1,y)||!inP(P,x-w/2-1,y)||!inP(P,x,y+l/2+1)||!inP(P,x,y-l/2-1))continue;add('plant',boxG(x-w/2,y-l/2,x+w/2,y+l/2,h,h+hh));k++}}
    const tris=THREE.ShapeUtils.triangulateShape(P.map(([s,d])=>new THREE.Vector2(s,d)),(b.i||[]).map(r=>r.map(([s,d])=>new THREE.Vector2(s,d))));const all=P.concat(...(b.i||[]));
    if(b.k!=='p')for(const[i0,i1,i2]of tris){const p0=all[i0],p1=all[i1],p2=all[i2];tri([p0[0],h,-p0[1]],[p1[0],h,-p1[1]],[p2[0],h,-p2[1]],[0,1,0],rc)}
    if(b.k==='t'){// glass band on terminals
      for(let i=0;i<P.length;i++){const[a,c]=P[i],[e,g]=P[(i+1)%P.length];const dx=e-a,dz=g-c,L=Math.hypot(dx,dz)||1;if(L<6)continue;const n=[dz/L,0,dx/L],o=.25;const ox=n[0]*o,oz=n[2]*o;
        const y0=h*.35,y1=h*.8;const A=[a+ox,y0,-c+oz],B=[e+ox,y0,-g+oz],C=[e+ox,y1,-g+oz],D=[a+ox,y1,-c+oz];const gc=[.44,.61,.75];tri(A,B,C,n,gc);tri(A,C,D,n,gc)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colr,3));
  // ShapeUtils winding gives downward faces for some roofs; render both sides
  M.bld.side=THREE.DoubleSide;scene.add(new THREE.Mesh(g,M.bld));
  for(const k of['o','i','p']){const S=WS[k];if(!S.pos.length)continue;const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(S.pos,3));wg.setAttribute('normal',new THREE.Float32BufferAttribute(S.nor,3));
    wg.setAttribute('color',new THREE.Float32BufferAttribute(S.col,3));wg.setAttribute('uv',new THREE.Float32BufferAttribute(S.uv,2));scene.add(new THREE.Mesh(wg,WIN[k]))}}
// aerobridges from the mapped jet bridges
for(const L of BRIDGES)for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,e]=L[i];const len=Math.hypot(c-a,e-b);if(len<1)continue;const g=new THREE.BoxGeometry(len,2.8,3.2);g.rotateY(Math.atan2(e-b,c-a));g.translate((a+c)/2,5.2,-(b+e)/2);add('bridge',g);
  const w=new THREE.BoxGeometry(len,.7,3.3);w.rotateY(Math.atan2(e-b,c-a));w.translate((a+c)/2,5.6,-(b+e)/2);add('glass',w);
  if(i===L.length-1){for(const sd of[-1,1]){const p=new THREE.BoxGeometry(.5,3.8,.5);const nx=-(e-b)/len,ny=(c-a)/len;p.translate(c-(c-a)/len*3+nx*sd*1.2,1.9,-(e-(e-b)/len*3+ny*sd*1.2));add('dark',p)}}}
// control tower
if(MAP.tower){const T=V(MAP.tower.s,MAP.tower.d);const H=MAP.tower.h||75;const sh=new THREE.CylinderGeometry(4,5.5,H-8,16);sh.translate(T.x,(H-8)/2,T.z);add('wall',sh);
  const cab=new THREE.CylinderGeometry(10,8,7,16);cab.translate(T.x,H-4.5,T.z);add('glass',cab);const rf=new THREE.CylinderGeometry(11,11,1.5,16);rf.translate(T.x,H-.3,T.z);add('roof',rf);
  const ant=new THREE.CylinderGeometry(.4,.4,10,6);ant.translate(T.x,H+5,T.z);add('dark',ant)}
// Airtrain and other rail viaducts near the airport
for(const L of AIRTRAIN){if(!L.some(([s,d])=>s>NB.s0-2000&&s<NB.s1&&d>NB.d0&&d<NB.d1+2000))continue;
  for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,e]=L[i];const len=Math.hypot(c-a,e-b);if(len<1)continue;const g=new THREE.BoxGeometry(len,1.6,8);
    g.rotateY(Math.atan2(e-b,c-a));g.translate((a+c)/2,9,-(b+e)/2);add('conc',g);for(let k=0;k<len;k+=40){const t=k/len;const p=new THREE.BoxGeometry(2,8.4,2);p.translate(a+(c-a)*t,4.2,-(b+(e-b)*t));add('conc',p)}}}
for(const k in parts){const g=mergeGeometries(parts[k].map(x=>{for(const a of Object.keys(x.attributes))if(!['position','normal','uv'].includes(a))x.deleteAttribute(a);if(!x.attributes.uv)x.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count*2),2));return x}));scene.add(new THREE.Mesh(g,M[k]))}
// instanced scenery
const dummy=new THREE.Object3D(),col=new THREE.Color();
function inst(geo,mat,list,fn){if(!list.length)return null;const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((it,i)=>{fn(it,dummy,col);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,col)});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;scene.add(m);return m}
const TREEC=[0x4d7d43,0x5b8a4a,0x3f6e3c,0x6a9650,0x547f45];
{const nearT=([s,d])=>s>NB.s0-2000&&s<NB.s1+2000&&d>NB.d0-2000&&d<NB.d1+2000;
  // close to the airport: rounded two-part crowns; further out: simple low-poly ones
  const a=new THREE.IcosahedronGeometry(1,1),b=new THREE.IcosahedronGeometry(.66,0).translate(.44,.4,.2),c2=new THREE.IcosahedronGeometry(.58,0).translate(-.4,.28,-.3);
  const crown=mergeGeometries([a,b,c2]);const MT=new THREE.MeshLambertMaterial({color:0xffffff});
  inst(crown,MT,PL.trees.filter(nearT),([s,d,r,v],o,c)=>{o.position.set(s,r*1.25,-d);o.scale.set(r,r*1.15,r);o.rotation.set(0,v*6,0);c.setHex(TREEC[Math.floor(v*5)])});
  inst(new THREE.IcosahedronGeometry(1,0),M.tree,PL.trees.filter(t=>!nearT(t)),([s,d,r,v],o,c)=>{o.position.set(s,r*1.25,-d);o.scale.set(r,r*1.15,r);o.rotation.set(0,v*6,0);c.setHex(TREEC[Math.floor(v*5)])})}
// tree trunks under the crowns
inst(new THREE.CylinderGeometry(.09,.13,1,5,1,true).translate(0,.5,0),M.trunk,PL.trees.filter(([s,d])=>s>NB.s0-3000&&s<NB.s1+3000&&d>NB.d0-3000&&d<NB.d1+3000),([s,d,r],o,c)=>{o.position.set(s,0,-d);o.scale.set(r,r*.55,r);o.rotation.set(0,0,0);c.setHex(0x6b5440)});
// ---------- car parks: painted bays and parked cars, on the ground and on parking decks ----------
const CARGEO=(()=>{const body=new THREE.BoxGeometry(4.4,1.15,1.85);body.translate(0,.9,0);const cab=new THREE.BoxGeometry(2.3,.7,1.6);cab.translate(-.3,1.8,0);return mergeGeometries([body.toNonIndexed(),cab.toNonIndexed()])})();
const CARPAL=[0xf4f4f2,0x1f2226,0x9aa1a8,0xc8ccd0,0x2c4a78,0xa32a2a,0x3d3f44,0xe8e2d0,0x5b6b52,0xd9a23a,0x7a1f2b,0x2f6d8a];
{const inP=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
  let sd=77;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;const parked=[],geos=[];
  // keep ground-level cars out of buildings: buildings bucketed on a 50 m grid
  const BG=new Map();for(const b of BLD){let s0=1e9,s1=-1e9,d0=1e9,d1=-1e9;for(const[x,y]of b.o){s0=Math.min(s0,x);s1=Math.max(s1,x);d0=Math.min(d0,y);d1=Math.max(d1,y)}
    if(s1<NB.s0-2600||s0>NB.s1+2600||d1<NB.d0-2600||d0>NB.d1+2600)continue;for(let i=Math.floor(s0/50);i<=Math.floor(s1/50);i++)for(let j=Math.floor(d0/50);j<=Math.floor(d1/50);j++){const k=i*100000+j;if(!BG.has(k))BG.set(k,[]);BG.get(k).push(b.o)}}
  const inBld=(x,y)=>(BG.get(Math.floor(x/50)*100000+Math.floor(y/50))||[]).some(P=>inP(P,x,y));
  const lot=(P,I,y,occ,ground)=>{let best=0,ang=0;for(let i=0;i<P.length;i++){const[a,b]=P[i],[c,e]=P[(i+1)%P.length];const L=Math.hypot(c-a,e-b);if(L>best){best=L;ang=Math.atan2(e-b,c-a)}}
    const ca=Math.cos(ang),sa=Math.sin(ang);const sh=new THREE.Shape(P.map(([x,y])=>new THREE.Vector2(x,y)));for(const h of I)sh.holes.push(new THREE.Path(h.map(([x,y])=>new THREE.Vector2(x,y))));
    const g=new THREE.ShapeGeometry(sh);const p=g.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getY(i);uv[i*2]=(x*ca+z*sa)/2.6;uv[i*2+1]=(-x*sa+z*ca)/16}
    g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.rotateX(-Math.PI/2);g.translate(0,y,0);geos.push(g.index?g.toNonIndexed():g);
    let l0=1e9,l1=-1e9,m0=1e9,m1=-1e9;for(const[x,z]of P){const lx=x*ca+z*sa,ly=-x*sa+z*ca;l0=Math.min(l0,lx);l1=Math.max(l1,lx);m0=Math.min(m0,ly);m1=Math.max(m1,ly)}
    const ok=(lx,ly)=>{const x=lx*ca-ly*sa,z=lx*sa+ly*ca;return inP(P,x,z)&&!I.some(h=>inP(h,x,z))};
    for(let ly=Math.floor(m0/16)*16;ly<m1;ly+=16)for(const row of[2.5,13.5])for(let lx=Math.floor(l0/2.6)*2.6+1.3;lx<l1;lx+=2.6){const Y=ly+row;
      if(r()>occ||!ok(lx,Y)||!ok(lx-1.4,Y-2.6)||!ok(lx+1.4,Y+2.6)||!ok(lx-1.4,Y+2.6)||!ok(lx+1.4,Y-2.6))continue;if(parked.length>14000)return;
      const x=lx*ca-Y*sa,z=lx*sa+Y*ca;if(ground&&inBld(x,z))continue;parked.push([x,z,y,Math.atan2(ca,-sa)+(r()<.5?Math.PI:0)+(r()-.5)*.06,CARPAL[Math.floor(r()*CARPAL.length)]])}};
  for(const D of DECKS)lot(D.P,D.I,D.h+.06,.62);
  const near=(x,y,m)=>x>NB.s0-m&&x<NB.s1+m&&y>NB.d0-m&&y<NB.d1+m;
  const onApr=(x,y)=>APRONS.some(a=>inP(a.o,x,y));
  for(const C of COVER){if(C.c!=='park_lot'||!near(C.o[0][0],C.o[0][1],2500))continue;{let cx=0,cy=0;for(const[x,y]of C.o){cx+=x;cy+=y}if(onApr(cx/C.o.length,cy/C.o.length))continue}let ar=0;const P=C.o;for(let i=0,j=P.length-1;i<P.length;j=i++)ar+=(P[j][0]+P[i][0])*(P[j][1]-P[i][1]);if(Math.abs(ar)/2<250)continue;lot(P,C.i||[],.22,.7,true)}
  if(geos.length)scene.add(new THREE.Mesh(mergeGeometries(geos),new THREE.MeshLambertMaterial({map:BAYS,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})));
  const cm=new THREE.MeshLambertMaterial({color:0xffffff});inst(CARGEO,cm,parked,([x,z,y,a,c],o,cc)=>{o.position.set(x,y,-z);o.rotation.set(0,a,0);o.scale.set(1,1,1);cc.setHex(c)})}
// ---------- soft contact shading where walls meet the ground ----------
{const pos=[],col=[];const W=4;
  for(const b of BLD){if(b.k==='r')continue;const P=b.o.slice();if(P.length<3)continue;let cx=0,cz=0;for(const[x,z]of P){cx+=x;cz+=z}cx/=P.length;cz/=P.length;if(!(cx>NB.s0-2500&&cx<NB.s1+2500&&cz>NB.d0-2500&&cz<NB.d1+2500))continue;
    let ar=0;for(let i=0,j=P.length-1;i<P.length;j=i++)ar+=(P[j][0]+P[i][0])*(P[j][1]-P[i][1]);if(ar>0)P.reverse();const a0=Math.min(.42,.18+b.h/80);
    for(let i=0;i<P.length;i++){const[a,c]=P[i],[e,g]=P[(i+1)%P.length];const dx=e-a,dz=g-c,L=Math.hypot(dx,dz);if(L<1)continue;const nx=dz/L,nz=-dx/L;
      const A=[a,.42,-c],B=[e,.42,-g],C=[e+nx*W,.42,-(g+nz*W)],D=[a+nx*W,.42,-(c+nz*W)];
      for(const[p,al]of[[A,a0],[B,a0],[C,0],[A,a0],[C,0],[D,0]]){pos.push(...p);col.push(0,0,0,al)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,4));
  scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5})))}
const ROOFC=[0xb5654a,0xc77a5a,0x8e9499,0xd8d6d0,0x6d7378,0xa8533e,0xe5e1d8,0x7c8a95];
inst(new THREE.BoxGeometry(1,1,1),M.house,PL.houses,([s,d,w,l,h,,a],o,c)=>{o.position.set(s,h/2,-d);o.scale.set(w,h,l);o.rotation.set(0,a||0,0);c.setHex(0xf1ebdf)});
const roofG=new THREE.ConeGeometry(.75,1,4);roofG.rotateY(Math.PI/4);
inst(roofG,M.roofs,PL.houses,([s,d,w,l,h,r,a],o,c)=>{o.position.set(s,h+1.4,-d);o.scale.set(w*1.02,2.8,l*1.02);o.rotation.set(0,a||0,0);c.setHex(ROOFC[Math.floor(r*ROOFC.length)])});
inst(new THREE.CylinderGeometry(1,1,1,18),M.tank,PL.tanks,([s,d,r,h],o,c)=>{o.position.set(s,h/2,-d);o.scale.set(r,h,r);o.rotation.set(0,0,0);c.setHex(0xefefea)});

// ---------- lights on the ground ----------
function glowTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
const GLOW=glowTex();
function pointsOf(list,color,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(list.flat(),3));
  const m=new THREE.PointsMaterial({color,size,sizeAttenuation:false,map:GLOW,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0});const p=new THREE.Points(g,m);scene.add(p);return p}
const lightSets=[];
{const edge=[],thr=[],appr=[],taxi=[];
  for(const R of RUNWAYS){for(let s=R.s0;s<=R.s1+1;s+=60){edge.push([s,1,-(R.d-R.w/2-2)],[s,1,-(R.d+R.w/2+2)])}
    for(let k=-R.w/2;k<=R.w/2;k+=5){thr.push([R.s0-2,1,-(R.d+k)],[R.s1+2,1,-(R.d+k)])}
    for(const[e,g]of[[R.s0,-1],[R.s1,1]])for(let k=1;k<=15;k++){appr.push([e+g*k*60,2,-R.d]);if(k%5===0)for(let j=-3;j<=3;j++)appr.push([e+g*k*60,2,-(R.d+j*6)])}}
  for(const t of TAXI)for(let i=1;i<t.p.length;i++){const[a,b]=t.p[i-1],[c,e]=t.p[i];const L=Math.hypot(c-a,e-b);for(let x=0;x<L;x+=30)taxi.push([a+(c-a)*x/L,.8,-(b+(e-b)*x/L)])}
  lightSets.push(pointsOf(edge,0xfff3d0,5),pointsOf(thr,0x40ff80,5),pointsOf(appr,0xfff6e0,6),pointsOf(taxi,0x3ad06a,3.5));}
const strobe=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));strobe.scale.set(60,60,1);scene.add(strobe);
const apronGlow=APRONS.map(a=>{let s0=1e9,s1=-1e9,d0=1e9,d1=-1e9;for(const[s,d]of a.o){s0=Math.min(s0,s);s1=Math.max(s1,s);d0=Math.min(d0,d);d1=Math.max(d1,d)}return[(s0+s1)/2,(d0+d1)/2,Math.max(s1-s0,d1-d0)/2]})
  .filter(([,,r])=>r>120).map(([s,d,r])=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xffc070,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));sp.position.set(s,25,-d);sp.scale.set(r*2.2,r*.9,1);scene.add(sp);return sp});

// ---------- clouds ----------
function cloudTex(){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  for(let i=0;i<26;i++){const px=40+Math.random()*176,py=52+Math.random()*40,r=18+Math.random()*28;const g=x.createRadialGradient(px,py,0,px,py,r);
    g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.6,'rgba(250,250,252,.6)');g.addColorStop(1,'rgba(240,242,248,0)');x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,7);x.fill()}
  return new THREE.CanvasTexture(c)}
const CT=[cloudTex(),cloudTex(),cloudTex()];const clouds=[];
for(let i=0;i<34;i++){const m=new THREE.SpriteMaterial({map:CT[i%3],transparent:true,depthWrite:false,opacity:.9,fog:true});const sp=new THREE.Sprite(m);
  const w=700+Math.random()*1100;sp.scale.set(w,w*.55,1);sp.position.set(-7000+Math.random()*18000,650+Math.random()*700,-(-7000+Math.random()*15000));
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(w*.8,w*.45).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:GLOW,color:0x000000,transparent:true,opacity:.12,depthWrite:false}));scene.add(sp,sh);clouds.push({sp,sh,w})}

// ---------- aircraft models ----------
const nominal={h:[64,60,5.8],m:[40,36,3.9],r:[30,27,2.7],l:[9,11,1.4],x:[14,12,2.2]};
const modelCache={};
function wingShape(xle,cr,ct,sweep,half){const s=new THREE.Shape();s.moveTo(xle,0);s.lineTo(xle-sweep,half);s.lineTo(xle-sweep-ct,half);s.lineTo(xle-cr,0);s.lineTo(xle-sweep-ct,-half);s.lineTo(xle-sweep,-half);s.closePath();return s}
function flat(shape,t){const g=new THREE.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,-t/2,0);return g}
function buildModel(k,eng){const key=k+eng;if(modelCache[key])return modelCache[key];const[L,S,D]=nominal[k];const body=[],tail=[],engs=[],props=[];
  if(k==='x'){const b=new THREE.SphereGeometry(1,14,10);b.scale(L*.32,D*.6,D*.55);b.translate(L*.12,D*.5,0);body.push(b);
    const boom=new THREE.CylinderGeometry(.35,.6,L*.55,8);boom.rotateZ(Math.PI/2);boom.translate(-L*.28,D*.65,0);body.push(boom);
    const fin=new THREE.BoxGeometry(1.6,2.2,.3);fin.translate(-L*.55,D*.9,0);tail.push(fin);const sk=new THREE.BoxGeometry(L*.5,.15,.15);for(const z of[-.9,.9]){const g=sk.clone();g.translate(L*.1,0,z);engs.push(g)}
    const rot=new THREE.CylinderGeometry(S/2,S/2,.15,28);rot.translate(L*.12,D*1.25,0);props.push(rot);}
  else{const pts=[];for(let i=0;i<=24;i++){const t=i/24;let r;if(t<.24)r=.18+.82*Math.pow(t/.24,.7);else if(t>.86)r=Math.sqrt(Math.max(0,1-Math.pow((t-.86)/.14,2)))*.96+.04;else r=1;pts.push(new THREE.Vector2(Math.max(.02,r*D/2),t*L))}
    const f=new THREE.LatheGeometry(pts,14);f.rotateZ(-Math.PI/2);f.translate(-L/2,0,0);body.push(f);
    const jet=k==='h'||k==='m';const sweep=jet?L*(k==='h'?.2:.16):L*.02,cr=jet?L*.2:L*.11,ct=cr*(jet?.3:.6),xle=jet?L*.1:L*.08;const wy=jet?-D*.28:D*.42;
    const w=flat(wingShape(xle,cr,ct,sweep,S/2),Math.max(.25,D*.08));w.translate(0,wy,0);body.push(w);
    const ttail=k==='r'&&L>25;const fh=jet?L*.19:L*.2;
    const fs=new THREE.Shape();fs.moveTo(-L*.34,D*.35);fs.lineTo(-L*.48,D*.35+fh);fs.lineTo(-L*.53,D*.35+fh);fs.lineTo(-L*.5,D*.2);fs.closePath();
    const fin=new THREE.ExtrudeGeometry(fs,{depth:Math.max(.3,D*.08),bevelEnabled:false});fin.translate(0,0,-Math.max(.3,D*.08)/2);tail.push(fin);
    const hs=flat(wingShape(-L*.36,L*.12,L*.05,L*.07,S*(jet?.18:.2)),Math.max(.2,D*.05));hs.translate(ttail?-L*.1:0,ttail?D*.35+fh-.5:D*.12,0);body.push(hs);
    if(jet){const re=k==='h'?D*.27:D*.26;const spots=eng===4?[.22,.4]:[.33];for(const f2 of spots)for(const sd of[-1,1]){const z=sd*S/2*f2*(eng===4?1:1);const x=xle-sweep*f2+L*.04;
      const e=new THREE.CylinderGeometry(re,re*.85,L*.13,12);e.rotateZ(Math.PI/2);e.translate(x,wy-re*1.05,z);engs.push(e)}}
    else{const spots=eng===1?[0]:[.27];for(const f2 of spots)for(const sd of(eng===1?[0]:[-1,1])){const z=sd*S/2*f2;const x=eng===1?L/2:xle+L*.06;
      const n=new THREE.CylinderGeometry(D*.22,D*.18,L*.22,10);n.rotateZ(Math.PI/2);n.translate(x-L*.08,eng===1?0:wy,z);if(eng!==1)engs.push(n);
      const pr=new THREE.CircleGeometry(D*(eng===1?.75:.9),20);pr.rotateY(Math.PI/2);pr.translate(x+L*(eng===1?.01:.04),eng===1?0:wy,z);props.push(pr)}}}
  const mg=a=>a.length?mergeGeometries(a.map(g=>{g=g.index?g.toNonIndexed():g;for(const n of Object.keys(g.attributes))if(!['position','normal','uv'].includes(n))g.deleteAttribute(n);if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));return g})):null;
  return modelCache[key]={body:mg(body),tail:mg(tail),eng:mg(engs),prop:mg(props),L,S,D};}
const matCache={};
function liveryMats(cs){const al=airline(cs)||['', '#6b4fa0','#f2f2f2','#6b4fa0'];const k=al[1]+al[2];if(matCache[k])return matCache[k];
  return matCache[k]={body:new THREE.MeshLambertMaterial({color:al[2]}),tail:new THREE.MeshLambertMaterial({color:al[1]}),eng:new THREE.MeshLambertMaterial({color:0x8f949c}),
    prop:new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false})}}
function silTex(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.translate(64,64);
  x.beginPath();x.ellipse(0,0,60,7,0,0,7);x.fill();x.beginPath();x.moveTo(8,-5);x.lineTo(-14,-58);x.lineTo(-24,-58);x.lineTo(-12,-5);x.lineTo(-12,5);x.lineTo(-24,58);x.lineTo(-14,58);x.lineTo(8,5);x.fill();
  x.beginPath();x.moveTo(-44,0);x.lineTo(-56,-20);x.lineTo(-62,-20);x.lineTo(-58,0);x.lineTo(-62,20);x.lineTo(-56,20);x.fill();return new THREE.CanvasTexture(c)}
const SIL=silTex();
const navMat={r:new THREE.SpriteMaterial({map:GLOW,color:0xff3030,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),
  g:new THREE.SpriteMaterial({map:GLOW,color:0x30ff70,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),
  w:new THREE.SpriteMaterial({map:GLOW,color:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),
  b:new THREE.SpriteMaterial({map:GLOW,color:0xff2020,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})};
const VIS=new Map();
function visualFor(f){let v=VIS.get(f.id);const info=cls(f.type,f.cat),key=info[0]+info[4]+f.cs;if(v&&v.key===key)return v;if(v)dropVisual(f.id);
  const mdl=buildModel(info[0],info[4]);const mats=liveryMats(f.cs);const g=new THREE.Group();g.rotation.order='YZX';
  const inner=new THREE.Group();inner.scale.set(info[1]/mdl.L,(info[1]/mdl.L+info[2]/mdl.S)/2,info[2]/mdl.S);g.add(inner);
  for(const[k,m]of[['body',mats.body],['tail',mats.tail],['eng',mats.eng],['prop',mats.prop]])if(mdl[k]){const me=new THREE.Mesh(mdl[k],m);inner.add(me);if(k==='prop')v={...v,prop:me}}
  const lights=[];const nl=(mat,x,y,z,s)=>{const sp=new THREE.Sprite(mat);sp.position.set(x,y,z);sp.scale.set(s,s,1);inner.add(sp);lights.push(sp);return sp};
  const wy=info[0]==='h'||info[0]==='m'?-mdl.D*.28:mdl.D*.42;
  const red=nl(navMat.r,-mdl.L*.05,wy,-mdl.S/2,6),grn=nl(navMat.g,-mdl.L*.05,wy,mdl.S/2,6),bea=nl(navMat.b,0,mdl.D*.55,0,7),str=nl(navMat.w,-mdl.L*.5,mdl.D*.4,0,9);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:SIL,color:0x000000,transparent:true,opacity:.32,depthWrite:false}));
  sh.renderOrder=1;scene.add(g,sh);
  v={...(v||{}),key,g,inner,sh,red,grn,bea,str,L:info[1],S:info[2],mdl,cls:info[0]};VIS.set(f.id,v);return v}
function dropVisual(id){const v=VIS.get(id);if(!v)return;scene.remove(v.g,v.sh);v.sh.geometry.dispose();v.sh.material.dispose();VIS.delete(id)}

// ---------- data: demo + live ----------
const sim=makeSim(),live=makeLive();
let mode='demo',userMode=null;
sim.init();
function current(){return mode==='live'?[...live.map.values()]:sim.SIM.flights}
function setMode(){const want=userMode||(live.ok?'live':'demo');mode=want==='live'&&!live.ok?'demo':want;
  const n=current().filter(f=>f.ph!=='fly').length;const st=$('status');st.className='status '+mode;
  $('statusTxt').textContent=mode==='live'?`Live · ${live.map.size} aircraft`:'Demo traffic';
  $('abMode').textContent=mode==='live'?`Live positions from ${PROVIDERS[live.prov].name}. Every plane is a real flight near Brisbane Airport right now.`
    :(live.ok?'You switched to demo traffic: made-up flights following Brisbane-style routines.':'The live flight feed could not be reached from this page, so made-up demo flights are moving instead.'+(Object.keys(live.errs).length?' ('+Object.entries(live.errs).map(([k,v])=>k+': '+v).join('; ')+')':''));
  document.querySelectorAll('#modes button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.m===mode));b.disabled=b.dataset.m==='live'&&!live.ok});}
async function poll(){await live.poll();if(live.ok)live.lookupRoutes();setMode()}

// weather & sun
let WX=null,RWY='19',cloudCover=.35,windDir=120,windKt=8;
async function weather(){try{const j=await getJSON('https://api.open-meteo.com/v1/forecast?latitude=-27.38&longitude=153.12&current=temperature_2m,wind_speed_10m,wind_direction_10m,weather_code,cloud_cover&wind_speed_unit=kn&timezone=Australia%2FBrisbane',8000);
  WX=j.current;windDir=WX.wind_direction_10m;windKt=WX.wind_speed_10m;cloudCover=(WX.cloud_cover??35)/100;
  const hw19=Math.cos((windDir-207)*Math.PI/180),hw01=Math.cos((windDir-27)*Math.PI/180);if(windKt>3)RWY=hw01>hw19?'01':'19';sim.SIM.rwy=RWY}catch(e){WX=null}renderWx()}
const WMO=c=>c===0?'Clear':c<=2?'Fair':c===3?'Cloudy':c<=48?'Fog':c<=57?'Drizzle':c<=67?'Rain':c<=82?'Showers':'Storms';
const COMP=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
function renderWx(){if(WX){$('wxT').textContent=Math.round(WX.temperature_2m)+'°';$('wxC').textContent=WMO(WX.weather_code);$('wxW').textContent=`${COMP[Math.round(windDir/22.5)%16]} ${Math.round(windKt)} kt`}
  else{$('wxT').textContent='—°';$('wxC').textContent='';$('wxW').textContent='Wind —'}$('wxR').textContent='Rwy '+RWY}
let night=0,sunDir=new THREE.Vector3(0,1,0);
function sdOf(E,N){const SA=Math.sin(BRG),CA=Math.cos(BRG);return[E*SA+N*CA,-E*CA+N*SA]}
function updateSun(){const p=sun(Date.now());const a=p.alt*Math.PI/180,z=p.az*Math.PI/180;const[s,d]=sdOf(Math.sin(z)*Math.cos(a),Math.cos(z)*Math.cos(a));
  sunDir.set(s,Math.sin(a),-d).normalize();night=Math.min(1,Math.max(0,(3-p.alt)/11));const dusk=Math.max(0,1-Math.abs(p.alt-2)/9)*(1-night*.5);
  const day=new THREE.Color(0x8fbbe0),nt=new THREE.Color(0x0b1530),dk=new THREE.Color(0xf0a070);
  const mid=new THREE.Color(0xcfe2f0).lerp(new THREE.Color(0x1a2848),night).lerp(dk,dusk*.6);
  skyMat.uniforms.top.value.copy(day).lerp(nt,night);skyMat.uniforms.mid.value.copy(mid);skyMat.uniforms.low.value.copy(mid).multiplyScalar(.8);
  scene.fog.color.copy(mid);outer.material.color.setHex(0x86a862).lerp(new THREE.Color(0x1b2420),night);seaMat.color.setHex(0x3f86b4).lerp(new THREE.Color(0x0d1c33),night);
  const sd=p.alt>-2?sunDir.clone():new THREE.Vector3(.3,1,.2).normalize();sunL.position.copy(controls.target).addScaledVector(sd,4000);sunL.target.position.copy(controls.target);
  sunL.intensity=2.4*(1-night)+.45;sunL.color.setHex(0xfff1d6).lerp(new THREE.Color(0xffa060),dusk).lerp(new THREE.Color(0x8aa0d0),night);
  hemi.intensity=1.15*(1-night)+.85;hemi.color.setHex(0xdfefff).lerp(new THREE.Color(0x3a4a78),night);hemi.groundColor.setHex(0x6d7a52).lerp(new THREE.Color(0x1a1c28),night);
  M.glass.emissive.setHex(0xffc878).multiplyScalar(night*.9);WIN.o.emissiveIntensity=night*1.15;WIN.i.emissiveIntensity=night;WIN.p.emissiveIntensity=night*.9;TRAFFIC.setNight(night);GSE.setNight(night);lightSets.forEach(p2=>p2.material.opacity=Math.min(1,night*1.4));apronGlow.forEach(sp=>sp.material.opacity=night*.35);
  for(const c of clouds){c.sp.material.color.setHex(0xffffff).lerp(new THREE.Color(0x4a5570),night).lerp(dk,dusk*.35)}}

// ---------- selection, follow, cockpit ----------
let selId=null,camMode='free',lastUser=0,flight=null;
const tmpV=new THREE.Vector3();
function find(id){return current().find(f=>f.id===id)}
function select(id,fly=true){selId=id;const f=find(id);if(!f){deselect();return}
  $('panel').classList.add('on');document.body.classList.add('sel');renderPanel(true);if(fly)setCam('chase');closeFind();setTimeout(updateViewOffset,400)}
function deselect(){selId=null;setCam('free');$('panel').classList.remove('on');document.body.classList.remove('sel');requestAnimationFrame(updateViewOffset)}
function setCam(m){const prev=camMode;camMode=m;document.body.classList.toggle('cock',m==='cockpit');$('bChase').setAttribute('aria-pressed',String(m==='chase'));$('bCock').setAttribute('aria-pressed',String(m==='cockpit'));
  controls.enabled=m!=='cockpit';camera.fov=m==='cockpit'?64:50;camera.updateProjectionMatrix();
  if(m==='chase'){const f=find(selId);if(f){const v=VIS.get(f.id);const sc=v?v.L:40;const p=V(f.s,f.d,f.alt);flight={from:camera.position.clone(),fromT:controls.target.clone(),t0:performance.now(),dur:1400,len:sc}}}
  if(m==='free'&&prev==='cockpit'){controls.target.copy(camera.position).add(new THREE.Vector3(0,-camera.position.y,0));camera.position.add(new THREE.Vector3(-300,400,300));}
  for(const v of VIS.values())v.g.visible=true;}
function heading(f){return Math.atan2(f.vd,f.vs)}
function chaseOffset(f,len){const yaw=heading(f);const dist=Math.max(len*2.6,70),h=Math.max(len*.8,22);return new THREE.Vector3(-Math.cos(yaw)*dist,h,Math.sin(yaw)*dist)}

// ---------- labels overlay ----------
const lab=$('labels'),lx=lab.getContext('2d');let LW=0,LH=0,LD=1;
function sizeLab(){LD=Math.min(devicePixelRatio||1,2);LW=innerWidth;LH=innerHeight;lab.width=LW*LD;lab.height=LH*LD}
function pill(x,y,txt,colr,boxes,force,sel){lx.font=`600 ${sel?13:11.5}px Inter,system-ui,sans-serif`;const w=lx.measureText(txt).width+20,h=sel?24:20;const r={x:x-w/2,y:y-h,w,h};
  if(!force&&boxes.some(b=>r.x<b.x+b.w&&r.x+r.w>b.x&&r.y<b.y+b.h&&r.y+r.h>b.y))return;boxes.push(r);
  lx.fillStyle=sel?'#6b4fa0':'rgba(30,22,44,.85)';lx.beginPath();lx.roundRect(r.x,r.y,w,h,6);lx.fill();lx.fillStyle=colr;lx.fillRect(r.x+6,r.y+h/2-3,6,6);
  lx.fillStyle='#fff';lx.textBaseline='middle';lx.fillText(txt,r.x+16,r.y+h/2+.5);lx.strokeStyle='rgba(255,255,255,.5)';lx.beginPath();lx.moveTo(x,r.y+h);lx.lineTo(x,r.y+h+6);lx.stroke()}
const bldAt=n=>{const b=BLD.find(x=>x.name===n);if(!b)return null;let s=0,d=0;for(const p of b.o){s+=p[0];d+=p[1]}return[s/b.o.length,d/b.o.length]};
const LL=(la,lo)=>{const p=llToSD(la,lo);return[Math.round(p.s),Math.round(p.d)]};
const DOMT=bldAt('Brisbane Domestic Terminal')||[1800,1050],INTT=bldAt('Brisbane International Terminal')||[-400,800],GAT=bldAt('General Aviation Terminal')||[3100,1300];
const PLACES=[['Domestic terminal',DOMT[0],DOMT[1],25],['International terminal',INTT[0],INTT[1],25],['Control tower',MAP.tower?MAP.tower.s:1353,MAP.tower?MAP.tower.d:991,90],
  ['Runway 01R/19L',(R1.s0+R1.s1)/2,R1.d-60,5],['Runway 01L/19R',(R2.s0+R2.s1)/2,R2.d+60,5],['General aviation',GAT[0],GAT[1],15],
  ['Moreton Bay',9000,-5000,5],['Brisbane River',...LL(-27.3925,153.0985),5],['Port of Brisbane',...LL(-27.3866,153.1640),5],['Kedron Brook',...LL(-27.3830,153.0985),5],['Airtrain',...LL(-27.4040,153.0840),15]];
function project(p){tmpV.copy(p).project(camera);if(tmpV.z>1)return null;return[(tmpV.x+1)/2*LW,(1-tmpV.y)/2*LH]}
function drawLabels(){lx.setTransform(LD,0,0,LD,0,0);lx.clearRect(0,0,LW,LH);const boxes=[];if(camMode==='cockpit'){const f=find(selId);if(f)drawHUD(f)}if(!showLabels)return;
  const camD=camera.position.distanceTo(controls.target);
  if(camMode==='free'&&camD<9000){lx.font='600 12px Inter,system-ui,sans-serif';lx.textAlign='center';
    for(const[n,s,d,h]of PLACES.slice(0,5)){const q=project(V(s,d,h));if(!q)continue;lx.fillStyle='rgba(255,255,255,.88)';const w=lx.measureText(n).width+14;lx.fillRect(q[0]-w/2,q[1]-11,w,20);lx.fillStyle='#2b2238';lx.fillText(n,q[0],q[1]-.5);boxes.push({x:q[0]-w/2,y:q[1]-11,w,h:20})}lx.textAlign='left'}
  const list=current().slice().sort((a,b)=>(b.id===selId)-(a.id===selId)||pri(a)-pri(b));
  for(const f of list){if(camMode==='cockpit'&&f.id===selId)continue;const v=VIS.get(f.id);if(!v||!v.g.visible)continue;
    const d=camera.position.distanceTo(v.g.position);if(f.ph==='park'&&(d>2600||camMode!=='free')&&f.id!==selId)continue;if(d>32000&&f.id!==selId)continue;if(f.static&&f.id!==selId)continue;
    const q=project(tmpV.set(v.g.position.x,v.g.position.y+v.S*.25*v.k+4,v.g.position.z).clone());if(!q||q[0]<-50||q[0]>LW+50||q[1]<-20||q[1]>LH+30)continue;
    const txt=(f.cs||f.reg||'—')+(d<3500||f.id===selId?' · '+(f.type||''):'');pill(q[0],q[1]-6,txt.trim(),PHC[f.ph]||'#fff',boxes,f.id===selId,f.id===selId)}}
const pri=f=>({arr:0,dep:1,roll:2,taxi:3,fly:4,park:5}[f.ph]??6);
let showLabels=true;

// ---------- split-flap ----------
const NBSP=c=>c===' '?'\u00a0':c;const FLAP=' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.·/';
const flapQ=new Set();
function flapRow(el,len){el.textContent='';const cells=[];for(let i=0;i<len;i++){const c=document.createElement('span');c.className='fc';c.textContent='\u00a0';el.append(c);cells.push({el:c,cur:' ',tgt:' ',n:0})}return cells}
function flapSet(cells,str,quick){str=(str||'').toUpperCase();for(let i=0;i<cells.length;i++){const ch=str[i]||' ';const c=cells[i];if(c.tgt===ch&&c.cur===ch)continue;c.tgt=ch;
  if(quick||matchMedia('(prefers-reduced-motion:reduce)').matches){c.cur=ch;c.el.textContent=NBSP(ch);continue}c.n=3+Math.floor(Math.random()*5)+i%4;flapQ.add(c)}}
setInterval(()=>{for(const c of flapQ){if(c.n-->0){c.cur=FLAP[Math.floor(Math.random()*FLAP.length)];c.el.textContent=NBSP(c.cur);c.el.classList.toggle('fl',c.n%2===0)}else{c.cur=c.tgt;c.el.textContent=NBSP(c.tgt);c.el.classList.remove('fl');flapQ.delete(c)}}},55);
function tile(f){const al=airline(f.cs);const t=document.createElement('span');t.className='tile'+(f.intl?' intl':'');t.style.background=al?al[1]:'#5a5d63';t.style.color=al&&al[1]==='#f4f4f4'?'#c8102e':'#fff';t.textContent=(f.cs||'??').slice(0,2);return t}
const ICON={arr:'<svg viewBox="0 0 24 24"><path d="M3 20h18M4.5 11.5l2.2-.6 3.6 2.6 3.7-1 -4.6-6.4 2.4-.6 7 5.6 3-.8a1.6 1.6 0 0 1 .8 3.1L6 17.2 3.5 12z" fill="currentColor"/></svg>',
  dep:'<svg viewBox="0 0 24 24"><path d="M3 20h18M3.6 13.8l2.2-.6 2.4 1.8 3.6-1-3.8-5.8 2.4-.6 6.2 4.8 3.6-1a1.6 1.6 0 0 1 .8 3.1L5.4 18.6z" fill="currentColor"/></svg>',
  taxi:'<svg viewBox="0 0 24 24"><path d="M4 12h13M13 7l5 5-5 5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
  park:'<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3" stroke="currentColor" stroke-width="2" fill="none"/></svg>'};
ICON.roll=ICON.taxi;ICON.fly=ICON.taxi;
function rwyOf(f){if(f.rw)return f.rw;if(!(f.ph==='arr'||f.ph==='roll'||f.ph==='dep'))return'';let best=null,bd=1e9;for(const R of RUNWAYS){const dd=Math.abs(f.d-R.d);if(dd<bd){bd=dd;best=R}}
  if(!best||bd>700)return'';return f.vs>0?best.name[0]:best.name[1]}
const boardRows=[...document.querySelectorAll('#board .brow')].map(r=>({r,tile:r.querySelector('.tilewrap'),cs:flapRow(r.querySelector('.f-cs'),7),ci:flapRow(r.querySelector('.f-city'),innerWidth<430?8:12),rw:flapRow(r.querySelector('.f-rw'),3),ic:r.querySelector('.f-ic'),id:null}));
let boardTick=0;
function updateBoard(){const all=current().filter(f=>!f.static);const arr=all.filter(f=>f.ph==='arr'||(f.kind==='arr'&&f.ph==='roll')).sort((a,b)=>dist(a)-dist(b));
  const dep=all.filter(f=>f.ph==='dep'||f.ph==='roll'||(f.ph==='taxi')).sort((a,b)=>pri(a)-pri(b)||dist(a)-dist(b));
  boardTick++;const picks=[arr[(boardTick>>1)%Math.max(1,Math.min(arr.length,3))]||null,dep[(boardTick>>1)%Math.max(1,Math.min(dep.length,3))]||null];
  picks.forEach((f,i)=>{const b=boardRows[i];if(!f){b.id=null;b.tile.textContent='';flapSet(b.cs,'');flapSet(b.ci,i?'NO DEPARTURES':'NO ARRIVALS');flapSet(b.rw,'');b.ic.innerHTML='';return}
    if(b.id!==f.id){b.id=f.id;b.tile.textContent='';b.tile.append(tile(f))}
    flapSet(b.cs,(f.cs||'').slice(0,7));flapSet(b.ci,city(f.other)||(airline(f.cs)||[''])[0]||'');flapSet(b.rw,rwyOf(f));b.ic.innerHTML=ICON[f.ph]||'';b.ic.style.color=PHC[f.ph]})}
const dist=f=>Math.hypot(f.s-ARP.s,f.d-ARP.d);

// ---------- find panel ----------
let findTab='flights';const findRows=[];
function openFind(){$('find').classList.add('on');renderFind(true);if(!isTouch)$('q').focus()}
function closeFind(){$('find').classList.remove('on')}
function renderFind(first){const q=$('q').value.trim().toLowerCase();const box=$('frows');
  let items;if(findTab==='flights'){items=current().filter(f=>!f.static).filter(f=>!q||[(f.cs||''),f.type||'',(airline(f.cs)||[''])[0],city(f.other),f.reg||''].join(' ').toLowerCase().includes(q)).sort((a,b)=>pri(a)-pri(b)||(!!b.intl-!!a.intl)||String(a.cs).localeCompare(String(b.cs))).slice(0,40)
    .map(f=>({id:f.id,f,a:(f.cs||'').slice(0,7),b:city(f.other)||(airline(f.cs)||[''])[0]||cls(f.type,f.cat)[3]||'',c:f.intl?'INT':(rwyOf(f)||''),ph:f.ph}))}
  else items=PLACES.filter(p=>!q||p[0].toLowerCase().includes(q)).map(p=>({place:p,a:'',b:p[0],c:''}));
  while(findRows.length<items.length){const r=document.createElement('button');r.type='button';r.className='frow';r.innerHTML='<span class="tilewrap"></span><span class="flap f-a"></span><span class="flap f-b"></span><span class="flap f-c"></span><span class="f-ic"></span>';
    const o={r,tile:r.querySelector('.tilewrap'),a:flapRow(r.querySelector('.f-a'),7),b:flapRow(r.querySelector('.f-b'),innerWidth<430?11:15),c:flapRow(r.querySelector('.f-c'),3),ic:r.querySelector('.f-ic'),item:null};
    r.addEventListener('click',()=>{const it=o.item;if(!it)return;if(it.f)select(it.f.id);else{closeFind();goPlace(it.place)}});box.append(r);findRows.push(o)}
  findRows.forEach((o,i)=>{const it=items[i];o.r.hidden=!it;const same=o.item&&it&&o.item.id===it.id&&it.id!=null;o.item=it||null;if(!it)return;o.tile.textContent='';if(it.f)o.tile.append(tile(it.f));else{const t=document.createElement('span');t.className='tile place';t.textContent='◆';o.tile.append(t)}
    const quick=!first&&!same?true:!first;flapSet(o.a,it.a,quick);flapSet(o.b,it.b,quick);flapSet(o.c,it.c,quick);o.ic.innerHTML=it.f?ICON[it.ph]||'':'';o.ic.style.color=it.f?PHC[it.ph]:''});
  $('fempty').hidden=items.length>0;}
function goPlace(p){deselect();const t=V(p[1],p[2],0);const off=camera.position.clone().sub(controls.target).normalize().multiplyScalar(p[0].startsWith('Runway')||p[0].includes('Bay')||p[0].includes('River')?3200:900);
  flight={from:camera.position.clone(),fromT:controls.target.clone(),t0:performance.now(),dur:1400,toT:t,toP:t.clone().add(off.y<.3*off.length()?off.setY(off.length()*.5):off)}}

// ---------- flight panel, journey and telemetry ----------
const HIST=new Map();let lastHist=0;
function sampleHist(t){if(t-lastHist<1000)return;lastHist=t;for(const f of current()){let h=HIST.get(f.id);if(!h){h={kt:[],ft:[],pos:[]};HIST.set(f.id,h)}
  h.kt.push(f.kt||0);h.ft.push(f.alt*3.2808);h.pos.push([f.s,f.d,f.alt]);for(const k of['kt','ft','pos'])if(h[k].length>150)h[k].shift()}
  if(HIST.size>300)for(const id of HIST.keys())if(!find(id))HIST.delete(id)}
function journey(f){const arrived=f.kind==='arr'||(f.airAt&&performance.now()-f.airAt<20*60000);
  // a live plane on the ground that we can't place as arriving or departing gets neutral stages
  if(mode!=='demo'&&!f.kind&&!arrived&&(f.ph==='taxi'||f.ph==='roll'||f.ph==='park'))return{stops:['Stand','Taxiing','Runway'],i:{park:0,taxi:1,roll:2}[f.ph]??1,arr:null};
  if(f.ph==='fly')return{stops:['Passing BNE'],i:0};
  if(f.ph==='arr'||(arrived&&f.ph!=='dep'))return{stops:['Approach','Landing','Taxi in','Gate'],i:{arr:0,roll:1,taxi:2,park:3}[f.ph]??0,arr:true};
  return{stops:['Gate','Taxi out','Take-off','Climb'],i:{park:0,taxi:1,roll:2,dep:3}[f.ph]??0,arr:false}}
let stepKey='';
function renderPanel(full){const f=find(selId);if(!f){deselect();return}const al=airline(f.cs),info=cls(f.type,f.cat);
  if(full){$('pCs').textContent=f.cs||f.reg||'—';$('pTile').textContent='';$('pTile').append(tile(f));stepKey=''}
  $('pAl').textContent=(al?al[0]:(f.reg||'Aircraft'))+' · '+(info[3]||f.type||'');
  const J=journey(f);const code=f.other||'';const there=city(f.other);
  $('rA').textContent=J.arr===null?'BNE':J.arr?(code||'···'):'BNE';$('rB').textContent=J.arr===null?'':J.arr?'BNE':(code||'···');$('rCity').textContent=there||(code?'':J.arr===null?'Route unknown':'Route unknown');
  const ph=$('pPh');ph.textContent=PHN[f.ph]||'';ph.style.background=PHC[f.ph]||'#ccc';
  const key=J.stops.join()+J.i;if(key!==stepKey){stepKey=key;const ol=$('steps');ol.textContent='';J.stops.forEach((n,i)=>{const li=document.createElement('li');li.textContent=n;if(i<J.i)li.className='done';if(i===J.i)li.className='now';ol.append(li)})}
  const kt=f.kt||0,ft=f.alt*3.2808,hdg=sdToTrack(f.vs,f.vd),vs=f.vrate||0;
  $('vKt').textContent=Math.round(kt);$('vKmh').textContent=Math.round(kt*1.852)+' km/h';
  $('vFt').textContent=ft<20?'0':Math.round(ft/10)*10;$('vM').textContent=ft<20?'on the ground':Math.round(f.alt)+' m';
  $('vHdg').textContent=String(Math.round(hdg)%360).padStart(3,'0');$('vVs').textContent=Math.abs(vs)<150?(ft<20?'level':'level flight'):(vs>0?'↑ ':'↓ ')+Math.round(Math.abs(vs)/50)*50+' ft/min';
  $('needle').style.transform=`rotate(${hdg}deg)`;
  const h=HIST.get(f.id);spark($('spKt'),h?h.kt:[],'#22b8b0');spark($('spFt'),h?h.ft:[],'#f2b84b');
  $('pRw').textContent=rwyOf(f)||'—';$('pDist').textContent=(dist(f)/1000).toFixed(1)+' km';$('pType').textContent=info[3]||f.type||'—';$('pReg').textContent=f.reg||(mode==='demo'?'Demo':'—');
  if($('panel').classList.contains('more'))drawProfile(f,J)}
function fitCanvas(c){const W=c.clientWidth,H=c.clientHeight,dp=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(W*dp)){c.width=Math.round(W*dp);c.height=Math.round(H*dp)}const x=c.getContext('2d');x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);return[x,W,H]}
function spark(c,data,colr){const[x,W,H]=fitCanvas(c);if(data.length<2)return;const d=data.slice(-90);const mx=Math.max(...d),mn=Math.min(...d),r=Math.max(1,mx-mn);
  x.beginPath();d.forEach((v,i)=>{const px=i/(d.length-1)*W,py=H-2-(v-mn)/r*(H-4);i?x.lineTo(px,py):x.moveTo(px,py)});x.strokeStyle=colr;x.lineWidth=1.6;x.stroke();
  x.lineTo(W,H);x.lineTo(0,H);x.closePath();x.fillStyle=colr+'22';x.fill()}
// side view: height against distance along the runway, with the 3° approach path
function drawProfile(f,J){const[x,W,H]=fitCanvas($('profile'));let R=null,bd=1e9;for(const R0 of RUNWAYS){const dd=Math.abs(f.d-R0.d);if(dd<bd){bd=dd;R=R0}}
  const southbound=f.vs<0,thr=J.arr?(southbound?R.s1:R.s0):(southbound?R.s1:R.s0);const sg=southbound?-1:1;
  const along=s=>(s-thr)*sg; // metres past the threshold in the direction of travel
  const x0=-12000,x1=6000,top=3500;const X=v=>8+(v-x0)/(x1-x0)*(W-16),Y=ft=>H-18-Math.min(ft,top)/top*(H-30);
  x.font='10px Inter,sans-serif';x.fillStyle='#8d82a3';x.strokeStyle='rgba(255,255,255,.07)';x.lineWidth=1;
  for(const ft of[1000,2000,3000]){x.beginPath();x.moveTo(8,Y(ft));x.lineTo(W-8,Y(ft));x.stroke();x.fillText(ft+' ft',10,Y(ft)-3)}
  for(const km of[-10,-5,0,5]){x.fillText((km>0?'+':'')+km+' km',X(km*1000)-12,H-4)}
  x.fillStyle='#4a4c53';x.fillRect(X(0),Y(0)-1,X(R.s1-R.s0)-X(0),4);x.fillStyle='#8a8f97';x.fillRect(8,Y(0)+3,W-16,1);
  x.setLineDash([5,5]);x.strokeStyle='rgba(242,184,75,.65)';x.beginPath();if(J.arr){x.moveTo(X(x0),Y(-x0*.0524*3.28));x.lineTo(X(0),Y(50))}else{const r0=along(thr+sg*1700);x.moveTo(X(r0),Y(0));x.lineTo(X(x1),Y((x1-r0)*.11*3.28))}x.stroke();x.setLineDash([]);
  x.fillStyle='#b7accb';x.fillText(J.arr?'3° approach path':'typical climb',J.arr?X(-9000):X(1800),J.arr?Y(2500):Y(1600));
  const h=HIST.get(f.id);if(h){x.beginPath();h.pos.forEach(([s,d,a],i)=>{const px=X(along(s)),py=Y(a*3.28);i?x.lineTo(px,py):x.moveTo(px,py)});x.strokeStyle='#22b8b0';x.lineWidth=2;x.stroke()}
  const px=X(Math.max(x0,Math.min(x1,along(f.s)))),py=Y(f.alt*3.28);x.fillStyle='#fff';x.beginPath();x.moveTo(px+7,py);x.lineTo(px-5,py-4);x.lineTo(px-3,py);x.lineTo(px-5,py+4);x.closePath();x.fill();
  x.fillStyle='#f3ead7';x.font='600 11px Inter,sans-serif';x.fillText('Runway '+(southbound?R.name[1]:R.name[0]),X(0)+4,Y(0)-6)}
// cockpit head-up display, drawn over the 3D view
function drawHUD(f){const c='rgba(120,255,170,.95)';lx.save();lx.strokeStyle=c;lx.fillStyle=c;lx.lineWidth=1.6;lx.font='600 13px "Martian Mono",monospace';
  const cx=LW/2,cy=view.cy;const kt=Math.round(f.kt||0),ft=Math.round(f.alt*3.2808/10)*10,hdg=Math.round(sdToTrack(f.vs,f.vd))%360,vs=f.vrate||0;
  // horizon ladder
  const ppd=LH/camera.fov;const pitch=(VIS.get(f.id)?.pitch||0)*57.3;lx.save();lx.translate(cx,cy+pitch*ppd*.0);lx.rotate(-(VIS.get(f.id)?.roll||0)*.8);
  for(const p of[-10,-5,5,10]){const y=-p*ppd+(pitch)*ppd;lx.setLineDash(p<0?[6,5]:[]);lx.beginPath();lx.moveTo(-70,y);lx.lineTo(-30,y);lx.moveTo(30,y);lx.lineTo(70,y);lx.stroke();lx.fillText(String(Math.abs(p)),76,y+4)}lx.restore();lx.setLineDash([]);
  lx.beginPath();lx.arc(cx,cy,6,0,7);lx.moveTo(cx-20,cy);lx.lineTo(cx-6,cy);lx.moveTo(cx+6,cy);lx.lineTo(cx+20,cy);lx.moveTo(cx,cy-6);lx.lineTo(cx,cy-14);lx.stroke();
  const box=(x,y,t,al)=>{lx.textAlign=al;const w=lx.measureText(t).width+14;const bx=al==='left'?x:x-w;lx.strokeRect(bx,y-12,w,22);lx.fillText(t,al==='left'?x+7:x-7,y+4)};
  box(cx-LW*.36,cy,String(kt),'left');box(cx+LW*.36,cy,String(ft),'right');lx.font='600 10px Inter,sans-serif';lx.textAlign='left';lx.fillText('KT',cx-LW*.36,cy+24);lx.textAlign='right';lx.fillText(Math.abs(vs)>150?(vs>0?'+':'−')+Math.round(Math.abs(vs)/50)*50:'FT',cx+LW*.36,cy+24);
  lx.font='600 13px "Martian Mono",monospace';lx.textAlign='center';const hy=cy-LH*.22;
  for(let h=Math.floor(hdg/10)*10-30;h<=hdg+30;h+=10){const x=cx+(h-hdg)*4;lx.beginPath();lx.moveTo(x,hy+8);lx.lineTo(x,hy+14);lx.stroke();if(h%30===0){lx.font='10px "Martian Mono",monospace';lx.fillText(String((((h%360)+360)%360)/10|0).padStart(2,'0'),x,hy+26)}}
  lx.font='600 13px "Martian Mono",monospace';lx.fillText(String(hdg).padStart(3,'0'),cx,hy);
  lx.font='600 12px Inter,sans-serif';lx.fillText((f.cs||'')+' · '+(PHN[f.ph]||''),cx,LH-view.bottom-14);lx.restore()}
// keep the followed plane in the open part of the screen
const view={cy:innerHeight/2,bottom:0};
function updateViewOffset(){const W=innerWidth,H=innerHeight;let top=0,bottom=0;
  if(selId){const p=$('panel').getBoundingClientRect();if(innerWidth<900)bottom=Math.max(0,H-p.top);if(camMode!=='cockpit'){const t=$('top').getBoundingClientRect();top=t.bottom}}
  view.bottom=bottom;const cy=(top+(H-bottom))/2;view.cy=cy;const dy=H/2-cy;if(Math.abs(dy)>2)camera.setViewOffset(W,H,0,dy,W,H);else camera.clearViewOffset()}

// ---------- input ----------
let downAt=null;
renderer.domElement.addEventListener('pointerdown',e=>{downAt={x:e.clientX,y:e.clientY,t:performance.now()};lastUser=performance.now();flight=null});
renderer.domElement.addEventListener('pointerup',e=>{if(!downAt)return;const mv=Math.hypot(e.clientX-downAt.x,e.clientY-downAt.y);if(mv<8&&performance.now()-downAt.t<450)tap(e.clientX,e.clientY);downAt=null});
controls.addEventListener('start',()=>{lastUser=performance.now()});
function tap(x,y){if(camMode==='cockpit')return;let best=null,bd=40;for(const f of current()){if(f.static&&mode==='live')continue;const v=VIS.get(f.id);if(!v||!v.g.visible)continue;const q=project(v.g.position.clone());if(!q)continue;const dd=Math.hypot(q[0]-x,q[1]-y);if(dd<bd){bd=dd;best=f}}
  if(best)select(best.id);else if(selId&&camMode==='free')deselect()}
$('bIn').onclick=()=>zoomBy(.6);$('bOut').onclick=()=>zoomBy(1/.6);$('bHome').onclick=()=>{deselect();flight={from:camera.position.clone(),fromT:controls.target.clone(),t0:performance.now(),dur:1500,toT:HOME.t.clone(),toP:HOME.p.clone()}};
function zoomBy(k){const off=camera.position.clone().sub(controls.target);const n=off.multiplyScalar(k);if(n.length()<controls.minDistance||n.length()>controls.maxDistance)return;flight={from:camera.position.clone(),fromT:controls.target.clone(),t0:performance.now(),dur:450,toT:controls.target.clone(),toP:controls.target.clone().add(n)}}
const goTerm=n=>{const p=PLACES.find(q=>q[0]===n);deselect();const t=V(p[1],p[2],0);flight={from:camera.position.clone(),fromT:controls.target.clone(),t0:performance.now(),dur:1400,toT:t,toP:t.clone().add(new THREE.Vector3(-420,520,560))}};
$('bDom').onclick=()=>goTerm('Domestic terminal');$('bInt').onclick=()=>goTerm('International terminal');$('bFly').onclick=()=>flyStart();
$('bLab').onclick=()=>{showLabels=!showLabels;$('bLab').setAttribute('aria-pressed',String(showLabels))};
$('bFind').onclick=openFind;$('fClose').onclick=closeFind;$('q').addEventListener('input',()=>renderFind(false));
document.querySelectorAll('#ftabs button').forEach(b=>b.onclick=()=>{findTab=b.dataset.t;document.querySelectorAll('#ftabs button').forEach(x=>x.setAttribute('aria-selected',String(x===b)));$('q').placeholder=findTab==='flights'?'Flight, airline, city or type':'Place';renderFind(true)});
boardRows.forEach(b=>b.r.addEventListener('click',()=>{if(b.id)select(b.id)}));
$('pX').onclick=deselect;$('bChase').onclick=()=>setCam(camMode==='chase'?'free':'chase');$('bCock').onclick=()=>setCam(camMode==='cockpit'?'chase':'cockpit');
$('pMore').onclick=()=>{const on=$('panel').classList.toggle('more');$('pMore').textContent=on?'Hide side view':'Side view and details';$('pMore').setAttribute('aria-expanded',String(on));renderPanel(false);setTimeout(updateViewOffset,50)};
$('creditBtn').onclick=()=>$('about').classList.add('on');
$('status').onclick=()=>{$('about').classList.add('on');$('abClose').focus()};$('abClose').onclick=()=>$('about').classList.remove('on');
$('about').addEventListener('click',e=>{if(e.target.id==='about')$('about').classList.remove('on')});
document.querySelectorAll('#modes button').forEach(b=>b.onclick=()=>{userMode=b.dataset.m;deselect();setMode();renderFind(true)});
addEventListener('keydown',e=>{if(e.key==='Escape'){if($('about').classList.contains('on'))$('about').classList.remove('on');else if($('find').classList.contains('on'))closeFind();else deselect()}
  if(e.target.tagName==='INPUT')return;if(e.key==='f'){e.preventDefault();openFind()}if(e.key==='c'&&selId)setCam(camMode==='cockpit'?'chase':'cockpit')});
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();sizeLab();updateViewOffset()}
addEventListener('resize',resize);resize();
document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=performance.now();poll()}});

// ---------- clock ----------
const fmtT=new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Brisbane',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:false});
function tickClock(){const parts=fmtT.formatToParts(new Date());const g=t=>+parts.find(p=>p.type===t).value;const h=g('hour')%12,m=g('minute'),s=g('second');
  $('hh').setAttribute('transform',`rotate(${(h+m/60)*30} 20 20)`);$('mh').setAttribute('transform',`rotate(${(m+s/60)*6} 20 20)`);$('sh').setAttribute('transform',`rotate(${s*6} 20 20)`);
  $('clock').setAttribute('aria-label','Brisbane time '+String(g('hour')).padStart(2,'0')+':'+String(m).padStart(2,'0'));$('fTime').textContent=fmtT.format(new Date())}
setInterval(tickClock,1000);tickClock();

// ---------- main loop ----------
let last=performance.now(),lastSun=0,lastUI=0,lastBoard=0;
const ease=t=>1-Math.pow(1-t,3);
// ---------- ground handling: equipment parked at the stands, tugs and baggage trains driving the aprons ----------
const GSE=(()=>{let sd=31;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;const box=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
  const items=[];// [s,d,yaw,len,wid,hgt,color]
  const put=(g,f,sd2,len,wid,h,col,yo=0)=>{const fx=g.hs,fy=g.hd,sx=-g.hd,sy=g.hs;const p=standPos(g,40);items.push([p.s+fx*f+sx*sd2,p.d+fy*f+sy*sd2,Math.atan2(fy,fx)+yo,len,wid,h,col])};
  for(const g of GATES){if(!['dom','intl','regional','cargo'].includes(g.kind))continue;
    if(r()<.8){put(g,-6,7,6.5,2.1,1.9,0xf2f0ea,.5);}// belt loader beside the hold
    if(r()<.75){put(g,-11,13,2.8,1.6,1.7,0xf4f4f2);for(let k=0;k<3;k++)put(g,-14.5-k*3.6,13,3,1.7,1.5,k%2?0x5c6f86:0x6b7f97)}// tug and baggage carts
    if(r()<.45)put(g,3,-9,7.5,2.5,3.6,0xffffff,-.25);// catering truck
    if(r()<.3)put(g,-20,-12,10,2.5,3,0xe8e6e1,.15);// fuel truck
    if(r()<.5)put(g,8,6,2.6,1.6,1.6,0xf0c23a);// ground power unit
  }
  const statics=new THREE.InstancedMesh(box,new THREE.MeshLambertMaterial({color:0xffffff}),items.length);const o=new THREE.Object3D(),c=new THREE.Color();
  items.forEach(([x,y,a,l,w,h,col],i)=>{o.position.set(x,.3,-y);o.rotation.set(0,a,0);o.scale.set(l,h,w);o.updateMatrix();statics.setMatrixAt(i,o.matrix);statics.setColorAt(i,c.setHex(col))});scene.add(statics);
  // driving routes: the taxi lanes that cross the aprons
  const inP=(P,x,y)=>{let q=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)q=!q}return q};
  const onA=(x,y)=>APRONS.some(a=>inP(a.o,x,y));const runs=[];
  for(const t of TAXI){let cur=[];for(const p of t.p){if(onA(p[0],p[1]))cur.push(p);else{if(cur.length>1)runs.push(cur);cur=[]}}if(cur.length>1)runs.push(cur)}
  const lanes=runs.map(p=>{const cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return{p,cum,L:cum[cum.length-1]}}).filter(l=>l.L>120);
  const at=(l,x)=>{let i=1;while(i<l.cum.length-1&&l.cum[i]<x)i++;const a=l.p[i-1],b=l.p[i],seg=(l.cum[i]-l.cum[i-1])||1,u=Math.min(1,Math.max(0,(x-l.cum[i-1])/seg));return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,(b[0]-a[0])/seg,(b[1]-a[1])/seg]};
  const N=Math.min(70,lanes.length*2),veh=[];let tot=0;for(const l of lanes)tot+=l.L;
  const pick=()=>{let x=r()*tot;for(const l of lanes){x-=l.L;if(x<=0)return l}return lanes[0]};
  for(let i=0;i<N;i++){const l=pick();veh.push({l,x:r()*l.L,dir:r()<.5?1:-1,v:5+r()*3,carts:r()<.7?2+Math.floor(r()*3):0,kind:r()<.15?'bus':'tug'})}
  const parts=veh.reduce((n,v)=>n+1+v.carts,0);const mv=new THREE.InstancedMesh(box,new THREE.MeshLambertMaterial({color:0xffffff}),Math.max(1,parts));scene.add(mv);
  const beacons=pointsOf(veh.map(()=>[0,0,0]),0xffa020,4);const bp=beacons.geometry.attributes.position;
  {let k=0;for(const v of veh){mv.setColorAt(k++,c.setHex(v.kind==='bus'?0x2f6db5:0xf4f4f2));for(let j=0;j<v.carts;j++)mv.setColorAt(k++,c.setHex(j%2?0x5c6f86:0x6b7f97))}}
  function update(dt,t){let k=0;veh.forEach((v,i)=>{v.x+=v.v*dt*v.dir;if(v.x<0||v.x>v.l.L){v.dir*=-1;v.x=Math.max(0,Math.min(v.l.L,v.x))}
      const place=(x,len,wid,h)=>{const[a,b,ux,uy]=at(v.l,Math.max(0,Math.min(v.l.L,x)));const dx=ux*v.dir,dy=uy*v.dir,off=-14;const px=a-dy*off,py=b+dx*off;o.position.set(px,.3,-py);o.rotation.set(0,Math.atan2(dy,dx),0);o.scale.set(len,h,wid);o.updateMatrix();mv.setMatrixAt(k++,o.matrix);return[px,py]};
      const[hx,hy]=v.kind==='bus'?place(v.x,12,2.5,3.1):place(v.x,2.8,1.6,1.7);for(let j=0;j<v.carts;j++)place(v.x-v.dir*(3.6+j*3.6),3,1.7,1.5);
      const on=(Math.floor(t/400)+i)%3===0;bp.setXYZ(i,hx,on?3.4:-50,-hy)});mv.instanceMatrix.needsUpdate=true;bp.needsUpdate=true}
  function setNight(n){beacons.material.opacity=Math.min(1,.35+n)}
  return{update,setNight}})();
// ---------- crisp roads with lane markings near the airport ----------
const ROADW={1:11.5,2:6.5,3:14,4:11,5:9,6:7,7:7,8:5};
{const mkTex=(kind)=>{const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');x.fillStyle='#55585e';x.fillRect(0,0,128,256);
    x.fillStyle='rgba(255,255,255,.035)';for(let i=0;i<220;i++)x.fillRect(Math.random()*128,Math.random()*256,2,2);x.fillStyle='rgba(0,0,0,.05)';for(let i=0;i<220;i++)x.fillRect(Math.random()*128,Math.random()*256,2,2);
    if(kind==='st'){x.fillStyle='#b9b6ae';x.fillRect(0,0,5,256);x.fillRect(123,0,5,256)}
    else{x.fillStyle='#ecebe6';x.fillRect(5,0,3,256);x.fillRect(120,0,3,256);
      if(kind==='mw')for(const cx of[45,83])x.fillRect(cx-1,0,3,64);
      if(kind==='tw')x.fillRect(63,0,3,64);}
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
  const G={mw:[],tw:[],st:[]};
  const near=(x,y,m)=>x>NB.s0-m&&x<NB.s1+m&&y>NB.d0-m&&y<NB.d1+m;
  const strip=(P,w,key,y)=>{const n=P.length;if(n<2)return;const pos=[],uv=[];let acc=0;const nrm=[];
    for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;let nx=-ty,ny=tx;
      if(i>0&&i<n-1){const ax=P[i][0]-P[i-1][0],ay=P[i][1]-P[i-1][1],al=Math.hypot(ax,ay)||1;const c=Math.max(.4,(-ay/al)*nx+(ax/al)*ny);nx/=c;ny/=c}nrm.push([nx,ny])}
    const L=[],R=[],V=[];for(let i=0;i<n;i++){if(i)acc+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);const[nx,ny]=nrm[i];L.push([P[i][0]+nx*w/2,P[i][1]+ny*w/2]);R.push([P[i][0]-nx*w/2,P[i][1]-ny*w/2]);V.push(acc/12)}
    for(let i=1;i<n;i++){const q=[[L[i-1],0,V[i-1]],[R[i-1],1,V[i-1]],[R[i],1,V[i]],[L[i-1],0,V[i-1]],[R[i],1,V[i]],[L[i],0,V[i]]];for(const[[px,pz],u,v]of q){pos.push(px,y,-pz);uv.push(u,v)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G[key].push(g)};
  for(const S of STREETS){if(!S.p.some(([x,y])=>near(x,y,3000)))continue;strip(S.p,S.s?5:7,'st',.26)}
  for(const R of ROADS){if(!R.p.some(([x,y])=>near(x,y,3500)))continue;strip(R.p,ROADW[R.c]||8,R.c<=2?'mw':R.c<=5?'tw':'st',R.c<=2?.29:.28)}
  for(const k in G){if(!G[k].length)continue;const m=new THREE.MeshLambertMaterial({map:mkTex(k),side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:k==='st'?-3:-4,polygonOffsetUnits:k==='st'?-3:-4});
    const g=mergeGeometries(G[k]);g.computeVertexNormals();scene.add(new THREE.Mesh(g,m));}}
// ---------- road traffic and street lights ----------
const TRAFFIC=(()=>{let sd=11;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const near=(x,y,m)=>x>NB.s0-m&&x<NB.s1+m&&y>NB.d0-m&&y<NB.d1+m;
  const lanes=[];
  const addRoad=(p,c)=>{const q=p.filter(([x,y])=>near(x,y,3500));if(q.length<2)return;const cum=[0];for(let i=1;i<q.length;i++)cum.push(cum[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));const L=cum[cum.length-1];if(L<60)return;lanes.push({p:q,cum,L,c})};
  for(const R of ROADS)if(R.c<=5)addRoad(R.p,R.c);
  for(const S of STREETS)if(!S.s)addRoad(S.p,7);
  // street lights along the bigger roads and streets near the airport
  const lamps=[],poles=[];for(const l of lanes){if(l.c>5&&!near(l.p[0][0],l.p[0][1],1200))continue;const gap=l.c<=2?45:l.c<=5?40:55;
    for(let x=gap/2;x<l.L;x+=gap){const[a,b,ux,uy]=at(l,x);const side=(Math.floor(x/gap)%2?1:-1)*(l.c<=2?7.5:l.c<=5?5.5:4);const px=a-uy*side,py=b+ux*side;poles.push([px,py]);lamps.push([px,8.2,-py])}
    if(lamps.length>9000)break}
  function at(l,x){let i=1;while(i<l.cum.length-1&&l.cum[i]<x)i++;const a=l.p[i-1],b=l.p[i],seg=(l.cum[i]-l.cum[i-1])||1,u=Math.min(1,Math.max(0,(x-l.cum[i-1])/seg));const ux=(b[0]-a[0])/seg,uy=(b[1]-a[1])/seg;return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,ux,uy,i]}
  const lampPts=pointsOf(lamps,0xffcf87,4.5);
  // warm pools of light on the road under each lamp
  const pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:GLOW,color:0xffb860,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}),lamps.length);
  {const o=new THREE.Object3D();lamps.forEach(([x,,z],i)=>{o.position.set(x,.5,z);o.scale.set(17,1,17);o.updateMatrix();pool.setMatrixAt(i,o.matrix)});pool.instanceMatrix.needsUpdate=true;scene.add(pool)}
  // cars: more on motorways and main roads, a few on residential streets
  const W={1:14,2:6,3:9,4:6,5:4,7:.7},cars=[];let total=0;for(const l of lanes)total+=l.L*(W[l.c]||1)/1000;
  const want=Math.min(1100,Math.round(total*1.3));const pick=()=>{let x=r()*total;for(const l of lanes){x-=l.L*(W[l.c]||1)/1000;if(x<=0)return l}return lanes[0]};
  const PAL=[0xf4f4f2,0x1f2226,0x9aa1a8,0xc8ccd0,0x2c4a78,0xa32a2a,0x3d3f44,0xe8e2d0,0x5b6b52,0xd9a23a];
  const spawn=(cr,anywhere)=>{const l=pick();cr.l=l;const one=l.c<=2;cr.dir=one?1:(r()<.5?1:-1);cr.x=anywhere?r()*l.L:(cr.dir>0?0:l.L);
    cr.v=(l.c===1?24:l.c<=3?16:l.c<=5?13:9)*(.85+r()*.3);cr.off=one?(l.c===1?[-3.6,0,3.6][Math.floor(r()*3)]:0):l.c===3?(r()<.5?1.75:5.1):l.c===4?2.7:l.c===5?2.2:1.8};
  for(let i=0;i<want;i++){const cr={};spawn(cr,true);cars.push(cr)}
  const body=new THREE.BoxGeometry(4.4,1.15,1.85);body.translate(0,.9,0);const cab=new THREE.BoxGeometry(2.3,.7,1.6);cab.translate(-.3,1.8,0);
  const cg=mergeGeometries([body.toNonIndexed(),cab.toNonIndexed()]);
  const mesh=new THREE.InstancedMesh(cg,new THREE.MeshLambertMaterial({color:0xffffff}),cars.length);const cc=new THREE.Color();cars.forEach((c,i)=>mesh.setColorAt(i,cc.setHex(PAL[Math.floor(r()*PAL.length)])));scene.add(mesh);
  const head=pointsOf(cars.map(()=>[0,0,0]),0xfff4d6,4),tail=pointsOf(cars.map(()=>[0,0,0]),0xff2a1a,3.2);
  const hp=head.geometry.attributes.position,tp=tail.geometry.attributes.position,o=new THREE.Object3D();
  function update(dt){for(let i=0;i<cars.length;i++){const c=cars[i];c.x+=c.v*dt*c.dir;if(c.x<0||c.x>c.l.L)spawn(c,false);
      const[a,b,ux,uy]=at(c.l,c.x),dx=ux*c.dir,dy=uy*c.dir;const px=a-dy*c.off,py=b+dx*c.off;// keep left
      o.position.set(px,0,-py);o.rotation.set(0,Math.atan2(dy,dx),0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
      hp.setXYZ(i,px+dx*2.3,.8,-(py+dy*2.3));tp.setXYZ(i,px-dx*2.3,.9,-(py-dy*2.3))}
    mesh.instanceMatrix.needsUpdate=true;hp.needsUpdate=true;tp.needsUpdate=true}
  function setNight(n){lampPts.material.opacity=Math.min(1,n*1.3);pool.material.opacity=Math.min(.45,n*.5);head.material.opacity=Math.min(1,n*1.4);tail.material.opacity=Math.min(1,n*1.4)}
  return{update,setNight,cars,count:cars.length,lamps:lamps.length}})();
// ---------- fly mode ----------
const ME={id:'__me',cs:'QFA1',type:'B738',cat:'A3',s:0,d:0,alt:600,vs:1,vd:0,kt:200,ph:'fly',static:false};
const FLY=makeFly({THREE,scene,camera,controls,mergeGeometries,WIN,GLOW,FB,
  onEnter(){document.body.classList.add('flying');deselect();$('find').classList.remove('on');scene.fog.near=2500;scene.fog.far=7500},
  onExit(){flyLOD(true);document.body.classList.remove('flying');scene.fog.near=9000;scene.fog.far=30000;dropVisual('__me');camera.up.set(0,1,0);controls.target.set(900,0,-650);camera.position.set(-600,1900,1250);controls.update()}});
// while flying, draw only the airport's trees, parked cars and lamps that are near the plane (phones thank us)
const FLYLOD=[];let flyTick=0;
function flyLOD(reset){if(reset){for(const o of FLYLOD){o.instanceMatrix.array.set(o.__all);o.count=o.__n;o.instanceMatrix.needsUpdate=true;if(o.instanceColor){o.instanceColor.array.set(o.__col);o.instanceColor.needsUpdate=true}o.boundingSphere=null;o.visible=o.__vis}FLYLOD.length=0;return}
  if(!FLYLOD.length)for(const o of scene.children)if(o.isInstancedMesh&&o.count>=3000){o.__all=o.instanceMatrix.array.slice();o.__n=o.count;o.__vis=o.visible;if(o.instanceColor)o.__col=o.instanceColor.array.slice();FLYLOD.push(o)}
  if(flyTick++%20)return;const cx=camera.position.x,cz=camera.position.z,R2=6500*6500;
  for(const o of FLYLOD){const A=o.__all,M=o.instanceMatrix.array,C=o.__col,IC=o.instanceColor&&o.instanceColor.array;let n=0;
    for(let i=0;i<o.__n;i++){const x=A[i*16+12]-cx,z=A[i*16+14]-cz;if(x*x+z*z>R2)continue;if(n!==i)for(let k=0;k<16;k++)M[n*16+k]=A[i*16+k];if(C&&n!==i)for(let k=0;k<3;k++)IC[n*3+k]=C[i*3+k];n++}
    o.count=n;o.instanceMatrix.needsUpdate=true;if(IC)o.instanceColor.needsUpdate=true;o.boundingSphere=null}}
function flyStart(){// start over the airport, heading for the city
  const yaw=Math.atan2(4800-900,-10800-1500);FLY.place(1500,900,450,yaw,105);FLY.enter()}
{const hud=document.createElement('div');hud.id='flyhud';hud.innerHTML='<div id="fhv"></div><div class="fbtns"><button type="button" id="fThrUp" aria-label="More power">＋</button><button type="button" id="fThrDn" aria-label="Less power">－</button><button type="button" id="fExit">Land</button></div><div id="fhint">Drag to steer, up to climb · ＋/－ for power</div><form id="fgo"><input id="fq" type="search" placeholder="Fly to a suburb or street" autocomplete="off" enterkeyhint="go"><span id="fmsg"></span></form>';document.body.append(hud);
  $('fExit').onclick=()=>FLY.exit();
  // jump to a place by name (OpenStreetMap's own search, limited to Greater Brisbane)
  $('fgo').onsubmit=async e=>{e.preventDefault();const q=$('fq').value.trim();if(!q)return;$('fmsg').textContent='Searching…';
    try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&bounded=1&viewbox=152.80,-27.05,153.30,-27.85&q='+encodeURIComponent(q));const j=await r.json();
      if(!j.length){$('fmsg').textContent='Not found in Greater Brisbane';return}const p=llToSD(+j[0].lat,+j[0].lon);
      FLY.place(p.s-Math.cos(FLY.st.yaw)*900,p.d-Math.sin(FLY.st.yaw)*900,300,FLY.st.yaw,90);FLY.st.cam=null;$('fmsg').textContent=j[0].display_name.split(',').slice(0,2).join(',');$('fq').blur()}
    catch(err){$('fmsg').textContent='Search is unavailable right now'}};
  $('fgo').addEventListener('pointerdown',e=>e.stopPropagation());const thr=(dv)=>{FLY.st.thr=Math.max(0,Math.min(1,FLY.st.thr+dv))};
  for(const[id,dv]of[['fThrUp',.12],['fThrDn',-.12]]){const b=$(id);let tmr=null;b.onpointerdown=e=>{e.stopPropagation();thr(dv);tmr=setInterval(()=>thr(dv/3),120)};b.onpointerup=b.onpointerleave=()=>clearInterval(tmr)}
  let drag=null;const cv=renderer.domElement;
  cv.addEventListener('pointerdown',e=>{if(!FLY.on)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};$('fhint').style.opacity=0},{capture:true});
  addEventListener('pointermove',e=>{if(!FLY.on||!drag||e.pointerId!==drag.id)return;FLY.st.sx=Math.max(-1,Math.min(1,(e.clientX-drag.x)/90));FLY.st.sy=Math.max(-1,Math.min(1,(e.clientY-drag.y)/90))});
  const end=e=>{if(drag&&e.pointerId===drag.id){drag=null;FLY.st.sx=0;FLY.st.sy=0}};addEventListener('pointerup',end);addEventListener('pointercancel',end);
  addEventListener('keydown',e=>{if(FLY.on){FLY.st.keys[e.key]=true;if(e.key==='Escape')FLY.exit()}});addEventListener('keyup',e=>{FLY.st.keys[e.key]=false})}
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.1,(t-last)/1000);last=t;
  if(t-lastSun>20000){updateSun();lastSun=t}
  if(mode==='demo')sim.tick(dt);else live.step(t);TRAFFIC.update(dt);GSE.update(dt,t);
  sampleHist(t);
  const list=current();const seen=new Set();const camPos=camera.position;
  const blink=Math.floor(t/90)%13===0,bk2=Math.floor(t/600)%2===0;
  for(const f of list){seen.add(f.id);const v=visualFor(f);const p=V(f.s,f.d,f.alt);const dCam=camPos.distanceTo(p);
    const k=(camMode!=='free'&&f.id===selId)?1:Math.min(4,Math.max(1,dCam/1100));v.k=k;
    v.g.position.copy(p);const yaw=heading(f);
    const tp=f.alt>1?Math.atan2((f.vrate||0)/196.85,Math.max((f.kt||100)*.5144,30))+(f.ph==='arr'?.05:f.ph==='dep'?.12:0):0;
    v.pitch=(v.pitch??0)+(tp-(v.pitch??0))*Math.min(1,dt*2);let dy=yaw-(v.yaw??yaw);dy=Math.atan2(Math.sin(dy),Math.cos(dy));v.yaw=yaw;
    const tr=f.alt>1?Math.max(-.5,Math.min(.5,-dy/Math.max(dt,.016)*1.2)):0;v.roll=(v.roll??0)+(tr-(v.roll??0))*Math.min(1,dt*1.5);
    v.g.rotation.set(v.roll,yaw,v.pitch);v.g.scale.setScalar(k);
    v.g.position.y=f.alt+(v.cls==='x'?0:v.mdl.D*.5*k)+.2;
    if(v.prop)v.prop.visible=true;
    const nightOn=night>.25;v.red.visible=v.grn.visible=nightOn;v.str.visible=blink&&(f.alt>1||f.ph==='roll');v.bea.visible=(f.ph!=='park')&&bk2;
    // shadow on the ground along the sun
    const sd=sunDir.y>.12?sunDir:null;const off=sd?Math.min(f.alt/sd.y,6000):0;v.sh.position.set(p.x-(sd?sd.x*off:0),.6,p.z-(sd?sd.z*off:0));
    v.sh.rotation.set(0,yaw,0);v.sh.scale.set(v.L*k*1.05,1,v.S*k*1.05);v.sh.material.opacity=(sd?.32:.12)*Math.max(0,1-f.alt/2500);v.sh.visible=v.sh.material.opacity>.02;
    v.g.visible=!(camMode==='cockpit'&&f.id===selId)&&!(dCam>32000&&f.id!==selId)}
  if(FLY.on){const v=visualFor(ME);seen.add('__me');v.g.scale.setScalar(1);if(!v.dim){v.dim=1;for(const sp of[v.red,v.grn,v.bea,v.str])sp.scale.multiplyScalar(.3)}v.red.visible=v.grn.visible=night>.25;v.str.visible=blink;v.bea.visible=bk2;FLY.update(dt,v.g);flyLOD(false);ME.s=FLY.st.s;ME.d=FLY.st.d;ME.alt=FLY.st.alt;v.sh.visible=false;
    $('fhv').textContent=`${Math.round(FLY.st.v/.5144)} kt · ${Math.round(FLY.st.alt/.3048).toLocaleString()} ft · ${String(Math.round(sdToTrack(Math.cos(FLY.st.yaw),Math.sin(FLY.st.yaw)))%360).padStart(3,'0')}°`}
  for(const id of[...VIS.keys()])if(!seen.has(id))dropVisual(id);
  // runway strobe
  if(night>.25){const R=RUNWAYS[Math.floor(t/1400)%2];const e=RWY==='19'?R.s1:R.s0,g=RWY==='19'?1:-1;const run=Math.floor(t/70)%20;strobe.visible=run<15;strobe.position.set(e+g*(15-run)*60,4,-R.d);strobe.material.opacity=night}else strobe.visible=false;
  // clouds drift with the wind
  const wv=windKt*.5144*.6,wa=(windDir+180)*Math.PI/180;const[ws,wd]=sdOf(Math.sin(wa)*wv,Math.cos(wa)*wv);
  for(const c of clouds){c.sp.position.x+=ws*dt;c.sp.position.z-=wd*dt;if(c.sp.position.x>12000)c.sp.position.x-=19000;if(c.sp.position.x<-7000)c.sp.position.x+=19000;if(c.sp.position.z<-9000)c.sp.position.z+=16000;if(c.sp.position.z>7000)c.sp.position.z-=16000;
    {const cd=c.sp.position.distanceTo(camPos);c.sp.material.opacity=Math.min(.92,.25+cloudCover*1.1)*(1-night*.75)*Math.min(1,Math.max(0,(cd-c.w*.6)/(c.w*1.2)));}c.sp.visible=c.sp.material.opacity>.05&&cloudCover>.05;
    const off=sunDir.y>.15?c.sp.position.y/sunDir.y:0;c.sh.position.set(c.sp.position.x-sunDir.x*off,.8,c.sp.position.z-sunDir.z*off);c.sh.material.opacity=sunDir.y>.15?.13*cloudCover*1.5:0;c.sh.visible=c.sh.material.opacity>.01}
  // cameras
  const f=selId?find(selId):null;
  if(FLY.on){}
  else if(camMode==='cockpit'&&f){const v=VIS.get(f.id);const yaw=heading(f);const fw=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    const eye=v.g.position.clone().addScaledVector(fw,v.L*.44).add(new THREE.Vector3(0,v.mdl.D*.28,0));camera.position.copy(eye);
    const pitch=(v.pitch||0)*.7-.06;const look=eye.clone().addScaledVector(fw,100);look.y+=Math.tan(pitch)*100;camera.up.set(0,1,0);camera.lookAt(look);camera.rotateZ(-(v.roll||0)*.8)}
  else if(camMode==='chase'&&f){const v=VIS.get(f.id);const tgt=V(f.s,f.d,f.alt+(v?v.mdl.D*.5:2));
    if(flight){const u=Math.min(1,(t-flight.t0)/flight.dur),e=ease(u);const want=tgt.clone().add(chaseOffset(f,v?v.L:40));controls.target.lerpVectors(flight.fromT,tgt,e);camera.position.lerpVectors(flight.from,want,e);if(u>=1)flight=null}
    else{const delta=tgt.clone().sub(controls.target);controls.target.add(delta);camera.position.add(delta);
      if(t-lastUser>2500){const off=camera.position.clone().sub(controls.target);const want=chaseOffset(f,v?v.L:40);const cur=Math.atan2(off.z,off.x),des=Math.atan2(want.z,want.x);let da=des-cur;da=Math.atan2(Math.sin(da),Math.cos(da));
        const na=cur+da*Math.min(1,dt*.9);const hr=Math.hypot(off.x,off.z);off.x=Math.cos(na)*hr;off.z=Math.sin(na)*hr;camera.position.copy(controls.target).add(off)}}
    controls.update()}
  else{if(flight&&flight.toT){const u=Math.min(1,(t-flight.t0)/flight.dur),e=ease(u);controls.target.lerpVectors(flight.fromT,flight.toT,e);camera.position.lerpVectors(flight.from,flight.toP,e);if(u>=1)flight=null}
    controls.target.x=Math.max(-8000,Math.min(12000,controls.target.x));controls.target.z=Math.max(-9000,Math.min(8000,controls.target.z));controls.target.y=0;controls.update()}
  if(camera.position.y<3)camera.position.y=3;
  {const cd=camera.position.y;crisp.line.visible=crisp.mark.visible=cd<1400||camMode!=='free';}
  sky.position.copy(camera.position);
  renderer.render(scene,camera);drawLabels();
  if(t-lastUI>250){lastUI=t;if(selId)renderPanel(false);if($('find').classList.contains('on')&&t-lastBoard>3000){lastBoard=t;renderFind(false)}}
  if(t-boardT>3000){boardT=t;updateBoard();setModeText()}}
let boardT=0;
function setModeText(){if(mode==='live')$('statusTxt').textContent=`Live · ${live.map.size} aircraft`}

// ---------- boot ----------
updateSun();renderWx();setMode();updateBoard();
poll();setInterval(()=>{if(document.hidden)return;if(live.ok||live.fails<3||Math.random()<.08)poll()},5000);
setInterval(()=>{if(live.ok)live.lookupRoutes()},30000);
weather();setInterval(weather,10*60000);
$('loading').classList.add('done');
requestAnimationFrame(frame);
window.__bne={THREE,traffic:TRAFFIC,fly:FLY,flyStart,scene,camera,controls,select,setCam,current,renderer};
