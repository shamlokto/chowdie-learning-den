/* Den Island's P3 length (the River): question generators, answer checks and hints. Pure functions only.
   Wording follows docs/curriculum/sources.md (P3 Measurement 1.1-1.3: length in compound units, convert m <-> cm).
   window.P3LengthQ in the browser; require()-able in Node.

   Lengths are whole centimetres, written the P3 way: "2 m 35 cm" or "235 cm". Never decimals (2.35 m), never rounding.
   Every compound length has a cm part from 1 to 99 (never "2 m 0 cm"), and at most 9 m.
   One question is one bridge: the child picks planks from a pile, and the planks' lengths are the choices. All planks are the
   same size and colour, so the answer cannot be guessed from how a plank looks.

   | stage | the gap                                                        | the child picks                     |
   |-------|----------------------------------------------------------------|-------------------------------------|
   | 1     | read a block ruler: whole metres, then the cm strip (5 cm steps) | the plank of that length (1 of 6)   |
   | 2     | change 2 m 35 cm into cm, or 235 cm into m and cm              | the plank that matches (1 of 6)     |
   | 3     | join two lengths, take one from a gap, or fill a gap with two  | 1 of 6 (join, take away) or 2 of 8  |

   Answers are positions in the pile (params.tray, in cm). check(): the picked planks add up to params.gap, exactly one set of
   planks does, and all the planks in a pile have different lengths. Six gaps a river; 1 point right first time, 1/2 after the
   hint; 5 points cross it (DenGameCore.score). Stage 3 alternates sums that need regrouping with sums that do not. */
(function (root) {
  'use strict';
  const core = root.DenGameCore || (typeof require !== 'undefined' ? require('../../../shared/den-games-core.js') : null);
  const { int, sample } = core;

  const STAGES = [
    { stage: 1, level: 'P3', title: 'Read the ruler' },
    { stage: 2, level: 'P3', title: 'Change the unit' },
    { stage: 3, level: 'P3', title: 'Fill the gap' },
  ];
  const GAPS = 6, PASS = 5, TRAY = 6, PAIR_TRAY = 8, MAX_CM = 999;

  /* 2 m 35 cm, 35 cm, 2 m (form 'compound'); 235 cm (form 'cm') */
  function label(cm, form = 'compound') {
    if (form === 'cm') return `${cm} cm`;
    const m = Math.floor(cm / 100), c = cm % 100;
    return m && c ? `${m} m ${c} cm` : m ? `${m} m` : `${c} cm`;
  }
  const validCompound = v => Number.isInteger(v) && v >= 1 && v <= MAX_CM && v % 100 !== 0;
  const validCm = v => Number.isInteger(v) && v >= 1 && v <= MAX_CM;
  const swap = b => (b % 10) * 10 + Math.floor(b / 10);   // 35 -> 53, 50 -> 5

  const shuffle = (rng, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* the right length and distractors (a pool of plausible slips, then a few steps either side if the pool is short), shuffled */
  function pile(rng, right, slips, form, accept = () => true, n = TRAY) {
    const ok = v => (form === 'cm' ? validCm(v) : validCompound(v)) && accept(v);
    const seen = new Set([right]), pool = [];
    for (const v of slips) if (ok(v) && !seen.has(v)) { seen.add(v); pool.push(v); }
    const picks = sample(rng, pool, n - 1);
    for (let k = 1; picks.length < n - 1 && k < 60; k++) for (const v of [right + 5 * k, right - 5 * k]) if (picks.length < n - 1 && ok(v) && !seen.has(v)) { seen.add(v); picks.push(v); }
    return shuffle(rng, [right, ...picks]);
  }
  const base = (stage, kind, need, form, target, tray, extra) => ({
    stage, kind, input: 'tray', need, form, hint: kind + '_wrong',
    params: { gap: target, tray, ...extra }, answer: [], prompt: '',
  });

  // ---------- stage 1: read the ruler ----------
  function read(rng) {
    const a = int(rng, 1, 4), b = 5 * int(rng, 1, 19), L = a * 100 + b;
    // a metre block counted wrong, a tick read one or two marks out, the two digits of the cm swapped
    const tray = pile(rng, L, [L - 100, L + 100, L - 10, L + 10, L - 5, L + 5, a * 100 + swap(b), L - 100 + 5, L + 100 - 5, L - 15, L + 15], 'compound');
    const q = base(1, 'read', 1, 'compound', L, tray, { metres: a, cm: b });
    q.answer = [L]; q.prompt = 'How long is the gap? Read the block ruler.';
    return q;
  }

  // ---------- stage 2: change the unit ----------
  function toCm(rng) {
    const a = int(rng, 1, 9), b = int(rng, 1, 99), L = a * 100 + b;
    // the cm tens and ones run together (25 for 2 m 5 cm), the metres forgotten or counted one too many, the digits swapped
    const tray = pile(rng, L, [10 * a + b, 100 * a, 100 * a + 10 * b, 100 * a + swap(b), 100 * b + a, 100 * (a + 1) + b, 100 * (a - 1) + b, L + 10, L - 10], 'cm');
    const q = base(2, 'to_cm', 1, 'cm', L, tray, { metres: a, cm: b });
    q.answer = [L]; q.prompt = `Change ${label(L)} into cm. Pick the plank.`;
    return q;
  }
  function toM(rng) {
    const a = int(rng, 1, 9), b = int(rng, 1, 99), L = a * 100 + b;
    const tray = pile(rng, L, [100 * a + swap(b), 100 * (a + 1) + b, 100 * (a - 1) + b, L + 10, L - 10, L + 5, L - 5, 100 * a + (b > 50 ? b - 50 : b + 50)], 'compound');
    const q = base(2, 'to_m', 1, 'compound', L, tray, { metres: a, cm: b });
    q.answer = [L]; q.prompt = `Change ${L} cm into m and cm. Pick the plank.`;
    return q;
  }

  // ---------- stage 3: join, take away, fill ----------
  const cmPart = v => v % 100;
  const rnd = int;
  function join(rng, regroup) {
    for (;;) {
      const x = rnd(rng, 30, 399), y = rnd(rng, 30, 399), T = x + y;
      if (!validCompound(x) || !validCompound(y) || !validCompound(T) || T > 699) continue;
      if ((cmPart(x) + cmPart(y) >= 100) !== regroup) continue;
      const tray = pile(rng, T, [T + 100, T - 100, T + 10, T - 10, Math.abs(x - y), Math.max(x, y), T + 20, T - 20], 'compound');
      const q = base(3, 'join', 1, 'compound', T, tray, { laid: [x, y] });
      q.answer = [T]; q.prompt = `Two planks go end to end: ${label(x)} and ${label(y)}. Pick a plank as long as both.`;
      return q;
    }
  }
  function rest(rng, borrow) {
    for (;;) {
      const x = rnd(rng, 30, 399), R = rnd(rng, 30, 399), G = x + R;
      if (!validCompound(x) || !validCompound(R) || !validCompound(G) || G > 699) continue;
      if ((cmPart(G) < cmPart(x)) !== borrow) continue;
      // the smaller cm taken from the larger whichever way round (3 m 45 cm for 2 m 55 cm); no plank is as long as the whole gap
      const noBorrow = 100 * (Math.floor(G / 100) - Math.floor(x / 100)) + Math.abs(cmPart(G) - cmPart(x));
      const tray = pile(rng, R, [R + 100, R - 100, R + 10, R - 10, x, noBorrow, R + 20, R - 20], 'compound', v => v < G);
      const q = base(3, 'rest', 1, 'compound', R, tray, { total: G, laid: [x] });
      q.answer = [R]; q.prompt = `The gap is ${label(G)}. One plank of ${label(x)} is laid. Pick the plank for the rest.`;
      return q;
    }
  }
  const pairs = (tray, G) => { const out = []; for (let i = 0; i < tray.length; i++) for (let j = i + 1; j < tray.length; j++) if (tray[i] + tray[j] === G) out.push([i, j]); return out; };
  function fill(rng) {
    for (;;) {
      const p = rnd(rng, 20, 330), q2 = rnd(rng, 20, 330), G = p + q2;
      if (!validCompound(p) || !validCompound(q2) || p === q2 || !validCompound(G) || G > 699) continue;
      const tray = [p, q2]; let guard = 0;
      while (tray.length < PAIR_TRAY && guard++ < 300) {
        const x = rnd(rng, 20, 450);
        if (!validCompound(x) || tray.includes(x)) continue;
        if (pairs(tray.concat(x), G).length === 1) tray.push(x);
      }
      if (tray.length < PAIR_TRAY) continue;
      const shuffled = shuffle(rng, tray), [i, j] = pairs(shuffled, G)[0];
      const q = base(3, 'fill', 2, 'compound', G, shuffled, {});
      q.answer = [shuffled[i], shuffled[j]]; q.prompt = `The gap is ${label(G)}. Pick two planks that fill it exactly.`;
      return q;
    }
  }

  const ROUNDS = {
    1: [rng => read(rng), rng => read(rng), rng => read(rng), rng => read(rng), rng => read(rng), rng => read(rng)],
    2: [rng => toCm(rng), rng => toM(rng), rng => toCm(rng), rng => toM(rng), rng => toCm(rng), rng => toM(rng)],
    3: [rng => join(rng, false), rng => rest(rng, false), rng => fill(rng), rng => join(rng, true), rng => rest(rng, true), rng => fill(rng)],
  };
  const keyOf = q => q.prompt + JSON.stringify(q.params.gap);
  /* a river: its 6 gaps, never the same question twice in a row */
  function round(stage, rng) {
    let last = null;
    return ROUNDS[stage].map(make => { let q; do { q = make(rng); } while (keyOf(q) === last); last = keyOf(q); return q; });
  }

  /* r: the picked planks, as positions in the pile */
  function check(q, r) {
    if (!q || !q.params || !Array.isArray(r) || r.length !== q.need || new Set(r).size !== r.length) return false;
    if (!r.every(i => Number.isInteger(i) && i >= 0 && i < q.params.tray.length)) return false;
    return r.reduce((s, i) => s + q.params.tray[i], 0) === q.params.gap;
  }
  /* every set of planks that fills the gap (a test asserts there is exactly one) */
  function working(q) {
    const t = q.params.tray, out = [];
    if (q.need === 1) t.forEach((v, i) => { if (v === q.params.gap) out.push([i]); });
    else out.push(...pairs(t, q.params.gap));
    return out;
  }

  /* the hint after a wrong pile: Chowdie's words (lines) and a picture for DenGame.drawHint. Method only: it never names the
     right plank or a total that is the answer. Each line has at most one "=". Stage 3 "fill" says only whether the child's own
     two planks are longer or shorter than the gap. */
  function hint(q, r) {
    const t = q.params.tray, picks = (Array.isArray(r) ? r : []).filter(i => Number.isInteger(i) && i >= 0 && i < t.length).map(i => t[i]);
    const steps = lines => ({ type: 'steps', steps: lines });
    switch (q.kind) {
      case 'read': return { key: q.hint, picture: steps(['1 m = 100 cm', 'Count the metre blocks first.', 'Then read the cm strip, from 0.']),
        lines: ['Count the metre blocks first. Then read the cm on the strip, from 0. Look at the numbers along it.'] };
      case 'to_cm': return { key: q.hint, picture: steps(['1 m = 100 cm', 'Change the metres to cm first.', 'Then add the cm.']),
        lines: ['Change the metres to cm first. Then add the cm. Mind the zeros!'] };
      case 'to_m': return { key: q.hint, picture: steps(['100 cm = 1 m', 'Count the hundreds in the cm.', 'The cm left over are the cm.']),
        lines: ['Count the hundreds in the cm. Each 100 cm is 1 m. The cm left over stay as cm.'] };
      case 'join': return { key: q.hint, picture: steps(['Add the cm first.', '100 cm = 1 m', 'Then add the m.']),
        lines: ['Add the cm first. If they make 100 cm or more, change 100 cm into 1 m. Then add the metres.'] };
      case 'rest': return { key: q.hint, picture: steps(['Take away the cm first.', 'Cannot? Change 1 m into 100 cm.', 'Then take away the m.']),
        lines: ['Take away the cm first. If you cannot, change 1 m into 100 cm. Then take away the metres.'] };
      default: {   // fill
        const total = picks.length === q.need ? picks.reduce((a, b) => a + b, 0) : null;
        const lead = total === null ? 'Pick two planks that fill the gap.' : total > q.params.gap ? 'Those two planks are longer than the gap.' : 'Those two planks are shorter than the gap.';
        return { key: q.hint, picture: steps(['Add the two planks.', 'Do they fill the gap exactly?', 'Is it longer or shorter?']),
          lines: [lead + ' Try a different pair.'] };
      }
    }
  }
  const answerText = q => q.need === 2 ? q.answer.map(v => label(v, q.form)).join(' and ') : label(q.answer[0], q.form);

  const api = { STAGES, GAPS, PASS, TRAY, PAIR_TRAY, round, check, working, hint, answerText, label, validCompound };
  root.P3LengthQ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
