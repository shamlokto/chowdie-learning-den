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

/* ---------------- P3Length (the River, Megan) ---------------- */
const L3 = require('../js/gen/p3-length.js');
const p3Round = (stage, seed, n = 30) => { const rng = core.rngFrom(seed), out = []; for (let i = 0; i < n; i++) out.push(...L3.round(stage, rng)); return out; };
const subsets = q => { const t = q.params.tray, out = []; if (q.need === 1) t.forEach((_, i) => out.push([i])); else for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) out.push([i, j]); return out; };

test('P3Length: three stages, each titled for P3; six gaps a river; 5 points cross it', () => {
  assert.equal(L3.STAGES.length, 3);
  L3.STAGES.forEach((s, i) => { assert.equal(s.stage, i + 1); assert.equal(s.level, 'P3'); assert.ok(s.title); });
  assert.equal(L3.GAPS, 6); assert.equal(L3.PASS, 5);
  for (let st = 1; st <= 3; st++) assert.equal(L3.round(st, core.rngFrom(st)).length, 6);
});

test('P3Length: 500 questions per stage, each with one keyed answer; check() takes it and nothing else', () => {
  for (let st = 1; st <= 3; st++) {
    const qs = p3Round(st, 3100 + st, 90);
    assert.ok(qs.length >= 500);
    for (const q of qs.slice(0, 500)) {
      const w = L3.working(q);
      assert.equal(w.length, 1, q.prompt);
      assert.equal(L3.check(q, w[0]), true, q.prompt);
      assert.equal(L3.check(q, w[0].slice().reverse()), true);               // the order of the picks does not matter
      for (const s of subsets(q)) if (s.join() !== w[0].join()) assert.equal(L3.check(q, s), false, `${q.prompt} ${s}`);
      assert.equal(L3.check(q, []), false); assert.equal(L3.check(q, null), false); assert.equal(L3.check(q, [0, 0]), false);
      assert.equal(L3.check(q, [-1]), false); assert.equal(L3.check(q, [99]), false); assert.equal(L3.check(q, ['0']), false);
      assert.equal(L3.check(q, w[0].concat(w[0][0])), false);                  // a repeated plank is not a second plank
      assert.equal(new Set(q.params.tray).size, q.params.tray.length, 'no two planks the same length');
    }
  }
});

test('P3Length: a pile is 6 planks (8 for a pair), all in range and all written the same way', () => {
  for (let st = 1; st <= 3; st++) for (const q of p3Round(st, 3200 + st, 40)) {
    assert.equal(q.params.tray.length, q.need === 2 ? 8 : 6);
    for (const v of q.params.tray) {
      assert.ok(Number.isInteger(v) && v >= 1 && v <= 999, `${v}`);
      if (q.form === 'compound') assert.ok(v % 100 !== 0, `${v} would be "m 0 cm"`);
    }
    assert.ok(q.need === 1 || q.need === 2);
    assert.equal(q.form, st === 2 && /^Change \d+ cm/.test(q.prompt) === false ? 'cm' : q.form);
  }
});

test('P3Length: every compound length reads "2 m 35 cm" with the cm part 1 to 99; no decimals, no rounding', () => {
  let compound = 0;
  for (let st = 1; st <= 3; st++) for (const q of p3Round(st, 3300 + st, 40)) {
    const text = [q.prompt, ...q.params.tray.map(v => L3.label(v, q.form)), L3.answerText(q)].join(' | ');
    assert.ok(!/\d\.\d|≈|round|about|nearly|decimal/i.test(text), text);
    for (const m of text.matchAll(/(\d+) m (\d+) cm/g)) { compound++; assert.ok(+m[2] >= 1 && +m[2] <= 99, m[0]); assert.ok(+m[1] >= 1 && +m[1] <= 9, m[0]); }
    assert.ok(!/ m 0 cm|\b0 m\b/.test(text), text);
    for (const line of [q.prompt]) assert.ok((line.match(/=/g) || []).length <= 1, line);
  }
  assert.ok(compound > 1000);
  assert.equal(L3.label(235), '2 m 35 cm'); assert.equal(L3.label(35), '35 cm'); assert.equal(L3.label(205), '2 m 5 cm'); assert.equal(L3.label(235, 'cm'), '235 cm');
});

test('P3Length stage 1: a ruler of whole metres and a cm strip in 5 cm steps; the pile reads in m and cm', () => {
  for (const q of p3Round(1, 3400, 40)) {
    assert.equal(q.kind, 'read'); assert.equal(q.form, 'compound'); assert.equal(q.need, 1);
    assert.ok(q.params.metres >= 1 && q.params.metres <= 4 && q.params.cm >= 5 && q.params.cm <= 95 && q.params.cm % 5 === 0);
    assert.equal(L3.label(q.params.tray[L3.working(q)[0][0]]), `${q.params.metres} m ${q.params.cm} cm`, 'the right plank reads the ruler');
    assert.ok(!/\d/.test(q.prompt), 'reading the ruler is the skill: no reading in the words');
  }
});

test('P3Length stage 2 keeps compound units: m and cm into cm, and cm into m and cm, three each', () => {
  for (const q of p3Round(2, 3500, 10).concat()) {
    if (q.kind === 'to_cm') { assert.equal(q.form, 'cm'); assert.ok(/^Change \d+ m \d+ cm into cm\./.test(q.prompt), q.prompt); assert.ok(q.params.tray.includes(q.params.metres * 100 + q.params.cm)); }
    else { assert.equal(q.kind, 'to_m'); assert.equal(q.form, 'compound'); assert.ok(/^Change \d+ cm into m and cm\./.test(q.prompt), q.prompt); }
  }
  const r = L3.round(2, core.rngFrom(9));
  assert.deepEqual(r.map(q => q.kind), ['to_cm', 'to_m', 'to_cm', 'to_m', 'to_cm', 'to_m']);
});

test('P3Length stage 3: join, take away, fill; sums with and without regrouping; a pair is 1 of 8', () => {
  for (let i = 0; i < 40; i++) {
    const r = L3.round(3, core.rngFrom(3600 + i));
    assert.deepEqual(r.map(q => q.kind), ['join', 'rest', 'fill', 'join', 'rest', 'fill']);
    assert.deepEqual(r.map(q => q.need), [1, 1, 2, 1, 1, 2]);
    const [j1, r1, , j2, r2] = r;
    const [x, y] = j1.params.laid, [x2, y2] = j2.params.laid;
    assert.ok(x % 100 + y % 100 < 100 && x2 % 100 + y2 % 100 >= 100, 'regroup flags');
    assert.ok(r1.params.total % 100 >= r1.params.laid[0] % 100 && r2.params.total % 100 < r2.params.laid[0] % 100, 'borrow flags');
    for (const j of [j1, j2]) assert.equal(j.params.gap, j.params.laid[0] + j.params.laid[1]);
    for (const q of [r1, r2]) { assert.equal(q.params.gap, q.params.total - q.params.laid[0]); assert.ok(q.params.tray.every(v => v < q.params.total), 'no plank is as long as the whole gap'); }
  }
});

test('P3Length: a different question each time, never the same twice in a row', () => {
  for (let st = 1; st <= 3; st++) { const qs = p3Round(st, 3700 + st, 40); for (let i = 1; i < qs.length; i++) if (i % 6) assert.notEqual(qs[i].prompt + qs[i].params.gap, qs[i - 1].prompt + qs[i - 1].params.gap); }
});

/* a child who picks planks at random for every gap; retry: a second random pick after the hint */
function p3Random(stage, rng, retry) {
  const out = [], draw = q => { const n = q.params.tray.length, a = Math.floor(rng() * n); if (q.need === 1) return [a]; let b; do { b = Math.floor(rng() * n); } while (b === a); return [a, b]; };
  for (const q of L3.round(stage, rng)) out.push(L3.check(q, draw(q)) ? 'first' : retry && L3.check(q, draw(q)) ? 'second' : 'missed');
  return core.score(out).points >= L3.PASS;
}
test('P3Length: random planks never pass a stage (200 seeded rounds, and under 1% of 10000)', () => {
  for (let st = 1; st <= 3; st++) {
    const rng = core.rngFrom(3800 + st);
    for (let i = 0; i < 200; i++) assert.equal(p3Random(st, rng, false), false);
    let p = 0, pr = 0; for (let i = 0; i < 10000; i++) { if (p3Random(st, rng, false)) p++; if (p3Random(st, rng, true)) pr++; }
    assert.ok(p / 10000 < 0.01, `stage ${st}: ${p}`); assert.ok(pr / 10000 < 0.05, `stage ${st} with a second try: ${pr}`);
  }
});

const wrongPicks = q => subsets(q).filter(s => !L3.check(q, s));
test('P3Length hints: a picture drawHint knows, one = per line, a line for every wrong pick', () => {
  for (let st = 1; st <= 3; st++) for (const q of p3Round(st, 3900 + st, 10)) for (const s of wrongPicks(q).slice(0, 12)) {
    const h = L3.hint(q, s);
    assert.ok(h.key && /_wrong$/.test(h.key));
    assert.equal(h.picture.type, 'steps');
    assert.ok(h.picture.steps.length >= 2);
    assert.ok(h.lines.length >= 1 && h.lines.every(l => typeof l === 'string' && l.length));
    for (const line of [...h.lines, ...h.picture.steps]) assert.ok((line.match(/=/g) || []).length <= 1, line);
  }
});

test('P3Length hints never show the answer, never an equation that works it out, and never a wrong plank', () => {
  for (let st = 1; st <= 3; st++) for (const q of p3Round(st, 4000 + st, 10)) for (const s of wrongPicks(q).slice(0, 12)) {
    const h = L3.hint(q, s), lines = [...h.lines, ...h.picture.steps], text = lines.join(' | ');
    const right = q.answer, texts = new Set();
    for (const v of right) { texts.add(L3.label(v, q.form)); texts.add(L3.label(v, 'cm')); texts.add(String(v)); }
    for (const t of texts) assert.ok(!text.includes(t), `${t} in "${text}"`);
    for (const line of lines) {
      if (!line.includes('=')) continue;
      const [lhs, rhs] = line.split('=').map(x => x.trim());
      assert.ok(!/\d/.test(rhs) || /^\d+ (m|cm)$/.test(rhs), line);
      if (q.kind !== 'to_m') assert.ok(!texts.has(rhs), line);
    }
    for (const g of [q.params.gap]) assert.ok(!text.includes(String(g)));
    assert.ok(!/bigger|larger|less than|more than/i.test(text), text);
  }
});

test('P3Length hints name no length at all, except the conversion fact 1 m = 100 cm', () => {
  for (let st = 1; st <= 3; st++) for (const q of p3Round(st, 4100 + st, 10)) for (const s of wrongPicks(q).slice(0, 6)) {
    const h = L3.hint(q, s), text = [...h.lines, ...h.picture.steps].join(' ').replace(/\b100 cm\b|\b1 m\b|from 0/g, '');
    assert.ok(!/\d/.test(text), `${text}`);
  }
});

test('P3Length fill hint: it only says whether the two planks the child picked are longer or shorter, and that is true', () => {
  for (const q of p3Round(3, 4200, 30).filter(x => x.kind === 'fill')) for (const s of wrongPicks(q)) {
    const total = s.reduce((a, i) => a + q.params.tray[i], 0), h = L3.hint(q, s), text = h.lines.join(' ');
    assert.ok(total > q.params.gap ? /longer than the gap/.test(text) : /shorter than the gap/.test(text), `${total} vs ${q.params.gap}: ${text}`);
    assert.ok(total > q.params.gap ? !/shorter/.test(text) : !/longer/.test(text), text);
  }
});

test('P3Length: answerText names the right plank(s) in the pile\'s own form', () => {
  const q = L3.round(2, core.rngFrom(1))[0], q2 = L3.round(3, core.rngFrom(2))[2];
  assert.equal(L3.answerText(q), L3.label(q.params.gap, 'cm'));
  assert.ok(/ and /.test(L3.answerText(q2)));
});
