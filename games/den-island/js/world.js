// Den Island world: voxel island generation + chunk meshing (visible faces only, baked AO).
import * as THREE from '../vendor/three.module.min.js';
import { rng } from './blocks.js';
import { PLOT } from './state.js';

export const N = 48, H = 28, SEA = 4, WATER_Y = SEA + 0.62, CHUNK = 16;

export const B = {
  AIR: 0, GRASS: 1, DIRT: 2, SAND: 3, STONE: 4, LOG: 5, LEAVES: 6, PLANKS: 7,
  PALM: 8, FROND: 9, TRACK: 10, AWNING: 11, STAR: 12, TILE: 13, PAD: 14,
  BRICK: 15, GLASS: 16, ROOF: 17, LANTERN: 18, FLOWER: 19, CUTSTONE: 20,
};
/* state.js BLOCK_TYPES -> voxel id */
export const BLOCK_ID = { brick: B.BRICK, glass: B.GLASS, roof: B.ROOF, plank: B.PLANKS, stone: B.CUTSTONE, lantern: B.LANTERN, flower: B.FLOWER, star: B.STAR };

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
};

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

  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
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
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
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
  const quiz = { x: 14, z: 34 };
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
  rect(11, 30, 18, 38, 2);                                     // the sample question, west of the plot
  reserve(17, 23, 31, 47); reserve(6, 20, 19, 31); reserve(8, 29, 20, 44); reserve(track.x0 - 2, track.z0 - 2, track.x1 + 2, track.z1 + 2);  // (8..20, 29..44): no trees around the sample question

  // river: from a spring pond at the foot of the hill to the east coast
  const riverZ = x => 14 + Math.round(1.6 * Math.sin(x * 0.21 + 0.4));
  const riverCells = [];
  const bridgeX = 33;
  for (let x = 17; x < N; x++) {
    const zc = riverZ(x);
    for (let z = zc - 5; z <= zc + 6; z++) {
      if (z < 0 || z >= N || !land(x, z)) continue;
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
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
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
  const okTree = (x, z) => x > 2 && z > 2 && x < N - 3 && z < N - 3 && !reserved[at(x, z)] && hm[at(x, z)] >= SEA + 1 && trees.every(t => Math.hypot(t[0] - x, t[1] - z) > 3.6);
  for (let i = 0; i < 900 && trees.length < 24; i++) {
    const x = (r() * N) | 0, z = (r() * N) | 0;
    if (!okTree(x, z)) continue;
    const d = dist[at(x, z)], y0 = hm[at(x, z)];
    const palm = d > 0.62 || world.get(x, y0 - 1, z) === B.SAND;
    if (palm) palmTree(world, x, y0, z, r); else roundTree(world, x, y0, z, r);
    trees.push([x, z]); reserve(x, z, x, z);
  }

  // decorations (cross quads): tufts, hibiscus, frangipani, ferns
  const decor = [];
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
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

  return { start, quiz, signpost, plot, plotSign, stall, track, loop, bridge: { x: bridgeX, z: zc }, decor, hm };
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
    mats[name] = new THREE.MeshLambertMaterial(opts);
  }
  return mats;
}

export function buildChunk(world, cx, cz, mats) {
  const buckets = {};
  const occ = (x, y, z) => world.get(x, y, z) !== 0;
  const p = [0, 0, 0], q = [0, 0, 0];
  for (let y = 0; y < H; y++) for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++) for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
    const b = world.get(x, y, z);
    if (!b) continue;
    const tex = FACE_TEX[b];
    for (const f of FACES) {
      const [nx, ny, nz] = f.n;
      if (occ(x + nx, y + ny, z + nz)) continue;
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
      idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      idx.push(base, base + 2, base + 1, base + 2, base + 3, base + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: atlas, alphaTest: 0.5 }));
  m.castShadow = false; m.receiveShadow = true;
  return m;
}
