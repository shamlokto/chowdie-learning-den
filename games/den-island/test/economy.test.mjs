// Tests for the money rules and the trade/shop panel state (no browser).   Run: node --test games/den-island/test/economy.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { emptySave, award, addCoins } from '../js/state.js';
import {
  moneyText, SELLABLE, SELL_PRICE, blockWords, spareOf, sellLine, sellSteps, sell,
  SHOP, COMING_SOON, noteFor, payQuestion, payCheck, payHint, canAfford, buy, shopItems, itemState, TOOL_SHOP, STAFF_SHOP, comingSoon, itemLabel,
} from '../js/economy.js';
import { makeTradeState, makeShopState, makeTrade } from '../js/market.js';
import { FACE, drawPiece, roundRect } from '../js/places/hawker.js';
const require = createRequire(import.meta.url);
globalThis.P1MoneyQ = require('../js/gen/p1-money.js');

/* what the bridge (6 plank), both repairs (3 stone + 1 plank each), the gate (10 stone) and the cottage (stone 11 brick 9 plank 15) still need */
const NEEDS = { stone: 27, plank: 23, brick: 9, glass: 4, roof: 15 };
const needsOf = () => NEEDS;

test('moneyText at both levels', () => {
  assert.equal(moneyText(0, 'p1'), '0¢'); assert.equal(moneyText(65, 'p1'), '65¢'); assert.equal(moneyText(300, 'p1'), '$3'); assert.equal(moneyText(165, 'p1'), '$1 and 65¢');
  assert.equal(moneyText(0, 'p3'), '$0.00'); assert.equal(moneyText(65, 'p3'), '$0.65'); assert.equal(moneyText(300, 'p3'), '$3.00'); assert.equal(moneyText(1205, 'p3'), '$12.05');
});

test('hawker pieces are exported for the shop', () => {
  assert.equal(typeof drawPiece, 'function'); assert.equal(typeof roundRect, 'function'); assert.deepEqual(Object.keys(FACE).includes('coin'), true);
});

test('sell lines at both levels, one "=" a line', () => {
  assert.equal(sellLine('p1', 'brick', 6), '6 bricks, 10¢ each'); assert.equal(sellLine('p3', 'brick', 6), '6 bricks × 20¢ = $1.20');
  assert.deepEqual(sellSteps('p1', 'brick', 3), ['10¢', '20¢', '30¢']); assert.equal(sellSteps('p1', 'stone', 12).at(-1), '$1 and 20¢');
  assert.deepEqual(sellSteps('p3', 'brick', 3), []);
  for (const l of ['p1', 'p3']) for (const t of SELLABLE) assert.ok((sellLine(l, t, 4).match(/=/g) || []).length <= 1);
});
test('block words', () => {
  assert.equal(blockWords('brick', 1), '1 brick'); assert.equal(blockWords('brick', 6), '6 bricks'); assert.equal(blockWords('stone', 6), '6 stone blocks');
  assert.equal(blockWords('plank', 2), '2 planks'); assert.equal(blockWords('star', 3), '3 star blocks'); assert.equal(blockWords('star', 1), '1 star block');
});
test('the trader buys only what the places pay out; every price fits the level', () => {
  assert.deepEqual(SELLABLE.slice(0, 10), ['stone', 'plank', 'brick', 'star', 'sunstone', 'moongem', 'red', 'blue', 'yellow', 'white']);   // more-to-do M1: colour blocks sell for a little
  for (const t of SELLABLE) { assert.ok(SELL_PRICE.p1[t] % 5 === 0); assert.ok(SELL_PRICE.p3[t] > 0); }
  for (const t of ['glass', 'roof', 'lantern', 'flower']) assert.equal(SELL_PRICE.p1[t], undefined);
});
test('spareOf keeps what the bridge, repairs, gate and house still need', () => {
  const s = award(award(emptySave('p1'), 'stone', 30), 'brick', 12);
  assert.equal(spareOf(s, 'stone', NEEDS), 30 - 27); assert.equal(spareOf(s, 'brick', NEEDS), 3);
  assert.equal(spareOf(s, 'plank', NEEDS), 0);           // never negative
  assert.equal(spareOf(s, 'star', NEEDS), 0);            // a type with no need at all: all spare is 0 only because you own none
  assert.equal(spareOf(award(s, 'star', 4), 'star', NEEDS), 4);
});
test('sell: adds cents, removes blocks; refuses shop blocks, too many, zero, fractions', () => {
  const r = sell(award(emptySave('p3'), 'plank', 5), 'p3', 'plank', 5); assert.equal(r.cents, 100); assert.equal(r.save.coins, 100); assert.equal(r.save.counts.plank, 0);
  for (const bad of [['glass', 1], ['plank', 6], ['plank', 0], ['plank', 1.5], ['plank', -1], ['plank', '2']]) assert.equal(sell(award(emptySave('p3'), 'plank', 5), 'p3', ...bad), null);
  const p1 = sell(award(emptySave('p1'), 'stone', 8), 'p1', 'stone', 8); assert.equal(p1.cents, 80);
});
test('selling does not change the input save', () => {
  const s = award(emptySave('p1'), 'stone', 4); const before = JSON.stringify(s);
  sell(s, 'p1', 'stone', 4); assert.equal(JSON.stringify(s), before);
});

/* ---------- the trade panel's state (the same state the DOM draws) ---------- */
function harness(level, save, extra = {}) {
  const h = { save, commits: 0, toasts: [] };
  h.get = () => h.save; h.commit = s => { h.save = s; h.commits++; };
  h.hud = { toast: m => h.toasts.push(m), burst: () => {} };
  Object.assign(h, extra); return h;
}
test('trade: rows start at the spare count; a row with no spare says to keep them for the house', () => {
  const h = harness('p1', award(award(award(emptySave('p1'), 'stone', 30), 'brick', 2), 'star', 1));
  const t = makeTradeState({ getSave: h.get, commit: h.commit, level: 'p1', needsOf });
  t.open();
  const rows = Object.fromEntries(t.snapshot().rows.map(r => [r.type, r]));
  assert.equal(rows.stone.n, 3); assert.equal(rows.stone.have, 30); assert.equal(rows.stone.spare, 3);
  assert.equal(rows.brick.n, 0); assert.equal(rows.brick.keep, 'Keep these for your house.');
  assert.equal(rows.star.n, 1); assert.equal(rows.plank, undefined);        // only what the child owns
});
test('trade: stepper stays between 0 and what you have, and can go past the spare with a warning', () => {
  const h = harness('p1', award(emptySave('p1'), 'brick', 2));
  const t = makeTradeState({ getSave: h.get, commit: h.commit, level: 'p1', needsOf }); t.open();
  t.act('minus', 'brick'); assert.equal(t.snapshot().rows[0].n, 0);
  t.act('plus', 'brick'); t.act('plus', 'brick'); t.act('plus', 'brick'); assert.equal(t.snapshot().rows[0].n, 2);
  assert.match(t.snapshot().rows[0].warn, /house/i);
});
test('trade: Sell commits at once, then the P1 count runs to "You get 60¢."', () => {
  const h = harness('p1', award(emptySave('p1'), 'brick', 6));
  const t = makeTradeState({ getSave: h.get, commit: h.commit, level: 'p1', needsOf: () => ({}) }); t.open();
  assert.equal(t.snapshot().rows[0].n, 6);
  t.act('sell', 'brick');
  assert.equal(h.save.coins, 60); assert.equal(h.save.counts.brick, 0); assert.equal(h.commits, 1);   // paid before any animation
  assert.deepEqual(t.snapshot().count.steps, ['10¢', '20¢', '30¢', '40¢', '50¢', '60¢']);
  assert.equal(t.snapshot().count.shown, 0);
  t.act('speed', 1000); t.tick(10);
  assert.equal(t.snapshot().result, 'You get 60¢.');
});
test('trade P3: one line and the total, no count', () => {
  const h = harness('p3', award(emptySave('p3'), 'plank', 5));
  const t = makeTradeState({ getSave: h.get, commit: h.commit, level: 'p3', needsOf: () => ({}) }); t.open();
  assert.equal(t.snapshot().rows[0].line, '5 planks × 20¢ = $1.00');
  t.act('sell', 'plank'); assert.equal(h.save.coins, 100); assert.equal(t.snapshot().result, 'You get $1.00.');
});
test('trade: closing mid-count loses nothing and reopens clean', () => {
  const h = harness('p1', award(emptySave('p1'), 'stone', 8));
  const t = makeTradeState({ getSave: h.get, commit: h.commit, level: 'p1', needsOf: () => ({}) }); t.open();
  t.act('sell', 'stone'); t.tick(0.3); t.close();
  assert.equal(h.save.coins, 80); assert.equal(h.commits, 1);
  assert.equal(t.snapshot().open, false); assert.equal(t.snapshot().result, ''); assert.equal(t.snapshot().count, null);
  t.tick(5); assert.equal(h.commits, 1); t.open(); assert.equal(t.snapshot().result, ''); assert.deepEqual(t.snapshot().rows, []);
});
test('trade: selling blocks the house needs only on purpose: the default stepper never asks for them', () => {
  const h = harness('p1', award(emptySave('p1'), 'stone', 27));
  const t = makeTradeState({ getSave: h.get, commit: h.commit, level: 'p1', needsOf }); t.open();
  assert.equal(t.snapshot().rows[0].n, 0);
  t.act('sell', 'stone');                                   // n is 0: nothing happens
  assert.equal(h.commits, 0); assert.equal(h.save.counts.stone, 27);
});

/* ---------- the shop ---------- */
test('shop prices fit each level', () => {
  for (const it of SHOP) { const p = it.price.p1; assert.ok(p % 5 === 0 && (p < 100 || p % 100 === 0), it.id); assert.ok(it.price.p3 % 100 !== 0, it.id); }
  // wave 1's items are unchanged; wave 3 adds swords (Mommy) and staffs (Dash) behind the robot quest
  assert.deepEqual(SHOP.filter(i => i.stall === 'mommy' && !i.gear).map(i => i.id), ['roof5', 'glass2', 'lantern1', 'flower3', 'plan-tall', 'pick-twig', 'pick-pebble', 'pick-shiny', 'land5', 'deed-beach']);   // M2: a land pack and the beach deed
  assert.deepEqual(TOOL_SHOP.map(i => i.id), ['sword-foam', 'sword-bamboo', 'sword-star', 'gear-pillow', 'gear-shield']);   // big fights: Rumble gear
  assert.deepEqual(STAFF_SHOP.map(i => i.id), ['staff-ice', 'staff-fire', 'staff-earth']);
});
const questSave = (coins, started = true) => { const s = addCoins(emptySave('p1'), coins); s.unlocks.boulder = true; s.robotQuest.started = started; return s; };
test('tool prices fit each level and P3 change has one answer', () => {
  const want = { 'sword-foam': [100, 95], 'sword-bamboo': [200, 190], 'sword-star': [300, 285], 'staff-ice': [200, 185], 'staff-fire': [200, 185], 'staff-earth': [200, 185], 'gear-pillow': [300, 290], 'gear-shield': [400, 385] };
  for (const it of [...TOOL_SHOP, ...STAFF_SHOP]) {
    assert.deepEqual([it.price.p1, it.price.p3], want[it.id], it.id);
    const q = payQuestion('p3', it); assert.equal(payCheck(q, q.answer), true); assert.ok(q.answer > 0);
  }
});
test('buy a tool once; it needs the coins and the quest', () => {
  assert.equal(buy(questSave(199), 'p1', 'staff-fire'), null);
  assert.equal(buy(questSave(400, false), 'p1', 'staff-fire'), null);
  const b = buy(questSave(400), 'p1', 'staff-fire'); assert.deepEqual(b.inventory.tools, ['staff-fire']); assert.equal(b.coins, 200);
  assert.equal(buy(b, 'p1', 'staff-fire'), null);
  const c = buy(questSave(500), 'p3', 'sword-star'); assert.deepEqual(c.inventory.tools, ['sword-star']); assert.equal(c.coins, 215);
  assert.equal(itemLabel(TOOL_SHOP[0]), 'Foam Sword');
});
test('the coming-soon sign shows sword and staff until the quest starts', () => {
  assert.deepEqual(comingSoon(questSave(0, false)), ['sword', 'staff']);
  assert.deepEqual(comingSoon(emptySave('p1')), ['sword', 'staff']);
  assert.deepEqual(comingSoon(questSave(0)), []);
  assert.equal(shopItems(questSave(0, false), 'mommy').some(i => i.gear), false);
  assert.equal(shopItems(questSave(0), 'mommy').filter(i => i.gear).length, 5);   // 3 swords, then the Rumble gear
});
test('noteFor and the P3 change: exactly one right answer, never equal to the price', () => {
  for (const it of SHOP) { const q = payQuestion('p3', it); assert.equal(q.note, noteFor(it.price.p3)); assert.ok(q.answer > 0 && q.answer !== q.price);
    assert.equal(payCheck(q, q.answer), true); assert.equal(payCheck(q, q.answer + 5), false); }
  assert.equal(noteFor(65), 200); assert.equal(noteFor(200), 500); assert.equal(noteFor(350), 500); assert.equal(noteFor(500), 1000);
  const q = payQuestion('p3', SHOP.find(i => i.id === 'glass2'));
  assert.equal(q.prompt, 'You pay $0.65 with a $2 note. How much change?'); assert.equal(q.answer, 135); assert.equal(q.input, 'money'); assert.equal(q.maxDigits, 4);
  assert.equal(payQuestion('p1', SHOP[1]).prompt, 'Pay 50¢.'); assert.equal(payQuestion('p1', SHOP[0]).prompt, 'Pay $1.');
});
test('P1 pay: any pieces that add up are right; over and under are wrong', () => {
  const q = payQuestion('p1', SHOP[0]);
  assert.equal(q.kind, 'pay'); assert.equal(q.input, 'pieces');
  for (const ok of [[100], [50, 50], [50, 20, 20, 10]]) assert.equal(payCheck(q, ok), true);
  for (const no of [[50], [200], [], [100, 5]]) assert.equal(payCheck(q, no), false);
  assert.match(payHint(q, [50]).lines.join(' '), /Not enough yet/);
});
test('P3 change hints never show the change, one "=" a line, greater/smaller only', () => {
  for (const it of SHOP) { const q = payQuestion('p3', it);
    for (const r of [0, q.answer - 5, q.answer + 5, q.price, q.note]) { const lines = payHint(q, r).lines;
      assert.ok(lines.every(l => !l.includes(moneyText(q.answer, 'p3')) && (l.match(/=/g) || []).length <= 1 && !/bigger|larger|more than|less than/i.test(l)), lines.join(' | ')); } }
});
test('buy: needs the coins; blocks arrive; the plan needs the cottage and is bought once', () => {
  assert.equal(buy(addCoins(emptySave('p1'), 99), 'p1', 'roof5'), null);
  const b = buy(addCoins(emptySave('p1'), 100), 'p1', 'roof5'); assert.equal(b.coins, 0); assert.equal(b.counts.roof, 5);
  assert.equal(buy(addCoins(emptySave('p3'), 400), 'p3', 'plan-tall'), null);                  // cottage not done
  const done = addCoins(emptySave('p3'), 400); done.house.done = ['cottage'];
  const t = buy(done, 'p3', 'plan-tall'); assert.equal(t.coins, 50); assert.ok(t.house.owned.includes('tall')); assert.equal(t.house.current, 'tall'); assert.deepEqual(t.house.filled.tall, []);
  assert.equal(buy(addCoins(t, 400), 'p3', 'plan-tall'), null);                                // a second buy
  assert.equal(buy(addCoins(emptySave('p1'), 500), 'p1', 'pickaxe'), null);                   // nothing coming-soon is for sale
  assert.equal(done.coins, 400); assert.equal(done.house.owned.length, 1);                      // the input is untouched
});
test('canAfford and the list', () => {
  const s = addCoins(emptySave('p1'), 30);
  assert.equal(canAfford(s, 'p1', 'flower3'), true); assert.equal(canAfford(s, 'p1', 'glass2'), false);
  assert.deepEqual(shopItems(s).map(i => i.id), ['roof5', 'glass2', 'lantern1', 'flower3', 'pick-twig', 'land5', 'deed-beach']);   // the plan hides until the cottage is done
  const d = addCoins(emptySave('p1'), 0); d.house.done = ['cottage'];
  assert.ok(shopItems(d).some(i => i.id === 'plan-tall'));
  d.house.owned.push('tall'); assert.equal(itemState(d, 'p1', SHOP.find(i => i.id === 'plan-tall')), 'have');   // wave 2: an owned plan says so
});

/* ---------- the shop panel's state ---------- */
const shopOf = (level, save, extra = {}) => {
  const h = harness(level, save); h.hints = [];
  h.shop = makeShopState({ getSave: h.get, commit: h.commit, level, showHint: x => h.hints.push(x), hud: h.hud, ...extra }); return h;
};
test('shop P1: wrong payments show a hint and charge nothing; the right pile buys', () => {
  const h = shopOf('p1', addCoins(emptySave('p1'), 300)); const sh = h.shop; sh.open();
  assert.equal(sh.snapshot().view, 'list'); assert.equal(sh.snapshot().items.filter(i => !i.disabled).length, 7);   // wave 2: + the Twig Pick ($2); M2: + land pack, beach deed
  sh.act('buy', 'roof5'); assert.equal(sh.snapshot().view, 'pay'); assert.equal(sh.snapshot().q.prompt, 'Pay $1.');
  sh.act('piece', 50); sh.act('piece', 20); sh.act('pay');
  assert.match(h.hints.at(-1).lines.join(' '), /Not enough yet/); assert.equal(h.save.coins, 300); assert.equal(h.commits, 0); assert.equal(sh.snapshot().view, 'pay');
  sh.act('piece', 20); sh.act('piece', 10); assert.equal(sh.snapshot().counter, '$1'); sh.act('pay');
  assert.equal(h.save.coins, 200); assert.equal(h.save.counts.roof, 5); assert.equal(sh.snapshot().view, 'list');
});
test('shop P1: take back removes the last piece; too many pieces are refused; over-paying is a wrong payment', () => {
  const h = shopOf('p1', addCoins(emptySave('p1'), 300)); const sh = h.shop; sh.open(); sh.act('buy', 'glass2');
  sh.act('piece', 50); sh.act('piece', 20); sh.act('piece', 'back'); assert.deepEqual(sh.snapshot().pile, [50]);
  for (let i = 0; i < 30; i++) sh.act('piece', 5); assert.ok(sh.snapshot().pile.length <= 12);
  sh.act('piece', 'bogus'); assert.ok(sh.snapshot().pile.every(d => [5, 10, 20, 50, 100, 200, 500, 1000].includes(d)));
  sh.act('pay'); assert.equal(h.save.coins, 300);
  h.hints.length = 0; sh.act('cancel'); sh.act('buy', 'glass2'); sh.act('piece', 100); sh.act('pay');
  assert.match(h.hints.at(-1).lines.join(' '), /greater than the price/); assert.equal(h.save.coins, 300);
});
test('shop P3: the typed change; a wrong one hints without the answer; the right one buys', () => {
  const h = shopOf('p3', addCoins(emptySave('p3'), 100)); const sh = h.shop; sh.open(); sh.act('buy', 'glass2');
  assert.match(sh.snapshot().q.prompt, /\$2 note/);
  for (const k of ['1', '3', '0']) sh.act('key', k); sh.act('pay');
  assert.ok(!h.hints.at(-1).lines.join(' ').includes('$1.35')); assert.equal(h.save.coins, 100); assert.equal(sh.snapshot().view, 'pay');
  sh.act('key', 'back'); sh.act('key', '5'); assert.equal(sh.snapshot().typed, '$1.35'); sh.act('pay');
  assert.equal(h.save.coins, 35); assert.equal(h.save.counts.glass, 2);
});
test('shop: an empty counter or an empty pad is not charged and not an error', () => {
  const p1 = shopOf('p1', addCoins(emptySave('p1'), 300)); p1.shop.open(); p1.shop.act('buy', 'roof5'); p1.shop.act('pay');
  assert.equal(p1.save.coins, 300); assert.ok(p1.hints.length >= 1);
  const p3 = shopOf('p3', addCoins(emptySave('p3'), 300)); p3.shop.open(); p3.shop.act('buy', 'roof5'); p3.shop.act('pay');
  assert.equal(p3.save.coins, 300); assert.equal(p3.shop.snapshot().view, 'pay');
});
test('shop: too few coins disables the row with the Flame line, and buy does nothing', () => {
  const h = shopOf('p1', addCoins(emptySave('p1'), 30)); h.shop.open();
  const items = Object.fromEntries(h.shop.snapshot().items.map(i => [i.id, i]));
  assert.equal(items.glass2.disabled, true); assert.equal(items.glass2.need, 'You need 50¢. You have 30¢. Flame buys spare blocks.');
  assert.equal(items.flower3.disabled, false);
  h.shop.act('buy', 'glass2'); assert.equal(h.shop.snapshot().view, 'list');
  const none = shopOf('p3', addCoins(emptySave('p3'), 20)); none.shop.open();
  assert.ok(none.shop.snapshot().items.every(i => i.disabled)); assert.match(none.shop.snapshot().items[0].need, /You need \$1\.25\. You have \$0\.20\./);
});
test('shop: cancel, close and reopen all leave the coins alone and start on the list', () => {
  for (const how of ['cancel', 'close', 'closeOpen']) {
    const h = shopOf('p1', addCoins(emptySave('p1'), 300)); const sh = h.shop; sh.open(); sh.act('buy', 'roof5'); sh.act('piece', 100);
    if (how === 'cancel') sh.act('cancel'); else sh.close();
    if (how === 'closeOpen') sh.open();
    assert.equal(h.save.coins, 300); assert.equal(h.commits, 0);
    if (how !== 'close') assert.equal(sh.snapshot().view, 'list'); else assert.equal(sh.snapshot().open, false);
    sh.open(); assert.equal(sh.snapshot().view, 'list'); assert.deepEqual(sh.snapshot().pile, []); assert.equal(sh.snapshot().typed, '');
  }
});
test('shop: the level can change under it; a new level closes it and nothing is charged', () => {
  let level = 'p1'; const h = harness('p1', addCoins(emptySave('p1'), 300));
  const sh = makeShopState({ getSave: h.get, commit: h.commit, level: () => level, showHint: () => {}, hud: h.hud });
  sh.open(); sh.act('buy', 'roof5'); sh.act('piece', 100);
  level = 'p3'; sh.act('pay');                              // the pile was for a P1 question: it must not buy
  assert.equal(h.save.coins, 300); assert.equal(sh.snapshot().open, false);
});
test('shop: the plan row shows after the cottage and buying it opens the tall plan', () => {
  const s = addCoins(emptySave('p3'), 400); s.house.done = ['cottage'];
  const h = shopOf('p3', s); h.shop.open(); assert.equal(h.shop.snapshot().items.length, 8);   // wave 2: + the Twig Pick; M2: + land pack, deed
  h.shop.act('buy', 'plan-tall'); for (const k of ['1', '5', '0']) h.shop.act('key', k); h.shop.act('pay');
  assert.equal(h.save.house.current, 'tall'); assert.equal(h.save.coins, 50);
});
test('shop: the coming-soon sign is pictograms with no buy path', () => {
  const h = shopOf('p1', addCoins(emptySave('p1'), 9999)); h.shop.open();
  assert.deepEqual(h.shop.snapshot().soon, COMING_SOON); assert.equal(COMING_SOON.length, 2);   // wave 2: the pickaxe and the potion left the sign
  h.shop.act('buy', 'pickaxe'); assert.equal(h.shop.snapshot().view, 'list'); assert.equal(h.save.coins, 9999);
});

/* ---------- fix round 1 ---------- */
test('needs come in only by injection: spareOf and the trade panel throw without them', () => {
  const s = award(emptySave('p1'), 'stone', 5);
  assert.throws(() => spareOf(s, 'stone'), /needs/i);
  assert.equal(spareOf(s, 'stone', () => ({ stone: 2 })), 3);            // a function works too
  assert.throws(() => makeTradeState({ getSave: () => s, commit() {}, level: 'p1' }), /needsOf/);
  assert.throws(() => makeTrade({ getSave: () => s, commit() {}, level: 'p1' }), /needsOf/);
});
test('economy.js does not import sites.js', async () => {
  const { readFileSync } = await import('node:fs');
  assert.ok(!/import[^;\n]*sites\.js/.test(readFileSync(new URL('../js/economy.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')));
});
test('the P1 count only asks for a light update, so the buttons are not rebuilt under a tap', () => {
  const h = harness('p1', award(emptySave('p1'), 'stone', 8)); const kinds = [];
  const t = makeTradeState({ getSave: h.get, commit: h.commit, level: 'p1', needsOf: () => ({}), onChange: k => kinds.push(k) });
  t.open(); t.act('sell', 'stone'); kinds.length = 0;
  t.tick(0.3); t.tick(0.3); t.tick(5);
  assert.ok(kinds.length > 0 && kinds.every(k => k === 'tick'), kinds.join());
  t.act('close'); assert.equal(h.commits, 1);                            // Done during the count loses nothing
});

/* ---------- wave 2: picks and the mine's treasure ---------- */
test('picks: only the next one shows; each needs the last; bought once', () => {
  const s = addCoins(emptySave('p1'), 1200), pick = id => SHOP.find(it => it.id === id);
  assert.equal(itemState(s, 'p1', pick('pick-twig')), 'ok'); assert.equal(itemState(s, 'p1', pick('pick-pebble')), 'hidden');
  assert.equal(buy(s, 'p1', 'pick-pebble'), null);
  const a = buy(s, 'p1', 'pick-twig'); assert.deepEqual(a.inventory.tools, ['twig']); assert.equal(a.coins, 1000);
  assert.equal(itemState(a, 'p1', pick('pick-twig')), 'hidden'); assert.equal(itemState(a, 'p1', pick('pick-pebble')), 'ok');
  assert.equal(buy(a, 'p1', 'pick-twig'), null);
  assert.equal(itemState(addCoins(emptySave('p3'), 239), 'p3', pick('pick-twig')), 'poor');
  assert.deepEqual(['pick-twig', 'pick-pebble', 'pick-shiny'].map(id => pick(id).price.p1), [200, 400, 600]);
  assert.deepEqual(['pick-twig', 'pick-pebble', 'pick-shiny'].map(id => pick(id).price.p3), [240, 435, 680]);
});
test('the P3 change for every pick: one right answer, never shown in a hint', () => {
  for (const it of SHOP.filter(i => i.tool)) {
    const q = payQuestion('p3', it); assert.ok(q.answer > 0 && q.answer === q.note - q.price);
    assert.equal(payCheck(q, q.answer), true); assert.equal(payCheck(q, q.answer - 5), false);
    for (const r of [0, q.answer - 5, q.answer + 5]) assert.ok(payHint(q, r).lines.every(l => !l.includes(moneyText(q.answer, 'p3'))));
  }
  assert.equal(payQuestion('p3', 'pick-twig').note, 500);
});
test('ore sells at both levels', () => {
  assert.equal(sellLine('p1', 'sunstone', 3), '3 sun-stones, 20¢ each'); assert.equal(sellLine('p3', 'moongem', 2), '2 moon gems × 80¢ = $1.60');
  assert.equal(sellLine('p1', 'moongem', 1), '1 moon gem, 50¢ each'); assert.equal(blockWords('sunstone', 1), '1 sun-stone');
  assert.equal(sell(award(emptySave('p1'), 'moongem', 1), 'p1', 'moongem', 1).cents, 50);
  assert.equal(sell(award(emptySave('p3'), 'sunstone', 2), 'p3', 'sunstone', 2).cents, 50);
});
test('shop rows: a pick row by its state; the wave 1 block rows are unchanged', () => {
  const h = shopOf('p1', addCoins(emptySave('p1'), 250)); h.shop.open();
  const ids = h.shop.snapshot().items.map(i => i.id);
  assert.ok(ids.includes('pick-twig') && !ids.includes('pick-pebble'));
  const tw = h.shop.snapshot().items.find(i => i.id === 'pick-twig'); assert.equal(tw.price, '$2'); assert.equal(tw.label, 'Twig Pick');
  h.shop.act('buy', 'pick-twig'); h.shop.act('piece', 100); h.shop.act('piece', 50); h.shop.act('piece', 50); h.shop.act('pay');
  assert.deepEqual(h.save.inventory.tools, ['twig']); assert.equal(h.save.coins, 50);
  assert.ok(!h.shop.snapshot().items.some(i => i.id === 'pick-twig'));
  const peb = h.shop.snapshot().items.find(i => i.id === 'pick-pebble'); assert.equal(peb.disabled, true); assert.equal(peb.state, 'poor');
});

test('potions sell at Fizz only, one carried at a time, and fit the price rules', () => {
  const pots = SHOP.filter(i => i.potion);
  assert.deepEqual(pots.map(i => [i.id, i.stall, i.price.p1, i.price.p3]), [['potion-zoom', 'fizz', 30, 35], ['potion-bouncy', 'fizz', 40, 45], ['potion-glow', 'fizz', 50, 55]]);
  const s = addCoins(emptySave('p1'), 100);
  assert.deepEqual(shopItems(s, 'fizz').map(i => i.id), ['potion-zoom', 'potion-bouncy', 'potion-glow']);
  assert.ok(!shopItems(s, 'mommy').some(i => i.potion));
  const a = buy(s, 'p1', 'potion-zoom'); assert.deepEqual(a.inventory.potions, ['zoom']); assert.equal(a.coins, 70);
  assert.equal(itemState(a, 'p1', 'potion-zoom'), 'have'); assert.equal(buy(a, 'p1', 'potion-zoom'), null);
  const h = shopOf('p1', a, { stall: 'fizz' }); h.shop.open();
  assert.deepEqual(h.shop.snapshot().soon, []); assert.equal(h.shop.snapshot().items.find(i => i.id === 'potion-zoom').need, 'You have this.');
});

test('more-to-do M2: the beach deed opens the beach plot once; the land pack gives 5', async () => {
  const { buy: b } = await import('../js/economy.js');
  const s = addCoins(emptySave('p1'), 400);
  const t = b(s, 'p1', 'deed-beach'); assert.equal(t.unlocks.beach, true); assert.equal(t.coins, 100);
  assert.equal(itemState(t, 'p1', 'deed-beach'), 'have'); assert.equal(b(t, 'p1', 'deed-beach'), null);
  assert.equal(b(s, 'p1', 'land5').counts.land, 5);
  assert.equal(SHOP.find(i => i.id === 'land5').price.p3, 55); assert.equal(SHOP.find(i => i.id === 'deed-beach').price.p3, 350);
});
