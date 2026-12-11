/* Den Island Deep Mine: the hill in voxels (no three.js). addDeepHill builds the plain hill, the lift, the forge and the
   bench when the island is generated; applyDeep fills the hill for the save's day (ores, puzzles) and opens the dug cells. */
import { DEEP, SHAFT, APRON, LIFT_CELLS, FORGE_CELLS, BENCH_CELLS, inShaft, cellKind, layerAt, decodeDug, bitOf } from './deep.js';
import { DEEP_B, KIND_VOX, LAYER_VOX } from './deepvox.js';

const inBox = (x, z, r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
/* the hill and the flat ground round its foot: no tufts, no trees */
export const inDeepGround = (x, z) => inBox(x, z, DEEP) || inBox(x, z, APRON);

/* B: world.js's voxel ids (passed in, so this module never imports world.js) */
export function addDeepHill(world, B) {
  const H = 28;
  for (let z = APRON.z0; z <= APRON.z1; z++) for (let x = APRON.x0; x <= APRON.x1; x++) {
    for (let y = 0; y < H; y++) world.set(x, y, z, y < 3 ? B.STONE : y < 5 ? B.DIRT : y === 5 ? B.GRASS : 0);
  }
  for (let z = DEEP.z0 - 1; z <= DEEP.z1; z++) for (let x = DEEP.x0 - 1; x <= DEEP.x1 + 1; x++) {   // a clear ring round the hill
    if (inBox(x, z, DEEP)) continue;
    for (let y = 6; y < H; y++) world.set(x, y, z, 0);
    if (!world.get(x, 5, z)) world.set(x, 5, z, B.GRASS);
  }
  for (let z = DEEP.z0; z <= DEEP.z1; z++) for (let x = DEEP.x0; x <= DEEP.x1; x++) {
    for (let y = 0; y < H; y++) {
      let v = 0;
      if (y < DEEP.yMin - 1) v = B.STONE;
      else if (y < DEEP.yMin) v = DEEP_B.D_BED;
      else if (y <= DEEP.yTop) v = inShaft(x, z) ? DEEP_B.D_SHAFT : y === DEEP.yTop ? DEEP_B.D_TURF : LAYER_VOX[layerAt(y).id];
      world.set(x, y, z, v);
    }
  }
  for (const [x, z] of LIFT_CELLS.posts) for (let y = 6; y < LIFT_CELLS.postTop; y++) world.set(x, y, z, B.LOG);
  for (let x = LIFT_CELLS.posts[0][0]; x <= LIFT_CELLS.posts[1][0]; x++) world.set(x, LIFT_CELLS.postTop, LIFT_CELLS.posts[0][1], B.PLANKS);
  for (const [x, z] of LIFT_CELLS.car) world.set(x, 5, z, B.PLANKS);
  FORGE_CELLS.forEach(([x, y, z], i) => world.set(x, y, z, i < 2 ? B.BRICK : i < 4 ? DEEP_B.D_FORGE : B.CUTSTONE));
  for (const [x, y, z] of BENCH_CELLS) world.set(x, y, z, DEEP_B.D_BENCH);
  for (let z = 34; z <= APRON.z1; z++) for (const x of [111, 112]) world.set(x, 5, z, B.TILE);   // the east path runs up to the lift
}

/* the voxel a cell shows on `day` (not dug) */
export function deepVoxel(day, x, y, z) {
  const k = cellKind(day, x, y, z);
  if (!k) return null;
  if (KIND_VOX[k]) return KIND_VOX[k];
  return y === DEEP.yTop ? DEEP_B.D_TURF : LAYER_VOX[layerAt(y).id];
}
/* writes the whole hill for save.deep's day, dug cells open. Returns nothing: the caller rebuilds the hill's chunks. */
export function applyDeep(world, save) {
  const day = save.deep ? save.deep.day : null, bytes = decodeDug(save.deep ? save.deep.dug : '');
  for (let y = DEEP.yMin; y <= DEEP.yTop; y++) for (let z = DEEP.z0; z <= DEEP.z1; z++) for (let x = DEEP.x0; x <= DEEP.x1; x++) {
    const b = bitOf(x, y, z);
    world.set(x, y, z, bytes[b >> 3] & (1 << (b & 7)) ? 0 : deepVoxel(day, x, y, z));
  }
}
export { SHAFT };
