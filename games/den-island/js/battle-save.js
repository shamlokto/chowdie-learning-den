/* Den Island big fights: the save's `battle` field (pure, no imports, so state.js can use it without a cycle).
   best: the highest Robot Rumble round cleared. stars: spell stars per element (right first time in a fight).
   trophies: boss and mini-boss trophies won (ids). told: the arena's "it is open" toast has shown. */
export const STAR_ELEMENTS = ['ice', 'fire', 'earth'];
export const battleDefault = () => ({ best: 0, stars: { ice: 0, fire: 0, earth: 0 }, trophies: [], told: false });
const isInt = n => Number.isInteger(n);
const isObj = o => o !== null && typeof o === 'object' && !Array.isArray(o);
/* salvage per field: anything damaged falls back to its default, everything valid is kept */
export function salvageBattle(b) {
  const out = battleDefault();
  if (!isObj(b)) return out;
  if (isInt(b.best) && b.best > 0 && b.best < 10000) out.best = b.best;
  if (isObj(b.stars)) for (const e of STAR_ELEMENTS) if (isInt(b.stars[e]) && b.stars[e] > 0) out.stars[e] = b.stars[e];
  if (Array.isArray(b.trophies)) out.trophies = [...new Set(b.trophies.filter(t => typeof t === 'string' && /^[a-z0-9-]{1,32}$/.test(t)))];
  out.told = b.told === true;
  return out;
}
export const cloneBattle = b => (b ? { best: b.best, stars: { ...b.stars }, trophies: b.trophies.slice(), told: b.told } : battleDefault());
