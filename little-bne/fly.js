// Fly mode for Little BNE: take the controls of a plane and fly over Greater Brisbane.
// The city streams in as 2 km tiles (buildings, roads, water, parks, coastline) built from OpenStreetMap.
export function makeFly(o){
  const {THREE,scene,camera,controls,mergeGeometries,WIN,GLOW,FB,onEnter,onExit}=o;
  const base=new URL('bris/',import.meta.url);
  let index=null,TS=2000,MR=32;const have=new Set();
  const tiles=new Map();// key -> {state,ground,bld,data}
  const queue=[];let busy=0;
  const st={on:false,s:0,d:0,alt:600,yaw:0,pitch:0,roll:0,v:110,thr:.45,sx:0,sy:0,keys:{},cam:null};
  const COL={land:'#93b56c',sea:'#3f86b4',water:'#4a8fbd',res:'#c9c2ad',ind:'#b7b3ab',com:'#cdb9ae',
    g:{1:'#86b85a',2:'#8fc865',3:'#9dcc76',4:'#5f8f4a',5:'#7d9b57',6:'#9fb48a',7:'#7fa08a',8:'#e4d6a8',9:'#b5b874'},
    road:{1:'#f2c86b',2:'#f2c86b',3:'#fbe7a8',4:'#fff6d8',5:'#ffffff',6:'#ffffff',7:'#f4f2ee',8:'#ebe8e2',9:'#e6e1d6'},
    roadW:{1:16,2:9,3:14,4:12,5:10,6:8,7:8,8:5,9:4},rail:'#7a7268'};
  // building colours by kind: walls, roofs
  const WALL={0:[.88,.86,.82],1:[.94,.91,.85],2:[.86,.85,.83],3:[.78,.79,.8],4:[.84,.86,.88],5:[.9,.86,.78],6:[.8,.8,.8],7:[.8,.8,.78]};
  const ROOF=[[.71,.40,.29],[.78,.48,.35],[.56,.58,.60],[.85,.84,.82],[.43,.45,.47],[.66,.33,.24],[.62,.64,.62]];
  const FLAT={0:[.78,.78,.76],2:[.74,.75,.76],3:[.72,.74,.77],4:[.7,.72,.74],5:[.8,.78,.74],6:[.7,.7,.7],7:[.6,.61,.62]};
  const dec=(a,ox,oy)=>{const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push([ox+x/2,oy+y/2])}return p};
  async function loadIndex(){if(index)return;const j=await (await fetch(new URL('index.json?v=2',base))).json();index=j;TS=j.ts;MR=j.mr;for(const[i,k]of j.tiles)have.add(i+'_'+k);const S=j.sea||[];for(let n=0;n<S.length;n+=2){have.add(S[n]+'_'+S[n+1]);seaSet.add(S[n]+'_'+S[n+1])}}
  const seaSet=new Set(),SEA={m:'S',b:[],r:[],w:[],g:[],l:[],x:[]};
  // ---- ground texture for one tile
  const seaGround=new THREE.MeshLambertMaterial({color:0x3f86b4});
  function paintGround(t,data,N=512){if(data===SEA){const m=new THREE.Mesh(new THREE.PlaneGeometry(TS,TS,24,24).rotateX(-Math.PI/2),seaGround);m.position.set(t.i*TS+TS/2,-.35,-(t.j*TS+TS/2));return m}const k=N/TS;const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');
    const ox=t.i*TS,oy=t.j*TS;x.setTransform(k,0,0,-k,-ox*k,(oy+TS)*k);
    x.fillStyle=COL.land;x.fillRect(ox,oy,TS,TS);
    const poly=(P)=>{x.beginPath();x.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++)x.lineTo(P[i][0],P[i][1]);x.closePath()};
    for(const[code,a]of data.g){const P=dec(a,ox,oy);x.fillStyle=code>20?(code===21?COL.res:code===22?COL.ind:COL.com):(COL.g[code]||COL.land);poly(P);x.fill()}
    for(const a of data.w){x.fillStyle=COL.water;poly(dec(a,ox,oy));x.fill()}
    x.lineCap='round';x.lineJoin='round';
    for(const[w,a]of data.l){x.strokeStyle=COL.water;x.lineWidth=w;const P=dec(a,ox,oy);x.beginPath();x.moveTo(P[0][0],P[0][1]);for(const p of P)x.lineTo(p[0],p[1]);x.stroke()}
    // sea from the land mask (soft edges come from drawing the small mask scaled up)
    if(data.m!=='L'){const n=TS/MR;const mc=document.createElement('canvas');mc.width=mc.height=n;const mx=mc.getContext('2d');const id=mx.createImageData(n,n);
      if(data.m==='S'){for(let i=0;i<n*n;i++){id.data[i*4+3]=255}}else{const b=atob(data.m);for(let i=0;i<n*n;i++){const land=(b.charCodeAt(i>>3)>>(i&7))&1;id.data[i*4+3]=land?0:255}}
      for(let i=0;i<n*n;i++){id.data[i*4]=63;id.data[i*4+1]=134;id.data[i*4+2]=180}mx.putImageData(id,0,0);
      x.save();x.setTransform(1,0,0,1,0,0);x.imageSmoothingEnabled=true;x.translate(0,N);x.scale(N/n,-N/n);x.drawImage(mc,0,0);x.restore()}
    const order=data.r.slice().sort((a,b)=>Math.floor(b[0]/10)-Math.floor(a[0]/10));
    for(const pass of[0,1])for(const[code,a]of order){const c2=Math.floor(code/10);const P=dec(a,ox,oy);const w=COL.roadW[c2]||6;
      x.strokeStyle=pass?COL.road[c2]:'rgba(90,90,90,.35)';x.lineWidth=pass?w:w+3;x.beginPath();x.moveTo(P[0][0],P[0][1]);for(const p of P)x.lineTo(p[0],p[1]);x.stroke()}
    for(const[,a]of data.x){const P=dec(a,ox,oy);x.strokeStyle=COL.rail;x.lineWidth=4;x.beginPath();x.moveTo(P[0][0],P[0][1]);for(const p of P)x.lineTo(p[0],p[1]);x.stroke()}
    for(const[h2,kk,a]of data.b){const P=dec(a,ox,oy);x.fillStyle=kk===1?'#b3866f':'#a9aaa8';poly(P);x.fill()}
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
    const g=new THREE.PlaneGeometry(TS,TS,24,24).rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex}));
    m.position.set(ox+TS/2,-.35,-(oy+TS/2));return m}
  // ---- buildings for one tile: walls carry window uvs, roofs are flat (or pitched-looking colours for houses)
  function* buildBlds(t,data){const ox=t.i*TS,oy=t.j*TS;const W={pos:[],nor:[],col:[],uv:[]},R={pos:[],nor:[],col:[]},HW={pos:[],nor:[],col:[]};let seed=(t.i*7919+t.j*104729)>>>0||1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;let n=0;
    for(const b of data.b){if(++n%150===0)yield null;const[h2,k,a,mn]=b;let P=dec(a,ox,oy);let cs=0,cd=0;for(const[s,d]of P){cs+=s;cd+=d}cs/=P.length;cd/=P.length;
      if(cs>FB.s0&&cs<FB.s1&&cd>FB.d0&&cd<FB.d1)continue;// the airport scene draws its own buildings there
      let ar=0;for(let i=0,j=P.length-1;i<P.length;j=i++)ar+=(P[j][0]+P[i][0])*(P[j][1]-P[i][1]);if(ar>0)P=P.reverse();
      const h=h2/2,y0=(mn||0)/2,sh=.93+rnd()*.12,wc=(WALL[k]||WALL[0]).map(v=>v*sh);const rc=(k===1||(k===0&&Math.abs(ar)<400))?ROOF[Math.floor(rnd()*ROOF.length)]:(FLAT[k]||FLAT[0]).map(v=>v*(.95+rnd()*.08));
      // houses: plain walls and a hipped roof, so suburbs read as suburbs
      if((k===1||k===0||k===6)&&h<=8&&!y0&&Math.abs(ar)<900){const wh=k===6?h:Math.min(h,3.6)*(.92+rnd()*.12);const cx=cs,cz=cd;const ap=k===6?wh:wh+1.6+Math.min(2.2,Math.sqrt(Math.abs(ar)/2)*.09);
        const hc=k===6?(FLAT[6]):[.92,.89,.84].map(v=>v*sh*(.96+rnd()*.08));
        for(let i=0;i<P.length;i++){const[s0,d0]=P[i],[s1,d1]=P[(i+1)%P.length];const dx=s1-s0,dz=d1-d0,L=Math.hypot(dx,dz)||1;const n=[dz/L,0,dx/L];
          const Q=[[s0,0,-d0],[s1,0,-d1],[s1,wh,-d1],[s0,wh,-d0]];if(k!==6)for(const q of[0,1,2,0,2,3]){HW.pos.push(...Q[q]);HW.nor.push(...n);HW.col.push(...hc)}
          // roof face from this edge up to the apex
          const ux=s1-s0,uy=0,uz=-(d1-d0),vx=cx-s0,vy=ap-wh,vz=-(cz-d0);let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const nl=Math.hypot(nx,ny,nz)||1;if(ny<0){nx=-nx;ny=-ny;nz=-nz}
          R.pos.push(s0,wh,-d0,s1,wh,-d1,cx,ap,-cz);for(let q=0;q<3;q++){R.nor.push(nx/nl,ny/nl,nz/nl);R.col.push(...rc)}}
        continue}
      let run=rnd()*64;
      for(let i=0;i<P.length;i++){const[s0,d0]=P[i],[s1,d1]=P[(i+1)%P.length];const dx=s1-s0,dz=d1-d0,L=Math.hypot(dx,dz)||1;const n=[dz/L,0,dx/L];const u0=Math.round(run/4)/16,u1=u0+L/64;run+=L;
        const Q=[[s0,y0,-d0],[s1,y0,-d1],[s1,h,-d1],[s0,h,-d0]],U=[[u0,y0/56],[u1,y0/56],[u1,h/56],[u0,h/56]];for(const q of[0,1,2,0,2,3]){W.pos.push(...Q[q]);W.nor.push(...n);W.col.push(...wc);W.uv.push(...U[q])}}
      const tri=THREE.ShapeUtils.triangulateShape(P.map(([s,d])=>new THREE.Vector2(s,d)),[]);
      for(const[i0,i1,i2]of tri)for(const q of[i0,i1,i2]){R.pos.push(P[q][0],h,-P[q][1]);R.nor.push(0,1,0);R.col.push(...rc)}}
    const grp=new THREE.Group();
    if(W.pos.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(W.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(W.nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(W.col,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(W.uv,2));grp.add(new THREE.Mesh(g,WIN.o))}
    if(HW.pos.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(HW.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(HW.nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(HW.col,3));grp.add(new THREE.Mesh(g,houseMat))}
    if(R.pos.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(R.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(R.nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(R.col,3));grp.add(new THREE.Mesh(g,roofMat))}
    yield grp}
  const roofMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),houseMat=new THREE.MeshLambertMaterial({vertexColors:true});
  function dispose(obj){if(!obj)return;scene.remove(obj);obj.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material&&m.material!==roofMat&&m.material!==houseMat&&m.material!==seaGround&&!Object.values(WIN).includes(m.material)){if(m.material.map)m.material.map.dispose();m.material.dispose()}})}
  async function fetchTile(t){t.state='loading';if(seaSet.has(t.i+'_'+t.j)){t.data=SEA;t.state='ready';queue.push(t);return}try{const r=await fetch(new URL(t.i+'_'+t.j+'.json?v=2',base));t.data=await r.json();t.state='ready';queue.push(t)}catch(e){t.state='failed'}}
  function updateTiles(){if(!index)return;const ci=Math.floor(st.s/TS),cj=Math.floor(st.d/TS);const RG=3,RB=1;
    for(let i=ci-RG;i<=ci+RG;i++)for(let j=cj-RG;j<=cj+RG;j++){const k=i+'_'+j;if(!have.has(k)||tiles.has(k))continue;const t={i,j,state:'new'};tiles.set(k,t);if(busy<4){busy++;fetchTile(t).finally(()=>busy--)}else t.state='wait'}
    for(const t of tiles.values()){if(t.state==='wait'&&busy<4){busy++;fetchTile(t).finally(()=>busy--)}
      const di=Math.abs(t.i-ci),dj=Math.abs(t.j-cj);
      if(di>RG+1||dj>RG+1){dispose(t.ground);dispose(t.bld);tiles.delete(t.i+'_'+t.j);continue}
      if(t.bld&&(di>RB+1||dj>RB+1)){dispose(t.bld);t.bld=null}}
    // build at most one piece per frame so flying stays smooth
    queue.sort((a,b)=>Math.hypot(a.i-ci,a.j-cj)-Math.hypot(b.i-ci,b.j-cj));
    const t0=performance.now();
    while(performance.now()-t0<7){
      if(job){if(tiles.get(job.t.i+'_'+job.t.j)!==job.t){job=null;continue}const r=job.it.next();if(r.value){job.t.bld=r.value;scene.add(r.value);job.t.building=false;job=null}else if(r.done){job.t.building=false;job=null}continue}
      const t=queue.shift();if(!t)break;if(tiles.get(t.i+'_'+t.j)!==t)continue;
      const near=Math.abs(t.i-ci)<=RB&&Math.abs(t.j-cj)<=RB;
      if(!t.ground||(near&&t.res<1024&&t.data!==SEA)){const res=near?1024:512;const g=paintGround(t,t.data,res);if(t.ground){const old=t.ground.material.map;t.ground.material.map=g.material.map;t.ground.material.needsUpdate=true;old.dispose();g.geometry.dispose();g.material.dispose()}else{t.ground=g;scene.add(g)}t.res=res;queue.push(t);break}// painting a tile is one piece of work per frame
      if(!t.bld&&!t.building&&Math.abs(t.i-ci)<=RB&&Math.abs(t.j-cj)<=RB){t.building=true;job={t,it:buildBlds(t,t.data)}}}
    for(const t of tiles.values())if(t.state==='ready'&&(!t.bld&&!t.building||t.res<1024&&t.data!==SEA)&&Math.abs(t.i-ci)<=RB&&Math.abs(t.j-cj)<=RB&&!queue.includes(t))queue.push(t)}
  let job=null;
  // ---- flight model: simple and forgiving, made for sightseeing
  function physics(dt){const k=st.keys;let sx=st.sx,sy=st.sy;if(k.ArrowLeft||k.a)sx=-1;if(k.ArrowRight||k.d)sx=1;if(k.ArrowUp||k.w)sy=-1;if(k.ArrowDown||k.s)sy=1;
    if(k['+']||k['=']||k.e)st.thr=Math.min(1,st.thr+dt*.4);if(k['-']||k.q)st.thr=Math.max(0,st.thr-dt*.4);
    const maxRoll=.85;st.roll+=(sx*maxRoll-st.roll)*Math.min(1,dt*2.2);
    st.pitch+=(-sy*.5)*dt;st.pitch*=1-Math.min(1,dt*.15);st.pitch=Math.max(-.45,Math.min(.4,st.pitch));
    if(st.alt<40&&st.pitch<.05)st.pitch+=(.06-st.pitch)*Math.min(1,dt*2);// keep clear of the ground
    const vt=45+st.thr*115;st.v+=(vt-st.v)*Math.min(1,dt*.35)-9.8*Math.sin(st.pitch)*dt*.6;st.v=Math.max(40,Math.min(190,st.v));
    st.yaw-=9.8*Math.tan(st.roll)/st.v*dt;
    st.s+=Math.cos(st.yaw)*Math.cos(st.pitch)*st.v*dt;st.d+=Math.sin(st.yaw)*Math.cos(st.pitch)*st.v*dt;st.alt=Math.max(25,st.alt+Math.sin(st.pitch)*st.v*dt);st.alt=Math.min(6000,st.alt)}
  const fw=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),camPos=new THREE.Vector3(),look=new THREE.Vector3();
  function cameraFollow(dt,obj){fw.set(Math.cos(st.yaw),0,-Math.sin(st.yaw));const p=obj.position;
    const want=p.clone().addScaledVector(fw,-75).add(new THREE.Vector3(0,22+Math.max(0,-st.pitch)*30,0));
    if(!st.cam)st.cam=want.clone();st.cam.lerp(want,Math.min(1,dt*3.2));camera.position.copy(st.cam);
    look.copy(p).addScaledVector(fw,60);look.y+=Math.sin(st.pitch)*40;camera.up.set(0,1,0);camera.lookAt(look);camera.rotateZ(-st.roll*.35)}
  return{st,get on(){return st.on},
    async enter(){await loadIndex().catch(()=>{});st.on=true;st.cam=null;controls.enabled=false;onEnter&&onEnter()},
    exit(){st.on=false;controls.enabled=true;for(const t of tiles.values()){dispose(t.ground);dispose(t.bld)}tiles.clear();queue.length=0;job=null;onExit&&onExit()},
    place(s,d,alt,yaw,v){Object.assign(st,{s,d,alt,yaw,v:v||110,pitch:0,roll:0})},
    update(dt,obj){if(!st.on)return;physics(dt);updateTiles();obj.position.set(st.s,st.alt,-st.d);obj.rotation.order='YZX';obj.rotation.set(st.roll,st.yaw,st.pitch);cameraFollow(dt,obj)},
    tile:(i,j)=>tiles.get(i+'_'+j),tilesLoaded:()=>tiles.size,dbg:()=>({s:st.s,d:st.d,ci:Math.floor(st.s/TS),cj:Math.floor(st.d/TS),q:queue.length,job:!!job,t:[...tiles.values()].map(t=>[t.i,t.j,t.state,t.res||0,!!t.bld,t.data===SEA?'sea':t.data?t.data.m.length:0])})}}
