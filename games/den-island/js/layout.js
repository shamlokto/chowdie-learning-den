// Den Island 2 map layout: pure constants (no three.js, no DOM). The home island (Den Island 1) keeps its exact
// coordinates inside HOME x HOME; the mainland grows east and south of it across a strait. Tests read these constants.

export const N = 96;          // the whole map is N x N columns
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
};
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

export const VILLAGERS = [
  { id: 'mommy', name: 'Mommy', role: 'shop', x: 22.5, z: 66.5 },
  { id: 'flame', name: 'Flame', role: 'trader', x: 29.5, z: 66.5 },
  { id: 'pebble', name: 'Pebble', role: 'gate', x: 20.5, z: 80.5 },
  { id: 'mango', name: 'Mango', role: 'repair', x: 17.5, z: 50.2 },
  { id: 'toffee', name: 'Toffee', role: 'repair', x: 35.5, z: 58.8 },
];

/* chunks whose nearest point is further than CULL_FAR from the camera are hidden; the fog ends before that, so nothing pops */
export const CULL_FAR = 52;
export const FOG = { near: 32, far: 52 };
