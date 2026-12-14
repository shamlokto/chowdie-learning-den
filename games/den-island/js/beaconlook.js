/* Den Island beta: how the Friend Beacon's light beam looks, and where its edge marker sits (pure: tests read it).
   The beam is dim and cool before any gem comes back, and grows taller, brighter and more golden with each gem
   (four gems, or the finale done: full gold). The marker is a small badge at the edge of the view that points at the
   Beacon while it is off screen. */
import { BEACON, litRings } from './regions.js';

const DIM = '#B8C6E6', GOLD = '#FFD45A';
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

/* the beam: from just above the finial up into the sky */
export const BEAM = { x: BEACON.x, z: BEACON.z, base: BEACON.lamp.y + 5, width: 6 };

/* save -> { gems: 0..4, strength: 0..1, color: '#RRGGBB', height } */
export function beamLook(save) {
  const done = !!(save && save.saga && save.saga.ch >= 5);
  const gems = done ? 4 : litRings(save).filter(Boolean).length;
  const t = gems / 4, a = hex(DIM), b = hex(GOLD);
  return {
    gems,
    strength: Math.round((0.5 + 0.5 * t) * 1000) / 1000,
    color: toHex(a.map((v, i) => v + (b[i] - v) * t)),
    height: 36 + 9 * gems,
  };
}

/* where the marker sits: (cx, cy) is the Beacon's direction in camera space (x right, y up; the same direction on
   screen whether it is in front or behind). It sits on an ellipse inside a w x h view; if it would cover a HUD box in
   avoid ([{x, y, width, height}]: the buttons, the map, the banner, the dock), it slides in toward the middle until it
   is clear. angle: the arrow's turn in screen degrees (0 = right, 90 = down). */
export const MARK = 48;
export function edgeSpot(cx, cy, w, h, avoid = []) {
  const a = (Math.abs(cx) < 1e-6 && Math.abs(cy) < 1e-6) ? -Math.PI / 2 : Math.atan2(cy, cx);
  const rx = w * 0.36, ry = h * 0.32, half = MARK / 2 + 6;
  const hits = (x, y) => avoid.some(r => x + half > r.x && x - half < r.x + r.width && y + half > r.y && y - half < r.y + r.height);
  let x = 0, y = 0;
  for (let k = 1; k >= 0.3; k -= 0.05) {
    x = Math.round(w / 2 + rx * k * Math.cos(a)); y = Math.round(h / 2 - ry * k * Math.sin(a));
    if (!hits(x, y)) break;
  }
  return { x, y, angle: Math.round(-a * 180 / Math.PI) };
}

/* the marker shows only while the Beacon is off screen, the hero is away from Beacon Top, and nothing else is open */
export const NEAR = 18;
export function markShown({ onScreen, dist, busy }) {
  return !onScreen && !busy && dist > NEAR;
}
