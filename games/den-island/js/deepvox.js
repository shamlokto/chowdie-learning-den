/* Den Island Deep Mine: voxel ids and faces (pure data; world.js and blocks.js merge these in).
   Voxel ids start at 60 so they never meet another stream's appended ids; saves store block type names, never these numbers. */
export const DEEP_B = {
  D_TURF: 60, D_ROCK_A: 61, D_ROCK_B: 62, D_ROCK_C: 63, D_ROCK_D: 64, D_ROCK_E: 65, D_BED: 66,
  D_COPPER: 67, D_SILVER: 68, D_GOLD: 69, D_CRYSTAL: 70, D_OPAL: 71, D_SUN: 72, D_MOON: 73, D_FOSSIL: 74, D_CHEST: 75, D_TABLET: 76,
  D_SHAFT: 77, D_FORGE: 78, D_BENCH: 79,
  COPPER: 80, SILVER: 81, GOLD: 82, CRYSTAL: 83, OPAL: 84, FOSSIL: 85, COPPERBAR: 86, SILVERBAR: 87, GOLDBAR: 88,
  DOOR: 89, PORTHOLE: 90, BED: 91, TABLE: 92, CHAIR: 93, LAMP: 94, FENCE: 95, BOOKSHELF: 96, FLOWERPOT: 97, TOYBOX: 98, CLOCK: 99, CUSHION: 100,
};
const V = DEEP_B;
/* [top, side, bottom] texture names per voxel */
export const DEEP_FACE_TEX = {
  [V.D_TURF]: ['grassTop', 'grassSide', 'dirt'], [V.D_ROCK_A]: ['mineRock', 'mineRock', 'mineRock'], [V.D_ROCK_B]: ['toughRock', 'toughRock', 'toughRock'],
  [V.D_ROCK_C]: ['deepRock', 'deepRock', 'deepRock'], [V.D_ROCK_D]: ['glowRock', 'glowRock', 'glowRock'], [V.D_ROCK_E]: ['coreRock', 'coreRock', 'coreRock'],
  [V.D_BED]: ['hardRock', 'hardRock', 'hardRock'],
  [V.D_COPPER]: ['copperOre', 'copperOre', 'copperOre'], [V.D_SILVER]: ['silverOre', 'silverOre', 'silverOre'], [V.D_GOLD]: ['goldOre', 'goldOre', 'goldOre'],
  [V.D_CRYSTAL]: ['crystalOre', 'crystalOre', 'crystalOre'], [V.D_OPAL]: ['opalOre', 'opalOre', 'opalOre'], [V.D_SUN]: ['sunOre', 'sunOre', 'sunOre'],
  [V.D_MOON]: ['moonOre', 'moonOre', 'moonOre'], [V.D_FOSSIL]: ['fossilRock', 'fossilRock', 'fossilRock'], [V.D_CHEST]: ['chestRock', 'chestRock', 'chestRock'],
  [V.D_TABLET]: ['tabletRock', 'tabletRock', 'tabletRock'],
  [V.D_SHAFT]: ['planks', 'liftShaft', 'planks'], [V.D_FORGE]: ['forgeTop', 'forgeFront', 'brick'], [V.D_BENCH]: ['benchTop', 'benchSide', 'planks'],
  [V.COPPER]: ['copperPile', 'copperPile', 'copperPile'], [V.SILVER]: ['silverPile', 'silverPile', 'silverPile'], [V.GOLD]: ['goldPile', 'goldPile', 'goldPile'],
  [V.CRYSTAL]: ['crystalBlock', 'crystalBlock', 'crystalBlock'], [V.OPAL]: ['opalBlock', 'opalBlock', 'opalBlock'], [V.FOSSIL]: ['fossilBlock', 'fossilBlock', 'fossilBlock'],
  [V.COPPERBAR]: ['copperBar', 'copperBar', 'copperBar'], [V.SILVERBAR]: ['silverBar', 'silverBar', 'silverBar'], [V.GOLDBAR]: ['goldBar', 'goldBar', 'goldBar'],
  [V.DOOR]: ['planks', 'doorSide', 'planks'], [V.PORTHOLE]: ['cutStone', 'porthole', 'cutStone'], [V.BED]: ['bedTop', 'bedSide', 'planks'],
  [V.TABLE]: ['tableTop', 'tableSide', 'tableTop'], [V.CHAIR]: ['chairTop', 'chairSide', 'chairTop'], [V.LAMP]: ['lampTop', 'lampSide', 'lampTop'],
  [V.FENCE]: ['fenceTop', 'fenceSide', 'fenceTop'], [V.BOOKSHELF]: ['planks', 'bookshelf', 'planks'], [V.FLOWERPOT]: ['potTop', 'potSide', 'potTop'],
  [V.TOYBOX]: ['toyTop', 'toySide', 'planks'], [V.CLOCK]: ['planks', 'clockFace', 'planks'], [V.CUSHION]: ['cushionTop', 'cushionSide', 'cushionSide'],
};
/* state.js BLOCK_TYPES -> voxel id, for the new types */
export const DEEP_BLOCK_ID = {
  copper: V.COPPER, silver: V.SILVER, gold: V.GOLD, crystal: V.CRYSTAL, opal: V.OPAL, fossil: V.FOSSIL,
  copperbar: V.COPPERBAR, silverbar: V.SILVERBAR, goldbar: V.GOLDBAR,
  door: V.DOOR, porthole: V.PORTHOLE, bed: V.BED, table: V.TABLE, chair: V.CHAIR, lamp: V.LAMP, fence: V.FENCE,
  bookshelf: V.BOOKSHELF, flowerpot: V.FLOWERPOT, toybox: V.TOYBOX, clock: V.CLOCK, cushion: V.CUSHION,
};
/* the block each new type shows in the hotbar and as a ghost, and its name */
export const DEEP_BLOCK_TEX = {
  copper: 'copperPile', silver: 'silverPile', gold: 'goldPile', crystal: 'crystalBlock', opal: 'opalBlock', fossil: 'fossilBlock',
  copperbar: 'copperBar', silverbar: 'silverBar', goldbar: 'goldBar',
  door: 'doorSide', porthole: 'porthole', bed: 'bedSide', table: 'tableSide', chair: 'chairSide', lamp: 'lampSide', fence: 'fenceSide',
  bookshelf: 'bookshelf', flowerpot: 'potSide', toybox: 'toySide', clock: 'clockFace', cushion: 'cushionTop',
};
export const DEEP_BLOCK_NAMES = {
  copper: 'Copper pebbles', silver: 'Silver lump', gold: 'Gold nugget', crystal: 'Star crystal', opal: 'Sky opal', fossil: 'Fossil',
  copperbar: 'Copper bar', silverbar: 'Silver bar', goldbar: 'Gold bar',
  door: 'Door', porthole: 'Round window', bed: 'Bed', table: 'Table', chair: 'Chair', lamp: 'Lamp', fence: 'Fence',
  bookshelf: 'Bookshelf', flowerpot: 'Flower pot', toybox: 'Toy box', clock: 'Clock', cushion: 'Cushion',
};
/* voxels you can see through (their textures have holes): they hide no neighbour's face */
export const SEE_THROUGH = [V.TABLE, V.CHAIR, V.LAMP, V.FENCE, V.FLOWERPOT];
/* material options by texture name: alpha (cut-out holes, both sides drawn) and glow */
export const TEX_OPTS = {
  tableSide: { alpha: true }, chairSide: { alpha: true }, chairTop: { alpha: true }, lampSide: { alpha: true, glow: 0xffb040 }, lampTop: { alpha: true, glow: 0xffb040 },
  fenceSide: { alpha: true }, fenceTop: { alpha: true }, potSide: { alpha: true }, potTop: { alpha: true },
  forgeFront: { glow: 0xff7a20 }, forgeTop: { glow: 0xff7a20 }, crystalOre: { glow: 0x8fd8ff, k: 0.18 }, opalOre: { glow: 0xff9ad8, k: 0.18 },
  crystalBlock: { glow: 0x8fd8ff, k: 0.25 }, opalBlock: { glow: 0xffb0e0, k: 0.25 },
};
/* mine.js-free mapping: what a deep cell kind looks like (rock by layer) */
export const KIND_VOX = { copper: V.D_COPPER, silver: V.D_SILVER, gold: V.D_GOLD, crystal: V.D_CRYSTAL, opal: V.D_OPAL, sunstone: V.D_SUN, moongem: V.D_MOON,
  fossil: V.D_FOSSIL, chest: V.D_CHEST, tablet: V.D_TABLET, shaft: V.D_SHAFT };
export const LAYER_VOX = { top: V.D_ROCK_A, tough: V.D_ROCK_B, deep: V.D_ROCK_C, glow: V.D_ROCK_D, core: V.D_ROCK_E };
