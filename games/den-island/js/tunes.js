/* Den Island remake: the music. A gentle Web Audio pentatonic loop like the site's music.js, one motif per region
   (feel-rules.js MOTIFS: meadow pluck, gear wood-block ticks, frost bells, ink marimba, beacon pad), a faster one for a
   boss. Ducked while a voice clip plays; off with the Sound button. Starts only after a tap (Play on the title). */
import { audio, output } from './sfx.js';
import { MOTIFS, motifFor } from './feel-rules.js';

const NOTE = n => { const m = /^([A-G])(\d)$/.exec(n || ''); if (!m) return 0; const k = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]]; return 440 * Math.pow(2, (k + (m[2] - 4) * 12) / 12); };

export function createTunes({ voiceBusy = () => false } = {}) {
  let ac = null, bus = null, on = true, started = false, region = 'cove', boss = false, motif = 'cove';
  let step = 0, nextAt = 0, timer = 0, duck = 1;
  const SCHED = 0.6;   // schedule this far ahead

  function voiceNote(kind, f, t, vol, dur) {
    const o = ac.createOscillator(), g = ac.createGain();
    let o2 = null;
    if (kind === 'bell') { o.type = 'sine'; o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2.76; dur *= 1.6; }
    else if (kind === 'wood') { o.type = 'square'; dur = 0.12; vol *= 0.5; }
    else if (kind === 'marimba') { o.type = 'sine'; o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 4; dur = Math.min(dur, 0.5); }
    else if (kind === 'pad') { o.type = 'triangle'; o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 1.004; }
    else { o.type = 'triangle'; o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2.003; }
    o.frequency.value = f;
    const attack = kind === 'pad' ? 0.35 : 0.008;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); if (o2) { const g2 = ac.createGain(); g2.gain.value = kind === 'marimba' ? 0.15 : 0.25; o2.connect(g2); g2.connect(g); o2.start(t); o2.stop(t + dur + 0.05); }
    g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  function schedule() {
    if (!ac || !on) return;
    const m = MOTIFS[motif] || MOTIFS.cove;
    if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05;
    while (nextAt < ac.currentTime + SCHED) {
      const n = m.tune[step % m.tune.length], b = m.bass[step % m.bass.length];
      if (n) voiceNote(m.voice, NOTE(n), nextAt, 0.45, m.beat * 2.4);
      if (b) voiceNote(m.voice === 'wood' ? 'pluck' : m.voice, NOTE(b), nextAt, 0.3, m.beat * 3.5);
      step++; nextAt += m.beat;
    }
  }
  function level() { if (bus) bus.gain.setTargetAtTime(on && started && !document.hidden ? 0.055 * duck : 0, ac.currentTime, 0.3); }
  function start() {
    if (started) return true;
    ac = audio(); if (!ac) return false;
    const o = output(); bus = ac.createGain(); bus.gain.value = 0; bus.connect(o);
    started = true; level();
    timer = setInterval(() => {
      const d = voiceBusy() ? 0.3 : 1; if (d !== duck) { duck = d; level(); }
      schedule();
    }, 200);
    schedule();
    return true;
  }
  document.addEventListener('visibilitychange', level);
  function pick() { const m = motifFor(region, boss); if (m !== motif) { motif = m; step = 0; } }
  return {
    start,
    setOn(b) { on = !!b; level(); },
    setRegion(r) { region = r || 'cove'; pick(); },
    setBoss(b) { boss = !!b; pick(); },
    stop() { clearInterval(timer); started = false; if (bus) bus.disconnect(); },
    snapshot: () => ({ started, on, motif, region, boss, duck }),
  };
}
