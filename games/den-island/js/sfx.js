/* Den Island remake: little sounds made live with Web Audio (no files). One AudioContext for the game (tunes.js shares
   it). Names: zap, pop, level, boing, win, mega (the Rumble's), chime, whoosh, gem, fizzle, coin. The Sound button turns
   them off with the voices (setOn). Every call is safe without audio (old browsers, tests): it just logs the name. */
let ac = null, out = null, on = true;
const log = [];
export function audio() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    if (!ac) { ac = new C(); out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  } catch (e) { return null; }
}
export const output = () => (audio() ? out : null);
export function setOn(b) { on = !!b; }
export const isOn = () => on;
export const sfxLog = () => log.slice();

const F = { C4: 261.63, D4: 293.66, E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G3: 196, C3: 130.81 };
function tone(f, t, { type = 'sine', vol = 0.12, dur = 0.3, to = null, attack = 0.01 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function noise(t, { dur = 0.25, vol = 0.1, freq = 1200, q = 0.8 } = {}) {
  const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(out); s.start(t);
}
const SOUNDS = {
  zap: t => { tone(F.A5, t, { type: 'square', vol: 0.05, dur: 0.18, to: F.A4 }); tone(F.E6, t + 0.05, { vol: 0.06, dur: 0.2 }); },
  pop: t => { tone(F.C5, t, { type: 'triangle', vol: 0.12, dur: 0.12, to: F.C6 }); noise(t, { dur: 0.12, vol: 0.06, freq: 2400 }); },
  level: t => ['C5', 'E5', 'G5', 'C6'].forEach((n, k) => tone(F[n], t + k * 0.1, { type: 'triangle', vol: 0.1, dur: 0.4 })),
  boing: t => tone(F.G3, t, { type: 'sine', vol: 0.14, dur: 0.35, to: F.C4 * 1.5 }),
  win: t => ['G4', 'C5', 'E5', 'G5', 'C6'].forEach((n, k) => tone(F[n], t + k * 0.09, { type: 'triangle', vol: 0.1, dur: 0.5 })),
  mega: t => { ['C5', 'G5', 'C6'].forEach((n, k) => tone(F[n], t + k * 0.06, { type: 'square', vol: 0.04, dur: 0.5 })); noise(t, { dur: 0.5, vol: 0.05, freq: 3000 }); },
  chime: t => ['C5', 'E5', 'G5', 'C6'].forEach((n, k) => tone(F[n], t + k * 0.18, { vol: 0.1, dur: 1.2, attack: 0.02 })),   // a rising chime (chapter cards)
  whoosh: t => noise(t, { dur: 0.45, vol: 0.12, freq: 700, q: 0.5 }),
  gem: t => { ['E5', 'G5', 'C6', 'E6'].forEach((n, k) => tone(F[n], t + k * 0.07, { type: 'triangle', vol: 0.09, dur: 0.9 })); tone(F.C6 * 2, t + 0.3, { vol: 0.04, dur: 1.4 }); },
  fizzle: t => { noise(t, { dur: 0.35, vol: 0.08, freq: 500, q: 0.6 }); tone(F.E4, t, { type: 'sine', vol: 0.07, dur: 0.35, to: F.C3 }); },
  coin: t => { tone(F.E6 * 0.75, t, { type: 'square', vol: 0.035, dur: 0.08 }); tone(F.E6, t + 0.07, { type: 'square', vol: 0.035, dur: 0.22 }); },
};
export const SFX_NAMES = Object.keys(SOUNDS);
/* play one sound by name; quiet when the Sound button is off */
export function sfx(name) {
  log.push(name); if (log.length > 40) log.shift();
  if (!on || !SOUNDS[name] || !audio()) return false;
  try { SOUNDS[name](ac.currentTime + 0.02); return true; } catch (e) { return false; }
}
