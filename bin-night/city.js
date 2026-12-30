// The city: hills, river, streets, buildings and bridges, streamed in 1 km tiles around the bird, and the questions
// the game asks of them (how high is the ground here, is this water, what is in the way).
import * as THREE from 'three';
import { readPools, poolAt, inWater, layPool, fenceMat, WATERY } from './pools.js?v=64';
import { GROUND, ROOF, USE, USEC, FLATS, PATH, VERGE, code, runs, area, kitOf, kitTop, layKit, parked } from './ground.js?v=64';

export const U = { haze: { value: new THREE.Color() }, n: { value: 0 }, t: { value: 0 }, sky: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(-0.88, 0.25, 0.4) }, bird: { value: new THREE.Vector3() }, hail: { value: 0 }, storm: { value: 0 }, flash: { value: 0 } };
const C = h => new THREE.Color(h);
export const WATER = 0;

// ---- small geometry helpers ----
export const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p),a=mod(i,512.),b=mod(i+1.,512.);f=f*f*(3.-2.*f);return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y);}`;

// What the small houses are made of. Most are Queenslanders: timber boards and a tin roof, up on stumps, with a verandah along one side and battens underneath.
// The rest are the brick places that came after the war. It is all painted in the shader, so a street costs what it always did.
const HOUSE = `vec3 house(vec3 c,float sd,float dist,inout float w){
  float H=vB.w,u=vB.x,fx=fract(u),bay=floor(u),pu=fwidth(u)*3.4,pv=fwidth(vH),mid=1.-smoothstep(120.,420.,dist),aa=clamp(dist*.0012,.012,.4),fid=h21(floor(vNw.xz*3.)+vec2(sd*91.,sd*37.)),nb=floor(fract(vB.y+.5)*100.-50.+.5);vec3 trim=vec3(.80,.77,.69);
  float ex=min(fx,1.-fx)*3.4;w=0.;
#define FN(p,s) (1.-smoothstep(.16,.4,(p)/(s)))
  
  if(sd>mix(.84,.45,smoothstep(3500.,9000.,length(vW.xz)))){
    if(fract(sd*31.)<.62){vec3 br=fract(sd*17.)<.5?vec3(.30,.125,.075):vec3(.42,.26,.15);float r=vH/.17;float n1=FN(pv,.17)*FN(pu,.46);br*=.86+mix(.14,.28*h21(vec2(floor(u*3.4/.46+.5*mod(floor(r),2.)),floor(r))),n1);c=mix(br,br*1.5+.03,FN(pv,.17)*.5*step(.86,fract(r)));}
    float nf=max(1.,floor(H/2.6)),fh=H/nf,y=mod(vH,fh)/fh,bl=step(.34,h21(vec2(bay,sd*91.)+floor(vNw.xz*3.)));vec2 d=vec2(.36-abs(fx-.5),.19-abs(y-.58))*vec2(3.4,fh);float f=smoothstep(-aa,aa,min(d.x,d.y)+.07)*bl*step(vH,H-.3)*step(0.,vH);
    w=smoothstep(-aa,aa,min(d.x,d.y))*smoothstep(-aa,aa,abs(fx-.5)*3.4-.03)*f;return mix(c,vec3(.72,.72,.70),f*mid);}
  float uc=H>4.4?2.05:.6,y=vH-uc,top=H-uc;
  if(y<0.){float post=1.-smoothstep(.12,.12+aa,ex),sl=mix(.58,step(.42,fract(u*3.4/.17)),FN(pu,.17));vec3 dk=c*.13,b=mix(dk,c*.72,sl*step(vH,uc-.12));
    if(uc>1.&&h21(vec2(bay,sd*53.))>.74)b=vec3(.52,.54,.54)*(.86+.14*mix(.5,step(.5,fract(vH*5.)),FN(pv,.2)));if(uc<1.)b=dk;if(vH<0.)return dk;return mix(b,mix(c,trim,.4)*.8,post);}
  float bd=FN(pv,.2)*step(.84,fract(y/.2));vec3 wall=c*(1.-.24*bd);
  if(fid>.56&&nb>1.5){float in1=smoothstep(.09-aa,.09+aa,ex);vec3 v=wall*.42;vec2 d=vec2(.2-abs(fx-.5),0.)*3.4;w=smoothstep(-aa,aa,d.x)*step(y,min(2.3,top-.5));
    float rail=smoothstep(aa,-aa,abs(y-.96)-.05),bal=step(y,.94)*mix(.42,step(.6,fract(u*3.4/.15)),FN(pu,.15)),val=smoothstep(-aa,aa,y-(top-.42))*mix(.8,1.-.45*step(.5,fract(u*3.4/.24))*step(y,top-.2),FN(pu,.24)),t=max(max(rail,bal),max(val,1.-in1));w*=1.-t;return mix(v,trim*(.86+.14*in1),t);}
  float bl=step(.3,h21(vec2(bay,sd*91.)+floor(vNw.xz*3.))),wy=min(top-.75,2.35);vec2 d=vec2(.7-abs(fx-.5)*3.4,min(y-.85,wy-y));float g=min(d.x,d.y),f=smoothstep(-aa,aa,g+.11)*bl;
  w=smoothstep(-aa,aa,g)*smoothstep(-aa,aa,abs(fx-.5)*3.4-.035)*f;vec3 o=mix(wall,trim,f*mix(.5,1.,mid));
  float hd=smoothstep(-aa,aa,.95-abs(fx-.5)*3.4)*step(abs(y-wy-.26),.15)*bl;vec3 hc=fract(sd*11.)<.4?vec3(.03,.10,.06):fract(sd*11.)<.7?vec3(.24,.035,.03):vec3(.5,.52,.52);o=mix(o,hc,hd*mid);o*=1.-.3*bl*mid*smoothstep(.16,.0,wy+.11-y)*step(y,wy+.11)*step(abs(fx-.5)*3.4,.95);
  return o*(1.-.4*smoothstep(top-.35,top,y));}
// shop awnings in the colours shops here really paint them
vec3 awning(float h){h*=9.;return h<1.?vec3(.02,.10,.06):h<2.?vec3(.16,.02,.045):h<3.?vec3(.03,.06,.17):h<4.?vec3(.78,.72,.58):h<5.?vec3(.62,.36,.05):h<6.?vec3(.40,.06,.04):h<7.?vec3(.05,.20,.22):h<8.?vec3(.70,.70,.68):vec3(.10,.10,.11);}`;
// What the signs along a shopping strip say. Plain, because the real ones are
const SHOPS = ['HOT BREAD', 'FISH & CHIPS', 'NEWSAGENT', 'CHEMIST', 'NAILS', 'KEBABS', 'BOTTLE SHOP', 'TOBACCONIST', 'BARBER', 'REAL ESTATE', 'SUSHI', 'PHYSIO', 'CHARCOAL CHICKEN', 'DRY CLEANING', 'CAKES & PIES', 'PHONE REPAIRS'];
function shopSigns() { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), F = ['700 50px "Arial Narrow", Arial, sans-serif', 'italic 700 48px Georgia, serif', '900 46px Arial, sans-serif']; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; SHOPS.forEach((t, i) => { g.font = F[i * 7 % 3]; g.fillText(t, 512, 1024 - 64 * i - 31, 960); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
export class Mesher {                       // collects boxes, quads and tubes into one vertex-coloured mesh
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  tri(a, b, c, col) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1;
    for (const q of [a, b, c]) { this.i.push(this.p.length / 3); this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(col.r, col.g, col.b); }
  }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  box(x, y, z, w, h, d, col, yaw = 0) {      // x,y,z is the middle of the bottom face
    const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); if (yaw) g.rotateY(yaw); g.translate(x, y, z); this.geo(g, col);
  }
  beam(a, b, t, col, sides = 4) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B); if (L < .01) return;
    const g = new THREE.CylinderGeometry(t / 2, t / 2, L, sides, 1, sides < 5);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); this.geo(g, col);
  }
  geo(g, col) {
    const o = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, I = g.index;
    for (let k = 0; k < P.count; k++) { this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); if (col) this.c.push(col.r, col.g, col.b); else { const K = g.attributes.color; this.c.push(K.getX(k), K.getY(k), K.getZ(k)); } }
    if (I) for (let k = 0; k < I.count; k++) this.i.push(I.getX(k) + o); else for (let k = 0; k < P.count; k++) this.i.push(k + o);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g;
  }
}

function pip(p, x, z) {                      // point in ring, flat [x,z,...] in metres
  let s = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const zi = p[i + 1], zj = p[j + 1];
    if ((zi > z) !== (zj > z) && x < (p[j] - p[i]) * (z - zi) / (zj - zi) + p[i]) s = !s;
  }
  return s;
}
const m = a => a.map(v => v / 10);


// The map files are kept as small steps so they zip small. This puts the real numbers back, exactly.
export function unpack(q) { if (!q.pk) return q; const [X0, , X1] = q.box, W = (X1 - X0) / 1000 * q.nc + 1, h = q.h; for (let i = 0; i < h.length; i++) h[i] += (i % W ? h[i - 1] : 0) + (i >= W ? h[i - W] : 0) - (i % W && i >= W ? h[i - W - 1] : 0);
  const un = (p, k, st = 0) => { for (let i = st + k; i < p.length; i++) p[i] += p[i - k]; return p; }; for (const k of ['river', 'pier', 'green', 'mud', 'arbour']) if (q[k]) q[k].forEach(p => un(p, 2)); q.main.forEach(p => un(p, 2, 1)); for (const p of [...q.green, ...q.main.map(p => p)]) if (q.m) for (let i = p.length % 2; i < p.length; i++) p[i] *= 10; for (const k of ['decks', 'foot']) for (const d of q[k]) un(d.p, 3); if (q.cat) un(q.cat, 2);
  for (const k in q.tall) { let a = 0, b = 0; for (const t of q.tall[k]) for (let i = 0; i < t.length - 3; i += 2) { a = t[i] += a; b = t[i + 1] += b; } } for (const k in q.far) q.far[k] = Array.from(q.far[k], Number); const g = []; for (let i = 0; i < q.subg.length; i += 2) for (let n = q.subg[i + 1]; n--;) g.push(q.subg[i]); q.subg = g; q.pk = 0; return q; }

const CLS = ['land', 'resid', 'green', 'wood', 'pitch', 'walk', 'mall', 'sand', 'rail', 'road', 'pond', 'pier', 'mud', 'yard'], CCOL = [0xb9ae9c, 0x8ea462, 0x74a43c, 0x4e7a34, 0x67b23c, 0xc6c9c8, 0xd9a987, 0xf0d9a0, 0x918d86, 0x747d8a, 0x3fb8c4, 0xa9835d, 0x8b7a60, 0x9d9484].map(C);
const LEAN = [-.6, .75, .28];               // light the ground as if it leaned to the evening sun, or the whole city goes black
const PAL = [[0xf1e6d2, 0xe7d3b4, 0xdfe6e4, 0xf4efe6, 0xcfe0dc, 0xf0d9c4, 0xe9e2c8], [0xd8c3a5, 0xb98a6b, 0xcab9a4, 0xe3d7c4, 0xa9643f, 0xc7ccd0, 0xd9b48f], [0xd9cdbd, 0xc9b39a, 0xb8c4cc, 0xe6ddd0, 0xa8a29a, 0xcfa98a, 0x9fb0b8], [0x8fb0c4, 0x7e9db4, 0xa9bcc6, 0x6f8fa8, 0xb9c6c8, 0x93a7a5, 0xc9b9a6], [0xd8b98c, 0xcfa878, 0xe2cba4, 0xc99a6c], [0xe9e4da, 0xf2ece0]].map(a => a.map(C));
const TIN = [0xb9c0c4, 0xa8432f, 0x5f7a6a, 0xd6d2c6, 0x8c8f94, 0x9b4a38].map(C), FLAT = [0xa9a49c, 0xbdb8ae, 0x94928f, 0xcac4b8].map(C);
const seedOf = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

// point in a big outline, quickly: edges are filed by 25 m bands
function bands(rings) { const B = new Map(); for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const e = [r[j], r[j + 1], r[i], r[i + 1]], a = Math.floor(Math.min(e[1], e[3]) / 25), b = Math.floor(Math.max(e[1], e[3]) / 25); for (let k = a; k <= b; k++) (B.get(k) || B.set(k, []).get(k)).push(e); }
  return (x, z) => { let s = false; for (const e of B.get(Math.floor(z / 25)) || []) if ((e[1] > z) !== (e[3] > z) && x < (e[2] - e[0]) * (z - e[1]) / (e[3] - e[1]) + e[0]) s = !s; return s; }; }

// What stands on a roof, shared by the picture and by what a bird can land on: a lift room on tall flat roofs, a tin pyramid on small houses.
function roofOf(p, h, k, q) { let cx = 0, cz = 0; for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; } cx /= p.length / 2; cz /= p.length / 2; if (q && q.length) return null; if (k === 0) return { cx, cz, tin: Math.min(3, 1 + Math.sqrt(p.length) * .5) };
  if (h > 24 && k < 5 && pip(p, cx, cz)) { let r = 1e9; for (let i = 0; i < p.length; i += 2) r = Math.min(r, Math.hypot(p[i] - cx, p[i + 1] - cz)); r *= .55; if (r > 2) { const a = Math.atan2(p[2] - p[0], p[3] - p[1]); return { cx, cz, w: r * 1.3, d: r * 1.1, up: 2 + seedOf(cx, cz) * 3, a, c: Math.cos(a), s: Math.sin(a) }; } } return null; }
// how high the building really is at one spot
function topAt(b, x, z) { if (b.f) return b.f(x, z); const r = b.roof, kt = b.kit ? kitTop(b.kit, x, z) : 0; if (kt) return b.top + kt; if (!r) return b.top; const dx = x - r.cx, dz = z - r.cz; if (r.up) return Math.abs(dx * r.c - dz * r.s) < r.w / 2 && Math.abs(dx * r.s + dz * r.c) < r.d / 2 ? b.top + r.up : b.top;
  const p = b.p; let t = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ax = p[j] - r.cx, az = p[j + 1] - r.cz, bx = p[i] - r.cx, bz = p[i + 1] - r.cz, D = ax * bz - az * bx; if (Math.abs(D) < 1e-6) continue; const u = (dx * bz - dz * bx) / D, v = (ax * dz - az * dx) / D; if (u >= 0 && v >= 0 && u + v <= 1) t = Math.max(t, 1 - u - v); } return b.top + t * r.tin; }
class Walls {                                // building geometry, many to a mesh
  constructor() { this.P = []; this.N = []; this.C = []; this.B = []; this.G = []; this.I = []; }
  v(x, y, z, nx, ny, nz, c, u, k, s, h, g) { this.P.push(x, y, z); this.N.push(nx, ny, nz); this.C.push(c.r, c.g, c.b); this.B.push(u, k, s, h); this.G.push(g); return this.P.length / 3 - 1; }
  add(p, h, k, b, gr, q = [], kit) { let cx = 0, cz = 0; for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; } cx /= p.length / 2; cz /= p.length / 2; const s = seedOf(cx, cz), T = gr + h, col = PAL[k][Math.floor(s * 97) % PAL[k].length].clone(); col.offsetHSL(0, 0, (s * 13 % 1 - .5) * .07); const rc = k === 0 ? TIN[Math.floor(s * 53) % TIN.length] : (f => f[Math.floor(s * 53) % f.length])(FLATS[h < 15 ? 0 : 1]), rise = k ? .35 : 0, V = (x, y, z, a, c, d, e, u, kk) => this.v(x, y, z, a, c, d, e, u, kk, s, h, gr);
    for (const [ri, r] of [p, ...q].entries()) { let ar = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) ar += r[j] * r[i + 1] - r[i] * r[j + 1]; const sg = (ar > 0 ? 1 : -1) * (ri ? -1 : 1);
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const dx = r[i] - r[j], dz = r[i + 1] - r[j + 1], L = Math.hypot(dx, dz); if (L < .05) continue; const nx = dz / L * sg, nz = -dx / L * sg, nb = Math.max(1, Math.round(L / (k === 3 ? 3 : k === 0 ? 3.4 : 3.6))), u0 = sg > 0 ? nb : 0, u1 = nb - u0, K = k + Math.min(nb, 40) * .01, a = V(r[j], b - .3, r[j + 1], nx, 0, nz, col, u0, K), e = V(r[i], b - .3, r[i + 1], nx, 0, nz, col, u1, K), c = V(r[i], T + rise, r[i + 1], nx, 0, nz, col, u1, K), d = V(r[j], T + rise, r[j + 1], nx, 0, nz, col, u0, K); this.I.push(a, e, c, a, c, d); } }
    if (k === 0 && !q.length) { const top = T + roofOf(p, h, k, q).tin;     // tin roofs on the little houses
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ax = p[j], az = p[j + 1], bx = p[i], bz = p[i + 1], u = [bx - ax, 0, bz - az], w = [cx - ax, top - T, cz - az]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1, f = n[1] < 0 ? -1 / l : 1 / l; n = n.map(t => t * f); this.I.push(V(ax + (ax - cx) * .07, T, az + (az - cz) * .07, ...n, rc, 0, 9), V(bx + (bx - cx) * .07, T, bz + (bz - cz) * .07, ...n, rc, 0, 9), V(cx, top, cz, ...n, rc, 0, 9)); } }
    else { const way = runs(p) + (area(p) > 700 ? 64 : 0), toV = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; }, outer = toV(p), holes = q.map(toV), o = this.P.length / 3, t = THREE.ShapeUtils.triangulateShape(outer, holes); for (const v of [outer, ...holes].flat()) V(v.x, T, v.y, -.5, .82, .24, rc, way, 8); for (const f of t) this.I.push(o + f[0], o + f[1], o + f[2]);
      const R = roofOf(p, h, k, q); if (R?.up) { const M = new Mesher(); M.box(cx, T, cz, R.w, R.up, R.d, rc, R.a); const o2 = this.P.length / 3; for (let i = 0; i < M.p.length; i += 3) V(M.p[i], M.p[i + 1], M.p[i + 2], M.n[i], M.n[i + 1], M.n[i + 2], rc, way % 64, 8); for (const i of M.i) this.I.push(i + o2); } if (kit) layKit(kit, T, (x, y, z, a, c, d, e, u, k, s, h) => this.v(x, y, z, a, c, d, e, u, k, s, h, gr), this.I); } }
  mesh(mat) { const b = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', this.P, 3], ['normal', this.N, 3], ['color', this.C, 3], ['aB', this.B, 4], ['aG', this.G, 1]]) b.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); b.setIndex(this.I); b.computeBoundingSphere(); const q = new THREE.Mesh(b, mat); q.castShadow = q.receiveShadow = true; q.matrixAutoUpdate = false; return q; }
}

export function buildCity(ov, scene, getTile) {
  const city = { landmarks: {}, plats: [], tiles: new Map(), ov, lights: [] }, root = new THREE.Group(); scene.add(root); city.root = root; city.addPlat = p => { city.plats.push(p); return p; };
  // The map comes in pieces: the city, and later the bay beside it. Each piece knows its own hills, water and suburbs.
  const piece = o => { const [X0, Z0, X1, Z1] = o.box, NC = o.nc, HT = Float32Array.from(o.h, v => v / 10); return { ov: o, X0, Z0, X1, Z1, NC, HT, CW: (X1 - X0) / 1000 * NC + 1, CH: (Z1 - Z0) / 1000 * NC + 1, rivers: o.river.map(m), wet: bands(o.river.map(m)), pier: bands(o.pier.map(m)), mud: o.mud && bands(o.mud.map(m)), SW: (X1 - X0) / 100 }; };
  const RA = piece(ov); let RB = null; const [X0, Z0, X1, Z1] = ov.box, NC = ov.nc, rg = x => RB && x >= RB.X0 ? RB : RA; city.box = ov.box; city.pieces = [RA];
  // ---------- the hills ----------
  const ground = city.ground = (x, z) => { const fl = city.flat?.(x, z); if (fl !== undefined) return fl; const r = rg(x), { HT, CW, NC } = r, u = Math.min(Math.max((x - r.X0) * NC / 1000, 0), CW - 1.001), v = Math.min(Math.max((z - r.Z0) * NC / 1000, 0), r.CH - 1.001), j = Math.floor(u), i = Math.floor(v), f = u - j, g = v - i, a = HT[i * CW + j], b = HT[i * CW + j + 1], c = HT[(i + 1) * CW + j], d = HT[(i + 1) * CW + j + 1]; return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g); };
  const nrm = (x, z, o) => { const e = 22, gx = (ground(x + e, z) - ground(x - e, z)) / (2 * e), gz = (ground(x, z + e) - ground(x, z - e)) / (2 * e); o[0] = LEAN[0] - gx * 1.3; o[1] = LEAN[1]; o[2] = LEAN[2] - gz * 1.3; const l = Math.hypot(...o); o[0] /= l; o[1] /= l; o[2] /= l; return o; };
  const inRiver = city.inRiver = (x, z) => rg(x).wet(x, z), onPier = (x, z) => rg(x).pier(x, z); city.isWater = (x, z) => inRiver(x, z) && !onPier(x, z); city.isMud = (x, z) => !!rg(x).mud?.(x, z);

  const PAT = `if(k<.5){c*=.93+.12*vn(p*.03)+.06*near*(vn(p*3.)-.5);}
    else if(k<1.5){c*=.86+.26*vn(p*.09)+.12*near*(vn(p*5.)-.5);}
    else if(k<2.5){float a=vn(p*.05),b=vn(p*.7);c=mix(c,vec3(.12,.23,.015),a*.4);c*=.9+.2*b*mid;c*=1.+near*.32*(vn(p*vec2(9.,14.))-.5);}
    else if(k<3.5){c*=.8+.35*vn(p*.4);c=mix(c,vec3(.05,.022,.007),near*.35*vn(p*2.));}
    else if(k<4.5){c*=1.+.1*(step(.5,fract(p.x*.08))-.5)*mid;}
    else if(k<5.5){vec2 g=abs(fract(p*.8)-.5);c*=1.-near*.16*step(.47,max(g.x,g.y));c*=.95+.09*h21(floor(p*.8))*near;}
    else if(k<6.5){vec2 g=abs(fract(p*vec2(1.2,1.2)+vec2(0.,.5*step(.5,fract(p.x*.6))))-.5);c*=1.-near*.2*step(.46,max(g.x,g.y));}
    else if(k<7.5){c*=.95+.1*vn(p*4.);}
    else if(k<8.5){c*=.86+.24*vn(p*.35);c*=1.+near*(.8*(vn(p*8.)-.5)+.3*(h21(floor(p*24.))-.5));}
    else if(k<9.5){c*=.94+.1*vn(p*.2)+near*.16*(h21(floor(p*14.))-.5);}
    else if(k<10.5){c+=.12*smoothstep(.55,.8,vn(p*.9+uT*.2));}
    else if(k<11.5){c*=1.-near*.35*step(.88,fract(p.x*3.));c*=.85+.25*h21(floor(p*vec2(3.,.2)));}
    else {float q=h21(floor(p/21.));c=mix(c,mix(vec3(.50,.46,.42),vec3(.33,.13,.09),step(.6,q)),step(.52,h21(floor(p/21.)+9.))*vB2*.75);c*=.86+.26*vn(p*.02);}`;
  const gmat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  gmat.onBeforeCompile = s => { s.uniforms.uT = U.t; s.uniforms.uN = U.n; s.uniforms.uH = U.hail; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK;uniform float uT;varying float vK,vB2;varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vK=aK;vB2=aK>12.5&&aK<13.5?1.:0.;if(aK>17.5&&aK<18.5)transformed.y+=.035*sin(uT*1.4+position.x*.9+position.z*.7);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK,vB2;varying vec3 vW;uniform float uT,uH,uN;\n${NOISE}\n${GROUND}`).replace('#include <color_fragment>', `#include <color_fragment>\n{float k=min(floor(vK+.5),12.),dist=length(vViewPosition),near=1.-smoothstep(25.,90.,dist),mid=1.-smoothstep(150.,600.,dist);vec2 p=vW.xz;vec3 c=diffuseColor.rgb;if(vK>28.||vK>.5&&vK<1.5){c=ground2(vK<2.?33.:vK,p,c,c,dist,near,mid);}else if(vK>16.5){if(vK<17.5||vK>18.5){${WATERY}}}else if(vK>14.5){c*=.82+.3*vn(p*.13);c*=1.+.6*near*(vn(p*5.)-.5);float w=vn(p*.06)*.6+vn(p*.5)*.4;c=mix(c,vec3(.17,.20,.075)*(.8+.5*vn(p*2.)),smoothstep(.56,.72,w)*.75);}else if(vK>13.5){float w=vn(p*.045)*.7+vn(p*.31)*.3,q=smoothstep(.50,.57,w);c*=.8+.25*vn(p*.9)+near*.22*(sin(p.x*2.1+p.y*5.3+vn(p*.5)*7.)*.5);c=mix(c,mix(vec3(.17,.24,.25),vec3(.36,.42,.41),vn(p*.6+uT*.04)),q*.85);c=mix(c,c*.7,smoothstep(.44,.5,w)*(1.-q));}else{${PAT}}\nif(uH>0.&&k!=10.&&(vK<16.5||vK>28.)){float w=vn(p*.35)*.45+vn(p*3.1)*.55*mid+.27*(1.-mid);c=mix(c,vec3(1.,1.2,1.5),uH*(.28+.5*smoothstep(.3,.62,w))*(k>8.5&&k<9.5?.5:1.));}\ndiffuseColor.rgb=c;}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vK>18.5&&vK<28.)totalEmissiveRadiance+=diffuseColor.rgb*uN*.42;'); };

  // ---------- water, out to Moreton Bay ----------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(64000, 64000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uT: U.t, uN: U.n, uSky: U.sky, uSun: U.sun, uHz: U.haze, uSunC: { value: C(0xffb566) } },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp float;varying vec3 vW;uniform float uT,uN;uniform vec3 uSky,uSun,uSunC,uHz;${NOISE}
      void main(){vec2 p=vW.xz;vec3 V=normalize(cameraPosition-vW);float d=length(cameraPosition-vW),f=1./(1.+d*.012);mat2 r=mat2(.8,.6,-.6,.8);vec2 q=r*p;
      float a=vn(q*vec2(.5,1.7)+vec2(uT*.5,uT*.7)),b=vn(p*vec2(2.6,1.1)-vec2(uT*.9,-uT*.6)),e=vn(p*.05+uT*.05);vec3 N=normalize(vec3((a-.5)*.5*f+(b-.5)*.35*f,1.,(b-.5)*.5*f+(a-.5)*.2*f));
      float fr=pow(1.-max(dot(N,V),0.),3.);float sea=smoothstep(13800.,15600.,p.x);vec3 deep=mix(mix(vec3(.20,.27,.22),vec3(.05,.30,.34),sea),vec3(.03,.05,.10),uN);vec3 c=mix(deep,uSky*.95,clamp(.16+fr*.66,0.,.8-.22*sea));c*=.92+.16*e;
      vec3 R=reflect(-V,N);float s=max(dot(R,normalize(uSun)),0.);c+=uSunC*(pow(s,60.)*1.4+pow(s,8.)*.22)*(1.-uN);c=mix(c,uHz,smoothstep(1800.,22000.,d)*.92);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); water.position.y = WATER; water.frustumCulled = false; root.add(water); city.water = water;
  // the real skyline of hills, 30 km out
  { const n = Math.sqrt(ov.hz.length), st = 60000 / (n - 1), P = [], K = [], I = [], a = C(0x5f7a45), b = C(0x3f6238), c = new THREE.Color(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -30000 + j * st, z = -30000 + i * st, h = ov.hz[i * n + j], inn = x > X0 - 100 && x < X1 + 100 && z > Z0 - 100 && z < Z1 + 100; P.push(x, inn ? -40 : h < 2 ? -8 : h, z); c.copy(a).lerp(b, Math.min(1, h / 160)); K.push(c.r, c.g, c.b); if (i && j) { const q = i * n + j; I.push(q, q - 1, q - n, q - 1, q - n - 1, q - n); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals();
    city.hollow = r => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (x > r.X0 - 100 && x < r.X1 + 100 && z > r.Z0 - 100 && z < r.Z1 + 100) p.setY(i, -40); } p.needsUpdate = true; };
    const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, uniforms: { uHz: U.haze, uN: U.n, uSun: U.sun }, vertexShader: 'varying vec3 c,n,w;void main(){c=color;n=normal;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `precision highp float;varying vec3 c,n,w;uniform vec3 uHz,uSun;uniform float uN;\n${NOISE}void main(){vec3 N=normalize(n);if(N.y<0.)N=-N;float d=length(cameraPosition-w);vec3 k=c*(.55+1.3*max(dot(N,normalize(uSun)),0.))*(.85+.3*vn(w.xz*.004));k*=1.-uN*.8;k=mix(k,uHz,smoothstep(1500.,24000.,d)*.9);gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); q.frustumCulled = false; root.add(q); }

  const bmat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), signs = shopSigns(); bmat.extensions = { derivatives: true };
  bmat.onBeforeCompile = s => { s.uniforms.uN = U.n; s.uniforms.uSky = U.sky; s.uniforms.uSun = U.sun; s.uniforms.uH = U.hail; s.uniforms.uSign = { value: signs }; s.uniforms.uT = U.t;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aB;attribute float aG;varying vec4 vB;varying vec3 vW,vNw;varying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=aB;vH=position.y-aG;vW=position;vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vB;varying vec3 vW,vNw;varying float vH;uniform float uN,uH;uniform vec3 uSky,uSun;uniform sampler2D uSign;uniform float uT;vec3 gE;\n${NOISE}\n${ROOF}\n${HOUSE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      gE=vec3(0.);float kd=floor(vB.y+.5),dist=length(vViewPosition);
      if(kd<5.){float sd=floor(vB.z*997.+.5)/997.,fh=kd<.5?3.2:kd>2.5&&kd<3.5?3.6:3.3,fy=vH/fh,fl=floor(fy),bx=floor(vB.x);vec2 f=vec2(fract(vB.x),fract(fy));
        vec2 lo=vec2(.24,.3),hi=vec2(.76,.8);
        if(kd>2.5&&kd<3.5){lo=vec2(.05,.1+.2*step(.5,fract(sd*7.)));hi=vec2(.95,.94);}
        else if(kd>1.5&&kd<2.5){lo=vec2(.1+.12*fract(sd*5.),.2);hi=vec2(.9-.1*fract(sd*5.),.84);}
        else if(kd>3.5){lo=vec2(.33,.18);hi=vec2(.67,.86);}
        float aa=clamp(dist*.0011,.006,.2);
        float w=smoothstep(lo.x-aa,lo.x+aa,f.x)*(1.-smoothstep(hi.x-aa,hi.x+aa,f.x))*smoothstep(lo.y-aa,lo.y+aa,f.y)*(1.-smoothstep(hi.y-aa,hi.y+aa,f.y));
        float cover=(hi.x-lo.x)*(hi.y-lo.y);w=mix(w,cover,smoothstep(450.,1300.,dist));
        if(vH>vB.w-.9)w=0.;if(kd>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.56,.55),step(vB.w+.16,vH)*.8);if(vH<0.)w=0.;if(kd<.5)diffuseColor.rgb=house(diffuseColor.rgb,sd,dist,w);
        float shop=step(vH,3.6)*step(.5,kd)*step(kd,3.5);
        vec3 V=normalize(cameraPosition-vW),N=normalize(vNw);if(dot(N,V)<0.)N=-N;vec3 R=reflect(-V,N);
        vec3 gl=mix(vec3(.10,.16,.22),uSky,.25+.5*smoothstep(-.1,.7,R.y));gl+=vec3(1.,.62,.3)*pow(max(dot(R,normalize(uSun)),0.),10.)*(1.-uN)*1.1;
        float id=h21(vec2(bx+floor(sd*311.),fl+floor(N.x*3.)*17.+floor(N.z*3.)*31.));
        diffuseColor.rgb*=mix(kd<.5?.86:.7,1.,smoothstep(0.,7.,vH));
        diffuseColor.rgb=mix(diffuseColor.rgb,gl*(.8+.35*id),w*(kd<.5?.75:.9));
        if(kd>1.5&&kd<2.5&&sd>.45)diffuseColor.rgb*=1.-.28*smoothstep(.12,.0,f.y)*(1.-smoothstep(200.,500.,dist));
        if(shop>.5){float sg=step(2.7,vH);float g3=floor(bx/3.),sh=h21(vec2(g3+.5,sd*50.+dot(floor(vNw.xz*3.),vec2(5.3,2.9)))),nb=floor((vB.y-kd)*100.+.5),sx=fract(vB.x/3.),st=0.;vec3 sc=awning(sh),ink=dot(sc,vec3(.3,.6,.1))>.3?vec3(.09,.015,.03):vec3(.86,.78,.6);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.14,.13,.14)*(1.-.6*smoothstep(1.9,2.7,vH)),sc,sg),.86);if(sg>.5&&g3*3.+3.<=nb&&dist<240.){vec2 q=vec2((sx-.05)/.9,(vH-2.74)/.84);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float row=floor(h21(vec2(sd*77.+dot(floor(vNw.xz*3.),vec2(3.7,9.1)),g3))*19.);if(row<16.){st=texture2D(uSign,vec2(q.x,(row+q.y)/16.)).a*(1.-smoothstep(150.,240.,dist));diffuseColor.rgb=mix(diffuseColor.rgb,ink,st);}}}gE+=mix(vec3(1.,.75,.42)*.55*step(.08,f.x)*step(.4,vH),mix(sc*.5,ink*.7,st),sg)*(.12+uN);}
        float on=mix(step(kd>2.5&&kd<3.5?.52:.6,id),.42,smoothstep(420.,1000.,dist));
        vec3 lc=mix(vec3(1.,.72,.38),vec3(.85,.93,1.),step(.72,fract(id*7.3)));gE+=lc*w*on*smoothstep(id*.5,id*.5+.35,uN)*.95*(1.-shop);
      }else if(kd<6.){float b=fract(vH/9.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.05,.13),step(.62,b));diffuseColor.rgb*=.8+.2*step(.12,fract(vB.x));gE+=vec3(1.,.8,.5)*uN*.5*step(.86,b);}else if(kd>9.5){diffuseColor.rgb=plant(diffuseColor.rgb,vB.x,vB.z,vNw.y,dist,uT);}else if(kd<8.5){diffuseColor.rgb=flatRoof(diffuseColor.rgb,vW.xz,floor(vB.x+.5),floor(vB.z*997.+.5)/997.,vB.w,dist);}else if(kd>8.5){vec2 e=normalize(vec2(-vNw.z,vNw.x)+1e-5);float r=dot(vW.xz,e),nr=1.-smoothstep(35.,120.,dist);diffuseColor.rgb*=1.-nr*.2*smoothstep(.55,.95,abs(fract(r/.42)-.5)*2.);if(vB.z>.66)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.10,.05),.6*smoothstep(.55,.8,vn(vec2(r*.5,dot(vW.xz,e.yx)*.22+vB.z*40.))));}
      if(uH>0.&&kd>7.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,1.2,1.5),uH*(.42+.2*vn(vW.xz*2.5)));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;'); };

  city.bmat = bmat;
  // ---------- every tile from a distance: coarse ground and the tall buildings ----------
  const FC = [C(0x4e7a34), C(0x4e7a34), C(0x74a43c), C(0x3fb8c4), C(0x868f98), C(0x93a066), C(0x93a45e), C(0x8b7a60)];
  for (const k in ov.far) { const [tx, tz] = k.split('_').map(Number), f = ov.far[k], P = [], N = [], K = [], A = [], I = [], o = [0, 0, 0]; for (let i = 0; i < 17; i++) for (let j = 0; j < 17; j++) { const x = tx * 1000 + j * 62.5, z = tz * 1000 + i * 62.5, c = f[i * 17 + j]; P.push(x, c ? ground(x, z) : -5, z); nrm(x, z, o); N.push(...o); K.push(FC[c].r, FC[c].g, FC[c].b); A.push(c === 5 ? 13 : 12); if (i && j) { const q = i * 17 + j; I.push(q, q - 1, q - 17, q - 1, q - 18, q - 17); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); const G = new THREE.Group(), q = new THREE.Mesh(g, gmat); q.matrixAutoUpdate = false; G.add(q);
    if (ov.tall[k]) { const W = new Walls(); for (const t of ov.tall[k]) { const n = t.length - 3; if (n < 6 || k === '-2_-1' && t[n] === 400 && t[n + 1] === 83 || k === '1_1' && t[n] === 280 && t[n + 1] === 78 || k === '0_-1' && t[n] === 200 && t[n + 1] === 81) continue; /* Suncorp is in stadium.js, the Gabba and Customs House in landmarks-a.js */ const g0 = t[n + 1] / 10; W.add(m(t.slice(0, n)), t[n] / 10, t[n + 2], g0 - 4, g0); } if (W.I.length) { const b = W.mesh(bmat); b.castShadow = false; G.add(b); } }
    root.add(G); city.tiles.set(k, { k, x: tx, z: tz, far: G, state: 0 }); }

  // ---------- river banks ----------
  const bankM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), banks = function* (R) { const M = new Mesher(); let n = 0; const { X0, Z0, X1, Z1 } = R, a = C(0x8f8271), b = C(0xb5a891), g1 = C(0x6b7a45), g2 = C(0x5c6b3c), d1 = C(0x857459), d2 = C(0x786850); for (const q of R.rivers) for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) { const x = q[i], z = q[i + 1]; if (++n % 350 === 0) yield; if (Math.abs(x - q[j]) + Math.abs(z - q[j + 1]) > 900 || x < X0 - 5 || x > X1 + 5 || z < Z0 - 5 || z > Z1 + 5) continue; const city1 = x > -1500 && x < 1700 && z > -1500 && z < 1100 || x > 15650 && z > -2950 && z < -900, e = (i / 2) % 2, h0 = ground(q[j], q[j + 1]), h1 = ground(x, z), mud = h0 + h1 < 2; M.quad([q[j], -3, q[j + 1]], [x, -3, z], [x, h1 + (mud ? 0 : .22), z], [q[j], h0 + (mud ? 0 : .22), q[j + 1]], mud ? (e ? d1 : d2) : city1 ? (e ? a : b) : (e ? g1 : g2)); }
    root.add(new THREE.Mesh(M.build(), bankM)); }, all = g => { while (!g.next().done); }; all(banks(RA));

  // ---------- filing buildings and decks by 40 m squares ----------
  const cellOf = (x, z) => (Math.floor(x / 40) + 500) * 2048 + Math.floor(z / 40) + 500, extra = new Map();
  const file = (map, b) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); } b.bb = [x0, x1, z0, z1]; for (let x = Math.floor(x0 / 40); x <= Math.floor(x1 / 40); x++) for (let z = Math.floor(z0 / 40); z <= Math.floor(z1 / 40); z++) { const k = (x + 500) * 2048 + z + 500; (map.get(k) || map.set(k, []).get(k)).push(b); } return b; };
  city.addSolid = (p, top, base = 0) => file(extra, { p, top, base });
  const cells = new Map(), pcells = new Map(), near = []; // cells: key -> buildings, kept in step with the loaded tiles
  const at = (x, z, f) => { const k = cellOf(x, z); for (const map of [cells, extra]) for (const b of map.get(k) || []) if (x > b.bb[0] && x < b.bb[1] && z > b.bb[2] && z < b.bb[3] && pip(b.p, x, z) && !(b.q && b.q.some(r => pip(r, x, z)))) { if (f(b)) return true; } return false; };
  const pool = city.pool = (x, z) => pcells.size ? poolAt(pcells.get(cellOf(x, z)), x, z) : null, level = (x, z) => { const o = pool(x, z); return o ? inWater(o, x, z) ? o.wy : o.y : ground(x, z); }; city.ground = level;   // the game stands things on a pool's paving, not under it
  city.wet = (x, z) => { const o = pool(x, z); return !!o && inWater(o, x, z); }; city.noGo = (x, z) => city.isWater(x, z) || !!pool(x, z);
  city.top = (x, z) => { let t = 0; at(x, z, b => { t = Math.max(t, topAt(b, x, z)); }); return t; }; city.under = (x, z) => { let r = null; at(x, z, b => { if (!r || b.top > r.top) r = b; }); return r; };
  // somewhere flat and in the open on this roof, near x,z: nothing over it, and clear all round
  city.openRoof = (x, z) => { const b = city.under(x, z); if (!b) return null; const ok = (x, z, e) => pip(b.p, x, z) && Math.abs(city.top(x, z) - b.top) < .05 && [0, 1, 2, 3, 4, 5, 6, 7].every(i => { const X = x + Math.sin(i * .785) * e, Z = z + Math.cos(i * .785) * e; return pip(b.p, X, Z) && city.top(X, Z) - b.top < .05; }); for (const e of [1.6, .9, .4]) for (let r = 0; r < 40; r += .8) for (let i = 0; i < (r ? 16 : 1); i++) { const X = x + Math.sin(i * .393) * r, Z = z + Math.cos(i * .393) * r; if (ok(X, Z, e)) return [X, Z, b.top]; } return [b.roof?.cx ?? x, b.roof?.cz ?? z, city.top(b.roof?.cx ?? x, b.roof?.cz ?? z)]; };
  const decks = [], dcells = new Map(); const addDeck = (p, w, n, d, foot) => { for (let i = 3; i < p.length; i += 3) { const s = { ax: p[i - 3], az: p[i - 2], ay: p[i - 1], bx: p[i], bz: p[i + 1], by: p[i + 2], w: w / 2, n, d, foot, road: d?.k !== undefined }; decks.push(s); for (let x = Math.floor((Math.min(s.ax, s.bx) - s.w) / 40); x <= Math.floor((Math.max(s.ax, s.bx) + s.w) / 40); x++) for (let z = Math.floor((Math.min(s.az, s.bz) - s.w) / 40); z <= Math.floor((Math.max(s.az, s.bz) + s.w) / 40); z++) { const k = (x + 500) * 2048 + z + 500; (dcells.get(k) || dcells.set(k, []).get(k)).push(s); } } };
  // the first deck within e of x,z that passes the test. It is given the deck and the deck's height there
  const deckBy = (x, z, e, ok) => { for (const s of dcells.get(cellOf(x, z)) || []) { const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)); if (Math.hypot(x - s.ax - dx * f, z - s.az - dz * f) < s.w + e && ok(s, s.ay + (s.by - s.ay) * f)) return s; } return null; };
  city.roof = (x, z, y) => !!deckBy(x, z, 1, (s, h) => h > y + 2);   // is there another deck over this one?
  // a tree or a lamp here would grow into a bridge
  city.treeInDeck = (x, z) => { const g = ground(x, z); return !!deckBy(x, z, 2.4, (s, y) => s.foot && y - g > 1.5 && y - g < 11) || !!deckBy(x, z, 1.2, (s, y) => s.foot && y - g < 11) || !!deckBy(x, z, 1, (s, y) => s.road && y - g > .4 && y - g < 8.5); };

  city.addDeck = addDeck;
  // a road deck that runs low has solid sides down to the ground, so it is a wall to walk into and not a cave
  const TH = .9, SOLID = 2.6, solid = (x, z) => { let t = -1e9; for (const s of dcells.get(cellOf(x, z)) || []) { if (!s.road) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)), h = s.ay + (s.by - s.ay) * f + .14; if (h > t && h - TH - ground(x, z) < SOLID && Math.hypot(x - s.ax - dx * f, z - s.az - dz * f) < s.w && !city.isWater(x, z)) t = h; } return t; };
  // how high the road is for a car on line l: its own bridge if it has one here, or else whatever road is nearest to where the car already is
  city.laneY = (l, x, z, y) => { let own = -1e9, n = ground(x, z), g = n; for (const s of dcells.get(cellOf(x, z)) || []) { if (!s.road) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)); if (Math.hypot(x - s.ax - dx * f, z - s.az - dz * f) > s.w) continue; const h = s.ay + (s.by - s.ay) * f + .14; if (s.d.k === l.dk) own = Math.max(own, h); else if (y !== undefined && Math.abs(h - y) < Math.abs(n - y)) n = h; } return own > -1e8 ? Math.max(own, g) : y !== undefined && Math.abs(n - y) < 2.5 ? Math.max(n, g) : g; };
  // ---------- bridges and flyovers ----------
  const BIGB = 'Sir Leo Hielscher Bridges', paintM = new THREE.MeshLambertMaterial({ color: 0xf4f0e6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), deckM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  paintM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(length(vViewPosition)>320.)discard;'); };
  // Footbridge railings are one flat strip a side. The strip's colour holds how high up and how far along each spot is, and the shader cuts out all but the rails and posts
  const railM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); railM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `float d=length(vViewPosition),t=max(.03,d*.0011),h=vColor.r;if(h<1.05-t&&abs(h-.14)>t*.7&&abs(fract(vColor.g/2.4)-.5)*2.4>t&&abs(fract(vColor.g/.3)-.5)*.3>max(.012,d*.0007)*(1.-smoothstep(25.,45.,d)))discard;diffuseColor.rgb=vec3(.15,.19,.2);`); };
  const LIE = LEAN.map(v => -v / Math.hypot(...LEAN)), depth = (x, z) => city.isWater(x, z) ? -1 : ground(x, z), rise = (p, i, f) => [p[i] + (p[i + 3] - p[i]) * f, p[i + 1] + (p[i + 4] - p[i + 1]) * f, p[i + 2] + (p[i + 5] - p[i + 2]) * f];
  // A bridge on the map that has no drop under it here is really a bit of street, so it is laid on the ground. A footbridge that is one plain hump becomes an arch
  const settle = (p, w, foot) => { const n = p.length; let lift = 0; if (foot && n === 9 && p[5] - p[2] > 1.5 && p[5] - p[8] > 1.5) { const o = []; for (let k = 0; k <= 8; k++) { const i = k < 4 ? 0 : 3, f = k < 4 ? k / 4 : k / 4 - 1, q = rise(p, i, f), u = i ? 1 - f : f; q[2] = p[i ? 8 : 2] + (p[5] - p[i ? 8 : 2]) * u * (2 - u); o.push(...q); } return o; }
    const G = []; for (let i = 0; i < n; i += 3) G.push(ground(p[i], p[i + 1])); for (let i = 0; i < n - 3; i += 3) { const dx = p[i + 3] - p[i], dz = p[i + 4] - p[i + 1], L = Math.hypot(dx, dz) || 1, N = Math.ceil(L / 3) || 1; for (let k = 0; k <= N; k++) { const [x, z, y] = rise(p, i, k / N); for (const e of [0, w / 2, -w / 2]) { const g = depth(x - dz / L * e, z + dx / L * e); if (y - g > 1.3) return null; lift = Math.max(lift, g - G[i / 3] - (G[i / 3 + 1] - G[i / 3]) * k / N); } } }
    return p.map((v, i) => i % 3 === 2 ? Math.min(v, G[(i - 2) / 3] + lift) : v); };
  const addDecks = function* (ov, cell, dress) { let step = 0; const Ms = new Map(), Ps = new Map(), R = new Mesher(), ends = new Set(), con = C(0xc9c0b2), rl = C(0x8b8780), pil = C(0xb3a999), path = C(0xcab79c);
    const all = [...ov.decks, ...ov.foot].map((d, i) => { const foot = !!d.f || i >= ov.decks.length, q = m(d.p), s = d.r || d.k !== undefined ? null : settle(q, d.w / 10, foot), p = s || q; addDeck(p, d.w / 10, d.n, d, foot); return { d, p, foot, flat: s && !(foot && p.length === 27) }; }); yield;
    // A road bridge. The map says where its legs stand, where its walls stop, where it eases out to meet a wider road and which ends run into another bridge
    const roadDeck = ({ d, p }) => { const at = [0], n = p.length / 3, big = d.n === BIGB, T = big ? 3.6 : TH, h = d.w / 20, W = d.W ? d.W.map(v => v / 20) : [h, h], j = d.j || 0, k = Math.floor(p[0] / cell) + '_' + Math.floor(p[1] / cell), M = Ms.get(k) || Ms.set(k, new Mesher()).get(k), e = .14, top = CCOL[9]; for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2])); const len = at[n - 1];
      const lie = () => { for (let c = M.n.length - 18; c < M.n.length; c++) M.n[c] = LIE[c % 3]; }, dir = i => { const a = Math.max(0, i) * 3, l = at[i + 1] - at[i] || 1; return [(p[a + 3] - p[a]) / l, (p[a + 4] - p[a + 1]) / l]; };
      // each point's left and right edge: both pieces that meet at a bend stop on the same line
      const E = []; for (let i = 0; i < n; i++) { const u = dir(Math.max(0, i - 1)), v = dir(Math.min(n - 2, i)), x = -(u[1] + v[1]), z = u[0] + v[0], l = Math.max(.5, (x * x + z * z) / 2), w = Math.max(h, h + (W[0] - h) * (1 - at[i] / 12), h + (W[1] - h) * (1 - (len - at[i]) / 12)); E.push([x / l * w, z / l * w]); }
      const spot = (s, sd) => { let i = 0; while (i < n - 2 && at[i + 1] < s) i++; const f = Math.max(0, Math.min(1, (s - at[i]) / (at[i + 1] - at[i] || 1))), q = c => p[i * 3 + c] + (p[i * 3 + 3 + c] - p[i * 3 + c]) * f; return [q(0) + (E[i][0] + (E[i + 1][0] - E[i][0]) * f) * sd, q(2), q(1) + (E[i][1] + (E[i + 1][1] - E[i][1]) * f) * sd]; };
      const foot = q => { const g = depth(q[0], q[2]); return !big && q[1] - T - g < SOLID ? Math.min(g - .5, q[1] - T) : q[1] - T; }, put = (q, y) => [q[0], y, q[2]];
      for (let i = 0; i < n - 1; i++) { const a = at[i] + 1e-6, b = at[i + 1] - 1e-6, l0 = spot(a, -1), r0 = spot(a, 1), l1 = spot(b, -1), r1 = spot(b, 1); M.quad(put(l0, l0[1] + e), put(r0, r0[1] + e), put(r1, r1[1] + e), put(l1, l1[1] + e), top); lie(); M.quad(put(l0, l0[1] - T), put(l1, l1[1] - T), put(r1, r1[1] - T), put(r0, r0[1] - T), pil); }
      for (const sd of [1, -1]) { const G = d.g || [], C2 = new Set([0, len]); for (const a of at) C2.add(a); for (let q = 0; q < G.length; q += 3) if (G[q] === (sd < 0 ? 1 : 0)) { C2.add(Math.min(len, G[q + 1] / 10)); C2.add(Math.min(len, G[q + 2] / 10)); } const c = [...C2].sort((a, b) => a - b);
        for (let i = 1; i < c.length; i++) { const N = Math.ceil((c[i] - c[i - 1]) / 9); for (let q = 0; q < N; q++) { const s0 = c[i - 1] + (c[i] - c[i - 1]) * q / N, s1 = c[i - 1] + (c[i] - c[i - 1]) * (q + 1) / N; if (s1 - s0 < .05) continue; const m = (s0 + s1) / 2; let up = true; for (let w = 0; w < G.length; w += 3) if (G[w] === (sd < 0 ? 1 : 0) && m > G[w + 1] / 10 && m < G[w + 2] / 10) up = false; const A = spot(s0 + 1e-6, sd), B = spot(s1 - 1e-6, sd), H = up ? .9 : e - .02; M.quad(put(A, foot(A)), put(B, foot(B)), put(B, B[1] + H), put(A, A[1] + H), up ? con : top); if (!up) lie(); } } }
      // the ends: a face where the deck stops, and a rounded lap under the next deck where they meet at an angle
      for (const [s, i, sg, bit] of [[0, 0, -1, 1], [len, n - 1, 1, 2]]) { const a = spot(s, -1), b = spot(s, 1); const g = depth(p[i * 3], p[i * 3 + 1]), shut = d.e & bit && a[1] - g > .8; /* a road that runs out in the air is walled off, down to the ground */ if (a[1] - g > .3) M.quad(put(a, shut ? depth(a[0], a[2]) - .5 : foot(a)), put(b, shut ? depth(b[0], b[2]) - .5 : foot(b)), put(b, b[1] + (shut ? .9 : e - .02)), put(a, a[1] + (shut ? .9 : e - .02)), shut ? con : pil);
        if (j & bit) { const u = dir(Math.min(n - 2, Math.max(0, i - (sg > 0 ? 1 : 0)))), o = i ? i - 1 : 1, sl = (p[i * 3 + 2] - p[o * 3 + 2]) / (Math.abs(at[i] - at[o]) || 1), r = Math.hypot(...E[i]), P = t => { const c = Math.cos(t) * r, q = Math.sin(t) * r; return [p[i * 3] - u[1] * c + u[0] * q * sg, p[i * 3 + 2] + sl * q + e - .01, p[i * 3 + 1] + u[0] * c + u[1] * q * sg]; }, O = [p[i * 3], p[i * 3 + 2] + e - .01, p[i * 3 + 1]]; for (let t = 0; t < 6; t++) { { const q = P(t * Math.PI / 6), w = P((t + 1) * Math.PI / 6); M.quad(O, sg > 0 ? q : w, sg > 0 ? w : q, O, top); }; lie(); } } }
      for (const t of d.s || []) { const s = t / 10, q = spot(s, 0), w = spot(s + 1, 0), g = depth(q[0], q[2]); M.box(q[0], g - 1, q[2], 2, q[1] - T - g + 1, Math.min(h * 1.2, 7), pil, Math.atan2(w[0] - q[0], w[2] - q[2])); }
      if (big) { let acc = 0; for (let i = 0; i < n - 1; i++) { acc += at[i + 1] - at[i]; const x = p[i * 3], z = p[i * 3 + 1], y = p[i * 3 + 2], g = inRiver(x, z) ? -1 : ground(x, z); if (acc > 71 && y - g > 4.5 && !inRiver(x, z)) { acc = 0; const u = dir(i); M.box(x, g - 1, z, 3, y - T - g + 1, Math.min(h * 1.2, 7), pil, Math.atan2(u[0], u[1])); } } }
      if (d.w >= 60) { const Q = Ps.get(k) || Ps.set(k, new Mesher()).get(k), w = C(0xffffff); for (let s = j & 4 ? 12 : 3; s + 3 < len - (j & 8 ? 11 : 0); s += 9) { const a = spot(s, 0), b = spot(s + 3, 0), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, x = -(b[2] - a[2]) / l * .07, z = (b[0] - a[0]) / l * .07; Q.quad([a[0] + x, a[1] + e + .04, a[2] + z], [b[0] + x, b[1] + e + .04, b[2] + z], [b[0] - x, b[1] + e + .04, b[2] - z], [a[0] - x, a[1] + e + .04, a[2] - z], w); } } };
    const deck = ({ d, p, foot, flat }) => { if (d.k !== undefined) return roadDeck({ d, p }); const { n, g: gap, x: clear } = d, w = d.w / 10, big = n === BIGB, thin = foot && n !== 'Victoria Bridge', road = !thin && !d.r, top = road ? CCOL[9] : flat ? CCOL[5] : d.r ? rl : path, k = Math.floor(p[0] / cell) + '_' + Math.floor(p[1] / cell), M = Ms.get(k) || Ms.set(k, new Mesher()).get(k), h = w / 2, T = thin ? .32 : foot ? .6 : big ? 3.6 : .9, e = .14, low = thin ? .7 : 1.5, S = []; let acc = 0, at = 0;
      for (let i = 0; i < p.length - 3; i += 3) { const dx = p[i + 3] - p[i], dz = p[i + 4] - p[i + 1], L = Math.hypot(dx, dz); if (L >= .1) S.push({ i, L, x: -dz / L * h, z: dx / L * h }); }
      // where two pieces meet at a bend, both stop on the same line
      const bend = (a, b) => { if (!a || !b) return a || b; const x = a.x + b.x, z = a.z + b.z, l = (x * x + z * z) / (2 * h * h); return l < .5 ? null : { x: x / l, z: z / l }; };
      const lie = k => { for (let c = M.n.length - 18; c < M.n.length; c++) M.n[c] = LIE[c % 3] * k; }; // lit just like the ground, so a deck matches the road it joins
      S.forEach((s, j) => { const { i, L } = s, [ax, az, ay, bx, bz, by] = p.slice(i, i + 6), a = bend(S[j - 1], s) || s, b = bend(s, S[j + 1]) || s; M.quad([ax - a.x, ay + e, az - a.z], [ax + a.x, ay + e, az + a.z], [bx + b.x, by + e, bz + b.z], [bx - b.x, by + e, bz - b.z], top); if (flat || road) lie(1);
        for (const s of [1, -1]) { const A = [ax + a.x * s, az + a.z * s, ay], B = [bx + b.x * s, bz + b.z * s, by], q = [...A, ...B], ox = (a.x + b.x) * s / w * .5, oz = (a.z + b.z) * s / w * .5;
          // a side wall stands only where there is a drop beside it, and never across another deck
          const edge = f => { const [x, z, y] = rise(q, 0, f); return y - ground(x + ox, z + oz) < low && y - depth(x + ox, z + oz) < low || !!deckBy(x, z, -.25, (o, Y) => o.d !== d && Y > y - 1.2 && Y < y + 1); };
          const wall = (f, g, up) => { if (g - f < .001) return; const [x0, z0, y0] = rise(q, 0, f), [x1, z1, y1] = rise(q, 0, g), H = up && !thin ? .9 : e; M.quad([x0, y0 - T, z0], [x1, y1 - T, z1], [x1, y1 + H, z1], [x0, y0 + H, z0], up ? con : top); if (flat && !up) lie(s); if (up && thin) { const o = R.p.length / 3, u = at + L * f, v = at + L * g; R.p.push(x0, y0 + e, z0, x1, y1 + e, z1, x1, y1 + e + 1.1, z1, x0, y0 + e + 1.1, z0); for (let c = 0; c < 4; c++) R.n.push(a.x / h, 0, a.z / h); R.c.push(0, u, 0, 0, v, 0, 1.1, v, 0, 1.1, u, 0); R.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
          const run = (f, g) => { const N = Math.max(1, Math.round((g - f) * L / 4)); let f0 = f, was = null; for (let k = 0; k < N; k++) { const lo = edge(f + (g - f) * (k + .5) / N); if (was !== null && lo !== was) { const c = f + (g - f) * k / N; wall(f0, c, !was); f0 = c; } was = lo; } wall(f0, g, !was); };
          let f = 0; if (gap) for (let q = 0; q < gap.length; q += 3) if (gap[q] === (s < 0 ? 1 : 0)) { const u = Math.max(f, Math.min(1, (gap[q + 1] / 10 - at) / L)), v = Math.max(f, Math.min(1, (gap[q + 2] / 10 - at) / L)); if (v <= u) continue; run(f, u); wall(u, v, false); f = v; } run(f, 1); }
        M.quad([ax - a.x, ay - T, az - a.z], [bx - b.x, by - T, bz - b.z], [bx + b.x, by - T, bz + b.z], [ax + a.x, ay - T, az + a.z], pil);
        // legs. The map lists where a footbridge's can stand clear of roads and rails
        if (d.f) { for (const t of d.s || []) if (t / 10 >= at && t / 10 < at + L) { const [x, z, y] = rise(p, i, (t / 10 - at) / L), u = s.x * .85, v = s.z * .85, Y = y - T - .12; M.beam([x, depth(x, z) - 1, z], [x, Y, z], .6, pil); M.beam([x - u, Y, z - v], [x + u, Y, z + v], .45, pil); } at += L; return; }
        at += L; const wet = inRiver(ax, az), g = wet ? -1 : ground(ax, az); acc += L; if (acc > (big ? 71 : foot ? 48 : 30) && ay - g > 4.5 && n !== 'Bradfield Highway' && !(big && wet) && !(foot && cell > 2000 && ay - g > 12) && !clear?.includes(i / 3)) { acc = 0; M.box(ax, g - 1, az, foot ? 1.2 : big ? 3 : 2, ay - T - g + 1, foot ? 1.2 : Math.min(w * .6, 7), pil, Math.atan2(bx - ax, bz - az)); } });
      // footbridges that meet up in the air share a round landing
      if (thin) for (const i of [0, p.length - 3]) { const [x, z, y] = p.slice(i, i + 3), k = Math.round(x) + '_' + Math.round(z); if (ends.has(k) || y - depth(x, z) < 1 || !deckBy(x, z, 0, (o, Y) => o.d !== d && Math.abs(Y - y) < .5)) continue; ends.add(k); const c = new THREE.CylinderGeometry(h, h, T + e, 10); c.translate(x, y + (e - T) / 2, z); M.geo(c, top); } };
    for (const q of all) { if (++step % 40 === 0) yield; deck(q); }
    yield; const B = new Mesher(); dress(B, ov, city, inRiver); yield; Ms.set('dress', B); const put = (M, mat, sh) => { const q = new THREE.Mesh(M.build(), mat); q.castShadow = q.receiveShadow = sh; q.matrixAutoUpdate = false; root.add(q); }; for (const M of Ms.values()) if (M.i.length) { put(M, deckM, true); if (++step % 6 === 0) yield; } if (R.i.length) put(R, railM, false); for (const M of Ps.values()) if (M.i.length) { for (let i = 0; i < M.n.length; i += 3) { M.n[i] = LEAN[0]; M.n[i + 1] = LEAN[1]; M.n[i + 2] = LEAN[2]; } put(M, paintM, false); } }; all(addDecks(ov, 1500, bridgeDress));

  // ---------- Kangaroo Point Cliffs, along their mapped line ----------
  const cl = ov.cliffs.map(c => { const q = m(c.slice(1)); q.s = c[0]; return q; }), CT = ov.cliffTop;
  { const M = new Mesher(), a = C(0xb5705a), b = C(0xd09a72), g = C(0x7fa446), rnd = (x, z) => seedOf(x, z) - .5; for (const c of cl) for (let i = 2; i < c.length; i += 2) { const L = Math.hypot(c[i] - c[i - 2], c[i + 1] - c[i - 1]) || 1, n = Math.max(1, Math.round(L / 7)), nx = -(c[i + 1] - c[i - 1]) / L * c.s, nz = (c[i] - c[i - 2]) / L * c.s;
      const P = (f, lv) => { const x = c[i - 2] + (c[i] - c[i - 2]) * f, z = c[i - 1] + (c[i + 1] - c[i - 1]) * f, k = Math.round(f * n) % n === 0 ? .3 : 1, o = [-19, -17.5, -15.6, -14.5, -4, 14][lv] + rnd(x + lv * 7, z) * 2.4 * k * (lv < 4 ? 1 : 0), Q = [x + nx * o, z + nz * o]; return [Q[0], lv === 0 ? Math.min(3, ground(...Q)) - 1.5 : lv === 5 ? ground(...Q) - .3 : [0, 7, 13, CT + .2, CT + .1][lv], Q[1]]; };
      for (let j = 0; j < n; j++) for (let lv = 0; lv < 5; lv++) M.quad(P(j / n, lv), P((j + 1) / n, lv), P((j + 1) / n, lv + 1), P(j / n, lv + 1), lv > 2 ? g : a.clone().lerp(b, .35 + .3 * seedOf(j + i, lv))); }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }); mat.onBeforeCompile = s => { s.uniforms.uN = U.n; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uN;\n${NOISE}`).replace('#include <color_fragment>', '#include <color_fragment>\nif(vW.y<18.6){float s=vn(vec2((vW.x+vW.z)*.06,vW.y*1.1)),k=vn(vec2((vW.x-vW.z)*.9,vW.y*.22));diffuseColor.rgb*=.62+.5*s+.28*k;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.24,.07),step(.74,vn(vec2(vW.x+vW.z,vW.y)*.35))*.7);}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(.9,.35,.75),vec3(.4,.2,.9),vW.y/19.)*uN*.55*step(vW.y,18.)*(.55+.45*sin(vW.z*.12));'); };
    const q = new THREE.Mesh(M.build(), mat); q.castShadow = q.receiveShadow = true; root.add(q); }
  const cliffH = city.cliffH = (x, z) => { if (x < 780 || x > 1150 || z < 40 || z > 980) return 0; for (const c of cl) for (let i = 2; i < c.length; i += 2) { const dx = c[i] - c[i - 2], dz = c[i + 1] - c[i - 1], L = Math.hypot(dx, dz) || 1, f = ((x - c[i - 2]) * dx + (z - c[i - 1]) * dz) / L / L; if (f < -.05 || f > 1.05) continue; const d = ((x - c[i - 2]) * -dz / L + (z - c[i - 1]) * dx / L) * c.s; if (d > -14.6 && d < 8) return CT; } return 0; };

  // ---------- questions ----------
  city.deckY = (x, z) => { let s = -1e9; for (const d of dcells.get(cellOf(x, z)) || []) { const dx = d.bx - d.ax, dz = d.bz - d.az, L = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((x - d.ax) * dx + (z - d.az) * dz) / L)); if (Math.hypot(x - d.ax - dx * f, z - d.az - dz * f) < d.w) s = Math.max(s, d.ay + (d.by - d.ay) * f + .14); } return s; };
  city.surface = (x, z) => city.isWater(x, z) ? WATER : Math.max(level(x, z), cliffH(x, z), solid(x, z));
  // the highest thing to stand on at x,z that is not above y
  city.support = (x, z, y) => { let s = city.isWater(x, z) ? WATER : level(x, z); const c = cliffH(x, z); if (c > s && c <= y + 1.2) s = c; at(x, z, b => { if (b.hang && b.base > y) return; const t = topAt(b, x, z); if (t > s && t <= y + .8) s = t; else if (!b.f && b.top > s && b.top <= y + .8) s = b.top; });
    for (const d of dcells.get(cellOf(x, z)) || []) { const dx = d.bx - d.ax, dz = d.bz - d.az, L = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((x - d.ax) * dx + (z - d.az) * dz) / L)), h = d.ay + (d.by - d.ay) * f + .14; if (h > s && h <= y + 1.2 && Math.hypot(x - d.ax - dx * f, z - d.az - dz * f) < d.w) s = h; }
    if (city.ride) { const r = city.ride(x, z, y); if (r > s) s = r; }
    for (const p of city.plats) if (p.y > s && p.y <= y + .7 && Math.hypot(x - p.x, z - p.z) < p.r) s = p.y; return s; };
  // is a body with its feet at y stopped here?
  city.blocked = (x, z, y) => cliffH(x, z) > y + 1.3 || solid(x, z) > y + 1.2 || at(x, z, b => y > b.base - (b.hang || 1.2) && topAt(b, x, z) > y + .75);
  city.suburb = (x, z) => { const r = rg(x), i = Math.floor((x - r.X0) / 100), j = Math.floor((z - r.Z0) / 100), k = i < 0 || j < 0 || i >= r.SW ? -1 : r.ov.subg[j * r.SW + i]; return k >= 0 ? r.ov.sub[k] : null; };
  // the edge of the map: is x,z at least e inside it, and the nearest spot that is
  city.has = (x, z, e = 0) => { const a = x > X0 + e && x < X1 - e && z > Z0 + e && z < Z1 - e, b = RB && city.bay && x > RB.X0 - e - 1 && x < RB.X1 - e && z > RB.Z0 + e && z < RB.Z1 - e; return a || !!b; };
  city.hold = (x, z, e) => { if (city.has(x, z, e)) return [x, z]; const c = (R, x0) => [Math.min(Math.max(x, x0), R.X1 - e), Math.min(Math.max(z, R.Z0 + e), R.Z1 - e)], a = c(RA, X0 + e); if (!RB || !city.bay) return a; const b = c(RB, RB.X0 - e); return Math.hypot(a[0] - x, a[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? a : b; };

  // ---------- one tile up close, built a little per frame ----------
  const poolFence = fenceMat();
  function* make(t, d) { const ox = t.x * 1000, oz = t.z * 1000, W = q => { const o = new Array(q.length); for (let i = 0; i < q.length; i += 2) { o[i] = q[i] / 10 + ox; o[i + 1] = q[i + 1] / 10 + oz; } return o; }; t.near = new THREE.Group(); t.cells = new Map(); let work = 0;
    const P = [], N = [], K = [], A = [], I = [], o = [0, 0, 0], V = (x, y, z, c, a) => { P.push(x, y, z); nrm(x, z, o); N.push(o[0], o[1], o[2]); K.push(c.r, c.g, c.b); A.push(a); return A.length - 1; };
    if (d.y) d.g.yard = d.y;
    // a footpath's corners that touch the road are its kerb. If the far side is somebody's yard or a park, it is a grass verge with a path down it
    const kerb = new Set(), soft = new Set(), pt = (x, z) => x * 20011 + z, each = (s, f) => { let i = 0, x = 0, z = 0; while (i < s.length) for (let n = s[i++]; n--;) f(x += s[i++], z += s[i++]); }; if (d.g.road) each(d.g.road, (x, z) => kerb.add(pt(x, z))); yield; for (const k of ['resid', 'green', 'wood', 'pitch']) if (d.g[k]) each(d.g[k], (x, z) => soft.add(pt(x, z))); for (const [u, , s] of d.use || []) if (u === 3 || u === 4) each(s, (x, z) => soft.add(pt(x, z))); yield;
    const vote = new Map(), here = (x, z) => (x >> 8) * 64 + (z >> 8); if (d.g.walk) each(d.g.walk, (x, z) => { const h = pt(x, z); if (kerb.has(h)) return; const k = here(x, z); vote.set(k, (vote.get(k) || 0) + (soft.has(h) ? 1 : -1)); }); yield;
    for (const [k, s, u, q] of [...Object.entries(d.g), ...(d.use || []).map(u => ['use', u[2], u[0], u[1]])]) { const a0 = CLS.indexOf(k), c = u === undefined ? CCOL[a0] : USEC[u], a = u !== undefined ? code(30 + u, q) : a0 > 11 ? a0 + 2 : a0, path = k === 'walk'; let i = 0, x = 0, z = 0; while (i < s.length) { const n = s[i++], r = [], b = A.length; let way = [0, 0], on = 0, sx = 0, sz = 0; for (let j = 0; j < n; j++) { x += s[i++]; z += s[i++]; const wx = x / 10 + ox, wz = z / 10 + oz; r.push(new THREE.Vector2(wx, wz)); V(wx, ground(wx, wz), wz, c, a); if (path) { const h = pt(x, z), t = kerb.has(h); K[K.length - 3] = t ? 0 : 1; if (t) on++; sx += x; sz += z; } }
        if (path) { let L = 0; for (let j = 0; j < n; j++) { const p = r[j], w = r[(j + 1) % n], X = w.x - p.x, Z = w.y - p.y, l = Math.hypot(X, Z) * (K[(b + j) * 3] === K[(b + (j + 1) % n) * 3] ? 4 : 1); if (l > L) { L = l; way = [X, Z]; } } const q = ((Math.round(Math.atan2(way[1], way[0]) / Math.PI * 32) % 32) + 32) % 32, v = code(on && vote.get(here(sx / n, sz / n)) > 0 ? VERGE : PATH, q); for (let j = 0; j < n; j++) { A[b + j] = v; if (!on) K[(b + j) * 3] = .5; } }
        if (n === 3) I.push(b, b + 1, b + 2); else { let cv = true; for (let j = 0; j < n && cv; j++) { const p = r[j], q = r[(j + 1) % n], w = r[(j + 2) % n]; if ((q.x - p.x) * (w.y - q.y) - (q.y - p.y) * (w.x - q.x) < -.01) cv = false; } if (cv) for (let j = 2; j < n; j++) I.push(b, b + j - 1, b + j); else for (const f of THREE.ShapeUtils.triangulateShape(r, [])) I.push(b + f[0], b + f[1], b + f[2]); }
        if ((work += n) > 1500) { work = 0; yield; } } }
    { const c = CCOL[2], e = 1000 / NC; for (let i = 0; i < NC; i++) for (const [ax, az, bx, bz] of [[i, 0, i + 1, 0], [i, NC, i + 1, NC], [0, i, 0, i + 1], [NC, i, NC, i + 1]]) { const x = ox + ax * e, z = oz + az * e, X = ox + bx * e, Z = oz + bz * e; if (inRiver(x, z) || inRiver(X, Z)) continue; const a = V(x, ground(x, z), z, c, 2), b = V(X, ground(X, Z), Z, c, 2), u = V(X, ground(X, Z) - 7, Z, c, 2), w = V(x, ground(x, z) - 7, z, c, 2); I.push(a, b, u, a, u, w); } }
    t.pcells = new Map(); if (d.pool) { const G = { P, N, K, A, I }, F = new Mesher(); const pools = readPools(d.pool, ox, oz, ground); city.linkPools?.(pools); for (const o of pools) { city.tidy?.(o); layPool(o, G, F, ground); file(t.pcells, o); if ((work += 60) > 900) { work = 0; yield; } } const q = new THREE.Mesh(F.build(), poolFence); q.receiveShadow = true; q.matrixAutoUpdate = false; t.near.add(q); t.fence = q; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); g.computeBoundingSphere(); const q = new THREE.Mesh(g, gmat); q.receiveShadow = true; q.matrixAutoUpdate = false; t.near.add(q); yield;
    const ch = new Map(); let n = 0; t.blds = []; for (const b of d.bld) { if (b.k === 5 && t.k === '-2_-1' || /Clock Tower|^The Old Windmill$|^Nepalese Pagoda$/.test(b.n || '')) continue; const p = W(b.p), qh = (b.q || []).map(W), h = b.h / 10, base = b.b / 10, gr = b.g / 10, rec = { p, q: qh.length ? qh : null, h, top: gr + h, base, k: b.k, n: b.n, roof: roofOf(p, h, b.k, qh) }; rec.kit = kitOf(p, h, b.k, qh, rec.roof); const top = city.gone?.(t.k, b); file(top ? new Map() : t.cells, rec); t.blds.push(rec); if (top) { rec.top = top; rec.kit = null; continue; } /* drawn in landmarks-a.js */ const ck = (p[0] - ox > 500 ? 1 : 0) + (p[1] - oz > 500 ? 2 : 0); (ch.get(ck) || ch.set(ck, new Walls()).get(ck)).add(p, h, b.k, base, gr, qh, rec.kit); if (++n % 14 === 0) yield; }
    for (const w of ch.values()) { t.near.add(w.mesh(bmat)); yield; }
    // whoever is parked in the car parks. Each is solid, so a bird can stand on the roof
    t.still = []; for (const [u, q, s] of d.use || []) if (u === 0) { const P = []; let i = 0, x = 0, z = 0; while (i < s.length) { const p = []; for (let n = s[i++]; n--;) p.push((x += s[i++]) / 10 + ox, (z += s[i++]) / 10 + oz); P.push(p); } const clear = (x, z) => { for (const b of t.cells.get(cellOf(x, z)) || []) if (x > b.bb[0] - 3 && x < b.bb[1] + 3 && z > b.bb[2] - 3 && z < b.bb[3] + 3 && [[0, 0], [2, 2], [2, -2], [-2, 2], [-2, -2]].some(([e, f]) => pip(b.p, x + e, z + f))) return false; return city.has(x, z) && !deckBy(x, z, 3, (s, y) => y - ground(x, z) < 4) && !pool(x, z) && !city.isWater(x, z); }; for (const c of yield* parked(P, q, ground, clear)) { t.still.push(c); } } for (const c of t.still) { file(t.cells, { p: c.p, top: c.y + 1.42, base: c.y - .5 }); delete c.p; } yield;
    { const M = new Mesher(), w = C(0xffffff), L = d.lines; for (const l of L) { l.p = m(l.p); if (l.b || !l.c || l.w < 60) continue; const p = l.p; let len = 0, a = 0; for (let i = 2; i < p.length; i += 2) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); for (let i = 2; i < p.length; i += 2) { const S = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) || 1, ux = (p[i] - p[i - 2]) / S, uz = (p[i + 1] - p[i - 1]) / S; for (let s = Math.ceil(a / 9) * 9 - a; s < S; s += 9) if ((l.jn & 1 || a + s > 11) && (a + s < len - (l.jn & 2 ? 3 : 11))) { const x = p[i - 2] + ux * s, z = p[i - 1] + uz * s, e = -uz * .07, f = ux * .07, y0 = ground(x, z) + .05, y1 = ground(x + ux * 3, z + uz * 3) + .05; M.quad([x + e, y0, z + f], [x + ux * 3 + e, y1, z + uz * 3 + f], [x + ux * 3 - e, y1, z + uz * 3 - f], [x - e, y0, z - f], w); } a += S; } }
      const N2 = M.n; for (let i = 0; i < N2.length; i += 3) { N2[i] = LEAN[0]; N2[i + 1] = LEAN[1]; N2[i + 2] = LEAN[2]; } if (M.i.length) { const q = new THREE.Mesh(M.build(), paintM); q.receiveShadow = true; q.matrixAutoUpdate = false; t.near.add(q); } }
    t.data = d; }
  const reindex = () => { for (const [to, from] of [[cells, 'cells'], [pcells, 'pcells']]) { to.clear(); for (const t of city.tiles.values()) if (t.state === 3) for (const [k, l] of t[from]) { const c = to.get(k); if (c) c.push(...l); else to.set(k, l.slice()); } } };
  const gap = (t, x, z) => Math.hypot(Math.max(t.x * 1000 - x, 0, x - t.x * 1000 - 1000), Math.max(t.z * 1000 - z, 0, z - t.z * 1000 - 1000));
  let job = null; city.onTiles = () => {}; city.R = 900;
  city.update = (x, z, ms = 5) => { const T = [...city.tiles.values()]; let ch = false; for (const t of T) { const d = gap(t, x, z), sky = t.far.children?.[1]; if (t.fence) t.fence.visible = d < 280; if (sky) sky.visible = x < 7000 || d < 10800; /* from the bay the tall towers are deep in the haze */ if (t.state === 3 && d > city.R + 500) { root.remove(t.near); t.near.traverse(o => o.geometry && o.geometry.dispose()); t.near = t.cells = t.pcells = t.fence = t.data = t.blds = null; t.far.visible = true; t.state = 0; ch = true; } else if (t.state === 0 && d < city.R && !(t.wait > performance.now())) { t.state = 1; getTile(t.k).then(d => { t.raw = d; t.state = 2; }, () => { t.state = 0; t.wait = performance.now() + 4000; }); } }
    const t0 = performance.now(); while (laying && performance.now() - t0 < ms) if (laying.g.next().done) { laying.done(); laying = null; } while (performance.now() - t0 < ms) { if (!job) { const r = T.filter(t => t.state === 2).sort((a, b) => gap(a, x, z) - gap(b, x, z))[0]; if (!r) break; job = { t: r, g: make(r, r.raw) }; r.raw = null; } if (job.g.next().done) { job.t.state = 3; job.t.far.visible = false; root.add(job.t.near); job = null; ch = true; } } if (ch) { reindex(); city.layFar?.(); city.onTiles(T.filter(t => t.state === 3)); } };
  city.pending = (x, z, r = 350) => [...city.tiles.values()].filter(t => t.state !== 3 && gap(t, x, z) < r).length + (x > X1 && !city.bay ? 1 : 0);
  // the bay arrives while you play, so it is laid a little per frame. From far off it is one mesh, less whichever tiles are up close.
  let laying = null; const lay = function* (o, dress) { const R = piece(o); yield; RB = R; yield; city.pieces.push(R); const keys = Object.keys(o.far), P = [], N = [], K = [], A = [], on = keys.map(() => true), e = [0, 0, 0]; let stale = false;
    for (const [n, k] of keys.entries()) { const [tx, tz] = k.split('_').map(Number), f = o.far[k]; for (let i = 0; i < 17; i++) for (let j = 0; j < 17; j++) { const x = tx * 1000 + j * 62.5, z = tz * 1000 + i * 62.5, c = f[i * 17 + j]; P.push(x, c ? ground(x, z) : -5, z); nrm(x, z, e); N.push(...e); K.push(FC[c].r, FC[c].g, FC[c].b); A.push(c === 5 ? 13 : 12); } if (n % 6 === 5) yield; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(A, 1)); const I = new Uint32Array(keys.length * 1536); g.setIndex(new THREE.BufferAttribute(I, 1));
    const index = city.layFar = () => { if (!stale) return; stale = false; let w = 0; on.forEach((v, n) => { if (v) for (let i = 1; i < 17; i++) for (let j = 1; j < 17; j++) { const q = n * 289 + i * 17 + j; I[w++] = q; I[w++] = q - 1; I[w++] = q - 17; I[w++] = q - 1; I[w++] = q - 18; I[w++] = q - 17; } }); g.setDrawRange(0, w); g.index.needsUpdate = true; }; stale = true; index(); g.computeBoundingSphere(); const q = new THREE.Mesh(g, gmat); q.matrixAutoUpdate = false; root.add(q); city.hollow(R); yield;
    yield* banks(R); yield; yield* addDecks(o, 3000, dress); yield; for (const [n, k] of keys.entries()) { const [x, z] = k.split('_').map(Number); city.tiles.set(k, { k, x, z, far: { set visible(v) { if (on[n] !== v) { on[n] = v; stale = true; } } }, state: 0 }); } city.bay = true; };
  city.join = (o, dress) => new Promise(done => { laying = { g: lay(o, dress), done }; }); city.cat = m(ov.cat); return city;
}

// ---------- what makes each bridge itself ----------
function bridgeDress(M, data, city, inRiver) {
  const steel = C(0x8d979e), lights = city.lights;
  // Story Bridge: the big cantilever truss, over the wet part of the Bradfield Highway
  const main = data.decks.filter(d => d.n === 'Bradfield Highway').map(d => m(d.p)).map(p => { let w = 0; for (let i = 0; i < p.length; i += 3) if (inRiver(p[i], p[i + 1])) w++; return [w, p]; }).sort((a, b) => b[0] - a[0]).slice(0, 2).map(q => q[1]);
  if (main.length) {
    const p = main[0], q = main[1] || p, at = (P, f) => { const n = P.length / 3 - 1, i = Math.min(n - 1, Math.floor(f * n)), t = f * n - i; return [0, 1, 2].map(k => P[i * 3 + k] + (P[i * 3 + 3 + k] - P[i * 3 + k]) * t); };
    const same = Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(p[0] - q[q.length - 3], p[1] - q[q.length - 2]);
    const mid = f => { const a = at(p, f), b = at(q, same ? f : 1 - f); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };
    let f0 = 1, f1 = 0; for (let f = 0; f <= 1; f += .01) { const a = mid(f); if (inRiver(a[0], a[1])) { f0 = Math.min(f0, f); f1 = Math.max(f1, f); } }
    const A = mid(f0), B = mid(f1), L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, W = 13, Y = Math.max(A[2], B[2], 27);
    city.landmarks.story = { x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, y: Y, ux, uz, L, top: Y + 45 };
    const S = -92, E = L + 92, top = s => { const g = (a, h, w) => h * Math.max(0, 1 - Math.abs(s - a) / w) ** 1.25; return s < 0 ? 4 + g(0, 41, 92) : s > L ? 4 + g(L, 41, 92) : 11 + Math.max(g(0, 34, L * .42), g(L, 34, L * .42)); };
    const pt = (s, y, o) => [A[0] + ux * s - uz * o, y, A[1] + uz * s + ux * o], n = Math.round((E - S) / 13), st = (E - S) / n;
    for (const o of [-W, W]) for (let i = 0; i < n; i++) { const a = S + i * st, b = a + st, ya = Y + top(a), yb = Y + top(b), up = i % 2 === 0;
      M.beam(pt(a, ya, o), pt(b, yb, o), 1.5, steel); M.beam(pt(a, Y - 1, o), pt(b, Y - 1, o), 1.4, steel); M.beam(pt(a, Y - 1, o), pt(a, ya, o), .9, steel); M.beam(up ? pt(a, Y - 1, o) : pt(a, ya, o), up ? pt(b, yb, o) : pt(b, Y - 1, o), .8, steel);
      if (top(a) > 9 && o > 0) { M.beam(pt(a, ya, -W), pt(a, ya, W), .8, steel); if (top(b) > 9) M.beam(pt(a, ya, -W), pt(b, yb, W), .5, steel); }
      for (let k = 0; k < 2; k++) lights.push([...pt(a + st * k / 2, ya + (yb - ya) * k / 2 + 1, o), 0]); }
    for (const s of [0, L]) for (const o of [-W, W]) { M.beam(pt(s, Y - 1, o), pt(s, Y + top(s) + 3, o), 2.6, steel); M.beam(pt(s, WATER - 1, o), pt(s, Y - 1, o), 5, C(0xc8bba8), 6); }
    for (const s of [S, E]) for (const o of [-W, W]) M.beam(pt(s, city.ground(pt(s, 0, o)[0], pt(s, 0, o)[2]) - 2, o), pt(s, Y, o), 3.4, C(0xc8bba8), 6);
    for (let i = 0; i < n; i += 1) { const a = S + i * st; M.beam(pt(a, Y - 1.2, -W), pt(a, Y - 1.2, W), 1, steel); }
    city.addPlat({ get x() { return pt(0, 0, W)[0]; }, get z() { return pt(0, 0, W)[2]; }, r: 2.6, y: Y + top(0) + 3 });
    city.landmarks.storyTop = { x: pt(0, 0, W)[0], z: pt(0, 0, W)[2], y: Y + top(0) + 3 };
  }
  // Merivale: a pair of steel arches over the tracks
  const mv = data.decks.filter(d => d.n === 'Merivale Bridge').map(d => m(d.p));
  if (mv.length > 1) { const a = mv[0], b = mv[1]; for (const p of [a, b]) { const N = p.length - 3, y = p[2]; let pr; for (let i = 0; i <= 16; i++) { const f = i / 16, q = [p[0] + (p[N] - p[0]) * f, y + 20 * (1 - (2 * f - 1) ** 2), p[1] + (p[N + 1] - p[1]) * f]; if (pr) M.beam(pr, q, 1.6, C(0xd8d2c4), 6); if (i % 2 && i) M.beam(q, [q[0], y, q[2]], .25, steel, 3); pr = q; } } }
  const foot = n => { const d = data.foot.find(f => f.n.startsWith(n)); return d && { p: m(d.p), w: d.w / 10 }; };
  // Kurilpa: masts and cables at every angle
  const ku = foot('Kurilpa'); if (ku) { const n = ku.p.length / 3, wh = C(0xf2efe8); for (let i = 5; i < n - 5; i += 4) for (const s of [1, -1]) { const x = ku.p[i * 3], z = ku.p[i * 3 + 1], y = ku.p[i * 3 + 2], j = Math.min(n - 1, i + 1), dx = ku.p[j * 3] - x, dz = ku.p[j * 3 + 1] - z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, k = ((i * 7 + (s > 0 ? 3 : 0)) % 5 - 2) * 2.2;
    const b = [x + nx * s * ku.w * .5, y, z + nz * s * ku.w * .5], t = [b[0] + nx * s * 4 + dx / L * k, y + 15 + (i % 3) * 3, b[2] + nz * s * 4 + dz / L * k]; if (city.roof(b[0], b[2], y) || city.roof(t[0], t[2], y)) continue; M.beam(b, t, .55, wh, 6); for (const o of [-14, 14, -26, 26]) if (![.35, .6, .8, 1].some(f => city.roof(t[0] + (x + dx / L * o - t[0]) * f, t[2] + (z + dz / L * o - t[2]) * f, y))) M.beam(t, [x + dx / L * o + nx * s * ku.w * .5, y + .6, z + dz / L * o + nz * s * ku.w * .5], .1, wh, 3); lights.push([...t, 1]); } }
  // Goodwill: one sloping arch; Kangaroo Point: a tall mast with stays
  const gw = foot('Goodwill'); if (gw) { const n = gw.p.length / 3; let a = -1, b = 0; for (let i = 0; i < n; i++) if (inRiver(gw.p[i * 3], gw.p[i * 3 + 1])) { if (a < 0) a = i; b = i; } const c = a + Math.round((b - a) * .28), e = a + Math.round((b - a) * .78), A = [0, 1, 2].map(k => gw.p[c * 3 + k]), B = [0, 1, 2].map(k => gw.p[e * 3 + k]); let pr; for (let i = 0; i <= 14; i++) { const f = i / 14, y = A[2] + 17 * (1 - (2 * f - 1) ** 2), q = [A[0] + (B[0] - A[0]) * f + 3, y, A[1] + (B[1] - A[1]) * f]; if (pr) M.beam(pr, q, 1.1, C(0xe9e4da), 6); if (i && i < 14) M.beam(q, [q[0] - 2, A[2], q[2]], .16, steel, 3); pr = q; } }
  const kp = foot('Kangaroo'); if (kp) { const n = kp.p.length / 3; let i = 0; while (i < n - 1 && !inRiver(kp.p[i * 3], kp.p[i * 3 + 1])) i++; i = Math.min(n - 1, i + 6); const x = kp.p[i * 3], z = kp.p[i * 3 + 1], y = kp.p[i * 3 + 2], t = [x, 78, z], wh = C(0xece8df); M.beam([x, WATER, z], t, 2.2, wh, 6); lights.push([...t, 1]); for (let k = -11; k <= 16; k += 2) { const j = i + k; if (k && j >= 0 && j < n) M.beam([t[0], 74 - Math.abs(k), t[2]], [kp.p[j * 3], kp.p[j * 3 + 2] + .5, kp.p[j * 3 + 1]], .16, wh, 3); } city.landmarks.kpMast = { x, z, y: 78 }; }
  // William Jolly: three concrete arches under the road
  const wj = data.decks.filter(d => d.n === 'William Jolly Bridge').map(d => m(d.p)).sort((a, b) => b.length - a.length)[0];
  if (wj) { const N = wj.length - 3, c = C(0xd9b98f); for (let s = 0; s < 3; s++) for (const o of [-7, 7]) { let pr; const L = Math.hypot(wj[N] - wj[0], wj[N + 1] - wj[1]), nx = -(wj[N + 1] - wj[1]) / L * o, nz = (wj[N] - wj[0]) / L * o; for (let i = 0; i <= 10; i++) { const f = (s + i / 10) / 3, q = [wj[0] + (wj[N] - wj[0]) * f + nx, WATER + 11 * (1 - (i / 5 - 1) ** 2), wj[1] + (wj[N + 1] - wj[1]) * f + nz]; if (pr) M.beam(pr, q, 1.8, c, 4); pr = q; } } }
}
