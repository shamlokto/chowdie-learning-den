/* Den Island remake (Stream A): the one-time land refund. The new map reshapes some ground (the Frostpeak highland, Beacon
   Hill, Inkblot's ship, the lair yards, the paths and the arches); a land column a child made there, and every block built
   on it, goes back to the bag (land to counts.land, each block to its type), so nothing is lost. Pure: a new save back.
   Runs once per save (saga.landFixed), and only touches land and landBuilt. */
import { REGIONS, LAIRS, PATHS, ARCHES, archCells } from './regions.js';
import { SHIP, POOL, RIVER } from './regionworld.js';

export const REFUND_TOAST = 'The island changed! Your blocks are safe in your bag.';
const inBox = (x, z, r, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;

/* is column (x, z) inside ground the remake reshaped? */
export function reshaped(x, z) {
  if (inBox(x, z, REGIONS.frost) || inBox(x, z, REGIONS.beacon)) return true;
  if (inBox(x, z, SHIP, 1) || inBox(x, z, POOL) || RIVER.some(r => inBox(x, z, r))) return true;
  if (Object.values(LAIRS).some(l => Math.hypot(x + 0.5 - l.x, z + 0.5 - l.z) <= l.r + 1.5)) return true;
  if (PATHS.some(p => { const [a, b, c, d] = p.cells; return x >= a && x <= c && z >= b && z <= d; })) return true;
  if (ARCHES.some(a => [...archCells(a).posts, ...archCells(a).beam].some(([cx, , cz]) => cx === x && cz === z))) return true;
  return false;
}

let last = null;   // the latest refund this page made (main.js shows the toast once)
/* { save, refunded: { land, blocks: { type: n } } | null, toast } — save is a fresh object when anything changed */
export function refundLand(save) {
  if (!save || typeof save !== 'object') return { save, refunded: null, toast: null };
  const saga = save.saga && typeof save.saga === 'object' ? save.saga : null;
  if (saga && saga.landFixed === true) return { save, refunded: null, toast: null };
  const land = Array.isArray(save.land) ? save.land : [], built = Array.isArray(save.landBuilt) ? save.landBuilt : [];
  const gone = new Set(land.filter(c => Array.isArray(c) && reshaped(c[0], c[1])).map(c => c[0] + ',' + c[1]));
  const out = { ...save, saga: { ...(saga || {}), landFixed: true } };
  if (!gone.size) return { save: out, refunded: null, toast: null };
  const counts = { ...(save.counts || {}) }, blocks = {};
  const keepBuilt = [];
  for (const b of built) {
    if (Array.isArray(b) && gone.has(b[0] + ',' + b[2])) { const t = b[3]; if (typeof t === 'string') { counts[t] = (counts[t] || 0) + 1; blocks[t] = (blocks[t] || 0) + 1; } }
    else keepBuilt.push(b);
  }
  counts.land = (counts.land || 0) + gone.size;
  out.counts = counts;
  out.land = land.filter(c => !(Array.isArray(c) && gone.has(c[0] + ',' + c[1])));
  out.landBuilt = keepBuilt;
  last = { land: gone.size, blocks };
  return { save: out, refunded: last, toast: REFUND_TOAST };
}
/* the last refund made on this page, once (then null) */
export function takeRefund() { const r = last; last = null; return r; }
