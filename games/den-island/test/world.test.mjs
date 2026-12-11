import test from 'node:test';
import assert from 'node:assert/strict';
import { World, generate, floorAt, reachable, chunkVisible, B, N as WN } from '../js/world.js';
import { N, HOME, BRIDGE, VILLAGE, GATE, LOOKOUT, BOULDER, MINE_INSIDE, VILLAGERS, REPAIRS, CHEST, HOUSES, CULL_FAR, FOG, ROBOT_ZONES, ROBOT_SPAWNS, ARENA, DASH_SPOT, BADDIE_SPOT, DADDY_SPOT } from '../js/layout.js';
import { KINDS } from '../js/fight.js';

/* Den Island 1's home island, hashed on the 48 x 48 map before the map grew: a (h * 31 + id) >>> 0 fold of world.get over
   x 0..47, then y 0..27, then z 0..42 (z 43 onwards is left out: the bridge stub sits at z 43). */
const HOME_HASH = 1620445519;   // more-to-do M2: the home plot grew to 12 x 12 and the sample question moved 2 west (was 607632231)
const homeHash = w => { let h = 0; for (let x = 0; x < 48; x++) for (let y = 0; y < 28; y++) for (let z = 0; z <= 42; z++) h = (h * 31 + w.get(x, y, z)) >>> 0; return h; };

const fresh = () => { const w = new World(); const info = generate(w); return { w, info }; };
const { w, info } = fresh();
const withBridge = () => { const r = fresh(); for (const [x, y, z] of BRIDGE.cells) r.w.set(x, y, z, B.PLANKS); return r; };
const at = p => ({ x: p.x, z: p.z });

test('the map is 128 x 128 and the home island is unchanged', () => {
  assert.equal(N, 128); assert.equal(WN, 128); assert.equal(HOME, 48);
  assert.equal(homeHash(w), HOME_HASH);
});

test('the village is cut off until the bridge is built', () => {
  assert.equal(reachable(w, info.start, VILLAGE), false);
  const { w: w2 } = withBridge();
  assert.equal(reachable(w2, info.start, VILLAGE), true);
});

test('the bridge gap is open water and the stubs stand at walking height', () => {
  for (const [x, y, z] of BRIDGE.cells) assert.equal(w.get(x, y, z), 0, `bridge cell ${x},${y},${z} starts empty`);
  assert.equal(floorAt(w, 24.5, 43.5, 6), 6, 'home stub');
  assert.equal(floorAt(w, 24.5, 47.5, 6), 6, 'mainland bank');
});

test('the gate closes the lookout; the boulder closes the mine', () => {
  const { w: w2 } = withBridge();
  assert.equal(reachable(w2, info.start, LOOKOUT), false);
  assert.equal(reachable(w2, info.start, CHEST), false);
  for (const [x, y, z] of GATE.cells) assert.equal(w2.get(x, y, z), B.GATE);
  for (const [x, y, z] of GATE.cells) w2.set(x, y, z, 0);
  assert.equal(reachable(w2, info.start, LOOKOUT), true);
  assert.equal(reachable(w2, info.start, CHEST), true);
  assert.equal(reachable(w2, info.start, MINE_INSIDE), false);
  for (const [x, y, z] of BOULDER.cells) assert.equal(w2.get(x, y, z), B.HARDROCK);
  for (const [x, y, z] of BOULDER.cells) w2.set(x, y, z, 0);
  assert.equal(reachable(w2, info.start, MINE_INSIDE), true, 'the mine opens once the boulder is gone (wave 2)');
});

test('home places and every villager spot stand on land reachable from the start (bridge built)', () => {
  const { w: w2 } = withBridge();
  for (const p of [{ x: 36, z: 35 }, { x: 15.5, z: 25.5 }, { x: info.bridge.x + 0.5, z: info.bridge.z + 5 }]) assert.equal(reachable(w2, info.start, p), true, JSON.stringify(p));
  for (const v of VILLAGERS.filter(v => v.role !== 'mine')) assert.equal(reachable(w2, info.start, at(v)), true, v.id);
  for (const [x, y, z] of BOULDER.cells) w2.set(x, y, z, 0);   // Digby waits in the mine, behind the boulder
  for (const v of VILLAGERS) assert.equal(reachable(w2, info.start, at(v)), true, v.id);
  assert.equal(reachable(w2, info.start, BOULDER.sign), true, 'the boulder sign');
});

test('the bridge and its home stub are more than radius + 1 from every place anchor', () => {
  const places = [{ x: 36, z: 35, r: 7.5 }, { x: 15.5, z: 25.5, r: 5.5 }, { x: info.bridge.x + 0.5, z: info.bridge.z + 1, r: 7.5 }];
  const cells = [...BRIDGE.cells, [24, 5, 43], [25, 5, 43]];
  for (const p of places) for (const [x, , z] of cells) {
    assert.ok(Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) > p.r + 1, `${x},${z} vs ${p.x},${p.z}`);
  }
});

test('village houses stand whole (the repair holes open only when the villagers arrive)', () => {
  for (const id of ['mango', 'toffee']) for (const [x, y, z] of REPAIRS[id]) assert.notEqual(w.get(x, y, z), 0, `${id} ${x},${y},${z}`);
  assert.equal(HOUSES.length, 4);
  assert.deepEqual(info.houses.map(h => h.id), HOUSES.map(h => h.id));
});

test('chunkVisible uses the nearest point of the chunk', () => {
  assert.equal(chunkVisible(0, 0, 8, 8, 1), true); assert.equal(chunkVisible(3, 0, 8, 8, 30), false); assert.equal(chunkVisible(1, 0, 8, 8, 9), true);
  assert.equal(chunkVisible(1, 1, 8, 8, 11), false); assert.equal(chunkVisible(1, 1, 8, 8, 11.4), true);   // corner (16, 16) is 11.31 away
});

test('the fog ends before the cull distance, so no chunk visibly pops', () => {
  assert.ok(FOG.far <= CULL_FAR); assert.ok(FOG.near < FOG.far);
});

test('floorAt keeps its rules: no floor at sea level, two blocks of headroom, a blocked cell', () => {
  assert.equal(floorAt(w, -1, 5, 10), null);
  assert.equal(floorAt(w, info.start.x, info.start.z, 30), 6);
  assert.equal(floorAt(w, info.start.x, info.start.z, 30, (x, z) => x === 24 && z === 40), null);
  assert.equal(floorAt(w, 5.5, 5.5, 30), null, 'open sea');
});

/* ---------- wave 2: the mine ---------- */
import { MINE_ROOMS, MINE_DOORS, MINE_LEDGE } from '../js/layout.js';
import { mineCells } from '../js/mine.js';
const ctr = r => ({ x: (r.x0 + r.x1) / 2 + 0.5, z: (r.z0 + r.z1) / 2 + 0.5 });
const clear = (w2, cells) => { for (const [x, y, z] of cells) w2.set(x, y, z, 0); };
const openWorld = () => { const r = withBridge(); clear(r.w, GATE.cells); return r; };

test('the boulder closes the mine; each door closes the next room, even with Bouncy Tea', () => {
  const { w: w2, info: i2 } = openWorld();
  assert.equal(reachable(w2, i2.start, MINE_INSIDE, { stepUp: 2 }), false);
  clear(w2, BOULDER.cells);
  assert.equal(reachable(w2, i2.start, ctr(MINE_ROOMS[0])), true);
  for (const s of [1, 2]) assert.equal(reachable(w2, i2.start, ctr(MINE_ROOMS[1]), { stepUp: s }), false, `room 2 stepUp ${s}`);
  clear(w2, MINE_DOORS.tough.cells);
  assert.equal(reachable(w2, i2.start, ctr(MINE_ROOMS[1])), true);
  for (const s of [1, 2]) assert.equal(reachable(w2, i2.start, ctr(MINE_ROOMS[2]), { stepUp: s }), false, `room 3 stepUp ${s}`);
  clear(w2, MINE_DOORS.deep.cells);
  assert.equal(reachable(w2, i2.start, ctr(MINE_ROOMS[2])), true);
});
test('Bouncy Tea opens no wave 1 lock', () => {
  assert.equal(reachable(w, info.start, VILLAGE, { stepUp: 2 }), false, 'bridge unbuilt');
  const { w: w2 } = withBridge();
  assert.equal(reachable(w2, info.start, LOOKOUT, { stepUp: 2 }), false, 'gate shut');
  assert.equal(reachable(w2, info.start, CHEST, { stepUp: 2 }), false, 'gate shut');
});
test('with every treasure present and every rock dug, every room centre is reachable from MINE_INSIDE', () => {
  const { w: w2 } = openWorld();
  clear(w2, BOULDER.cells); clear(w2, MINE_DOORS.tough.cells); clear(w2, MINE_DOORS.deep.cells);
  for (const r of MINE_ROOMS) assert.equal(reachable(w2, MINE_INSIDE, ctr(r)), true, `room ${r.id} with every lump`);
  clear(w2, mineCells().filter(c => c.kind === 'rock').map(c => [c.x, c.y, c.z]));
  for (const r of MINE_ROOMS) assert.equal(reachable(w2, MINE_INSIDE, ctr(r)), true, `room ${r.id}`);
});
test('the ledge top is reachable with stepUp 2 and not with stepUp 1; Bouncy Tea never climbs out of the mine', () => {
  const { w: w2 } = openWorld();
  clear(w2, BOULDER.cells); clear(w2, MINE_DOORS.tough.cells);
  const top = { x: MINE_LEDGE.x1 + 0.5, z: MINE_LEDGE.z0 + 0.5 };
  assert.equal(reachable(w2, MINE_INSIDE, top, { stepUp: 1 }), false);
  assert.equal(reachable(w2, MINE_INSIDE, top, { stepUp: 2 }), true);
  // with the deep door shut, room 3 stays shut even from the ledge and its treasure tops
  assert.equal(reachable(w2, MINE_INSIDE, ctr(MINE_ROOMS[2]), { stepUp: 2 }), false);
});
test('mine voxels: every cell is written, the floor is mine floor', () => {
  for (const c of mineCells()) assert.notEqual(w.get(c.x, c.y, c.z), 0, `cell ${c.i}`);
  for (const r of MINE_ROOMS) assert.equal(w.get(r.x0 + 3, 5, r.z0 + 3), B.MINEFLOOR);
  assert.equal(floorAt(w, ctr(MINE_ROOMS[1]).x, ctr(MINE_ROOMS[1]).z, 30), 6);
});

import { WORKSHOP } from '../js/layout.js';
test('workshop: a shut stone, brick and plank hut with a chimney within 12 of the boulder; the boulder and the sign stay reachable', () => {
  const c = WORKSHOP.chimney;
  assert.equal(w.get(c.x, c.y, c.z), B.CUTSTONE, 'chimney top');
  assert.ok(Math.hypot(c.x - BOULDER.cells[0][0], c.z - BOULDER.cells[0][2]) <= 12);
  const walls = new Set();
  for (let z = WORKSHOP.z0; z <= WORKSHOP.z1; z++) for (let x = WORKSHOP.x0; x <= WORKSHOP.x1; x++) for (let y = 6; y <= 8; y++) walls.add(w.get(x, y, z));
  for (const b of [B.PLANKS, B.BRICK, B.CUTSTONE]) assert.ok(walls.has(b));
  for (let y = 6; y <= 8; y++) assert.notEqual(w.get(WORKSHOP.x1, y, Math.floor(WORKSHOP.z)), 0, 'the door is shut');
  const { w: w2, info: i2 } = withBridge();
  assert.equal(reachable(w2, i2.start, { x: WORKSHOP.x, z: WORKSHOP.z }), false, 'no way in');
  const bx = BOULDER.cells[0][0] - 1.5, bz = BOULDER.cells[0][2] + 0.5;
  assert.equal(reachable(w2, i2.start, { x: bx, z: bz }), true, 'the boulder face');
  assert.equal(reachable(w2, i2.start, { x: WORKSHOP.x1 + 1.5, z: WORKSHOP.z }), true, 'the workshop door step');
});

/* ---------- wave 3 ---------- */
test('robot zones are wild: reachable after the bridge, away from home, the village and the lookout', () => {
  const { w: w2 } = withBridge();
  for (const z of ROBOT_ZONES) {
    assert.equal(reachable(w2, info.start, z), true, z.id);
    assert.ok(!(z.x - z.r - 7 < HOME && z.z - z.r - 7 < HOME), z.id);                 // the leash never reaches the home island
    assert.ok(Math.hypot(z.x - VILLAGE.x, z.z - VILLAGE.z) >= 16 + z.r, z.id);          // nor the village square
    assert.ok(Math.hypot(z.x - LOOKOUT.x, z.z - LOOKOUT.z) >= 10 + z.r, z.id);
    assert.ok(Math.hypot(z.x - ARENA.x, z.z - ARENA.z) >= ARENA.r + z.r + 14, z.id);   // nor the boss arena
  }
});
test('the arena and the Dash/Baddie spots are reachable once the mine is open', () => {
  const { w: w2 } = withBridge();
  for (const [x, y, z] of BOULDER.cells) w2.set(x, y, z, 0);
  for (const p of [ARENA, DASH_SPOT, BADDIE_SPOT, DADDY_SPOT]) assert.equal(reachable(w2, info.start, p), true, JSON.stringify(p));
  for (const p of [DASH_SPOT, BADDIE_SPOT, DADDY_SPOT]) for (const v of VILLAGERS) assert.ok(Math.hypot(p.x - v.x, p.z - v.z) > 3.5, v.id);
  assert.ok(Math.hypot(ARENA.x - WORKSHOP.x, ARENA.z - WORKSHOP.z) < 14, 'the arena sits by the workshop');
  for (let a = 0; a < 16; a++) assert.equal(floorAt(w2, ARENA.x + Math.cos(a) * ARENA.r, ARENA.z + Math.sin(a) * ARENA.r, 8), 6, 'the arena is flat');
});
test('every spawn names a zone and a kind; the first zone holds all four haywire kinds', () => {
  const ids = new Set();
  for (const s of ROBOT_SPAWNS) { assert.ok(ROBOT_ZONES.some(z => z.id === s.zone), s.id); assert.ok(KINDS[s.kind], s.id); assert.match(s.id, /^[a-z]+-\d+$/); assert.ok(!ids.has(s.id)); ids.add(s.id); }
  const first = ROBOT_SPAWNS.filter(s => s.zone === ROBOT_ZONES[0].id).map(s => s.kind);
  for (const k of ['frostbot', 'sparkbot', 'clunkbot', 'wobblebot']) assert.ok(first.includes(k), k);
  for (const k of Object.keys(KINDS).filter(k => k !== 'robodaddy' && !KINDS[k].rumble)) assert.ok(ROBOT_SPAWNS.some(s => s.kind === k), k);
});

test('debug round: no tree in a robot zone (a robot on a tree top could never be reached)', () => {
  const { w } = fresh();
  for (const q of ROBOT_ZONES) for (let z = Math.floor(q.z - q.r - 3); z <= q.z + q.r + 3; z++) for (let x = Math.floor(q.x - q.r - 3); x <= q.x + q.r + 3; x++)
    if (Math.hypot(x - q.x, z - q.z) <= q.r + 3) for (let y = 0; y < 28; y++) assert.notEqual(w.get(x, y, z), B.LEAVES, `${q.id} ${x},${y},${z}`);
});

/* ---------- remake A: the regions ---------- */
import { LAIRS, ARCHES, archSpot, BEACON, regionAt, POOL, FALLS, SPIRAL_FOOT } from '../js/regions.js';
import { HILL_TOP } from '../js/regionworld.js';
test('remake: every arch and every lair is reachable on foot from home once the bridge is built (no Bouncy Tea)', () => {
  const { w: w2 } = withBridge();
  for (const a of ARCHES) assert.equal(reachable(w2, info.start, archSpot(a)), true, `arch ${a.region}`);
  for (const l of Object.values(LAIRS)) assert.equal(reachable(w2, info.start, l), true, `lair ${l.id}`);
  assert.equal(reachable(w2, SPIRAL_FOOT, LAIRS.beacon), true, 'the spiral climbs to Beacon Top');
});
test('remake: lair yards are flat at their height; the Beacon stands on the hilltop', () => {
  for (const l of Object.values(LAIRS)) for (let a = 0; a < 16; a++) {
    const x = l.x + Math.cos(a / 16 * Math.PI * 2) * (l.r - 0.6), z = l.z + Math.sin(a / 16 * Math.PI * 2) * (l.r - 0.6);
    assert.equal(floorAt(w, x, z, 20), l.y, `${l.id} at ${x.toFixed(1)},${z.toFixed(1)}`);
  }
  for (let x = BEACON.x0; x <= BEACON.x1; x++) for (let z = BEACON.z0; z <= BEACON.z1; z++) assert.equal(w.top(x, z), BEACON.y0, `tower foot ${x},${z}`);
  assert.ok(BEACON.x0 >= HILL_TOP.x0 && BEACON.x1 <= HILL_TOP.x1 && BEACON.z0 >= HILL_TOP.z0 && BEACON.z1 <= HILL_TOP.z1);
});
test('remake: the highland has snow and a waterfall into the pool; the meadows have blossom and the cove has ink', () => {
  let snow = 0, blossom = 0, ink = 0;
  for (let z = 0; z < 128; z++) for (let x = 0; x < 128; x++) {
    const t = w.top(x, z), b = w.get(x, t - 1, z);
    if (b === B.SNOW && regionAt(x, z) === 'frost') snow++;
    if (b === B.BLOSSOM && regionAt(x, z) === 'meadows') blossom++;
    if (b === B.INK && regionAt(x, z) === 'ink') ink++;
  }
  assert.ok(snow > 300, `snow ${snow}`); assert.ok(blossom > 100, `blossom ${blossom}`); assert.ok(ink > 10, `ink ${ink}`);
  for (let x = FALLS.x0; x <= FALLS.x1; x++) assert.equal(w.get(x, 6, FALLS.z), B.WATERFALL);
  assert.equal(floorAt(w, POOL.x0 + 2.5, POOL.z0 + 2.5, 20), null, 'the pool is water');
});
test('remake: no step of more than one block on the highland paths (a child never needs to jump)', () => {
  const { w: w2 } = withBridge();
  assert.equal(reachable(w2, { x: 64.5, z: 55.5 }, LAIRS.frost, { stepUp: 1 }), true);
});
