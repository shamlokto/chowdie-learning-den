/* Chowdie's Hawker Stall (Megan): question generators, answer checks and hints. Pure functions only.
   Rules ported from the story team's games/hawker-stall/content.json and tools/make-content.py (552e00c: two modes,
   same wording, same ranges); prices are integer cents. window.HawkerQ in the browser; require()-able in Node.

   P2 mode                                                    | P3 mode
   1 Plates of food: 1–5 × 2/5/10, 6–8 ÷ (share_p2)            | 1 Satay by the plate: 1–4 × 6, 7; 5–8 × 8, 9
   2 More plates: 1–5 × 3/4, 6–8 ÷ 3/4                         | 2 School orders: 1–4 2-digit × 1-digit, 5–8 3-digit × 1-digit
   3 Busy kitchen: 1–4 add, 5–8 subtract within 1000           | 3 Fair shares: ÷ with remainder, 1–4 n = 10–99, 5–8 n = 100–999
   4 Counting the money: 1–4 count notes and coins to $10,     | 4 Bills and change: 1–4 bills of 2–3 dishes, 5–8 change
     5–8 two whole-dollar dishes (total in dollars)            |   ($5, $10, two $10 notes or $50)
   5 Giving change: change_p2 (cents from a $1 coin, dollars   | 5 Two-step orders: add then change, multiply then
     from a $5 or $10 note)                                    |   subtract, alternating
   Answers: number pad (whole numbers), money pad (integer cents, shown $x.yz) or two boxes (each, left over).
   8 customers a stage; 1 point first try, ½ after the picture hint; 6 points pass. P3 opens after P2 stage 5. */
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
    times_p2(rng, tables) {
      const each = pick(rng, tables), g = int(rng, 2, 10), dish = pick(rng, ['satay', 'curry_puff', 'chwee_kueh']);
      return { input: 'number', hint: 'times_wrong', params: { plates: g, each, dish }, answer: g * each,
        prompt: `${g} plates, ${N(each, dish)} on each plate. How many ${D[dish].plural} altogether?` };
    },
    share_p2(rng, tables) {
      const d = pick(rng, tables), q = int(rng, 2, 10), dish = pick(rng, ['curry_puff', 'chwee_kueh', 'satay']);
      return { input: 'number', hint: 'divide_wrong', params: { count: d * q, plates: d, dish }, answer: q,
        prompt: `Share ${d * q} ${D[dish].plural} equally onto ${d} plates. How many on each plate?` };
    },
    add_1000(rng) {
      const a = int(rng, 100, 899), b = int(rng, 10, 999 - a);
      return { input: 'number', hint: 'add_wrong', params: { a, b, dish: 'curry_puff' }, answer: a + b,
        prompt: `We baked ${a} curry puffs this morning and ${b} more after lunch. How many curry puffs altogether?` };
    },
    subtract_1000(rng) {
      const a = int(rng, 200, 999), b = int(rng, 10, a - 1);
      return { input: 'number', hint: 'subtract_wrong', params: { a, b, dish: 'satay' }, answer: a - b,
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
      return { input: 'number', hint: 'bill_wrong', params: { items: [a, b] }, answer: pa + pb, unit: '$',
        prompt: `${cap(one(a, pa))} and ${one(b, pb)}. How many dollars altogether?` };
    },
    change_p2(rng) {  // P2 keeps dollars and cents apart: cents from a $1 coin, or dollars from a $5 or $10 note
      const kind = pick(rng, ['cents', 'five', 'ten']);
      if (kind === 'cents') { const i = pick(rng, ['chwee_kueh', 'satay']), pr = D[i].price;
        return { input: 'number', hint: 'change_wrong', params: { items: [i], pays: 100, bill: pr }, answer: 100 - pr, unit: '¢',
          prompt: `One ${D[i].one} (${pr}¢). I pay with a $1 coin. How many cents of change?` }; }
      if (kind === 'five') { const i = pick(rng, ['ice_kachang', 'chicken_rice']), pr = D[i].price / 100;
        return { input: 'number', hint: 'change_wrong', params: { items: [i], pays: 500, bill: pr * 100 }, answer: 5 - pr, unit: '$',
          prompt: `One ${D[i].one} ($${pr}). I pay with a $5 note. How many dollars of change?` }; }
      let items, t;
      do { items = Array.from({ length: int(rng, 1, 2) }, () => pick(rng, WHOLE)); t = items.reduce((s, i) => s + D[i].price, 0) / 100; } while (!(t < 10));
      const lst = items.map(i => `one ${D[i].one} ($${D[i].price / 100})`).join(' and ');
      return { input: 'number', hint: 'change_wrong', params: { items, pays: 1000, bill: t * 100 }, answer: 10 - t, unit: '$',
        prompt: `${cap(lst)}. I pay with a $10 note. How many dollars of change?` };
    },
    times_table(rng, tables) {
      const each = pick(rng, tables), g = int(rng, 2, 10);
      return { input: 'number', hint: 'times_wrong', params: { plates: g, each, dish: 'satay' }, answer: g * each,
        prompt: `${g} plates, ${each} satay sticks on each plate. How many sticks?` };
    },
    multiply_1digit(rng, [lo, hi]) {
      const a = int(rng, lo, hi), b = int(rng, 2, 9), dish = pick(rng, ['curry_puff', 'chwee_kueh', 'satay']);
      return { input: 'number', hint: 'multiply_wrong', params: { per_order: a, orders: b, dish }, answer: a * b,
        prompt: `A school orders ${a} ${D[dish].plural} for its canteen. ${b} schools order the same. How many ${D[dish].plural} altogether?` };
    },
    divide_remainder(rng, [lo, hi]) {
      const n = int(rng, lo, hi), d = int(rng, 2, 9), boxes = n >= 100;
      return { input: 'divide', hint: 'divide_wrong', params: { sticks: n, plates: d, dish: 'satay', boxes }, answer: { each: Math.floor(n / d), left: n % d },
        prompt: boxes ? `Pack ${n} satay sticks equally into ${d} party boxes. How many in each box, and how many are left over?`
          : `Share ${n} satay sticks equally onto ${d} plates. How many on each plate, and how many are left over?` };
    },
    bill(rng) {
      const items = sample(rng, ALL, int(rng, 2, 3)), tot = items.reduce((s, i) => s + D[i].price, 0);
      const lst = items.map(i => `one ${D[i].one} (${dollars(D[i].price)})`).join(', ');
      return { input: 'money', hint: 'bill_wrong', params: { items }, answer: tot, prompt: `${cap(lst)}. How much altogether?` };
    },
    change(rng) {
      let items, tot, notes;
      do { items = sample(rng, ALL, int(rng, 1, 3)); tot = items.reduce((s, i) => s + D[i].price, 0); notes = [500, 1000, 2000, 5000].filter(c => c > tot); } while (!notes.length);
      const note = rng() < 0.6 ? notes[0] : pick(rng, notes);
      const lst = items.map(i => `one ${D[i].one} (${dollars(D[i].price)})`).join(' and ');
      return { input: 'money', hint: 'change_wrong', params: { items, pays: note, bill: tot }, answer: note - tot,
        prompt: `${cap(lst)}. I pay with ${PAY[note]}. How much change?` };
    },
    two_step_money(rng) {
      let a, b, tot, note;
      do { [a, b] = sample(rng, ALL, 2); tot = D[a].price + D[b].price; note = pick(rng, [500, 1000, 2000, 5000]); } while (!(note > tot));
      return { input: 'money', hint: 'change_wrong', params: { items: [a, b], pays: note, bill: tot }, answer: note - tot, step1: tot,
        steps: [`Step 1: ${dollars(D[a].price)} + ${dollars(D[b].price)} = ?`, `Step 2: ${dollars(note)} − ? = ?`],
        prompt: `One ${D[a].one} (${dollars(D[a].price)}) and one ${D[b].one} (${dollars(D[b].price)}). I pay with ${PAY[note]}. How much change?` };
    },
    two_step_whole(rng) {
      const g = int(rng, 3, 9), each = int(rng, 6, 9), sold = int(rng, 2, g * each - 1);
      return { input: 'number', hint: 'times_wrong', params: { plates: g, each, sold, dish: 'satay' }, answer: g * each - sold, step1: g * each,
        steps: [`Step 1: ${g} × ${each} = ?`, `Step 2: ? − ${sold} = ?`],
        prompt: `We made ${g} plates of satay, ${each} sticks on each plate. We sold ${sold} sticks. How many sticks are left?` };
    },
  };
  /* a stage's 8 customers: [type, argument] in the story team's order */
  const many = (n, t, arg) => Array(n).fill([t, arg]);
  const MODES = [
    { id: 'p2', level: 'P2', stages: [
      { stage: 1, title: 'Plates of food', mix: [...many(5, 'times_p2', [2, 5, 10]), ...many(3, 'share_p2', [2, 5, 10])] },
      { stage: 2, title: 'More plates', mix: [...many(5, 'times_p2', [3, 4]), ...many(3, 'share_p2', [3, 4])] },
      { stage: 3, title: 'Busy kitchen', mix: [...many(4, 'add_1000'), ...many(4, 'subtract_1000')] },
      { stage: 4, title: 'Counting the money', mix: [...many(4, 'count_money'), ...many(4, 'bill_dollars_p2')] },
      { stage: 5, title: 'Giving change', mix: many(8, 'change_p2') },
    ] },
    { id: 'p3', level: 'P3', stages: [
      { stage: 1, title: 'Satay by the plate', mix: [...many(4, 'times_table', [6, 7]), ...many(4, 'times_table', [8, 9])] },
      { stage: 2, title: 'School orders', mix: [...many(4, 'multiply_1digit', [12, 99]), ...many(4, 'multiply_1digit', [100, 999])] },
      { stage: 3, title: 'Fair shares', mix: [...many(4, 'divide_remainder', [10, 99]), ...many(4, 'divide_remainder', [100, 999])] },
      { stage: 4, title: 'Bills and change', mix: [...many(4, 'bill'), ...many(4, 'change')] },
      { stage: 5, title: 'Two-step orders', mix: [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k % 2 ? 'two_step_whole' : 'two_step_money']) },
    ] },
  ];
  const mode = id => MODES.find(m => m.id === id);
  const CUSTOMERS = 8, PASS = 6;

  /* the 8 customers of a stage; the same answer never comes twice in a row */
  function round(modeId, stage, rng) {
    const qs = []; let last = null;
    for (const [type, arg] of mode(modeId).stages[stage - 1].mix) {
      let q; do { q = make(type, rng, arg); } while (JSON.stringify(q.answer) === last);
      qs.push(q); last = JSON.stringify(q.answer);
    }
    return qs;
  }
  function make(type, rng, arg) {
    const q = TYPES[type](rng, arg); q.type = type;
    q.maxDigits = q.input === 'money' ? 5 : Math.max(2, digits(q.input === 'divide' ? q.answer.each : q.answer) + 1);  // a spare digit, so the length gives nothing away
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
      case 'times_p2': case 'times_table': return { key: 'times_wrong', picture: { type: 'groups', groups: p.plates, each: p.each } };
      case 'share_p2': return { key: 'divide_wrong', picture: { type: 'share', sticks: p.count, plates: p.plates } };
      case 'add_1000': return { key: 'add_wrong', picture: { type: 'column', op: '+', a: p.a, b: p.b } };
      case 'subtract_1000': return { key: 'subtract_wrong', picture: { type: 'column', op: '−', a: p.a, b: p.b } };
      case 'count_money': return { key: 'coins', picture: { type: 'money', pieces: p.pieces_cents } };
      case 'bill_dollars_p2': return { key: 'bill_wrong', picture: { type: 'prices', prices: p.items.map(i => D[i].price) } };
      case 'change_p2': return { key: 'change_wrong', picture: { type: 'countup', from: p.bill, to: p.pays } };
      case 'multiply_1digit': return { key: 'multiply_wrong', picture: { type: 'split', a: p.per_order, b: p.orders } };
      case 'divide_remainder': return { key: 'divide_wrong', picture: { type: 'share', sticks: p.sticks, plates: p.plates } };
      case 'bill': return { key: 'bill_wrong', picture: { type: 'prices', prices: p.items.map(i => D[i].price) } };
      case 'change': return { key: 'change_wrong', picture: { type: 'countup', from: p.bill, to: p.pays } };
      case 'two_step_money': return { key: 'change_wrong', picture: { type: 'steps', steps: q.steps } };
      case 'two_step_whole': return { key: 'times_wrong', picture: { type: 'steps', steps: q.steps } };
    }
    return { key: q.hint, picture: { type: 'none' } };
  }

  /* how to say the right answer after a second miss */
  function answerText(q) {
    if (q.input === 'divide') return `${q.answer.each} ${q.params.boxes ? 'in each box' : 'on each plate'}, ${q.answer.left} left over`;
    if (q.input === 'money') return dollars(q.answer);
    return q.unit === '$' ? `$${q.answer}` : q.unit === '¢' ? `${q.answer}¢` : String(q.answer);
  }

  const api = { DISHES, TYPES: Object.keys(TYPES), MODES, mode, CUSTOMERS, PASS, round, make, check, hint, answerText, dollars, money };
  root.HawkerQ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
