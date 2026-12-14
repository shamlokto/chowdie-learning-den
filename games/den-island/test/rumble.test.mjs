import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/rumble.js';
import { emptySave, loadSave, KIND_IDS, TOOL_IDS } from '../js/state.js';
import { salvageBattle } from '../js/battle-save.js';
import { KINDS } from '../js/fight.js';
import { moneyText } from '../js/economy.js';
import { BANNED } from '../js/quest.js';

const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const ALL = ['ice', 'fire', 'earth'];

test('the save: battle defaults, old saves load, damaged fields salvage', () => {
  const s = emptySave('p1', 'wala');
  assert.deepEqual(s.battle, { best: 0, stars: { ice: 0, fire: 0, earth: 0 }, trophies: [], told: false });
  const store = { getItem: () => JSON.stringify({ ...s, battle: undefined }) };
  assert.deepEqual(loadSave(store, 'willis').battle, s.battle);
  assert.deepEqual(salvageBattle({ best: 7, stars: { ice: 3, fire: -1, earth: 'x' }, trophies: ['round-5', 'round-5', 9, 'BAD!'], told: true }),
    { best: 7, stars: { ice: 3, fire: 0, earth: 0 }, trophies: ['round-5'], told: true });
  const kept = { getItem: () => JSON.stringify({ ...s, battle: { best: 12, stars: { ice: 40, fire: 2, earth: 0 }, trophies: ['round-5', 'round-10'], told: true } }) };
  assert.equal(loadSave(kept, 'willis').battle.best, 12);
  assert.ok(KIND_IDS.slice(0, 6).join() === 'tidybot,beepbeep,frostbot,sparkbot,clunkbot,wobblebot' && R.RUMBLE_KINDS.every(k => KIND_IDS.includes(k) && KINDS[k]));
  assert.ok(TOOL_IDS.includes('gear-pillow') && TOOL_IDS.includes('gear-shield'));
});

test('spell levels: five levels, titles, power grows', () => {
  assert.deepEqual([0, 9, 10, 24, 25, 50, 89, 90, 500].map(R.spellLevel), [1, 1, 2, 2, 3, 4, 4, 5, 5]);
  assert.equal(R.levelTitle('ice', 3), 'Ice Spellcaster');
  assert.equal(R.starsToNext(8), 2); assert.equal(R.starsToNext(90), null);
  assert.equal(R.power(1).bars, 1); assert.equal(R.power(2).stunTarget, true); assert.equal(R.power(3).stunR, 3);
  assert.equal(R.power(4).splash, 1); assert.equal(R.power(5).bars, 2);
  assert.ok(R.power(5).size > R.power(1).size);
  let s = emptySave('p1', 'wala'), up = 0;
  for (let i = 0; i < 10; i++) { const r = R.addStar(s, 'fire'); s = r.save; if (r.up) up++; }
  assert.equal(s.battle.stars.fire, 10); assert.equal(up, 1); assert.equal(R.spellLevel(s.battle.stars.fire), 2);
});

test('the streak: three right first time charge the Mega Spell; it waits until used', () => {
  let st = R.freshStreak();
  st = R.streakStep(st, 'zap'); st = R.streakStep(st, 'zap'); assert.equal(st.mega, false);
  st = R.streakStep(st, 'stun'); assert.equal(st.n, 0);
  for (let i = 0; i < 3; i++) st = R.streakStep(st, 'zap');
  assert.equal(st.mega, true);
  st = R.streakStep(st, 'miss'); assert.equal(st.mega, true);
  assert.deepEqual(R.useMega(), { n: 0, mega: false });
});

test('bounces: pillow armour adds one, the shield catches one bump a round', () => {
  assert.equal(R.freshGuard([]).left, 3); assert.equal(R.freshGuard(['gear-pillow']).left, 4);
  let g = R.freshGuard(['gear-shield']);
  let r = R.takeBounce(g, 2); assert.equal(r.caught, true); assert.equal(r.guard.left, 2); assert.equal(r.guard.shield, false);
  r = R.takeBounce(r.guard, 1); assert.equal(r.caught, false); assert.equal(r.guard.left, 1);
});

test('round plans: more robots as rounds go up, a boss every fifth round, kinds fit the staffs owned', () => {
  const rng = seeded();
  assert.equal(R.roundPlan(1, ALL, rng).bots.length, 1);
  assert.equal(R.roundPlan(9, ALL, rng).bots.length, 3);
  assert.equal(R.roundPlan(20, ALL, rng).bots.length, 2);
  assert.equal(R.roundPlan(2, ALL, rng).bots[0].kind, 'foambot');   // a new kind shows the round it joins
  assert.equal(R.roundPlan(5, ALL, rng).boss, 'snowglobe');
  assert.equal(R.roundPlan(10, ALL, rng).boss, 'inkblot');
  assert.equal(R.roundPlan(15, ALL, rng).boss, 'magnet');
  assert.equal(R.roundPlan(20, ALL, rng).boss, 'robodaddy2');
  assert.equal(R.roundPlan(25, ALL, rng).boss, 'chonkking');
  const noIce = R.roundPlan(5, ['fire'], rng); assert.equal(noIce.boss, 'chonkking'); assert.equal(noIce.wanted, 'snowglobe');
  for (let n = 1; n < 40; n++) for (const own of [['fire'], ['ice', 'earth'], ALL]) for (const b of R.roundPlan(n, own, rng).bots)
    for (const w of R.weakNow(b)) assert.ok(own.includes(w), `${n} ${b.kind} ${w} ${own}`);
  assert.equal(R.roundPlan(1, [], rng).bots.length, 0);
  const rd = R.makeBoss('robodaddy2', ['earth', 'fire']); assert.deepEqual(rd.phases, ['fire', 'earth']);
});

test('casting at Rumble robots: mixbot order, Inkblot umbrella, phases, Mega', () => {
  const mix = { kind: 'mixbot', seq: ['fire', 'ice'], weak: ['fire'], bars: 2, max: 2 };
  assert.equal(R.castOnBot(mix, 'ice', 'zap').bounced, true);
  const a = R.castOnBot(mix, 'fire', 'zap', R.power(5)); assert.equal(a.bot.bars, 1);   // one bar at a time, even at level 5
  assert.deepEqual(R.weakNow(a.bot), ['ice']);
  assert.equal(R.castOnBot(a.bot, 'ice', 'zap').rebooted, true);
  const ink = R.makeBoss('inkblot', ALL); const s = R.castOnBot(ink, 'fire', 'stun');
  assert.equal(s.bot.stunned, undefined); assert.equal(s.bounce, 1);
  const chonk = R.makeBot('chonkbot', ALL); assert.equal(chonk.bars, 4);
  assert.equal(R.castOnBot(chonk, 'earth', 'zap', R.power(5)).bot.bars, 2);
  assert.equal(R.castOnBot({ ...chonk, bars: 3 }, 'earth', 'miss').bot.bars, 4);
  let rd = R.makeBoss('robodaddy2', ALL);
  rd = R.castOnBot(rd, 'fire', 'zap').bot; rd = R.castOnBot(rd, 'fire', 'zap').bot;
  const ph = R.castOnBot(rd, 'fire', 'zap'); assert.equal(ph.phaseDone, true); assert.equal(ph.rebooted, false); assert.deepEqual(R.weakNow(ph.bot), ['ice']);
  const m = R.megaHit({ kind: 'frostbot', weak: ['fire'], bars: 1, max: 2 }); assert.equal(m.rebooted, true);
  assert.equal(R.snowmanDue(6, 4), true); assert.equal(R.snowmanDue(5, 4), true); assert.equal(R.snowmanDue(4, 3), false); assert.equal(R.snowmanDue(2, 0), false);
});

test('rewards: P1 money is whole dollars or under $1, P3 is $x.yz; a boss round gives rare blocks and a trophy once', () => {
  for (let n = 1; n <= 40; n++) {
    const p1 = R.roundReward(n, 'p1').cents, p3 = R.roundReward(n, 'p3').cents;
    assert.ok(p1 > 0 && (p1 < 100 || p1 % 100 === 0), `${n}: ${p1}`);
    assert.ok(p3 > 0 && /^(\d+¢|\$\d+\.\d\d)$/.test(moneyText(p3, 'p3')), `${n}: ${moneyText(p3, 'p3')}`);
  }
  let s = emptySave('p1', 'wala');
  const w = R.winRound(s, 5); s = w.save;
  assert.equal(s.coins, 100); assert.equal(s.counts.sunstone, 3); assert.deepEqual(s.battle.trophies, ['round-5']); assert.equal(s.battle.best, 5); assert.ok(w.newBest);
  const again = R.winRound(s, 5); assert.equal(again.save.counts.sunstone, 4); assert.equal(again.reward.trophy, null); assert.equal(again.newBest, false);
  assert.equal(R.startRound(0), 1); assert.equal(R.startRound(4), 1); assert.equal(R.startRound(5), 6); assert.equal(R.startRound(13), 11);
});

test('the bestiary notes only the Rumble kinds (the quest kinds stay the quest\'s)', () => {
  let s = emptySave('p1', 'wala');
  s = R.noteKind(s, 'frostbot', true); assert.deepEqual(s.bestiary.fixed, []);
  s = R.noteKind(s, 'mixbot', true); s = R.noteKind(s, 'foambot', false);
  assert.deepEqual(s.bestiary.fixed, ['mixbot']); assert.deepEqual(s.bestiary.seen, ['foambot', 'mixbot']);
});

test('tuning: guessing loses, a child right most of the time wins', () => {
  const runs = (o, k, n = 1500) => { const rng = seeded(11); let w = 0; for (let i = 0; i < n; i++) if (R.simulateRun({ rounds: k, rng, ...o }) >= k) w++; return w / n; };
  assert.ok(runs({ guess: true, options: 3 }, 1) < 0.35, 'a P1 guesser rarely clears round 1');
  assert.ok(runs({ guess: true, options: 3 }, 3) < 0.05, 'a guesser never gets to round 4');
  assert.ok(runs({ guess: true, options: 4 }, 3) < 0.03);
  assert.ok(runs({ pRight: 0.85, options: 3 }, 3) > 0.85, 'a child right 85% clears the first three rounds');
  assert.ok(runs({ pRight: 0.85, options: 3 }, 5) > 0.6, 'and usually the first boss');
  assert.ok(runs({ pRight: 0.85, options: 3, tools: ['gear-pillow', 'gear-shield'] }, 5) > runs({ pRight: 0.85, options: 3 }, 5), 'gear helps');
});

test('every word a child reads is plain and clean', () => {
  const words = [...Object.values(R.BOSSES).flatMap(b => [b.name, b.hi, b.tip, b.bye]), ...Object.values(R.MEET), ...R.THANKS, ...R.LEVEL_TITLES];
  for (const w of words) { assert.ok(!BANNED.test(w), w); assert.ok(w.length < 80, w); }
});

test('the Rumble "it is open" toast waits for the bridge, a calm spell or the Rumble gate, never over the story', () => {
  const base = { told: false, open: true, busy: false, calm: 0, dist: 90 };
  assert.equal(R.rumbleToldDue(base), false, 'just after the bridge (and the chapter card): not yet');
  assert.equal(R.rumbleToldDue({ ...base, calm: R.TOLD_CALM_S }), true, 'after a calm spell');
  assert.equal(R.rumbleToldDue({ ...base, dist: R.TOLD_NEAR - 1 }), true, 'walking near the Rumble');
  assert.equal(R.rumbleToldDue({ ...base, dist: 5, busy: true }), false, 'never on top of a scene, card or toast');
  assert.equal(R.rumbleToldDue({ ...base, dist: 5, open: false }), false, 'never before the bridge');
  assert.equal(R.rumbleToldDue({ ...base, dist: 5, told: true }), false, 'once only');
  /* the calm clock: counts only while open and not busy; a scene resets it; a long frame counts at most 1 s */
  let c = 0;
  for (let i = 0; i < 10; i++) c = R.toldCalm(c, 0.5, { open: true, busy: false });
  assert.equal(c, 5);
  assert.equal(R.toldCalm(c, 0.5, { open: true, busy: true }), 0, 'the chapter card / scene resets it');
  assert.equal(R.toldCalm(0, 0.5, { open: false, busy: false }), 0, 'nothing counts before the bridge');
  assert.equal(R.toldCalm(0, 30, { open: true, busy: false }), 1, 'a stalled tab does not skip the wait');
  assert.ok(R.TOLD_CALM_S >= 10 && R.TOLD_CALM_S <= 40);
});
