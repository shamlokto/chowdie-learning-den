/* Den Island money rules: pure (no DOM, no three.js). Coins are integer cents in the Save (state.js).
   Money is written the child's way: P1 through P1MoneyQ.say (65¢, $3, $1 and 65¢), P3 as $x.yz.
   Selling: the trader (Flame) buys only the blocks the places pay out. Buying: the village shop (Mommy). */
import { addCoins, spendCoins, spend, award, addTool, addPotion } from './state.js';
import { POTIONS } from './potions.js';
import { nextPick, PICKS } from './mine.js';
import { SAY } from './places/hawker.js';
import { robotStage } from './quest.js';
import { TOOL_NAMES } from './fight.js';

const P1Q = () => (typeof globalThis !== 'undefined' ? globalThis.P1MoneyQ : undefined);
const sayP1 = c => (c < 100 ? `${c}¢` : c % 100 === 0 ? `$${c / 100}` : `$${Math.floor(c / 100)} and ${c % 100}¢`);   // same words as P1MoneyQ.say
export const moneyText = (cents, level) => {
  if (level === 'p3') return `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
  const q = P1Q();
  return q && q.say ? q.say(cents) : sayP1(cents);
};
const posInt = n => Number.isInteger(n) && n > 0;
const lv = level => (level === 'p3' ? 'p3' : 'p1');

/* ---------- block words ---------- */
const WORDS = {
  brick: ['brick', 'bricks'], plank: ['plank', 'planks'], stone: ['stone block', 'stone blocks'], star: ['star block', 'star blocks'],
  glass: ['glass block', 'glass blocks'], roof: ['roof tile', 'roof tiles'], lantern: ['lantern', 'lanterns'], flower: ['flower bush', 'flower bushes'],
  sunstone: ['sun-stone', 'sun-stones'], moongem: ['moon gem', 'moon gems'],
  copper: ['copper pebble', 'copper pebbles'], silver: ['silver lump', 'silver lumps'], gold: ['gold nugget', 'gold nuggets'],
  crystal: ['star crystal', 'star crystals'], opal: ['sky opal', 'sky opals'], fossil: ['fossil', 'fossils'],
  copperbar: ['copper bar', 'copper bars'], silverbar: ['silver bar', 'silver bars'], goldbar: ['gold bar', 'gold bars'],
  land: ['land block', 'land blocks'], red: ['red block', 'red blocks'], blue: ['blue block', 'blue blocks'], yellow: ['yellow block', 'yellow blocks'], white: ['white block', 'white blocks'],
};
export const blockWords = (type, n) => { const w = WORDS[type] || [type + ' block', type + ' blocks']; return `${n} ${n === 1 ? w[0] : w[1]}`; };

/* ---------- selling ---------- */
export const SELLABLE = ['stone', 'plank', 'brick', 'star', 'sunstone', 'moongem', 'red', 'blue', 'yellow', 'white',
  'copper', 'silver', 'gold', 'crystal', 'opal', 'fossil', 'copperbar', 'silverbar', 'goldbar'];   // the Deep Mine's finds and bars
export const SELL_PRICE = {
  p1: { stone: 10, plank: 10, brick: 10, star: 10, sunstone: 20, moongem: 50, red: 5, blue: 5, yellow: 5, white: 5,
    copper: 10, silver: 20, gold: 50, crystal: 100, opal: 100, fossil: 100, copperbar: 50, silverbar: 100, goldbar: 200 },
  p3: { stone: 10, plank: 20, brick: 20, star: 50, sunstone: 25, moongem: 80, red: 15, blue: 15, yellow: 15, white: 15,
    copper: 15, silver: 30, gold: 55, crystal: 120, opal: 150, fossil: 140, copperbar: 55, silverbar: 110, goldbar: 210 },
};
const sellable = t => SELLABLE.includes(t);
const eachOf = (level, type) => SELL_PRICE[lv(level)][type];

/* Needs come in only by injection: the village passes allNeeds from sites.js. needs is {type: n} or a function (save) -> {type: n}.
   There is deliberately no default: guessing what the house needs would either sell it or lock every row. */
export function spareOf(save, type, needs) {
  if (needs === undefined || needs === null) throw new Error('spareOf needs a `needs` argument (pass allNeeds from sites.js)');
  const nd = typeof needs === 'function' ? needs(save) : needs;
  return Math.max(0, (save.counts[type] || 0) - ((nd && nd[type]) || 0));
}
export function sellLine(level, type, n) {
  const each = eachOf(level, type);
  if (lv(level) === 'p1') return `${blockWords(type, n)}, ${moneyText(each, 'p1')} each`;
  return `${blockWords(type, n)} × ${each}¢ = ${moneyText(each * n, 'p3')}`;
}
export const sellSteps = (level, type, n) => (lv(level) === 'p1' ? Array.from({ length: n }, (_, k) => moneyText(eachOf('p1', type) * (k + 1), 'p1')) : []);
export function sell(save, level, type, n) {
  if (!sellable(type) || !posInt(n) || !(save.counts[type] >= n)) return null;
  const s = spend(save, type, n);
  const cents = eachOf(level, type) * n;
  return s ? { save: addCoins(s, cents), cents } : null;
}

/* ---------- the shop ---------- */
/* prices in cents. P1: 5¢ steps under $1 and whole dollars after. P3: never a whole dollar, so the change is a real sum. */
/* stall: who sells it (Mommy's shop; wave 2 adds Fizz's potion stall). A pick gives a tool (one at a time, in tier order). */
export const SHOP = [
  { id: 'roof5', gives: { type: 'roof', n: 5 }, price: { p1: 100, p3: 125 }, stall: 'mommy' },
  { id: 'glass2', gives: { type: 'glass', n: 2 }, price: { p1: 50, p3: 65 }, stall: 'mommy' },
  { id: 'lantern1', gives: { type: 'lantern', n: 1 }, price: { p1: 40, p3: 45 }, stall: 'mommy' },
  { id: 'flower3', gives: { type: 'flower', n: 3 }, price: { p1: 30, p3: 35 }, stall: 'mommy' },
  { id: 'plan-tall', gives: { plan: 'tall' }, price: { p1: 300, p3: 350 }, needs: 'cottage', stall: 'mommy' },
  { id: 'pick-twig', tool: 'twig', gives: {}, price: { p1: 200, p3: 240 }, stall: 'mommy' },
  { id: 'pick-pebble', tool: 'pebble', gives: {}, price: { p1: 400, p3: 435 }, stall: 'mommy' },
  { id: 'pick-shiny', tool: 'shiny', gives: {}, price: { p1: 600, p3: 680 }, stall: 'mommy' },
  { id: 'potion-zoom', potion: 'zoom', gives: {}, price: { p1: 30, p3: 35 }, stall: 'fizz' },
  { id: 'potion-bouncy', potion: 'bouncy', gives: {}, price: { p1: 40, p3: 45 }, stall: 'fizz' },
  { id: 'potion-glow', potion: 'glow', gives: {}, price: { p1: 50, p3: 55 }, stall: 'fizz' },
  /* wave 3: swords (Mommy) and staffs (Immortal Dash), on sale once the robot quest has started; one of each, any order */
  { id: 'sword-foam', gear: 'sword-foam', gives: {}, price: { p1: 100, p3: 95 }, stall: 'mommy' },
  { id: 'sword-bamboo', gear: 'sword-bamboo', gives: {}, price: { p1: 200, p3: 190 }, stall: 'mommy' },
  { id: 'sword-star', gear: 'sword-star', gives: {}, price: { p1: 300, p3: 285 }, stall: 'mommy' },
  { id: 'staff-ice', gear: 'staff-ice', gives: {}, price: { p1: 200, p3: 185 }, stall: 'dash' },
  { id: 'staff-fire', gear: 'staff-fire', gives: {}, price: { p1: 200, p3: 185 }, stall: 'dash' },
  { id: 'staff-earth', gear: 'staff-earth', gives: {}, price: { p1: 200, p3: 185 }, stall: 'dash' },
  /* more-to-do M2: a pack of land blocks, and the deed that opens the beach plot (once) */
  { id: 'land5', gives: { type: 'land', n: 5 }, price: { p1: 50, p3: 55 }, stall: 'mommy' },
  { id: 'deed-beach', deed: 'beach', gives: {}, price: { p1: 300, p3: 350 }, stall: 'mommy' },
  /* big fights: gear for the Robot Rumble (one of each) */
  { id: 'gear-pillow', gear: 'gear-pillow', gives: {}, price: { p1: 300, p3: 290 }, stall: 'mommy' },
  { id: 'gear-shield', gear: 'gear-shield', gives: {}, price: { p1: 400, p3: 385 }, stall: 'mommy' },
];
export const TOOL_SHOP = SHOP.filter(i => i.gear && i.stall === 'mommy');
export const STAFF_SHOP = SHOP.filter(i => i.gear && i.stall === 'dash');
const questOn = save => !['locked', 'waiting'].includes(robotStage(save));
/* the pictograms on Mommy's coming-soon sign */
export const COMING_SOON = ['sword', 'staff'];
/* the sign empties once swords and staffs are on sale */
export const comingSoon = save => (save && questOn(save) ? [] : COMING_SOON.slice());
const itemOf = item => (typeof item === 'string' ? SHOP.find(i => i.id === item) : item) || null;
export const itemLabel = item => (item.deed ? 'Beach plot deed' : item.gear ? TOOL_NAMES[item.gear] : item.potion ? POTIONS[item.potion].name : item.tool ? PICKS.find(p => p.id === item.tool).name : item.gives.plan ? 'Tall House plan' : blockWords(item.gives.type, item.gives.n));
/* the plan hides until its cottage is done */
export const unlocked = (save, item) => !item.needs || save.house.done.includes(item.needs);
/* 'hidden' (not for sale yet, or a pick already owned), 'have' (owned or carried), 'poor' (too few coins) or 'ok' */
export function itemState(save, level, item) {
  const it = itemOf(item);
  if (!it) return 'hidden';
  if (it.gear) { if (!questOn(save)) return 'hidden'; if (save.inventory.tools.includes(it.gear)) return 'have'; }
  else if (it.tool) { const n = nextPick(save); if (!n || n.id !== it.tool) return 'hidden'; }
  else if (!unlocked(save, it)) return 'hidden';
  if (it.gives.plan && save.house.owned.includes(it.gives.plan)) return 'have';
  if (it.deed && save.unlocks[it.deed]) return 'have';
  if (it.potion && save.inventory.potions.includes(it.potion)) return 'have';   // one of each potion at a time
  return save.coins >= it.price[lv(level)] ? 'ok' : 'poor';
}
/* what a stall shows (anything not hidden) */
export const shopItems = (save, stall = 'mommy', level = save.level) => SHOP.filter(it => (it.stall || 'mommy') === stall && itemState(save, level, it) !== 'hidden');
export const priceOf = (level, item) => itemOf(item).price[lv(level)];
export const canAfford = (save, level, item) => { const it = itemOf(item); return !!it && save.coins >= it.price[lv(level)]; };

export const noteFor = price => [200, 500, 1000].find(n => n > price);
export function payQuestion(level, item) {
  const it = itemOf(item), price = it.price[lv(level)];
  if (lv(level) === 'p1') return { kind: 'pay', input: 'pieces', price, prompt: `Pay ${moneyText(price, 'p1')}.` };
  const note = noteFor(price);
  return { kind: 'change', input: 'money', maxDigits: 4, price, note, answer: note - price,
    prompt: `You pay ${moneyText(price, 'p3')} with a $${note / 100} note. How much change?` };
}
export function payCheck(q, r) {
  if (!q) return false;
  if (q.kind === 'pay') return !!P1Q() && P1Q().check(q, r);
  return r === q.answer;
}
export function payHint(q, r) {
  if (q.kind === 'pay') return P1Q().hint(q, r);
  const text = n => moneyText(n, 'p3');
  return { key: 'change_wrong', picture: { type: 'none' }, lines: [
    `Not ${text(r)}.`, `Count up from ${text(q.price)} to ${text(q.note)}.`,
    r > q.answer ? 'That is greater than the change.' : 'That is smaller than the change.', SAY.change_wrong] };
}
/* Blocks: spend the coins, then award. The plan: spend, then own it and open its plot. Null for anything that cannot be bought now. */
export function buy(save, level, itemId) {
  const it = itemOf(itemId);
  if (!it || itemState(save, level, it) !== 'ok') return null;
  const s = spendCoins(save, it.price[lv(level)]);
  if (!s) return null;
  if (it.gear) return addTool(s, it.gear);
  if (it.tool) return addTool(s, it.tool);
  if (it.potion) return addPotion(s, it.potion);
  if (it.deed) { s.unlocks[it.deed] = true; return s; }
  if (it.gives.plan) {
    s.house.owned.push(it.gives.plan); s.house.current = it.gives.plan; s.house.filled[it.gives.plan] = [];
    return s;
  }
  return award(s, it.gives.type, it.gives.n);
}
