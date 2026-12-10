import test from 'node:test';
import assert from 'node:assert/strict';
import { PICKS, pickTier, nextPick, KINDS, mineCells, isDug, inReach, canDig, dig, breakBoulder, LINES, beat, say } from '../js/mine.js';
import { emptySave, addTool, award } from '../js/state.js';
import { MINE, MINE_ROOMS, MINE_DOORS, MINE_LEDGE, WORKSHOP, BOULDER } from '../js/layout.js';

const countBy = (a, f) => a.reduce((o, x) => { const k = f(x); o[k] = (o[k] || 0) + 1; return o; }, {});
const KIND_ORDER = Object.keys(KINDS);
/* the same 32-bit fold as world.test's HOME_HASH, over x, y, z and the kind's index. mineCells is append-only: never re-pin
   this to make a change pass. Appending cells changes it; reordering or moving cells must never happen. */
const MINE_HASH = 3946741570;
const hashCells = cells => { let h = 0; for (const c of cells) for (const v of [c.x, c.y, c.z, KIND_ORDER.indexOf(c.kind)]) h = (h * 31 + v) >>> 0; return h; };
const open = () => { const s = emptySave('p1'); return { ...s, unlocks: { ...s.unlocks, boulder: true } }; };
const inRoom = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

test('picks: tiers in order', () => {
  assert.deepEqual(PICKS.map(p => p.name), ['Twig Pick', 'Pebble Pick', 'Shiny Pick', 'Gold Pick', 'Star Pick']);
  const s = emptySave('p1'); assert.equal(pickTier(s), 0); assert.equal(nextPick(s).id, 'twig');
  const t = addTool(s, 'twig'); assert.equal(pickTier(t), 1); assert.equal(nextPick(t).id, 'pebble');
  const all = addTool(addTool(t, 'pebble'), 'shiny'); assert.equal(pickTier(all), 3); assert.equal(nextPick(all).id, 'goldpick');   // the Deep Mine's bench makes the next ones
});
test('mineCells: the agreed counts per room and kind', () => {
  const by = countBy(mineCells(), c => `${c.room}:${c.kind}`);
  assert.deepEqual(by, { '1:rock': 6, '1:sun': 6, '2:rock': 11, '2:sun': 10, '2:moon': 3, '2:tough': 8, '3:rock': 10, '3:sun': 4, '3:moon': 6, '3:deep': 8 });
  mineCells().forEach((c, i) => assert.equal(c.i, i));
  assert.equal(new Set(mineCells().map(c => `${c.x},${c.y},${c.z}`)).size, mineCells().length, 'no two cells share a voxel');
});
test('mineCells is stable: indexes never move', () => { assert.equal(hashCells(mineCells()), MINE_HASH); });
test('every rim treasure has one rock lump in front; ledge treasure sits on the ledge; nothing below the floor', () => {
  const cells = mineCells(), at = new Map(cells.map(c => [`${c.x},${c.y},${c.z}`, c]));
  for (const c of cells) assert.ok(c.y >= MINE.floorY, `cell ${c.i} below the floor`);
  for (const c of cells.filter(c => c.kind === 'sun' || c.kind === 'moon')) {
    const room = MINE_ROOMS[c.room - 1];
    const onLedge = c.x >= MINE_LEDGE.x0 && c.x <= MINE_LEDGE.x1 && c.z >= MINE_LEDGE.z0 && c.z <= MINE_LEDGE.z1;
    if (onLedge) { assert.equal(c.y, MINE_LEDGE.top); assert.equal(c.room, 2); continue; }
    assert.ok(c.y === MINE.floorY || c.y === MINE.floorY + 1);
    assert.ok(!inRoom(room, c.x, c.z), 'rim treasure sits in the wall');
    const front = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => at.get(`${c.x + dx},${c.y},${c.z + dz}`)).filter(f => f && f.kind === 'rock' && inRoom(room, f.x, f.z));
    assert.equal(front.length, 1, `treasure ${c.i} has one lump in front`);
  }
  assert.equal(cells.filter(c => c.kind === 'sun' && c.y === MINE_LEDGE.top).length, 2);
  for (const d of ['tough', 'deep']) assert.deepEqual(cells.filter(c => c.kind === d).map(c => [c.x, c.y, c.z]), MINE_DOORS[d].cells);
});
test('no cell sits on a door path (the straight walk through each doorway)', () => {
  const cells = mineCells().filter(c => c.kind === 'rock');
  for (const d of Object.values(MINE_DOORS)) for (const [x, , z] of d.cells) for (const c of cells) {
    const sameCol = d.axis === 'x' ? c.z === z : c.x === x;
    const near = d.axis === 'x' ? Math.abs(c.x - x) <= 2 : Math.abs(c.z - z) <= 2;
    assert.ok(!(sameCol && near), `lump ${c.i} blocks a door`);
  }
});
test('canDig: closed, no pick, too hard, dug', () => {
  const t = mineCells().find(c => c.kind === 'tough').i, r = mineCells().find(c => c.kind === 'rock').i;
  assert.equal(canDig(emptySave('p1'), r), 'closed');
  assert.equal(canDig(open(), r), 'noPick');
  const twig = addTool(open(), 'twig'); assert.equal(canDig(twig, r), null); assert.equal(canDig(twig, t), 'tooHard');
  const d = dig(twig, r); assert.equal(d.gives, 'stone'); assert.equal(d.save.counts.stone, 1); assert.equal(canDig(d.save, r), 'dug'); assert.equal(dig(d.save, r), null);
  assert.deepEqual(d.save.mine.rock, [r]);
  assert.equal(canDig(twig, 9999), 'unknown'); assert.equal(canDig(twig, -1), 'unknown');
});
test('a moon gem needs the Pebble Pick; dig records treasure in mine.ore', () => {
  const m = mineCells().find(c => c.kind === 'moon').i, sun = mineCells().find(c => c.kind === 'sun').i;
  const twig = addTool(open(), 'twig');
  assert.equal(canDig(twig, m), 'tooHard');
  const peb = addTool(twig, 'pebble'); const d = dig(peb, m);
  assert.equal(d.gives, 'moongem'); assert.equal(d.save.counts.moongem, 1); assert.deepEqual(d.save.mine.ore, [m]); assert.ok(isDug(d.save, m));
  assert.equal(dig(twig, sun).gives, 'sunstone');
  assert.equal(isDug({ ...twig, mine: { rock: [9999], ore: [], seen: [] } }, 9999), false);
});
test('breakBoulder needs a pick and happens once', () => {
  assert.equal(breakBoulder(emptySave('p1')), null);
  const s = breakBoulder(addTool(emptySave('p1'), 'twig')); assert.equal(s.unlocks.boulder, true); assert.equal(s.coins, 0);
  assert.equal(breakBoulder(s), null);
});
test('inReach: 2.6 across, one block up or down', () => {
  const c = { x: 10, y: 6, z: 10 };
  assert.equal(inReach({ x: 10.5, y: 6, z: 12.9 }, c), true); assert.equal(inReach({ x: 10.5, y: 6, z: 13.2 }, c), false);
  assert.equal(inReach({ x: 10.5, y: 4, z: 10.5 }, c), false);
  const ledge = mineCells().find(c => c.y === MINE_LEDGE.top);
  assert.equal(inReach({ x: ledge.x - 1.5, y: MINE.floorY, z: ledge.z + 0.5 }, ledge), false, 'ledge treasure from the floor');
});
test('beat fires once; LINES never use "=" or banned words', () => {
  const a = beat(emptySave('p1'), 'enter'); assert.equal(a.first, true); assert.deepEqual(a.save.mine.seen, ['enter']);
  const b = beat(a.save, 'enter'); assert.equal(b.first, false); assert.deepEqual(b.save.mine.seen, ['enter']);
  for (const l of Object.values(LINES)) {
    assert.ok(!l.say.includes('='));
    assert.ok(!/diamond|iron|redstone|cobble|bedrock|obsidian|torch|creeper|minecraft|\bore\b/i.test(l.say), l.say);
  }
  assert.equal(say(LINES.enter), 'Digby: Welcome to my mine! Look for shiny stones.');
});
test('the workshop stands outside the mine, within 12 of the boulder', () => {
  const [bx, , bz] = BOULDER.cells[0];
  assert.ok(Math.hypot(WORKSHOP.chimney.x - bx, WORKSHOP.chimney.z - bz) <= 12);
  assert.ok(WORKSHOP.x < MINE.x0);
});
import { digDecision } from '../js/mine.js';
test("a dig tap's decision: in reach, out of reach, too hard, no pick, dug, closed", () => {
  const rock = mineCells().find(c => c.kind === 'rock' && c.room === 1), tough = mineCells().find(c => c.kind === 'tough');
  const near = c => ({ x: c.x + 0.5, y: 6, z: c.z + 1.5 }), far = c => ({ x: c.x + 0.5, y: 6, z: c.z + 6 });
  const twig = addTool(open(), 'twig');
  assert.equal(digDecision(twig, near(rock), rock), 'dig');
  assert.equal(digDecision(twig, far(rock), rock), 'walk');
  assert.equal(digDecision(twig, { x: tough.x - 1, y: 6, z: tough.z + 0.5 }, tough), 'say:tooHard');
  assert.equal(digDecision(open(), near(rock), rock), 'say:noPick');
  assert.equal(digDecision(dig(twig, rock.i).save, near(rock), rock), 'walk');
  assert.equal(digDecision(addTool(emptySave('p1'), 'twig'), near(rock), rock), 'walk');
});
