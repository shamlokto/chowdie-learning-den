/* Den Island remake: the regions (pure). STUB by Stream D, with the names and numbers of the spec (§3.2), so the robots,
   lairs and finale can code against them before Stream A's real module lands. At merge, Stream A's regions.js wins. */
export const REGIONS = [
  { id: 'cove', x0: 0, x1: 47, z0: 0, z1: 43, chapter: 0 },
  { id: 'village', x0: 0, x1: 48, z0: 47, z1: 74, chapter: 0 },
  { id: 'beacon', x0: 86, x1: 108, z0: 40, z1: 62, chapter: 5 },
  { id: 'frost', x0: 48, x1: 127, z0: 0, z1: 41, chapter: 3 },
  { id: 'gear', x0: 40, x1: 86, z0: 48, z1: 92, chapter: 2 },
  { id: 'ink', x0: 87, x1: 127, z0: 63, z1: 127, chapter: 4 },
  { id: 'meadows', x0: 0, x1: 86, z0: 75, z1: 127, chapter: 1 },
];
export function regionAt(x, z) {
  for (const r of REGIONS) if (x >= r.x0 && x <= r.x1 + 0.999 && z >= r.z0 && z <= r.z1 + 0.999) return r.id;
  return 'meadows';
}
export const LAIRS = {
  meadows: { id: 'meadows', region: 'meadows', name: 'Picnic Hill', x: 30.5, z: 108.5, r: 6, boss: 'chonkking' },
  gear: { id: 'gear', region: 'gear', name: 'Workshop Yard', x: 43.5, z: 79.5, r: 6, boss: 'magnet' },
  frost: { id: 'frost', region: 'frost', name: 'Frost Pool', x: 80.5, z: 16.5, r: 6, boss: 'snowglobe' },
  ink: { id: 'ink', region: 'ink', name: 'Shipwreck Beach', x: 110.5, z: 114.5, r: 6, boss: 'inkblot' },
  beacon: { id: 'beacon', region: 'beacon', name: 'Beacon Top', x: 97.5, z: 51.5, r: 6, boss: 'robodaddy', y: 13 },
};
export const BEACON = { x0: 95, x1: 99, z0: 47, z1: 50, y0: 13, y1: 27, rings: [17, 20, 23, 26] };
export const REGION_COLOR = { meadows: '#F6A6C1', gear: '#E9964A', frost: '#8FD3F4', ink: '#9B7BD8', beacon: '#FFD45A', cove: '#9BD77A', village: '#9BD77A' };
export const REGION_NAME = { cove: 'Den Cove', village: 'Sunny Village', meadows: 'Blossom Meadows', gear: 'Gearwork Canyon', frost: 'Frostpeak Falls', ink: 'Inkwater Cove', beacon: 'Beacon Hill' };
