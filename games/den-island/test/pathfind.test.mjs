import test from 'node:test';
import assert from 'node:assert/strict';
import { findPath, clearLine } from '../js/pathfind.js';
import { World, generate, floorAt, B } from '../js/world.js';
import { BRIDGE } from '../js/layout.js';

/* a tiny flat map with walls: '#' blocks, '.' floor at feet 6, '2' a step up to 7, '3' a 2-block step (too high) */
function grid(rows) {
  const at = (x, z) => (rows[z] || '')[x] || '#';
  return (x, z, feet) => {
    const c = at(Math.floor(x), Math.floor(z)), f = c === '.' ? 6 : c === '2' ? 7 : c === '3' ? 8 : null;
    return f !== null && f <= feet + 1.05 ? f : null;
  };
}
/* walk the waypoints in tiny steps and check every step stands on a floor (no wall crossed) */
function walk(floor, from, pts) {
  let p = { ...from };
  for (const w of pts) {
    const d = Math.hypot(w.x - p.x, w.z - p.z), n = Math.ceil(d / 0.05);
    for (let i = 1; i <= n; i++) {
      const x = p.x + (w.x - p.x) * i / n, z = p.z + (w.z - p.z) * i / n;
      const f = floor(x, z, p.y);
      if (f === null) return false;
      p = { x, z, y: f };
    }
    p = { x: w.x, z: w.z, y: p.y };
  }
  return true;
}

test('a clear tap walks straight: one waypoint, the tapped spot', () => {
  const f = grid(['......', '......', '......']);
  assert.deepEqual(findPath({ floor: f, from: { x: 0.5, z: 0.5, y: 6 }, to: { x: 5.2, z: 2.3 }, size: 6 }), [{ x: 5.2, z: 2.3 }]);
});

test('a wall in the way: the walk goes round it, every step on the floor, ending at the tapped spot', () => {
  const rows = [
    '..........',
    '..........',
    '.#######..',
    '..........',
    '..........',
  ];
  const f = grid(rows), from = { x: 3.5, z: 0.5, y: 6 }, to = { x: 3.5, z: 4.5 };
  assert.equal(clearLine(f, from, to), false);
  const p = findPath({ floor: f, from, to, size: 10 });
  assert.ok(p && p.length >= 2, JSON.stringify(p));
  assert.deepEqual(p[p.length - 1], to);
  assert.ok(walk(f, from, p), JSON.stringify(p));
});

test('no corner cutting, one-block steps only, and an unreachable spot walks as near as it can', () => {
  const f = grid([
    '...#....',
    '...#.33.',
    '...#.3..',
    '.....3..',
  ]);
  const from = { x: 0.5, z: 0.5, y: 6 };
  const p = findPath({ floor: f, from, to: { x: 7.5, z: 0.5 }, size: 8 });
  assert.ok(p && walk(f, from, p), JSON.stringify(p));
  const fenced = grid(['...#...', '...#...', '...#...']);
  const q = findPath({ floor: fenced, from, to: { x: 6.5, z: 1.5 }, size: 7 });
  assert.ok(q && q.length, 'walks to the wall side nearest the spot');
  const end = q[q.length - 1];
  assert.equal(Math.floor(end.x), 2, JSON.stringify(q));
  assert.ok(walk(fenced, from, q));
});

test('the real village: from the bridge end to Mommy\'s stall there is a walk', () => {
  const w = new World(); generate(w); for (const [x, y, z] of BRIDGE.cells) w.set(x, y, z, B.PLANKS);
  const f = (x, z, feet) => floorAt(w, x, z, feet);
  const from = { x: 24.5, z: 47.5, y: 6 };
  const p = findPath({ floor: f, from, to: { x: 22.5, z: 66.5 } });
  assert.ok(p && walk(f, from, p), JSON.stringify(p));
  const end = p[p.length - 1];
  assert.ok(Math.hypot(end.x - 22.5, end.z - 66.5) < 1, JSON.stringify(end));
});
