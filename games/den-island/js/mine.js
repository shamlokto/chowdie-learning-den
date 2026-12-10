/* Den Island's mine: pure rules (no DOM, no three.js). Picks, the mine's cell list, hardness, reach, digging, story beats.
   mineCells() is APPEND-ONLY: saves store indexes into it (save.mine.rock, save.mine.ore). Never reorder, move or remove a
   cell; new cells go on the end. */
import { TOOL_IDS, award } from './state.js';
import { MINE, MINE_ROOMS, MINE_DOORS, MINE_LEDGE } from './layout.js';

/* the same xorshift as blocks.js rng (kept here so this module stays free of three.js) */
function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export const PICKS = [
  { id: 'twig', name: 'Twig Pick', tier: 1 },
  { id: 'pebble', name: 'Pebble Pick', tier: 2 },
  { id: 'shiny', name: 'Shiny Pick', tier: 3 },
  { id: 'goldpick', name: 'Gold Pick', tier: 4 },   // the Deep Mine: made at the making bench, never sold
  { id: 'starpick', name: 'Star Pick', tier: 5 },
];
export const pickTier = save => PICKS.reduce((t, p) => (save.inventory.tools.includes(p.id) ? Math.max(t, p.tier) : t), 0);
export const nextPick = save => PICKS.find(p => p.tier === pickTier(save) + 1) || null;

/* tier: the pick needed. gives: the block type a dig awards. Treasure kinds go in mine.ore (they grow back); the rest in mine.rock. */
export const KINDS = {
  rock: { tier: 1, gives: 'stone' },
  tough: { tier: 2, gives: 'stone' },
  deep: { tier: 3, gives: 'stone' },
  sun: { tier: 1, gives: 'sunstone' },
  moon: { tier: 2, gives: 'moongem' },
};
const TREASURE = new Set(['sun', 'moon']);
export const isTreasure = kind => TREASURE.has(kind);

/* Each rim slot is a treasure in the wall at the floor and a rock lump in front of it, on the room side.
   [treasure x, z, lump x, z] per slot, in a fixed order. */
const Y = MINE.floorY;
const SLOTS = {
  1: [63, 64, 65, 66, 67, 68].map(x => [x, 65, x, 66]),                                    // room 1's north wall
  2: [...[71, 72, 73, 74, 75].map(x => [x, 65, x, 66]),                                      // room 2's north wall (west of the ledge)
    ...[71, 72, 73, 76, 77, 78].map(x => [x, 74, x, 73])],                                   // room 2's south wall (either side of the deep door)
  3: [...[78, 79, 80, 81, 82, 83].map(z => [70, z, 71, z]),                                  // room 3's west wall
    ...[80, 81, 82, 83].map(z => [79, z, 78, z])],                                           // room 3's east wall
};
/* the treasure in each room's rim slots, shuffled once by rng(2026) (from the pacing table) */
const TREASURES = { 1: { sun: 6, moon: 0 }, 2: { sun: 8, moon: 3 }, 3: { sun: 4, moon: 6 } };

let CELLS = null;
export function mineCells() {
  if (CELLS) return CELLS;
  const r = rng(2026), out = [];
  const add = (x, y, z, kind, room) => out.push({ i: out.length, x, y, z, kind, room });
  for (const room of [1, 2, 3]) {
    const kinds = [...Array(TREASURES[room].sun).fill('sun'), ...Array(TREASURES[room].moon).fill('moon')];
    for (let k = kinds.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [kinds[k], kinds[j]] = [kinds[j], kinds[k]]; }
    SLOTS[room].forEach(([tx, tz, lx, lz], k) => { add(tx, Y, tz, kinds[k], room); add(lx, Y, lz, 'rock', room); });
    if (room === 2) for (const [x, z] of [[MINE_LEDGE.x0, MINE_LEDGE.z0 + 1], [MINE_LEDGE.x0, MINE_LEDGE.z1]]) add(x, MINE_LEDGE.top, z, 'sun', 2);   // on the ledge, away from the rim
  }
  for (const [x, y, z] of MINE_DOORS.tough.cells) add(x, y, z, 'tough', 2);
  for (const [x, y, z] of MINE_DOORS.deep.cells) add(x, y, z, 'deep', 3);
  CELLS = Object.freeze(out.map(c => Object.freeze(c)));
  return CELLS;
}
const cellOf = i => (Number.isInteger(i) && i >= 0 && i < mineCells().length ? mineCells()[i] : null);
let BY_XYZ = null;
export const cellAt = (x, y, z) => { if (!BY_XYZ) BY_XYZ = new Map(mineCells().map(c => [`${c.x},${c.y},${c.z}`, c])); return BY_XYZ.get(`${x},${y},${z}`) || null; };

export function isDug(save, i) {
  const c = cellOf(i);
  if (!c) return false;
  return (isTreasure(c.kind) ? save.mine.ore : save.mine.rock).includes(i);
}
/* a block is in reach from feet (x, y, z) when its centre is within 2.6 across and it is at most one block above or below the feet */
export function inReach(feet, cell) {
  const fy = Math.floor(feet.y + 0.01);
  return Math.hypot(cell.x + 0.5 - feet.x, cell.z + 0.5 - feet.z) <= 2.6 && cell.y >= fy - 1 && cell.y <= fy + 1;
}
export function canDig(save, i) {
  const c = cellOf(i);
  if (!c) return 'unknown';
  if (!save.unlocks.boulder) return 'closed';
  if (isDug(save, i)) return 'dug';
  const tier = pickTier(save);
  if (tier < 1) return 'noPick';
  if (tier < KINDS[c.kind].tier) return 'tooHard';
  return null;
}
export function dig(save, i) {
  if (canDig(save, i) !== null) return null;
  const c = cellOf(i), gives = KINDS[c.kind].gives;
  const s = award(save, gives, 1);
  (isTreasure(c.kind) ? s.mine.ore : s.mine.rock).push(i);
  return { save: s, gives };
}
export function breakBoulder(save) {
  if (save.unlocks.boulder || pickTier(save) < 1) return null;
  const s = award(save, 'stone', 0);   // award with 0 is a plain copy
  s.unlocks.boulder = true;
  return s;
}

/* is (x, z) inside the quarry (the rooms and the rim between them)? */
export const inMine = (x, z) => x >= MINE.x0 && x < MINE.x1 + 1 && z >= MINE.z0 && z < MINE.z1 + 1;
/* is (x, z) inside room n (1..3)? */
export const inRoom = (n, x, z) => { const r = MINE_ROOMS[n - 1]; return !!r && x >= r.x0 && x < r.x1 + 1 && z >= r.z0 && z < r.z1 + 1; };

/* what a tap on mine cell `cell` does for a hero standing at `feet` (Task 4 wires it) */
export function digDecision(save, feet, cell) {
  if (!cell || !inReach(feet, cell)) return 'walk';
  const why = canDig(save, cell.i);
  if (why === null) return 'dig';
  if (why === 'tooHard') return 'say:tooHard';
  if (why === 'noPick') return 'say:noPick';
  return 'walk';
}

/* the mine's story lines (story section 3 word for word where it has the line) */
export const LINES = {
  pickTwig: { who: 'Mommy', say: 'Here is your Twig Pick. Dig carefully!' },
  pickFirst: { who: 'Chowdie', say: "Our first pickaxe! Let's try it on that big rock!" },
  pickPebble: { who: 'Chowdie', say: 'A Pebble Pick! Now we can dig deeper!' },
  pickShiny: { who: 'Chowdie', say: 'A Shiny Pick! Now we can dig the deepest rock!' },
  boulderNoPick: { who: 'Chowdie', say: 'That rock is too hard. Mommy sells pickaxes now!' },
  boulder: { who: 'Chowdie', say: 'Crunch! The mine is open! New area unlocked!' },
  enter: { who: 'Digby', say: 'Welcome to my mine! Look for shiny stones.' },
  tooHard: { who: 'Digby', say: "This rock needs a better pickaxe. Try Mommy's shop." },
  sun: { who: 'Chowdie', say: 'Ooh, sun-stone! That will sell for lots of coins.' },
  moonW: { who: 'Chowdie', say: 'A sparkly moon gem! Wow, Wala!' },
  moonM: { who: 'Chowdie', say: 'A moon gem, the rarest find! Nice mining, Flamecharge!' },
  regrow: { who: 'Digby', say: 'New shiny stones grew in the mine!' },
  workshop: { who: 'Digby', say: "Those clanks come from Baddie Daddy's workshop. What is he building?" },
  beeping: { who: 'Chowdie', say: 'Did you hear that beeping?' },
};
export const say = l => `${l.who}: ${l.say}`;
/* records a story beat once; first is true only the first time */
export function beat(save, id) {
  if (save.mine.seen.includes(id)) return { save, first: false };
  const s = award(save, 'stone', 0); s.mine.seen.push(id);
  return { save: s, first: true };
}
export { TOOL_IDS };
