// Tests for Robot Rush.   Run:  node --test games/robot-rush/test/questions.test.mjs
// 1. The story team's 90 worked examples (content.json) are right under our checks.
// 2. For every stage, 500 generated robots and the boss have a correct keyed answer, re-worked a second way
//    (repeated addition, repeated subtraction for division, the fact family for missing numbers).
// 3. Wording follows the story team's templates; tables and ranges follow their rules.
// 4. Boss robots: stopping after step 1 gets the "two steps" hint.
// 5. Random tapping on the number pad cannot pass a stage.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Q = require('../questions.js'), core = require('../../shared/den-games-core.js');
const content = JSON.parse(fs.readFileSync(new URL('../content.json', import.meta.url), 'utf8'));

const times = (a, b) => { let t = 0; for (let k = 0; k < b; k++) t += a; return t; };
const shareOut = (n, d) => { let k = 0; while (n >= d) { n -= d; k++; } assert.equal(n, 0, 'divides exactly'); return k; };
function rework(q) {
  const p = q.params;
  switch (q.kind) {
    case 'multiply': assert.ok([p.a, p.b].includes(p.table)); return times(p.a, p.b);
    case 'divide': return shareOut(p.dividend, p.divisor);
    case 'missing_number': { const prod = times(p.table, p.other);
      if (p.form === '?÷t') return prod; return p.form === 'p÷?' ? shareOut(prod, p.table) === p.other && p.other : p.other; }
    case 'boss1': return times(p.each, p.robots) + p.extra;
    case 'boss2': { const v = times(p.each, p.boxes) - p.lost; assert.ok(v > 0); return v; }
    case 'boss3': return shareOut(times(p.each, p.robots), p.bins);
    case 'boss4': return times(p.big_each, p.big) + times(p.small_each, p.small);
    case 'boss5': { const v = shareOut(times(p.each, p.robots) - p.broken, p.teams); assert.ok(v >= 2); return v; }
  }
  throw new Error('no rework for ' + q.kind);
}

test('the 90 worked examples in content.json are right under our checks', () => {
  let n = 0;
  for (const st of content.stages) for (const t of [...st.types, st.boss]) for (const e of t.examples) {
    const kind = t.type;
    const q = { kind, params: e.params, answer: e.answer };
    assert.equal(rework(q), e.answer, e.prompt);
    assert.equal(Q.check(q, e.answer), true);
    n++;
  }
  assert.equal(n, 90);
});

const shape = s => s.replace(/\d+/g, '#');
const exampleShapes = {};
for (const st of content.stages) for (const t of [...st.types, st.boss]) for (const e of t.examples)
  (exampleShapes[t.type] = exampleShapes[t.type] || new Set()).add(shape(e.prompt));

for (const st of Q.STAGES) {
  test(`stage ${st.stage} (${st.title}): 500 robots and every boss have a correct keyed answer, within the rules`, () => {
    const rng = core.rngFrom(7000 + st.stage); let n = 0;
    while (n < 500) {
      const r = Q.round(st.stage, rng);
      assert.deepEqual(r.waves.map(w => w.length), Q.WAVES);
      for (const w of r.waves) { const kinds = new Set(w.map(q => q.kind)); assert.equal(kinds.size, st.kinds.length, 'every kind in every wave'); }
      for (const q of [...r.waves.flat(), r.boss]) {
        n++;
        assert.equal(q.answer, rework(q), q.prompt);
        assert.equal(Q.check(q, q.answer), true);
        for (const off of [-1, 1, 10]) assert.equal(Q.check(q, q.answer + off), false);
        assert.ok(Number.isInteger(q.answer) && q.answer > 0);
        assert.ok(exampleShapes[q.kind].has(shape(q.prompt)), `${q.kind}: "${q.prompt}" doesn't match the story team's wording`);
        const p = q.params;
        if (q.kind === 'multiply') { assert.ok(p.a >= 2 && p.a <= 10 && p.b >= 2 && p.b <= 10); if (st.stage < 5) assert.ok(st.tables.includes(p.table)); }
        if (q.kind === 'divide') { if (st.stage < 5) assert.ok(st.tables.includes(p.divisor)); assert.ok(q.answer >= 2 && q.answer <= 10); }
        if (q.kind === 'missing_number') assert.ok((st.stage === 5 ? [6, 7, 8, 9] : st.tables).includes(p.table));
      }
    }
  });
}

test('stage 5 multiplication: tables 6–9 come about twice as often as each other table', () => {
  const rng = core.rngFrom(3), count = {};
  for (let k = 0; k < 20000; k++) { const q = Q.fact(5, 'multiply', rng); count[q.params.table] = (count[q.params.table] || 0) + 1; }
  const low = [2, 3, 4, 5, 10].map(t => count[t]), high = [6, 7, 8, 9].map(t => count[t]);
  const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
  assert.ok(Math.abs(avg(high) / avg(low) - 2) < 0.15, JSON.stringify(count));
});

test('boss robots: an answer that stops after step 1 gets the two-steps hint', () => {
  const rng = core.rngFrom(11);
  for (let k = 0; k < 300; k++) for (const st of Q.STAGES) {
    const b = Q.boss(st.stage, rng), s1 = Array.isArray(b.step1) ? b.step1 : [b.step1];
    for (const v of s1) if (v !== b.answer) assert.equal(Q.hint(b, v).key, 'boss_one_step');
    let wrong = b.answer + 7; while (s1.includes(wrong)) wrong++;  // any other wrong answer
    assert.notEqual(Q.hint(b, wrong).key, 'boss_one_step');
  }
});

test('hint pictures add up', () => {
  const rng = core.rngFrom(12);
  for (let k = 0; k < 300; k++) {
    const m = Q.fact(3, 'multiply', rng), hm = Q.hint(m, 0).picture; assert.equal(hm.rows * hm.cols, m.answer);
    const d = Q.fact(3, 'divide', rng), hd = Q.hint(d, 0).picture; assert.equal(hd.total / hd.size, d.answer);
    const x = Q.fact(4, 'missing_number', rng), hx = Q.hint(x, 0).picture; assert.equal(hx.left * hx.right, hx.top);
    assert.equal(hx.hide === 'top' ? hx.top : hx.right, x.answer, 'the glowing corner is the missing number');
  }
});

// random tapping: 1 to maxDigits random digits, then Enter; a second try after a miss
function randomResponse(q, rng) { const n = 1 + Math.floor(rng() * q.maxDigits); let s = ''; for (let k = 0; k < n; k++) s += Math.floor(rng() * 10); return Number(s); }
for (const st of Q.STAGES) {
  test(`stage ${st.stage}: random tapping cannot pass it (100,000 tries)`, () => {
    const rng = core.rngFrom(99000 + st.stage); let passed = 0, ok = 0, asked = 0;
    const play = q => { asked++; if (Q.check(q, randomResponse(q, rng))) { ok++; return 'first'; } if (Q.check(q, randomResponse(q, rng))) { ok++; return 'second'; } return 'missed'; };
    for (let run = 0; run < 100000; run++) {
      const r = Q.round(st.stage, rng);
      if (Q.result({ waves: r.waves.map(w => w.map(play)), boss: play(r.boss) }).passed) passed++;
    }
    console.log(`    stage ${st.stage}: random taps stopped ${(100 * ok / asked).toFixed(2)}% of robots; stages passed: ${passed} of 100000`);
    assert.equal(passed, 0);
  });
}
