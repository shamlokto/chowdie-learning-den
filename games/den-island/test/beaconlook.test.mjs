// The Friend Beacon's light beam and edge marker: the story-to-look rule and where the marker sits (beaconlook.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BEAM, MARK, beamLook, edgeSpot, markShown, NEAR } from '../js/beaconlook.js';
import { BEACON } from '../js/regions.js';

const save = (gems, ch = 1) => ({ saga: { ch, gems } });

test('the beam stands on the Beacon, above the finial', () => {
  assert.equal(BEAM.x, BEACON.x); assert.equal(BEAM.z, BEACON.z);
  assert.ok(BEAM.base >= BEACON.lamp.y + 4.9);
});

test('the beam is dim and cool before any gem, and grows brighter, taller and more golden with each gem', () => {
  const looks = [[], ['leaf'], ['leaf', 'gear'], ['leaf', 'gear', 'snow'], ['leaf', 'gear', 'snow', 'ink']].map(g => beamLook(save(g)));
  assert.deepEqual(looks.map(l => l.gems), [0, 1, 2, 3, 4]);
  assert.equal(looks[0].strength, 0.5); assert.equal(looks[0].color, '#B8C6E6');
  assert.equal(looks[4].strength, 1); assert.equal(looks[4].color, '#FFD45A');
  for (let i = 1; i < 5; i++) {
    assert.ok(looks[i].strength > looks[i - 1].strength, `strength ${i}`);
    assert.ok(looks[i].height > looks[i - 1].height, `height ${i}`);
  }
});

test('the beam counts only the gems the Beacon knows, in any order; old saves and the finale are safe', () => {
  assert.equal(beamLook(save(['ink', 'zzz'])).gems, 1);
  assert.equal(beamLook(save(['ink', 'snow', 'gear', 'leaf'])).gems, 4);
  assert.equal(beamLook({}).gems, 0); assert.equal(beamLook(null).gems, 0); assert.equal(beamLook({ saga: {} }).gems, 0);
  assert.equal(beamLook(save([], 5)).strength, 1);   // finale done: full gold
});

test('the marker points the way: right, left, up, and down when the Beacon is straight behind', () => {
  const W = 1280, H = 800;
  const r = edgeSpot(10, 0, W, H), l = edgeSpot(-10, 0, W, H), u = edgeSpot(0, 10, W, H), d = edgeSpot(0, 0, W, H);
  assert.ok(r.x > W / 2 && r.y === H / 2 && r.angle === 0, JSON.stringify(r));
  assert.ok(l.x < W / 2 && Math.abs(l.angle) === 180, JSON.stringify(l));
  assert.ok(u.y < H / 2 && u.angle === -90, JSON.stringify(u));
  assert.ok(d.y > H / 2 && d.angle === 90, JSON.stringify(d));
  for (const s of [r, l, u, d]) assert.ok(s.x - MARK / 2 >= 0 && s.x + MARK / 2 <= W && s.y - MARK / 2 >= 0 && s.y + MARK / 2 <= H);
});

test('the marker slides in clear of a HUD box it would cover', () => {
  const W = 390, H = 844, box = { x: 268, y: 215, width: 110, height: 110 };   // a phone's map
  const s = edgeSpot(10, 4, W, H, [box]);
  const clear = s.x + MARK / 2 <= box.x || s.x - MARK / 2 >= box.x + box.width || s.y + MARK / 2 <= box.y || s.y - MARK / 2 >= box.y + box.height;
  assert.ok(clear, JSON.stringify(s));
  assert.equal(s.angle, edgeSpot(10, 4, W, H).angle);   // still points the same way
});

test('the marker shows only while the Beacon is off screen, the hero is away and nothing is open', () => {
  assert.equal(markShown({ onScreen: false, dist: 80, busy: false }), true);
  assert.equal(markShown({ onScreen: true, dist: 80, busy: false }), false);
  assert.equal(markShown({ onScreen: false, dist: NEAR - 1, busy: false }), false);
  assert.equal(markShown({ onScreen: false, dist: 80, busy: true }), false);
});
