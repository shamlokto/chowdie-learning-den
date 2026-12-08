import test from 'node:test';
import assert from 'node:assert/strict';
import { stepRobot, contactHit, GIFTS, zoneOf } from '../js/robots.js';
import { HAYWIRE_MOVE, CONTACT } from '../js/fight.js';
import { ROBOT_ZONES } from '../js/layout.js';
import { dwellStep } from '../js/places/hawker.js';

const seeded = s => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);

test('a haywire robot never leaves its leash in 10 minutes with the hero circling', () => {
  for (const zone of ROBOT_ZONES) {
    let r = { x: zone.x, z: zone.z, face: 0, haywire: true, stunned: 0, goal: null, wait: 0 };
    const rng = seeded(7), dt = 1 / 60;
    let max = 0;
    for (let i = 0; i < 36000; i++) {
      const a = i * dt * 0.4, rad = zone.r + 3 + 6 * Math.sin(i * dt * 0.05);
      r = stepRobot(r, dt, { x: zone.x + Math.cos(a) * rad, z: zone.z + Math.sin(a) * rad }, zone, rng);
      max = Math.max(max, Math.hypot(r.x - zone.x, r.z - zone.z));
    }
    assert.ok(max <= zone.r + HAYWIRE_MOVE.leash + 1e-9, zone.id + ' ' + max);
  }
});

test('approaches at 1.6 and a hero walking away at 4.3 always gets away', () => {
  const zone = zoneOf('east'), dt = 1 / 60;
  let r = { x: zone.x, z: zone.z, face: 0, haywire: true, stunned: 0, goal: null, wait: 0 };
  let h = { x: zone.x + 3, z: zone.z };
  r = stepRobot(r, 1, h, zone, Math.random);
  assert.ok(Math.abs(r.x - zone.x - HAYWIRE_MOVE.approach) < 1e-9);
  for (let i = 0; i < 600; i++) { h = { x: h.x + 4.3 * dt, z: h.z }; r = stepRobot(r, dt, h, zone, Math.random); assert.ok(Math.hypot(h.x - r.x, h.z - r.z) > CONTACT.r); }
});

test('a stunned robot stands still; a friendly one never approaches', () => {
  const zone = zoneOf('north');
  const s = stepRobot({ x: zone.x, z: zone.z, haywire: true, stunned: 2, goal: null }, 0.5, { x: zone.x + 2, z: zone.z }, zone);
  assert.equal(s.x, zone.x); assert.equal(s.stunned, 1.5);
  const rng = seeded(3);
  let f = { x: zone.x, z: zone.z, haywire: false, stunned: 0, goal: null, wait: 0 };
  const hero = { x: zone.x + 2, z: zone.z };
  let toward = 0;
  for (let i = 0; i < 6000; i++) { const b = Math.hypot(hero.x - f.x, hero.z - f.z); f = stepRobot(f, 1 / 60, hero, zone, rng); if (Math.hypot(hero.x - f.x, hero.z - f.z) < b) toward++; }
  assert.ok(Math.hypot(f.x - zone.x, f.z - zone.z) <= zone.r + 0.01);
  assert.ok(toward < 6000);   // it wanders; it never homes in
});

test('contact hits once per cooldown; friendly robots and gifts take nothing from a walker', () => {
  const r = { x: 0, z: 0, haywire: true, stunned: 0, lastHit: -Infinity };
  assert.equal(contactHit(r, { x: 0.5, z: 0 }, 10), true);
  r.lastHit = 10;
  assert.equal(contactHit(r, { x: 0.5, z: 0 }, 10.5), false);
  assert.equal(contactHit(r, { x: 0.5, z: 0 }, 10 + CONTACT.cooldown), true);
  assert.equal(contactHit({ ...r, stunned: 1, lastHit: -Infinity }, { x: 0.5, z: 0 }, 20), false);
  assert.equal(contactHit({ x: 0, z: 0, haywire: false }, { x: 0.2, z: 0 }, 20), false);
  const st = { key: null, t: 0 }, dt = 1 / 60;
  for (let x = -3; x < 3; x += 4.3 * dt) assert.equal(dwellStep(st, dt, x, 0, 4.3, [{ key: 'g0', x: 0, z: 0 }]).fire, null);
  assert.ok(GIFTS.perSession > 0 && GIFTS.every > 0);
});
