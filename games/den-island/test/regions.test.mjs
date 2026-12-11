import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS, REGION_IDS, REGION_ORDER, regionAt, REGION_NAME, REGION_COLOR, LAIRS, LAIR_IDS, BEACON, litRings, PATHS, ARCHES, archCells, CHAPTER_REGION, STORY_REGIONS, GEMS, lairByBoss } from '../js/regions.js';

test('every region has a name, a colour and a box; regionAt finds them in order', () => {
  for (const id of REGION_IDS) { assert.ok(REGION_NAME[id], id); assert.match(REGION_COLOR[id], /^#[0-9A-F]{6}$/i); assert.ok(REGIONS[id]); }
  assert.deepEqual([...REGION_ORDER].sort(), [...REGION_IDS].sort());
  assert.equal(regionAt(24, 30), 'cove');
  assert.equal(regionAt(26, 62), 'village');
  assert.equal(regionAt(97.5, 51.5), 'beacon');
  assert.equal(regionAt(80, 16), 'frost');
  assert.equal(regionAt(64, 72), 'gear');
  assert.equal(regionAt(110, 110), 'ink');
  assert.equal(regionAt(30, 108), 'meadows');
  assert.equal(regionAt(47.5, 45.5), 'meadows', 'the strait falls back to meadows');
  assert.equal(regionAt(-3, 500), 'meadows');
});

test('each lair lies in its own region; the spec colours hold', () => {
  for (const id of LAIR_IDS) assert.equal(regionAt(LAIRS[id].x, LAIRS[id].z), LAIRS[id].region, id);
  assert.equal(REGION_COLOR.meadows, '#F6A6C1'); assert.equal(REGION_COLOR.beacon, '#FFD45A');
  assert.equal(lairByBoss('magnet').id, 'gear'); assert.equal(lairByBoss('nobody'), null);
  assert.deepEqual(STORY_REGIONS.map(r => CHAPTER_REGION[STORY_REGIONS.indexOf(r) + 1]), STORY_REGIONS);
  assert.deepEqual(Object.keys(GEMS), STORY_REGIONS);
});

test('the beacon stands on Beacon Top, clear of the yard, its rings in chapter order', () => {
  const y = LAIRS.beacon;
  assert.equal(regionAt(BEACON.x, BEACON.z), 'beacon');
  for (let x = BEACON.x0; x <= BEACON.x1; x++) for (let z = BEACON.z0; z <= BEACON.z1; z++) {
    const dx = Math.max(Math.abs(x + 0.5 - y.x) - 0.5, 0), dz = Math.max(Math.abs(z + 0.5 - y.z) - 0.5, 0);
    assert.ok(Math.hypot(dx, dz) > y.r, `tower cell ${x},${z} clear of the yard`);
  }
  assert.deepEqual(BEACON.rings.map(r => r.region), STORY_REGIONS);
  assert.deepEqual(litRings({}), [false, false, false, false]);
  assert.deepEqual(litRings({ saga: { gems: ['snow', 'leaf', 'bogus'] } }), [true, false, true, false]);
});

test('paths are two wide and inside the map; arches have two posts and a beam', () => {
  for (const p of PATHS) { const [x0, z0, x1, z1] = p.cells; assert.ok(Math.min(x1 - x0, z1 - z0) === 1, p.id); assert.ok(x0 >= 0 && z0 >= 0 && x1 < 128 && z1 < 128); }
  for (const a of ARCHES) { const c = archCells(a); assert.equal(c.posts.length, 6); assert.equal(c.beam.length, 4); }
});
