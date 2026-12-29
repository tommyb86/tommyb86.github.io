// All sound is made here from oscillators and noise. Nothing is loaded.
let A = null, out, music, nb, muted = false, amb;
try { muted = localStorage.getItem('binnight.mute') === '1'; } catch {}
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem('binnight.mute', v ? '1' : '0'); } catch {} if (A) out.gain.setTargetAtTime(v ? 0 : .8, A.currentTime, .03); }
export function startAudio() {           // must be called from a tap
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; if (A) { if (A.state !== 'running') A.resume(); return; }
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
export const suspend = () => A && A.suspend && A.suspend(), resume = () => A && A.resume && A.resume();
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function tone(type, f0, f1, d, v = .2, at = 0, dest = out) { const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, .008, v, d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .05); }
function hiss(type, f0, f1, d, v = .2, q = 1, at = 0) { const t = A.currentTime + at, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = nb; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, .01, v, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .1); }
const R = (a, b) => a + Math.random() * (b - a);
export const sfx = {
  honk() { if (!A) return; const t = A.currentTime, f = R(.92, 1.08); for (const [at, d] of [[0, .17], [.2, .26]]) { const o = A.createOscillator(), p = A.createOscillator(), b = A.createBiquadFilter(), g = A.createGain(), m = A.createGain(); o.type = 'sawtooth'; p.type = 'square'; o.frequency.setValueAtTime(255 * f, t + at); o.frequency.linearRampToValueAtTime(185 * f, t + at + d); p.frequency.value = 47; m.gain.value = 70; p.connect(m).connect(o.frequency); b.type = 'bandpass'; b.frequency.value = 900; b.Q.value = 1.6; env(g, t + at, .012, .75, d); o.connect(b).connect(g).connect(out); o.start(t + at); p.start(t + at); o.stop(t + at + d + .1); p.stop(t + at + d + .1); } },
  flap() { A && hiss('bandpass', R(500, 650), 180, .16, .2, .8); },
  peck() { if (!A) return; tone('square', R(190, 230), 90, .07, .13); hiss('bandpass', 2200, 900, .05, .25, 3); tone('triangle', R(700, 860), 610, .16, .1); },
  crash() { if (!A) return; hiss('lowpass', 3000, 300, .45, .5); for (const [i, f] of [310, 467, 728, 1190].entries()) tone('triangle', f * R(.96, 1.04), f * .93, .5 - i * .07, .13); for (let i = 0; i < 5; i++) hiss('bandpass', R(1200, 4200), 900, .06, .22, 4, .08 + i * .06); },
  gulp(n = 0) { if (!A) return; tone('sine', 230 + n * 28, 620 + n * 40, .09, .26); tone('sine', 420 + n * 30, 180, .08, .16, .08); },
  pinch() { if (!A) return; tone('sine', 880, 1760, .1, .16); tone('sine', 1320, 2640, .12, .12, .07); hiss('highpass', 3000, 6000, .1, .1); },
  oi() { if (!A) return; const f = R(.8, 1.5); tone('sawtooth', 170 * f, 290 * f, .22, .09); tone('triangle', 340 * f, 560 * f, .2, .1, .02); },
  step() { A && hiss('bandpass', R(1800, 2600), 1500, .025, .05, 3); },
  bonk() { if (!A) return; tone('sine', 190, 70, .18, .4); hiss('lowpass', 900, 200, .1, .2); },
  land() { A && hiss('lowpass', 700, 150, .1, .16); },
  splash() { A && hiss('bandpass', 1400, 380, .4, .3, .7); },
  treasure() { A && [523, 659, 784, 1047, 1319].forEach((f, i) => { tone('triangle', f, f, .32, .17, i * .085); tone('sine', f * 2, f * 2, .22, .06, i * .085); }); },
  power() { if (!A) return; [392, 523, 659, 784, 1047].forEach((f, i) => tone('square', f, f * 1.01, .09, .07, i * .055)); tone('triangle', 520, 1560, .4, .2, .1); },
  laugh() { if (!A) return; for (let i = 0; i < 9; i++) { const f = 380 + 260 * Math.sin(i / 8 * 3.1); tone('sawtooth', f * 1.25, f * .8, .075, .07, i * .1); tone('triangle', f * 2.1, f * 1.5, .06, .06, i * .1); } },
  whoosh() { A && hiss('bandpass', 420, 2200, .32, .28, .9); },
  fade() { A && [784, 523].forEach((f, i) => tone('triangle', f, f * .9, .14, .12, i * .1)); },
  goal() { A && [659, 784, 988].forEach((f, i) => tone('triangle', f, f, .3, .16, i * .1)); },
  blower() { A && hiss('bandpass', 620, 760, .3, .13, 2.5); },
  beep(bus) { if (!A) return; const f = bus ? 233 : 392; for (const [at, d] of bus ? [[0, .5]] : [[0, .12], [.17, .22]]) for (const k of [1, 1.26]) tone('square', f * k, f * k * .99, d, .055, at); }, horn() { if (!A) return; for (const f of [116, 147, 174]) tone('sawtooth', f, f * .98, 1.1, .08); },
  skid(k = 1) { if (!A) return; k = Math.max(.1, k); hiss('bandpass', 1500, 900, 1.1, .3 * k, 9); hiss('bandpass', 2300, 1500, .9, .12 * k, 12, .05); tone('sawtooth', 70, 160, 1, .1 * k); }, doof(k = 1) { if (!A) return; k = Math.max(.05, k); tone('sine', 150, 48, .17, .5 * k); tone('triangle', 95, 55, .1, .2 * k); hiss('highpass', 7000, 6000, .03, .05 * k, 1, .23); },
  bark() { if (!A) return; const f = R(.92, 1.12); for (const at of [0, .19]) { tone('sawtooth', 520 * f, 210 * f, .1, .13, at); tone('triangle', 330 * f, 170 * f, .11, .2, at); hiss('bandpass', 1300, 700, .07, .16, 2, at); } },
  train(k) { A && hiss('lowpass', 210, 90, .3, .3 * k, .7); }, choo(k = 1) { if (!A) return; for (const [at, d] of [[0, .45], [.55, .9]]) for (const f of [311, 370, 466]) tone('sawtooth', f, f * .99, d, .055 * k, at); },
  warble() { if (!A) return; [880, 1320, 990, 1480, 1175, 1560].forEach((f, i) => { tone('sine', f, f * (i % 2 ? .8 : 1.2), .13, .12, i * .12); tone('triangle', f * .5, f * .55, .12, .06, i * .12); }); },
  thunder(far) { if (!A) return; hiss('lowpass', far ? 220 : 900, 60, far ? 2.2 : 1.7, far ? .3 : .55, .6); hiss('lowpass', 160, 50, 2.6, .4, .8, .35); if (!far) hiss('highpass', 1800, 500, .16, .25); },
  zap() { if (!A) return; hiss('highpass', 2500, 5200, .3, .3, 2); tone('sawtooth', 90, 60, .35, .16); }, ping() { A && tone('triangle', R(1500, 2300), R(1100, 1500), .05, .06); },
  ui() { A && tone('triangle', 520, 780, .08, .14); },
  parry(n = 1) { if (!A) return; const k = Math.min(8, n - 1), f = 784 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][k] / 12); tone("triangle", f, f * 1.01, .3, .24); tone("sine", f * 2, f * 2, .22, .12); tone("square", 180, 90, .06, .14); hiss("highpass", 4000, 7000, .09, .2); }, tink() { A && tone("triangle", 1500, 1300, .07, .12); },
  tick() { A && tone('square', 1100, 1000, .035, .05); },
  over() { A && [784, 659, 523, 392].forEach((f, i) => tone('triangle', f, f * .99, .4, .17, i * .16)); },
};
// a lazy ukulele-ish loop, scheduled a beat ahead
const CH = [[0, 4, 7, 9], [-3, 0, 4, 7], [-7, 0, 5, 9], [-5, 2, 7, 11]], BASS = [-24, -27, -31, -29], MEL = [7, null, 9, 12, null, 9, 7, null, 4, null, 7, 9, null, 7, 4, 2, 9, null, 12, 14, null, 12, 9, null, 11, null, 7, 11, 14, null, 11, 7];
let nx = 0, st = 0;
export function musicTick(on, rush) { if (!A || A.state !== 'running') return; music.gain.setTargetAtTime(on ? .15 : 0, A.currentTime, .4); if (nx < A.currentTime) { nx = A.currentTime + .05; }
  while (nx < A.currentTime + .15) { const at = nx - A.currentTime, bar = Math.floor(st / 8) % 4, k = st % 8, hz = n => 523.25 * 2 ** (n / 12); if (on) { if (k === 0 || k === 5) tone('sine', hz(BASS[bar]), hz(BASS[bar]), .3, .7, at, music); if (k % 2 === 1 || k === 4) CH[bar].forEach((n, i) => tone('triangle', hz(n - 12), hz(n - 12), .16, .13, at + i * .009, music)); const n = MEL[st % 32]; if (n !== null && Math.floor(st / 32) % 2) tone('sine', hz(n), hz(n), .22, .22, at, music); }
    st++; nx += (rush ? .155 : .2) * (st % 2 ? 1.12 : .88); } }
