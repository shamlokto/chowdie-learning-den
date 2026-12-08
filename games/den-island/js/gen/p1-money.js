/* Den Island's P1 money (Hawker Stall): question generators, answer checks and hints. Pure functions only.
   Same job as HawkerQ for P3, so the Hawker Stall place treats both alike. window.P1MoneyQ in the browser; require()-able in Node.
   Wording follows docs/curriculum/sources.md (P1 Money 1.1: coins in cents up to $1, notes in dollars).

   Singapore pieces only: 5¢ 10¢ 20¢ 50¢ $1 (coins), $2 $5 $10 (notes). Never 1¢, never a $20 note.
   Money is written the P1 way, 65¢ or $3 or $1 and 65¢, never $0.65 or $1.65. Amounts in cents are integers.

   | stage | what the customer asks                   | the child                                       | response r             |
   |-------|------------------------------------------|-------------------------------------------------|------------------------|
   | 1     | a coin or note held up: which one is it? | walks into the right name (one of 4)            | a denomination (cents) |
   | 2     | pay an exact price (60¢-95¢ or $2-$6)    | drops coins and notes on the counter, then rings| array of denominations |
   Stage 2 accepts ANY set of pieces that adds up to the price exactly. Overpaying is wrong; the fewest pieces is not required.
   Eight customers a stage; 1 point right first time, ½ right after the hint; 6 points pass (DenGameCore.score). */
(function (root) {
  'use strict';
  const core = root.DenGameCore || (typeof require !== 'undefined' ? require('../../../shared/den-games-core.js') : null);
  const { int, pick, sample } = core;

  const COINS = [5, 10, 20, 50, 100], NOTES = [200, 500, 1000], DENOMS = [...COINS, ...NOTES];
  const STAGES = [
    { stage: 1, level: 'P1', title: 'Name the coin' },
    { stage: 2, level: 'P1', title: 'Pay the price' },
  ];
  const CUSTOMERS = 8, PASS = 6;
  const CENT_PRICES = [60, 65, 70, 75, 80, 85, 90, 95], DOLLAR_PRICES = [200, 300, 400, 500, 600];
  /* the customer's dish is only a picture (it has no price of its own at P1); ids match HawkerQ.DISHES so one set of pictograms serves both */
  const DISH_IDS = ['chwee_kueh', 'satay', 'roti_prata', 'kopi', 'curry_puff', 'ice_kachang', 'chicken_rice', 'char_kway_teow'];

  /* P1 money words: 65¢, $3, $1 and 65¢ (amounts in cents; never decimals) */
  const say = c => (c < 100 ? `${c}¢` : c % 100 === 0 ? `$${c / 100}` : `$${Math.floor(c / 100)} and ${c % 100}¢`);
  const sum = r => r.reduce((a, b) => a + b, 0);
  const family = c => (c >= 200 ? 'note' : 'coin');

  /* one way to pay a price: the biggest piece that fits, again and again (every price here is a multiple of 5¢) */
  function solve(price) {
    const out = []; let left = price;
    for (const d of DENOMS.slice().reverse()) while (left >= d) { out.push(d); left -= d; }
    return out;
  }

  function nameQuestion(d, rng) {
    const fam = family(d);
    const others = fam === 'coin' ? COINS.filter(c => c !== d) : NOTES.filter(c => c !== d).concat(100);  // only three notes: pad with the $1 coin
    const choices = [d, ...sample(rng, others, 3)].sort((a, b) => a - b);
    return { stage: 1, kind: 'name', input: 'pieces', family: fam, answer: d, choices, dish: pick(rng, DISH_IDS),
      params: { piece: d }, prompt: `Which ${fam} is this?` };
  }
  function payQuestion(price, rng) {
    return { stage: 2, kind: 'pay', input: 'pieces', price, answer: price, dish: pick(rng, DISH_IDS),
      params: { price }, prompt: `Pay ${say(price)}.` };
  }

  /* a stage's eight customers. Stage 1 asks every coin and note once, in a shuffled order. Stage 2 asks four cents prices
     and four dollars prices, all different, shuffled. */
  function round(stage, rng) {
    if (stage === 1) return sample(rng, DENOMS, DENOMS.length).map(d => nameQuestion(d, rng));
    const prices = sample(rng, [...sample(rng, CENT_PRICES, 4), ...sample(rng, DOLLAR_PRICES, 4)], 8);
    return prices.map(p => payQuestion(p, rng));
  }

  /* is this response right?  stage 1: a denomination (or a one-piece array); stage 2: any pieces that add up to the price exactly */
  function check(q, r) {
    if (!q) return false;
    if (q.kind === 'name') {
      const v = Array.isArray(r) ? (r.length === 1 ? r[0] : NaN) : r;
      return Number.isInteger(v) && v === q.answer;
    }
    if (!Array.isArray(r) || !r.length || !r.every(c => DENOMS.includes(c))) return false;
    return sum(r) === q.price;
  }

  const count = r => r.reduce((o, c) => { o[c] = (o[c] || 0) + 1; return o; }, {});
  /* the hint after a wrong response. lines: the words (the place adds "Not 50¢." in front); picture: for DenGame.drawHint.
     Stage 1: the same chart for every coin (or every note), so it cannot point at the answer. Stage 2: the child's own pile
     and how much more (or less) is needed. It never shows a finished way to pay. */
  function hint(q, r) {
    if (q.kind === 'name') {
      const pieces = Object.fromEntries((q.family === 'coin' ? COINS : NOTES).map(c => [c, 1]));
      return { key: 'name_wrong', picture: { type: 'money', pieces }, lines: q.family === 'coin'
        ? ['Read the number on the coin. Look at its colour and size too, and compare it with the coins here.']
        : ['Read the number on the note. Look at its colour too, and compare it with the notes here.'] };
    }
    const pile = Array.isArray(r) ? r.filter(c => DENOMS.includes(c)) : [], total = sum(pile);
    if (!pile.length) return { key: 'empty', picture: { type: 'none' }, lines: ['The counter is empty.', 'Walk into a coin or a note to put it on the counter.'] };
    const picture = { type: 'money', pieces: count(pile) };
    if (total < q.price) return { key: 'short', picture, lines: [`Not enough yet. You put ${say(total)} on the counter.`, `${say(total)} + ? = ${say(q.price)}.`, 'What can you add?'] };
    return { key: 'over', picture, lines: [`That is greater than the price. You put ${say(total)} on the counter, and the price is ${say(q.price)}.`, 'Take something back.'] };
  }

  const api = { STAGES, CUSTOMERS, PASS, DENOMS, COINS, NOTES, DISH_IDS, say, solve, round, check, hint };
  root.P1MoneyQ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
