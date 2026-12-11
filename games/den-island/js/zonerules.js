/* Den Island remake (Stream D): where robot zones may sit (pure). A zone centre stays at least r + leash + 2 from every
   place footprint, lair and path crossing (spec §4.1), inside its own region, and off the mesa and Beacon Hill. */
import { LEARN, HOUSES, STALLS, HEDGE, WORKSHOP, MESA, VILLAGE } from './layout.js';
import { PLOTS } from './state.js';
import { FARM } from './farm.js';
import { PIER } from './fishing.js';
import { APRON } from './deep.js';
import { RUMBLE } from './rumble.js';
import { HAYWIRE_MOVE } from './fight.js';
import { LAIRS, REGIONS, regionAt } from './regions.js';

/* how far past r a haywire robot may chase the hero: a zone may set its own (the remake zones keep it short) */
export const leashOf = zone => (zone.leash ?? HAYWIRE_MOVE.leash);
const plot = p => ({ x0: p.x0, x1: p.x0 + p.w - 1, z0: p.z0, z1: p.z0 + p.d - 1 });
/* every place a child goes to do something: rectangles (x0..x1, z0..z1) and circles (x, z, r) */
export const FOOTPRINTS = [
  ...LEARN.map(l => ({ id: 'learn-' + l.id, x0: l.x0, x1: l.x1, z0: l.z0, z1: l.z1 })),
  ...HOUSES.map(h => ({ id: 'house-' + h.id, x0: h.x0, x1: h.x1, z0: h.z0, z1: h.z1 })),
  { id: 'shop', ...STALLS.shop }, { id: 'trader', ...STALLS.trader },
  { id: 'garden', ...HEDGE }, { id: 'workshop', x0: WORKSHOP.x0, x1: WORKSHOP.x1, z0: WORKSHOP.z0, z1: WORKSHOP.z1 },
  { id: 'farm', x0: FARM.x0, x1: FARM.x1, z0: FARM.z0, z1: FARM.z1 }, { id: 'pier', x0: PIER.x0, x1: PIER.x1, z0: PIER.z0, z1: PIER.z1 },
  { id: 'deep', ...APRON }, { id: 'rumble', x: RUMBLE.x, z: RUMBLE.z, r: RUMBLE.ring + 2 },
  { id: 'plot-meadow', ...plot(PLOTS.meadow) }, { id: 'plot-beach', ...plot(PLOTS.beach) },
  { id: 'portal', x: 30.5, z: 49.5, r: 1 },
];
/* where the main paths meet or turn (spec §3.2 PATHS) */
export const CROSSINGS = [
  { id: 'east-meadow', x: 36.5, z: 61.5 }, { id: 'east-north', x: 62.5, z: 61.5 }, { id: 'north-highland', x: 62.5, z: 38.5 },
  { id: 'highland-pool', x: 79.5, z: 38.5 }, { id: 'east-cove', x: 96.5, z: 61.5 }, { id: 'meadow-turn', x: 36.5, z: 110.5 },
  { id: 'cove-rumble', x: 96.5, z: 82.5 },
];
export const lairList = () => (Array.isArray(LAIRS) ? LAIRS : Object.values(LAIRS));
const rectD = (x, z, f) => Math.hypot(Math.max(f.x0 - x, 0, x - (f.x1 + 1)), Math.max(f.z0 - z, 0, z - (f.z1 + 1)));
const dist = (x, z, f) => (f.r != null && f.x0 == null ? Math.max(0, Math.hypot(x - f.x, z - f.z) - f.r) : rectD(x, z, f));
/* why a zone breaks the rule (empty list: it is fine) */
export function zoneProblems(zone) {
  const out = [], need = zone.r + leashOf(zone) + 2;
  for (const f of FOOTPRINTS) if (dist(zone.x, zone.z, f) < need) out.push(f.id);
  for (const l of lairList()) if (Math.hypot(zone.x - l.x, zone.z - l.z) - l.r < need) out.push('lair-' + (l.id || l.region));
  for (const c of CROSSINGS) if (Math.hypot(zone.x - c.x, zone.z - c.z) < need) out.push('crossing-' + c.id);
  if (rectD(zone.x, zone.z, MESA) < zone.r + 1) out.push('mesa');
  const beacon = Array.isArray(REGIONS) ? REGIONS.find(r => r.id === 'beacon') : REGIONS.beacon;   // remake A: REGIONS is keyed by id
  if (beacon && rectD(zone.x, zone.z, beacon) < zone.r + 1) out.push('beacon-hill');
  if (zone.region && regionAt(zone.x, zone.z) !== zone.region) out.push('region');
  if (Math.hypot(zone.x - VILLAGE.x, zone.z - VILLAGE.z) < 16 + zone.r) out.push('village');
  return out;
}
