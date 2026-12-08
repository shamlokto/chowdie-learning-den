/* Den Island money rules: pure (no DOM, no three.js). Coins are integer cents in the Save (state.js).
   Money is written the child's way: P1 through P1MoneyQ.say (65¢, $3, $1 and 65¢), P3 as $x.yz.
   Selling: the trader (Flame) buys only the blocks the places pay out. Buying: the village shop (Mommy). */
import { addCoins, spendCoins, spend, award } from './state.js';
import { SAY } from './places/hawker.js';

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
};
export const blockWords = (type, n) => { const w = WORDS[type] || [type + ' block', type + ' blocks']; return `${n} ${n === 1 ? w[0] : w[1]}`; };

/* ---------- selling ---------- */
export const SELLABLE = ['stone', 'plank', 'brick', 'star'];
export const SELL_PRICE = {
  p1: { stone: 10, plank: 10, brick: 10, star: 10 },
  p3: { stone: 10, plank: 20, brick: 20, star: 50 },
};
const sellable = t => SELLABLE.includes(t);
const eachOf = (level, type) => SELL_PRICE[lv(level)][type];

/* what the open sites (bridge, repairs, gate, house) still need. sites.js (Task 4) owns the rule; it is loaded here so this file
   stands alone. Until sites.js exists, every block counts as needed (nothing is spare), which is the safe side. */
let siteNeeds = null;
try { siteNeeds = (await import('./sites.js')).allNeeds; } catch (e) { siteNeeds = null; }
export const defaultNeeds = save => (siteNeeds ? siteNeeds(save) : Object.fromEntries(Object.keys(save.counts).map(t => [t, save.counts[t]])));
/* needs: an object {type: n}, or nothing for the real rule */
export function spareOf(save, type, needs) {
  const need = (needs || defaultNeeds(save))[type] || 0;
  return Math.max(0, (save.counts[type] || 0) - need);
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
export const SHOP = [
  { id: 'roof5', gives: { type: 'roof', n: 5 }, price: { p1: 100, p3: 125 } },
  { id: 'glass2', gives: { type: 'glass', n: 2 }, price: { p1: 50, p3: 65 } },
  { id: 'lantern1', gives: { type: 'lantern', n: 1 }, price: { p1: 40, p3: 45 } },
  { id: 'flower3', gives: { type: 'flower', n: 3 }, price: { p1: 30, p3: 35 } },
  { id: 'plan-tall', gives: { plan: 'tall' }, price: { p1: 300, p3: 350 }, needs: 'cottage' },
];
export const COMING_SOON = ['pickaxe', 'sword', 'staff', 'potion'];
const itemOf = item => (typeof item === 'string' ? SHOP.find(i => i.id === item) : item) || null;
export const itemLabel = item => (item.gives.plan ? 'Tall House plan' : blockWords(item.gives.type, item.gives.n));
/* the plan hides until its cottage is done, and once it is owned */
export const unlocked = (save, item) => !item.needs || save.house.done.includes(item.needs);
export const shopItems = save => SHOP.filter(it => unlocked(save, it) && !(it.gives.plan && save.house.owned.includes(it.gives.plan)));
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
  if (!it || !unlocked(save, it) || (it.gives.plan && save.house.owned.includes(it.gives.plan))) return null;
  const s = spendCoins(save, it.price[lv(level)]);
  if (!s) return null;
  if (it.gives.plan) {
    s.house.owned.push(it.gives.plan); s.house.current = it.gives.plan; s.house.filled[it.gives.plan] = [];
    return s;
  }
  return award(s, it.gives.type, it.gives.n);
}
