/* Den Island more-to-do M2: land blocks (pure: no DOM, no three.js). A land block goes on a water column next to land
   (natural or made), at ground level, and becomes real ground the child can walk and build on. It comes back only when
   nothing stands on it and no other made land is left cut off from natural ground. Places, bridges and locks cannot be
   bypassed: before the bridge is fixed land stays by the home island; never in the river, the pond, the mine's hills or
   the garden. topAt(x, z) is the world's current top (air above). Every function returns a new save. */
import { LAND_CAP, LAND_H, PLOT, cloneSave } from './state.js';
import { N, HOME, MESA, CANYON, HEDGE, LEARN } from './layout.js';
import { bridgeFixed } from './quest.js';

export const SEA_TOP = 4;     // a column whose top is at or below this is water
export const LAND_Y = 5;      // a land block sits at y 5, so its top is 6 (ground level)
const near = (x, z, r, m) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, z) => x + ',' + z;

/* why a column is closed to land, whatever the save: the map's edge, the home river and spring pond, the hills, the garden, a learning place */
export function sealed(x, z) {
  if (x < 2 || z < 2 || x > N - 3 || z > N - 3) return 'edge';
  if (x < HOME && x >= 13 && z >= 7 && z <= 21) return 'river';
  if (near(x, z, MESA, 2) || near(x, z, CANYON, 2) || near(x, z, HEDGE, 1)) return 'sealed';
  if (LEARN.some(l => near(x, z, l, 1))) return 'sealed';
  return null;
}
/* null when a land block may go at (x, z), else why not: 'empty', 'cap', 'edge', 'river', 'sealed', 'bridge', 'notwater', 'alone', 'taken' */
export function landWhyNot(save, x, z, topAt) {
  if (!Number.isInteger(x) || !Number.isInteger(z)) return 'edge';
  if (!(save.counts.land > 0)) return 'empty';
  if (save.land.length >= LAND_CAP) return 'cap';
  const sl = sealed(x, z); if (sl) return sl;
  if (!bridgeFixed(save) && (x > HOME - 4 || z > HOME - 5)) return 'bridge';   // by the home island only, until the bridge is fixed
  if (save.land.some(c => c[0] === x && c[1] === z)) return 'taken';
  if (topAt(x, z) > SEA_TOP) return 'notwater';
  if (!D4.some(([dx, dz]) => topAt(x + dx, z + dz) > SEA_TOP)) return 'alone';
  return null;
}
export function placeLand(save, x, z, topAt) {
  if (landWhyNot(save, x, z, topAt) !== null) return null;
  const s = cloneSave(save); s.counts.land -= 1; s.land.push([x, z]); return s;
}
/* null when the land block at (x, z) may be taken back, else 'not', 'holds' (blocks stand on it) or 'strand' */
export function landTakeWhyNot(save, x, z, topAt) {
  if (!save.land.some(c => c[0] === x && c[1] === z)) return 'not';
  if (save.landBuilt.some(b => b[0] === x && b[2] === z)) return 'holds';
  const rest = new Set(save.land.filter(c => !(c[0] === x && c[1] === z)).map(c => key(c[0], c[1])));
  const all = new Set(save.land.map(c => key(c[0], c[1])));
  const natural = (a, b) => !all.has(key(a, b)) && topAt(a, b) > SEA_TOP;
  // every remaining made column must still reach natural ground through made columns
  const ok = new Set();
  for (const k of rest) {
    if (ok.has(k)) continue;
    const seen = new Set([k]), q = [k.split(',').map(Number)]; let found = false;
    while (q.length && !found) {
      const [a, b] = q.pop();
      for (const [dx, dz] of D4) {
        const na = a + dx, nb = b + dz, nk = key(na, nb);
        if (natural(na, nb) || ok.has(nk)) { found = true; break; }
        if (rest.has(nk) && !seen.has(nk)) { seen.add(nk); q.push([na, nb]); }
      }
    }
    if (!found) return 'strand';
    for (const s of seen) ok.add(s);
  }
  return null;
}
export function takeLand(save, x, z, topAt) {
  if (landTakeWhyNot(save, x, z, topAt) !== null) return null;
  const s = cloneSave(save); s.land = s.land.filter(c => !(c[0] === x && c[1] === z)); s.counts.land += 1; return s;
}
export const LAND_LINES = {
  empty: 'You have no land blocks yet. Win them in a super round, or buy a pack from Mommy.',
  cap: 'That is all the land the island can hold.',
  edge: 'That is too far out to sea.',
  river: 'The river needs its water.',
  sealed: 'Land cannot go there.',
  bridge: 'Fix the bridge first, then you can build land further out.',
  notwater: 'Land blocks go on the water, next to land.',
  alone: 'Put land next to land.',
  holds: 'Take the blocks on top back first.',
  strand: 'Other land needs this one to stay joined on.',
};
export { LAND_H, PLOT };
