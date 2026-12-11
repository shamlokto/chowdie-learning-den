// Den Island 2 map layout: pure constants (no three.js, no DOM). The home island (Den Island 1) keeps its exact
// coordinates inside HOME x HOME; the mainland grows east and south of it across a strait. Tests read these constants.

import { PATHS as REGION_PATHS } from './regions.js';   // remake A

export const N = 128;         // the whole map is N x N columns (more-to-do M3: grew from 96, east and south; every old coordinate stays)
export const HOME = 48;       // the home island's generation stays inside x, z < HOME

/* The broken bridge: a 3-cell strait between the home south bank (a plank stub at z 43, top y 6) and the southern
   mainland (z 47 onwards, top y 6). It sits well away from every place's radius. */
export const BRIDGE = {
  cells: [[24, 5, 44], [25, 5, 44], [24, 5, 45], [25, 5, 45], [24, 5, 46], [25, 5, 46]],
  type: 'plank',
};
export const STRAIT = { z0: 44, z1: 46, mainlandZ: 47 };

export const VILLAGE = { x: 26, z: 62 };
/* the village square, flat at top y 6 */
export const SQUARE = { x0: 12, x1: 40, z0: 47, z1: 74 };

/* four blocky houses: footprint x0..x1, z0..z1, walls 3 high on the ground (y 6..8), a roof on top; door faces the square */
export const HOUSES = [
  { id: 'mango', x0: 15, x1: 19, z0: 52, z1: 56, door: [19, 54] },
  { id: 'toffee', x0: 33, x1: 37, z0: 52, z1: 56, door: [33, 54] },
  { id: 'bluebell', x0: 15, x1: 19, z0: 67, z1: 71, door: [19, 69] },
  { id: 'sunny', x0: 33, x1: 37, z0: 67, z1: 71, door: [33, 69] },
];
/* the holes in Mango's and Toffee's houses (filled as ghost sites): each 3 stone and 1 plank */
export const REPAIRS = {
  mango: [[16, 6, 52, 'stone'], [17, 6, 52, 'stone'], [18, 6, 52, 'stone'], [17, 8, 52, 'plank']],
  toffee: [[34, 6, 56, 'stone'], [35, 6, 56, 'stone'], [36, 6, 56, 'stone'], [35, 8, 56, 'plank']],
  /* wave 3: a robot bumps Toffee's east wall after the first reboot (open only once robotQuest.bumped is set) */
  toffee2: [[37, 6, 55, 'stone'], [37, 7, 55, 'plank']],
};
export const TOFFEE_BUMP = REPAIRS.toffee2;
/* two open stalls (log posts and an awning): Mommy's shop and Flame's trading stall */
export const STALLS = { shop: { x0: 21, x1: 24, z0: 65, z1: 68 }, trader: { x0: 28, x1: 31, z0: 65, z1: 68 } };

/* the garden lookout: a hedge ring (2 high) round a raised lookout; the gate is a 3 x 2 gap in the ring facing the village */
export const LOOKOUT = { x: 12, z: 80 };
export const HEDGE = { x0: 6, x1: 18, z0: 74, z1: 86 };
export const GATE = {
  cells: [[18, 6, 79], [18, 6, 80], [18, 6, 81], [18, 7, 79], [18, 7, 80], [18, 7, 81]],
  stone: 10,
};
export const CHEST = { x: 12.5, z: 80.5 };

/* the hills: a sheer mesa with the mine's hollow inside; the only way in is a canyon blocked by the hard-rock boulder */
export const MESA = { x0: 54, x1: 82, z0: 58, z1: 86, top: 11 };
export const MINE_HOLLOW = { x0: 61, x1: 72, z0: 64, z1: 79 };
export const CANYON = { x0: 54, x1: 60, z0: 66, z1: 67 };
export const BOULDER = {
  cells: [[58, 6, 66], [58, 6, 67], [58, 7, 66], [58, 7, 67], [58, 8, 66], [58, 8, 67]],
  sign: { x: 52.5, z: 64.5 },
};
export const MINE_INSIDE = { x: 64, z: 72 };

/* ---------- wave 2: the mine ----------
   An open-top quarry of three rooms cut into the mesa (MESA), so the orbit camera always sees the hero. The floor's top is
   floorY (feet height); the rim between and around the rooms is the mesa's own stone, up to its top (11..13).
   Room 1 is reached from the canyon once the boulder breaks; room 2 lies east of room 1 behind the tough door; room 3 lies
   south of room 2 behind the deep door. Each door is 2 wide, 2 high and 2 thick, a tunnel under the rim (so Bouncy Tea can
   never hop over it). The ledge is a 2 x 3 block of rim stone, 2 high, in room 2's north-east corner. */
/* the rim inside the quarry box is cut down to rimTop (4 blocks of wall: low enough for the camera to see in, high enough
   that a lump (top 7) plus Bouncy Tea's 2-step never reaches it); round the ledge it stays at rimTop + 1 */
export const MINE = { x0: 61, z0: 65, x1: 79, z1: 84, floorY: 6, rimTop: 10 };
export const MINE_ROOMS = [
  { id: 1, x0: 61, z0: 66, x1: 68, z1: 73 },
  { id: 2, x0: 71, z0: 66, x1: 78, z1: 73 },
  { id: 3, x0: 71, z0: 76, x1: 78, z1: 83 },
];
const door = (xs, zs) => { const c = []; for (const y of [6, 7]) for (const z of zs) for (const x of xs) c.push([x, y, z]); return c; };
/* axis: the direction a walker goes through the door */
export const MINE_DOORS = {
  tough: { axis: 'x', cells: door([69, 70], [69, 70]) },
  deep: { axis: 'z', cells: door([74, 75], [74, 75]) },
};
export const MINE_LEDGE = { x0: 77, z0: 66, x1: 78, z1: 68, top: 8 };
/* Baddie Daddy's workshop: on the open approach south-west of the boulder (a wave 3 hook; its door stays shut) */
export const WORKSHOP = { x: 50.5, z: 71.5, x0: 49, z0: 70, x1: 52, z1: 73, chimney: { x: 49, y: 10, z: 70 } };

export const VILLAGERS = [
  { id: 'mommy', name: 'Mommy', role: 'shop', x: 22.5, z: 66.5 },
  { id: 'flame', name: 'Flame', role: 'trader', x: 29.5, z: 66.5 },
  { id: 'pebble', name: 'Pebble', role: 'gate', x: 20.5, z: 80.5 },
  { id: 'mango', name: 'Mango', role: 'repair', x: 17.5, z: 50.2 },
  { id: 'toffee', name: 'Toffee', role: 'repair', x: 35.5, z: 58.8 },
  { id: 'digby', name: 'Digby', role: 'mine', x: 63.5, z: 69.5 },
  { id: 'fizz', name: 'Fizz', role: 'potions', x: 17.5, z: 62.5 },   // the potion stall, on the square's west side   // in mine room 1, a few steps in from the boulder
];

/* chunks whose nearest point is further than CULL_FAR from the camera are hidden; the fog ends before that, so nothing pops */
export const CULL_FAR = 52;
export const FOG = { near: 32, far: 52 };

/* ---------- the robots, by region and chapter (remake, Stream D) ----------
   Three zones per chapter region. Robots wander inside r and chase the hero at most `leash` past it (short here, so a zone
   never spills onto a place, a lair or a path crossing: zonerules.js and lairs.test pin the spacing). The old wave 3 zone
   ids (east, north, cape, shore) stay valid as names only. Spawn ids are `<region>-<zone><n>` (meadows-11 ...), so they
   never clash with the old reboot ids (frost-1 ...) kept in a save. `any`: any spell reboots it (chapter 1). */
export const OLD_ZONE_IDS = ['east', 'north', 'cape', 'shore'];
export const ROBOT_ZONES = [
  { id: 'm1', region: 'meadows', x: 13, z: 100, r: 4, leash: 3, prop: 'pot' },
  { id: 'm2', region: 'meadows', x: 48, z: 104, r: 5, leash: 3, prop: 'pot' },
  { id: 'm3', region: 'meadows', x: 14, z: 118, r: 4, leash: 3, prop: 'pot' },
  { id: 'g1', region: 'gear', x: 68, z: 51, r: 4, leash: 3, prop: 'cog' },
  { id: 'g2', region: 'gear', x: 80, z: 91, r: 3, leash: 3, prop: 'cog' },
  { id: 'g3', region: 'gear', x: 80, z: 51, r: 3, leash: 3, prop: 'cog' },
  { id: 'f1', region: 'frost', x: 72, z: 30, r: 4, leash: 3, prop: 'snow' },
  { id: 'f2', region: 'frost', x: 100, z: 8, r: 4, leash: 3, prop: 'snow' },   // remake A: nudged clear of Frost Pool's yard
  { id: 'f3', region: 'frost', x: 64, z: 12, r: 4, leash: 3, prop: 'snow' },
  { id: 'i1', region: 'ink', x: 90, z: 108, r: 4, leash: 3, prop: 'bucket' },
  { id: 'i2', region: 'ink', x: 115, z: 74, r: 4, leash: 3, prop: 'bucket' },
  { id: 'i3', region: 'ink', x: 119, z: 96, r: 4, leash: 3, prop: 'bucket' },
];
const spawns = (region, zone, kinds, extra = {}) => kinds.map((kind, i) => ({ id: `${region}-${zone.slice(1)}${i + 1}`, kind, zone, ...extra }));
export const ROBOT_SPAWNS = [
  /* chapter 1, Blossom Meadows: 5 Wobblebots and a Bitbot (any spell), 2 Tidybots and a Beep-Beep */
  ...spawns('meadows', 'm1', ['wobblebot', 'wobblebot', 'tidybot'], { any: true }),
  ...spawns('meadows', 'm2', ['wobblebot', 'bitbot', 'wobblebot', 'beepbeep'], { any: true }),
  ...spawns('meadows', 'm3', ['wobblebot', 'tidybot'], { any: true }),
  /* chapter 2, Gearwork Canyon: 3 Clunkbots, 2 Peekabots, a Chonkbot, a Wobblebot, a Tidybot */
  ...spawns('gear', 'g1', ['clunkbot', 'peekabot', 'wobblebot']),
  ...spawns('gear', 'g2', ['clunkbot', 'chonkbot', 'tidybot']),
  ...spawns('gear', 'g3', ['clunkbot', 'peekabot']),
  /* chapter 3, Frostpeak Falls: 3 Sparkbots, 2 Splitbots, 2 Bitbots, a Clunkbot, a Beep-Beep */
  ...spawns('frost', 'f1', ['sparkbot', 'splitbot', 'bitbot']),
  ...spawns('frost', 'f2', ['sparkbot', 'splitbot', 'clunkbot', 'beepbeep']),
  ...spawns('frost', 'f3', ['sparkbot', 'bitbot']),
  /* chapter 4, Inkwater Cove: 3 Frostbots, 2 Foambots, 2 Mixbots, a Chonkbot, a Wobblebot, a Tidybot */
  ...spawns('ink', 'i1', ['frostbot', 'foambot', 'mixbot', 'tidybot']),
  ...spawns('ink', 'i2', ['frostbot', 'foambot', 'chonkbot']),
  ...spawns('ink', 'i3', ['frostbot', 'mixbot', 'wobblebot']),
];
/* Robo-Daddy's arena: a flat yard west of Baddie Daddy's workshop (WORKSHOP, wave 2) */
export const ARENA = { x: 43.5, z: 79.5, r: 6 };
/* in the village square: Immortal Dash (staffs), and where Baddie and Baddie Daddy stand once they arrive */
export const DASH_SPOT = { x: 21.5, z: 58.5 };
export const BADDIE_SPOT = { x: 24.5, z: 72.2 };
export const DADDY_SPOT = { x: 28.5, z: 72.2 };

/* ---------- more-to-do M1: the three learning places, near the village (open once the bridge is fixed) ----------
   Each has a footprint (x0..z1, flat grass at top 6), a host who stands at (hx, hz) and a sign at (sx, sz) facing the path.
   element: the spell bank it asks from (fire = English, ice = Chinese, earth = Science); pays: the block a right first try gives. */
export const LEARN = [
  { id: 'story', name: 'Story Tent', subject: 'English', element: 'fire', pays: 'roof', host: 'kiki',
    x0: 42, x1: 48, z0: 49, z1: 55, hx: 40.8, hz: 52.5, sx: 40.8, sz: 50.1 },
  { id: 'pond', name: 'Lantern Pond', subject: 'Chinese', element: 'ice', pays: 'lantern', host: 'lily',
    x0: 42, x1: 48, z0: 59, z1: 65, hx: 40.8, hz: 62.5, sx: 40.8, sz: 60.1 },
  { id: 'bugs', name: 'Bug Garden', subject: 'Science', element: 'earth', pays: 'glass', host: 'mossy',
    x0: 4, x1: 10, z0: 58, z1: 64, hx: 11.8, hz: 61.5, sx: 11.8, sz: 59.1 },
];

/* ---------- more-to-do M3: the bigger island ----------
   The quest board stands on the square; friendly critters wander the new land east and south; paths join it all up. */
export const BOARD = { x: 31.2, z: 62.5, rot: -Math.PI / 2 };   // on the plaza's east edge, its face to the west (the plaza)
/* remake A: one critter spot in each story region (Button by the Beacon's foot, Pip by the farm, Dot on the cove sand,
   Shelly up on the highland); ids, names and looks are unchanged (pets.js keys on the ids) */
export const CRITTERS = [
  { id: 'bun', name: 'Button', look: 'toffee', x: 114.5, z: 52.5 },
  { id: 'pip', name: 'Pip', look: 'mango', x: 76.5, z: 106.5 },
  { id: 'dot', name: 'Dot', look: 'fizz', x: 100.5, z: 120.5 },
  { id: 'shelly', name: 'Shelly', look: 'pebble', x: 90.5, z: 26.5 },
  { id: 'twinkle', name: 'Twinkle', look: 'twinkle', x: 60.5, z: 100.5, egg: true },   // the Den Portal: hatches from the mystery egg (hidden until then)
];
/* tiled paths over the new land: [x0, z0, x1, z1] strips two wide (remake A: from regions.js, round the regions) */
export const PATHS = REGION_PATHS.map(p => p.cells.slice());
