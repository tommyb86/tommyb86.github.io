// All sound is made here from oscillators and noise. Nothing is loaded.
let A = null, out, music, nb, muted = false, amb;
try { muted = localStorage.getItem('binnight.mute') === '1'; } catch {}
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem('binnight.mute', v ? '1' : '0'); } catch {} if (A) out.gain.setTargetAtTime(v ? 0 : .8, A.currentTime, .03); }
export function startAudio() {           // must be called from a tap
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
  if (A) { const w = performance.now(), going = A.state === 'running' && A.currentTime !== seen; if (going || !stuck) { seen = A.currentTime; stuck = going ? 0 : w; if (A.state !== 'running') A.resume()?.catch?.(() => {}); return; } if (w - stuck < 700) return; drop(); }
  A = new AC(); out = A.createGain(); out.gain.value = muted ? 0 : .8; const c = A.createDynamicsCompressor(); out.connect(c); c.connect(A.destination);
  nb = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  music = A.createGain(); music.gain.value = .16; music.connect(out);
  // evening air: a soft city hush with cicadas on top
  amb = A.createGain(); amb.gain.value = 0; amb.connect(out); amb.gain.linearRampToValueAtTime(1, A.currentTime + 3);
  const h = A.createBufferSource(); h.buffer = nb; h.loop = true; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; const hg = A.createGain(); hg.gain.value = .07; h.connect(lp).connect(hg).connect(amb); h.start();
  const z = A.createBufferSource(); z.buffer = nb; z.loop = true; z.playbackRate.value = 1.3; const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 14; const zg = A.createGain(), lfo = A.createOscillator(), lg = A.createGain(); zg.gain.value = .02; lfo.frequency.value = 17; lg.gain.value = .016; lfo.connect(lg).connect(zg.gain); z.connect(bp).connect(zg).connect(amb); z.start(); lfo.start();
}
// rain and hail: one soft roar, louder in the open than under cover
let rain = null; export function stormSound(k, hail, dry) { if (!A) return; if (!rain) { if (k < .02) return; const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), h = A.createBufferSource(), hb = A.createBiquadFilter(), hg = A.createGain(); s.buffer = h.buffer = nb; s.loop = h.loop = true; h.playbackRate.value = .7; b.type = 'lowpass'; hb.type = 'bandpass'; hb.frequency.value = 3400; hb.Q.value = .7; g.gain.value = hg.gain.value = 0; s.connect(b).connect(g).connect(out); h.connect(hb).connect(hg).connect(out); s.start(); h.start(); rain = { b, g, hg }; }
  const t = A.currentTime; rain.g.gain.setTargetAtTime(k * (dry ? .1 : .17), t, .3); rain.b.frequency.setTargetAtTime(dry ? 700 : 1700, t, .3); rain.hg.gain.setTargetAtTime(hail * (dry ? .05 : .13), t, .3); amb.gain.setTargetAtTime(1 - k * .8, t, .5); }
// An iPhone can hand back a sound engine that says it's running and plays nothing. So leaving the page throws it away, and the next tap makes a new one.
let seen = -1, stuck = 0; function drop() { const o = A; A = null; rain = null; nx = 0; seen = -1; stuck = 0; try { o?.close?.()?.catch?.(() => {}); } catch {} }
export const suspend = drop;
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function tone(type, f0, f1, d, v = .2, at = 0, dest = out) { const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, .008, v, d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .05); }
function hiss(type, f0, f1, d, v = .2, q = 1, at = 0) { const t = A.currentTime + at, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = nb; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, .01, v, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .1); }
const R = (a, b) => a + Math.random() * (b - a);
// a bird's whistle: one breath that slides through a list of [seconds, pitch], with a shake in it where it warbles
function pipe(P, v, at = 0, shake = 0) { const t = A.currentTime + at, o = A.createOscillator(), p = A.createOscillator(), g = A.createGain(), h = A.createGain(), L = P.at(-1)[0]; o.type = 'sine'; p.type = 'triangle'; h.gain.value = .22; for (const [q, m] of [[o, 1], [p, 1.5]]) { q.frequency.setValueAtTime(P[0][1] * m, t); for (const [s, f] of P.slice(1)) q.frequency.exponentialRampToValueAtTime(f * m, t + s); } if (shake) { const l = A.createOscillator(), d = A.createGain(); l.frequency.value = 27; d.gain.value = shake; l.connect(d); d.connect(o.frequency); d.connect(p.frequency); l.start(t); l.stop(t + L + .1); }
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v, t + L * .7); g.gain.exponentialRampToValueAtTime(.0001, t + L + .05); o.connect(g); p.connect(h).connect(g); g.connect(out); for (const q of [o, p]) { q.start(t); q.stop(t + L + .1); } }
const strum = (c, at, v = .13, L = .5) => c.forEach((n, i) => tone('triangle', 523.25 * 2 ** (n / 12), 523.25 * 2 ** (n / 12), L, v, at + i * .016)), bell = (f, at, v = .16, L = .9) => { for (const [k, a] of [[1, 1], [2.76, .45], [5.4, .2]]) tone('sine', f * k, f * k, L / k ** .6, v * a, at); };
export const sfx = {
  honk() { if (!A) return; const t = A.currentTime, f = R(.92, 1.08); for (const [at, d] of [[0, .17], [.2, .26]]) { const o = A.createOscillator(), p = A.createOscillator(), b = A.createBiquadFilter(), g = A.createGain(), m = A.createGain(); o.type = 'sawtooth'; p.type = 'square'; o.frequency.setValueAtTime(255 * f, t + at); o.frequency.linearRampToValueAtTime(185 * f, t + at + d); p.frequency.value = 47; m.gain.value = 70; p.connect(m).connect(o.frequency); b.type = 'bandpass'; b.frequency.value = 900; b.Q.value = 1.6; env(g, t + at, .012, .75, d); o.connect(b).connect(g).connect(out); o.start(t + at); p.start(t + at); o.stop(t + at + d + .1); p.stop(t + at + d + .1); } },
  flap() { A && hiss('lowpass', R(420, 520), 160, .2, .07, .5); },
  peck() { if (!A) return; tone('square', R(190, 230), 90, .07, .13); hiss('bandpass', 2200, 900, .05, .25, 3); tone('triangle', R(700, 860), 610, .16, .1); },
  crash() { if (!A) return; hiss('lowpass', 3000, 300, .45, .5); for (const [i, f] of [310, 467, 728, 1190].entries()) tone('triangle', f * R(.96, 1.04), f * .93, .5 - i * .07, .13); for (let i = 0; i < 5; i++) hiss('bandpass', R(1200, 4200), 900, .06, .22, 4, .08 + i * .06); },
  gulp(n = 0) { if (!A) return; tone('sine', 230 + n * 28, 620 + n * 40, .09, .26); tone('sine', 420 + n * 30, 180, .08, .16, .08); },
  pinch() { if (!A) return; tone('sine', 880, 1760, .1, .16); tone('sine', 1320, 2640, .12, .12, .07); hiss('highpass', 3000, 6000, .1, .1); },
  oi() { if (!A) return; const f = R(.8, 1.5); tone('sawtooth', 170 * f, 290 * f, .22, .09); tone('triangle', 340 * f, 560 * f, .2, .1, .02); },
  step() { A && hiss('bandpass', R(1800, 2600), 1500, .025, .05, 3); },
  bonk() { if (!A) return; tone('sine', 190, 70, .18, .4); hiss('lowpass', 900, 200, .1, .2); },
  land() { A && hiss('lowpass', 700, 150, .1, .16); },
  splash() { A && hiss('bandpass', 1400, 380, .4, .3, .7); },
  // the sounds of getting something, each its own thing, and loud only when it matters
  find() { if (!A) return; strum([-7, 0, 5, 9], 0, .09, .3); strum([0, 4, 7, 12], .17, .11, .55); },                                             // the ukulele from the tune: somewhere new, a job done
  chip() { if (!A) return; for (let i = 0; i < 4; i++) hiss('highpass', R(2600, 4200), 1800, .035, .2, 1, i * .045 + R(0, .015)); bell(2093, .2, .13, .7); },    // a crunch, and the bell on the counter
  tram() { if (!A) return; bell(880, 0, .2, 1.1); bell(880, .26, .17, 1.3); },                                                                 // old Brisbane: two dings to go
  paid() { if (!A) return; for (const at of [0, .13]) { tone('sine', 1975, 1975, .075, .16, at); tone('square', 1975, 1975, .06, .018, at); } },      // approved
  tapOn() { if (!A) return; tone('sine', 1480, 1480, .13, .17); tone('square', 1480, 1480, .1, .02); },                                         // go card
  tock() { A && tone('square', 980, 960, .02, .07); },                                                                                       // waiting at the lights
  walk() { if (!A) return; tone('square', 1900, 420, .13, .09); tone('sine', 1900, 420, .13, .14); for (let i = 0; i < 9; i++) tone('square', 980, 960, .02, .07, .2 + i * .085); },  // and the green man
  carol() { if (!A) return; pipe([[0, 980], [.1, 1390], [.2, 1240]], .1); pipe([[0, 1240], [.24, 880]], .09, .24, 60); pipe([[0, 1110], [.09, 1660], [.3, 1480]], .105, .54); pipe([[0, 1480], [.18, 1180], [.42, 1320]], .08, .88, 45); },   // a magpie, pleased: a new level, a boss sent packing
  build() { if (!A) return; for (const at of [0, .19, .36]) { tone('triangle', R(300, 360), 170, .06, .3, at); hiss('bandpass', 2300, 1500, .03, .22, 3, at); } strum([0, 4, 7, 12], .6, .1, .5); },
  unlock() { if (!A) return; tone('triangle', 420, 240, .05, .24); hiss('bandpass', 3000, 1800, .03, .24, 5); tone('triangle', 300, 150, .07, .3, .15); for (let i = 0; i < 7; i++) tone('sawtooth', 210 + i * 26, 236 + i * 26, .05, .035, .3 + i * .05); hiss('lowpass', 1800, 260, .3, .42, 1, .72); tone('triangle', 196, 160, .3, .2, .72); },
  esky() { if (!A) return; for (const at of [0, .2, .34]) { hiss('highpass', 2600, 6500, .16, .2, 1, at); tone('square', 900, 300, .018, .1, at); } strum([-7, 0, 5, 9], .5, .11, .3); strum([-5, 2, 7, 11], .68, .11, .3); strum([0, 4, 7, 12], .86, .13, .8); },  // cans opening, somebody has a ukulele
  treasure() { if (!A) return; sfx.carol(); pipe([[0, 740], [.3, 1110], [.7, 990]], .08, .3, 30); pipe([[0, 1660], [.12, 1980], [.5, 1320]], .09, 1.3, 50); },                 // both magpies. Hardly ever
  power() { if (!A) return; hiss('bandpass', 380, 3600, .34, .22, 1.4); tone('sine', 240, 960, .3, .2); tone('triangle', 960, 720, .12, .1, .3); },
  laugh() { if (!A) return; for (let i = 0; i < 9; i++) { const f = 380 + 260 * Math.sin(i / 8 * 3.1); tone('sawtooth', f * 1.25, f * .8, .075, .07, i * .1); tone('triangle', f * 2.1, f * 1.5, .06, .06, i * .1); } },
  whoosh() { A && hiss('bandpass', 420, 2200, .32, .28, .9); },
  fade() { A && [784, 523].forEach((f, i) => tone('triangle', f, f * .9, .14, .12, i * .1)); },
  blower() { A && hiss('bandpass', 620, 760, .3, .13, 2.5); },
  beep(bus) { if (!A) return; const f = bus ? 233 : 392; for (const [at, d] of bus ? [[0, .5]] : [[0, .12], [.17, .22]]) for (const k of [1, 1.26]) tone('square', f * k, f * k * .99, d, .055, at); }, horn() { if (!A) return; for (const f of [116, 147, 174]) tone('sawtooth', f, f * .98, 1.1, .08); },
  skid(k = 1) { if (!A) return; k = Math.max(.1, k); hiss('bandpass', 950, 560, .4, .06 * k, 1.2); hiss('lowpass', 420, 170, .6, .08 * k); for (let i = 0; i < 8; i++) tone('triangle', 58 + i * 4, 50 + i * 4, .07, .11 * k * (1 - i * .07), i * .072); }, doof(k = 1) { if (!A) return; k = Math.max(.05, k); tone('sine', 92, 46, .2, .26 * k); tone('triangle', 62, 50, .14, .07 * k); },
  bark() { if (!A) return; const f = R(.92, 1.12); for (const at of [0, .19]) { tone('sawtooth', 520 * f, 210 * f, .1, .13, at); tone('triangle', 330 * f, 170 * f, .11, .2, at); hiss('bandpass', 1300, 700, .07, .16, 2, at); } },
  train(k) { A && hiss('lowpass', 210, 90, .3, .3 * k, .7); }, choo(k = 1) { if (!A) return; for (const [at, d] of [[0, .45], [.55, .9]]) for (const f of [311, 370, 466]) tone('sawtooth', f, f * .99, d, .055 * k, at); },
  warble() { if (!A) return; [880, 1320, 990, 1480, 1175, 1560].forEach((f, i) => { tone('sine', f, f * (i % 2 ? .8 : 1.2), .13, .12, i * .12); tone('triangle', f * .5, f * .55, .12, .06, i * .12); }); },
  thunder(far) { if (!A) return; hiss('lowpass', far ? 220 : 900, 60, far ? 2.2 : 1.7, far ? .3 : .55, .6); hiss('lowpass', 160, 50, 2.6, .4, .8, .35); if (!far) hiss('highpass', 1800, 500, .16, .25); },
  zap() { if (!A) return; hiss('highpass', 2500, 5200, .3, .3, 2); tone('sawtooth', 90, 60, .35, .16); }, ping() { A && tone('triangle', R(1500, 2300), R(1100, 1500), .05, .06); },
  ui() { A && tone('triangle', 520, 780, .08, .14); },
  parry(n = 1) { if (!A) return; const k = Math.min(8, n - 1), f = 784 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][k] / 12); tone("triangle", f, f * 1.01, .3, .24); tone("sine", f * 2, f * 2, .22, .12); tone("square", 180, 90, .06, .14); hiss("highpass", 4000, 7000, .09, .2); }, tink() { A && tone("triangle", 1500, 1300, .07, .12); },
  tick() { A && tone('square', 1100, 1000, .035, .05); },
  over() { if (!A) return; for (let i = 0; i < 7; i++) { const f = 430 - i * 38, at = i * (.13 + i * .008); tone('sawtooth', f * 1.25, f * .8, .1, .06, at); tone('triangle', f * 2.1, f * 1.5, .08, .06, at); } },   // a kookaburra saw that
};
// a lazy ukulele-ish loop, scheduled a beat ahead
const CH = [[0, 4, 7, 9], [-3, 0, 4, 7], [-7, 0, 5, 9], [-5, 2, 7, 11]], BASS = [-24, -27, -31, -29], MEL = [7, null, 9, 12, null, 9, 7, null, 4, null, 7, 9, null, 7, 4, 2, 9, null, 12, 14, null, 12, 9, null, 11, null, 7, 11, 14, null, 11, 7];
let nx = 0, st = 0;
export function musicTick(on, rush) { if (!A || A.state !== 'running') return; music.gain.setTargetAtTime(on ? .15 : 0, A.currentTime, .4); if (nx < A.currentTime) { nx = A.currentTime + .05; }
  while (nx < A.currentTime + .15) { const at = nx - A.currentTime, bar = Math.floor(st / 8) % 4, k = st % 8, hz = n => 523.25 * 2 ** (n / 12); if (on) { if (k === 0 || k === 5) tone('sine', hz(BASS[bar]), hz(BASS[bar]), .3, .7, at, music); if (k % 2 === 1 || k === 4) CH[bar].forEach((n, i) => tone('triangle', hz(n - 12), hz(n - 12), .16, .13, at + i * .009, music)); const n = MEL[st % 32]; if (n !== null && Math.floor(st / 32) % 2) tone('sine', hz(n), hz(n), .22, .22, at, music); }
    st++; nx += (rush ? .155 : .2) * (st % 2 ? 1.12 : .88); } }
