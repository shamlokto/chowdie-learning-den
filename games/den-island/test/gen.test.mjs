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
