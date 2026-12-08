/* Chowdie's Hawker Stall: question generators. Pure functions only (no DOM, no storage, no Math.random):
   every question comes from (mode, stage, rng), so tests can replay any round from a seed.
   Used by the game in the browser (window.HawkerQ) and by test/questions.test.mjs in Node.

   Stage rules (design: docs/superpowers/specs/2026-12-08-hawker-stall-game-design.md). Built so far:
   | mode | stage | kind  | rule                                                                  | answer      |
   |------|-------|-------|-----------------------------------------------------------------------|-------------|
   | p1   | 1     | count | the tray has 10 each of two dishes; a customer orders n of one of them,| n of that   |
   |      |       |       | 2 ≤ n ≤ 10; the plate must hold exactly n of it and none of the other  | dish, 0 else|
   | p3   | 1     | times | a plates with b satay sticks on each, a in 2..10, b in {6, 7}          | a × b       |
   Later stages (p1: count to 20, add, subtract, coins; p3: ×8 ×9, sharing with remainders, bills,
   change, two-step) are added here as the story team settles their rules.
   Each stage is 8 customers. Right on the first try scores 1 point, right on the second try (after the picture hint)
   scores ½, and a stage is passed with at least 6 points. So the hint is a real help, but guessing cannot pass. */
(function (root) {
  'use strict';

  /* small seeded generator (mulberry32), so a round can be replayed in tests */
  function rngFrom(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = (rng, list) => list[Math.floor(rng() * list.length)];

  const CUSTOMERS = 8, PASS = 6, CUSTOMER_FACES = 6;
  const COUNTABLE = ['satay', 'currypuff', 'kaya', 'chicken', 'prata'];  // dishes you can count out one by one
  const TRAY_EACH = 10;  // the tray offers 10 of each of two dishes: reading the order and counting only that dish

  const STAGES = {
    p1: [
      { stage: 1, title: 'Count it out', kind: 'count', input: 'tray', ready: true },
      { stage: 2, title: 'More to count', kind: 'count20', ready: false },
      { stage: 3, title: 'And some more', kind: 'add', ready: false },
      { stage: 4, title: 'Pay with coins', kind: 'coins', ready: false },
      { stage: 5, title: 'Busy lunchtime', kind: 'mixed', ready: false },
    ],
    p3: [
      { stage: 1, title: 'Satay plates', kind: 'times', input: 'keypad', ready: true },
      { stage: 2, title: 'Bigger orders', kind: 'times89', ready: false },
      { stage: 3, title: 'Share the sticks', kind: 'share', ready: false },
      { stage: 4, title: 'Bills and change', kind: 'change', ready: false },
      { stage: 5, title: 'Two-step orders', kind: 'twostep', ready: false },
    ],
  };

  /* one question; `avoid` is the previous answer, so the same number does not come twice in a row */
  function question(mode, stage, rng, avoid) {
    const customer = int(rng, 1, CUSTOMER_FACES);
    if (mode === 'p1' && stage === 1) {
      let n; do { n = int(rng, 2, 10); } while (n === avoid);
      const dish = pick(rng, COUNTABLE); let other; do { other = pick(rng, COUNTABLE); } while (other === dish);
      return { mode, stage, kind: 'count', customer, dish, other, n, answer: n, input: 'tray', trayEach: TRAY_EACH };
    }
    if (mode === 'p3' && stage === 1) {
      let a, b; do { a = int(rng, 2, 10); b = pick(rng, [6, 7]); } while (a * b === avoid);
      return { mode, stage, kind: 'times', customer, dish: 'satay', plates: a, each: b, answer: a * b, input: 'keypad', maxDigits: 3 };
    }
    throw new Error('stage not built yet: ' + mode + ' ' + stage);
  }

  /* a stage's 8 customers */
  function round(mode, stage, rng) {
    const qs = []; let last = null;
    for (let k = 0; k < CUSTOMERS; k++) { const q = question(mode, stage, rng, last); qs.push(q); last = q.answer; }
    return qs;
  }

  /* is this response right?
     tray: response is what is on the plate, { [dishId]: count }; exactly q.n of q.dish and nothing else.
     keypad: response is the whole number typed. */
  function check(q, response) {
    if (q.input === 'tray') {
      if (!response || typeof response !== 'object') return false;
      return Object.keys(response).every(k => k === q.dish ? response[k] === q.n : !response[k]) && response[q.dish] === q.n;
    }
    return Number.isInteger(response) && response === q.answer;
  }

  /* the words, built from the question and the story team's content (window.HAWKER_CONTENT) */
  function words(q, content) {
    const d = (content && content.dishes || []).find(x => x.id === q.dish) || { name: q.dish, unit: q.dish, plural: q.dish + 's' };
    if (q.kind === 'count') return { order: `${q.n} ${q.n === 1 ? d.unit : d.plural}, please!`, ask: `Put ${q.n} ${q.n === 1 ? d.unit : d.plural} on the plate.` };
    if (q.kind === 'times') return { order: `${q.plates} plates of satay, please. ${q.each} sticks on each plate!`, ask: `How many satay sticks is that altogether?` };
    return { order: '', ask: '' };
  }

  /* the picture hint after a wrong first try: numbers only, the game draws them */
  function hint(q, response) {
    if (q.kind === 'count') {
      const got = (response && response[q.dish]) || 0, extra = response ? Object.keys(response).filter(k => k !== q.dish && response[k] > 0).length > 0 : false;
      const say = extra ? `Only the food they ordered goes on the plate. Take the others off, then count again.`
        : got > q.n ? `That's too many. Take some off and count again, one by one.` : `That's not enough yet. Count them one by one as you put them on.`;
      return { type: 'frame', n: q.n, got, extra, say };
    }
    if (q.kind === 'times') return { type: 'groups', groups: q.plates, each: q.each, say: `${q.plates} plates of ${q.each}. Count in ${q.each}s, one plate at a time.` };
    return { type: 'none', say: '' };
  }

  /* how a round went: 1 point for right first time, ½ for right after the hint; 6 points pass */
  function result(outcomes) {
    const points = outcomes.reduce((n, o) => n + (o === 'first' ? 1 : o === 'second' ? 0.5 : 0), 0);
    const served = outcomes.filter(o => o === 'first' || o === 'second').length;
    return { points, served, of: CUSTOMERS, passed: points >= PASS, perfect: outcomes.every(o => o === 'first') };
  }

  const api = { rngFrom, STAGES, CUSTOMERS, PASS, TRAY_EACH, question, round, check, words, hint, result };
  root.HawkerQ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
