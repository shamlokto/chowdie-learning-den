import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/fight.js';
const { applyBonk, applyCast, TOOLS, BARS, BOUNCES, winChance, bestSword, chowdieHelp, bounce, knockedOut, refill, freshBounces } = F;

test('weakness: the sword bounces off Frostbot, Sparkbot and Clunkbot; Wobblebot takes the sword or any spell', () => {
  for (const k of ['frostbot', 'sparkbot', 'clunkbot']) assert.equal(applyBonk({ kind: k, bars: 2 }, TOOLS[0]).bounced, true);
  assert.equal(applyCast({ kind: 'frostbot', bars: 2 }, 'ice', 'zap').bounced, true);
  assert.equal(applyCast({ kind: 'frostbot', bars: 2 }, 'fire', 'zap').robot.bars, 1);
  assert.equal(applyCast({ kind: 'sparkbot', bars: 2 }, 'ice', 'zap').robot.bars, 1);
  assert.equal(applyCast({ kind: 'clunkbot', bars: 2 }, 'earth', 'zap').robot.bars, 1);
  assert.equal(applyCast({ kind: 'wobblebot', bars: 2 }, 'earth', 'zap').robot.bars, 1);
  assert.equal(applyBonk({ kind: 'wobblebot', bars: 2 }, TOOLS[2]).rebooted, true);
  assert.equal(F.badgeColor('frostbot'), F.ELEMENT_COLOR.fire);
});
test('two zaps reboot; stun and miss cost bounces; a miss winds a bar back', () => {
  let r = { kind: 'frostbot', bars: BARS };
  const a = applyCast(r, 'fire', 'zap'); assert.equal(a.rebooted, false); assert.equal(a.bounce, 0);
  const b = applyCast(a.robot, 'fire', 'zap'); assert.equal(b.rebooted, true);
  const s = applyCast(r, 'fire', 'stun'); assert.equal(s.bounce, 1); assert.equal(s.robot.bars, BARS); assert.equal(s.robot.stunned, F.STUN_S);
  const m = applyCast(a.robot, 'fire', 'miss'); assert.equal(m.bounce, 2); assert.equal(m.robot.bars, BARS);
  assert.equal(r.bars, BARS);   // never mutated
  assert.equal(F.castOutcome(true, false), 'zap'); assert.equal(F.castOutcome(false, true), 'stun'); assert.equal(F.castOutcome(false, false), 'miss');
});
test('sword tiers: foam 3 bonks, bamboo 2, star 1; bestSword picks the strongest owned', () => {
  for (const [id, n] of [['sword-foam', 3], ['sword-bamboo', 2], ['sword-star', 1]]) {
    let r = { kind: 'wobblebot', bars: 2 }, k = 0, out;
    do { out = applyBonk(r, F.toolOf(id)); r = out.robot; k++; } while (!out.rebooted && k < 10);
    assert.equal(k, n, id);
  }
  assert.equal(bestSword(['sword-foam', 'staff-ice', 'sword-bamboo']).id, 'sword-bamboo');
  assert.equal(bestSword(['staff-ice']), null);
});
test('Chowdie stuns but never reboots a spell robot alone; he counts one bonk on a Wobblebot', () => {
  let r = { kind: 'clunkbot', bars: 2 };
  for (let i = 0; i < 10; i++) r = chowdieHelp(r);
  assert.equal(r.bars, 2); assert.equal(r.stunned, F.STUN_S);
  const w = chowdieHelp({ kind: 'wobblebot', bars: 2 }); assert.equal(w.bonks, 1);
  assert.equal(applyBonk(w, F.toolOf('sword-bamboo')).rebooted, true);
});
test('guessing loses most fights; a child who is right 85% of the time wins nearly all', () => {
  const guess = o => winChance({ bars: BARS, bounces: BOUNCES, options: o, pRight: 1 / o });
  assert.ok(guess(3) <= 0.40, guess(3)); assert.ok(guess(4) <= 0.25, guess(4));
  for (const o of [3, 4]) assert.ok(winChance({ bars: BARS, bounces: BOUNCES, options: o, pRight: 0.85 }) >= 0.95);
});
test('bounces: three hits knock out; refill waits 8 s and needs no haywire near', () => {
  let b = freshBounces();
  b = bounce(b, 1); b = bounce(b, 2); assert.equal(knockedOut(b), false);
  assert.equal(refill(b, 5, false).left, 1);          // too soon
  assert.equal(refill(b, 11, true).left, 1);          // a haywire robot is near
  const r1 = refill(b, 11, false); assert.equal(r1.left, 2);
  assert.equal(refill(r1, 12, false).left, 2);        // the next waits another 8 s
  assert.equal(refill(r1, 19.1, false).left, 3);
  b = bounce(b, 3); assert.equal(knockedOut(b), true); assert.equal(bounce(b, 4).left, 0);
});

test('boss: three phases in the order fire, ice, earth; other elements bounce at no cost; two zaps a phase', async () => {
  const { bossStep: step, BOSS_PHASES: P, BOSS_BARS: BB } = await import('../js/fight.js');
  assert.deepEqual(P, ['fire', 'ice', 'earth']);
  let st = { phase: 0, bars: BB }, r;
  r = step(st, 'ice', 'zap'); assert.equal(r.bounced, true); assert.equal(r.bounce, 0); assert.deepEqual(r.state, st);
  const seen = [];
  for (const el of ['fire', 'fire', 'ice', 'ice', 'earth', 'earth']) { r = step(st, el, 'zap'); st = r.state; seen.push(r.phaseDone ? 'P' : '.'); }
  assert.equal(seen.join(''), '.P.P.P'); assert.equal(r.done, true);
  r = step({ phase: 1, bars: 2 }, 'ice', 'stun'); assert.equal(r.bounce, 1); assert.equal(r.state.bars, 2);
  r = step({ phase: 1, bars: 1 }, 'ice', 'miss'); assert.equal(r.bounce, 2); assert.equal(r.state.bars, 2);
});
test('a guesser finishes a boss phase no more often than a normal robot fight allows', async () => {
  const { winChance: wc, BOSS_BARS: BB } = await import('../js/fight.js');
  for (const options of [3, 4]) assert.ok(wc({ bars: BB, options, pRight: 1 / options, guess: true }) <= wc({ options, pRight: 1 / options, guess: true }) + 1e-12);
  assert.ok(wc({ bars: BB, options: 3, pRight: 0.85 }) > 0.95);
});

import { spellFor, standOff } from '../js/fight.js';
test('simple spells: each robot gets the spell it needs; a Wobblebot takes turns', () => {
  assert.equal(spellFor('frostbot'), 'fire');
  assert.equal(spellFor('sparkbot'), 'ice');
  assert.equal(spellFor('clunkbot'), 'earth');
  assert.deepEqual([0, 1, 2, 3].map(t => spellFor('wobblebot', t)), ['ice', 'fire', 'earth', 'ice']);
  assert.equal(spellFor('tidybot'), null);
});
test('simple spells: walking up stops short of the robot, on the hero side', () => {
  const p = standOff({ x: 0, z: 0 }, { x: 10, z: 0 }, 5);
  assert.deepEqual(p, { x: 5, z: 0 });
  assert.deepEqual(standOff({ x: 8, z: 0 }, { x: 10, z: 0 }, 5), { x: 8, z: 0 });
});
