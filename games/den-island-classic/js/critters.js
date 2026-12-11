/* more-to-do M3: the friendly critters out in the new land. Tap one in reach and it finds you a block; then it naps for
   CRITTER_WAIT seconds (the "short wait") before it has another. Pure, apart from the rng passed in. */
export const CRITTER_WAIT = 60;      // seconds between gifts, per critter
export const CRITTER_REACH = 3;      // tap reach, in blocks
export const CRITTER_ROAM = 5;       // how far a critter wanders from its spot
export const CRITTER_GIFTS = ['stone', 'plank', 'brick', 'land'];

/* the gift for a tap at `now` (seconds), or null while it naps */
export function critterGift(lastAt, now, rng = Math.random) {
  if (lastAt != null && now - lastAt < CRITTER_WAIT) return null;
  return CRITTER_GIFTS[Math.min(CRITTER_GIFTS.length - 1, Math.floor(rng() * CRITTER_GIFTS.length))];
}
/* seconds until it wakes (whole, at least 1), or 0 when it has a gift ready */
export const napLeft = (lastAt, now) => (lastAt == null || now - lastAt >= CRITTER_WAIT ? 0 : Math.max(1, Math.ceil(CRITTER_WAIT - (now - lastAt))));
/* a new wander target near home */
export function wanderTarget(home, rng = Math.random) {
  const a = rng() * Math.PI * 2, r = 1 + rng() * (CRITTER_ROAM - 1);
  return { x: home.x + Math.cos(a) * r, z: home.z + Math.sin(a) * r };
}
