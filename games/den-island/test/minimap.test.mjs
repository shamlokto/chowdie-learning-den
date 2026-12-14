import test from 'node:test';
import assert from 'node:assert/strict';
import { MARKS, addMark, removeMark, marksFor, startGuide, guideStep, nextStop, arrowDeg, toMap, fromMap, colourOf, sides, SIDE, spread, ARRIVE, BRIDGE_N, BRIDGE_S, bigMarks, smallMarks, SMALL_MAP, REGION_LABELS, objectiveRegion } from '../js/minimap-rules.js';
import { World, generate, SEA, B } from '../js/world.js';
import { N, BRIDGE } from '../js/layout.js';
import { emptySave } from '../js/state.js';

const fixed = () => { const s = emptySave('p1', 'wala'); s.unlocks.bridge = [0, 1, 2, 3, 4, 5]; return s; };

test('every place mark has a unique id, an icon and a short name, and stands on land inside the map', () => {
  const w = new World(); generate(w);
  for (const [x, y, z] of BRIDGE.cells) w.set(x, y, z, B.PLANKS);
  const ids = new Set();
  for (const m of MARKS) {
    assert.ok(!ids.has(m.id), 'duplicate ' + m.id); ids.add(m.id);
    assert.ok(m.icon && m.name && m.name.length <= 14, m.id);
    assert.ok(m.x >= 0 && m.z >= 0 && m.x < N && m.z < N, m.id);
    assert.ok(w.top(Math.floor(m.x), Math.floor(m.z)) > SEA, m.id + ' is on water');
  }
  for (const id of ['home', 'bridge', 'village', 'shop', 'board', 'mine', 'story', 'pond', 'bugs', 'arena', 'plot-meadow', 'plot-garden', 'plot-beach']) assert.ok(ids.has(id), id);
});

test('addMark adds a place (or replaces one with the same id), skips junk, and removeMark takes it off', () => {
  const n = MARKS.length;
  assert.equal(addMark({ id: 'x-test', name: 'Test', icon: '⭐', x: 10, z: 10 }).open(null), true);
  assert.equal(MARKS.length, n + 1);
  addMark({ id: 'x-test', name: 'Test 2', icon: '⭐', x: 11, z: 10, open: () => false });
  assert.equal(MARKS.length, n + 1);
  assert.equal(marksFor(fixed()).find(m => m.id === 'x-test').open, false);
  addMark({ id: 'x-mini', name: 'Mini', x: 1, z: 1, mini: true }); addMark({ id: 'x-mini', name: 'Mini 2', x: 2, z: 1 });
  assert.equal(marksFor(fixed()).find(m => m.id === 'x-mini').mini, true);
  removeMark('x-mini');
  assert.equal(addMark({ id: 'bad', x: NaN, z: 1 }), null);
  assert.equal(addMark(null), null);
  addMark({ id: 'x-throw', name: 'Oops', x: 5, z: 5, open: () => { throw new Error('no'); } });
  assert.equal(marksFor(fixed()).find(m => m.id === 'x-throw').open, false);
  assert.ok(removeMark('x-test') && removeMark('x-throw'));
  assert.equal(MARKS.length, n);
});

test('only open places can be guided to: the mainland waits for the bridge, the beach plot for its deed', () => {
  const s = emptySave('p1', 'wala');
  const open = id => marksFor(s).find(m => m.id === id).open;
  assert.ok(open('home') && open('bridge'));
  assert.ok(!open('village') && !open('mine'));
  assert.equal(startGuide(s, 'village'), null);
  assert.equal(startGuide(s, 'nowhere'), null);
  const f = fixed();
  assert.ok(marksFor(f).find(m => m.id === 'village').open);
  assert.equal(startGuide(f, 'village').id, 'village');
  assert.ok(!marksFor(f).find(m => m.id === 'plot-beach').open);
  f.unlocks.beach = true;
  assert.ok(marksFor(f).find(m => m.id === 'plot-beach').open);
});

test('map maths: north is up, the arrow turns with the hero', () => {
  assert.deepEqual(toMap(64, 32, 128), { x: 64, y: 32 });
  assert.deepEqual(fromMap(50, 25, 100), { x: 64, z: 32 });
  assert.equal(arrowDeg(Math.PI), 0);          // facing -z: north, up
  assert.equal(arrowDeg(0), 180);              // facing +z: south, down
  assert.equal(arrowDeg(Math.PI / 2), 90);     // facing +x: east, right
  assert.equal(arrowDeg(-Math.PI / 2), 270);   // west, left
});

test('colours: water is blue and deeper is darker; land keeps its block colour', () => {
  const shallow = colourOf(0, 4, 4), deep = colourOf(0, 1, 4);
  assert.ok(shallow[2] > shallow[0] && deep[2] < shallow[2]);
  const grass = colourOf(B.GRASS, 6, 4);
  assert.ok(grass[1] > grass[0] && grass[1] > grass[2]);
});

test('sides: the home island floods up to the bridge, never over it', () => {
  const n = 8, tops = new Uint8Array(n * n);
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) tops[z * n + x] = z <= 2 || z >= 5 ? 6 : 0;   // land rows 0-2 and 5-7, water 3-4
  tops[3 * n + 4] = tops[4 * n + 4] = 6;                                                                    // the bridge
  const s = sides(tops, n, 4, { x: 1, z: 1 }, [[4, 5, 3], [4, 5, 4]]);
  assert.equal(s[1 * n + 1], SIDE.HOME);
  assert.equal(s[3 * n + 4], SIDE.BRIDGE);
  assert.equal(s[6 * n + 6], SIDE.MAIN);
  assert.equal(s[3 * n + 0], SIDE.WATER);
});

test('the guide walks to the bridge first when the place is across the strait, and ends on arrival', () => {
  const side = (x, z) => (z < 44 ? SIDE.HOME : z <= 46 ? SIDE.BRIDGE : SIDE.MAIN);
  const g = startGuide(fixed(), 'village');
  assert.deepEqual(nextStop({ x: 24, z: 32 }, g, side), BRIDGE_N);
  assert.deepEqual(nextStop({ x: 25, z: 45 }, g, side), { x: g.x, z: g.z });
  const home = startGuide(fixed(), 'home');
  assert.deepEqual(nextStop({ x: 30, z: 70 }, home, side), BRIDGE_S);
  const far = guideStep(g, { x: 24, z: 32 }, side);
  assert.equal(far.arrived, false);
  assert.ok(Math.abs(far.heading) < Math.PI / 2, 'heads south-ish to the bridge');
  assert.equal(guideStep(g, { x: g.x + ARRIVE - 0.5, z: g.z }, side).arrived, true);
  assert.equal(guideStep(null, { x: 0, z: 0 }), null);
});

test('spread: labels end up apart and inside the map', () => {
  const items = Array.from({ length: 12 }, (_, i) => ({ x: 100 + (i % 3) * 5, y: 100 + Math.floor(i / 3) * 5 }));
  const w = 60, h = 50, size = 360, p = spread(items, w, h, size);
  for (let i = 0; i < p.length; i++) {
    assert.ok(p[i].x >= w / 2 - 0.01 && p[i].x <= size - w / 2 + 0.01 && p[i].y >= h / 2 - 0.01 && p[i].y <= size - h / 2 + 0.01);
    for (let j = i + 1; j < p.length; j++) assert.ok(Math.abs(p[i].x - p[j].x) >= w - 0.5 || Math.abs(p[i].y - p[j].y) >= h - 0.5, `${i} and ${j} overlap`);
  }
});

test('remake: the big map hides locked marks, folds robots to one per region and stars only the current lair', () => {
  const s = emptySave('p1', 'wala');
  for (const id of bigMarks(marksFor(s))) assert.ok(id.open || id.id === 'home', id.id);
  assert.ok(bigMarks(marksFor(s)).some(m => m.id === 'home'));
  const fixed = { ...s, unlocks: { ...s.unlocks, bridge: BRIDGE.cells.map((c, i) => i) } };
  assert.equal(objectiveRegion(fixed), null, 'the prologue has no lair');
  const ch2 = { ...fixed, saga: { ch: 2, seen: [], gems: ['leaf'], beaten: [], reboots: {}, landFixed: true, old: false } };
  assert.equal(objectiveRegion(ch2), 'gear');
  const shown = bigMarks(marksFor(ch2)).map(m => m.id);
  assert.deepEqual(shown.filter(id => id.startsWith('lair-')), ['lair-gear']);
  const robots = bigMarks(marksFor(ch2)).filter(m => m.id.startsWith('robots-'));
  assert.ok(robots.length >= 1 && robots.length < marksFor(ch2).filter(m => m.id.startsWith('robots-')).length);
  const allGems = { ...ch2, saga: { ...ch2.saga, ch: 4, gems: ['leaf', 'gear', 'snow', 'ink'] } };
  assert.equal(objectiveRegion(allGems), 'beacon');
  assert.equal(objectiveRegion({ ...allGems, saga: { ...allGems.saga, ch: 5 } }), null);
  // the guide's target always shows, even if it is locked
  assert.ok(bigMarks(marksFor(s), 'plot-beach').some(m => m.id === 'plot-beach'));
  assert.equal(REGION_LABELS.length, 7);
  for (const l of REGION_LABELS) assert.ok(l.name && /^#[0-9A-F]{6}$/i.test(l.color) && l.x > 0 && l.x < N && l.z > 0 && l.z < N, l.id);
});

test('beta: spread keeps labels off the region names and drops the ones with no room near their spot', () => {
  const avoid = [{ x0: 80, y0: 90, x1: 200, y1: 110 }];
  const items = [{ x: 100, y: 100, keep: true }, ...Array.from({ length: 20 }, () => ({ x: 110, y: 104 }))];
  const w = 34, h = 34, p = spread(items, w, h, 300, 3, { avoid, maxMove: 50 });
  assert.ok(p[0], 'a kept item is never dropped');
  assert.ok(p.some(q => q === null), 'a crowded spot drops some labels');
  const kept = p.filter(Boolean);
  for (const q of kept) assert.ok(q.x + w / 2 <= 80 || q.x - w / 2 >= 200 || q.y + h / 2 <= 90 || q.y - h / 2 >= 110, 'off the name');
  for (let i = 0; i < kept.length; i++) for (let j = i + 1; j < kept.length; j++)
    assert.ok(Math.abs(kept[i].x - kept[j].x) >= w - 0.5 || Math.abs(kept[i].y - kept[j].y) >= h - 0.5, `${i} and ${j} overlap`);
  p.forEach((q, i) => { if (q && i) assert.ok(Math.hypot(q.x - 110, q.y - 104) <= 50.01); });
  // without options it behaves as before: every item placed
  assert.ok(spread(items, w, h, 300).every(Boolean));
});

test('beta: a phone-size big map shows the goal, home and the corner-map places only, goal first', () => {
  assert.ok(SMALL_MAP >= 400 && SMALL_MAP <= 600);
  const s = emptySave('p1', 'wala');
  const ch2 = { ...s, unlocks: { ...s.unlocks, bridge: BRIDGE.cells.map((c, i) => i), gate: true, boulder: true }, saga: { ch: 2, seen: [], gems: ['leaf'], beaten: [], reboots: {}, landFixed: true, old: false } };
  const all = bigMarks(marksFor(ch2)), few = smallMarks(marksFor(ch2));
  assert.ok(few.length < all.length && few.length <= 10, `${few.length} of ${all.length}`);
  assert.equal(few[0].id, 'lair-gear');
  assert.ok(few.some(m => m.id === 'home'));
  for (const m of few) assert.ok(m.mini || m.id === 'home' || m.id.startsWith('lair-'), m.id);
  const g = smallMarks(marksFor(ch2), 'shop');
  assert.equal(g[0].id, 'shop', 'the guide target comes first even when it is not on the corner map');
});
