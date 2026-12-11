// Den Island world: voxel island generation + chunk meshing (visible faces only, baked AO).
import * as THREE from '../vendor/three.module.min.js';
import { rng } from './blocks.js';
import { PLOT, PLOTS } from './state.js';
import { N, HOME, BRIDGE, STRAIT, SQUARE, HOUSES, STALLS, LOOKOUT, HEDGE, GATE, MESA, CANYON, BOULDER, VILLAGE, CHEST, MINE_INSIDE, MINE, MINE_ROOMS, MINE_LEDGE, WORKSHOP, ARENA, LEARN, PATHS } from './layout.js';
import { ROBOT_ZONES } from './layout.js';
import { LAIRS } from './regions.js';   // remake D
import { mineCells, isDug } from './mine.js';
import { DEEP_B, DEEP_FACE_TEX, DEEP_BLOCK_ID, SEE_THROUGH, TEX_OPTS } from './deepvox.js';
import { addDeepHill, inDeepGround } from './deepworld.js';
import { shapeHeight, dressRegions, treeKind, treeBlocked, decorKind } from './regionworld.js';   // remake A: the regions
import { REMAKE_TEX_OPTS } from './remaketex.js';

export { N };
export const H = 28, SEA = 4, WATER_Y = SEA + 0.62, CHUNK = 16;

export const B = {
  AIR: 0, GRASS: 1, DIRT: 2, SAND: 3, STONE: 4, LOG: 5, LEAVES: 6, PLANKS: 7,
  PALM: 8, FROND: 9, TRACK: 10, AWNING: 11, STAR: 12, TILE: 13, PAD: 14,
  BRICK: 15, GLASS: 16, ROOF: 17, LANTERN: 18, FLOWER: 19, CUTSTONE: 20,
  HARDROCK: 21, GATE: 22, HEDGE: 23,
  SUNSTONE: 24, MOONGEM: 25,
  MINEROCK: 26, TOUGHROCK: 27, DEEPROCK: 28, SUNORE: 29, MOONORE: 30, MINEFLOOR: 31,
  RED: 32, BLUE: 33, YELLOW: 34, WHITE: 35,
  LAND: 36, LANDFILL: 37,
  /* remake A: the region blocks (append only) */
  SNOW: 38, BLOSSOM: 39, INK: 40, ORANGEROCK: 41, GLOW: 42, WATERFALL: 43, COG: 44,
  BAN_PINK: 45, BAN_ORANGE: 46, BAN_BLUE: 47, BAN_PURPLE: 48, BAN_GOLD: 49,
};
Object.assign(B, DEEP_B);   // the Deep Mine (deepvox.js: ids from 60)
/* mine.js KINDS -> voxel id */
export const MINE_BLOCK = { rock: B.MINEROCK, tough: B.TOUGHROCK, deep: B.DEEPROCK, sun: B.SUNORE, moon: B.MOONORE };
/* state.js BLOCK_TYPES -> voxel id */
export const BLOCK_ID = { brick: B.BRICK, glass: B.GLASS, roof: B.ROOF, plank: B.PLANKS, stone: B.CUTSTONE, lantern: B.LANTERN, flower: B.FLOWER, star: B.STAR, sunstone: B.SUNSTONE, moongem: B.MOONGEM, red: B.RED, blue: B.BLUE, yellow: B.YELLOW, white: B.WHITE, land: B.LAND };

// [top, side, bottom] texture names per block
const FACE_TEX = {
  [B.GRASS]: ['grassTop', 'grassSide', 'dirt'],
  [B.DIRT]: ['dirt', 'dirt', 'dirt'],
  [B.SAND]: ['sand', 'sand', 'sand'],
  [B.STONE]: ['stone', 'stone', 'stone'],
  [B.LOG]: ['logTop', 'logSide', 'logTop'],
  [B.LEAVES]: ['leaves', 'leaves', 'leaves'],
  [B.PLANKS]: ['planks', 'planks', 'planks'],
  [B.PALM]: ['logTop', 'palmSide', 'logTop'],
  [B.FROND]: ['frond', 'frond', 'frond'],
  [B.TRACK]: ['track', 'stone', 'stone'],
  [B.AWNING]: ['awning', 'awning', 'awning'],
  [B.STAR]: ['star', 'star', 'star'],
  [B.TILE]: ['tile', 'dirt', 'dirt'],
  [B.PAD]: ['pad', 'track', 'track'],
  [B.BRICK]: ['brick', 'brick', 'brick'],
  [B.GLASS]: ['glass', 'glass', 'glass'],
  [B.ROOF]: ['roof', 'roof', 'roof'],
  [B.LANTERN]: ['lantern', 'lantern', 'lantern'],
  [B.FLOWER]: ['flower', 'flower', 'flower'],
  [B.CUTSTONE]: ['cutStone', 'cutStone', 'cutStone'],
  [B.HARDROCK]: ['hardRock', 'hardRock', 'hardRock'],
  [B.GATE]: ['gate', 'gate', 'gate'],
  [B.HEDGE]: ['hedge', 'hedge', 'hedge'],
  [B.SUNSTONE]: ['sunstone', 'sunstone', 'sunstone'],
  [B.MOONGEM]: ['moongem', 'moongem', 'moongem'],
  [B.MINEROCK]: ['mineRock', 'mineRock', 'mineRock'],
  [B.TOUGHROCK]: ['toughRock', 'toughRock', 'toughRock'],
  [B.DEEPROCK]: ['deepRock', 'deepRock', 'deepRock'],
  [B.SUNORE]: ['sunOre', 'sunOre', 'sunOre'],
  [B.MOONORE]: ['moonOre', 'moonOre', 'moonOre'],
  [B.MINEFLOOR]: ['mineFloor', 'mineFloor', 'mineFloor'],
  [B.RED]: ['paintRed', 'paintRed', 'paintRed'], [B.BLUE]: ['paintBlue', 'paintBlue', 'paintBlue'],
  [B.YELLOW]: ['paintYellow', 'paintYellow', 'paintYellow'], [B.WHITE]: ['paintWhite', 'paintWhite', 'paintWhite'],
  [B.LAND]: ['landTop', 'grassSide', 'dirt'], [B.LANDFILL]: ['dirt', 'dirt', 'dirt'],
  [B.SNOW]: ['snow', 'snowSide', 'dirt'], [B.BLOSSOM]: ['blossom', 'blossom', 'blossom'], [B.INK]: ['ink', 'sand', 'sand'],
  [B.ORANGEROCK]: ['orangeRock', 'orangeRock', 'orangeRock'], [B.GLOW]: ['glow', 'glow', 'glow'], [B.WATERFALL]: ['waterfall', 'waterfall', 'waterfall'],
  [B.COG]: ['cog', 'cog', 'cog'], [B.BAN_PINK]: ['banPink', 'banPink', 'banPink'], [B.BAN_ORANGE]: ['banOrange', 'banOrange', 'banOrange'],
  [B.BAN_BLUE]: ['banBlue', 'banBlue', 'banBlue'], [B.BAN_PURPLE]: ['banPurple', 'banPurple', 'banPurple'], [B.BAN_GOLD]: ['banGold', 'banGold', 'banGold'],
};
Object.assign(FACE_TEX, DEEP_FACE_TEX); Object.assign(BLOCK_ID, DEEP_BLOCK_ID);
/* see-through voxels (deepvox.js) hide no neighbour's face. CUT: the Deep Mine's cutaway: inside x0..x1, z0..z1 every voxel
   at y >= CUT.y is left out of the mesh (and hides nothing), so the hero underground is always seen from above. */
const SEE = new Uint8Array(256); for (const v of SEE_THROUGH) SEE[v] = 1;
export const CUT = { x0: 0, x1: -1, z0: 0, z1: -1, y: 99 };
const cutAt = (x, y, z) => y >= CUT.y && x >= CUT.x0 && x <= CUT.x1 && z >= CUT.z0 && z <= CUT.z1;

export class World {
  constructor() { this.blocks = new Uint8Array(N * H * N); }
  inside(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < N && y < H && z < N; }
  get(x, y, z) { return this.inside(x, y, z) ? this.blocks[(y * N + z) * N + x] : 0; }
  set(x, y, z, v) { if (this.inside(x, y, z)) this.blocks[(y * N + z) * N + x] = v; }
  top(x, z) { for (let y = H - 1; y >= 0; y--) if (this.get(x, y, z)) return y + 1; return 0; }
}

// ---------- noise ----------
function hash(x, z, s) {
  let h = (x * 374761393 + z * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z, s) => vnoise(x, z, s) * 0.6 + vnoise(x * 2, z * 2, s + 7) * 0.3 + vnoise(x * 4, z * 4, s + 13) * 0.1;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- generation ----------
export function generate(world) {
  const hm = new Int16Array(N * N), dist = new Float32Array(N * N);
  const reserved = new Uint8Array(N * N);
  const at = (x, z) => z * N + x;

  // ---- the home island (Den Island 1): every loop stays inside HOME, so it is generated exactly as before ----
  for (let z = 0; z < HOME; z++) for (let x = 0; x < HOME; x++) {
    const dx = (x + 0.5 - 24) / 21.5, dz = (z + 0.5 - 24) / 21.5;
    let d = Math.hypot(dx, dz) + (fbm(x * 0.09, z * 0.09, 3) - 0.5) * 0.3;
    dist[at(x, z)] = d;
    let h;
    if (d >= 1) h = Math.max(1, Math.round(SEA - 1 - (d - 1) * 9));
    else if (d > 0.94) h = SEA;
    else {
      const t = smooth(0, 0.42, 0.94 - d);
      const hill = fbm(x / 10, z / 10, 11);
      h = SEA + 1 + Math.round(t * (0.4 + hill * hill * 6.5));
      h += Math.round(5.5 * t * Math.exp(-((x - 11) ** 2 + (z - 10) ** 2) / 34)); // a lookout hill in the north-west
    }
    hm[at(x, z)] = h;
  }

  const land = (x, z) => dist[at(x, z)] < 0.94;
  const flatten = (cx, cz, r, blend, target, rect = null) => {
    for (let z = 0; z < HOME; z++) for (let x = 0; x < HOME; x++) {
      if (!land(x, z)) continue;
      const e = rect ? Math.max(Math.abs(x + 0.5 - cx) - rect[0], Math.abs(z + 0.5 - cz) - rect[1], 0) : Math.max(0, Math.hypot(x + 0.5 - cx, z + 0.5 - cz) - r);
      if (e <= 0) hm[at(x, z)] = target;
      else if (e < blend) hm[at(x, z)] = Math.round(target + (hm[at(x, z)] - target) * smooth(0, 1, e / blend));
    }
  };
  const reserve = (x0, z0, x1, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x >= 0 && z >= 0 && x < N && z < N) reserved[at(x, z)] = 1; };

  // landmarks. The child's plot (PLOT, state.js) is clean flat grass with a fence ring one block outside it;
  // the start and the sample question stay out of it: the start is south of the fence, the question west of it.
  const plot = { x0: PLOT.x0, z0: PLOT.z0, x1: PLOT.x0 + PLOT.w - 1, z1: PLOT.z0 + PLOT.d - 1 };
  const start = { x: 24.5, z: 40.5 };
  const quiz = { x: 12, z: 34 };   // more-to-do M2: two blocks west, clear of the bigger plot's fence
  const signpost = { x: 28.5, z: 40.5 };
  const plotSign = { x: plot.x0 + PLOT.w / 2 + 1.8, z: plot.z1 + 1.75 };
  const stall = { x0: 9, x1: 13, z0: 23, z1: 27 };
  const track = { x0: 31, x1: 40, z0: 31, z1: 38 };
  flatten(24.5, 33.5, 5, 4, 6);
  flatten(12.5, 25.5, 5.5, 3, 6);
  flatten((track.x0 + track.x1 + 1) / 2, (track.z0 + track.z1 + 1) / 2, 0, 3, 6, [(track.x1 - track.x0 + 1) / 2 + 1, (track.z1 - track.z0 + 1) / 2 + 1]);
  const rect = (x0, z0, x1, z1, blend) => flatten((x0 + x1 + 1) / 2, (z0 + z1 + 1) / 2, 0, blend, PLOT.y0, [(x1 - x0 + 1) / 2, (z1 - z0 + 1) / 2]);
  rect(plot.x0 - 1, plot.z0 - 1, plot.x1 + 1, plot.z1 + 1, 2);  // the plot and its fence ring
  rect(17, plot.z1 + 1, 31, 42, 2);                            // the start, south of the plot
  rect(9, 30, 16, 38, 2);                                      // the sample question, west of the plot
  reserve(17, 23, 31, 47); reserve(6, 20, 19, 31); reserve(8, 29, 20, 44); reserve(track.x0 - 2, track.z0 - 2, track.x1 + 2, track.z1 + 2);  // (8..20, 29..44): no trees around the sample question

  // river: from a spring pond at the foot of the hill to the east coast
  const riverZ = x => 14 + Math.round(1.6 * Math.sin(x * 0.21 + 0.4));
  const riverCells = [];
  const bridgeX = 33;
  for (let x = 17; x < HOME; x++) {
    const zc = riverZ(x);
    for (let z = zc - 5; z <= zc + 6; z++) {
      if (z < 0 || z >= HOME || !land(x, z)) continue;
      const i = at(x, z);
      if (z >= zc - 1 && z <= zc + 2) { hm[i] = SEA - 1; riverCells.push([x, z]); }
      else {
        const flat = Math.abs(x - bridgeX) <= 6;   // a level bank each side of the bridge: the River's planks sit here
        hm[i] = flat ? 6 : Math.max(SEA + 1, Math.min(hm[i], z < zc ? 7 : 6));
      }
    }
    reserve(x, zc - 4, x, zc + 5);
    if (Math.abs(x - bridgeX) <= 8) reserve(x, zc - 9, x, zc + 10);   // no trees where the River's planks lie
  }
  for (let z = 9; z < 20; z++) for (let x = 14; x < 22; x++) {
    const e = Math.hypot((x + 0.5 - 18.5) / 3.2, (z + 0.5 - riverZ(18) - 0.5) / 2.6);
    if (e < 1) { hm[at(x, z)] = SEA - 1; reserve(x - 1, z - 1, x + 1, z + 1); }
  }

  // fill columns
  for (let z = 0; z < HOME; z++) for (let x = 0; x < HOME; x++) {
    const h = hm[at(x, z)], d = dist[at(x, z)];
    const sandy = h <= SEA || (h <= SEA + 1 && d > 0.74) || (h <= SEA + 1 && d > 0.6 && fbm(x * 0.3, z * 0.3, 5) > 0.55);
    const rocky = h >= 11 && fbm(x * 0.35, z * 0.35, 9) > 0.55;
    for (let y = 0; y < h; y++) {
      let b;
      if (y === h - 1) b = sandy ? B.SAND : rocky ? B.STONE : B.GRASS;
      else if (y >= h - 3) b = sandy ? B.SAND : B.DIRT;
      else b = B.STONE;
      world.set(x, y, z, b);
    }
  }
  // river bed is sand, banks right next to water get a sandy lip
  for (const [x, z] of riverCells) world.set(x, SEA - 2, z, B.SAND);

  // hawker stall: tiled floor, posts, counter, awning
  for (let z = 21; z <= 29; z++) for (let x = 8; x <= 17; x++) world.set(x, 5, z, B.TILE);
  for (const [x, z] of [[stall.x0, stall.z0], [stall.x0, stall.z1], [stall.x1 - 1, stall.z0], [stall.x1 - 1, stall.z1]])
    for (let y = 6; y <= 8; y++) world.set(x, y, z, B.LOG);
  for (let z = stall.z0 + 1; z < stall.z1; z++) { world.set(stall.x1 - 1, 6, z, B.PLANKS); world.set(stall.x0, 6, z, B.PLANKS); }
  for (let z = stall.z0 - 1; z <= stall.z1 + 1; z++) for (let x = stall.x0 - 1; x <= stall.x1 + 1; x++) world.set(x, 9, z, B.AWNING);
  for (let z = stall.z0; z <= stall.z1; z++) for (let x = stall.x0; x <= stall.x1 - 1; x++) world.set(x, 10, z, B.AWNING);
  for (let z = stall.z0 + 1; z <= stall.z1 - 1; z++) world.set(stall.x0 + 1, 11, z, B.AWNING);

  // robot track: a tiled loop with a charging pad in the middle
  const loop = [];
  for (let z = track.z0; z <= track.z1; z++) for (let x = track.x0; x <= track.x1; x++) {
    if (x === track.x0 || x === track.x1 || z === track.z0 || z === track.z1) world.set(x, 5, z, B.TRACK);
  }
  const midX = (track.x0 + track.x1) >> 1, midZ = (track.z0 + track.z1) >> 1;
  for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) world.set(midX + dx, 5, midZ + dz, B.PAD);
  loop.push([track.x0 + 0.5, track.z0 + 0.5], [track.x1 + 0.5, track.z0 + 0.5], [track.x1 + 0.5, track.z1 + 0.5], [track.x0 + 0.5, track.z1 + 0.5]);

  // bridge stubs: one plank row reaches out from each bank, leaving a 2-block gap
  const zc = riverZ(bridgeX);
  for (let x = bridgeX - 1; x <= bridgeX + 1; x++) {
    world.set(x, 5, zc - 1, B.PLANKS);
    world.set(x, 5, zc + 2, B.PLANKS);
  }
  for (const x of [bridgeX - 1, bridgeX + 1]) for (const z of [zc - 1, zc + 2]) { world.set(x, 3, z, B.LOG); world.set(x, 4, z, B.LOG); world.set(x, 6, z, B.LOG); }

  // trees
  const r = rng(2024);
  const trees = [];
  const okTree = (x, z) => x > 2 && z > 2 && x < HOME - 3 && z < HOME - 3 && !reserved[at(x, z)] && hm[at(x, z)] >= SEA + 1 && trees.every(t => Math.hypot(t[0] - x, t[1] - z) > 3.6);
  for (let i = 0; i < 900 && trees.length < 24; i++) {
    const x = (r() * HOME) | 0, z = (r() * HOME) | 0;
    if (!okTree(x, z)) continue;
    const d = dist[at(x, z)], y0 = hm[at(x, z)];
    const palm = d > 0.62 || world.get(x, y0 - 1, z) === B.SAND;
    if (palm) palmTree(world, x, y0, z, r); else roundTree(world, x, y0, z, r);
    trees.push([x, z]); reserve(x, z, x, z);
  }

  // decorations (cross quads): tufts, hibiscus, frangipani, ferns
  const decor = [];
  for (let z = 1; z < HOME - 1; z++) for (let x = 1; x < HOME - 1; x++) {
    const y = world.top(x, z);
    if (world.get(x, y - 1, z) !== B.GRASS) continue;
    if (x >= plot.x0 - 1 && x <= plot.x1 + 1 && z >= plot.z0 - 1 && z <= plot.z1 + 1) continue;  // keep the plot clean
    if (Math.abs(x - bridgeX) <= 7 && Math.abs(z - zc) <= 8) continue;                           // keep the river banks clear for the River
    const v = hash(x, z, 99);
    if (v < 0.2) decor.push([x, y, z, 0]);
    else if (v < 0.25) decor.push([x, y, z, 1]);
    else if (v < 0.28) decor.push([x, y, z, 2]);
    else if (v < 0.33) decor.push([x, y, z, 3]);
  }

  // ---- Den Island 2: the mainland, east and south across the strait ----
  const main = addMainland(world, hm);
  decor.push(...main.decor);
  addMine(world);
  addDeepHill(world, B);   // the Deep Mine's hill, lift, forge and bench (deepworld.js)
  for (let i = decor.length - 1; i >= 0; i--) if (inDeepGround(decor[i][0], decor[i][2])) decor.splice(i, 1);

  return { start, quiz, signpost, plot, plotSign, stall, track, loop, bridge: { x: bridgeX, z: zc }, decor, hm, ...main.info };
}

/* The mainland: everything outside the home island's HOME x (strait) box. A sea ring keeps it apart from the home island;
   the only way across is the broken bridge (BRIDGE, a ghost site). The village square is flat at top 6; the garden lookout
   sits in a hedge ring with a gate; the hills are a sheer mesa with the mine's hollow inside, reached only through a canyon
   the hard-rock boulder blocks. Sea columns here get no voxels (the seabed plane shows instead), except a shallow shelf. */
function addMainland(world, hm) {
  const at = (x, z) => z * N + x;
  const isMain = (x, z) => !(x < HOME && z < STRAIT.mainlandZ);
  const inRect = (x, z, r, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
  const flatAreas = [
    { ...SQUARE },
    { x0: HEDGE.x0 - 2, x1: HEDGE.x1 + 3, z0: HEDGE.z0 - 2, z1: HEDGE.z1 + 2 },
    { x0: 48, x1: MESA.x0 - 1, z0: 60, z1: 72 },                     // the approach to the boulder
    { x0: WORKSHOP.x0 - 2, x1: WORKSHOP.x1 + 2, z0: WORKSHOP.z0 - 2, z1: WORKSHOP.z1 + 2 },   // Baddie Daddy's workshop
    { x0: Math.floor(ARENA.x - ARENA.r - 1), x1: Math.ceil(ARENA.x + ARENA.r + 1), z0: Math.floor(ARENA.z - ARENA.r - 1), z1: Math.ceil(ARENA.z + ARENA.r + 1) },   // wave 3: Robo-Daddy's arena
    ...LEARN.map(l => ({ x0: l.x0 - 2, x1: l.x1 + 1, z0: l.z0 - 1, z1: l.z1 + 1 })),   // more-to-do M1: the learning places
    { x0: PLOTS.meadow.x0 - 1, x1: PLOTS.meadow.x0 + PLOTS.meadow.w, z0: PLOTS.meadow.z0 - 1, z1: PLOTS.meadow.z0 + PLOTS.meadow.d },   // M2: the meadow plot
  ];
  const beachP = { x0: PLOTS.beach.x0 - 1, x1: PLOTS.beach.x0 + PLOTS.beach.w, z0: PLOTS.beach.z0 - 1, z1: PLOTS.beach.z0 + PLOTS.beach.d };
  const kind = new Uint8Array(N * N);   // 0 sea, 1 land, 2 mesa, 3 beach
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    if (!isMain(x, z)) continue;
    const nearBridge = x >= 18 && x <= 32;
    const wobS = nearBridge ? 0 : Math.round(fbm(x * 0.15, 3.3, 21) * 3);
    const wobE = Math.round(fbm(7.7, z * 0.15, 23) * 3);
    const inner = Math.max(z - (STRAIT.mainlandZ + wobS), x - (52 + wobE));
    const outer = Math.min(x, z, N - 1 - x, N - 1 - z) - 2 - Math.round(fbm(x * 0.2, z * 0.2, 25) * 3);
    const d = Math.min(inner, outer);
    let h;
    if (d < 0) h = 0;
    else if (d === 0 || (outer <= 2 && outer < inner && (x > 92 || z > 90))) { h = SEA + 1; kind[at(x, z)] = 3; }   // M3: a wider beach on the new coast
    else { h = fbm(x * 0.08, z * 0.08, 27) > 0.6 ? 7 : 6; kind[at(x, z)] = 1; }   // mostly flat: few side faces to draw
    if (kind[at(x, z)] === 1) h = shapeHeight(x, z, h, d, fbm);   // remake A: the highland, Beacon Hill and the lair yards
    if (flatAreas.some(r => inRect(x, z, r))) { h = 6; kind[at(x, z)] = 1; }
    if (inRect(x, z, beachP)) { h = 6; kind[at(x, z)] = 3; }   // M2: the beach plot: flat sand at ground level
    if (inRect(x, z, MESA)) {
      const corner = (x - MESA.x0 < 2 || MESA.x1 - x < 2) && (z - MESA.z0 < 2 || MESA.z1 - z < 2);
      if (!corner) { h = MESA.top + Math.round(fbm(x * 0.2, z * 0.2, 29) * 2); kind[at(x, z)] = 2; }
    }
    if (inRect(x, z, MINE)) { h = inRect(x, z, MINE_LEDGE, 1) ? MINE.rimTop + 1 : MINE.rimTop; kind[at(x, z)] = 2; }   // the quarry's rim
    if (MINE_ROOMS.some(r => inRect(x, z, r)) || inRect(x, z, CANYON)) { h = 6; kind[at(x, z)] = 2; }
    hm[at(x, z)] = h;
  }
  // fill the columns
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    if (!isMain(x, z)) continue;
    for (let y = 0; y < H; y++) world.set(x, y, z, 0);   // z 47 inside HOME held the home island's sea floor
    const h = hm[at(x, z)], k = kind[at(x, z)];
    if (h <= 1) continue;
    for (let y = 0; y < h; y++) {
      let b;
      if (k === 0) b = B.SAND;
      else if (k === 3) b = y === h - 1 ? B.SAND : B.STONE;
      else if (k === 2) b = y === h - 1 ? B.GRASS : B.STONE;
      else b = y === h - 1 ? B.GRASS : y >= h - 3 ? B.DIRT : B.STONE;
      world.set(x, y, z, b);
    }
  }
  // (remake A: the paths are tiled by dressRegions, from regions.js)
  // a tiled path from the bridge to the middle of the square
  for (let z = STRAIT.mainlandZ; z <= VILLAGE.z; z++) for (const x of [24, 25]) world.set(x, 5, z, B.TILE);
  for (let z = VILLAGE.z - 2; z <= VILLAGE.z + 2; z++) for (let x = VILLAGE.x - 3; x <= VILLAGE.x + 3; x++) world.set(x, 5, z, B.TILE);
  // the bridge: plank stubs on both banks, log piles under the home stub; the gap itself stays open water
  for (const x of [24, 25]) {
    world.set(x, 5, 43, B.PLANKS); world.set(x, 5, STRAIT.mainlandZ, B.PLANKS);
    for (let y = 1; y <= 4; y++) world.set(x, y, 43, B.LOG);
  }
  // the village houses: cut-stone footing, a coloured middle course, plank top course, log corners, a roof
  const houses = [];
  const walls = { mango: B.BRICK, toffee: B.PLANKS, bluebell: B.BRICK, sunny: B.PLANKS };
  for (const hs of HOUSES) {
    const { x0, x1, z0, z1 } = hs;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const edge = x === x0 || x === x1 || z === z0 || z === z1;
      if (!edge) continue;
      const corner = (x === x0 || x === x1) && (z === z0 || z === z1);
      const door = x === hs.door[0] && z === hs.door[1];
      for (let y = 6; y <= 8; y++) {
        if (door && y <= 7) continue;
        let b = corner ? B.LOG : y === 6 ? B.CUTSTONE : y === 7 ? walls[hs.id] : B.PLANKS;
        const window = !corner && y === 7 && !door && ((z === z0 || z === z1) ? x === (x0 + x1) >> 1 : z === ((z0 + z1) >> 1) - 1);
        if (window) b = B.GLASS;
        world.set(x, y, z, b);
      }
    }
    for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = x0 - 1; x <= x1 + 1; x++) world.set(x, 9, z, B.ROOF);
    for (let z = z0; z <= z1; z++) for (let x = x0 + 1; x <= x1 - 1; x++) world.set(x, 10, z, B.ROOF);
    for (let z = z0 + 1; z <= z1 - 1; z++) world.set((x0 + x1) >> 1, 11, z, B.ROOF);
    houses.push({ id: hs.id, x0, x1, z0, z1, door: hs.door });
  }
  // two open stalls: log posts and an awning (the shop) or roof tiles (the trader)
  for (const [id, st] of Object.entries(STALLS)) {
    for (const [x, z] of [[st.x0, st.z0], [st.x1, st.z0], [st.x0, st.z1], [st.x1, st.z1]]) for (let y = 6; y <= 8; y++) world.set(x, y, z, B.LOG);
    for (let z = st.z0; z <= st.z1; z++) for (let x = st.x0; x <= st.x1; x++) world.set(x, 9, z, id === 'shop' ? B.AWNING : B.ROOF);
  }
  // the garden: a 2-high hedge ring with the gate, flowers inside, and a raised lookout with a step
  for (let z = HEDGE.z0; z <= HEDGE.z1; z++) for (let x = HEDGE.x0; x <= HEDGE.x1; x++) {
    if (!(x === HEDGE.x0 || x === HEDGE.x1 || z === HEDGE.z0 || z === HEDGE.z1)) continue;
    for (const y of [6, 7]) world.set(x, y, z, B.HEDGE);
  }
  for (const [x, y, z] of GATE.cells) world.set(x, y, z, B.GATE);
  const lx = Math.floor(LOOKOUT.x), lz = Math.floor(LOOKOUT.z);
  for (let z = lz - 1; z <= lz + 1; z++) for (let x = lx - 1; x <= lx + 1; x++) { world.set(x, 6, z, B.CUTSTONE); world.set(x, 7, z, B.CUTSTONE); }
  world.set(lx + 2, 6, lz, B.CUTSTONE);   // the step up
  // (more-to-do M2: the garden's inside is now the garden plot, so its seven flower blocks are gone)
  // the boulder of hard rock in the canyon mouth (wave 2's pickaxe breaks it)
  for (const [x, y, z] of BOULDER.cells) world.set(x, y, z, B.HARDROCK);
  // Baddie Daddy's workshop: cut-stone footing, a brick course, a plank course, a shut plank door, a plank roof, a stone chimney
  {
    const { x0, x1, z0, z1, chimney: c } = WORKSHOP, dz = Math.floor(WORKSHOP.z);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if (!(x === x0 || x === x1 || z === z0 || z === z1)) continue;
      const corner = (x === x0 || x === x1) && (z === z0 || z === z1);
      for (let y = 6; y <= 8; y++) world.set(x, y, z, corner ? B.LOG : y === 6 ? B.CUTSTONE : y === 7 ? B.BRICK : B.PLANKS);
    }
    for (const y of [6, 7]) world.set(x1, y, dz, B.PLANKS);   // the door: shut (a wave 3 hook)
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) world.set(x, 9, z, B.PLANKS);
    for (let y = 9; y <= c.y; y++) world.set(c.x, y, c.z, B.CUTSTONE);
  }

  addLearnPlaces(world);
  dressRegions(world, hm, kind, { B, fbm, hash, SEA, H, N });   // remake A: region tops, water, lairs, paths, arches, the ship, cogs

  // trees on the wild ground (not in the village, the garden, the hills or by the bridge)
  const r = rng(2025);
  const trees = [];
  const keepClear = (x, z) => Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 24 || inRect(x, z, SQUARE, 2) || inRect(x, z, HEDGE, 3) || inRect(x, z, MESA, 2) || inRect(x, z, flatAreas[2], 1) || inRect(x, z, WORKSHOP, 3) || inRect(x, z, flatAreas[4], 2) || LEARN.some(l => inRect(x, z, l, 3)) || inRect(x, z, flatAreas[flatAreas.length - 1], 3) || inRect(x, z, beachP, 3)
    || ROBOT_ZONES.some(q => Math.hypot(x - q.x, z - q.z) < q.r + 6)   // debug round: no tree tops for robots to get stuck on
    || Object.values(LAIRS).some(l => Math.hypot(x - l.x, z - l.z) < l.r + 6);   // remake D: no trees on a Big Bot lair
  for (let i = 0; i < 9000 && trees.length < (N > 96 ? 84 : 30); i++) {   // M3: more trees for the new land
    const x = (r() * N) | 0, z = (r() * N) | 0;
    if (!isMain(x, z) || kind[at(x, z)] !== 1 || hm[at(x, z)] < 6 || keepClear(x, z) || x < 3 || z < 3 || x > N - 4 || z > N - 4) continue;
    if (trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 4.2)) continue;
    if (treeBlocked(x, z)) continue;   // remake A: the paths, arches, lairs, water, the hill and the kept places stay clear
    const tk = treeKind(world, x, z, B, H); if (!tk) continue;
    const ty = world.top(x, z);
    if (tk === 'pine') pineTree(world, x, ty, z, r); else if (tk === 'blossom') blossomTree(world, x, ty, z, r); else if (tk === 'palm') palmTree(world, x, ty, z, r); else roundTree(world, x, ty, z, r);
    trees.push([x, z]);
  }
  // decorations on the mainland grass
  const decor = [];
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
    if (!isMain(x, z) || kind[at(x, z)] === 0) continue;
    const y = world.top(x, z);
    if (world.get(x, y - 1, z) !== B.GRASS) continue;
    if (inRect(x, z, HEDGE) && !inRect(x, z, HEDGE, -1)) continue;
    if (inRect(x, z, MINE)) continue;   // the mine floor stays bare
    if (LEARN.some(l => inRect(x, z, l))) continue;   // the learning places keep their own look
    if (inRect(x, z, flatAreas[flatAreas.length - 1]) || inRect(x, z, HEDGE)) continue;   // M2: the plots stay clean
    const dk = decorKind(x, z, hash(x, z, 99));   // remake A: more flowers in the meadows, ferns in the canyon and the highland
    if (dk >= 0) decor.push([x, y, z, dk]);
  }
  return {
    decor,
    info: {
      village: { ...VILLAGE }, houses,
      bridgeSite: { cells: BRIDGE.cells.map(c => c.slice()), type: BRIDGE.type },
      gate: { cells: GATE.cells.map(c => c.slice()), stone: GATE.stone },
      lookout: { ...LOOKOUT, chest: { ...CHEST, y: 8 } },
      boulder: { cells: BOULDER.cells.map(c => c.slice()), sign: { ...BOULDER.sign } },
      mineInside: { ...MINE_INSIDE },
    },
  };
}

/* more-to-do M1: the three learning places, in blocks (they cull with their chunks, so they cost no extra draw calls).
   The Story Tent: a striped A-frame tent, open to the west, with log seats; the Lantern Pond: a stone-rimmed pond with a
   plank jetty and a lantern on each corner post; the Bug Garden: a flower border, bushes, a log and a little bug hotel. */
export function addLearnPlaces(world) {
  const L = id => LEARN.find(l => l.id === id);
  {
    const t = L('story'), zc = (t.z0 + t.z1) >> 1, x0 = t.x0 + 1, x1 = t.x1 - 1;
    for (let z = t.z0 + 1; z <= t.z1 - 1; z++) for (let x = x0; x <= x1; x++) world.set(x, 5, z, B.PLANKS);
    for (let x = x0; x <= x1; x++) {
      for (const y of [6, 7]) { world.set(x, y, zc - 2, B.AWNING); world.set(x, y, zc + 2, B.AWNING); }
      world.set(x, 8, zc - 1, B.AWNING); world.set(x, 8, zc + 1, B.AWNING); world.set(x, 9, zc, B.AWNING);
    }
    for (let z = zc - 1; z <= zc + 1; z++) for (const y of [6, 7]) world.set(x1, y, z, B.AWNING);   // the back wall
    world.set(x1, 8, zc, B.AWNING);
    world.set(x0 + 2, 6, zc - 1, B.LOG); world.set(x0 + 2, 6, zc + 1, B.LOG);   // two log seats
    for (const z of [t.z0, t.z1]) { world.set(t.x0, 6, z, B.LOG); world.set(t.x0, 7, z, B.LANTERN); }
  }
  {
    const p = L('pond');
    for (let z = p.z0 + 1; z <= p.z1 - 1; z++) for (let x = p.x0 + 1; x <= p.x1 - 1; x++) {
      for (let y = 3; y < H; y++) world.set(x, y, z, 0);
      world.set(x, 2, z, B.SAND);
    }
    for (let z = p.z0; z <= p.z1; z++) for (let x = p.x0; x <= p.x1; x++) if (x === p.x0 || x === p.x1 || z === p.z0 || z === p.z1) world.set(x, 5, z, B.CUTSTONE);
    for (const [x, z] of [[p.x0, p.z0], [p.x1, p.z0], [p.x0, p.z1], [p.x1, p.z1]]) { world.set(x, 6, z, B.LOG); world.set(x, 7, z, B.LANTERN); }
    const zc = (p.z0 + p.z1) >> 1;
    for (let x = p.x0 + 1; x <= p.x0 + 2; x++) { world.set(x, 5, zc, B.PLANKS); world.set(x, 4, zc, B.LOG); }   // the jetty
  }
  {
    const g = L('bugs'), zc = (g.z0 + g.z1) >> 1;
    for (let z = g.z0; z <= g.z1; z++) for (let x = g.x0; x <= g.x1; x++) {
      const edge = x === g.x0 || x === g.x1 || z === g.z0 || z === g.z1;
      if (edge && !(x === g.x1 && Math.abs(z - zc) <= 1)) world.set(x, 6, z, B.FLOWER);   // the gap faces the square
    }
    for (const [x, z] of [[g.x0 + 2, g.z0 + 2], [g.x0 + 2, g.z1 - 2]]) { world.set(x, 6, z, B.LEAVES); world.set(x, 7, z, B.LEAVES); }
    for (let x = g.x0 + 4; x <= g.x0 + 5; x++) world.set(x, 6, g.z1 - 1, B.LOG);
    world.set(g.x0 + 1, 6, zc, B.PLANKS); world.set(g.x0 + 1, 7, zc, B.GLASS); world.set(g.x0 + 1, 8, zc, B.ROOF);   // the bug hotel
  }
}

/* more-to-do M2: the save's land blocks into the world: a land block at LAND_Y on dirt fill down to the sea floor.
   Returns the changed [x, z] columns. clearLand takes one column back to water (only land and fill voxels go). */
export function applyLand(world, save) {
  const out = [];
  for (const [x, z] of save.land) {
    if (world.get(x, 5, z) === B.LAND) continue;
    for (let y = 1; y < 5; y++) if (!world.get(x, y, z)) world.set(x, y, z, B.LANDFILL);
    world.set(x, 5, z, B.LAND); out.push([x, z]);
  }
  return out;
}
export function clearLand(world, x, z) {
  for (let y = 1; y <= 5; y++) { const v = world.get(x, y, z); if (v === B.LAND || v === B.LANDFILL) world.set(x, y, z, 0); }
}

/* The mine (wave 2): each room's floor is mine floor with open sky above; the rim is the mesa's own stone; then every
   mineCells() voxel is written (rock lumps, treasure in the walls and on the ledge, the two doors). */
export function addMine(world) {
  for (const r of MINE_ROOMS) for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) {
    world.set(x, MINE.floorY - 1, z, B.MINEFLOOR);
    for (let y = MINE.floorY; y < H; y++) world.set(x, y, z, 0);
  }
  for (let z = MINE_LEDGE.z0; z <= MINE_LEDGE.z1; z++) for (let x = MINE_LEDGE.x0; x <= MINE_LEDGE.x1; x++)
    for (let y = MINE.floorY; y < MINE_LEDGE.top; y++) world.set(x, y, z, B.STONE);
  for (const c of mineCells()) world.set(c.x, c.y, c.z, MINE_BLOCK[c.kind]);
}
/* Puts the save's mine into the world: the boulder goes once it is broken, dug cells are air and the rest (grown back
   treasure included) are set. Returns the [x, z] columns that changed, for rebuildAround. */
export function applyMine(world, save) {
  const changed = new Map();
  const put = (x, y, z, v) => { if (world.get(x, y, z) !== v) { world.set(x, y, z, v); changed.set(`${x},${z}`, [x, z]); } };
  if (save.unlocks.boulder) for (const [x, y, z] of BOULDER.cells) put(x, y, z, 0);
  for (const c of mineCells()) put(c.x, c.y, c.z, isDug(save, c.i) ? 0 : MINE_BLOCK[c.kind]);
  return [...changed.values()];
}

/* the floor a walker standing at (x, z) with feet at `feet` would stand on: a step up of at most one block, two blocks of
   headroom, never at sea level. blocked(bx, bz) marks extra cells nobody can stand in (the plot fence). */
export function floorAt(world, x, z, feet, blocked = null) {
  const bx = Math.floor(x), bz = Math.floor(z);
  if (bx < 0 || bz < 0 || bx >= N || bz >= N) return null;
  if (blocked && blocked(bx, bz)) return null;
  let top = null;
  for (let y = Math.min(H - 1, Math.floor(feet + 0.05)); y >= 0; y--) if (world.get(bx, y, bz) !== 0) { top = y + 1; break; }
  if (top === null || top <= SEA) return null;
  const under = world.get(bx, top - 1, bz);
  if (under === B.HEDGE || under === B.GATE) return null;   // nobody stands on a hedge or the gate (so Bouncy Tea never hops them)
  if (world.get(bx, top, bz) !== 0 || world.get(bx, top + 1, bz) !== 0) return null;
  return top;
}

/* can a walker get from one spot to another? A 4-way flood over floorAt (up opts.stepUp blocks at most (default 1; Bouncy
   Tea is 2), down any amount). The fourth argument may also be wave 1's blocked(bx, bz) function. */
export function reachable(world, from, to, opts = {}) {
  const o = typeof opts === 'function' ? { blocked: opts } : (opts || {});
  const blocked = o.blocked || null, up = Math.max(1, o.stepUp || 1) - 1;
  const tx = Math.floor(to.x), tz = Math.floor(to.z);
  const f0 = floorAt(world, from.x, from.z, H, blocked);
  if (f0 === null) return false;
  const seen = new Uint8Array(N * N);
  const q = [[Math.floor(from.x), Math.floor(from.z), f0]];
  seen[Math.floor(from.z) * N + Math.floor(from.x)] = 1;
  while (q.length) {
    const [x, z, f] = q.pop();
    if (x === tx && z === tz) return true;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= N || nz >= N || seen[nz * N + nx]) continue;
      const nf = floorAt(world, nx + 0.5, nz + 0.5, f + up, blocked);
      if (nf === null) continue;
      seen[nz * N + nx] = 1;
      q.push([nx, nz, nf]);
    }
  }
  return false;
}

/* is any part of chunk (cx, cz) within `far` of the camera's (x, z)? */
export function chunkVisible(cx, cz, camX, camZ, far) {
  const nx = Math.min(Math.max(camX, cx * CHUNK), (cx + 1) * CHUNK), nz = Math.min(Math.max(camZ, cz * CHUNK), (cz + 1) * CHUNK);
  return Math.hypot(camX - nx, camZ - nz) <= far;
}

function roundTree(world, x, y0, z, r) {
  const th = 3 + (r() < 0.5 ? 1 : 0);
  for (let y = y0; y < y0 + th; y++) world.set(x, y, z, B.LOG);
  const top = y0 + th;
  for (let dy = -1; dy <= 1; dy++) {
    const rad = dy === 1 ? 1 : 2;
    for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.abs(dx) === rad && Math.abs(dz) === rad && (rad === 2 || r() < 0.6)) continue;
      if (dy === 1 && Math.abs(dx) + Math.abs(dz) > 1 && r() < 0.5) continue;
      if (!world.get(x + dx, top + dy, z + dz)) world.set(x + dx, top + dy, z + dz, B.LEAVES);
    }
  }
  world.set(x, top + 2, z, B.LEAVES);
}

/* remake A: a snowy pine for the highland and a pink blossom tree for the meadows */
function pineTree(world, x, y0, z, r) {
  const th = 2 + (r() < 0.5 ? 1 : 0);
  for (let y = y0; y < y0 + th + 3; y++) world.set(x, y, z, B.LOG);
  const t = y0 + th;
  for (const [dy, rad] of [[0, 2], [1, 1], [2, 1], [3, 0]]) for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
    if (rad === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
    if (!world.get(x + dx, t + dy, z + dz) || (dx === 0 && dz === 0 && dy < 3)) world.set(x + dx, t + dy, z + dz, dy === 3 ? B.SNOW : B.LEAVES);
  }
  world.set(x, t + 1, z, B.LOG); world.set(x, t + 4, z, B.SNOW);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (world.get(x + dx, t + 2, z + dz) === B.LEAVES) world.set(x + dx, t + 2, z + dz, B.SNOW);
}
function blossomTree(world, x, y0, z, r) {
  const th = 3 + (r() < 0.4 ? 1 : 0);
  for (let y = y0; y < y0 + th; y++) world.set(x, y, z, B.LOG);
  const top = y0 + th;
  for (let dy = -1; dy <= 1; dy++) {
    const rad = dy === 1 ? 1 : 2;
    for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.abs(dx) === rad && Math.abs(dz) === rad && (rad === 2 || r() < 0.5)) continue;
      if (dy === -1 && Math.abs(dx) + Math.abs(dz) > 2 && r() < 0.5) continue;
      if (!world.get(x + dx, top + dy, z + dz)) world.set(x + dx, top + dy, z + dz, B.BLOSSOM);
    }
  }
  world.set(x, top + 2, z, B.BLOSSOM);
}

function palmTree(world, x, y0, z, r) {
  const th = 5 + (r() < 0.5 ? 1 : 0);
  const lx = r() < 0.5 ? (r() < 0.5 ? 1 : -1) : 0, lz = lx ? 0 : (r() < 0.5 ? 1 : -1);
  let cx = x, cz = z;
  for (let i = 0; i < th; i++) {
    if (i === 3) { cx += lx; cz += lz; }
    world.set(cx, y0 + i, cz, B.PALM);
  }
  const ty = y0 + th;
  world.set(cx, ty, cz, B.FROND);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    world.set(cx + dx, ty, cz + dz, B.FROND);
    world.set(cx + dx * 2, ty, cz + dz * 2, B.FROND);
    world.set(cx + dx * 3, ty - 1, cz + dz * 3, B.FROND);
  }
  for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    world.set(cx + dx, ty, cz + dz, B.FROND);
    world.set(cx + dx * 2, ty - 1, cz + dz * 2, B.FROND);
  }
  world.set(cx, ty + 1, cz, B.FROND);
}

// ---------- meshing ----------
const FACES = [
  { n: [-1, 0, 0], c: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]], uv: [[0, 1], [0, 0], [1, 1], [1, 0]] },
  { n: [1, 0, 0], c: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]], uv: [[0, 1], [0, 0], [1, 1], [1, 0]] },
  { n: [0, -1, 0], c: [[1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 0, 0]], uv: [[1, 0], [0, 0], [1, 1], [0, 1]] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]], uv: [[1, 1], [0, 1], [1, 0], [0, 0]] },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]], uv: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], uv: [[0, 0], [1, 0], [0, 1], [1, 1]] },
];
const AO = [0.52, 0.7, 0.86, 1];

export function makeBlockMaterials(textures) {
  const mats = {};
  for (const name of Object.keys(textures)) {
    const opts = { map: textures[name], vertexColors: true };
    if (name === 'star') Object.assign(opts, { emissive: 0xffb020, emissiveIntensity: 0.45 });
    if (name === 'pad') Object.assign(opts, { emissive: 0x1fbfb0, emissiveIntensity: 0.35 });
    if (name === 'lantern') Object.assign(opts, { emissive: 0xff5a2a, emissiveIntensity: 0.4 });
    const d = TEX_OPTS[name] || REMAKE_TEX_OPTS[name];   // the Deep Mine: cut-out holes and glows (remake A: the glow block, the falls)
    if (d && d.alpha) Object.assign(opts, { alphaTest: 0.5, side: THREE.DoubleSide });
    if (d && d.glow) Object.assign(opts, { emissive: d.glow, emissiveIntensity: d.k || 0.5 });
    mats[name] = new THREE.MeshLambertMaterial(opts);
  }
  return mats;
}

export function buildChunk(world, cx, cz, mats) {
  const buckets = {};
  const occ = (x, y, z) => { const v = world.get(x, y, z); return v !== 0 && !SEE[v] && !cutAt(x, y, z); };
  const p = [0, 0, 0], q = [0, 0, 0];
  for (let y = 0; y < H; y++) for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++) for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
    const b = world.get(x, y, z);
    if (!b || cutAt(x, y, z)) continue;
    const tex = FACE_TEX[b];
    for (const f of FACES) {
      const [nx, ny, nz] = f.n;
      if (occ(x + nx, y + ny, z + nz)) continue;
      if (SEE[b] && world.get(x + nx, y + ny, z + nz) === b) continue;
      if (ny < 0 && y === 0) continue;
      const key = ny > 0 ? tex[0] : ny < 0 ? tex[2] : tex[1];
      const bk = buckets[key] || (buckets[key] = { pos: [], nor: [], uv: [], col: [], idx: [] });
      const base = bk.pos.length / 3;
      const axisN = nx ? 0 : ny ? 1 : 2;
      const t1 = axisN === 0 ? 1 : 0, t2 = axisN === 2 ? 1 : 2;
      p[0] = x + nx; p[1] = y + ny; p[2] = z + nz;
      const tint = 0.95 + 0.07 * hash(x, y * 7 + z, 5);
      const ao = [];
      for (let k = 0; k < 4; k++) {
        const c = f.c[k];
        const o1 = c[t1] ? 1 : -1, o2 = c[t2] ? 1 : -1;
        q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; q[t1] += o1; const s1 = occ(q[0], q[1], q[2]);
        q[t1] -= o1; q[t2] += o2; const s2 = occ(q[0], q[1], q[2]);
        q[t1] += o1; const s3 = occ(q[0], q[1], q[2]);
        const a = s1 && s2 ? 0 : 3 - (s1 + s2 + s3);
        ao.push(a);
        bk.pos.push(x + c[0], y + c[1], z + c[2]);
        bk.nor.push(nx, ny, nz);
        bk.uv.push(f.uv[k][0], f.uv[k][1]);
        const l = AO[a] * tint;
        bk.col.push(l, l, l);
      }
      if (ao[0] + ao[3] > ao[1] + ao[2]) bk.idx.push(base, base + 1, base + 3, base, base + 3, base + 2);
      else bk.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }
  const group = new THREE.Group();
  for (const [key, bk] of Object.entries(buckets)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(bk.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(bk.col, 3));
    g.setIndex(bk.idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mats[key]);
    m.castShadow = true; m.receiveShadow = true;
    m.userData.chunk = true;
    group.add(m);
  }
  return group;
}

export function buildDecor(decor, atlas) {
  const pos = [], uv = [], nor = [];
  const idx = [];
  for (const [x, y, z, kind] of decor) {
    const j = hash(x, z, 3) * 0.3 - 0.15, s = kind === 0 ? 0.8 : 0.9;
    const cx = x + 0.5 + j, cz = z + 0.5 - j;
    const u0 = kind / 4 + 0.002, u1 = (kind + 1) / 4 - 0.002;
    for (const [dx, dz] of [[1, 1], [1, -1]]) {
      const base = pos.length / 3, hx = dx * s * 0.5 * 0.7071, hz = dz * s * 0.5 * 0.7071;
      pos.push(cx - hx, y, cz - hz, cx + hx, y, cz + hz, cx - hx, y + s, cz - hz, cx + hx, y + s, cz + hz);
      uv.push(u0, 0, u1, 0, u0, 1, u1, 1);
      for (let k = 0; k < 4; k++) nor.push(0, 1, 0);
      idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);   // one side only: the material is double-sided
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.castShadow = false; m.receiveShadow = true;
  return m;
}
