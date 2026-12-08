// Tests for the Robot Path place logic (no browser).   Run: node --test games/den-island/test/places.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { answerOnce, gateChoices, nearMisses } from '../js/places/robot-path.js';
const require = createRequire(import.meta.url);
const core = require('../../shared/den-games-core.js');
const RobotQ = require('../../robot-rush/questions.js');
const P1SumsQ = require('../js/gen/p1-sums.js');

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
