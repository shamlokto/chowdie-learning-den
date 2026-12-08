/* Chowdie's Hawker Stall (Megan, P2–P3): question generators, answer checks and hints. Pure functions only.
   Rules ported from the story team's games/hawker-stall/content.json and tools/make-content.py (same wording, same
   ranges); prices are integer cents. window.HawkerQ in the browser; require()-able in Node for the tests.

   | stage | level | customers                                                                                       |
   |-------|-------|-------------------------------------------------------------------------------------------------|
   | 1     | P2    | 1–8 times_p2: g = 2–10 plates × 2, 3, 4, 5 or 10                                                |
   | 2     | P2    | 1–4 add_1000 (a 100–899, b 10…999−a); 5–8 subtract_1000 (a 200–999, b 10…a−1)                   |
   | 3     | P2    | 1–4 count_money (3–7 notes and coins, $1–$10); 5–8 bill_dollars_p2 (two whole-dollar dishes:    |
   |       |       | total, or change from a $10 note)                                                               |
   | 4     | P3    | 1–3 times_table (2–10 × 6–9); 4–5 multiply 2-digit × 1-digit; 6 3-digit × 1-digit;              |
   |       |       | 7–8 divide_remainder (10–99 onto 2–9 plates)                                                    |
   | 5     | P3    | 1–2 bill (2–3 dishes); 3–5 change (1–3 dishes; $5, $10, two $10 notes or $50);                  |
   |       |       | 6–7 two_step_money (add, then change); 8 two_step_whole (multiply, then subtract)               |
   Answers: number pad (whole numbers), money pad (integer cents, shown $x.yz) or two boxes (each plate, left over).
   8 customers a stage; 1 point first try, ½ after the picture hint; 6 points pass. */
(function (root) {
  'use strict';
  const core = root.DenGameCore || (typeof require !== 'undefined' ? require('../shared/den-games-core.js') : null);
  const { int, pick, sample, dollars, money } = core;

  /* the menu (must match the story team's content.js; a test checks it) */
  const DISHES = [
    { id: 'chwee_kueh', one: 'chwee kueh', plural: 'chwee kueh', price: 60 },
    { id: 'satay', one: 'satay stick', plural: 'satay sticks', price: 80 },
    { id: 'roti_prata', one: 'roti prata', plural: 'roti prata', price: 120 },
    { id: 'kopi', one: 'cup of kopi', plural: 'cups of kopi', price: 140 },
    { id: 'curry_puff', one: 'curry puff', plural: 'curry puffs', price: 160 },
    { id: 'ice_kachang', one: 'bowl of ice kachang', plural: 'bowls of ice kachang', price: 300, whole: true },
    { id: 'chicken_rice', one: 'plate of chicken rice', plural: 'plates of chicken rice', price: 400, whole: true },
    { id: 'char_kway_teow', one: 'plate of char kway teow', plural: 'plates of char kway teow', price: 500, whole: true },
  ];
  const D = Object.fromEntries(DISHES.map(d => [d.id, d]));
  const ALL = DISHES.map(d => d.id), WHOLE = DISHES.filter(d => d.whole).map(d => d.id);
  const N = (n, id) => `${n} ${n === 1 ? D[id].one : D[id].plural}`;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const PAY = { 500: 'a $5 note', 1000: 'a $10 note', 2000: 'two $10 notes', 5000: 'a $50 note' };  // no ordinary $20 note in Singapore
  const coinName = c => (c >= 100 ? `$${c / 100}` : `${c}¢`);
  const WORD = { 1: 'one', 2: 'two', 3: 'three' };
  const digits = n => String(n).length;

  /* ---- one generator per question type ---- */
  const TYPES = {
    times_p2(rng) {
      const each = pick(rng, [2, 3, 4, 5, 10]), g = int(rng, 2, 10), dish = pick(rng, ['satay', 'curry_puff', 'chwee_kueh']);
      return { input: 'number', hint: 'times', params: { plates: g, each, dish }, answer: g * each,
        prompt: `${g} plates, ${N(each, dish)} on each plate. How many ${D[dish].plural} altogether?` };
    },
    add_1000(rng) {
      const a = int(rng, 100, 899), b = int(rng, 10, 999 - a);
      return { input: 'number', hint: 'add', params: { a, b, dish: 'curry_puff' }, answer: a + b,
        prompt: `We baked ${a} curry puffs this morning and ${b} more after lunch. How many curry puffs altogether?` };
    },
    subtract_1000(rng) {
      const a = int(rng, 200, 999), b = int(rng, 10, a - 1);
      return { input: 'number', hint: 'sub', params: { a, b, dish: 'satay' }, answer: a - b,
        prompt: `We had ${a} satay sticks. We sold ${b}. How many satay sticks are left?` };
    },
    count_money(rng) {
      let pieces, tot, n;
      do {
        pieces = { 500: int(rng, 0, 1), 200: int(rng, 0, 2), 100: int(rng, 0, 2), 50: int(rng, 0, 1), 20: int(rng, 0, 3), 10: int(rng, 0, 2), 5: int(rng, 0, 1) };
        tot = Object.entries(pieces).reduce((s, [k, v]) => s + k * v, 0); n = Object.values(pieces).reduce((s, v) => s + v, 0);
      } while (!(tot >= 100 && tot <= 1000 && n >= 3 && n <= 7));
      const parts = Object.keys(pieces).map(Number).sort((x, y) => y - x).filter(k => pieces[k])
        .map(k => `${WORD[pieces[k]]} ${coinName(k)} ${k >= 200 ? 'note' : 'coin'}${pieces[k] > 1 ? 's' : ''}`);
      const kept = Object.fromEntries(Object.entries(pieces).filter(([, v]) => v));
      return { input: 'money', hint: 'coins', params: { pieces_cents: kept }, answer: tot,
        prompt: `The customer pays with ${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}. How much money is that?` };
    },
    bill_dollars_p2(rng) {
      const a = pick(rng, WHOLE), b = pick(rng, WHOLE), pa = D[a].price / 100, pb = D[b].price / 100;
      const one = (id, p) => `one ${D[id].one} ($${p})`;
      if (rng() < 0.5) return { input: 'number', hint: 'bill', params: { items: [a, b], pays: null }, answer: pa + pb, unit: '$',
        prompt: `${cap(one(a, pa))} and ${one(b, pb)}. How many dollars altogether?` };
      return { input: 'number', hint: 'change', params: { items: [a, b], pays: 10 }, answer: 10 - (pa + pb), unit: '$',
        prompt: `${cap(one(a, pa))} and ${one(b, pb)}. I pay with a $10 note. How many dollars of change?` };
    },
    times_table(rng) {
      const each = pick(rng, [6, 7, 8, 9]), g = int(rng, 2, 10);
      return { input: 'number', hint: 'times', params: { plates: g, each, dish: 'satay' }, answer: g * each,
        prompt: `${g} plates, ${each} satay sticks on each plate. How many sticks?` };
    },
    multiply_2digit(rng) { return mult(rng, 12, 99); },
    multiply_3digit(rng) { return mult(rng, 100, 999); },
    divide_remainder(rng) {
      const n = int(rng, 10, 99), d = int(rng, 2, 9);
      return { input: 'divide', hint: 'share', params: { sticks: n, plates: d, dish: 'satay' }, answer: { each: Math.floor(n / d), left: n % d },
        prompt: `Share ${n} satay sticks equally onto ${d} plates. How many on each plate, and how many are left over?` };
    },
    bill(rng) {
      const items = sample(rng, ALL, int(rng, 2, 3)), tot = items.reduce((s, i) => s + D[i].price, 0);
      const lst = items.map(i => `one ${D[i].one} (${dollars(D[i].price)})`).join(', ');
      return { input: 'money', hint: 'bill', params: { items }, answer: tot, prompt: `${cap(lst)}. How much altogether?` };
    },
    change(rng) {
      let items, tot, notes;
      do { items = sample(rng, ALL, int(rng, 1, 3)); tot = items.reduce((s, i) => s + D[i].price, 0); notes = [500, 1000, 2000, 5000].filter(c => c > tot); } while (!notes.length);
      const note = rng() < 0.6 ? notes[0] : pick(rng, notes);
      const lst = items.map(i => `one ${D[i].one} (${dollars(D[i].price)})`).join(' and ');
      return { input: 'money', hint: 'change', params: { items, pays: note, bill: tot }, answer: note - tot,
        prompt: `${cap(lst)}. I pay with ${PAY[note]}. How much change?` };
    },
    two_step_money(rng) {
      let a, b, tot, note;
      do { [a, b] = sample(rng, ALL, 2); tot = D[a].price + D[b].price; note = pick(rng, [500, 1000, 2000, 5000]); } while (!(note > tot));
      return { input: 'money', hint: 'change', params: { items: [a, b], pays: note, bill: tot }, answer: note - tot, step1: tot,
        steps: [`Step 1: ${dollars(D[a].price)} + ${dollars(D[b].price)} = ?`, `Step 2: ${dollars(note)} − ? = ?`],
        prompt: `One ${D[a].one} (${dollars(D[a].price)}) and one ${D[b].one} (${dollars(D[b].price)}). I pay with ${PAY[note]}. How much change?` };
    },
    two_step_whole(rng) {
      const g = int(rng, 3, 9), each = int(rng, 6, 9), sold = int(rng, 2, g * each - 1);
      return { input: 'number', hint: 'times', params: { plates: g, each, sold, dish: 'satay' }, answer: g * each - sold, step1: g * each,
        steps: [`Step 1: ${g} × ${each} = ?`, `Step 2: ? − ${sold} = ?`],
        prompt: `We made ${g} plates of satay, ${each} sticks on each plate. We sold ${sold} sticks. How many sticks are left?` };
    },
  };
  function mult(rng, lo, hi) {
    const a = int(rng, lo, hi), b = int(rng, 2, 9), dish = pick(rng, ['curry_puff', 'chwee_kueh', 'satay']);
    return { input: 'number', hint: 'multiply', params: { per_order: a, orders: b, dish }, answer: a * b,
      prompt: `A school orders ${a} ${D[dish].plural} for its canteen. ${b} schools order the same. How many ${D[dish].plural} altogether?` };
  }

  const STAGES = [
    { stage: 1, level: 'P2', title: 'Plates of food', mix: Array(8).fill('times_p2') },
    { stage: 2, level: 'P2', title: 'Busy kitchen', mix: [...Array(4).fill('add_1000'), ...Array(4).fill('subtract_1000')] },
    { stage: 3, level: 'P2', title: 'Counting the money', mix: [...Array(4).fill('count_money'), ...Array(4).fill('bill_dollars_p2')] },
    { stage: 4, level: 'P3', title: 'Big orders', mix: ['times_table', 'times_table', 'times_table', 'multiply_2digit', 'multiply_2digit', 'multiply_3digit', 'divide_remainder', 'divide_remainder'] },
    { stage: 5, level: 'P3', title: 'Bills, change and two-step', mix: ['bill', 'bill', 'change', 'change', 'change', 'two_step_money', 'two_step_money', 'two_step_whole'] },
  ];
  const CUSTOMERS = 8, PASS = 6;

  /* the 8 customers of a stage; the same answer never comes twice in a row */
  function round(stage, rng) {
    const qs = []; let last = null;
    for (const type of STAGES[stage - 1].mix) {
      let q; do { q = make(type, rng); } while (JSON.stringify(q.answer) === last);
      qs.push(q); last = JSON.stringify(q.answer);
    }
    return qs;
  }
  function make(type, rng) {
    const q = TYPES[type](rng); q.type = type;
    q.maxDigits = q.input === 'money' ? 5 : q.input === 'divide' ? 2 : Math.max(2, digits(q.answer) + 1);  // a spare digit, so the length gives nothing away
    return q;
  }

  /* is this response right?  number: a whole number; money: integer cents; divide: {each, left} */
  function check(q, r) {
    if (q.input === 'divide') {
      if (!r || !Number.isInteger(r.each) || !Number.isInteger(r.left)) return false;
      const { sticks: n, plates: d } = q.params;
      return r.each * d + r.left === n && r.left >= 0 && r.left < d;
    }
    return Number.isInteger(r) && r === q.answer;
  }

  /* the hint for a wrong answer: which of Chowdie's lines, and the numbers for the picture (drawn by the game) */
  function hint(q, r) {
    const p = q.params;
    if (q.input === 'divide' && r && Number.isInteger(r.each) && Number.isInteger(r.left) && r.each * p.plates + r.left === p.sticks && r.left >= p.plates)
      return { key: 'remainder_too_big', picture: { type: 'share', sticks: p.sticks, plates: p.plates, left: r.left } };
    if (q.step1 != null && r === q.step1) return { key: 'two_step_one_step', picture: { type: 'steps', steps: q.steps } };
    switch (q.type) {
      case 'times_p2': case 'times_table': return { key: 'times', picture: { type: 'groups', groups: p.plates, each: p.each } };
      case 'add_1000': return { key: 'add', picture: { type: 'column', op: '+', a: p.a, b: p.b } };
      case 'subtract_1000': return { key: 'sub', picture: { type: 'column', op: '−', a: p.a, b: p.b } };
      case 'count_money': return { key: 'coins', picture: { type: 'money', pieces: p.pieces_cents } };
      case 'bill_dollars_p2': return p.pays ? { key: 'change', picture: { type: 'countup', from: D[p.items[0]].price + D[p.items[1]].price, to: p.pays * 100 } }
        : { key: 'bill', picture: { type: 'prices', prices: p.items.map(i => D[i].price) } };
      case 'multiply_2digit': case 'multiply_3digit': return { key: 'multiply', picture: { type: 'split', a: p.per_order, b: p.orders } };
      case 'divide_remainder': return { key: 'share', picture: { type: 'share', sticks: p.sticks, plates: p.plates } };
      case 'bill': return { key: 'bill', picture: { type: 'prices', prices: p.items.map(i => D[i].price) } };
      case 'change': return { key: 'change', picture: { type: 'countup', from: p.bill, to: p.pays } };
      case 'two_step_money': return { key: 'change', picture: { type: 'steps', steps: q.steps } };
      case 'two_step_whole': return { key: 'times', picture: { type: 'steps', steps: q.steps } };
    }
    return { key: q.hint, picture: { type: 'none' } };
  }

  /* how to say the right answer after a second miss */
  function answerText(q) {
    if (q.input === 'divide') return `${q.answer.each} on each plate, ${q.answer.left} left over`;
    if (q.input === 'money') return dollars(q.answer);
    return q.unit === '$' ? `$${q.answer}` : String(q.answer);
  }

  const api = { DISHES, TYPES: Object.keys(TYPES), STAGES, CUSTOMERS, PASS, round, make, check, hint, answerText, dollars, money };
  root.HawkerQ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
