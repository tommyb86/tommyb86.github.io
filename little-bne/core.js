// Little BNE: airfield geometry, taxi graph, demo traffic and live data.
// Coordinates are metres in a runway-aligned frame: s runs along the runways
// (south to north, about 27° east of true north) from the 01R threshold, d runs
// to the west of the main runway centreline.

export const REF = {lat:-27.40283, lon:153.11817};       // runway 01R threshold
const MLAT = 110810, MLON = 98906;
const R19L = {lat:-27.37467, lon:153.13433};
export const BRG = Math.atan2((R19L.lon-REF.lon)*MLON, (R19L.lat-REF.lat)*MLAT);
const SA = Math.sin(BRG), CA = Math.cos(BRG);
export function llToSD(lat, lon){ const E=(lon-REF.lon)*MLON, N=(lat-REF.lat)*MLAT; return {s:E*SA+N*CA, d:-E*CA+N*SA}; }
export function trackToSD(deg){ const t=deg*Math.PI/180, E=Math.sin(t), N=Math.cos(t); return {s:E*SA+N*CA, d:-E*CA+N*SA}; }
export function sdToTrack(vs, vd){ const E=vs*SA-vd*CA, N=vs*CA+vd*SA; return (Math.atan2(E,N)*180/Math.PI+360)%360; }
export const ARP = llToSD(-27.3842, 153.1175);

// ---------- map data (OpenStreetMap, converted by build.mjs) ----------
export const MAP=await fetch(new URL('map.json?v=25',import.meta.url)).then(r=>r.json());
// point arrays are delta-encoded [s0,d0,ds1,dd1,...]; airport layers are in decimetres
export function pts(a,sc=1){const o=[];let s=0,d=0;for(let i=0;i<a.length;i+=2){if(i){s+=a[i];d+=a[i+1]}else{s=a[0];d=a[1]}o.push([s/sc,d/sc])}return o}

// ---------- runways ----------
const rw=n=>MAP.runways.find(r=>r.name[0]===n);
export const R1={...rw('01R')}, R2={...rw('01L')};
export const RUNWAYS=[R1,R2];

// ---------- taxi graph from the real taxiways ----------
export const N={}, ADJ={};
const K=(s,d)=>Math.round(s*2)+','+Math.round(d*2);
function node(s,d){const k=K(s,d);if(!N[k]){N[k]={s,d,rw:null};ADJ[k]=[]}return k}
const EDGE={};// 'a|b' -> kind
function link(a,b,kind){if(a===b)return;if(!ADJ[a].includes(b)){ADJ[a].push(b);ADJ[b].push(a)}const k=a<b?a+'|'+b:b+'|'+a;if(!EDGE[k]||kind==='twy')EDGE[k]=kind}
export const edgeKind=(a,b)=>EDGE[a<b?a+'|'+b:b+'|'+a];
function addLine(p,kind,rwName){let prev=null;for(const[s,d]of p){const k=node(s,d);if(rwName)N[k].rw=rwName;if(prev)link(prev,k,kind);prev=k}}
for(const t of MAP.taxi)addLine(pts(t.p,10),'twy');
for(const l of MAP.leads)addLine(pts(l.p,10),'lead');
for(const r of MAP.rwyLines)addLine(pts(r.p,10),'rwy',r.r);
// runway nodes that taxiways join: entries and exits
export const RWNODES={};for(const k in N){const r=N[k].rw;if(!r)continue;if(ADJ[k].some(b=>!N[b].rw))(RWNODES[r]=RWNODES[r]||[]).push(k)}
for(const r in RWNODES)RWNODES[r].sort((a,b)=>N[a].s-N[b].s);
export function nearestNode(s,d,filter){let best=null,bd=1e18;for(const k in N){if(filter&&!filter(k))continue;const v=N[k],q=(v.s-s)**2+(v.d-d)**2;if(q<bd){bd=q;best=k}}return best}

// ---------- stands ----------
const leadEnds=MAP.leads.map(l=>pts(l.p,10));
function standKind(ref,s,d){const n=parseInt(ref,10),pre=ref.replace(/[0-9].*$/,'');
  if(pre==='G')return'ga';if(pre==='L'||pre==='P')return'cargo';if(pre==='R'||pre==='E'||pre==='ER')return'remote';if(/F3$/.test(ref))return'heli';
  if(!pre&&n>=75&&n<=87)return'intl';if(!pre&&n>=69&&n<=74)return'intl';if(!pre&&n>=100&&n<=112)return'remote';if(!pre&&n>=53&&n<=64)return'regional';if(!pre)return'dom';return'remote'}
export const GATES=[];
for(const st of MAP.stands){const kind=standKind(st.r,st.s,st.d);if(kind==='heli')continue;
  // nose direction: along the lead-in line that ends at this stand
  let hs=0,hd=0,best=12;for(const L of leadEnds)for(const[i,j]of[[L.length-1,L.length-2],[0,1]]){if(!L[j])continue;const q=Math.hypot(L[i][0]-st.s,L[i][1]-st.d);if(q<best){best=q;const v=[L[i][0]-L[j][0],L[i][1]-L[j][1]],l=Math.hypot(...v)||1;hs=v[0]/l;hd=v[1]/l}}
  if(!hs&&!hd){hs=0;hd=1}
  const nd=nearestNode(st.s,st.d);
  GATES.push({id:'g'+st.r+'_'+Math.round(st.s),ref:st.r,s:st.s,d:st.d,hs,hd,node:nd,kind,intl:kind==='intl',occ:null})}
// where a plane of length L stands: nose wheel on the stand mark, nose a few metres beyond
export function standPos(g,L){const k=L*.42-3;return{s:g.s-g.hs*k,d:g.d-g.hd*k}}
// segments of taxiways, lead-in lines and runway centrelines, bucketed for quick lookups
const SEG=[],BUCK=new Map(),BS=60;const bk=(i,j)=>i*100000+j;
for(const[list,kind]of[[MAP.taxi,'t'],[MAP.leads,'l'],[MAP.rwyLines,'r']])for(const w of list){const p=pts(w.p,10);for(let i=1;i<p.length;i++){const sg=[p[i-1][0],p[i-1][1],p[i][0],p[i][1],kind];const id=SEG.push(sg)-1;
  const s0=Math.floor(Math.min(sg[0],sg[2])/BS),s1=Math.floor(Math.max(sg[0],sg[2])/BS),d0=Math.floor(Math.min(sg[1],sg[3])/BS),d1=Math.floor(Math.max(sg[1],sg[3])/BS);
  for(let a=s0;a<=s1;a++)for(let b=d0;b<=d1;b++){const k=bk(a,b);if(!BUCK.has(k))BUCK.set(k,[]);BUCK.get(k).push(id)}}}
// nearest point on the taxi network within max metres; prefers segments lined up with the given direction
export function snap(s,d,max,vs,vd){const i0=Math.floor(s/BS),j0=Math.floor(d/BS);let best=null,bd=max;const seen=new Set();
  for(let a=i0-1;a<=i0+1;a++)for(let b=j0-1;b<=j0+1;b++){const L=BUCK.get(bk(a,b));if(!L)continue;for(const id of L){if(seen.has(id))continue;seen.add(id);const[x0,y0,x1,y1,k]=SEG[id];
    const dx=x1-x0,dy=y1-y0,l2=dx*dx+dy*dy||1;let u=((s-x0)*dx+(d-y0)*dy)/l2;u=Math.max(0,Math.min(1,u));const px=x0+dx*u,py=y0+dy*u;let q=Math.hypot(px-s,py-d);
    const l=Math.sqrt(l2);if(vs!=null){const al=Math.abs((dx*vs+dy*vd)/l);q+= (1-al)*12}
    if(q<bd){bd=q;best={s:px,d:py,ux:dx/l,uy:dy/l,kind:k}}}}return best}
export function taxiSegments(){const out=[];for(const k in EDGE){const[a,b]=k.split('|');out.push([a,b,EDGE[k]])}return out}

// shortest route; runway edges cost a lot so planes only cross runways
export function route(a,b,rwOk){const dist=new Map([[a,0]]),prev=new Map(),done=new Set();const H=[[0,a]];
  const push=(w,k)=>{H.push([w,k]);let i=H.length-1;while(i>0){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}};
  const pop=()=>{const top=H[0],last=H.pop();if(H.length){H[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<H.length&&H[l][0]<H[m][0])m=l;if(r<H.length&&H[r][0]<H[m][0])m=r;if(m===i)break;[H[m],H[i]]=[H[i],H[m]];i=m}}return top};
  while(H.length){const[w,u]=pop();if(done.has(u))continue;done.add(u);if(u===b)break;
    for(const v of ADJ[u]){if(done.has(v))continue;const kind=edgeKind(u,v);let c=Math.hypot(N[u].s-N[v].s,N[u].d-N[v].d);if(kind==='rwy'&&!rwOk)c*=40;if(kind==='lead'&&u!==a&&v!==b&&!(N[v]&&v===b))c*=6;
      const nw=w+c;if(nw<(dist.get(v)??Infinity)){dist.set(v,nw);prev.set(v,u);push(nw,v)}}}
  if(!done.has(b))return null;const out=[b];let c=b;while(c!==a){c=prev.get(c);out.unshift(c)}return out}

// ---------- aircraft & airline tables ----------
// class, length m, span m, name, engines
export const TYPES={A388:['h',73,80,'Airbus A380',4],B77W:['h',74,65,'Boeing 777-300ER',2],B77L:['h',64,65,'Boeing 777-200LR',2],A35K:['h',74,65,'Airbus A350-1000',2],A359:['h',67,65,'Airbus A350-900',2],
  B789:['h',63,60,'Boeing 787-9',2],B78X:['h',68,60,'Boeing 787-10',2],B788:['h',57,60,'Boeing 787-8',2],A332:['h',59,60,'Airbus A330-200',2],A333:['h',64,60,'Airbus A330-300',2],A339:['h',64,64,'Airbus A330-900neo',2],
  B744:['h',71,64,'Boeing 747-400',4],B748:['h',76,68,'Boeing 747-8',4],B763:['h',55,48,'Boeing 767-300',2],
  B738:['m',40,36,'Boeing 737-800',2],B38M:['m',40,36,'Boeing 737 MAX 8',2],B737:['m',34,36,'Boeing 737-700',2],A320:['m',38,36,'Airbus A320',2],A20N:['m',38,36,'Airbus A320neo',2],A321:['m',45,36,'Airbus A321',2],A21N:['m',45,36,'Airbus A321neo',2],
  BCS3:['m',38,35,'Airbus A220-300',2],E190:['m',36,29,'Embraer E190',2],E195:['m',39,29,'Embraer E195',2],B712:['m',37,28,'Boeing 717',2],F100:['m',35,28,'Fokker 100',2],
  DH8D:['r',33,28,'Dash 8-400',2],DH8C:['r',26,27,'Dash 8-300',2],AT76:['r',27,27,'ATR 72-600',2],AT72:['r',27,27,'ATR 72',2],SF34:['r',20,21,'Saab 340',2],B350:['r',14,18,'King Air 350',2],B190:['r',18,17,'Beech 1900',2],
  C172:['l',8,11,'Cessna 172',1],PC12:['l',14,16,'Pilatus PC-12',1],C208:['l',12,16,'Cessna Caravan',1],PC24:['m',17,17,'Pilatus PC-24',2],
  A139:['x',16,14,'Leonardo AW139',2],EC35:['x',12,10,'Airbus H135',2],B412:['x',17,14,'Bell 412',2],AS50:['x',11,11,'Airbus H125',1],R44:['x',9,10,'Robinson R44',1],EC45:['x',13,11,'Airbus H145',2]};
export function cls(t,cat){if(TYPES[t])return TYPES[t];if(cat==='A5'||cat==='A4')return['h',60,60,t||'Wide-body',2];if(cat==='A7')return['x',14,12,t||'Helicopter',1];if(cat==='A1')return['l',9,11,t||'Light aircraft',1];if(cat==='A2')return['r',22,22,t||'Regional',2];return['m',38,34,t||'Aircraft',2]}
// name, tail colour, body colour, accent
export const AIRLINES={QFA:['Qantas','#e0001b','#f4f4f4','#e0001b'],QLK:['QantasLink','#e0001b','#f4f4f4','#e0001b'],JST:['Jetstar','#ff6a13','#f4f4f4','#1e1e2a'],VOZ:['Virgin Australia','#5b1f69','#f4f4f4','#c8102e'],
  RXA:['Rex','#1f6fb2','#f4f4f4','#1f6fb2'],ANZ:['Air New Zealand','#111111','#f4f4f4','#111111'],UAE:['Emirates','#d71921','#f4f4f4','#a88b52'],SIA:['Singapore Airlines','#1b2a5a','#f4f4f4','#f2a900'],
  QTR:['Qatar Airways','#5c0632','#e8e6e2','#5c0632'],CPA:['Cathay Pacific','#00645a','#f4f4f4','#00645a'],FJI:['Fiji Airways','#1e7f9e','#f4f4f4','#1e7f9e'],
  NZM:['Air New Zealand','#111111','#f4f4f4','#111111'],ETD:['Etihad','#bd8b13','#efe6d6','#bd8b13'],CES:['China Eastern','#1c3a87','#f4f4f4','#c8102e'],CSN:['China Southern','#1a6fc4','#f4f4f4','#c8102e'],
  THA:['Thai','#5b2a86','#f4f4f4','#d4a017'],MAS:['Malaysia Airlines','#0b3a7d','#f4f4f4','#c8102e'],PAL:['Philippine Airlines','#0038a8','#f4f4f4','#c8102e'],UAL:['United','#0a3a7a','#e9ecf1','#0a3a7a'],
  DAL:['Delta','#0b2c64','#f4f4f4','#c8102e'],AAL:['American','#b8c0c8','#cfd5db','#2a6fbf'],ANA:['ANA','#13448f','#f4f4f4','#13448f'],JAL:['Japan Airlines','#f4f4f4','#f4f4f4','#c8102e'],
  VJT:['VietJet','#e31b23','#f4f4f4','#f6c200'],HVN:['Vietnam Airlines','#00818a','#f4f4f4','#d4a017'],GIA:['Garuda','#00668f','#f4f4f4','#00668f'],ANG:['Air Niugini','#d2232a','#f4f4f4','#111111'],
  ACI:['Aircalin','#004b8d','#f4f4f4','#004b8d'],SOL:['Solomon Airlines','#1c7c3c','#f4f4f4','#1c7c3c'],VOA:['Air Vanuatu','#0b3a7d','#f4f4f4','#d4a017'],LNK:['Alliance','#003c71','#f4f4f4','#003c71'],
  UTY:['Alliance','#003c71','#f4f4f4','#003c71'],NWK:['Network Aviation','#e0001b','#f4f4f4','#e0001b'],RFD:['Royal Flying Doctor','#c8102e','#f4f4f4','#c8102e'],FDA:['Royal Flying Doctor','#c8102e','#f4f4f4','#c8102e'],
  TGW:['Scoot','#f6c200','#f4f4f4','#f6c200'],KAL:['Korean Air','#7fb8e6','#dce9f5','#0b3a7d'],EVA:['EVA Air','#1d6b3a','#f4f4f4','#f39200'],CAL:['China Airlines','#c9a0b5','#f4f4f4','#1d3f7a'],
  ACA:['Air Canada','#111111','#f4f4f4','#c8102e'],HAL:['Hawaiian','#5b2a86','#f4f4f4','#e2387a'],BTK:['Batik Air','#c8102e','#f4f4f4','#c8102e'],AXM:['AirAsia','#e31b23','#f4f4f4','#e31b23'],XAX:['AirAsia X','#e31b23','#f4f4f4','#e31b23']};
export function airline(cs){return AIRLINES[(cs||'').slice(0,3)]||null}
export const CITIES={SYD:'Sydney',MEL:'Melbourne',ADL:'Adelaide',PER:'Perth',CBR:'Canberra',CNS:'Cairns',TSV:'Townsville',MKY:'Mackay',ROK:'Rockhampton',DRW:'Darwin',HBA:'Hobart',NTL:'Newcastle',
  PPP:'Proserpine',HTI:'Hamilton Island',ISA:'Mount Isa',BDB:'Bundaberg',GLT:'Gladstone',EMD:'Emerald',LRE:'Longreach',TMW:'Tamworth',CFS:'Coffs Harbour',ABX:'Albury',LST:'Launceston',AVV:'Avalon',
  OOL:'Gold Coast',MCY:'Sunshine Coast',ASP:'Alice Springs',BME:'Broome',WTB:'Toowoomba',MOV:'Moranbah',CNJ:'Cloncurry',KTA:'Karratha',
  AKL:'Auckland',CHC:'Christchurch',WLG:'Wellington',ZQN:'Queenstown',NAN:'Nadi',NOU:'Noumea',VLI:'Port Vila',HIR:'Honiara',POM:'Port Moresby',APW:'Apia',TBU:"Nuku'alofa",RAR:'Rarotonga',
  SIN:'Singapore',DXB:'Dubai',DOH:'Doha',HKG:'Hong Kong',LAX:'Los Angeles',SFO:'San Francisco',IAH:'Houston',DFW:'Dallas',YVR:'Vancouver',HNL:'Honolulu',HND:'Tokyo',NRT:'Tokyo',
  ICN:'Seoul',TPE:'Taipei',KUL:'Kuala Lumpur',DPS:'Bali',MNL:'Manila',CGK:'Jakarta',SGN:'Ho Chi Minh City',HAN:'Hanoi',PVG:'Shanghai',CAN:'Guangzhou',BKK:'Bangkok',DEL:'Delhi',AUH:'Abu Dhabi',BNE:'Brisbane'};
export const city=c=>CITIES[c]||c||'';
// country of each airport code, from route lookups; Australian codes we already know
export const CC={};const AU='SYD MEL ADL PER CBR CNS TSV MKY ROK DRW HBA NTL PPP HTI ISA BDB GLT EMD LRE TMW CFS ABX LST AVV OOL MCY ASP BME WTB MOV CNJ KTA BNE'.split(' ');AU.forEach(k=>CC[k]='AU');
export function isIntl(o){const k=o.other;if(k&&CC[k])return CC[k]!=='AU';if(k&&CITIES[k])return true;return !!(o.reg&&!/^VH-/.test(o.reg))}

// ---------- demo traffic ----------
const pick=a=>a[Math.floor(Math.random()*a.length)];
const POOL={dom:[['QFA',[500,899],['B738','B738','A21N'],['SYD','MEL','ADL','PER','CBR','CNS','TSV','DRW','HBA','MKY','ROK']],
    ['VOZ',[300,999],['B738','B38M'],['SYD','MEL','ADL','PER','CBR','CNS','TSV','HTI','NTL','HBA']],
    ['JST',[500,899],['A320','A321','A21N'],['SYD','MEL','AVV','ADL','CNS','PPP','HBA','NTL']],
    ['QLK',[2000,2399],['DH8D','BCS3','E190'],['ROK','GLT','BDB','EMD','MKY','TSV','ISA','TMW','CFS']],
    ['RXA',[7000,7299],['B738','SF34'],['SYD','MEL','ADL','CBR']]],
  intl:[['QFA',[15,99],['A332','B789','A333'],['LAX','HND','SIN','AKL','DFW','SFO','HNL']],['ANZ',[130,149],['A21N','B789'],['AKL','CHC','WLG','ZQN']],
    ['UAE',[434,435],['A388','B77W'],['DXB']],['SIA',[235,256],['A359','B78X'],['SIN']],['QTR',[898,899],['B77W','A35K'],['DOH']],['CPA',[157,158],['A359','A333'],['HKG']],
    ['FJI',[916,917],['A359','A21N'],['NAN']],['VOZ',[40,99],['B738','B38M'],['NAN','DPS','AKL','NOU','VLI']],['UAL',[38,39],['B789'],['SFO','IAH']]]};
export function rwyEnds(R,dir){return dir==='19'?{thr:R.s1,sg:-1,name:R.name[1]}:{thr:R.s0,sg:1,name:R.name[0]}}
const wp=(s,d,kt,alt,o={})=>({s,d,kt,alt,...o});
const nodesToWps=(ids,kt)=>ids.map(id=>wp(N[id].s,N[id].d,kt,0));
const FIT={intl:['h','h','h','m'],dom:['m','m','m','r'],regional:['r','r','m'],remote:['h','m','r'],cargo:['m','h','r'],ga:['l','r','l']};
const SMALL={r:['DH8D','DH8C','AT76','SF34','E190'],l:['C208','PC12','B350','PC24','C172']};
export function makeSim(){
  const SIM={flights:[],t:0,next:5,id:0,rwy:'19'};
  function mkFlight(g){const cl=pick(FIT[g.kind]||['m']);const intl=g.kind==='intl'||(g.kind==='remote'&&cl==='h');
    let[al,[lo,hi],types,dests]=pick(intl?POOL.intl:POOL.dom);let type=pick(types);
    if(cl==='h'&&!intl){[al,[lo,hi],types,dests]=pick(POOL.intl.filter(p=>p[2].some(t=>TYPES[t]&&TYPES[t][0]==='h')));type=pick(types.filter(t=>TYPES[t]&&TYPES[t][0]==='h'))}
    if(cl==='h'&&TYPES[type]&&TYPES[type][0]!=='h')type=pick(['A333','B789','A359']);
    if(cl==='r'){al=pick(['QLK','QLK','RXA','VOZ','LNK']);type=pick(SMALL.r);dests=['ROK','GLT','BDB','EMD','MKY','TSV','ISA','TMW','CFS','LRE'];lo=1000;hi=2999}
    if(cl==='l'){al=pick(['RFD','NWK','FDA']);type=pick(SMALL.l);dests=['WTB','MCY','OOL','BDB','LRE'];lo=100;hi=999}
    const f={id:'sim'+(++SIM.id),cs:al+(lo+Math.floor(Math.random()*(hi-lo+1))),type,seed:Math.random(),other:pick(dests),alt:0,kt:0,vs:1,vd:0,vrate:0};f.intl=isIntl(f);return f}
  function startLeg(f,wps){f.wps=wps;f.i=0;f.u=0;f.s=wps[0].s;f.d=wps[0].d;f.alt=wps[0].alt;f.kt=wps[0].kt;f.hold=wps[0].hold||0;
    const n=wps[1]||wps[0];f.vs=(n.s-f.s)||1e-6;f.vd=(n.d-f.d);const l=Math.hypot(f.vs,f.vd)||1;f.vs/=l;f.vd/=l;if(wps[0].rev){f.vs=-f.vs;f.vd=-f.vd}}
  const busyStands=g=>GATES.some(o=>o!==g&&o.occ&&Math.hypot(o.s-g.s,o.d-g.d)<38);
  function freeGate(kinds){const g=GATES.filter(g=>!g.occ&&kinds.includes(g.kind)&&!busyStands(g));return g.length?pick(g):null}
  function spawnArrival(){const gate=freeGate(Math.random()<.3?['intl','remote']:['dom','dom','regional','ga','cargo']);if(!gate)return;
    const f=mkFlight(gate);const R=Math.random()<.45?R2:R1;const E=rwyEnds(R,SIM.rwy);
    const td=E.thr+E.sg*420;const exits=(RWNODES[R.name.join('/')]||[]).filter(k=>(N[k].s-td)*E.sg>1100&&(N[k].s-E.thr)*E.sg<(R.s1-R.s0)-150);
    let ex=exits.sort((a,b)=>Math.abs(N[a].s-td)-Math.abs(N[b].s-td))[0];if(!ex)return;
    const path=route(ex,gate.node);if(!path)return;gate.occ=f;f.gate=gate;f.rw=E.name;f.kind='arr';
    const far=18000;const w=[wp(E.thr-E.sg*far,R.d,180,far*.0524+18),wp(E.thr-E.sg*5000,R.d,150,5000*.0524+15),wp(E.thr,R.d,140,15),wp(td,R.d,132,0,{land:1}),
      wp(N[ex].s-E.sg*160,R.d,30,0)];
    w.push(...nodesToWps(path,16));const sp=standPos(gate,cls(f.type)[1]);w.push(wp(sp.s,sp.d,4,0,{gate:1}));
    // slow down on the lead-in
    for(let i=w.length-1,dd=0;i>5;i--){dd+=Math.hypot(w[i].s-w[i-1].s,w[i].d-w[i-1].d);if(dd<90)w[i].kt=Math.min(w[i].kt,6)}
    startLeg(f,w);f.ph='arr';SIM.flights.push(f);}
  function parkAt(f,gate){const sp=standPos(gate,cls(f.type)[1]);f.wps=null;f.ph='park';f.s=sp.s;f.d=sp.d;f.alt=0;f.kt=0;f.vs=gate.hs||1e-6;f.vd=gate.hd;f.parked=SIM.t;f.dwell=200+Math.random()*420;f.vrate=0;}
  function spawnDeparture(){const c=SIM.flights.filter(f=>f.ph==='park'&&!f.static&&SIM.t-f.parked>f.dwell);if(!c.length)return false;
    const f=c.sort((a,b)=>a.parked-b.parked)[0];const g=f.gate;const R=Math.random()<.5?R2:R1;const E=rwyEnds(R,SIM.rwy);
    const ents=(RWNODES[R.name.join('/')]||[]);const lineUp=ents.slice().sort((a,b)=>Math.abs(N[a].s-E.thr)-Math.abs(N[b].s-E.thr))[0];if(!lineUp)return false;
    const path=route(g.node,lineUp);if(!path){f.dwell+=120;return false}
    f.rw=E.name;if(f.kind==='arr'){f.other=pick((POOL.dom.concat(POOL.intl).find(p=>p[0]===f.cs.slice(0,3))||POOL.dom[0])[3])}
    // pushback along the lead-in, then taxi forward
    let j=0;while(j<path.length-1&&edgeKind(path[j],path[j+1])==='lead')j++;j=Math.max(1,Math.min(j,path.length-1));
    const w=[wp(f.s,f.d,2.5,0,{rev:1,hold:8})];for(let i=0;i<=j;i++)w.push(wp(N[path[i]].s,N[path[i]].d,2.5,0,{rev:1}));w.push(wp(N[path[j]].s,N[path[j]].d,0,0,{hold:20}));
    w.push(...nodesToWps(path.slice(j+1,-1),17));if(w.length)w[w.length-1].hold=12,w[w.length-1].chk=1;
    w.push(wp(N[lineUp].s,R.d,6,0,{hold:14}));
    const isH=cls(f.type)[0]==='h',rot=N[lineUp].s+E.sg*(isH?2300:1650);
    w.push(wp(rot,R.d,150,0),wp(rot+E.sg*1600,R.d,175,215),wp(rot+E.sg*18000,R.d,250,2150,{end:1}));
    g.occ=null;f.gate=null;startLeg(f,w);f.kind='dep';f.ph='taxi';return true;}
  function rwyBusy(f){const R=f.rw===R1.name[0]||f.rw===R1.name[1]?R1:R2,E=rwyEnds(R,SIM.rwy);
    return SIM.flights.some(o=>o!==f&&o.wps&&o.rw===f.rw&&((o.kind==='arr'&&(o.ph==='roll'||(o.ph==='arr'&&Math.abs(o.s-E.thr)<7000)))||(o.kind==='dep'&&(o.ph==='roll'||(o.ph==='dep'&&o.alt<180)))))}
  function setPh(f,a){if(f.kind==='arr')f.ph=f.alt>1?'arr':(f.kt>35?'roll':'taxi');else f.ph=(a&&a.rev)?'taxi':(f.alt>1?'dep':(f.kt>35?'roll':'taxi'))}
  function arrive(f){const last=f.wps[f.wps.length-1];if(last.end){f.dead=1;f.wps=null;return}if(last.gate)parkAt(f,f.gate)}
  function step(f,dt){
    if(!f.wps)return;
    if(f.hold>0){f.hold-=dt;f.kt=Math.max(0,f.kt-dt*4);if(f.hold<=0&&f.wps[f.i].chk&&rwyBusy(f))f.hold=4;setPh(f,f.wps[f.i]);f.vrate=0;return}
    const alt0=f.alt;let rem=Math.max(f.kt,1.5)*.5144*dt;
    while(rem>0&&f.wps){const a=f.wps[f.i],b=f.wps[f.i+1];if(!b){arrive(f);return}
      const L=Math.hypot(b.s-a.s,b.d-a.d)||.01,left=L*(1-f.u);
      if(rem<left){f.u+=rem/L;rem=0}else{rem-=left;f.i++;f.u=0;if(f.wps[f.i].hold)f.hold=f.wps[f.i].hold;
        if(!f.wps[f.i+1]){arrive(f);return}if(f.hold>0)break;}}
    if(!f.wps)return;
    const a=f.wps[f.i],b=f.wps[f.i+1]||a;f.s=a.s+(b.s-a.s)*f.u;f.d=a.d+(b.d-a.d)*f.u;
    f.kt=Math.sqrt(Math.max(0,a.kt*a.kt+(b.kt*b.kt-a.kt*a.kt)*f.u));f.alt=a.alt+(b.alt-a.alt)*f.u;
    f.vrate=dt>0?(f.alt-alt0)/dt*196.85:0; // ft/min
    let vs=b.s-a.s,vd=b.d-a.d;if(a.rev&&b.rev){vs=-vs;vd=-vd}
    if(Math.hypot(vs,vd)>.5){const ta=Math.atan2(vd,vs),ca=Math.atan2(f.vd,f.vs);let dA=Math.atan2(Math.sin(ta-ca),Math.cos(ta-ca));const na=ca+dA*Math.min(1,dt*2.2);f.vs=Math.cos(na);f.vd=Math.sin(na)}
    setPh(f,a);}
  function tick(dt){SIM.t+=dt;for(const f of SIM.flights)step(f,dt);SIM.flights=SIM.flights.filter(f=>!f.dead);
    SIM.next-=dt;if(SIM.next<=0){SIM.next=25+Math.random()*25;
      const air=SIM.flights.filter(f=>f.kind==='arr'&&f.wps&&f.alt>1).length,gd=SIM.flights.filter(f=>f.kind==='dep'&&f.wps&&f.alt<=1).length;
      const canA=air<2,canD=gd<3;
      if(canA&&(!canD||Math.random()<.5))spawnArrival();else if(canD&&!spawnDeparture()&&canA)spawnArrival();}}
  function init(){SIM.flights=[];GATES.forEach(g=>g.occ=null);
    GATES.forEach(g=>{if(Math.random()<(g.kind==='ga'||g.kind==='cargo'?.35:.55)&&!busyStands(g)){const f=mkFlight(g);g.occ=f;f.gate=g;f.kind='park';parkAt(f,g);f.parked=-Math.random()*600;SIM.flights.push(f)}});
    for(let k=0;k<420;k++)tick(1);}
  return {SIM,tick,init,mkFlight,parkAt:(f,g)=>parkAt(f,g)};
}

// ---------- live data ----------
// Optional: a small proxy that adds browser access (CORS) in front of adsb.lol. See proxy/worker.js.
export const PROXY=globalThis.LITTLE_BNE_PROXY||'';
export const PROVIDERS=[
  {name:'proxy',url:()=>PROXY},
  {name:'adsb.fi',url:(la,lo,nm)=>`https://opendata.adsb.fi/api/v3/lat/${la}/lon/${lo}/dist/${nm}`},
  {name:'adsb.lol',url:(la,lo,nm)=>`https://api.adsb.lol/v2/point/${la}/${lo}/${nm}`},
  {name:'airplanes.live',url:(la,lo,nm)=>`https://api.airplanes.live/v2/point/${la}/${lo}/${nm}`},
  {name:'adsb.one',url:(la,lo,nm)=>`https://api.adsb.one/v2/point/${la}/${lo}/${nm}`},
  {name:'OpenSky',url:()=>`https://opensky-network.org/api/states/all?lamin=-27.85&lomin=152.65&lamax=-26.92&lomax=153.6`,
    conv:j=>(j.states||[]).map(a=>({hex:a[0],flight:a[1],lon:a[5],lat:a[6],alt_baro:a[8]?'ground':(a[7]??a[13]??0)*3.2808,gs:(a[9]||0)*1.9438,track:a[10],baro_rate:(a[11]||0)*196.85,seen_pos:Math.max(0,(j.time||0)-(a[3]||j.time||0))}))}];
export async function getJSON(url,ms,opt={}){const c=new AbortController();const tm=setTimeout(()=>c.abort(),ms);
  try{const r=await fetch(url,{signal:c.signal,cache:'no-store',...opt});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(tm)}}

export function makeLive(){
  const L={map:new Map(),ok:false,prov:0,fails:0,routes:new Map(),routesOff:false,busy:false,errs:{}};
  L.poll=async function(){if(L.busy)return;if(PROVIDERS[L.prov].name==='OpenSky'&&L.ok&&performance.now()-(L.lastOS||0)<15000)return true;L.busy=true;
    for(let k=0;k<PROVIDERS.length;k++){const i=(L.prov+k)%PROVIDERS.length;
      try{const P=PROVIDERS[i];if(P.name==='proxy'&&!PROXY)continue;const j=await getJSON(P.url(-27.3842,153.1175,30),P.name==='OpenSky'?14000:7000);const list=P.conv?P.conv(j):(j.ac||j.aircraft||j.planes);if(!Array.isArray(list))throw new Error('unexpected reply');L.ingest(list);L.prov=i;if(P.name==='OpenSky')L.lastOS=performance.now();L.ok=true;L.fails=0;L.busy=false;delete L.errs[PROVIDERS[i].name];return true}catch(e){L.errs[PROVIDERS[i].name]=String(e&&e.message||e)}}
    L.fails++;L.ok=false;L.busy=false;return false};
  const D2R=Math.PI/180,wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const polyLen=p=>{let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return L};
  const pointAt=(p,a)=>{for(let i=1;i<p.length;i++){const[x0,y0]=p[i-1],[x1,y1]=p[i];const l=Math.hypot(x1-x0,y1-y0);if(a<=l||i===p.length-1){const u=l?Math.min(1,Math.max(0,a/l)):0;return[x0+(x1-x0)*u,y0+(y1-y0)*u]}a-=l}return p[0]};
  // round the corners so the plane follows a curve, like a real taxi turn
  const round=p=>{let q=p;for(let it=0;it<2;it++){const r=[q[0]];for(let i=1;i<q.length-1;i++){const[a0,a1]=q[i-1],[b0,b1]=q[i],[c0,c1]=q[i+1];const l1=Math.hypot(b0-a0,b1-a1)||1,l2=Math.hypot(c0-b0,c1-b1)||1;const k1=Math.min(.25,10/l1),k2=Math.min(.25,10/l2);r.push([b0+(a0-b0)*k1,b1+(a1-b1)*k1],[b0+(c0-b0)*k2,b1+(c1-b1)*k2])}r.push(q[q.length-1]);q=r}return q};
  const EDGES=Object.keys(EDGE).map(k=>k.split('|'));
  // put a ground report on the nearest taxiway, lead-in or runway line, preferring lines that match its direction
  function onNet(s,d,vx,vy){let best=null,bd=45;for(const[a,b]of EDGES){const A=N[a],B=N[b],dx=B.s-A.s,dy=B.d-A.d,l=Math.hypot(dx,dy)||1;let u=((s-A.s)*dx+(d-A.d)*dy)/(l*l);u=Math.max(0,Math.min(1,u));
    let q=Math.hypot(A.s+dx*u-s,A.d+dy*u-d);if(vx!=null)q+=(1-Math.abs((dx*vx+dy*vy)/l))*15;if(q<bd){bd=q;best={s:A.s+dx*u,d:A.d+dy*u,a,b}}}return best}
  // the way a taxiing plane went between two reports: along the taxiways, not across the grass
  function legPath(A,B){const straight=[[A.s,A.d],[B.s,B.d]];
    if(!A.net||!B.net)return straight;const sl=Math.hypot(B.s-A.s,B.d-A.d);
    if((A.net.a===B.net.a&&A.net.b===B.net.b)||sl<3)return straight;
    let best=null,bl=1e18;
    for(const ai of[A.net.a,A.net.b])for(const bj of[B.net.a,B.net.b]){const r=ai===bj?[ai]:route(ai,bj,true);if(!r)continue;
      const p=[[A.s,A.d],...r.map(k=>[N[k].s,N[k].d]),[B.s,B.d]];let L=polyLen(p);
      // a route that starts or ends going against the plane's reported direction is the wrong one
      const back=(h,x0,y0,x1,y1)=>{if(!h)return 0;const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy);return l>1&&(dx*h[0]+dy*h[1])/l<-.3?l*3+40:0};
      const sc=L+back(A.dir||A.hv,p[0][0],p[0][1],p[1][0],p[1][1])+back(B.hv,p[p.length-2][0],p[p.length-2][1],p[p.length-1][0],p[p.length-1][1]);
      if(sc<bl){bl=sc;best=p}}
    if(!best||polyLen(best)>sl*3+80)return straight;
    // drop points that make the path double back on itself
    const out=[best[0]];for(let i=1;i<best.length;i++){const p=best[i];if(i<best.length-1){const q=out[out.length-1],n=best[i+1];if(((p[0]-q[0])*(n[0]-p[0])+(p[1]-q[1])*(n[1]-p[1]))<0&&Math.hypot(p[0]-q[0],p[1]-q[1])<25)continue}out.push(p)}
    return round(out)}
  // Live planes are shown a few seconds behind the feed. Knowing the next report as well as the last one lets
  // every plane glide smoothly between real positions, along the real taxiways, instead of guessing ahead.
  const prev0=o=>o.fx[o.fx.length-1];
  L.ingest=function(list){const t=performance.now();
    for(const a of list){if(a.lat==null||a.lon==null)continue;const ty=(a.t||'').toUpperCase(),cat=a.category||'';
      if(cat[0]==='C'||ty==='GND'||ty==='TWR'||ty==='SERV')continue;
      const id=a.hex,p=llToSD(a.lat,a.lon),ground=a.alt_baro==='ground';
      const alt=ground?0:Math.max(0,(+a.alt_baro||+a.alt_geom||0)-15)*.3048;
      const trk=a.true_heading??a.track??a.mag_heading,age=a.seen_pos||0,ft=t-age*1000;
      let o=L.map.get(id);if(!o){o={id,seed:Math.random(),s:p.s,d:p.d,alt,vs:1,vd:0,kt:0,vrate:0,fx:[],delay:7000};L.map.set(id,o)}
      Object.assign(o,{cs:(a.flight||'').trim()||a.r||a.hex,reg:a.r||'',type:ty,cat,trk,vrate:a.baro_rate??a.geom_rate??0,last:t,talt:alt,tt:ft});
      const fx=o.fx;let prev=fx[fx.length-1];if(prev&&ft-prev.t<800)continue;
      if(o.xp&&prev&&o.xp.t>prev.t&&o.xp.t<ft-500&&(prev.ground||prev.alt<8)){const X=o.xp;const syn={t:X.t,s:X.s,d:X.d,alt:0,gs:X.gs,ground:true,hv:X.hv,dir:X.hv,syn:1};
        const n=onNet(X.s,X.d,X.hv[0],X.hv[1]);if(n&&Math.hypot(n.s-X.s,n.d-X.d)<15){syn.net=n}syn.path=legPath(prev,syn);syn.len=polyLen(syn.path);fx.push(syn);prev=syn}
      o.xp=null;
      const gs=a.gs||0;let hv=null;
      // direction of motion: the reported track if there is one. On the ground many transponders send only the nose
      // heading (and older ones send nonsense), so otherwise use the way the plane actually moved, and the nose only as a last resort.
      const nose=a.true_heading??a.mag_heading;
      if(a.track!=null){const v=trackToSD(a.track);hv=[v.s,v.d]}
      else if(prev0(o)&&Math.hypot(p.s-prev0(o).s,p.d-prev0(o).d)>12&&gs>2){const q=prev0(o),dx=p.s-q.s,dy=p.d-q.d,l=Math.hypot(dx,dy);hv=[dx/l,dy/l]}
      else if(nose!=null&&(ground?a.version===2:true)){const v=trackToSD(nose);hv=[v.s,v.d]}
      // a reported track pointing the opposite way to a trustworthy nose heading, at walking pace, is a pushback
      const tug=ground&&a.version===2&&a.track!=null&&a.true_heading!=null&&gs<8&&Math.abs(((a.track-a.true_heading+540)%360)-180)>150;
      const F={t:ft,s:p.s,d:p.d,alt,gs,ground,hv,tug};
      if(ground||alt<8){
        if(gs<2.5){let g=null,gd=30;const gone=prev&&(prev.push||prev.left);
          for(const G of GATES){const q=Math.hypot(G.s-p.s,G.d-p.d);if(q<(gone?10:gd)){gd=q;g=G}}
          if(g){const sp=standPos(g,cls(ty,cat)[1]||40);F.s=sp.s;F.d=sp.d;F.hv=[g.hs,g.hd];F.stand=1;F.net={s:sp.s,d:sp.d,a:g.node,b:g.node}}
          else{const n=onNet(p.s,p.d);if(n&&Math.hypot(n.s-p.s,n.d-p.d)<25){F.s=n.s;F.d=n.d;F.net=n}}}
        else{const n=gs>3&&hv?onNet(p.s,p.d,hv[0],hv[1]):onNet(p.s,p.d);if(n){F.s=n.s;F.d=n.d;F.net=n}}}
      // a ground report that steps backwards a little is noise: hold position instead
      const pdir=prev&&(prev.dir||(prev.gs>=4&&!prev.push?prev.hv:null));
      if(pdir&&F.ground&&prev.ground&&!F.stand&&!prev.stand&&!prev.push){const ds=F.s-prev.s,dd=F.d-prev.d;const q=Math.hypot(ds,dd);if(((ds*pdir[0]+dd*pdir[1]<0&&q<35&&gs>=4)||(gs<8&&q<8))&&(prev.held||0)<2){F.s=prev.s;F.d=prev.d;F.net=prev.net;F.held=(prev.held||0)+1}}
      F.path=prev?(F.ground&&prev.ground||F.net&&prev.net?legPath(prev,F):null):null;if(F.path)F.len=polyLen(F.path);
      // the direction the plane arrived from, steadier than a slow plane's reported track
      if(F.path&&F.len>3){const p=F.path,e=p[p.length-1];let k=p.length-2;while(k>0&&Math.hypot(e[0]-p[k][0],e[1]-p[k][1])<4)k--;const dx=e[0]-p[k][0],dy=e[1]-p[k][1],l=Math.hypot(dx,dy);if(l>1)F.dir=[dx/l,dy/l]}else if(prev&&prev.dir&&!F.stand&&gs>=2.5)F.dir=prev.dir;
      // leaving a stand slowly is a pushback: the plane moves tail first until it stops
      if(prev&&F.ground&&!F.stand&&F.gs<8&&(F.tug||prev.stand||prev.push&&F.gs>=1&&(prev.pushd||0)<150)){F.push=1;F.pushd=(prev.pushd||0)+(F.len||0)}
      // remember that this plane has left a stand: it is departing, and must not be snapped back onto a gate
      if(prev&&!F.stand&&(prev.stand||prev.left||F.push))F.left=1;if(F.left||F.push)o.leftStand=1;if(F.stand)o.seenAtStand=1;
      if(F.push||gs<2.5)F.dir=null;
      fx.push(F);if(fx.length>12)fx.shift();
      // show the plane far enough behind the feed that the next report has usually arrived
      if(prev){const gap=ft-prev.t;o.gap=o.gap?o.gap*.7+gap*.3:gap}}
    for(const[id,o]of L.map)if(t-o.last>60000)L.map.delete(id);};
  L.step=function(t){for(const o of L.map.values()){
    const dt=Math.min(.25,Math.max(0,(t-(o.lt??t))/1000));o.lt=t;const fx=o.fx;if(!fx.length)continue;
    const want=Math.min(16000,Math.max(6500,(o.gap||5000)+2500));o.delay+=Math.max(-100*dt,Math.min(100*dt,want-o.delay));
    const T=t-o.delay;let i=fx.length-1;while(i>0&&fx[i].t>T)i--;
    const A=fx[i],B=fx[i+1];let s,d,alt,gs,hx=null,hy=null,ground=A.ground;
    if(T<=A.t||!B){
      // no newer report yet (planes near the ground often drop out of the feed for a while):
      // keep it moving the way it was going, slowing down naturally on the ground, instead of freezing it
      const ex=Math.max(0,Math.min(A.ground?25:20,(T-A.t)/1000));s=A.s;d=A.d;alt=A.alt;gs=A.gs;
      if(!A.ground&&A.hv&&T>A.t){const v=A.gs*.5144*ex;s+=A.hv[0]*v;d+=A.hv[1]*v;alt=Math.max(0,alt+(o.vrate||0)*.3048/60*ex);if(A.alt<8)o.xp={t:T,s,d,gs:A.gs,hv:A.hv}}
      else if(A.ground&&!A.stand&&!A.push&&A.gs>3&&T>A.t){let dir=A.dir||A.hv;if(dir){
        const v0=A.gs*.5144,fast=v0>20,vT=fast?10:0,dec=fast?1.8:.8,t0=fast?0:6;let dist,v;
        if(ex<=t0){dist=v0*ex;v=v0}else{const te=ex-t0,tb=(v0-vT)/dec;dist=v0*t0+(te<tb?v0*te-dec*te*te/2:v0*tb-dec*tb*tb/2+vT*(te-tb));v=te<tb?v0-dec*te:vT}
        for(const R of[R1,R2])if(Math.abs(A.d-R.d)<R.w/2+8&&A.s>R.s0-100&&A.s<R.s1+100&&Math.abs(dir[0])>.95){dir=[Math.sign(dir[0]),0];d=R.d}
        s+=dir[0]*dist;d+=dir[1]*dist;gs=v/.5144;hx=dir[0];hy=dir[1];o.xp={t:T,s,d,gs,hv:dir}}}
      if(A.hv&&(!A.ground||A.gs>2.5||A.stand)){hx=A.hv[0];hy=A.hv[1]}}
    else{
      const D=(B.t-A.t)/1000,u=Math.min(1,Math.max(0,(T-A.t)/(B.t-A.t)));alt=A.alt+(B.alt-A.alt)*u;gs=A.gs+(B.gs-A.gs)*u;
      if(B.path){
        // distance along the leg, eased with the reported speeds at both ends (never overshooting)
        const L=B.len,m=L/D;let v0=A.gs*.5144,v1=B.gs*.5144;v0=Math.min(v0,3*m);v1=Math.min(v1,3*m);
        const h00=2*u**3-3*u**2+1,h10=u**3-2*u**2+u,h01=-2*u**3+3*u**2,h11=u**3-u**2;
        let a=Math.max(0,Math.min(L,h10*D*v0+h01*L+h11*D*v1));if(o.lastLeg===B&&a<o.la)a=o.la;o.lastLeg=B;o.la=a;
        [s,d]=pointAt(B.path,a);const f=pointAt(B.path,Math.min(L,a+5)),b=pointAt(B.path,Math.max(0,a-3));
        if(L>=8&&Math.hypot(f[0]-b[0],f[1]-b[1])>1){hx=f[0]-b[0];hy=f[1]-b[1];if(B.push){hx=-hx;hy=-hy}}else if(B.hv&&(B.stand||B.gs>2.5)){hx=B.hv[0];hy=B.hv[1]}}
      else{
        s=A.s+(B.s-A.s)*u;d=A.d+(B.d-A.d)*u;
        if(A.hv&&B.hv){const a0=Math.atan2(A.hv[1],A.hv[0]),a1=a0+wrap(Math.atan2(B.hv[1],B.hv[0])-a0)*u;hx=Math.cos(a1);hy=Math.sin(a1)}
        else if(Math.hypot(B.s-A.s,B.d-A.d)>2){hx=B.s-A.s;hy=B.d-A.d}}
      ground=u<.5?A.ground:B.ground}
    if(!o.placed){o.s=s;o.d=d;o.alt=alt;o.placed=1;if(hx!=null){const n=Math.hypot(hx,hy);o.vs=hx/n;o.vd=hy/n}}
    // small smoothing on top, mostly to soften a fresh plane or a corrected report
    const k=1-Math.exp(-dt/.15);o.s+=(s-o.s)*k;o.d+=(d-o.d)*k;o.alt+=(alt-o.alt)*(1-Math.exp(-dt/.4));
    if(Math.hypot(s-o.s,d-o.d)>300){o.s=s;o.d=d}
    if(hx!=null){const ca=Math.atan2(o.vd,o.vs);let dA=wrap(Math.atan2(hy,hx)-ca)*(1-Math.exp(-dt/(ground?.3:.6)));const mx=(ground?60:20)*D2R*dt;dA=Math.max(-mx,Math.min(mx,dA));const na=ca+dA;o.vs=Math.cos(na);o.vd=Math.sin(na)}
    o.ground=ground;o.gs=gs;o.kt=gs;
    o.ph=livePhase(o);if(!o.ground&&(o.alt>8||o.gs>50))o.airAt=t;
    // a plane speeding up along a runway is taking off
    if(o.ph==='roll'&&B&&B.gs>A.gs+3&&!o.airAt)o.rollUp=1;
    const r=L.routes.get(o.cs);
    // with a known route, a flight heading to or from BNE is arriving or departing, not just passing
    o.intl=isIntl(o);
    // arriving or departing: from the route when known, otherwise from what we've seen the plane do
    {const air=o.airAt&&t-o.airAt<30*60000;o.kind=r&&r[r.length-1]==='BNE'&&r[0]!=='BNE'?'arr':r&&r[0]==='BNE'&&r[r.length-1]!=='BNE'?'dep':(o.leftStand||o.rollUp)?'dep':air?'arr':(o.ph==='park'&&o.seenAtStand)?'park':null;
      if(!o.kind&&o.ph!=='park'&&o.ph!=='taxi'&&o.ph!=='roll')o.kind=o.ph==='arr'?'arr':o.ph==='dep'?'dep':null;
      if(o.kind==='arr'&&o.ph==='dep')o.ph=o.alt<5?'roll':'arr';if(o.kind==='dep'&&o.ph==='arr')o.ph=o.alt<5?'roll':'dep'}
    if(r&&o.ph==='fly'){const dd=Math.hypot(o.s-ARP.s,o.d-ARP.d);if(dd<130000){if(r[r.length-1]==='BNE')o.ph='arr';else if(r[0]==='BNE')o.ph='dep'}}if(r){const other=r.filter(c=>c!=='BNE');o.other=other.length?(o.ph==='arr'||(o.ph!=='dep'&&r[r.length-1]==='BNE')?r[0]:r[r.length-1]):null;if(o.other==='BNE')o.other=null}}};
  // Route lookup (adsb.lol community route database). Fails quietly where not allowed.
  L.lookupRoutes=async function(){if(L.routesOff)return;
    const need=[...L.map.values()].filter(o=>o.cs&&/^[A-Z]{3}\d/.test(o.cs)&&!L.routes.has(o.cs)).slice(0,30);if(!need.length)return;
    try{let list;
      if(PROXY){list=await getJSON(PROXY.replace(/\/$/,'')+'/routes?cs='+need.map(o=>o.cs).join(','),12000)}
      else{list=await getJSON('https://api.adsb.lol/api/0/routeset',8000,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({planes:need.map(o=>({callsign:o.cs,lat:-27.38,lng:153.12}))})})}
      for(const o of need)L.routes.set(o.cs,null);
      for(const r of (Array.isArray(list)?list:[])){const codes=String(r._airport_codes_iata||'').split('-').filter(c=>/^[A-Z]{3}$/.test(c));
        if(r.cities)for(const k in r.cities)if(!CITIES[k]&&r.cities[k])CITIES[k]=String(r.cities[k]).slice(0,24);if(r.cc)for(const k in r.cc)CC[k]=r.cc[k];
        if(r.callsign&&codes.length>=2&&codes.includes('BNE'))L.routes.set(r.callsign,codes)}}
    catch(e){L.routeFails=(L.routeFails||0)+1;if(L.routeFails>4)L.routesOff=true}};
  return L;
}
export function livePhase(o){const dist=Math.hypot(o.s-ARP.s,o.d-ARP.d);
  if(o.ground||(o.alt<40&&o.gs<70&&dist<4500)){if(o.gs<3)return'park';if(o.gs<38)return'taxi';return'roll'}
  if(dist<30000&&o.alt<2800){if(o.vrate<-250)return'arr';if(o.vrate>250)return'dep';
    const toA=(ARP.s-o.s)*o.vs+(ARP.d-o.d)*o.vd;return o.alt<1200?(toA>0?'arr':'dep'):'fly'}
  return'fly';}

// ---------- sun ----------
export function sun(date){const lat=-27.38*Math.PI/180,lon=153.12;const d=(date-Date.UTC(2000,0,1,12))/864e5;
  const g=(357.529+.98560028*d)*Math.PI/180,q=280.459+.98564736*d,L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*Math.PI/180,e=(23.439-3.6e-7*d)*Math.PI/180;
  const dec=Math.asin(Math.sin(e)*Math.sin(L)),ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L));
  const gmst=(18.697374558+24.06570982441908*d)%24,ha=(gmst*15+lon)*Math.PI/180-ra;
  const alt=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha));
  const az=Math.atan2(-Math.sin(ha),Math.tan(dec)*Math.cos(lat)-Math.sin(lat)*Math.cos(ha)); // from north, clockwise
  return {alt:alt*180/Math.PI,az:(az*180/Math.PI+360)%360};}
