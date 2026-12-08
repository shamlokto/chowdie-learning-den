// Tests for the Hawker Stall question generators.   Run:  node --test games/hawker-stall/test/
// 1. For every built stage, 500 generated questions all have a correct keyed answer (re-worked here, not read back).
// 2. A player who taps at random (as the game's own controls allow) cannot finish a stage.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Q = require('../questions.js');

const built = [];
for (const mode of ['p1', 'p3']) for (const s of Q.STAGES[mode]) if (s.ready) built.push([mode, s.stage]);

// the answer worked out independently from the question's own numbers
function expected(q) {
  if (q.kind === 'count') { assert.ok(q.n >= 2 && q.n <= 10, 'count 2 to 10'); return q.n; }
  if (q.kind === 'times') {
    assert.ok(q.plates >= 2 && q.plates <= 10, 'plates 2..10');
    assert.ok([6, 7].includes(q.each), 'times table 6 or 7');
    let total = 0; for (let k = 0; k < q.plates; k++) total += q.each;  // count in groups, not with *
    return total;
  }
  throw new Error('unknown kind ' + q.kind);
}

for (const [mode, stage] of built) {
  test(`${mode} stage ${stage}: 500 questions all have a correct keyed answer`, () => {
    const rng = Q.rngFrom(1000 + stage + (mode === 'p3' ? 50 : 0));
    let n = 0;
    while (n < 500) {
      for (const q of Q.round(mode, stage, rng)) {
        if (n++ >= 500) break;
        const want = expected(q);
        assert.equal(q.answer, want, JSON.stringify(q));
        const plate = v => q.input === 'tray' ? { [q.dish]: v } : v;
        assert.equal(Q.check(q, plate(want)), true);
        for (const off of [-2, -1, 1, 2]) assert.equal(Q.check(q, plate(want + off)), false, 'near miss must be wrong');
        if (q.input === 'tray') {
          assert.notEqual(q.other, q.dish, 'two different dishes on the tray');
          assert.equal(Q.check(q, { [q.dish]: want, [q.other]: 1 }), false, 'the other dish must not be on the plate');
          assert.equal(Q.check(q, { [q.other]: want }), false, 'the wrong dish is wrong');
          assert.equal(Q.check(q, { [q.dish]: want, [q.other]: 0 }), true, 'an empty other dish is fine');
        } else assert.equal(Q.check(q, String(want)), false, 'only whole numbers count');
        const w = Q.words(q, null);
        assert.match(w.order + w.ask, new RegExp('\\b' + (q.kind === 'count' ? q.n : q.plates) + '\\b'), 'the order names its number');
        const h = Q.hint(q, plate(want + 1));
        assert.ok(h.say.length > 0, 'a hint for a wrong answer');
        if (q.kind === 'count') { assert.equal(h.n, q.n); assert.ok(q.trayEach >= q.n, 'the tray has enough of the dish'); }
        if (q.kind === 'times') { assert.equal(h.groups * h.each, q.answer, 'hint picture adds up to the answer'); }
      }
    }
  });

  test(`${mode} stage ${stage}: no answer twice in a row within a round`, () => {
    const rng = Q.rngFrom(7 + stage);
    for (let r = 0; r < 200; r++) {
      const qs = Q.round(mode, stage, rng);
      assert.equal(qs.length, Q.CUSTOMERS);
      for (let k = 1; k < qs.length; k++) assert.notEqual(qs[k].answer, qs[k - 1].answer);
    }
  });
}

// A random tapper, driving the same controls the game shows:
//   tray: taps random tray items of either dish (add one) or random plate items (take one off), then Serve
//         (Serve needs at least 1 item on the plate);
//   keypad: types 1 to maxDigits random digits, then Serve.
function randomResponse(q, rng) {
  if (q.input === 'tray') {
    const plate = { [q.dish]: 0, [q.other]: 0 }, ids = [q.dish, q.other];
    const taps = 1 + Math.floor(rng() * 40);
    for (let t = 0; t < taps; t++) {
      const id = ids[Math.floor(rng() * 2)];
      if (rng() < 0.6) plate[id] = Math.min(q.trayEach, plate[id] + 1);
      else plate[id] = Math.max(0, plate[id] - 1);
    }
    if (plate[q.dish] + plate[q.other] === 0) plate[ids[Math.floor(rng() * 2)]] = 1;  // Serve needs something on the plate
    return plate;
  }
  if (q.input === 'keypad') {
    const len = 1 + Math.floor(rng() * q.maxDigits);
    let s = ''; for (let k = 0; k < len; k++) s += Math.floor(rng() * 10);
    return Number(s);
  }
  throw new Error('unknown input ' + q.input);
}

for (const [mode, stage] of built) {
  test(`${mode} stage ${stage}: random tapping cannot finish the stage (100,000 tries)`, () => {
    const rng = Q.rngFrom(424242 + stage);
    let finished = 0, rightAnswers = 0, asked = 0;
    for (let run = 0; run < 100000; run++) {
      const outcomes = Q.round(mode, stage, rng).map(q => {
        asked++;
        if (Q.check(q, randomResponse(q, rng))) { rightAnswers++; return 'first'; }
        if (Q.check(q, randomResponse(q, rng))) { rightAnswers++; return 'second'; }
        return 'missed';
      });
      if (Q.result(outcomes).passed) finished++;
    }
    console.log(`    ${mode} stage ${stage}: random taps served ${(100 * rightAnswers / asked).toFixed(1)}% of customers; stages finished: ${finished} of 100000`);
    assert.equal(finished, 0);
  });
}

test('stages not built yet say so instead of making questions', () => {
  assert.throws(() => Q.question('p1', 2, Q.rngFrom(1)), /not built yet/);
});
