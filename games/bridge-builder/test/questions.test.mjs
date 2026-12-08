// Tests for Wala's Bridge Builder.   Run:  node --test games/bridge-builder/test/questions.test.mjs
// 1. The story team's 45 worked P1 examples (content.json) are right under our checks.
// 2. For every river, 500 generated gaps have a correct keyed answer, re-worked a second way
//    (searching the tray by hand, counting on, repeated addition, counting units, writing tens and ones as digits).
// 3. Wording and ranges follow the story team's templates; trays hold exactly one working set.
// 4. Random tapping (planks, pad, ten/one buttons) cannot cross a river.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Q = require('../questions.js'), core = require('../../shared/den-games-core.js');
const content = JSON.parse(fs.readFileSync(new URL('../content.json', import.meta.url), 'utf8'));

const countOn = (a, b) => { let t = a; for (let k = 0; k < b; k++) t++; return t; };
function pairsByHand(tray, n) { const out = []; for (let i = 0; i < tray.length; i++) for (let j = i + 1; j < tray.length; j++) if (countOn(tray[i], tray[j]) === n) out.push([i, j]); return out; }
function threesByHand(tray, n) { const out = []; for (let i = 0; i < tray.length; i++) for (let j = i + 1; j < tray.length; j++) for (let k = j + 1; k < tray.length; k++) if (countOn(countOn(tray[i], tray[j]), tray[k]) === n) out.push([i, j, k]); return out; }
const asIndices = (tray, vals) => { const used = new Set(); return vals.map(v => { const i = tray.findIndex((x, k) => x === v && !used.has(k)); used.add(i); return i; }); };

test('the story team\'s worked examples are right under our checks', () => {
  let n = 0;
  for (const rv of content.rivers) for (const t of rv.types) {
    assert.equal(t.enabled, true);
    for (const e of t.examples) {
      const p = e.params;
      if (t.type === 'bond' || t.type === 'fill_three') {
        const q = { input: 'tray', need: t.type === 'bond' ? 2 : 3, params: p };
        assert.equal(Q.check(q, asIndices(p.tray, e.example_answer)), true, e.prompt);
        const all = t.type === 'bond' ? pairsByHand(p.tray, p.gap) : threesByHand(p.tray, p.gap);
        for (const ix of all) assert.equal(Q.check(q, ix), true);
        assert.equal(all.length, 1, 'their tray has exactly one working set too');
        assert.equal(p.tray.length, Q.TRAY[t.type]);
        assert.deepEqual(all[0].map(i => p.tray[i]).sort((a, b) => a - b), (e.answer.pair || e.answer.set).slice().sort((a, b) => a - b));
      } else if (t.type === 'tens_ones_fill') {
        const q = { input: 'tens', params: p };
        assert.equal(Q.check(q, e.answer.fewest), true);
        assert.equal(Q.check(q, { tens: e.answer.fewest.tens - 1, ones: e.answer.fewest.ones + 10 }), e.answer.fewest.tens >= 1);  // any mix is right
      } else {
        assert.equal(Q.check({ input: 'number', answer: e.answer }, e.answer), true);
      }
      n++;
    }
  }
  assert.equal(n, 45);
});

// units per the story rule (their examples may not show all three); ten-plank(s)/one-plank(s) either way
const shape = s => s.replace(/paper clips|blocks|pencils/g, 'UNIT').replace(/\d+/g, '#').replace(/ten-planks?/g, 'ten-plank').replace(/one-planks?/g, 'one-plank');
const shapes = {};
for (const rv of content.rivers) for (const t of rv.types) for (const e of t.examples) (shapes[t.type] = shapes[t.type] || new Set()).add(shape(e.prompt));
shapes.measure_cm = new Set([shape('How long is the gap? Use the ruler.')]);  // HQ: no readings in the words (story team updating their wording)

function rework(q) {
  const p = q.params;
  switch (q.kind) {
    case 'bond': { const all = pairsByHand(p.tray, p.gap); assert.equal(all.length, 1, 'exactly one pair works'); return all[0]; }
    case 'fill_three': { const all = threesByHand(p.tray, p.gap); assert.equal(all.length, 1, 'exactly one three works'); return all[0]; }
    case 'add_three': return countOn(countOn(p.planks[0], p.planks[1]), p.planks[2]);
    case 'equal_planks': { let t = 0; for (let k = 0; k < p.planks; k++) t = countOn(t, p.each); return t; }
    case 'measure_units': return Array.from({ length: p.length }, () => p.icon).length;
    case 'measure_cm': { let k = 0; for (let v = p.ruler_start_cm; v < p.ruler_end_cm; v++) k++; return k; }  // count the cm spaces
    case 'tens_ones_read': return Number(`${p.tens}${p.ones}`);
    case 'tens_ones_fill': { let t = 0, o = p.gap; while (o >= 10) { o -= 10; t++; } return { tens: t, ones: o }; }
  }
}

for (const rv of Q.RIVERS) {
  test(`river ${rv.river} (${rv.title}): 500 gaps have a correct keyed answer, within the rules`, () => {
    const rng = core.rngFrom(8000 + rv.river); let n = 0;
    while (n < 500) {
      const gaps = Q.round(rv.river, rng);
      assert.deepEqual(gaps.map(q => q.kind), rv.mix);
      for (const q of gaps) {
        n++; const p = q.params, r = rework(q);
        assert.ok(shapes[q.kind].has(shape(q.prompt)), `${q.kind}: "${q.prompt}" doesn't match the story team's wording`);
        if (q.input === 'tray') {
          assert.equal(Q.check(q, r), true); assert.deepEqual(r.map(i => p.tray[i]).sort(), q.answer.slice().sort());
          assert.equal(p.tray.length, Q.TRAY[q.kind]);
          assert.equal(Q.check(q, [r[0], r[0], ...r.slice(2)]), false, 'a plank cannot be used twice');
          const [plo, phi] = q.kind === 'bond' && rv.river === 2 ? [1, 10] : [1, 9];
          assert.ok(p.tray.every(x => x >= plo && x <= phi));
          if (q.kind === 'bond') assert.ok(rv.river === 1 ? p.gap >= 3 && p.gap <= 10 : p.gap >= 11 && p.gap <= 20);
          else assert.ok(p.gap >= 8 && p.gap <= 20);
        } else if (q.input === 'tens') {
          assert.deepEqual(q.answer, r); assert.equal(Q.check(q, r), true); assert.ok(p.gap >= 20 && p.gap <= 100);
          assert.equal(Q.check(q, { tens: r.tens, ones: r.ones + 1 }), false);
        } else {
          assert.equal(q.answer, r); assert.equal(Q.check(q, r), true);
          for (const off of [-1, 1, 10]) assert.equal(Q.check(q, r + off), false);
          if (q.kind === 'add_three') assert.ok(r >= 6 && r <= 20 && p.planks.every(x => x >= 1 && x <= 9));
          if (q.kind === 'equal_planks') assert.ok(r <= 25 && p.planks >= 2 && p.planks <= 5 && p.each >= 2 && p.each <= 5);
          if (q.kind === 'measure_units') assert.ok(r >= 3 && r <= 15);
          if (q.kind === 'measure_cm') assert.ok(!/\d/.test(q.prompt), `the cm question must not give the readings: "${q.prompt}"`);
          if (q.kind === 'measure_cm') assert.ok(r >= 2 && r <= 15 && p.ruler_start_cm >= 0 && p.ruler_start_cm <= 5);
          if (q.kind === 'tens_ones_read') assert.ok(p.tens >= 1 && p.tens <= 9 && p.ones >= 0 && p.ones <= 9);
        }
      }
    }
  });
}

test('hint pictures match the gap', () => {
  const rng = core.rngFrom(21);
  for (let k = 0; k < 300; k++) for (const rv of Q.RIVERS) for (const q of Q.round(rv.river, rng)) {
    const h = Q.hint(q), p = h.picture;
    assert.equal(h.key, q.hint);
    if (p.type === 'tenframe') assert.ok(p.a + p.b === p.whole && p.whole <= 10);
    if (p.type === 'jumpline') assert.equal(p.jumps[0] + p.jumps[1], q.params.gap);
    if (p.type === 'make10') { assert.equal(p.first[0] + p.first[1] + p.last, q.kind === 'add_three' ? q.answer : q.params.gap); }
    if (p.type === 'runsum') assert.equal(p.each * p.count, q.answer);
    if (p.type === 'units') assert.ok(p.numbered < p.length, 'the hint never numbers the last unit');
    if (p.type === 'ruler') { assert.equal(p.end - p.start, q.answer); assert.ok(p.numbered < q.answer, 'the hint never numbers the last cm'); }
    if (p.type === 'tensones') assert.equal(p.tens * 10 + p.ones, q.kind === 'tens_ones_read' ? q.answer : q.params.gap);
  }
});

/* random tapping, as on the real screen: tray → random planks; pad → 1 to maxDigits random digits;
   ten/one buttons → +10, +1, ⌫ and Lay pressed at random until Lay. A second try after a miss. */
function randomResponse(q, rng) {
  if (q.input === 'tray') { const ix = [...q.params.tray.keys()]; for (let i = ix.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ix[i], ix[j]] = [ix[j], ix[i]]; } return ix.slice(0, q.need); }
  if (q.input === 'tens') { const laid = []; for (;;) { const b = Math.floor(rng() * 4);
    if (b === 0) laid.push(10); else if (b === 1) laid.push(1); else if (b === 2) laid.pop(); else if (laid.length) break; }
    return { tens: laid.filter(x => x === 10).length, ones: laid.filter(x => x === 1).length }; }
  const n = 1 + Math.floor(rng() * q.maxDigits); let s = ''; for (let k = 0; k < n; k++) s += Math.floor(rng() * 10); return Number(s);
}
for (const rv of Q.RIVERS) {
  test(`river ${rv.river}: random tapping cannot cross it (100,000 tries)`, () => {
    const rng = core.rngFrom(77000 + rv.river); let passed = 0, ok = 0, asked = 0;
    for (let run = 0; run < 100000; run++) {
      const out = Q.round(rv.river, rng).map(q => { asked++; if (Q.check(q, randomResponse(q, rng))) { ok++; return 'first'; } if (Q.check(q, randomResponse(q, rng))) { ok++; return 'second'; } return 'missed'; });
      if (core.score(out).points >= Q.PASS) passed++;
    }
    console.log(`    river ${rv.river}: random taps built ${(100 * ok / asked).toFixed(2)}% of gaps; rivers crossed: ${passed} of 100000`);
    assert.equal(passed, 0);
  });
}
