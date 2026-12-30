// What the ground and the flat roofs are made of. Every piece of ground on the map has a use (car park, back lane, factory yard, long grass),
// and each is painted here in the shader. A piece also knows which way its block runs, so lines and joints sit square with the street.
import * as THREE from 'three';
const C = h => new THREE.Color(h), D = Math.PI / 64;

// ---- the uses, in the order the map numbers them ----
export const USE = ['lot', 'court', 'works', 'lawn', 'scrub', 'apron', 'dirt', 'school', 'runway'], USEC = [0x7c8794, 0xb3bcc4, 0x9aa4ae, 0x7f9f4c, 0x9c9a55, 0xb9bfc4, 0xa8764e, 0x76828e, 0x5b636c].map(C);
export const PATH = 39, VERGE = 40;
// a kind number with a direction folded into its fraction. n is how many steps of direction there are in all
export const code = (k, q) => k + (q / 32) * .9 - .45;
export const FLATS = [[0xe4eaee, 0xc4d0d8, 0xa6b4be, 0xdde2e2, 0x8796a2, 0xb4c6d2, 0x93a69c], [0xc0c9d0, 0xaab5be, 0xd4dadd, 0x98a4ae, 0xb9c4c4]].map(a => a.map(C));

// p is where on the ground, k the kind, c the plain colour. near and mid fade the fine marks out before they can shimmer
export const GROUND = `vec3 lawn(vec2 p,float n2,float near){float d=smoothstep(.52,.78,vn(p*.045)*.6+vn(p*.4)*.4);vec3 c=mix(vec3(.19,.33,.045),vec3(.40,.36,.14),d*.7);c*=.84+.22*n2+.1*vn(p*.02);c*=1.+near*.30*(vn(p*vec2(9.,13.))-.5);return mix(c,vec3(.25,.16,.09),near*.5*smoothstep(.74,.86,vn(p*.5+19.)));}
vec3 ground2(float v,vec2 p,vec3 c,vec3 raw,float dist,float near,float mid){
  float k=floor(v+.5),q=floor((v-k+.45)/.9*32.+.5),a=q*${D.toFixed(8)}*(k>38.5?2.:1.),ca=cos(a),sa=sin(a);vec2 r=vec2(p.x*ca+p.y*sa,p.y*ca-p.x*sa);
  float w=clamp(dist*.0016,.03,1.2),n1=vn(p*.11),n2=vn(p*.9),n3=vn(p*6.),fine=near*(h21(floor(p*13.))-.5);
#define LN(d,h) (smoothstep(h+w,h,abs(d))*min(1.,h*2.2/w))
  if(k<30.5){c*=.62+.24*n1+.12*n2+.16*fine;vec2 b=vec2(r.x/2.6,mod(r.y,17.2));float isl=step(mod(floor(b.x/9.)+floor(r.y/17.2)*2.,3.),.5),bx=fract(b.x)*2.6,row=b.y<10.8?1.:0.,cell=mod(floor(b.x),9.);
    float bed=row*isl*step(cell,.5)*smoothstep(0.,w,min(min(b.y,10.8-b.y),min(bx,2.6-bx))-.12);
    float ln=max(row*LN(bx-1.3-1.3*sign(bx-1.3),.05),LN(b.y-5.4,.05)*row);c=mix(c,vec3(.62,.63,.62),ln*.8*mid*(.55+.45*n2));
    c*=1.-.35*mid*row*smoothstep(.75,.2,length(vec2(bx-1.3,(abs(b.y-5.4)-2.6)*.6)))*smoothstep(.3,.7,vn(floor(r/vec2(2.6,5.4))*7.3));
    float ar=(1.-row)*mid*step(.72,h21(vec2(floor(r.x/16.),floor(r.y/17.2)+5.)));vec2 e=vec2(mod(r.x,16.)-8.,b.y-14.);c=mix(c,vec3(.6),ar*max(step(abs(e.y),.09)*step(abs(e.x),1.1),step(0.,e.x-1.)*step(abs(e.y),(1.9-e.x)*.45)*step(e.x,1.9))*.75);
    c=mix(c,mix(vec3(.11,.07,.035),vec3(.10,.20,.03),smoothstep(.35,.6,n3)),bed);c=mix(c,vec3(.52,.52,.5),row*isl*step(cell,.5)*(1.-bed));return c;}
  if(k<31.5){vec2 g=floor(r/vec2(27.,19.)),l=fract(r/vec2(27.,19.))*vec2(27.,19.);float t=h21(g+3.7);
    if(t<.30){c=c*(.40+.14*n1+.08*n2)*(1.+.2*fine);float tr=vn(vec2(r.x*.05,r.y*2.2));c*=1.-.22*smoothstep(.55,.85,tr);float py=l.y-3.;c=mix(c,vec3(.55,.40,.08),mid*step(t,.12)*LN(py,.06)*.7);}
    else if(t<.37){vec2 b=vec2(r.x/.42,r.y/.21);b.x+=.5*mod(floor(b.y),2.);c=mix(vec3(.30,.185,.15),vec3(.38,.25,.20),h21(floor(b))*near+.5*(1.-near))*(.85+.3*n1);vec2 e=abs(fract(b)-.5);c*=1.-.25*near*step(.43,max(e.x,e.y));}
    else{vec2 s=r/3.1;float j=max(LN((fract(s.x)-.5)*3.1-1.55*sign(fract(s.x)-.5),.03),LN((fract(s.y)-.5)*3.1-1.55*sign(fract(s.y)-.5),.03));c*=.80+.16*n1+.12*mix(.5,h21(floor(s)),mid)+.1*fine;c*=1.-.4*mid*j;}
    c*=1.-.28*smoothstep(.62,.9,vn(p*.23+7.));
    float bd=step(.80,h21(g+11.3))*step(2.,l.x)*step(l.x,24.)*step(8.,l.y)*step(l.y,10.4);float in2=bd*smoothstep(0.,w,min(min(l.x-2.2,23.8-l.x),min(l.y-8.2,10.2-l.y)));c=mix(c,vec3(.50,.50,.48),bd*mid);c=mix(c,mix(vec3(.09,.055,.03),vec3(.07,.19,.03),smoothstep(.3,.55,vn(p*1.7))),in2);return c;}
  if(k<32.5){vec2 g=floor(r/31.),l=r-g*31.;float t=h21(g+1.9);c*=(t<.5?.74:1.)*(.80+.26*n1+.12*n2);vec2 s=r/6.2;float j=max(LN((fract(s.x)-.5)*6.2-3.1*sign(fract(s.x)-.5),.04),LN((fract(s.y)-.5)*6.2-3.1*sign(fract(s.y)-.5),.04));c*=1.-.35*j*mid*step(.55,t);
    float tm=smoothstep(.68,.9,vn(vec2(r.x*.04+n1*2.,r.y*1.4)))+smoothstep(.72,.92,vn(vec2(r.x*1.3,r.y*.05+n1*2.)));c*=1.-.16*tm;c*=1.-.2*smoothstep(.66,.86,vn(p*.31+3.))*(.5+.5*n2);
    float hz=step(.86,h21(g+7.1))*step(4.,l.x)*step(l.x,14.)*step(4.,l.y)*step(l.y,9.);float st=smoothstep(-.12,.12,abs(fract((l.x+l.y)*.5)-.5)-.25);c=mix(c,vec3(.55,.40,.05),hz*mid*.75*max(st*.8,1.-step(4.15,l.x)*step(l.x,13.85)*step(4.15,l.y)*step(l.y,8.85)));
    c=mix(c,vec3(.17,.19,.07),near*.6*j*smoothstep(.5,.75,n2));return c*(1.+.16*fine);}
  if(k<33.5)return lawn(p,n2,near);
  if(k<34.5){float d=vn(p*.018)*.5+vn(p*.13)*.5,t=vn(p*1.6);c=mix(vec3(.15,.25,.045),vec3(.40,.37,.13),smoothstep(.42,.74,d)*.8);c=mix(c,vec3(.075,.12,.03),smoothstep(.62,.8,vn(p*.5+5.))*.75*mix(.6,step(.42,t),near));c*=.76+.36*t;c*=1.+.5*near*(vn(p*vec2(7.,11.))-.5);c=mix(c,vec3(.30,.20,.11),.5*smoothstep(.84,.94,vn(p*.09+31.)));return c;}
  if(k<35.5){vec2 s=r/7.5;float j=max(LN((fract(s.x)-.5)*7.5-3.75*sign(fract(s.x)-.5),.05),LN((fract(s.y)-.5)*7.5-3.75*sign(fract(s.y)-.5),.05));c*=.86+.12*n1+.08*h21(floor(s));return c*(1.-.3*j*mid);}
  if(k<36.5){c*=.72+.4*n1+.16*n2;float tr=smoothstep(.6,.8,vn(vec2(r.x*.06+n1,r.y*1.6)));c*=1.-.25*tr;float pd=smoothstep(.70,.76,vn(p*.12+13.));c=mix(c,vec3(.23,.17,.12),pd);return c*(1.+.35*near*(vn(p*4.)-.5));}
  if(k<37.5){c*=.66+.22*n1+.1*n2+.14*fine;vec2 g=floor(r/13.),l=r-g*13.-6.5;float t=h21(g+2.3);if(t<.34){vec3 pc=t<.12?vec3(.62,.62,.58):t<.23?vec3(.62,.47,.06):vec3(.10,.28,.46);float s=max(abs(l.x),abs(l.y)),o=max(LN(s-2.4,.05),step(s,2.4)*max(LN(l.x,.05),LN(l.y,.05)));c=mix(c,pc,o*.85*mid);}
    c=mix(c,vec3(.15,.23,.05),smoothstep(.80,.9,vn(p*.06+41.)));return c;}
  if(k<38.5){c*=.8+.25*vn(vec2(r.x*.02,r.y*.8));return c;}
  // the footpath. raw.r says how far across it is, from the kerb to the fence
  float t=raw.r,jn=LN((fract(r.x/1.5)-.5)*1.5-.75*sign(fract(r.x/1.5)-.5),.015),kb=smoothstep(.085+w*.12,.085,t);vec3 con=vec3(.47,.50,.53)*(.84+.14*n1+.12*n2+.10*mix(.5,h21(vec2(floor(r.x/1.5),3.)),near)+.1*fine);
  if(k<39.5){float j2=LN(fract(t*2.)-.5,.012);c=con*(1.-.35*mid*max(jn,j2*.7));c*=1.-.2*smoothstep(.7,.9,vn(p*.5+9.));}
  else{vec3 gr=lawn(p,n2,near);float e=.03*(n2-.5)*near,pa=smoothstep(.40-w*.2,.40+w*.2,t+e)*smoothstep(.76+w*.2,.76-w*.2,t+e);c=mix(gr,con*(1.-.4*mid*jn),pa);}
  c=mix(c,vec3(.56,.57,.56)*(.86+.16*n2),kb);return c;}`;

// ---- flat roofs. u is the way the building runs, with 64 added for a big one. s is its own number and h how tall it is ----
export const ROOF = `vec3 flatRoof(vec3 c,vec2 p,float u,float s,float h,float dist){
  float big=step(63.5,u),a=(u-64.*big)*${D.toFixed(8)},ca=cos(a),sa=sin(a),near=1.-smoothstep(30.,110.,dist),mid=1.-smoothstep(160.,520.,dist),w=clamp(dist*.0016,.02,1.2),n1=vn(p*.12+s*40.),n2=vn(p*.8);vec2 r=vec2(p.x*ca+p.y*sa,p.y*ca-p.x*sa);if(fract(s*7.)>.5)r=r.yx;
#define LR(d,q) (smoothstep(q+w,q,abs(d))*min(1.,q*2.2/w))
  // over a big shed the roof changes from one part to the next. Some of it is where the shoppers park
  vec2 pg=floor(r/vec2(44.4,38.4));float part=h21(pg+s*70.);
  if(big>.5&&h<15.&&h>7.&&part>.80){c=vec3(.36,.42,.49)*(.82+.2*n1+.08*n2);float by=mod(r.y,17.2),row=step(by,10.8);c*=1.-.3*mid*LR((fract(r.x/8.)-.5)*8.,.03);return mix(c,vec3(.66,.67,.66),mid*.8*row*max(LR((fract(r.x/2.6)-.5)*2.6,.05),LR(by-5.4,.05)));}
  if(h<15.){ // a tin deck: ribs, laps where the sheets meet, and rows of clear sheet that let the light in
    c*=1.+big*(part-.4)*.34;
    c*=.86+.10*n1+.08*n2;c*=1.-.16*near*smoothstep(.5,.95,abs(fract(r.x/.41)-.5)*2.);float bay=floor(r.y/9.6);c*=1.-.2*mid*LR((fract(r.y/9.6)-.5)*9.6,.05);c*=.95+.1*h21(vec2(bay,s*31.));
    float sk=big*step(.42,fract(part*9.))*step(abs((fract(r.x/7.4)-.5)*7.4),.42)*smoothstep(3.6,3.4,abs((fract(r.y/9.6+.5)-.5)*9.6));c=mix(c,vec3(.62,.72,.74),sk*.8*mid);
    float ru=smoothstep(.55,.85,vn(vec2(r.x*.7,r.y*.10+s*60.)))*step(.45,fract(s*13.));c=mix(c,vec3(.27,.13,.07),ru*.28);return c;}
  // a concrete roof: sheets of waterproofing, old puddles, a path of pavers
  c*=vec3(.95,1.02,1.12)*(.88+.12*n1+.08*n2);vec2 g=vec2(r.x/1.1,r.y/8.4);c*=1.-.14*near*LR((fract(g.x)-.5)*1.1,.02);c*=1.-.16*mid*LR((fract(g.y)-.5)*8.4,.04);float pd=smoothstep(.60,.72,vn(p*.17+s*90.));c*=1.-.13*pd;c=mix(c,vec3(.55,.54,.48),.12*pd*(1.-smoothstep(.72,.8,vn(p*.17+s*90.))));
  float pt=LR((fract(r.x/17.+s)-.5)*17.,.55);vec2 e=abs(fract(r/.6)-.5);c=mix(c,vec3(.60,.60,.57)*(1.-.25*near*step(.45,max(e.x,e.y))),pt*mid);return c;}
// the machines on it: a fan behind a grille on top, slats down the sides
vec3 plant(vec3 c,float u,float v,float ny,float dist,float t){float f=1.-smoothstep(40.,130.,dist);if(v>7.5){v-=8.;vec2 e=abs(fract(vec2(u*6.,v*4.))-.5);vec3 b=vec3(.018,.03,.075);return mix(b*1.5,mix(b,vec3(.30,.33,.36),step(.46,max(e.x,e.y))),f);}
  if(ny>.6){vec2 q=vec2(u,v)-.5;float r=length(q),a=atan(q.y,q.x);float d=smoothstep(.40,.38,r);return mix(c,mix(vec3(.05),vec3(.15),step(.5,fract(a*.796+t*1.6))*step(.09,r))*(1.+.8*step(.86,fract(r*18.))),d*f);}
  return c*(1.-.45*f*step(.5,fract(v*9.))*step(abs(u-.5),.42)*step(abs(v-.5),.36));}`;

// ---- which way a building runs, in 32 steps of 90 degrees ----
export function runs(p) { let L = 0, a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], l = dx * dx + dz * dz; if (l > L) { L = l; a = Math.atan2(dz, dx); } } return ((Math.round(a / D) % 32) + 32) % 32; }
const frac = v => v - Math.floor(v), inside = (p, x, z) => { let s = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) s = !s; return s; };
export const area = p => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(a) / 2; };

// ---- what stands on a flat roof: air conditioners, ducts, and sun panels tipped to the north. Drawn and stood on from the same list ----
// NO keeps a few roofs clear, where the game itself puts something
export const NO = [[91, -311, 17]];
export function kitOf(p, h, k, q, lift) { if (k < 1 || k > 4 || q && q.length) return null; const A = area(p); if (A < 130) return null; let cx = 0, cz = 0; for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; } cx /= p.length / 2; cz /= p.length / 2;
  const s = frac(Math.sin(cx * 3.17 + cz * 7.31) * 9137.7), an = runs(p) * D, c = Math.cos(an), n = Math.sin(an), O = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 2) { const u = p[i] * c + p[i + 1] * n, v = p[i + 1] * c - p[i] * n; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
  const put = (u, v, w, d, up, t) => { for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const U = u + e * (w / 2 + 1.1), V = v + f * (d / 2 + 1.1), x = U * c - V * n, z = U * n + V * c; if (!inside(p, x, z) || lift && Math.hypot(x - lift.cx, z - lift.cz) < Math.hypot(lift.w, lift.d) / 2 + .6) return false; }
    if (O.some(o => Math.abs(o.u - u) < (o.w + w) / 2 + .8 && Math.abs(o.v - v) < (o.d + d) / 2 + .8)) return false; const x = u * c - v * n, z = u * n + v * c; if (NO.some(b => Math.hypot(b[0] - x, b[1] - z) < b[2])) return false; O.push({ u, v, w, d, up, t, x, z }); return true; };
  // a row of units along one line, the way a plumber would set them down
  const rows = A > 2600 ? 3 : 1, N = Math.min(7, 1 + Math.floor(A / 420)), vr = y0 + (y1 - y0) * (.28 + .44 * s), u0 = x0 + (x1 - x0) * (.15 + .3 * frac(s * 7)); for (let R = 0; R < rows; R++) for (let i = 0, t = 0; i < N && t < 14; t++) if (put(u0 + t * 3.1 + R * (x1 - x0) * .21, R ? y0 + (y1 - y0) * (R === 1 ? .16 : .84) : vr, 1.5 + .7 * (i % 2), 1.4, 1.15, 0)) i++;
  if (A > 500 && s > .35) put((x0 + x1) / 2, y0 + (y1 - y0) * (vr > (y0 + y1) / 2 ? .22 : .74), Math.min(9, (x1 - x0) * .3), .7, .55, 1);
  if (h < 22 && frac(s * 11) < .42) { const m = Math.min(4, Math.floor(A / 260)); for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) put(x0 + (x1 - x0) * .62 + i * 7.2, y0 + 3 + (y1 - y0) * .5 * frac(s * 5) + j * 3.4, 6.2, 1.9, .55, 2); }
  return O.length ? { c, n, O } : null; }
export const kitTop = (k, x, z) => { const u = x * k.c + z * k.n, v = z * k.c - x * k.n; let t = 0; for (const o of k.O) if (Math.abs(u - o.u) < o.w / 2 && Math.abs(v - o.v) < o.d / 2) t = Math.max(t, o.up); return t; };
const GREY = [0xd6d8d6, 0xb9bebe, 0x5b6470].map(C);
// v(x,y,z, facing, colour, u,k,s,h) adds a corner and gives its number
export function layKit(k, T, v, I) { for (const o of k.O) { const g = GREY[o.t], P = (e, f, y) => { const u = o.u + e * o.w / 2, w = o.v + f * o.d / 2; return [u * k.c - w * k.n, T + y, u * k.n + w * k.c]; }, face = (q, n, s = 0) => { const a = q.map((p, i) => v(...p, ...n, g, i === 1 || i === 2 ? 1 : 0, 10, (i > 1 ? 1 : 0) + s, 0)); I.push(a[0], a[1], a[2], a[0], a[2], a[3]); };
    if (o.t === 2) { let lo = -1, hi = 1, nz = k.c; if (nz < 0) { lo = 1; hi = -1; } /* the low edge is the north one */ face([P(-1, lo, .12), P(1, lo, .12), P(1, hi, .55), P(-1, hi, .55)], [.0, .95, -.3], 8); continue; }
    face([P(-1, -1, o.up), P(1, -1, o.up), P(1, 1, o.up), P(-1, 1, o.up)], o.t ? [-.5, .82, .24] : [-.5, .82, .24], o.t ? 3 : 0); for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const nu = (b === d ? 0 : a), nv = b === d ? b : 0; face([P(a, b, 0), P(c, d, 0), P(c, d, o.up), P(a, b, o.up)], [nu * k.c - nv * k.n, 0, nu * k.n + nv * k.c]); } } }

// ---- the cars left in the car parks. q is which way the bays run, P the pieces of bitumen. The same sums as the lot in the shader above, so each one sits between its lines ----
const h2 = (a, b) => frac(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453);
export function* parked(P, q, ground, clear) { const a = q * D, c = Math.cos(a), n = Math.sin(a), seen = new Set(), out = [], box = P.map(p => { const b = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.max(b[1], p[i]); b[2] = Math.min(b[2], p[i + 1]); b[3] = Math.max(b[3], p[i + 1]); } return b; }); let w = 0;
  const on = (x, z) => { for (let i = 0; i < P.length; i++) { const b = box[i]; if (x > b[0] && x < b[1] && z > b[2] && z < b[3] && inside(P[i], x, z)) return true; } return false; };
  for (const p of P) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 2) { const u = p[i] * c + p[i + 1] * n, v = p[i + 1] * c - p[i] * n; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    for (let i = Math.floor(x0 / 2.6); i <= Math.floor(x1 / 2.6); i++) for (let j = Math.floor(y0 / 17.2); j <= Math.floor(y1 / 17.2); j++) for (const row of [2.7, 8.1]) { const k = i + ':' + j + ':' + row; if (seen.has(k)) continue; const g = Math.floor(i / 9), m = ((g + j * 2) % 3 + 3) % 3; if (m === 0 && i - g * 9 === 0) continue; const full = .22 + .6 * h2(Math.floor(i / 22), Math.floor(j / 3)), r = h2(i * 1.7 + row, j * 3.1); if (r > full) continue; const u = (i + .5) * 2.6, v = j * 17.2 + row, X = u * c - v * n, Z = u * n + v * c; if (!inside(p, X, Z)) continue; seen.add(k); if (++w % 60 === 0) yield;
      let ok = true; for (const [e, f] of [[-1.1, -2.4], [1.1, -2.4], [1.1, 2.4], [-1.1, 2.4]]) if (!on((u + e) * c - (v + f) * n, (u + e) * n + (v + f) * c)) { ok = false; break; } if (!ok || !clear(X, Z)) continue;
      const s = h2(i, j + row), C2 = Math.cos(a), S2 = Math.sin(a), pt = (e, f) => [X + e * C2 - f * S2, Z + e * S2 + f * C2], y = ground(X, Z); out.push({ x: X, z: Z, y, a: -a + (h2(j, i) < .3 ? Math.PI : 0) + (r * 91 % 1 - .5) * .05, k: s < .46 ? 0 : s < .66 ? 1 : s < .8 ? 2 : s < .9 ? 3 : 4, p: [...pt(-.85, -2), ...pt(.85, -2), ...pt(.85, 2), ...pt(-.85, 2)] }); } }
  return out; }
