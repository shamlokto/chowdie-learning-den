/* Den Island remake (Stream A): the regions in voxels. world.js's addMainland calls shapeRegion for every mainland column
   (heights), then dressRegions once the columns are filled (top blocks, the waterfall and river, the Beacon Hill stairs,
   paths, arches, lair yards, the ship, trees and decor). Pure apart from the world it writes; world.js passes its helpers
   in (h: { B, fbm, hash, SEA, H, N, rng, roundTree, palmTree }) so this module never imports world.js. */
import { REGIONS, regionAt, LAIRS, BEACON, PATHS, ARCHES, archCells } from './regions.js';
import { MESA, SQUARE, HEDGE, LEARN, VILLAGE, WORKSHOP, STRAIT } from './layout.js';
import { PLOTS } from './state.js';
import { DEEP, APRON } from './deep.js';
import { FARM } from './farm.js';
import { PIER } from './fishing.js';
import { RUMBLE } from './rumble.js';

const inRect = (x, z, r, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
/* Chebyshev distance from a cell to a box (0 inside) */
const boxDist = (x, z, r) => Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1, 0);

/* ---------- the shapes ---------- */
/* Beacon Hill: a top plateau (feet 13) inside HILL_TOP, then terraces two wide at 11, 9 and 7 (Chebyshev rings). */
export const HILL_TOP = { x0: 92, x1: 105, z0: 41, z1: 60 };
export const HILL_Y = [13, 11, 11, 9, 9, 7, 7];   // by ring: e 0 (top), 1..2, 3..4, 5..6
const hillE = (x, z) => boxDist(x, z, HILL_TOP);
/* stairs between terraces: a 2-wide step one block up from the lower terrace (west, then south, then east: a spiral) */
export const HILL_STAIRS = [
  { cells: [[87, 56], [87, 57]], h: 8 },     // ring 7 -> ring 9, straight on from the east road
  { cells: [[98, 63], [99, 63]], h: 10 },    // ring 9 -> ring 11, on the south face
  { cells: [[106, 50], [106, 51]], h: 12 },  // ring 11 -> the top, on the east face
];
/* the spiral's walking lanes (tiled): [x0, z0, x1, z1] */
export const HILL_LANES = [
  [86, 56, 89, 57], [88, 56, 89, 64], [88, 64, 99, 64], [98, 61, 107, 62], [106, 49, 107, 62], [104, 50, 105, 51],
];

/* Frostpeak Falls: the highland rises from the gear lands (feet 6 at z 44) to 12 by z 25, with a gentle wobble (never a
   step of more than one between neighbours, so a child walks up anywhere). The pool, the waterfall and the river cut it. */
export const POOL = { x0: 69, x1: 75, z0: 16, z1: 21 };
export const FALLS = { x0: 73, x1: 74, z: 15 };            // the waterfall's face: the row north of the pool
export const STREAM = { x0: 73, x1: 74, z0: 5, z1: 14 };   // the stream on the plateau that feeds it
export const RIVER = [{ x0: 73, x1: 75, z0: 22, z1: 28 }, { x0: 50, x1: 75, z0: 26, z1: 28 }];
export const inWater = (x, z) => inRect(x, z, POOL) || RIVER.some(r => inRect(x, z, r));
const BEACH_P = { x0: PLOTS.beach.x0 - 1, x1: PLOTS.beach.x0 + PLOTS.beach.w, z0: PLOTS.beach.z0 - 1, z1: PLOTS.beach.z0 + PLOTS.beach.d };
const DEEP_RING = { x0: DEEP.x0 - 1, x1: DEEP.x1 + 1, z0: DEEP.z0 - 1, z1: DEEP.z1 };

/* Inkwater Cove: Captain Inkblot's beached ship, south-east of Shipwreck Beach */
export const SHIP = { x0: 116, x1: 122, z0: 107, z1: 118 };
const RING = { x0: Math.floor(RUMBLE.x) - 10, x1: Math.floor(RUMBLE.x) + 10, z0: Math.floor(RUMBLE.z) - 8, z1: Math.floor(RUMBLE.z) + 9 };

/* columns that are part of a lair's flat yard (feet LAIRS[id].y), with a ring blend */
const LAIR_LIST = Object.values(LAIRS).filter(l => l.id !== 'beacon');

/* the height (feet) for a land column, from the base height h (6 or 7) and its distance d from the sea */
export function shapeHeight(x, z, h, d, fbm) {
  const reg = regionAt(x, z);
  let out = h;
  if (reg === 'frost' || (reg === 'beacon' && z <= 44)) {
    const base = 6 + Math.min(7, Math.max(0, (44 - z) / 2.8));
    out = Math.round(base + (fbm(x * 0.07, z * 0.07, 41) - 0.5) * 3);
    out = Math.max(6, Math.min(13, out));
    out = Math.min(out, 5 + Math.ceil(d * 0.8));                                  // slopes down to the sea
    out = Math.min(out, 6 + Math.floor(boxDist(x, z, BEACH_P) * 0.8));           // and to Falls Beach
    out = Math.min(out, 6 + Math.floor(Math.min(boxDist(x, z, DEEP_RING), boxDist(x, z, APRON)) * 0.8));   // and to the Deep Mine
  }
  const e = hillE(x, z);
  if (e < HILL_Y.length) out = Math.max(out, HILL_Y[e]);
  for (const s of HILL_STAIRS) if (s.cells.some(([a, b]) => a === x && b === z)) out = s.h;
  for (const l of LAIR_LIST) {
    const r = Math.hypot(x + 0.5 - l.x, z + 0.5 - l.z) - (l.r + 1);
    if (r <= 0) out = l.y; else if (r < 3 && l.y > 6) out = Math.max(out, Math.min(l.y, Math.round(l.y - r * 0.9)));
  }
  return out;
}

/* ---------- dressing (after the columns are filled) ---------- */
export function dressRegions(world, hm, kind, h) {
  const { B, fbm, hash, SEA, H, N } = h;
  const at = (x, z) => z * N + x;
  const top = (x, z) => hm[at(x, z)];
  const keep = (x, z) => inRect(x, z, SQUARE, 1) || inRect(x, z, HEDGE, 2) || inRect(x, z, MESA, 1) || inRect(x, z, BEACH_P, 1) || LEARN.some(l => inRect(x, z, l, 1))
    || inRect(x, z, FARM, 1) || inRect(x, z, { x0: PIER.x0, x1: PIER.x1, z0: PIER.z0 - 2, z1: PIER.z1 }, 2) || inRect(x, z, RING, 1) || inRect(x, z, APRON) || inRect(x, z, DEEP_RING)
    || inRect(x, z, { x0: PLOTS.meadow.x0, x1: PLOTS.meadow.x0 + PLOTS.meadow.w - 1, z0: PLOTS.meadow.z0, z1: PLOTS.meadow.z0 + PLOTS.meadow.d - 1 }, 1)
    || inRect(x, z, WORKSHOP, 2);
  const land = (x, z) => x >= 0 && z >= 0 && x < N && z < N && kind[at(x, z)] !== 0 && kind[at(x, z)] !== 3;

  /* 1. top blocks by region: snow on the high ground, canyon rock patches, sand and ink by the cove, the hill's walls */
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const k = kind[at(x, z)], t = top(x, z);
    if (k === 0 || t <= 1) continue;
    const reg = regionAt(x, z);
    if (k === 2) {   // the mesa: layered canyon rock under its grass (the cells stay exactly where they were)
      for (let y = 0; y < t - 1; y++) if (world.get(x, y, z) === B.STONE && y >= 5) world.set(x, y, z, (y % 3 === 1) ? B.STONE : B.ORANGEROCK);
      continue;
    }
    if (k !== 1 || keep(x, z)) continue;
    if (hillE(x, z) < HILL_Y.length) {   // Beacon Hill: cut-stone terrace walls
      for (let y = 6; y < t - 1; y++) world.set(x, y, z, B.CUTSTONE);
      continue;
    }
    if (reg === 'frost' || reg === 'beacon') {
      if (t >= 12) world.set(x, t - 1, z, B.SNOW);
      for (let y = Math.max(0, t - 3); y < t - 1; y++) world.set(x, y, z, y >= t - 2 ? B.DIRT : B.STONE);
    } else if (reg === 'gear') {
      if (fbm(x * 0.16, z * 0.16, 51) > 0.63) world.set(x, t - 1, z, B.ORANGEROCK);
    } else if (reg === 'ink') {
      const edge = Math.min(N - 1 - x, N - 1 - z);
      if (edge < 12 || fbm(x * 0.09, z * 0.09, 57) > 0.56) {
        world.set(x, t - 1, z, B.SAND); world.set(x, t - 2, z, B.SAND);
        if (fbm(x * 0.45, z * 0.45, 61) > 0.74 && hash(x, z, 63) < 0.8) world.set(x, t - 1, z, B.INK);
      }
    }
  }

  /* 2. the pool, the river (cut down to the sea plane) and the waterfall with its stream */
  const cut = (x, z) => { for (let y = SEA - 1; y < H; y++) world.set(x, y, z, 0); world.set(x, SEA - 2, z, B.SAND); hm[at(x, z)] = SEA - 1; kind[at(x, z)] = 3; };
  for (const r of [POOL, ...RIVER]) for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (kind[at(x, z)] !== 0) cut(x, z);
  for (let x = FALLS.x0; x <= FALLS.x1; x++) {
    const t = top(x, FALLS.z);
    for (let y = SEA - 1; y < t; y++) world.set(x, y, FALLS.z, B.WATERFALL);
    for (let z = STREAM.z0; z <= STREAM.z1; z++) { const s = top(x, z); if (s > 7) { world.set(x, s - 1, z, B.WATERFALL); world.set(x, s - 2, z, B.WATERFALL); } }
  }

  /* 3. lair yards: a flat floor and a ring of cut stone at the edge (it glows once the lair opens: applyLairRings) */
  for (const l of Object.values(LAIRS)) {
    for (let z = Math.floor(l.z - l.r - 1); z <= l.z + l.r + 1; z++) for (let x = Math.floor(l.x - l.r - 1); x <= l.x + l.r + 1; x++) {
      if (x < 0 || z < 0 || x >= N || z >= N) continue;
      const d = Math.hypot(x + 0.5 - l.x, z + 0.5 - l.z);
      if (d > l.r + 1) continue;
      for (let y = l.y; y < H; y++) if (world.get(x, y, z) !== 0 && !(l.id === 'beacon' && inRect(x, z, BEACON))) world.set(x, y, z, 0);
      if (lairRingCell(l, x, z)) world.set(x, l.y - 1, z, B.CUTSTONE);
      else if (l.id === 'frost') world.set(x, l.y - 1, z, B.SNOW);
      else if (l.id === 'ink' || l.id === 'meadows') world.set(x, l.y - 1, z, l.id === 'ink' ? B.SAND : B.GRASS);
    }
  }

  /* 4. paths: tiles on the top block, following the ground (never in the kept places or the water) */
  const tile = (x, z) => {
    if (x < 0 || z < 0 || x >= N || z >= N || !land(x, z) || inWater(x, z)) return;
    if (inRect(x, z, MESA) || LEARN.some(l => inRect(x, z, l)) || inRect(x, z, FARM) || inRect(x, z, RING) || inRect(x, z, BEACH_P)) return;
    if (inRect(x, z, { x0: PLOTS.meadow.x0, x1: PLOTS.meadow.x0 + PLOTS.meadow.w - 1, z0: PLOTS.meadow.z0, z1: PLOTS.meadow.z0 + PLOTS.meadow.d - 1 })) return;
    const t = topAt(world, x, z, H); if (t <= SEA + 1) return;
    const b = world.get(x, t - 1, z);
    if (b === B.GRASS || b === B.SAND || b === B.SNOW || b === B.ORANGEROCK || b === B.INK || b === B.DIRT || b === B.CUTSTONE) world.set(x, t - 1, z, B.TILE);
  };
  for (const p of PATHS) { const [x0, z0, x1, z1] = p.cells; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) tile(x, z); }
  for (const [x0, z0, x1, z1] of HILL_LANES) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) tile(x, z);
  for (const s of HILL_STAIRS) for (const [x, z] of s.cells) world.set(x, s.h - 1, z, B.CUTSTONE);

  /* 5. region arches: log posts and a banner beam in the region's colour */
  const BANNER = { meadows: B.BAN_PINK, gear: B.BAN_ORANGE, frost: B.BAN_BLUE, ink: B.BAN_PURPLE, beacon: B.BAN_GOLD };
  for (const a of ARCHES) {
    const c = archCells(a, archGround(world, a, H));
    for (const [x, y, z] of c.posts) world.set(x, y, z, B.LOG);
    for (const [x, y, z] of c.beam) world.set(x, y, z, BANNER[a.region] || B.BAN_GOLD);
  }

  /* 6. Captain Inkblot's beached ship: a plank hull on the sand, a mast, a white sail and a purple flag */
  {
    const S = SHIP, mx = (S.x0 + S.x1) >> 1;
    for (let z = S.z0; z <= S.z1; z++) {
      const taper = Math.max(0, Math.max(S.z0 + 2 - z, z - (S.z1 - 2)));
      for (let y = 6; y <= 9; y++) {
        const half = Math.max(0, Math.min(3, y - 5) - taper);
        for (let x = mx - half; x <= mx + half; x++) {
          const shell = x === mx - half || x === mx + half || y === 6 || z === S.z0 || z === S.z1 || taper > 0;
          if (y === 9 || shell) world.set(x, y, z, y === 9 ? B.PLANKS : (y === 8 ? B.BAN_PURPLE : B.PLANKS));
          else world.set(x, y, z, 0);
        }
      }
    }
    for (let y = 10; y <= 17; y++) world.set(mx, y, (S.z0 + S.z1) >> 1, B.LOG);
    for (let y = 12; y <= 16; y++) for (let x = mx - 2; x <= mx + 2; x++) world.set(x, y, ((S.z0 + S.z1) >> 1) + 1, B.WHITE);
    world.set(mx, 18, (S.z0 + S.z1) >> 1, B.BAN_PURPLE); world.set(mx + 1, 18, (S.z0 + S.z1) >> 1, B.BAN_PURPLE);
    for (let x = mx - 1; x <= mx + 1; x++) for (let y = 10; y <= 11; y++) world.set(x, y, S.z1 - 2, B.PLANKS);   // a little cabin at the stern
    world.set(mx, 11, S.z1 - 2, B.GLASS);
  }

  /* 7. Gearwork Canyon: two big cogs set in the mesa's north face, and three chimneys on its top */
  for (const [cx, cy] of [[60, 8], [76, 8]]) {
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const r = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      const tooth = r > 2.4 && r <= 3.4 && Math.cos(ang * 4) > 0.3;
      if ((r > 1.1 && r <= 2.5) || tooth || r < 0.5) world.set(cx + dx, cy + dy, MESA.z0, B.COG);
    }
  }
  for (const [x, z] of [[57, 62], [79, 61], [80, 83]]) {
    const t = topAt(world, x, z, H);
    for (let y = t; y < t + 3; y++) world.set(x, y, z, y === t + 2 ? B.COG : B.BRICK);
  }

  /* 8. Blossom Meadows: little flower beds beside the meadow road */
  for (const [x0, z0] of [[39, 92], [39, 100], [24, 100], [46, 114], [12, 104]]) for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 3; dx++) {
    const x = x0 + dx, z = z0 + dz;
    if (!land(x, z) || keep(x, z) || top(x, z) !== 6 || world.get(x, 6, z) || treeBlocked(x, z)) continue;
    world.set(x, 6, z, B.FLOWER);
  }
}

/* the ground (feet) under an arch's middle */
function archGround(world, a, H) {
  const s = a.axis === 'z' ? [a.x, a.z] : [a.x, a.z];
  return topAt(world, s[0], s[1], H);
}
/* the top of a column ignoring nothing (the first empty cell above the highest solid one) */
export function topAt(world, x, z, H = 28) { for (let y = H - 1; y >= 0; y--) if (world.get(x, y, z)) return y + 1; return 0; }

/* is (x, z) a cell of lair l's ring (the yard's edge)? */
export function lairRingCell(l, x, z) {
  const d = Math.hypot(x + 0.5 - l.x, z + 0.5 - l.z);
  return d > l.r - 0.5 && d <= l.r + 0.5;
}
export function lairRingCells(l) {
  const out = [];
  for (let z = Math.floor(l.z - l.r - 1); z <= l.z + l.r + 1; z++) for (let x = Math.floor(l.x - l.r - 1); x <= l.x + l.r + 1; x++) if (lairRingCell(l, x, z)) out.push([x, l.y - 1, z]);
  return out;
}

/* ---------- trees and decor by region ---------- */
export function treeKind(world, x, z, B, H) {
  const reg = regionAt(x, z), t = topAt(world, x, z, H), b = world.get(x, t - 1, z);
  if (b === B.SAND || b === B.INK) return reg === 'ink' || reg === 'meadows' ? 'palm' : null;
  if (b !== B.GRASS && b !== B.SNOW) return null;
  if (reg === 'frost') return 'pine';
  if (reg === 'meadows') return 'blossom';
  if (reg === 'beacon' && hillE(x, z) < HILL_Y.length) return null;
  return 'round';
}
/* is a column clear for a tree? (paths, arches, lairs, the water, the hill, the ship, the kept places) */
export function treeBlocked(x, z) {
  if (PATHS.some(p => { const [a, b, c, e] = p.cells; return x >= a - 2 && x <= c + 2 && z >= b - 2 && z <= e + 2; })) return true;
  if (ARCHES.some(a => Math.abs(a.x - x) <= 3 && Math.abs(a.z - z) <= 3)) return true;
  if (Object.values(LAIRS).some(l => Math.hypot(x + 0.5 - l.x, z + 0.5 - l.z) < l.r + 3)) return true;
  if (POOL && (inRect(x, z, POOL, 3) || RIVER.some(r => inRect(x, z, r, 2)) || inRect(x, z, STREAM, 2) || inRect(x, z, SHIP, 3))) return true;
  if (hillE(x, z) < HILL_Y.length + 1) return true;
  if (inRect(x, z, FARM, 2) || inRect(x, z, RING, 2) || inRect(x, z, BEACH_P, 2) || inRect(x, z, APRON, 1) || inRect(x, z, DEEP_RING, 1)) return true;
  return false;
}
/* a decor sprite (0 tuft, 1 red flower, 2 white flower, 3 fern) for a grass column, or -1; v is a 0..1 hash */
export function decorKind(x, z, v) {
  const reg = regionAt(x, z);
  if (reg === 'meadows') return v < 0.1 ? 0 : v < 0.17 ? 1 : v < 0.25 ? 2 : v < 0.27 ? 3 : -1;
  if (reg === 'gear') return v < 0.08 ? 0 : v < 0.12 ? 3 : -1;
  if (reg === 'frost') return v < 0.07 ? 0 : v < 0.13 ? 3 : -1;
  if (reg === 'ink') return v < 0.1 ? 0 : v < 0.12 ? 1 : -1;
  return v < 0.12 ? 0 : v < 0.16 ? 1 : v < 0.18 ? 2 : v < 0.21 ? 3 : -1;
}
export { STRAIT, VILLAGE, REGIONS };
