// The small houses. Most are Queenslanders: timber and tin, up on stumps, with a deep verandah on the street side. The rest are the brick places that came after the war.
// A house on the map is a plain outline. The depth is worked out in the shader: every spot on a wall sends a line of sight on into the house, past the posts and the railing,
// to whatever it would really meet, and asks if the sun gets in there. So a verandah stays inside its own outline and never sticks out over a path or into next door.
// Eaves and front steps are real shapes.
export const HOUSE = `
float cut(float d,float e){return 1.-smoothstep(-e,e,d);}
float bars(float a,float b,float s,float h,float e){float k=floor((a+b)*.5/s+.5)*s;return cut(max(min(a,b)-k,k-max(a,b))-h,e);}
float fine(float e,float s){return 1.-smoothstep(.16,.4,e/s);}
vec3 lap(vec3 c,float y,float e){float f=fract(y/.17),p=max(e*9.8,.02),l=min(1.,.14/p)*clamp((.07+p*.5-abs(f-.93))/min(p,.14),0.,1.);return c*(1.-mix(.10,.40*l+.10*f,1.-smoothstep(.45,.9,p)));}
vec3 pane(vec2 q,vec2 s,vec2 r,vec2 e,vec3 wall,vec3 trim,inout float w){vec2 d=s-abs(q),g=q+r*.1,k=s-abs(g);float a=max(e.x,e.y),o=1.-cut(min(d.x,d.y),a),f=1.-cut(min(d.x,d.y)+.11,a),b=cut(min(abs(g.x),abs(g.y))-.022,a);w=o*(1.-b)*(1.-cut(min(k.x,k.y)-.05,a));
  return mix(mix(wall,trim,f),mix(mix(trim*.42,trim*.85,step(0.,min(k.x,k.y))),vec3(.035,.042,.05),w),o);}
vec3 front(vec2 q,vec2 r,vec2 e,vec3 wall,vec3 trim,float id,inout float w){vec2 d=vec2(.46,1.05)-abs(q-vec2(0.,1.05)),g=q+r*.12;float a=max(e.x,e.y),o=1.-cut(min(d.x,d.y),a),f=1.-cut(min(d.x,d.y)+.11,a);vec3 dc=id<.3?vec3(.02,.09,.07):id<.55?vec3(.22,.03,.025):id<.8?vec3(.03,.06,.15):vec3(.30,.16,.07);
  vec2 k=vec2(.46,1.05)-abs(g-vec2(0.,1.05)),p=vec2(.27,.36)-abs(g-vec2(0.,1.5)),m=vec2(.27,.3)-abs(g-vec2(0.,.55));w=o*(1.-cut(min(p.x,p.y),a));dc*=1.-.35*cut(abs(min(m.x,m.y))-.012,a);dc=mix(dc,vec3(.5,.42,.2),cut(length(g-vec2(.36,1.))-.03,a));return mix(mix(wall,trim,f),mix(mix(trim*.42,dc,step(0.,min(k.x,k.y))),vec3(.04,.045,.05),w),o);}
vec3 house(vec3 c,float sd,float dist,inout float w,inout float gs){
  float H=vB.w-.16,cd=floor(vB.x/64.),n1=vB.y*100.,nb=floor(n1),bw=fract(n1)*10.,L=nb*bw,X=(vB.x-cd*64.)*bw,Y=vH,ty=mod(cd,4.),gate=floor(cd/8.),bay=min(floor(X/bw),nb-1.);vec2 e=clamp(vec2(fwidth(X),fwidth(Y))*.6,.003,.5);
  vec3 N=normalize(vNw),T=vec3(N.z,0.,-N.x),D=normalize(vW-cameraPosition),trim=vec3(.80,.77,.69);vec2 r=clamp(vec2(dot(D,T),D.y)/max(-dot(D,N),.05),-12.,12.);
  float sn=dot(uSun,N),day=(1.-uN)*smoothstep(.0,.22,sn),amb=mix(.78,.42,day);vec2 s=vec2(dot(uSun,T),uSun.y)/max(sn,.1),P=vec2(X,Y);float id=h21(vec2(bay+cd,sd*91.)),mx=X-(bay+.5)*bw,ww=min(.62,bw*.5-.34);w=0.;
  if(mod(floor(cd/4.),2.)>.5){                                   // brick
    vec3 br=fract(sd*31.)<.62?(fract(sd*17.)<.5?vec3(.30,.125,.075):vec3(.42,.26,.15)):c*.92;float k=fine(e.y,.086)*fine(e.x,.23),row=floor(Y/.086),bx=X/.23+.5*mod(row,2.);
    if(fract(sd*31.)<.62){br*=.9+.2*mix(.5,h21(vec2(floor(bx),row)),k);br=mix(br,br*1.35+.035,k*max(step(.84,fract(Y/.086)),step(.93,fract(bx))));}
    float nf=max(1.,floor((H-.3)/2.6)),fh=(H-.45)/nf,fl=clamp(floor((Y-.45)/fh),0.,nf-1.),y=Y-.45-fl*fh;if(Y<.4)br*=.72;br*=1.-.35*smoothstep(.5,.0,H-Y);
    if(ty>1.5&&bay==gate&&fl<.5){float pw=min(1.,bw*.5-.15);vec2 d=vec2(pw-abs(mx),min(y,2.25-y));float o=1.-cut(min(d.x,d.y),max(e.x,e.y));if(o>.01){   // the front porch is let into the wall
        float tx=r.x>0.?(pw-mx)/r.x:r.x<0.?(-pw-mx)/r.x:99.,tf=r.y<0.?-y/r.y:99.,tc=r.y>0.?(2.25-y)/r.y:99.,t=min(1.1,min(tx,min(tf,tc)));vec2 h=vec2(mx,y)+r*t,q=h+s*t;float lt=day*step(abs(q.x),pw)*step(q.y,2.25);vec3 o3;if(t>=1.1)o3=front(h,r,e,br*.95,trim,fract(sd*41.),w);else if(t==tf)o3=vec3(.30,.13,.09)*(.85+.15*step(.06,fract(h.x/.3))*step(.06,fract(t/.3)));else if(t==tc)o3=trim*.6;else o3=br*.8;gs=.4;return mix(br,o3*mix(amb*.85,1.,lt),o);}}
    float wide=min(.95,bw*.5-.3),on=step(.3,id)*step(.35,wide)*step(1.9,fh);vec2 q=vec2(mx,y-1.45);if(on<.5)return br;vec2 d=vec2(wide,.62)-abs(q);
    float a=max(e.x,e.y),si=(1.-cut(wide+.1-abs(mx),a))*cut(abs(y-.77)-.05,a);vec3 o=pane(q,vec2(wide,.62),r*1.4,e,br,trim*.9,w);vec2 g=q+r*.14;vec2 z=g+s*.14;float sh=step(.62,z.y)+step(wide,abs(z.x));
    if(min(d.x,d.y)>0.){o=mix(o,br*.55,step(min(wide-abs(g.x),.62-abs(g.y)),0.));o*=mix(1.,amb,min(sh,1.)*day);}o=mix(o,br*1.25,si);o*=1.-.35*day*(1.-cut(wide+.1-abs(mx),a))*cut(abs(y-.66)-.06,a);return o;}
  float uc=vB.w>4.4?2.05:.6,y=Y-uc,top=H-uc;
  if(y<0.){                                                      // under the house: stumps, battens and a dark cool space with the sun coming in low
    float tg=r.y<0.&&Y>0.?-Y/r.y:99.,tc=r.y>0.?(uc-.2-Y)/r.y:99.,t=min(4.,min(tg,max(tc,0.)));vec2 h=P+r*t,q=h+s*t;float sl=uc>1.?.5:1.;vec3 o=c*.05;
    if(t==tg)o=vec3(.17,.125,.08)*mix(.30,1.,day*step(q.y,uc-.2)*sl*(1.-bars(q.x,q.x,bw,.1,.05)))*(1.-.12*t);else if(t==tc)o=vec3(.05,.04,.03);
    if(t>1.6){float a=bars(X+r.x*1.6,X+r.x*1.8,2.3,.09,e.x*2.);o=mix(o,vec3(.055,.048,.04),a);}
    if(uc>1.){if(id>.74&&!(ty>1.5&&bay==gate)&&bw>2.4){vec2 g=vec2(mx,Y)+r*.22,d=vec2(bw*.5-.16,uc-.3)-vec2(abs(g.x),g.y);o=mix(c*.35,vec3(.50,.52,.52)*(.72+.28*mix(.5,smoothstep(.0,.5,fract(g.y*6.)),fine(e.y,.17))),step(0.,min(d.x,d.y)));o*=mix(amb,1.,day*step(g.y+s.y*.22,uc-.25));}
      else{float f=fine(e.x,.18),a=mix(.55,bars(X,X+r.x*.045,.18,.045,e.x),f);vec3 bt=mix(c,trim,.25)*mix(.62,.62+.2*bars(X,X,.18,.045,e.x),f);o=mix(o,bt,a);}}
    float po=bars(X,X+r.x*.2,bw,.1,e.x),pf=bars(X,X,bw,.1,e.x);o=mix(o,vec3(.42,.40,.37)*mix(.6,1.,pf),po);return mix(o,mix(c,trim,.5)*(Y>uc-.17?.95:.55),1.-cut(Y-uc+.2,e.y));}
  float va=.36;
  if(ty>.5){                                                     // the verandah
    float ct=top-.04,tf=r.y<0.?-y/r.y:99.,tc=r.y>0.?(ct-y)/r.y:99.,tx=r.x>0.?(L-X)/r.x:r.x<0.?-X/r.x:99.,t=min(1.8,min(tf,min(tc,tx)));tf=max(tf,0.);vec2 h=vec2(X,y)+r*t,q=h+s*t,e2=e*(1.+t*.4);vec3 o;float gt=step(abs(X-(gate+.5)*bw),.62)*step(1.5,ty);
    float gq=step(abs(q.x-(gate+.5)*bw),.62)*step(1.5,ty),lt=day*step(q.y,top-va)*(1.-bars(q.x,q.x,bw,.07,.02))*(q.y<.95&&gq<.5?mix(.55,1.-bars(q.x,q.x,.13,.03,.02),fine(e.x,.13))*step(q.y,.86):1.);
    if(t>=1.8){float b2=clamp(floor(h.x/bw),0.,nb-1.),hx=h.x-(b2+.5)*bw,i2=h21(vec2(b2+cd,sd*91.));o=lap(c,h.y,e2.y);if(ty>1.5&&b2==gate)o=front(vec2(hx,h.y),r,e2,o,trim,fract(sd*41.),w);else if(i2>.22&&ww>.3)o=i2>.62?pane(vec2(hx,h.y-1.1),vec2(ww,1.1),r,e2,o,trim,w):pane(vec2(hx,h.y-1.45),vec2(ww,.72),r,e2,o,trim,w);o*=1.-.4*smoothstep(.7,.0,ct-h.y);o*=1.-.25*smoothstep(.25,.0,h.y);}
    else if(t==tf){float f=fine(e2.x,.14);o=mix(vec3(.30,.20,.13),vec3(.34,.33,.31),step(.5,fract(sd*23.)))*(1.-.5*f*step(.9,fract(h.x/.14)))*(.9+.2*mix(.5,h21(vec2(floor(h.x/.14),sd)),f));o*=1.-.3*smoothstep(1.3,1.8,t);}
    else if(t==tc)o=trim*.62*(1.-.25*fine(e2.x,.1)*step(.85,fract(h.x/.1)));else o=lap(c,h.y,e2.y)*.86;
    o*=mix(amb*.86,1.,lt);gs=mix(.42,1.,lt);
    float f=fine(e.x,.13),bl=mix(.42,bars(X,X+r.x*.035,.13,.02,e.x),f)*step(y,.9)*step(.1,y),rf=cut(abs(y-.93)-.045,e.y),rt=step(.975,y)*step(y+r.y*.09,.975),bo=cut(abs(y-.11)-.035,e.y),ra=max(max(bl,rf),max(rt,bo))*(1.-gt);
    vec3 rc=trim*mix(.78,1.,max(max(rf,rt),max(bo,bars(X,X,.13,.02,e.x))));o=mix(o,rc,ra);w*=1.-ra;
    float ng=ty>1.5?cut(abs(abs(X-(gate+.5)*bw)-.67)-.05,e.x)*step(y,1.08):0.;o=mix(o,trim,ng);w*=1.-ng;
    float pb=bars(X,X+r.x*.13,bw,.065,e.x),pf=bars(X,X,bw,.065,e.x);o=mix(o,trim*mix(.66,1.,pf),pb);w*=1.-pb;
    float px=min(abs(X-floor(X/bw+.5)*bw)-.06,9.),br=length(vec2(.42-px,top-va-.42-y));br=step(px,.42)*step(top-va-.42,y)*step(y,top-va)*max(cut(abs(br-.42)-.028,max(e.x,e.y)),cut(abs(br-.25)-.02,max(e.x,e.y)));o=mix(o,trim*.96,br);w*=1.-br;   // brackets at the top of each post
    float v=1.-cut(y-top+va,e.y),vs=mix(.8,1.-.55*step(.5,fract(X/.2))*step(y,top-.14)*step(top-va+.05,y),fine(e.x,.2));o=mix(o,trim*vs*(1.-.3*smoothstep(.12,.0,top-y)),v);w*=1.-v;
    return mix(o,trim*.7,1.-cut(.05-y,e.y));}
  vec3 wall=lap(c,y,e.y);float wy=min(top-.62,2.2),hh=min(.68,(wy-.6)*.5);if(id<.3||ww<.3||hh<.35)return wall*(1.-.45*smoothstep(.45,.0,top-y));   // a plain timber wall, with tin hoods standing out over the windows
  vec2 wp=vec2(mx,y);vec3 o=pane(vec2(mx,y-wy+hh),vec2(ww,hh),r,e,wall,trim,w);
  float hw=ww+.2,h0=wy+.42,sl=.62,ou=.55,z=(h0-y)/(s.y+sl),sh=day*step(0.,z)*step(z,ou)*step(abs(mx+s.x*z),hw);o*=mix(1.,amb,sh);gs=mix(1.,.5,sh);o*=1.-.45*smoothstep(.45,.0,top-y);
  vec3 hc=fract(sd*11.)<.4?vec3(.03,.10,.06):fract(sd*11.)<.7?vec3(.24,.035,.03):vec3(.5,.52,.52);float k=(y-h0)/(r.y-sl),hx=mx-r.x*k,tp=step(y-r.y*(k+.05),h0-sl*(k+.05)); // walk back out from the wall along the line of sight: is a hood in the way?
  float dn=r.y-sl;if(abs(dn)>.001&&k>0.&&k<ou&&abs(hx)<hw){float ab=step(dn,0.);o=mix(hc*.35,hc*(.8+.2*mix(.5,step(.3,fract(hx/.12)),fine(e.x,.12))),ab);w=0.;}
  else if(abs(r.x)>.01){float sg=r.x>0.?-1.:1.,c1=(mx-sg*hw)/r.x,cy=y-r.y*c1;if(c1>0.&&c1<ou&&cy<h0-sl*c1&&cy>h0-sl*ou-.03){o=trim*.72;w=0.;}}
  float fe=y-r.y*ou-(h0-sl*ou);if(abs(mx-r.x*ou)<hw&&abs(fe+.02)<.035){o=hc*.9;w=0.;}
  return o;}`;

const near = (S, x, z, R) => { let b = null, bd = R; for (let i = Math.floor((x - R) / 50); i <= Math.floor((x + R) / 50); i++) for (let j = Math.floor((z - R) / 50); j <= Math.floor((z + R) / 50); j++) for (const s of S.get(i * 4096 + j) || []) { const dx = s[2] - s[0], dz = s[3] - s[1], f = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))), px = s[0] + dx * f, pz = s[1] + dz * f, d = Math.hypot(px - x, pz - z) - s[4]; if (d < bd) { bd = d; b = [px, pz, d]; } } return b; };
// every street and path near a tile, filed by 50 m squares. A house wants to know which side its street is on, and its steps have to stop short of the footpath
export function streets(lines) { const car = new Map(), all = new Map(), put = (M, s) => { for (let i = Math.floor(Math.min(s[0], s[2]) / 50); i <= Math.floor(Math.max(s[0], s[2]) / 50); i++) for (let j = Math.floor(Math.min(s[1], s[3]) / 50); j <= Math.floor(Math.max(s[1], s[3]) / 50); j++) { const k = i * 4096 + j; (M.get(k) || M.set(k, []).get(k)).push(s); } };
  for (const l of lines) { if (l.b) continue; const p = l.p; for (let i = 2; i < p.length; i += 2) { const s = [p[i - 2] / 10, p[i - 1] / 10, p[i] / 10, p[i + 1] / 10, l.w / 20 + (l.c ? 3.3 : .5)]; put(all, s); if (l.c) put(car, s); } }
  return { car: (x, z, R) => near(car, x, z, R), all: (x, z, R) => near(all, x, z, R) }; }
export const BAY = L => Math.max(1, Math.min(40, Math.round(L / 3.4)));
// Which wall faces the street, which walls have a verandah, and where the front steps go. clear(x, z) says whether a spot is free to build steps on
export function plan(p, h, s, gr, st, ground, clear) {
  let cx = 0, cz = 0, ar = 0; const n = p.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { cx += p[i * 2] / n; cz += p[i * 2 + 1] / n; ar += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1]; }
  const far = Math.max(0, Math.min(1, (Math.hypot(cx, cz) - 3500) / 5500)), brick = s > .84 - .39 * far * far * (3 - 2 * far), sg = ar > 0 ? 1 : -1, code = new Array(n).fill(brick ? 4 : 0), hash = q => { const v = Math.sin(s * 917.3 + q * 12.9898) * 43758.5453; return v - Math.floor(v); };
  let best = -1, bd = 60; const E = []; for (let i = 0, j = n - 1; i < n; j = i++) { const dx = p[i * 2] - p[j * 2], dz = p[i * 2 + 1] - p[j * 2 + 1], L = Math.hypot(dx, dz) || 1, nx = dz / L * sg, nz = -dx / L * sg, x = (p[i * 2] + p[j * 2]) / 2, z = (p[i * 2 + 1] + p[j * 2 + 1]) / 2; E.push([j, i, L, nx, nz]);
    if (!brick && L > 3 && hash(i) > .68) code[i] = 1; if (L < 3 || !st) continue; const q = st.car(x + nx * 2, z + nz * 2, 30); if (!q) continue; const d = q[2] - Math.min(L, 9) * .4, a = ((q[0] - x) * nx + (q[1] - z) * nz) / (Math.hypot(q[0] - x, q[1] - z) || 1); if (a > .6 && !brick && d < 9 && hash(i + 70) < .85) code[i] = 1; if (a > .6 && d < bd) { bd = d; best = i; } }
  let steps = null; if (best >= 0) { const [j, i, L, nx, nz] = E[best]; for (const o of [(best + 1) % n, (best + n - 1) % n]) if (!brick && E[o][2] > 3 && hash(o) > .5) code[o] = 1; const nb = BAY(L), up = brick ? .45 : h > 4.4 ? 2.05 : .6, ve = brick || hash(50) < .93; if (ve) code[best] = brick ? 4 : 1;
    if (ve && L / nb > 2.5) for (const g of [nb >> 1, 0, nb - 1]) { if (g > 7 || g < 0) continue; const f = (g + .5) / nb, t = sg > 0 ? 1 - f : f, x = p[j * 2] + (p[i * 2] - p[j * 2]) * t, z = p[j * 2 + 1] + (p[i * 2 + 1] - p[j * 2 + 1]) * t, w = brick ? .85 : .6; let y = ground(x + nx * .6, z + nz * .6), N = 0; for (let k = 0; k < 3; k++) { N = Math.max(1, Math.ceil((gr + up - y) / .19)); y = ground(x + nx * N * .27, z + nz * N * .27); }
      const rise = gr + up - y, run = N * .27; if (rise < .12 || rise > 3.4) continue; let ok = true; for (let a = .3; a <= run + .75 && ok; a += .45) for (const o of [-w - .1, 0, w + .1]) if (!clear(x + nx * a - nz * o, z + nz * a + nx * o)) { ok = false; break; } if (!ok || !clear(x + nx * (run + 1.4), z + nz * (run + 1.4), 1) || !clear(x + nx * (run + 2.2), z + nz * (run + 2.2), 1)) continue; code[best] = (brick ? 6 : 2) + g * 8; steps = { x, z, nx, nz, w, N, run, y0: y, y1: gr + up, brick }; break; } }
  return { code, steps }; }
// how far the roof comes out past each corner, and which way each wall faces
export function eaves(p) { let ar = 0; const n = p.length, out = [], N = []; for (let i = 0, j = n - 2; i < n; j = i, i += 2) ar += p[j] * p[i + 1] - p[i] * p[j + 1]; const sg = ar > 0 ? 1 : -1; for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const x = p[i] - p[j], z = p[i + 1] - p[j + 1], l = Math.hypot(x, z) || 1; N.push(z / l * sg, -x / l * sg); }
  for (let i = 0; i < n; i += 2) { const k = (i + 2) % n, x = N[i] + N[k], z = N[i + 1] + N[k + 1], l = Math.max(.7, (x * x + z * z) / 2); out.push(p[i] + x / l * .5, p[i + 1] + z / l * .5); } return { out, N }; }
export function layEaves(p, T, M, C) { const { out } = eaves(p); for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const a = [out[j], T, out[j + 1]], b = [out[i], T, out[i + 1]], c = [out[i], T - .17, out[i + 1]], d = [out[j], T - .17, out[j + 1]]; M.quad(a, b, c, d, C.gutter); M.quad(d, c, [p[i], T - .17, p[i + 1]], [p[j], T - .17, p[j + 1]], C.lining); } }
// Gutters and front steps are only built for the houses near the bird, a block at a time, and thrown away behind it
export const NEARBY = 260;
// the steps themselves: treads on two sloping boards with a handrail, or a few brick ones
export function layStep(q, M, C) { const { x, z, nx, nz, w, N, run, y0, y1, brick } = q, at = (a, o, y) => [x + nx * a - nz * o, y, z + nz * a + nx * o], r = (y1 - y0) / N, tr = brick ? C.brick : C.tread, tm = C.trim, box = (a0, a1, o0, o1, b0, b1, t0, t1, c) => { // from a0 to a1 out, o0 to o1 across; its underside and top are b0,t0 at a0 and b1,t1 at a1
      const A = at(a0, o0, b0), B = at(a1, o0, b1), D = at(a1, o1, b1), E = at(a0, o1, b0), F = at(a0, o0, t0), G = at(a1, o0, t1), H = at(a1, o1, t1), I = at(a0, o1, t0); M.quad(F, I, H, G, c); M.quad(B, G, H, D, c); M.quad(A, F, G, B, c); M.quad(E, D, H, I, c); };
  for (let k = 0; k < N; k++) { const a = k * .27, y = y1 - (k + (brick ? 0 : 1)) * r + (brick ? 0 : 0); if (brick) box(a, a + .27, -w, w, y0 - .4, y0 - .4, y - .02, y - .02, tr); else if (y > y0 + .02) box(a, a + .29, -w + .04, w - .04, y - .05, y - .05, y, y, tr); }
  if (brick) return; const sl = (y1 - y0) / run; for (const o of [-w, w - .05]) { box(0, run, o, o + .05, y1 - .34, y0 - .34, y1 - .02, y0 - .02, tm); if (N > 2) { box(0, run, o, o + .06, y1 + .84, y0 + .84, y1 + .92, y0 + .92, tm); box(0, run, o + .01, o + .04, y1 + .42, y0 + .42, y1 + .47, y0 + .47, tm); box(run - .1, run, o - .01, o + .08, y0 - .3, y0 - .3, y0 + 1.02, y0 + 1.02, tm); if (N > 8) { const m = run / 2; box(m - .05, m + .05, o, o + .07, y1 - sl * m - .3, y1 - sl * m - .3, y1 - sl * m + .86, y1 - sl * m + .86, tm); } } } }
