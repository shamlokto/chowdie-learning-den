import test from 'node:test';
import assert from 'node:assert/strict';
import { World, generate, floorAt, reachable, chunkVisible, B, N as WN } from '../js/world.js';
import { N, HOME, BRIDGE, VILLAGE, GATE, LOOKOUT, BOULDER, MINE_INSIDE, VILLAGERS, REPAIRS, CHEST, HOUSES, CULL_FAR, FOG } from '../js/layout.js';

/* Den Island 1's home island, hashed on the 48 x 48 map before the map grew: a (h * 31 + id) >>> 0 fold of world.get over
   x 0..47, then y 0..27, then z 0..42 (z 43 onwards is left out: the bridge stub sits at z 43). */
const HOME_HASH = 607632231;
const homeHash = w => { let h = 0; for (let x = 0; x < 48; x++) for (let y = 0; y < 28; y++) for (let z = 0; z <= 42; z++) h = (h * 31 + w.get(x, y, z)) >>> 0; return h; };

const fresh = () => { const w = new World(); const info = generate(w); return { w, info }; };
const { w, info } = fresh();
const withBridge = () => { const r = fresh(); for (const [x, y, z] of BRIDGE.cells) r.w.set(x, y, z, B.PLANKS); return r; };
const at = p => ({ x: p.x, z: p.z });

test('the map is 96 x 96 and the home island is unchanged', () => {
  assert.equal(N, 96); assert.equal(WN, 96); assert.equal(HOME, 48);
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
