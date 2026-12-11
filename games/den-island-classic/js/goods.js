/* Island life: selling crops and fish at Flame's stall (pure: no DOM, no three.js). Money is written the child's way through
   economy.js moneyText: Willis sees whole dollars or cents under $1, Megan sees $x.yz. */
import { CROPS, cropOf, cropWords, takeCrop } from './farm.js';
import { FISH, fishOf, fishPrice, takeFish } from './fishing.js';
import { moneyText } from './economy.js';

const lv = level => (level === 'p3' ? 'p3' : 'p1');
export const goodOf = id => (cropOf(id) ? { kind: 'crop', id } : fishOf(id) ? { kind: 'fish', id } : null);
export const priceOf = (id, level) => (cropOf(id) ? cropOf(id).price[lv(level)] : fishPrice(id, level));
export const goodName = id => (cropOf(id) ? cropOf(id).name : fishOf(id) ? fishOf(id).name : id);
export const goodWords = (id, n) => (cropOf(id) ? cropWords(id, n) : `${n} ${goodName(id)}`);
export const haveOf = (save, id) => (cropOf(id) ? (save.farm && save.farm.bag[id]) || 0 : (save.fish && save.fish.bag[id]) || 0);
/* every good the child has, crops first, in list order */
export const goodsHeld = save => [...CROPS.map(c => c.id), ...FISH.map(f => f.id)].filter(id => haveOf(save, id) > 0);
/* the row's words: P1 "3 carrots, 5¢ each"; P3 "3 × 8¢ = $0.24" (shown, never voiced) */
export function goodsLine(level, id, n) {
  const each = priceOf(id, level);
  if (lv(level) === 'p1') return `${goodWords(id, n)}, ${moneyText(each, 'p1')} each`;
  return `${goodWords(id, n)} × ${each}¢ = ${moneyText(each * n, 'p3')}`;
}
export function sellGoods(save, level, id, n) {
  if (!goodOf(id) || !Number.isInteger(n) || n < 1 || haveOf(save, id) < n) return null;
  const s = cropOf(id) ? takeCrop(save, id, n) : takeFish(save, id, n);
  if (!s) return null;
  const cents = priceOf(id, level) * n;
  return { save: { ...s, coins: s.coins + cents }, cents };
}
