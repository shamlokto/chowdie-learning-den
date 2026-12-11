import test from 'node:test';
import assert from 'node:assert/strict';
import { TALK_R, talkTarget, lineFor } from '../js/village.js';
import { VILLAGERS, REPAIRS } from '../js/layout.js';
import { emptySave, award } from '../js/state.js';
import { finishRepair, fillCell, REPAIR_CENTS } from '../js/sites.js';
import { moneyText } from '../js/economy.js';

const spots = VILLAGERS.map(v => ({ id: v.id, x: v.x, z: v.z }));
const withStone = (n, save = emptySave('p1', 'wala')) => award(save, 'stone', n);

test('talkTarget: nearest villager inside 2.5, none outside', () => {
  assert.equal(TALK_R, 2.5);
  const m = spots.find(s => s.id === 'mommy');
  assert.equal(talkTarget(m.x + 1, m.z, spots), 'mommy');
  assert.equal(talkTarget(m.x + 2.6, m.z, spots), null);
  assert.equal(talkTarget(10, 10, spots), null);
  const two = [{ id: 'a', x: 0, z: 0 }, { id: 'b', x: 2, z: 0 }];
  assert.equal(talkTarget(1.2, 0, two), 'b');
  assert.equal(talkTarget(0.8, 0, two), 'a');
});

test('a 60 fps walk through the village at 4.3 u/s past every villager, ghost and the gate changes nothing in the save', () => {
  const save = withStone(12);
  const before = JSON.stringify(save);
  const path = [[24.5, 47], ...spots.map(s => [s.x + 0.6, s.z + 0.4]), [18.5, 80.5], [24.5, 47]];
  const seen = new Set();
  for (let k = 0; k + 1 < path.length; k++) {
    const [ax, az] = path[k], [bx, bz] = path[k + 1], d = Math.hypot(bx - ax, bz - az), steps = Math.ceil(d / (4.3 / 60));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, id = talkTarget(ax + (bx - ax) * t, az + (bz - az) * t, spots);
      if (id) { seen.add(id); lineFor(id, save, 'p1'); }
    }
  }
  assert.equal(JSON.stringify(save), before);
  assert.deepEqual([...seen].sort(), spots.map(s => s.id).sort());
});

test('lineFor: pebble needs 10 stone (button disabled at 9, enabled at 10); mango thanks after the repair', () => {
  const at9 = lineFor('pebble', withStone(9), 'p1');
  assert.match(at9.say, /Bring me 10 stone and I will open the garden gate\. You have 9\./);
  assert.deepEqual(at9.actions, [{ id: 'give', label: 'Give 10 stone', enabled: false }]);
  assert.equal(lineFor('pebble', withStone(10), 'p1').actions[0].enabled, true);
  const open = withStone(0); open.unlocks.gate = true;
  assert.equal(lineFor('pebble', open, 'p1').say, 'The garden is open. Go and look!');
  assert.deepEqual(lineFor('pebble', open, 'p1').actions, []);
  assert.equal(lineFor('mommy', open, 'p1').actions[0].id, 'shop');
  assert.equal(lineFor('flame', open, 'p1').actions[0].id, 'sell');
  let s = withStone(5); s = award(s, 'plank', 1);
  assert.equal(lineFor('mango', s, 'p1').say, 'My house has holes! Can you fill them?');
  REPAIRS.mango.forEach(([, , , type], i) => { s = fillCell(s, 'repair:mango', i, type); });
  s = finishRepair(s, 'mango').save;
  assert.equal(lineFor('mango', s, 'p1').say, 'Thank you for fixing my house!');
  assert.equal(lineFor('toffee', s, 'p1').say, 'My house has holes! Can you fill them?');
});

test('finishRepair pays $1 once', () => {
  let s = award(withStone(3), 'plank', 1);
  REPAIRS.mango.forEach(([, , , type], i) => { s = fillCell(s, 'repair:mango', i, type); });
  const a = finishRepair(s, 'mango');
  assert.equal(REPAIR_CENTS, 100);
  assert.equal(a.firstTime, true); assert.equal(a.save.coins, s.coins + 100);
  const b = finishRepair(a.save, 'mango');
  assert.equal(b.firstTime, false); assert.equal(b.save.coins, a.save.coins);
});

test('moneyText at both levels', () => {
  assert.equal(moneyText(0, 'p1'), '0¢'); assert.equal(moneyText(65, 'p1'), '65¢'); assert.equal(moneyText(300, 'p1'), '$3'); assert.equal(moneyText(165, 'p1'), '$1 and 65¢');
  assert.equal(moneyText(0, 'p3'), '$0.00'); assert.equal(moneyText(65, 'p3'), '$0.65'); assert.equal(moneyText(300, 'p3'), '$3.00');
});

test('every villager line: one "=" at most, greater/smaller and more/fewer words only', () => {
  const a = withStone(9), b = withStone(10); b.unlocks.gate = true; b.village.thanked = ['mango', 'toffee'];
  for (const save of [a, b]) for (const lv of ['p1', 'p3']) for (const s of spots) {
    const l = lineFor(s.id, save, lv);
    const text = [l.name, l.say, ...l.actions.map(x => x.label)].join(' ');
    assert.ok((text.match(/=/g) || []).length <= 1, text);
    assert.doesNotMatch(text, /\b(bigger|larger|less|lesser|littler)\b/i, text);
    for (const x of l.actions) assert.ok(x.label && typeof x.enabled === 'boolean');
  }
});

import { openGate, openChest } from '../js/sites.js';
import { dwellStep } from '../js/places/hawker.js';
import { CHEST } from '../js/layout.js';

test('openGate needs 10 stone, spends it, and opens once', () => {
  assert.equal(openGate(award(emptySave('p1'), 'stone', 9)), null);
  const g = openGate(award(emptySave('p1'), 'stone', 10)); assert.equal(g.counts.stone, 0); assert.equal(g.unlocks.gate, true);
  assert.equal(openGate(award(g, 'stone', 10)), null);
});
test('the chest pays $2 once', () => {
  const a = openChest(emptySave('p1')); assert.equal(a.firstTime, true); assert.equal(a.save.coins, 200); assert.equal(a.save.unlocks.chest, true);
  const b = openChest(a.save); assert.equal(b.firstTime, false); assert.equal(b.save.coins, 200);
});
test('chest dwell at 60 fps: walking past at 4.3 u/s from four sides never opens it; stopping 0.3 s does', () => {
  const cand = [{ key: 'chest', x: CHEST.x, z: CHEST.z }], dt = 1 / 60, v = 4.3;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const st = { key: null, t: 0 };
    for (let k = -180; k <= 180; k++) {
      const s = k * v * dt;
      assert.equal(dwellStep(st, dt, CHEST.x - dx * 6 + dx * (s + 6), CHEST.z - dz * 6 + dz * (s + 6), v, cand).fire, null);
    }
  }
  const st = { key: null, t: 0 }; let fired = null;
  for (let k = 0; k < 19 && !fired; k++) fired = dwellStep(st, dt, CHEST.x, CHEST.z, 0, cand).fire;
  assert.equal(fired, 'chest');
});

/* ---------- wave 2: the boulder ---------- */
import { boulderAction, BOULDER_REACH } from '../js/village.js';
import { addTool } from '../js/state.js';
test('boulder tap: no pick gives the Chowdie line; a pick in reach breaks it once', () => {
  const s = emptySave('p1', 'wala'), t = addTool(s, 'twig');
  assert.equal(boulderAction(s, 1), 'say'); assert.equal(boulderAction(s, 20), 'say');
  assert.equal(boulderAction(t, BOULDER_REACH), 'break'); assert.equal(boulderAction(t, BOULDER_REACH + 0.1), 'walk');
  assert.equal(boulderAction({ ...t, unlocks: { ...t.unlocks, boulder: true } }, 1), null);
});

/* ---------- wave 2: Digby ---------- */
import { LINES, beat, digDecision, mineCells } from '../js/mine.js';
test('digby: the welcome line first, nothing to buy, and the 60 fps walk past him at 4.3 and 6.45 u/s changes nothing in the save', () => {
  const s = emptySave('p1', 'wala'), d = VILLAGERS.find(v => v.id === 'digby');
  assert.ok(d && d.role === 'mine');
  const l = lineFor('digby', s, 'p1'); assert.equal(l.name, 'Digby'); assert.equal(l.say, LINES.enter.say); assert.deepEqual(l.actions, []);
  for (const v of [4.3, 6.45]) {
    const before = JSON.stringify(s), ax = d.x - 4, bx = d.x + 4, steps = Math.ceil(8 / (v / 60));
    for (let k = 0; k <= steps; k++) { const id = talkTarget(ax + (bx - ax) * k / steps, d.z + 0.5, spots); if (id) lineFor(id, s, 'p1'); }
    assert.equal(JSON.stringify(s), before);
  }
});

/* ---------- wave 2: Zoom Juice never trips the stop-to-drop rule ---------- */
test('walking past the Hawker blocks at Zoom speed (6.45 u/s) from four sides never drops; stopping still does', () => {
  const c = { key: 1, x: 10, z: 10 };
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const st = { key: null, t: 0 }; let fired = 0;
    for (let t = -2; t <= 2; t += 6.45 / 60) if (dwellStep(st, 1 / 60, c.x + dx * t, c.z + dz * t, 6.45, [c]).fire !== null) fired++;
    assert.equal(fired, 0);
    for (let k = 0; k < 30; k++) if (dwellStep(st, 1 / 60, c.x, c.z, 0, [c]).fire !== null) fired++;
    assert.equal(fired, 1);
  }
});
test('walking past Fizz and Digby at 6.45 u/s changes nothing', () => {
  const s = emptySave('p1', 'wala'), before = JSON.stringify(s);
  for (const id of ['fizz', 'digby']) {
    const v = VILLAGERS.find(x => x.id === id); assert.ok(v, id);
    for (let t = -4; t <= 4; t += 6.45 / 60) { const who = talkTarget(v.x + t, v.z, spots); if (who) lineFor(who, s, 'p1'); }
    const l = lineFor('fizz', s, 'p1'); assert.equal(l.say, 'Bubble, bubble! Want a potion?'); assert.deepEqual(l.actions.map(a => a.id), ['potions']);
  }
  assert.equal(JSON.stringify(s), before);
});

import { beepingStep, BEEP_R } from '../js/village.js';
import { WORKSHOP } from '../js/layout.js';
import { LINES as MLINES } from '../js/mine.js';
test('workshop: Digby says the workshop line after the welcome; the beeping beat fires once within 6; no "=" in either', () => {
  let s = emptySave('p1', 'wala');
  assert.equal(lineFor('digby', s, 'p1').say, MLINES.enter.say);
  s.mine.seen.push('enter');
  assert.equal(lineFor('digby', s, 'p1').say, MLINES.workshop.say);
  assert.equal(BEEP_R, 6);
  assert.equal(beepingStep(s, WORKSHOP.x + 7, WORKSHOP.z).first, false);
  const a = beepingStep(s, WORKSHOP.x + 5, WORKSHOP.z);
  assert.equal(a.first, true); assert.ok(a.save.mine.seen.includes('beeping'));
  assert.equal(beepingStep(a.save, WORKSHOP.x + 5, WORKSHOP.z).first, false);
  for (const l of [MLINES.workshop, MLINES.beeping]) assert.ok(!l.say.includes('='));
});

import { present } from '../js/village.js';
import { BANNED } from '../js/quest.js';
import { DASH_SPOT } from '../js/layout.js';
test('wave 3: Immortal Dash is absent while locked or waiting and gives the spell tip once the quest has started', () => {
  const locked = emptySave('p1'), waiting = emptySave('p1'); waiting.unlocks.boulder = true;
  const on = emptySave('p1'); on.unlocks.boulder = true; on.robotQuest.started = true; on.inventory.tools = ['staff-ice'];   // M1: with no staff yet, Dash offers a free one
  assert.equal(present('dash', locked), false); assert.equal(present('dash', waiting), false); assert.equal(present('dash', on), true);
  assert.equal(present('mommy', locked), true);
  const l = lineFor('dash', on, 'p1');
  assert.equal(l.name, 'Immortal Dash'); assert.deepEqual(l.actions, []);
  const text = [l.name, l.say, ...l.actions.map(x => x.label)].join(' ');
  assert.ok((text.match(/=/g) || []).length === 0); assert.doesNotMatch(text, BANNED);
  assert.ok(Number.isFinite(DASH_SPOT.x) && Number.isFinite(DASH_SPOT.z));
});

import { LINES as QL } from '../js/quest.js';
test('wave 3: Baddie and Baddie Daddy at each stage; only the story lines are voiced, and none carries a number', () => {
  const at = (started, rebooted = [], fixed = [], bossDone = false) => { const s = emptySave('p1'); s.unlocks.boulder = true; s.robotQuest.started = started; s.robotQuest.bossDone = bossDone; s.robots.rebooted = rebooted; s.bestiary.fixed = fixed; s.saga.ch = 1; return s; };
  const waiting = at(false), robots = at(true, ['meadows-11']), boss = at(true, [], ['frostbot', 'sparkbot', 'clunkbot', 'wobblebot']), done = at(true, [], ['frostbot', 'sparkbot', 'clunkbot', 'wobblebot'], true);
  assert.equal(present('baddie', waiting), false); assert.equal(present('daddy', robots), true);
  assert.equal(lineFor('baddie', robots, 'p1').say, '5 robots are still haywire. Can you help?');
  assert.equal(lineFor('baddie', boss, 'p1').say, 'Robo-Daddy is at the workshop!');
  assert.equal(lineFor('baddie', done, 'p1').say, QL['boss.end.3'].text); assert.equal(lineFor('baddie', done, 'p1').voice, 'boss.end.3');
  assert.equal(lineFor('daddy', robots, 'p1').say, 'Ho ho ho! Look for the badge colour on each robot.');
  done.hero = 'wala'; assert.equal(lineFor('daddy', done, 'p1').say, 'Ho ho ho! Thank you, Wala! No more robots for me… maybe just one.');
  for (const s of [robots, boss, done]) for (const id of ['baddie', 'daddy']) {
    const l = lineFor(id, s, 'p1');
    if (l.voice) assert.doesNotMatch(l.say, /\d/); else assert.equal(l.voice, undefined);
    assert.doesNotMatch(l.say, BANNED);
  }
  const b = at(true, ['frost-1']); b.robotQuest.bumped = true;
  assert.equal(lineFor('toffee', b, 'p1').voice, 'toffee.bump');
});
