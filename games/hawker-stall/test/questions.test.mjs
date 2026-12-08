// Tests for the Hawker Stall question generators.   Run:  node --test games/hawker-stall/test/questions.test.mjs
// 1. The story team's 95 worked examples (content.json, both modes) are right under our answer checks.
// 2. For every stage of both modes, 500 generated questions have a correct keyed answer, re-worked a second way (not read back):
//    column addition with carrying, adding back, coin-by-coin totals, cents arithmetic, q × d + r.
// 3. Generated wording follows the story team's templates, and our menu matches their content.js.
// 4. The special hints fire: remainder too big, and stopping after step 1.
// 5. A player who taps at random on the game's own pads cannot finish any stage.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Q = require('../questions.js'), core = require('../../shared/den-games-core.js');
const here = new URL('..', import.meta.url).pathname;
const content = JSON.parse(fs.readFileSync(here + 'content.json', 'utf8'));
const contentJs = (() => { const window = {}; new Function('window', fs.readFileSync(here + 'content.js', 'utf8'))(window); return window.HAWKER_CONTENT; })();
const D = Object.fromEntries(Q.DISHES.map(d => [d.id, d]));

/* ---- independent re-working of each answer ---- */
function columnAdd(a, b) { let carry = 0, out = 0, place = 1; while (a || b || carry) { const v = a % 10 + b % 10 + carry; out += (v % 10) * place; carry = Math.floor(v / 10); a = Math.floor(a / 10); b = Math.floor(b / 10); place *= 10; } return out; }
function columnMult(a, b) { const ds = String(a).split('').reverse().map(Number); let carry = 0; const out = []; for (const d of ds) { const v = d * b + carry; out.push(v % 10); carry = Math.floor(v / 10); } while (carry) { out.push(carry % 10); carry = Math.floor(carry / 10); } return Number(out.reverse().join('')); }
const repeat = (each, times) => { let t = 0; for (let k = 0; k < times; k++) t += each; return t; };
const priceSum = items => items.reduce((s, i) => s + Math.floor(D[i].price / 100) * 100 + D[i].price % 100, 0);
function rework(q) {
  const p = q.params;
  switch (q.type) {
    case 'times_p2': assert.ok([2, 3, 4, 5, 10].includes(p.each) && p.plates >= 2 && p.plates <= 10); return repeat(p.each, p.plates);
    case 'share_p2': { assert.ok([2, 3, 4, 5, 10].includes(p.plates)); let n = p.count, k = 0; while (n > 0) { n -= p.plates; k++; } assert.equal(n, 0, 'shares exactly'); assert.ok(k >= 2 && k <= 10); return k; }
    case 'change_p2': { const t = priceSum(p.items); assert.ok([100, 500, 1000].includes(p.pays) && t < p.pays); const ch = p.pays - t;
      if (p.pays === 100) { assert.equal(q.unit, '¢'); return ch; } assert.equal(q.unit, '$'); assert.equal(ch % 100, 0); for (const i of p.items) assert.ok(D[i].whole); return ch / 100; }
    case 'times_table': assert.ok([6, 7, 8, 9].includes(p.each) && p.plates >= 2 && p.plates <= 10); return repeat(p.each, p.plates);
    case 'add_1000': { assert.ok(p.a >= 100 && p.a <= 899 && p.b >= 10); const s = columnAdd(p.a, p.b); assert.ok(s <= 999); return s; }
    case 'subtract_1000': { assert.ok(p.a >= 200 && p.a <= 999 && p.b >= 10 && p.b < p.a); let x = 0; while (columnAdd(x, p.b) !== p.a) x++; return x; }  // the number that adds back
    case 'count_money': { let t = 0, n = 0; for (const [k, v] of Object.entries(p.pieces_cents)) for (let j = 0; j < v; j++) { t += Number(k); n++; }
      assert.ok(n >= 3 && n <= 7 && t >= 100 && t <= 1000); assert.ok(!('2000' in p.pieces_cents)); return t; }
    case 'bill_dollars_p2': { for (const i of p.items) assert.ok(D[i].whole); return priceSum(p.items) / 100; }
    case 'multiply_1digit': assert.ok(p.per_order >= 12 && p.per_order <= 999 && p.orders >= 2 && p.orders <= 9); return columnMult(p.per_order, p.orders);
    case 'divide_remainder': { assert.ok(p.sticks >= 10 && p.sticks <= 999 && p.plates >= 2 && p.plates <= 9); let each = 0; while ((each + 1) * p.plates <= p.sticks) each++; return { each, left: p.sticks - each * p.plates }; }
    case 'bill': assert.ok(p.items.length >= 2 && p.items.length <= 3 && new Set(p.items).size === p.items.length); return priceSum(p.items);
    case 'change': { assert.ok([500, 1000, 2000, 5000].includes(p.pays)); const b = priceSum(p.items); assert.equal(b, p.bill); assert.ok(p.pays > b); return p.pays - b; }
    case 'two_step_money': { const b = priceSum(p.items); assert.ok(p.pays > b); assert.equal(q.step1, b); return p.pays - b; }
    case 'two_step_whole': { const made = repeat(p.each, p.plates); assert.equal(q.step1, made); assert.ok(p.sold >= 2 && p.sold < made); return made - p.sold; }
  }
  throw new Error('no rework for ' + q.type);
}

/* ---- 1. the story team's worked examples ---- */
const allExamples = () => content.modes.flatMap(m => m.stages.flatMap(st => st.types.flatMap(t => t.examples.map(e => ({ type: t.type, e })))));
test('the 95 worked examples in content.json (both modes) are right under our checks', () => {
  let n = 0;
  for (const { type, e } of allExamples()) {
    const p = { ...e.params };
    if (['change', 'two_step_money', 'change_p2'].includes(type)) { p.pays = e.params.pays_with_cents; p.bill = priceSum(p.items); }
    const answer = e.answer_cents != null ? e.answer_cents : e.answer;
    const q = { type, params: p, answer, input: type === 'divide_remainder' ? 'divide' : e.answer_cents != null ? 'money' : 'number',
      unit: type === 'change_p2' ? (e.params.unit === 'cents' ? '¢' : '$') : undefined,
      step1: type === 'two_step_money' ? priceSum(p.items) : type === 'two_step_whole' ? p.plates * p.each : undefined };
    assert.deepEqual(rework(q), answer, e.prompt);
    assert.equal(Q.check(q, answer), true, e.prompt);
    n++;
  }
  assert.equal(n, 95);
});

/* ---- 2 and 3. 500 generated questions per stage ---- */
const DISH_WORDS = Q.DISHES.flatMap(d => [d.one, d.plural]).sort((a, b) => b.length - a.length);
const shape = s => { let t = s; for (const w of DISH_WORDS) t = t.split(w).join('DISH'); return t.replace(/\$\d+\.\d{2}|\$\d+|\d+¢|\d+/g, '#').replace(/\b(one|two|three)\b/g, 'W'); };
const exampleShapes = {};
for (const { type, e } of allExamples()) (exampleShapes[type] = exampleShapes[type] || new Set()).add(shape(e.prompt));
// change_p2 can also order two whole-dollar dishes (story's make-content.py g_change_p2); none of their 5 examples happens to
exampleShapes.change_p2.add('One DISH (#) and W DISH (#). I pay with a # note. How many dollars of change?');
const STAGES = Q.MODES.flatMap(m => m.stages.map(st => ({ ...st, mode: m.id, name: `${m.level} stage ${st.stage}` })));
for (const st of STAGES) {
  test(`${st.name} (${st.title}): 500 questions all have a correct keyed answer, within the stage's tables`, () => {
    const rng = core.rngFrom(9000 + st.stage + (st.mode === 'p3' ? 10 : 0)); let n = 0;
    const story = content.modes.find(m => m.id === st.mode).stages[st.stage - 1];
    while (n < 500) for (const q of Q.round(st.mode, st.stage, rng)) {
      if (n++ >= 500) break;
      const want = rework(q);
      assert.deepEqual(q.answer, want, q.prompt);
      assert.equal(Q.check(q, want), true, q.prompt);
      if (q.input === 'divide') {
        assert.equal(Q.check(q, { each: want.each + 1, left: want.left }), false);
        if (want.each > 0) assert.equal(Q.check(q, { each: want.each - 1, left: want.left + q.params.plates }), false, 'leftover too big is wrong');
      } else for (const off of [-10, -1, 1, 10, 100]) assert.equal(Q.check(q, want + off), false, 'near miss is wrong');
      assert.ok(String(q.prompt).length > 10 && !/undefined|NaN/.test(q.prompt), q.prompt);
      if (q.input === 'money') assert.ok(Number.isInteger(q.answer) && q.answer > 0, 'money in whole cents');
      assert.ok(story.types.some(t => t.type === q.type), `${q.type} belongs in this stage`);
      const tables = { 'p2-1': [2, 5, 10], 'p2-2': [3, 4], 'p3-1': [6, 7, 8, 9] }[`${st.mode}-${st.stage}`];
      if (tables) assert.ok(tables.includes(q.type === 'share_p2' ? q.params.plates : q.params.each), q.prompt);
    }
  });
}
test('generated wording follows the story team\'s templates', () => {
  const rng = core.rngFrom(31337), seen = {};
  for (let r = 0; r < 300; r++) for (const st of STAGES) for (const q of Q.round(st.mode, st.stage, rng)) (seen[q.type] = seen[q.type] || new Set()).add(shape(q.prompt));
  for (const [type, shapes] of Object.entries(seen)) {
    if (['count_money', 'bill', 'change'].includes(type)) continue;  // lists vary in length; checked by their own tests below
    for (const s of shapes) assert.ok(exampleShapes[type].has(s), `${type}: "${s}" is not one of the story team's templates: ${[...exampleShapes[type]].join(' | ')}`);
  }
});
test('count_money wording names each piece once, biggest first, with the right note/coin words', () => {
  const rng = core.rngFrom(5);
  for (let k = 0; k < 500; k++) {
    const q = Q.make('count_money', rng);
    assert.match(q.prompt, /^The customer pays with .+ and .+\. How much money is that\?$/);
    for (const [c, v] of Object.entries(q.params.pieces_cents)) {
      const name = Number(c) >= 100 ? `$${c / 100} ${Number(c) >= 200 ? 'note' : 'coin'}` : `${c}¢ coin`;
      assert.ok(q.prompt.includes(`${['', 'one', 'two', 'three'][v]} ${name}${v > 1 ? 's' : ''}`), q.prompt);
    }
  }
});
test('bill and change wording lists each dish with its price, like the story team\'s examples', () => {
  const rng = core.rngFrom(6);
  for (let k = 0; k < 500; k++) for (const type of ['bill', 'change']) {
    const q = Q.make(type, rng, null);
    for (const i of q.params.items) assert.ok(q.prompt.toLowerCase().includes(`one ${D[i].one} (${Q.dollars(D[i].price)})`), q.prompt);
    if (type === 'bill') assert.match(q.prompt, /\. How much altogether\?$/);
    else { assert.match(q.prompt, /\. I pay with (a \$5 note|a \$10 note|two \$10 notes|a \$50 note)\. How much change\?$/); assert.ok(!q.prompt.includes('$20 note')); }
  }
});
test('our menu matches the story team\'s content.js and content.json (names and prices)', () => {
  for (const d of Q.DISHES) {
    const js = contentJs.dishes.find(x => x.id === d.id), js2 = content.dishes.find(x => x.id === d.id);
    assert.ok(js && js2, d.id);
    assert.equal(js.price, d.price); assert.equal(js2.price_cents, d.price); assert.equal(js.one, d.one); assert.equal(js.plural, d.plural);
    assert.equal(!!d.whole, js2.p2 === 'dollars', d.id + ' whole-dollar dish');
  }
  assert.equal(contentJs.dishes.length, Q.DISHES.length);
});

/* ---- 4. special hints ---- */
test('hints: leftover too big, and stopping after step 1', () => {
  const rng = core.rngFrom(77); let rtb = 0, one = 0;
  for (let k = 0; k < 400; k++) {
    const d = Q.make('divide_remainder', rng, k % 2 ? [10, 99] : [100, 999]), a = d.answer;
    if (a.each > 0) { const h = Q.hint(d, { each: a.each - 1, left: a.left + d.params.plates }); assert.equal(h.key, 'remainder_too_big'); rtb++; }
    assert.equal(Q.hint(d, { each: a.each + 1, left: 0 }).key, 'divide_wrong');
    for (const type of ['two_step_money', 'two_step_whole']) {
      const q = Q.make(type, rng); if (q.step1 === q.answer) continue;
      assert.equal(Q.hint(q, q.step1).key, 'two_step_one_step'); one++;
      assert.notEqual(Q.hint(q, q.answer + 1).key, 'two_step_one_step');
    }
    const t = Q.make('times_table', rng, [6, 7, 8, 9]), h = Q.hint(t, t.answer + 1);
    assert.equal(h.picture.groups * h.picture.each, t.answer, 'the groups picture adds up to the answer');
  }
  assert.ok(rtb > 100 && one > 100);
});

/* ---- 5. random tapping on the game's pads ---- */
// number pad / money pad: 1 to maxDigits random digits, then Serve. divide: each box 1 to maxDigits random digits, then Serve.
function randomResponse(q, rng) {
  const digitsOf = n => { let s = ''; for (let k = 0; k < n; k++) s += Math.floor(rng() * 10); return Number(s); };
  if (q.input === 'divide') return { each: digitsOf(1 + Math.floor(rng() * q.maxDigits)), left: digitsOf(1 + Math.floor(rng() * q.maxDigits)) };
  return digitsOf(1 + Math.floor(rng() * q.maxDigits));
}
for (const st of STAGES) {
  test(`${st.name}: random tapping cannot finish it (100,000 tries)`, () => {
    const rng = core.rngFrom(424242 + st.stage + (st.mode === 'p3' ? 10 : 0)); let finished = 0, ok = 0, asked = 0;
    for (let run = 0; run < 100000; run++) {
      const outcomes = Q.round(st.mode, st.stage, rng).map(q => { asked++;
        if (Q.check(q, randomResponse(q, rng))) { ok++; return 'first'; }
        if (Q.check(q, randomResponse(q, rng))) { ok++; return 'second'; }
        return 'missed'; });
      if (core.score(outcomes).points >= Q.PASS) finished++;
    }
    console.log(`    ${st.name}: random taps served ${(100 * ok / asked).toFixed(2)}% of customers; stages finished: ${finished} of 100000`);
    assert.equal(finished, 0);
  });
}
