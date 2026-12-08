import test from 'node:test';
import assert from 'node:assert/strict';
import { POTIONS, drink, tick, mods, FIZZ_LINE, GLOW_LINE } from '../js/potions.js';
import { emptySave, addPotion, POTION_IDS } from '../js/state.js';

test('drink needs the potion carried and nothing else active', () => {
  const s = addPotion(addPotion(emptySave('p1'), 'zoom'), 'glow');
  const e = drink(s, null, 'zoom'); assert.deepEqual(e, { id: 'zoom', left: 60 });
  assert.equal(drink(s, e, 'glow'), null); assert.equal(drink(emptySave('p1'), null, 'zoom'), null); assert.equal(drink(s, null, 'nope'), null);
});
test('tick ends the effect exactly once', () => {
  let r = tick({ id: 'glow', left: 1 }, 0.6); assert.equal(r.ended, null);
  r = tick(r.effect, 0.6); assert.equal(r.effect, null); assert.equal(r.ended, 'glow');
  assert.deepEqual(tick(null, 1), { effect: null, ended: null });
});
test('mods are neutral inside a place and with no potion', () => {
  assert.deepEqual(mods({ id: 'zoom', left: 5 }, false), { speed: 1.5, stepUp: 1, glow: false });
  assert.deepEqual(mods({ id: 'zoom', left: 5 }, true), { speed: 1, stepUp: 1, glow: false });
  assert.deepEqual(mods({ id: 'bouncy', left: 5 }, false), { speed: 1, stepUp: 2, glow: false });
  assert.deepEqual(mods({ id: 'glow', left: 5 }, false), { speed: 1, stepUp: 1, glow: true });
  assert.deepEqual(mods(null, false), { speed: 1, stepUp: 1, glow: false });
});
test('every potion lasts 90 s or less, and no name is a banned word', () => {
  assert.deepEqual(Object.keys(POTIONS), POTION_IDS);
  for (const p of Object.values(POTIONS)) { assert.ok(p.secs > 0 && p.secs <= 90); assert.ok(!/minecraft|diamond|iron|redstone|torch|ore\b/i.test(p.name)); }
  for (const l of [FIZZ_LINE, GLOW_LINE]) assert.ok(!l.say.includes('='));
});
