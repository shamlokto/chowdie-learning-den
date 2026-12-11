/* Den Island remake: the regions of the mainland, the Big Bot lairs, the Friend Beacon and the paths between them.
   Pure data and lookups (no three.js, no DOM), so every stream can import it and tests can read it.
   Region boxes are inclusive cell ranges; regionAt checks them in REGION_ORDER and returns the first hit, else 'meadows'. */

export const REGION_IDS = ['cove', 'village', 'meadows', 'gear', 'frost', 'ink', 'beacon'];
/* checked in this order (the spec's order): the Beacon hill wins over the highland and the gear lands round it */
export const REGION_ORDER = ['cove', 'village', 'beacon', 'frost', 'gear', 'ink', 'meadows'];

export const REGIONS = {
  cove:    { id: 'cove',    x0: 0,  x1: 47,  z0: 0,  z1: 43,  chapter: 0,    role: 'prologue' },
  village: { id: 'village', x0: 0,  x1: 48,  z0: 47, z1: 74,  chapter: null, role: 'hub' },
  beacon:  { id: 'beacon',  x0: 86, x1: 127, z0: 40, z1: 62,  chapter: 5,    role: 'finale' },
  frost:   { id: 'frost',   x0: 48, x1: 127, z0: 0,  z1: 41,  chapter: 3,    role: 'chapter' },
  gear:    { id: 'gear',    x0: 40, x1: 86,  z0: 42, z1: 92,  chapter: 2,    role: 'chapter' },
  ink:     { id: 'ink',     x0: 87, x1: 127, z0: 63, z1: 127, chapter: 4,    role: 'chapter' },
  meadows: { id: 'meadows', x0: 0,  x1: 86,  z0: 75, z1: 127, chapter: 1,    role: 'chapter' },
};

/* the region a column (or a world position: fractions are floored) lies in */
export function regionAt(x, z) {
  const cx = Math.floor(x), cz = Math.floor(z);
  for (const id of REGION_ORDER) { const r = REGIONS[id]; if (cx >= r.x0 && cx <= r.x1 && cz >= r.z0 && cz <= r.z1) return id; }
  return 'meadows';
}

export const REGION_NAME = {
  cove: 'Den Cove', village: 'Sunny Village', meadows: 'Blossom Meadows', gear: 'Gearwork Canyon',
  frost: 'Frostpeak Falls', ink: 'Inkwater Cove', beacon: 'Beacon Hill',
};
/* fog tint and banner colour (cove and village keep today's look: a soft sky and a warm cream) */
export const REGION_COLOR = {
  cove: '#9FD8E8', village: '#FFE3A3', meadows: '#F6A6C1', gear: '#E9964A', frost: '#8FD3F4', ink: '#9B7BD8', beacon: '#FFD45A',
};
/* chapter number -> region (0 prologue, 5 the finale) and the four story regions in chapter order */
export const CHAPTER_REGION = { 0: 'cove', 1: 'meadows', 2: 'gear', 3: 'frost', 4: 'ink', 5: 'beacon' };
export const STORY_REGIONS = ['meadows', 'gear', 'frost', 'ink'];
/* the gem each story region holds (its colour is the region colour) */
export const GEMS = { meadows: 'leaf', gear: 'gear', frost: 'snow', ink: 'ink' };
export const GEM_COLOR = { leaf: '#5CCB5F', gear: '#F08A2C', snow: '#6EC8F5', ink: '#9B6BE0' };

/* the Big Bot lairs: a flat yard of radius r; boss ids are rumble.js BOSSES ids, plus 'robodaddy' (boss.js) at the top.
   y: the yard's ground (feet height). */
export const LAIRS = {
  meadows: { id: 'meadows', name: 'Picnic Hill',     region: 'meadows', x: 30.5,  z: 108.5, r: 6, y: 6,  boss: 'chonkking' },
  gear:    { id: 'gear',    name: 'Workshop Yard',   region: 'gear',    x: 43.5,  z: 79.5,  r: 6, y: 6,  boss: 'magnet' },
  frost:   { id: 'frost',   name: 'Frost Pool',      region: 'frost',   x: 84.5,  z: 13.5,  r: 6, y: 12, boss: 'snowglobe' },
  ink:     { id: 'ink',     name: 'Shipwreck Beach', region: 'ink',     x: 108.5, z: 111.5, r: 6, y: 6,  boss: 'inkblot' },
  beacon:  { id: 'beacon',  name: 'Beacon Top',      region: 'beacon',  x: 98.5,  z: 54.5,  r: 6, y: 13, boss: 'robodaddy' },
};
export const LAIR_IDS = Object.keys(LAIRS);
export const lairOf = region => LAIRS[region] || null;
export const lairByBoss = boss => Object.values(LAIRS).find(l => l.boss === boss) || null;

/* The Friend Beacon: a tower on the north edge of Beacon Top (the yard south of it stays clear). Footprint x0..x1, z0..z1
   (cells), from y0 (its foot, the hilltop's ground) to y1 (the lamp's top). Four gem rings, one per story region, from the
   bottom up in chapter order; a ring glows once save.saga.gems holds its gem. */
export const BEACON = {
  x: 98.5, z: 44.5, x0: 96, x1: 100, z0: 42, z1: 46, y0: 13, y1: 27,
  rings: [
    { gem: 'leaf', region: 'meadows', y: 17, color: GEM_COLOR.leaf },
    { gem: 'gear', region: 'gear',    y: 20, color: GEM_COLOR.gear },
    { gem: 'snow', region: 'frost',   y: 23, color: GEM_COLOR.snow },
    { gem: 'ink',  region: 'ink',     y: 26, color: GEM_COLOR.ink },
  ],
  lamp: { y: 27, color: '#FFD45A' },
};
/* how many of the beacon's rings are lit for a save (only gems the saga holds count; unknown ids are ignored) */
export const litRings = save => {
  const gems = (save && save.saga && Array.isArray(save.saga.gems)) ? save.saga.gems : [];
  return BEACON.rings.map(r => gems.includes(r.gem));
};

/* The main road and paths: strips two wide, [x0, z0, x1, z1] inclusive. Tiles follow the ground (they step with it).
   east: the village to the foot of Beacon Hill, north of the mesa (the mesa keeps its exact cells, so the road goes round)
   meadow: from the square's south edge down to Picnic Hill; north: up to the highland; high: along the highland to the
   Deep Mine apron; pool: north to Frost Pool; cove: down the east side to the Rumble and Shipwreck Beach. */
export const PATHS = [
  { id: 'east',    cells: [41, 56, 85, 57] },
  { id: 'meadow',  cells: [36, 75, 37, 110] },
  { id: 'meadowW', cells: [30, 109, 37, 110] },
  { id: 'north',   cells: [64, 33, 65, 55] },
  { id: 'high',    cells: [64, 33, 97, 34] },
  { id: 'pool',    cells: [78, 21, 79, 34] },
  { id: 'eastS',   cells: [84, 56, 85, 68] },
  { id: 'cove',    cells: [84, 67, 89, 68] },
  { id: 'coveS',   cells: [88, 67, 89, 112] },
  { id: 'shore',   cells: [88, 111, 102, 112] },
];
/* the spiral up Beacon Hill starts here (the end of the east road: stairs west, then south, then east) */
export const SPIRAL_FOOT = { x: 85.5, z: 57 };

/* region arches: two log posts and a beam in the region's colour, where a path enters a region. axis: the direction the
   path runs through it ('x' or 'z'); the posts stand either side of the two-wide path. */
export const ARCHES = [
  { region: 'gear',    x: 52, z: 56, axis: 'x' },   // the east road leaves the village
  { region: 'meadows', x: 36, z: 88, axis: 'z' },   // the meadow road, past the Workshop Yard
  { region: 'frost',   x: 64, z: 40, axis: 'z' },   // the north path climbs to the highland
  { region: 'beacon',  x: 85, z: 56, axis: 'x' },   // the foot of Beacon Hill's stairs
  { region: 'ink',     x: 88, z: 70, axis: 'z' },   // the cove path heads south
];
/* the cells of an arch: posts (2 high) and the beam (one row on top) */
export function archCells(a, y = 6) {
  const out = { posts: [], beam: [] };
  const across = a.axis === 'z' ? ([d]) => [a.x + d, a.z] : ([d]) => [a.x, a.z + d];
  for (const d of [-1, 2]) { const [x, z] = across([d]); for (let k = 0; k < 3; k++) out.posts.push([x, y + k, z]); }
  for (let d = -1; d <= 2; d++) { const [x, z] = across([d]); out.beam.push([x, y + 3, z]); }
  return out;
}
/* where to stand to be "at" an arch (its middle, on the path) */
export const archSpot = a => (a.axis === 'z' ? { x: a.x + 1, z: a.z + 0.5 } : { x: a.x + 0.5, z: a.z + 1 });

/* Frostpeak Falls' water (cut down to the sea plane, so the island's water shows): the pool under the waterfall, the falls'
   face (the row north of the pool), the stream on the plateau that feeds it, and the river out to the sea at Falls Beach */
export const POOL = { x0: 69, x1: 75, z0: 16, z1: 21 };
export const FALLS = { x0: 73, x1: 74, z: 15 };
export const STREAM = { x0: 73, x1: 74, z0: 5, z1: 14 };
export const RIVER = [{ x0: 73, x1: 75, z0: 22, z1: 28 }, { x0: 50, x1: 75, z0: 26, z1: 28 }];
/* Inkwater Cove: Captain Inkblot's beached ship, east of Shipwreck Beach */
export const SHIP = { x0: 116, x1: 122, z0: 107, z1: 118 };

/* robots to reboot in a region before its lair opens (spec 4.1; saga.js may read these) */
export const REBOOT_NEED = { meadows: 3, gear: 4, frost: 4, ink: 5 };
/* the default rule for an open lair (its ring glows): the chapter is past, or this chapter's reboots are done, or its Big
   Bot is beaten; Beacon Top once all four gems are home. An old save that beat Robo-Daddy has every lair open. */
export function lairOpen(save, region) {
  const s = save && save.saga && typeof save.saga === 'object' ? save.saga : null;
  if (save && save.robotQuest && save.robotQuest.bossDone) return true;
  if (!s) return false;
  const gems = Array.isArray(s.gems) ? s.gems : [], beaten = Array.isArray(s.beaten) ? s.beaten : [];
  if (region === 'beacon') return STORY_REGIONS.every(r => gems.includes(GEMS[r])) || (s.ch | 0) >= 5;
  const l = LAIRS[region], ch = REGIONS[region] && REGIONS[region].chapter;
  if (!l || ch == null) return false;
  if (beaten.includes(l.boss) || gems.includes(GEMS[region]) || (s.ch | 0) > ch) return true;
  return (s.ch | 0) === ch && ((s.reboots && s.reboots[region]) | 0) >= REBOOT_NEED[region];
}
