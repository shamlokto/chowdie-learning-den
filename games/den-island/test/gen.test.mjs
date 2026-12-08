// Tests for the P1 sums generator.   Run: node --test games/den-island/test/gen.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const core = require('../../shared/den-games-core.js');
const Q = require('../js/gen/p1-sums.js');

const carries = (a, b) => (a % 10) + (b % 10) >= 10;
const borrows = (a, b) => (a % 10) < (b % 10);
/* every one-step sum in a question: [a, op, b, result] */
function steps(q) {
  const p = q.params;
  if (q.boss) return [[p.a, p.op1, p.b, p.step1], [p.step1, p.op2, p.c, q.answer]];
  if (q.kind === 'bond') return [];   // a missing-addend fact has no regrouping to speak of
  return [[p.a, p.op, p.b, q.answer]];
}
function allQuestions(stage, seed) {
  const rng = core.rngFrom(seed), out = [];
  for (let i = 0; i < 25; i++) { const r = Q.round(stage, rng); out.push(...r.waves.flat(), r.boss); }
  return out;
}

test('four stages, each with a title', () => {
  assert.equal(Q.STAGES.length, 4);
  Q.STAGES.forEach((s, i) => { assert.equal(s.stage, i + 1); assert.ok(s.title); assert.equal(s.level, 'P1'); });
});

test('a round is 3 waves (6, 6, 8) and a two-step boss', () => {
  for (let st = 1; st <= 4; st++) {
    const r = Q.round(st, core.rngFrom(st));
    assert.deepEqual(r.waves.map(w => w.length), [6, 6, 8]);
    assert.equal(r.boss.boss, true);
    assert.notEqual(r.boss.params.step1, undefined);
    assert.equal(r.boss.steps.length, 2);
  }
});

test('500 questions per stage: check() accepts the key and nothing near it', () => {
  for (let st = 1; st <= 4; st++) {
    const qs = allQuestions(st, 100 + st);
    assert.ok(qs.length >= 500, `only ${qs.length}`);
    for (const q of qs.slice(0, 500)) {
      assert.equal(Q.check(q, q.answer), true, q.prompt);
      assert.equal(Q.check(q, q.answer + 1), false);
      assert.equal(Q.check(q, String(q.answer)), false);
      assert.equal(Q.check(q, null), false);
      assert.equal(Q.check(q, NaN), false);
    }
  }
});

test('answers lie in range and are whole numbers', () => {
  for (let st = 1; st <= 4; st++) {
    const max = st <= 2 ? 20 : 100;
    for (const q of allQuestions(st, 200 + st)) {
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= max, `${q.prompt} -> ${q.answer}`);
      for (const [a, , b, r] of steps(q)) assert.ok(a <= max && b <= max && r <= max && r >= 0, q.prompt);
    }
  }
});

test('the keyed answer is re-worked a second way (counting on and back)', () => {
  const count = (a, op, b) => { let v = a; for (let k = 0; k < b; k++) v += op === '+' ? 1 : -1; return v; };
  for (let st = 1; st <= 4; st++) for (const q of allQuestions(st, 300 + st)) {
    const p = q.params;
    if (q.boss) { assert.equal(count(count(p.a, p.op1, p.b), p.op2, p.c), q.answer, q.prompt); assert.equal(count(p.a, p.op1, p.b), p.step1); }
    else if (q.kind === 'bond') assert.equal(p.part + q.answer, p.whole, q.prompt);
    else assert.equal(count(p.a, p.op, p.b), q.answer, q.prompt);
  }
});

test('subtraction is never negative, at any step', () => {
  for (let st = 1; st <= 4; st++) for (const q of allQuestions(st, 400 + st)) {
    for (const [a, op, b, r] of steps(q)) { if (op === '−') assert.ok(a >= b && r >= 0, q.prompt); assert.ok(r >= 0); }
  }
});

test('stage 3 never needs regrouping; stage 4 always does', () => {
  for (const q of allQuestions(3, 500)) for (const [a, op, b] of steps(q)) {
    assert.ok(op === '+' ? !carries(a, b) : !borrows(a, b), `stage 3 regroups: ${a} ${op} ${b}`);
  }
  for (const q of allQuestions(4, 501)) {
    const s = steps(q);
    assert.ok(s.length > 0);
    for (const [a, op, b] of s) assert.ok(op === '+' ? carries(a, b) : borrows(a, b), `stage 4 lacks regrouping: ${a} ${op} ${b}`);
  }
});

test('no question repeats its previous prompt', () => {
  for (let st = 1; st <= 4; st++) {
    const rng = core.rngFrom(600 + st);
    let last = null;
    for (let i = 0; i < 40; i++) {
      const r = Q.round(st, rng);
      for (const q of [...r.waves.flat(), r.boss]) { assert.notEqual(q.prompt, last); last = q.prompt; }
    }
  }
});

test('stage 1 stays within 10 and stage 2 within 20', () => {
  for (const q of allQuestions(1, 700)) for (const [a, , b, r] of steps(q)) assert.ok(a <= 10 && b <= 10 && r <= 10, q.prompt);
  assert.ok(allQuestions(2, 701).some(q => steps(q).some(([a, , b, r]) => Math.max(a, b, r) > 10)));
});

test('hints name a key and a picture drawHint knows, with at most one = per line', () => {
  const known = ['tenframe', 'jumpline', 'tensones', 'column', 'steps'];
  for (let st = 1; st <= 4; st++) for (const q of allQuestions(st, 800 + st)) {
    const h = Q.hint(q, q.answer + 1);
    assert.ok(h.key && typeof h.key === 'string', q.prompt);
    assert.ok(known.includes(h.picture.type), `${h.picture.type} for ${q.prompt}`);
    if (h.picture.type === 'steps') for (const line of h.picture.steps) assert.ok((line.match(/=/g) || []).length <= 1, line);
  }
});

test('MOE wording: no rounding, no approximately, one = per line', () => {
  for (let st = 1; st <= 4; st++) for (const q of allQuestions(st, 900 + st)) {
    const text = [q.prompt, ...(q.steps || [])].join(' ');
    assert.ok(!/≈|round|about|nearly/i.test(text), text);
    for (const line of [q.prompt, ...(q.steps || [])]) assert.ok((line.match(/=/g) || []).length <= 1, line);
  }
});

test('result: 6 of the last 8 and the boss stopped', () => {
  const w = n => Array(n).fill('first');
  assert.equal(Q.result({ waves: [w(6), w(6), w(8)], boss: 'first' }).passed, true);
  assert.equal(Q.result({ waves: [w(6), w(6), w(8)], boss: 'missed' }).passed, false);
  assert.equal(Q.result({ waves: [w(6), w(6), [...w(5), 'missed', 'missed', 'missed']], boss: 'second' }).passed, false);
  assert.equal(Q.result({ waves: [w(6), w(6), [...w(5), 'second', 'second', 'missed']], boss: 'second' }).passed, true);
});

test('stage 2 add-across-ten hint starts at a, bridges through 10 and does not print the sum', () => {
  let seen = 0;
  for (const q of allQuestions(2, 1100)) {
    if (q.kind !== 'add') continue;
    const { a, b } = q.params, h = Q.hint(q, q.answer + 1);
    assert.equal(h.picture.type, 'steps');
    const [l0, l1, l2] = h.picture.steps;
    assert.equal(l0, `${a} + ${b} = ?`);
    assert.equal(l1, `${a} + ${10 - a} = 10`);                    // starts at a and reaches 10
    assert.equal(l2, `10 + ${b - (10 - a)} = ?`);                // b is split into (10 − a) and the rest
    assert.equal((10 - a) + (b - (10 - a)), b);
    for (const line of h.picture.steps) assert.ok(!new RegExp(`= ${q.answer}\\b`).test(line) && !line.endsWith(`= ${q.answer}`), line);
    seen++;
  }
  assert.ok(seen >= 20);
});

test('no hint text prints the answer as a result', () => {
  for (let st = 1; st <= 4; st++) for (const q of allQuestions(st, 1200 + st)) {
    if (q.boss) continue;
    const h = Q.hint(q, q.answer + 1);
    if (h.picture.type === 'steps') for (const line of h.picture.steps) assert.ok(!line.endsWith(`= ${q.answer}`) || q.kind === 'bond', line);
  }
});

test('stage 4 sums stop at 99 (a column hint never needs a third digit)', () => {
  for (const q of allQuestions(4, 1300)) for (const [, , , r] of steps(q)) assert.ok(r <= 99, q.prompt);
});

/* ---------------- P1 money (Hawker Stall) ---------------- */
const M = require('../js/gen/p1-money.js');
const HawkerQ = require('../../hawker-stall/questions.js');
const moneyRound = (stage, seed, rounds = 70) => {
  const rng = core.rngFrom(seed), out = [];
  for (let i = 0; i < rounds; i++) out.push(...M.round(stage, rng));
  return out;
};
const DENOMS = [5, 10, 20, 50, 100, 200, 500, 1000];
/* every multiset of denominations (at most 6 pieces) that sums to a price, by brute force */
function combos(price, max = 6) {
  const out = [];
  (function go(i, left, cur) {
    if (left === 0) { out.push(cur.slice()); return; }
    if (i >= DENOMS.length || cur.length >= max) return;
    for (let k = 0; k * DENOMS[i] <= left && cur.length + k <= max; k++) go(i + 1, left - k * DENOMS[i], cur.concat(Array(k).fill(DENOMS[i])));
  })(0, price, []);
  return out;
}

test('P1Money: two stages, eight customers, pass mark 6', () => {
  assert.equal(M.STAGES.length, 2);
  M.STAGES.forEach((s, i) => { assert.equal(s.stage, i + 1); assert.ok(s.title); assert.equal(s.level, 'P1'); });
  assert.equal(M.CUSTOMERS, 8); assert.equal(M.PASS, 6);
  for (let st = 1; st <= 2; st++) assert.equal(M.round(st, core.rngFrom(st)).length, 8);
});

test('P1Money: 500 questions per stage, each with a correct response and nothing near it accepted', () => {
  for (let st = 1; st <= 2; st++) {
    const qs = moneyRound(st, 40 + st);
    assert.ok(qs.length >= 500);
    for (const q of qs.slice(0, 500)) {
      assert.equal(q.stage, st);
      const right = st === 1 ? q.answer : M.solve(q.price);
      assert.equal(M.check(q, right), true, q.prompt);
      assert.equal(M.check(q, null), false); assert.equal(M.check(q, undefined), false); assert.equal(M.check(q, NaN), false);
      assert.equal(M.check(q, 'x'), false); assert.equal(M.check(q, []), false);
      if (st === 2) {
        assert.equal(M.check(q, [...right, 5]), false);                          // overpaying is wrong
        assert.equal(M.check(q, right.slice(1)), false);                         // so is paying too little
        assert.equal(M.check(q, [q.price + 7]), false);
        assert.equal(M.check(q, [q.price]), DENOMS.includes(q.price));          // a lone piece only if one exists
        assert.equal(M.check(q, [...right, 0]), false);
        assert.equal(M.check(q, [...right, 1.5]), false);
        assert.equal(M.check(q, ['50', ...right]), false);
      }
    }
  }
});

test('P1Money stage 2: check accepts any multiset that sums to the price, not just the fewest pieces', () => {
  const seen = new Set();
  for (const q of moneyRound(2, 77)) {
    if (seen.has(q.price)) continue;
    seen.add(q.price);
    const ok = combos(q.price);
    assert.ok(ok.length >= 2, `only one way to pay ${q.price}`);
    for (const c of ok) {
      assert.equal(M.check(q, c), true, `${q.price}: ${c}`);
      assert.equal(M.check(q, c.slice().reverse()), true);                      // order does not matter
    }
    const long = ok.sort((a, b) => b.length - a.length)[0], short = ok[ok.length - 1];
    assert.ok(long.length > short.length || ok.length > 1);
    assert.equal(M.check(q, long), true);
    assert.equal(M.check(q, short), true);
    assert.equal(M.check(q, short.concat(5)), false);
  }
  assert.ok(seen.size >= 10);
});

test('P1Money stage 1: one of each coin and note, four choices, exactly one right', () => {
  for (let i = 0; i < 40; i++) {
    const r = M.round(1, core.rngFrom(500 + i));
    assert.deepEqual(r.map(q => q.answer).sort((a, b) => a - b), DENOMS);
    for (const q of r) {
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4);
      assert.ok(q.choices.every(c => DENOMS.includes(c)));
      assert.equal(q.choices.filter(c => M.check(q, c)).length, 1);
      assert.ok(q.choices.includes(q.answer));
      assert.deepEqual(q.choices, [...q.choices].sort((a, b) => a - b));
      assert.equal(q.family, q.answer >= 200 ? 'note' : 'coin');
      // the child must read ¢ against $: both units are always offered, and one choice has the answer's digits in the other unit
      assert.ok(q.choices.some(c => c < 100) && q.choices.some(c => c >= 100), q.choices.join());
      assert.ok(q.choices.includes(q.twin) && q.twin !== q.answer && (q.twin < 100) !== (q.answer < 100) && /^\d+$/.test(String(q.twin)));
      assert.equal(String(q.twin).replace(/0+$/, ''), String(q.answer).replace(/0+$/, '') || String(q.answer), `${q.answer} twin ${q.twin}`);
      assert.equal(M.check(q, [q.answer]), true);
    }
  }
});

test('P1Money: only Singapore coins and notes. Never 1¢, never a $20 note', () => {
  const ok = new Set(DENOMS);
  for (let st = 1; st <= 2; st++) for (const q of moneyRound(st, 90 + st)) {
    for (const c of [...(q.choices || []), ...M.solve(q.price || q.answer)]) { assert.ok(ok.has(c), `${c}`); assert.notEqual(c, 1); assert.notEqual(c, 2000); }
    const text = [q.prompt, JSON.stringify(q.params)].join(' ');
    assert.ok(!/\$20\b|\b1¢|\$0\.|\$\d+\.\d/.test(text), text);
  }
  const hints = [M.hint(moneyRound(1, 3)[0], 5), M.hint(moneyRound(2, 3)[0], [5, 5])];
  for (const h of hints) assert.ok(!/\$20\b|\b1¢/.test(h.lines.join(' ')));
});

test('P1Money stage 2: prices are 60¢ to 95¢ in 5¢ steps or whole dollars $2 to $6; no decimals anywhere', () => {
  const prices = new Set();
  for (const q of moneyRound(2, 120)) {
    prices.add(q.price);
    assert.ok((q.price >= 60 && q.price < 100 && q.price % 5 === 0) || (q.price >= 200 && q.price <= 600 && q.price % 100 === 0), q.price);
    assert.ok(!/\./.test(q.prompt) || /\.$/.test(q.prompt) && !/\d\.\d/.test(q.prompt), q.prompt);   // no $0.50 or $1.20
    assert.equal(q.prompt, `Pay ${M.say(q.price)}.`);
  }
  assert.ok(prices.size >= 12, `${prices.size} different prices`);
  assert.equal(M.say(65), '65¢'); assert.equal(M.say(300), '$3'); assert.equal(M.say(165), '$1 and 65¢'); assert.equal(M.say(5), '5¢');
});

test('P1Money: a round never prices two customers the same, and a price is not the same as the one before', () => {
  for (let i = 0; i < 60; i++) {
    const r = M.round(2, core.rngFrom(900 + i));
    assert.equal(new Set(r.map(q => q.price)).size, 8);
    assert.ok(r.some(q => q.price < 100) && r.some(q => q.price >= 200));
  }
});

test('P1Money hints: lines of at most one =, never the final combination, picture only the child\'s own pieces', () => {
  for (const q of moneyRound(2, 130)) {
    for (const r of [[], [5], [5, 5, 5], [50], [1000, 5], [200, 200, 200, 200, 200, 200], solveShort(q)]) {
      if (M.check(q, r)) continue;
      const h = M.hint(q, r);
      assert.ok(h.key && h.lines.length >= 1);
      for (const line of h.lines) assert.ok((line.match(/=/g) || []).length <= 1, line);
      const text = h.lines.join(' ');
      assert.ok(!/\$\d+\.\d|\b1¢|\$20\b/.test(text), text);
      const total = r.reduce((a, b) => a + b, 0);
      if (!r.length) assert.equal(h.picture.type, 'none');
      else {
        assert.equal(h.picture.type, 'money');
        const shown = Object.entries(h.picture.pieces).reduce((a, [c, n]) => a + c * n, 0);
        assert.equal(shown, total);                                              // the child's pile, nothing more
      }
      // the only amounts in the words are the price and the child's own total
      const allowed = new Set([M.say(q.price), M.say(total)]);
      const amounts = text.match(/\$\d+(?: and \d+¢)?|\d+¢/g) || [];
      for (const a of amounts) assert.ok(allowed.has(a), `${a} in "${text}"`);
      if (total < q.price && r.length) assert.ok(text.includes('?'), text);
    }
  }
});
function solveShort(q) { return M.solve(q.price).slice(1); }

test('P1Money hints never show a combination that pays the price', () => {
  for (const q of moneyRound(2, 140)) for (const r of [[5], [10, 10], [200], [500, 200, 200, 200], []]) {
    if (M.check(q, r)) continue;
    const h = M.hint(q, r);
    for (const line of h.lines) assert.ok(!/\+/.test(line) || /\?/.test(line), line);   // a sum is only ever shown with its missing part
    if (h.picture.type === 'money') assert.notEqual(Object.entries(h.picture.pieces).reduce((a, [c, n]) => a + c * n, 0), q.price);
  }
});

test('P1Money stage 1 hints name no number, and are the same for every coin (so they cannot leak the answer)', () => {
  const byFamily = {};
  for (const q of moneyRound(1, 150)) {
    const h = M.hint(q, q.choices.find(c => c !== q.answer));
    const text = h.lines.join(' ');
    assert.ok(!/\d/.test(text), text);
    for (const line of h.lines) assert.ok((line.match(/=/g) || []).length <= 1, line);
    assert.equal(h.picture.type, 'money');
    const key = JSON.stringify(h);
    assert.equal(byFamily[q.family] || (byFamily[q.family] = key), key);          // identical for every question of its family
    assert.ok(Object.keys(h.picture.pieces).map(Number).includes(q.answer));      // a chart of the whole family, not a pointer
    assert.ok(Object.keys(h.picture.pieces).length >= 3);
  }
  assert.deepEqual(Object.keys(byFamily).sort(), ['coin', 'note']);
});

test('P1Money wording: more/fewer for groups and greater/smaller for numbers, never "bigger", "less than" or "more than" for amounts', () => {
  const all = [];
  for (const q of moneyRound(2, 160, 20)) for (const r of [[5], [1000, 500], []]) all.push(M.hint(q, r).lines.join(' '));
  for (const q of moneyRound(1, 161, 5)) all.push(M.hint(q, q.choices[0]).lines.join(' '), q.prompt);
  for (const t of all) assert.ok(!/bigger|larger|less than|more than/i.test(t), t);
  assert.ok(all.some(t => /greater/.test(t)));
});

test('P1Money: solve() returns the pieces for a price and they add up', () => {
  for (const p of [60, 65, 95, 200, 300, 400, 500, 600]) { const s = M.solve(p); assert.equal(s.reduce((a, b) => a + b, 0), p); assert.ok(s.every(c => DENOMS.includes(c))); }
});

test('P1Money: a short pile gets a "+ ? =" line only in one unit; mixed units just ask what can be added', () => {
  const q = M.round(2, core.rngFrom(3)).find(x => x.price >= 200);
  const mixed = M.hint(q, [50]);                       // cents against dollars
  assert.ok(!mixed.lines.join(' ').includes('+'), mixed.lines.join(' '));
  assert.ok(mixed.lines.join(' ').includes('What can you add?'));
  const dollars = M.hint({ ...q, price: 500 }, [100]);  // $1 against $5: same unit
  assert.ok(dollars.lines.join(' ').includes('$1 + ? = $5.'));
  const cents = M.hint({ ...q, price: 95 }, [50]);
  assert.ok(cents.lines.join(' ').includes('50¢ + ? = 95¢.'));
  assert.ok(!M.hint({ ...q, price: 300 }, [100, 50]).lines.join(' ').includes('+'));
});
