// Tests for the Robot Path place logic (no browser).   Run: node --test games/den-island/test/places.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { answerOnce, gateChoices, nearMisses } from '../js/places/robot-path.js';
import { padNew, padPress, padEnter, padText, responseText, rightResponse, wrongResponse, keysFor, SAY, TRAY_ENTRY, TRAY_SLOTS, DWELL, dwellStep, TOUCH_R, trayKeys, faceFor } from '../js/places/hawker.js';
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

/* The drop rule: a piece drops only when the child stops on it. Simulated at 60 fps, walking at the game's speed (4.3 u/s), with
   the same slow-down a tap-walk has near its target (speed = 4.3 * min(1, 2.5 * distance), stop inside 0.12). */
const SIM_SPEED = 4.3, FPS = 60;
function simWalk(from, to, { startOn = null, hold = 0.6, tapStop = true } = {}) {
  const cands = TRAY_SLOTS.map((p, i) => ({ key: i, ...p, armed: i !== startOn }));
  const st = { key: null, t: 0 }, fires = [];
  let x = from.x, z = from.z, still = 0;
  const frame = v => {
    for (const c of cands) if (!c.armed && Math.hypot(x - c.x, z - c.z) > 1.2) c.armed = true;
    const r = dwellStep(st, 1 / FPS, x, z, v, cands.filter(c => c.armed));
    if (r.fire !== null) { fires.push(r.fire); cands[r.fire].armed = false; }
  };
  for (let n = 0; n < 60 * 30; n++) {
    const dx = to.x - x, dz = to.z - z, d = Math.hypot(dx, dz);
    if (d < (tapStop ? 0.12 : 0.02)) break;
    const sp = tapStop ? SIM_SPEED * Math.min(1, d * 2.5) : SIM_SPEED, step = Math.min(sp / FPS, d);
    x += dx / d * step; z += dz / d * step; frame(sp);
  }
  for (let n = 0; n < hold * FPS; n++) frame(0);
  return fires;
}
test('drop rule: standing still on a slot for 0.3 s drops it, a shorter stop or a slow creep does not', () => {
  const c = TRAY_SLOTS[3];
  assert.deepEqual(simWalk(c, c, { hold: DWELL.time + 0.1 }), [3]);
  assert.deepEqual(simWalk(c, c, { hold: DWELL.time - 0.1 }), []);
  assert.deepEqual(simWalk({ x: c.x + 2, z: c.z }, { x: c.x - 2, z: c.z }, { hold: 0, tapStop: false }).length, 0);
  // a creep at 0.9 u/s across the slot (above the stop speed) never drops
  const st = { key: null, t: 0 }; let n = 0;
  for (let x = c.x - 1; x < c.x + 1; x += 0.9 / FPS) if (dwellStep(st, 1 / FPS, x, c.z, 0.9, [{ key: 3, ...c }]).fire !== null) n++;
  assert.equal(n, 0);
});
test('drop rule: a walk between ANY two slots drops only where it stops', () => {
  let walks = 0;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
    if (i === j) continue; walks++;
    assert.deepEqual(simWalk(TRAY_SLOTS[i], TRAY_SLOTS[j], { startOn: i }), [j], `slot ${i} to ${j}`);
  }
  assert.equal(walks, 132);
});
test('drop rule: walks from all four sides (and the entry) drop only the destination, and walking through the tray drops nothing', () => {
  const E = TRAY_ENTRY, sides = [[0, -6], [0, 6], [6, 0], [-6, 0], [4, -4], [4, 4], [0, 0]].map(([dx, dz]) => ({ x: E.x + dx, z: E.z + dz }));
  for (const from of sides) for (let j = 0; j < 12; j++) assert.deepEqual(simWalk(from, TRAY_SLOTS[j]), [j], `from ${from.x},${from.z} to ${j}`);
  // straight through the tray at full speed, ending on bare floor
  const bare = p => TRAY_SLOTS.every(s => Math.hypot(s.x - p.x, s.z - p.z) > TOUCH_R + 0.3);
  let through = 0;
  for (const from of sides) for (const to of sides) {
    if (from === to || !bare(to) || !bare(from)) continue; through++;
    assert.deepEqual(simWalk(from, to), [], `through from ${from.x},${from.z} to ${to.x},${to.z}`);
  }
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {   // continue on past the destination to bare floor
    if (i === j) continue;
    const a = TRAY_SLOTS[i], b = TRAY_SLOTS[j], L = Math.hypot(b.x - a.x, b.z - a.z), far = { x: b.x + (b.x - a.x) / L * 3, z: b.z + (b.z - a.z) / L * 3 };
    if (!bare(far)) continue; through++;
    assert.deepEqual(simWalk(a, far, { startOn: i }), [], `${i} past ${j}`);
  }
  assert.ok(through > 30);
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

/* ---------- the River ---------- */
import * as RV from '../js/places/river.js';
const BridgeQ = require('../../bridge-builder/questions.js');
const P3LengthQ = require('../js/gen/p3-length.js');
globalThis.BridgeQ = BridgeQ; globalThis.P3LengthQ = P3LengthQ;

const riverQuestions = () => {
  const out = [];
  for (let r = 1; r <= 5; r++) for (let s = 1; s <= 4; s++) out.push(...RV.p1Round(r, core.rngFrom(r * 100 + s)));
  for (let st = 1; st <= 3; st++) for (let s = 1; s <= 8; s++) out.push(...P3LengthQ.round(st, core.rngFrom(st * 50 + s)));
  return out;
};
test('river p1Round: length is cm only, no "units", six questions, no repeats back to back', () => {
  for (let r = 1; r <= 5; r++) for (let s = 1; s <= 40; s++) {
    const qs = RV.p1Round(r, core.rngFrom(s * 7 + r));
    assert.equal(qs.length, 6);
    qs.forEach((q, i) => {
      assert.notEqual(q.kind, 'measure_units'); assert.ok(!/units/.test(q.prompt), q.prompt); assert.equal(q.p1, true);
      if (i) assert.notEqual(RV.p1Round && (q.prompt + JSON.stringify(q.params)), qs[i - 1].prompt + JSON.stringify(qs[i - 1].params));
    });
  }
});
test('river layout: slots never overlap, sit on the flat bank, the bell is on the stub, both sides', () => {
  for (const q of riverQuestions()) for (const side of [-1, 1]) {
    const slots = RV.layoutFor(q, side);
    assert.equal(slots.filter(s => s.kind === 'bell').length, 1);
    assert.equal(new Set(slots.map(s => s.key)).size, slots.length);
    for (const s of slots) {
      assert.ok(Math.abs(s.x - RV.GAP.x) <= 4.4, `${s.key} x ${s.x}`);
      const d = Math.abs(s.z - RV.GAP.z);
      assert.ok(d >= 1.3 && d <= 5.6, `${s.key} d ${d}`);
      assert.equal(Math.sign(s.z - RV.GAP.z), side);
    }
    for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) assert.ok(Math.hypot(slots[i].x - slots[j].x, slots[i].z - slots[j].z) >= 0.95, `${slots[i].key}/${slots[j].key}`);
  }
});
test('river layout: every tray question gets a plank per pile entry; number pads have 0-9 and back', () => {
  for (const q of riverQuestions()) {
    const keys = RV.layoutFor(q, -1).map(s => s.key);
    if (RV.isTray(q)) for (let i = 0; i < q.params.tray.length; i++) assert.ok(keys.includes('p' + i));
    else if (q.input === 'tens') assert.deepEqual(keys.slice().sort(), ['back', 'bell', 'o', 't']);
    else for (const k of '0123456789'.split('').concat('back')) assert.ok(keys.includes(k), k);
  }
});

const stopFrames = (st, cands, pos, v, n, onFire) => { for (let k = 0; k < n; k++) { const r = dwellStep(st, 1 / FPS, pos.x, pos.z, v, cands.filter(c => c.armed)); if (r.fire !== null) onFire(r.fire); } };
function riverWalk(slots, from, to, { startOn = null, hold = 0.6, tapStop = true } = {}) {
  for (const sl of slots) sl.armed = sl.key !== startOn;
  const st = { key: null, t: 0 }, fires = [];
  let x = from.x, z = from.z;
  const frame = v => {
    for (const sl of slots) if (!sl.armed && Math.hypot(x - sl.x, z - sl.z) > 1.2) sl.armed = true;   // as river.js: step away to re-arm
    const r = dwellStep(st, 1 / FPS, x, z, v, RV.candidatesFor(slots.filter(sl => sl.armed)));
    if (r.fire !== null) { fires.push(r.fire); slots.find(sl => sl.key === r.fire).armed = false; }
  };
  for (let n = 0; n < 60 * 30; n++) {
    const dx = to.x - x, dz = to.z - z, d = Math.hypot(dx, dz);
    if (d < (tapStop ? 0.12 : 0.02)) break;
    const sp = tapStop ? SIM_SPEED * Math.min(1, d * 2.5) : SIM_SPEED, step = Math.min(sp / FPS, d);
    x += dx / d * step; z += dz / d * step; frame(sp);
  }
  for (let n = 0; n < hold * FPS; n++) frame(0);
  return fires;
}
const SAMPLE = () => [
  P3LengthQ.round(1, core.rngFrom(3))[0], P3LengthQ.round(3, core.rngFrom(4))[5],
  RV.p1Round(1, core.rngFrom(5)).find(q => RV.isTray(q)), RV.p1Round(5, core.rngFrom(6)).find(q => q.input === 'tens'),
  RV.p1Round(4, core.rngFrom(7)).find(q => q.input === 'number'),
];
test('river drop rule: a walk between any two slots drops only where it stops', () => {
  let walks = 0;
  for (const q of SAMPLE()) for (const side of [-1, 1]) {
    const slots = RV.layoutFor(q, side);
    for (const a of slots) for (const b of slots) {
      if (a === b) continue; walks++;
      assert.deepEqual(riverWalk(slots, a, b, { startOn: a.key }), [b.key], `${q.kind} ${a.key} to ${b.key} side ${side}`);
    }
  }
  assert.ok(walks > 200);
});
test('river drop rule: walks from all four sides drop only the destination; walking through the pile drops nothing', () => {
  for (const q of SAMPLE()) for (const side of [-1, 1]) {
    const slots = RV.layoutFor(q, side), cz = RV.GAP.z + side * 3.2;
    const froms = [[0, -7], [0, 7], [8, 0], [-8, 0]].map(([dx, dz]) => ({ x: RV.GAP.x + dx, z: cz + dz }));
    for (const f of froms) for (const b of slots) assert.deepEqual(riverWalk(slots, f, b), [b.key], `${q.kind} from ${f.x},${f.z} to ${b.key}`);
    const bare = p => slots.every(s => Math.hypot(s.x - p.x, s.z - p.z) > TOUCH_R + 0.9);
    let n = 0;
    for (const f of froms) for (const t of froms) { if (f === t || !bare(t)) continue; n++; assert.deepEqual(riverWalk(slots, f, t), [], 'through'); }
    assert.ok(n > 0);
  }
});

test('river hints: one "=" a line, never the answer, never a wrong answer pointed to, every kind and stage', () => {
  let n = 0;
  for (const q of riverQuestions()) {
    const r = RV.wrongResponse(q), h = RV.hintFor(q, r), right = RV.answerText(q), text = [...h.lines, ...(h.picture.steps || [])];
    n++;
    assert.ok(h.lines.length >= 1 && h.picture && h.key);
    for (const line of text) {
      assert.ok((String(line).match(/=/g) || []).length <= 1, line);
      assert.ok(!/\bnot\b.*\bright\b|\bthe answer is\b|\bright answer\b/i.test(line), line);
    }
    if (q.answer !== undefined) {
      const eq = text.filter(l => /=/.test(l) && !/\?/.test(l) && !/1 m = 100 cm/.test(l));
      for (const l of eq) { const res = l.split('=')[1].trim(); assert.notEqual(res, String(q.answer), `${q.kind}: ${l}`); }
    }
    const rightText = String(right).trim();
    if (rightText.length > 1) for (const line of h.lines) assert.ok(!line.includes(rightText), `${q.kind} leaks "${rightText}" in "${line}"`);
  }
  assert.ok(n > 250);
});
test('river hints: a P1 hint never shows the picture of the right answer', () => {
  for (const q of riverQuestions().filter(q => q.p1)) {
    const h = RV.p1Hint(q, RV.wrongResponse(q));
    if (h.picture.type === 'tensones' && q.kind === 'tens_ones_read') assert.deepEqual([h.picture.tens, h.picture.ones], [q.params.tens, q.params.ones]);   // read: the picture of the pile that was already on the board
    if (q.kind === 'tens_ones_fill') { const w = RV.wrongResponse(q); assert.deepEqual([h.picture.tens, h.picture.ones], [w.tens, w.ones]); }
  }
});

test('river planks all look the same, so colour and size cannot give the answer', () => {
  assert.deepEqual(RV.plankFace(), RV.plankFace());
  assert.equal(new Set(riverQuestions().filter(RV.isTray).flatMap(q => q.params.tray.map((_, i) => JSON.stringify(RV.plankFace(q, i))))).size, 1);
  for (const q of riverQuestions().filter(RV.isTray)) for (let i = 0; i < q.params.tray.length; i++) assert.ok(RV.plankLines(q, 'p' + i).length <= 2);
});
test('river: the gap matches the world generator, and right and wrong responses behave', () => {
  const W = RV.GAP;
  assert.deepEqual([W.cellX, W.cellZ, W.y], [[32, 34], [15, 16], 5]);
  for (const q of riverQuestions()) {
    assert.equal(RV.responseOk(q, RV.rightResponse(q)), true, q.kind);
    assert.equal(RV.responseOk(q, RV.wrongResponse(q)), false, q.kind);
    const keys = RV.keysFor(q, RV.rightResponse(q)); assert.equal(keys[keys.length - 1], 'bell');
  }
});
test('river: crossing needs the far bank, in line with the bridge', () => {
  assert.equal(RV.crossed(-1, 33.5, 18.5), true); assert.equal(RV.crossed(-1, 33.5, 12), false); assert.equal(RV.crossed(-1, 38, 18.5), false);
  assert.equal(RV.crossed(1, 33.5, 13.5), true); assert.equal(RV.crossed(1, 33.5, 20), false);
  assert.equal(RV.playerSide(12), -1); assert.equal(RV.playerSide(20), 1);
});
