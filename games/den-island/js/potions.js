/* Den Island's potions (pure): Fizz's three drinks. Gentle, short and fun: at most 90 s, one at a time, never needed to
   progress, and switched off inside a place. A potion leaves the save (dropPotion) only when its effect ends, so a reload
   mid-effect keeps the potion and nothing is lost. */
export const POTIONS = {
  zoom: { name: 'Zoom Juice', secs: 60, speed: 1.5 },
  bouncy: { name: 'Bouncy Tea', secs: 60, stepUp: 2 },
  glow: { name: 'Glow Drink', secs: 90, glow: true },
};
const NEUTRAL = { speed: 1, stepUp: 1, glow: false };

/* effect: { id, left } or null. Null when the potion is not carried, or one is already active. */
export function drink(save, effect, id) {
  if (effect || !POTIONS[id] || !save.inventory.potions.includes(id)) return null;
  return { id, left: POTIONS[id].secs };
}
export function tick(effect, dt) {
  if (!effect) return { effect: null, ended: null };
  const left = effect.left - Math.max(0, dt);
  return left > 0 ? { effect: { id: effect.id, left }, ended: null } : { effect: null, ended: effect.id };
}
export function mods(effect, inPlace) {
  if (!effect || inPlace || !POTIONS[effect.id]) return { ...NEUTRAL };
  const p = POTIONS[effect.id];
  return { speed: p.speed || 1, stepUp: p.stepUp || 1, glow: !!p.glow };
}
export const FIZZ_LINE = { who: 'Fizz', say: 'Bubble, bubble! Drink it and see what happens!' };
export const GLOW_LINE = { who: 'Chowdie', say: "Whoa, we're glowing! Now we can see!" };
