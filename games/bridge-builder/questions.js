/* Wala's Bridge Builder (Willis, P1): question generators, answer checks and hints. Pure functions only.
   Rules ported from the story team's games/bridge-builder/content.json and tools/make-content.py (same wording, same ranges).
   window.BridgeQ in the browser; require()-able in Node for the tests.

   | river | title             | 6 gaps                                                                              |
   |-------|-------------------|-------------------------------------------------------------------------------------|
   | 1     | Little stream     | bond: gap 3–10, pick 2 planks (1–9) from the tray                                   |
   | 2     | Wide stream       | bond: gap 11–20, pick 2 planks (1–10) from the tray                                 |
   | 3     | Three-plank river | gaps 1–2 add three laid planks · 3–4 pick 3 planks for a gap of 8–20 · 5–6 equal planks |
   | 4     | Measuring river   | gaps 1–2 warm-up: 3–15 paper clips, blocks or pencils · 3–6 a cm ruler, s to s+n cm  |
   | 5     | Big river         | gaps 1–3 read tens and ones · 4–6 fill a gap of 20–100 with ten- and one-planks      |

   Answers: tray gaps take the chosen planks (any planks of the right number adding to the gap are right); number gaps
   take a whole number from the pad; tens-and-ones gaps take {tens, ones} (any mix totalling the gap is right).
   Trays: the story team's rule (one working set plus others) with two changes so random tapping cannot cross a river:
   8 planks for a pair and 7 for three (instead of 5 and 6), and exactly one working pair (or three) in the tray.
   With 5 planks random tapping crossed river 2 in about 1 of 10,000 tries; with 8, about 1 in a million. Scoring: 1 point first try, ½ after
   the picture hint; a river is crossed with 5 points from its 6 gaps. */
(function (root) {
  'use strict';
  const core = root.DenGameCore || (typeof require !== 'undefined' ? require('../shared/den-games-core.js') : null);
  const { int, pick } = core;
  const TRAY = { bond: 8, fill_three: 7 };  // 28 pairs / 35 threes, one of which works

  const combos = (arr, k, from = 0, acc = [], out = []) => {
    if (acc.length === k) { out.push(acc.slice()); return out; }
    for (let i = from; i < arr.length; i++) { acc.push(i); combos(arr, k, i + 1, acc, out); acc.pop(); }
    return out;
  };
  /* every set of k planks (by position in the tray) that adds up to the gap */
  const working = (tray, k, gap) => combos(tray, k).filter(ix => ix.reduce((s, i) => s + tray[i], 0) === gap);
  const shuffle = (rng, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function bond(rng, river) {
    const [nlo, nhi, plo, phi] = river === 1 ? [3, 10, 1, 9] : [11, 20, 1, 10];
    for (;;) {
      const n = int(rng, nlo, nhi), a = int(rng, Math.max(plo, n - phi), Math.min(phi, n - plo)), tray = [a, n - a];
      if (n - a < plo || n - a > phi) continue;
      let guard = 0;
      while (tray.length < TRAY.bond && guard++ < 200) {
        const x = int(rng, plo, phi), t = tray.concat(x);
        if (working(t, 2, n).length === 1) tray.push(x);
      }
      if (tray.length < TRAY.bond) continue;
      shuffle(rng, tray);
      return { kind: 'bond', input: 'tray', need: 2, hint: river === 1 ? 'bond10_wrong' : 'bond20_wrong', params: { gap: n, tray },
        prompt: `The gap is ${n} units long. Pick two planks that fill it exactly.`, answer: working(tray, 2, n)[0].map(i => tray[i]) };
    }
  }
  function fillThree(rng) {
    for (;;) {
      const n = int(rng, 8, 20), a = int(rng, 1, 9), b = int(rng, 1, 9), c = n - a - b;
      if (c < 1 || c > 9) continue;
      const tray = [a, b, c]; let guard = 0;
      while (tray.length < TRAY.fill_three && guard++ < 300) {
        const x = int(rng, 1, 9), t = tray.concat(x);
        if (working(t, 3, n).length === 1) tray.push(x);
      }
      if (tray.length < TRAY.fill_three) continue;
      shuffle(rng, tray);
      return { kind: 'fill_three', input: 'tray', need: 3, hint: 'add3_wrong', params: { gap: n, tray },
        prompt: `The gap is ${n} units long. Pick three planks that fill it exactly.`, answer: working(tray, 3, n)[0].map(i => tray[i]) };
    }
  }
  function addThree(rng) {
    let a, b, c; do { a = int(rng, 1, 9); b = int(rng, 1, 9); c = int(rng, 1, 9); } while (a + b + c < 6 || a + b + c > 20);
    return { kind: 'add_three', input: 'number', hint: 'add3_wrong', params: { planks: [a, b, c] },
      prompt: `Wala lays three planks: ${a}, ${b} and ${c} units long. How long is the bridge?`, answer: a + b + c };
  }
  function equal(rng) {
    const g = int(rng, 2, 5), k = int(rng, 2, 5);
    return { kind: 'equal_planks', input: 'number', hint: 'equal_wrong', params: { planks: g, each: k },
      prompt: `Wala lays ${g} planks, each ${k} units long. How long is the bridge?`, answer: g * k };
  }
  const UNITS = { 'paper clips': '📎', blocks: '🧱', pencils: '✏️' };
  function measure(rng) {
    const n = int(rng, 3, 15), unit = pick(rng, Object.keys(UNITS));
    return { kind: 'measure_units', input: 'number', hint: 'measure_wrong', params: { length: n, unit, icon: UNITS[unit] },
      prompt: `How many ${unit} long is the gap?`, answer: n };
  }
  function measureCm(rng) {  // MOE 2021 P1: length in cm with a ruler; the gap runs from s to s + n cm
    const s = rng() < 0.6 ? 0 : int(rng, 1, 5), n = int(rng, 2, 15);
    return { kind: 'measure_cm', input: 'number', hint: 'measure_wrong', params: { ruler_start_cm: s, ruler_end_cm: s + n },
      prompt: 'How long is the gap? Use the ruler.', answer: n };  // no readings in the words: reading the ruler is the skill
  }
  function readTens(rng) {
    const t = int(rng, 1, 9), o = int(rng, 0, 9);
    return { kind: 'tens_ones_read', input: 'number', hint: 'tens_ones_wrong', params: { tens: t, ones: o },
      prompt: `Wala has ${t} ten-plank${t !== 1 ? 's' : ''} and ${o} one-plank${o !== 1 ? 's' : ''}. How long is her bridge?`, answer: 10 * t + o };
  }
  function fillTens(rng) {
    const n = int(rng, 20, 100);
    return { kind: 'tens_ones_fill', input: 'tens', hint: 'tens_ones_wrong', params: { gap: n },
      prompt: `The gap is ${n} units long. Use ten-planks and one-planks to fill it.`, answer: { tens: Math.floor(n / 10), ones: n % 10 } };
  }

  const RIVERS = [
    { river: 1, title: 'Little stream', mix: ['bond', 'bond', 'bond', 'bond', 'bond', 'bond'] },
    { river: 2, title: 'Wide stream', mix: ['bond', 'bond', 'bond', 'bond', 'bond', 'bond'] },
    { river: 3, title: 'Three-plank river', mix: ['add_three', 'add_three', 'fill_three', 'fill_three', 'equal_planks', 'equal_planks'] },
    { river: 4, title: 'Measuring river', mix: ['measure_units', 'measure_units', 'measure_cm', 'measure_cm', 'measure_cm', 'measure_cm'] },
    { river: 5, title: 'Big river', mix: ['tens_ones_read', 'tens_ones_read', 'tens_ones_read', 'tens_ones_fill', 'tens_ones_fill', 'tens_ones_fill'] },
  ];
  const GAPS = 6, PASS = 5;

  function make(kind, river, rng) {
    const q = kind === 'bond' ? bond(rng, river) : kind === 'fill_three' ? fillThree(rng) : kind === 'add_three' ? addThree(rng)
      : kind === 'equal_planks' ? equal(rng) : kind === 'measure_units' ? measure(rng) : kind === 'measure_cm' ? measureCm(rng) : kind === 'tens_ones_read' ? readTens(rng) : fillTens(rng);
    if (q.input === 'number') q.maxDigits = String(q.answer).length + 1;  // a spare digit gives nothing away
    return q;
  }
  /* a river: its 6 gaps in the story team's order, never the same question twice in a row (compared with its numbers,
     as the cm question's words are always the same) */
  function round(river, rng) {
    let last = null;
    return RIVERS[river - 1].mix.map(kind => { let q, key; do { q = make(kind, river, rng); key = q.prompt + JSON.stringify(q.params); } while (key === last); last = key; return q; });
  }

  /* r: tray → array of tray positions; number → whole number; tens → {tens, ones} */
  function check(q, r) {
    if (q.input === 'tray') {
      if (!Array.isArray(r) || r.length !== q.need || new Set(r).size !== r.length) return false;
      if (!r.every(i => Number.isInteger(i) && i >= 0 && i < q.params.tray.length)) return false;
      return r.reduce((s, i) => s + q.params.tray[i], 0) === q.params.gap;
    }
    if (q.input === 'tens') return !!r && Number.isInteger(r.tens) && Number.isInteger(r.ones) && r.tens >= 0 && r.ones >= 0 && 10 * r.tens + r.ones === q.params.gap;
    return Number.isInteger(r) && r === q.answer;
  }

  /* the hint after a wrong answer: the line key (content.json hints) and the numbers for the picture */
  function hint(q) {
    const p = q.params;
    switch (q.kind) {
      case 'bond': {
        const [a, b] = q.answer;
        return q.hint === 'bond10_wrong' ? { key: q.hint, picture: { type: 'tenframe', whole: p.gap, a, b } }
          : { key: q.hint, picture: { type: 'jumpline', max: 20, jumps: [10, p.gap - 10] } };
      }
      case 'fill_three': case 'add_three': {
        const pl = q.kind === 'add_three' ? p.planks : q.answer, ix = [[0, 1], [0, 2], [1, 2]];
        const ten = ix.find(([i, j]) => pl[i] + pl[j] === 10);
        const join = ten || ix.slice().sort((x, y) => (pl[y[0]] + pl[y[1]]) - (pl[x[0]] + pl[x[1]]))[0];
        const rest = [0, 1, 2].find(k => !join.includes(k));
        return { key: 'add3_wrong', picture: { type: 'make10', first: [pl[join[0]], pl[join[1]]], last: pl[rest], gap: q.kind === 'fill_three' ? p.gap : null } };
      }
      case 'equal_planks': return { key: q.hint, picture: { type: 'runsum', each: p.each, count: p.planks } };
      case 'measure_units': return { key: q.hint, picture: { type: 'units', length: p.length, icon: p.icon, numbered: Math.min(3, p.length - 1) } };
      case 'measure_cm': { const n = p.ruler_end_cm - p.ruler_start_cm; return { key: q.hint, picture: { type: 'ruler', start: p.ruler_start_cm, end: p.ruler_end_cm, numbered: Math.min(3, n - 1) } }; }
      case 'tens_ones_read': return { key: q.hint, picture: { type: 'tensones', tens: p.tens, ones: p.ones } };
      default: return { key: q.hint, picture: { type: 'tensones', tens: q.answer.tens, ones: q.answer.ones, gap: p.gap } };
    }
  }
  const answerText = q => q.input === 'tray' ? q.answer.join(' + ') + ' = ' + q.params.gap
    : q.input === 'tens' ? `${q.answer.tens} ten-plank${q.answer.tens !== 1 ? 's' : ''} and ${q.answer.ones} one-plank${q.answer.ones !== 1 ? 's' : ''}` : String(q.answer);

  const api = { RIVERS, GAPS, PASS, TRAY, round, make, check, hint, working, answerText, UNITS };
  root.BridgeQ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
