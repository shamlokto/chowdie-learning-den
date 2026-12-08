// Tests for the Robot Path place logic (no browser).   Run: node --test games/den-island/test/places.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { answerOnce, gateChoices, nearMisses } from '../js/places/robot-path.js';
import { padNew, padPress, padEnter, padText, responseText, rightResponse, wrongResponse, keysFor, SAY, TRAY_ENTRY, TRAY_SLOTS, TOUCH_R, trayKeys, faceFor } from '../js/places/hawker.js';
import { stageResult } from '../js/state.js';
const require = createRequire(import.meta.url);
const core = require('../../shared/den-games-core.js');
const RobotQ = require('../../robot-rush/questions.js');
const P1SumsQ = require('../js/gen/p1-sums.js');
const P1MoneyQ = require('../js/gen/p1-money.js');
const HawkerQ = require('../../hawker-stall/questions.js');
globalThis.P1MoneyQ = P1MoneyQ;                       // hawker.js reads its question sets from globals, as in the page

test('answerOnce: true once, then false for the same gate', () => {
  const state = { answered: new Set(), hintShowing: false };
  const gate = { id: 'g1' };
  assert.equal(answerOnce(gate, state), true);
  assert.equal(answerOnce(gate, state), false);
  assert.equal(answerOnce({ id: 'g2' }, state), true);   // another gate is its own
});

test('answerOnce: false while a hint is showing, and it does not use the gate up', () => {
  const state = { answered: new Set(), hintShowing: true };
  const gate = { id: 'g1' };
  assert.equal(answerOnce(gate, state), false);
  state.hintShowing = false;
  assert.equal(answerOnce(gate, state), true);
});

test('answerOnce: a locked gate (still shaking after a wrong answer) is refused', () => {
  const state = { answered: new Set(), hintShowing: false, lock: 0.5 };
  assert.equal(answerOnce({ id: 'g' }, state), false);
});

test('gateChoices: three different whole numbers, exactly one right, in order', () => {
  for (const Q of [P1SumsQ, RobotQ]) for (let st = 1; st <= Q.STAGES.length; st++) {
    const rng = core.rngFrom(st * 31);
    for (let i = 0; i < 30; i++) {
      const r = Q.round(st, rng);
      for (const q of [...r.waves.flat(), r.boss]) {
        const c = gateChoices(q, rng);
        assert.equal(c.length, 3);
        assert.equal(new Set(c).size, 3, q.prompt);
        assert.ok(c.every(n => Number.isInteger(n) && n >= 0), `${q.prompt} ${c}`);
        assert.equal(c.filter(n => Q.check(q, n)).length, 1, q.prompt);
        assert.deepEqual(c, [...c].sort((a, b) => a - b));
      }
    }
  }
});

test('nearMisses never contain the answer', () => {
  const rng = core.rngFrom(5);
  for (const Q of [P1SumsQ, RobotQ]) for (let st = 1; st <= Q.STAGES.length; st++) {
    const r = Q.round(st, rng);
    for (const q of [...r.waves.flat(), r.boss]) assert.ok(!nearMisses(q).includes(q.answer), q.prompt);
  }
});

/* a child who walks into a random gate for every question. retry: after a wrong gate the hint shows and they pick again at random. */
function randomRun(Q, stage, rng, retry) {
  const r = Q.round(stage, rng), outcomes = { waves: [], boss: 'missed' };
  const play = q => {
    const c = gateChoices(q, rng);
    if (Q.check(q, c[Math.floor(rng() * 3)])) return 'first';
    return retry && Q.check(q, c[Math.floor(rng() * 3)]) ? 'second' : 'missed';
  };
  for (const w of r.waves) outcomes.waves.push(w.map(play));
  outcomes.boss = play(r.boss);
  return Q.result(outcomes);
}
const rate = (Q, st, seed, retry, rounds = 10000) => {
  const rng = core.rngFrom(seed);
  let passes = 0;
  for (let i = 0; i < rounds; i++) if (randomRun(Q, st, rng, retry).passed) passes++;
  return passes / rounds;
};
const SETS = [[P1SumsQ, [1, 2, 3, 4]], [RobotQ, [3, 4, 5]]];

test('a random gate every time never passes a stage (under 1% of 10000 seeded rounds; about 0.6% in theory)', () => {
  for (const [Q, stages] of SETS) for (const st of stages) assert.ok(rate(Q, st, 1000 + st, false) < 0.01, `stage ${st}`);
});

test('even with a random second try after each hint, guessing almost never passes (under 5%)', () => {
  for (const [Q, stages] of SETS) for (const st of stages) assert.ok(rate(Q, st, 2000 + st, true) < 0.05, `stage ${st}`);
});

test('P1 gates stay inside the stage range (10, 20, 100)', () => {
  const rng = core.rngFrom(77), caps = { 1: 10, 2: 20, 3: 100, 4: 100 };
  for (let st = 1; st <= 4; st++) for (let i = 0; i < 40; i++) {
    const r = P1SumsQ.round(st, rng);
    for (const q of [...r.waves.flat(), r.boss]) for (const n of gateChoices(q, rng)) assert.ok(n <= caps[st], `${q.prompt} ${n}`);
  }
});

/* ---------------- Hawker Stall ---------------- */
test('hawker pad: digits, the cap, a leading zero, take-back', () => {
  const q = { input: 'number', maxDigits: 3 };
  let pad = padNew(q);
  assert.equal(padText(pad, q), '?');
  for (const k of ['1', '2', '3', '4']) pad = padPress(pad, q, k);
  assert.equal(padText(pad, q), '123');                    // a fourth digit is refused
  pad = padPress(pad, q, 'back'); assert.equal(padText(pad, q), '12');
  pad = padNew(q); pad = padPress(pad, q, '0'); pad = padPress(pad, q, '7');
  assert.equal(padText(pad, q), '7');                      // no leading zero
  assert.deepEqual(padEnter(padNew(q), q).response, null); // an empty bell is not an answer
  assert.equal(padEnter(padPress(padNew(q), q, '9'), q).response, 9);
});

test('hawker pad: money is typed in cents and shown $x.yz; divide takes two boxes', () => {
  const m = { input: 'money', maxDigits: 5 };
  let pad = padNew(m);
  assert.equal(padText(pad, m), '$0.00');
  for (const k of ['3', '6', '0']) pad = padPress(pad, m, k);
  assert.equal(padText(pad, m), '$3.60');
  assert.equal(padEnter(pad, m).response, 360);
  const d = { input: 'divide', maxDigits: 3, params: { boxes: false } };
  pad = padNew(d);
  for (const k of ['1', '2']) pad = padPress(pad, d, k);
  let e = padEnter(pad, d);
  assert.equal(e.response, null); pad = e.pad;               // the first bell moves on to the left over
  assert.equal(pad.active, 1);
  assert.equal(padEnter(pad, d).response, null);             // the left over box is still empty
  pad = padPress(pad, d, '0');
  assert.deepEqual(padEnter(pad, d).response, { each: 12, left: 0 });
  assert.equal(padText(pad, d), '12 on each plate, 0 left over');
  pad = padPress(pad, d, 'back'); pad = padPress(pad, d, 'back');   // back past an empty box returns to the first
  assert.equal(pad.active, 0);
});

test('hawker: the right response is accepted and the wrong one refused, for every stage', () => {
  const rng = core.rngFrom(11);
  for (let st = 1; st <= 2; st++) for (const q of P1MoneyQ.round(st, rng)) {
    assert.equal(P1MoneyQ.check(q, rightResponse(q)), true);
    assert.equal(P1MoneyQ.check(q, wrongResponse(q)), false);
    assert.equal(keysFor(q, rightResponse(q)).at(-1), q.kind === 'pay' ? 'bell' : 'name' + q.answer);
  }
  for (let st = 1; st <= 5; st++) for (const q of HawkerQ.round('p3', st, rng)) {
    assert.equal(HawkerQ.check(q, rightResponse(q)), true, q.prompt);
    assert.equal(HawkerQ.check(q, wrongResponse(q)), false, q.prompt);
    // typing the keys on the pad gives back the response
    let pad = padNew(q), got = null;
    for (const k of keysFor(q, rightResponse(q))) { if (k === 'bell') { const e = padEnter(pad, q); pad = e.pad; if (e.response !== null) got = e.response; } else pad = padPress(pad, q, k); }
    assert.deepEqual(got, rightResponse(q), q.prompt);
    assert.ok(responseText(q, rightResponse(q)).length > 0);
  }
});

/* a child who drops random coins on the counter and rings the bell: 1 to 6 random pieces for every customer */
function randomPay(stage, rng, retry) {
  const qs = P1MoneyQ.round(stage, rng), out = [];
  const drop = () => Array.from({ length: core.int(rng, 1, 6) }, () => core.pick(rng, P1MoneyQ.DENOMS));
  const guess = q => (q.kind === 'name' ? core.pick(rng, q.choices) : drop());
  for (const q of qs) {
    if (P1MoneyQ.check(q, guess(q))) out.push('first');
    else out.push(retry && P1MoneyQ.check(q, guess(q)) ? 'second' : 'missed');
  }
  return core.score(out).points >= P1MoneyQ.PASS;
}
const payRate = (stage, seed, retry, rounds) => { const rng = core.rngFrom(seed); let n = 0; for (let i = 0; i < rounds; i++) if (randomPay(stage, rng, retry)) n++; return n / rounds; };

test('random money drops never pass stage 2 (200 seeded rounds, and under 1% of 20000)', () => {
  assert.equal(payRate(2, 3000, false, 200), 0);
  assert.equal(payRate(2, 3001, true, 200), 0);
  assert.ok(payRate(2, 3002, false, 20000) < 0.01);
});
test('random name blocks pass stage 1 less than 1% of the time, and with a random second try under 5%', () => {
  assert.ok(payRate(1, 3100, false, 20000) < 0.01, String(payRate(1, 3100, false, 20000)));
  assert.ok(payRate(1, 3101, true, 20000) < 0.05, String(payRate(1, 3101, true, 20000)));
});

test('hawker stage result: P1 and P3 pass with 6 of 8 points', () => {
  assert.equal(P1MoneyQ.PASS, 6); assert.equal(HawkerQ.PASS, 6);
  const fns = { score: core.score, hawkerPass: 6 };
  const o = (n1, n2) => [...Array(n1).fill('first'), ...Array(n2).fill('second'), ...Array(8 - n1 - n2).fill('missed')];
  assert.equal(stageResult('hawker', o(6, 0), fns).passed, true);
  assert.equal(stageResult('hawker', o(5, 2), fns).passed, true);    // five firsts and two seconds is 6
  assert.equal(stageResult('hawker', o(4, 3), fns).passed, false);   // 5.5
  assert.equal(stageResult('hawker', o(0, 8), fns).passed, false);
});

/* the words and pictures of every hint: P3 lines exist for every key, nothing prints the answer, one "=" a line */
const numbersIn = text => new Set((String(text).match(/\$?\d+(?:\.\d+)?¢?/g) || []).map(x => x.replace(/[$¢]/g, '')));
function hintText(h, say) { return [say, JSON.stringify(h.picture)].join(' '); }
test('P3 hints: a line for every key, one = per line, more/fewer and greater/smaller wording', () => {
  const keys = new Set();
  for (let st = 1; st <= 5; st++) {
    const rng = core.rngFrom(60 + st);
    for (let i = 0; i < 30; i++) for (const q of HawkerQ.round('p3', st, rng)) {
      for (const r of [wrongResponse(q), q.input === 'divide' ? { each: q.answer.each - 1 > 0 ? q.answer.each - 1 : 2, left: q.answer.left + q.params.plates } : wrongResponse(q), q.step1 != null ? q.step1 : wrongResponse(q)]) {
        const h = HawkerQ.hint(q, r);
        keys.add(h.key);
        assert.ok(SAY[h.key], `no line for ${h.key}`);
        if (h.picture.type === 'steps') for (const line of h.picture.steps) assert.ok((line.match(/=/g) || []).length <= 1, line);
      }
    }
  }
  for (const [k, line] of Object.entries(SAY)) {
    assert.ok(!/bigger|larger|less than|more than/i.test(line), `${k}: ${line}`);
    assert.ok((line.match(/=/g) || []).length <= 1, line);
  }
  assert.ok(keys.size >= 5, [...keys].join());
});

test('P3 hints never print the answer: every number in the hint is a number the question already gave, or the child\'s own', () => {
  for (let st = 1; st <= 5; st++) {
    const rng = core.rngFrom(80 + st);
    for (let i = 0; i < 40; i++) for (const q of HawkerQ.round('p3', st, rng)) {
      const given = numbersIn(q.prompt + ' ' + JSON.stringify(q.params) + ' ' + (q.steps || []).join(' '));
      const answers = q.input === 'divide' ? [q.answer.each, q.answer.left] : [q.answer];
      const w = wrongResponse(q), h = HawkerQ.hint(q, w);
      const say = `${q.prompt} Not ${responseText(q, w)}. Try again! ${SAY[h.key]}`;
      const seen = numbersIn(hintText(h, say.replace(q.prompt, '')));
      for (const a of answers) {
        const tokens = [String(a), q.input === 'money' ? (a / 100).toFixed(2) : null].filter(Boolean);
        for (const tk of tokens) if (seen.has(tk) && !given.has(tk) && !numbersIn(responseText(q, w)).has(tk)) assert.fail(`hint prints ${tk} for "${q.prompt}": ${say} ${JSON.stringify(h.picture)}`);
      }
    }
  }
});

test('the typing example in the hint lines is never an answer (all prices and change are multiples of 20¢)', () => {
  for (let st = 4; st <= 5; st++) for (const q of HawkerQ.round('p3', st, core.rngFrom(5))) if (q.input === 'money') assert.equal(q.answer % 20, 0);
  assert.ok(SAY.bill_wrong.includes('$2.05') && 205 % 20 !== 0);
});

/* the tray: a straight walk (or tap-to-walk) from the entry point to ANY slot touches only that slot */
test('tray: walking straight from the entry point to any slot touches only that slot', () => {
  assert.equal(TRAY_SLOTS.length, 12);
  for (let i = 0; i < 12; i++) {
    const t = TRAY_SLOTS[i], dx = t.x - TRAY_ENTRY.x, dz = t.z - TRAY_ENTRY.z, L = Math.hypot(dx, dz);
    assert.ok(Math.hypot(dx, dz) > TOUCH_R + 0.5, `slot ${i} is on the entry point`);
    let first = null;
    for (let d = 0; d <= L; d += 0.01) {
      const x = TRAY_ENTRY.x + dx / L * d, z = TRAY_ENTRY.z + dz / L * d;
      const touched = TRAY_SLOTS.map((o, j) => (Math.hypot(o.x - x, o.z - z) < TOUCH_R ? j : -1)).filter(j => j >= 0);
      if (touched.length) { first = touched; break; }
    }
    assert.deepEqual(first, [i], `walking to slot ${i} touches ${first}`);
  }
});
test('tray: blocks do not overlap, stay on the stall apron, and every question gets its own slots', () => {
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) assert.ok(Math.hypot(TRAY_SLOTS[i].x - TRAY_SLOTS[j].x, TRAY_SLOTS[i].z - TRAY_SLOTS[j].z) >= 0.95, `${i}/${j}`);
  for (const t of TRAY_SLOTS) assert.ok(t.x >= 14.9 && t.x <= 18.4 && t.z >= 21.5 && t.z <= 29.7, JSON.stringify(t));
  const rng = core.rngFrom(8), qs = [...P1MoneyQ.round(1, rng), ...P1MoneyQ.round(2, rng), ...HawkerQ.round('p3', 1, rng)];
  for (const q of qs) { const k = trayKeys(q); assert.equal(new Set(k.map(x => x.slot)).size, k.length); assert.equal(new Set(k.map(x => x.key)).size, k.length); }
  assert.equal(trayKeys(P1MoneyQ.round(2, rng)[0]).length, 10);
  assert.equal(trayKeys(HawkerQ.round('p3', 1, rng)[0]).length, 12);
});
test('stage 1 name blocks all look the same, so colour cannot give the answer', () => {
  const faces = new Set();
  for (const d of P1MoneyQ.DENOMS) faces.add(JSON.stringify(faceFor('name' + d)));
  assert.equal(faces.size, 1);
});
