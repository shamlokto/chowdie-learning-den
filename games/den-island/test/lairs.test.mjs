import test from 'node:test';
import assert from 'node:assert/strict';
import { ROBOT_ZONES, ROBOT_SPAWNS, OLD_ZONE_IDS } from '../js/layout.js';
import { KINDS, applyCastOn, BARS } from '../js/fight.js';
import { zoneProblems, leashOf, FOOTPRINTS } from '../js/zonerules.js';
import { BOSSES, makeBot, ELEMENTS, canFight } from '../js/rumble.js';
import { REGION_CHAPTER, NEED, LAIR_HELPERS, BOSS_OF, regionShown, lairOpen, justOpened, finaleStage, fieldRobot, spellOf, gatePoint, lairReward,
  robotRegion, zoneRegion, lairOf, STORY_REGIONS } from '../js/lair-rules.js';
import { emptySave } from '../js/state.js';
import { stepRobot } from '../js/robots.js';
import { noteSaga } from '../js/saga.js';

const at = (saga = {}, over = {}) => { const s = emptySave('p1'); s.saga = { ...s.saga, ...saga }; return { ...s, ...over }; };

test('the spacing rule: every zone centre is r + leash + 2 from every place, lair and path crossing', () => {
  assert.ok(FOOTPRINTS.length >= 15);
  for (const z of ROBOT_ZONES) assert.deepEqual(zoneProblems(z), [], z.id);
  for (const a of ROBOT_ZONES) for (const b of ROBOT_ZONES) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= a.r + b.r + 2, a.id + ' ' + b.id);
});

test('a short leash keeps a haywire robot inside r + leash', () => {
  for (const zone of ROBOT_ZONES) {
    let r = { x: zone.x, z: zone.z, face: 0, haywire: true, stunned: 0, goal: null, wait: 0 }, max = 0;
    for (let i = 0; i < 4000; i++) {
      const a = i * 0.01, rad = zone.r + 2 + 6 * Math.sin(i * 0.002);
      r = stepRobot(r, 1 / 60, { x: zone.x + Math.cos(a) * rad, z: zone.z + Math.sin(a) * rad }, zone, Math.random);
      max = Math.max(max, Math.hypot(r.x - zone.x, r.z - zone.z));
    }
    assert.ok(max <= zone.r + leashOf(zone) + 1e-9, zone.id + ' ' + max);
  }
});

test('the robots by chapter follow the spec table (haywire, friendly, need)', () => {
  const want = { meadows: [6, 3, 3], gear: [7, 1, 4], frost: [8, 1, 4], ink: [9, 1, 5] };
  for (const [region, [hay, friendly, need]] of Object.entries(want)) {
    const list = ROBOT_SPAWNS.filter(s => zoneRegion(s.zone) === region);
    assert.equal(list.filter(s => KINDS[s.kind].haywire).length, hay, region);
    assert.equal(list.filter(s => !KINDS[s.kind].haywire).length, friendly, region);
    assert.equal(NEED[region], need);
    assert.ok(hay >= need + 2, region + ': the child can choose which to reboot');
    assert.equal(ROBOT_ZONES.filter(z => z.region === region).length, 3);
  }
});

test('ids are <region>-<n>, unique, and never an old wave 3 id', () => {
  const ids = new Set(), old = ['frost-1', 'frost-2', 'frost-3', 'spark-1', 'clunk-1', 'wobble-1', 'tidy-1', 'beep-1'];
  for (const s of ROBOT_SPAWNS) {
    assert.match(s.id, /^[a-z]+-\d+$/); assert.ok(!ids.has(s.id)); ids.add(s.id);
    assert.equal(s.id.split('-')[0], zoneRegion(s.zone), s.id);
    assert.equal(robotRegion(s.id), zoneRegion(s.zone));
  }
  for (const id of old) assert.ok(!ids.has(id) && robotRegion(id) === null, id);
  for (const z of OLD_ZONE_IDS) assert.ok(!ROBOT_ZONES.some(q => q.id === z));
});

test('the gentle ramp: chapter 1 takes any spell and one zap; later chapters two; every haywire robot can be rebooted', () => {
  for (const s of ROBOT_SPAWNS) {
    if (!KINDS[s.kind].haywire) continue;
    const f = fieldRobot(s), ch = REGION_CHAPTER[zoneRegion(s.zone)];
    assert.ok(f.fightable && canFight(s.kind, ELEMENTS), s.id);
    assert.ok(f.weak.length >= 1 && f.weak.every(e => ELEMENTS.includes(e)), s.id);
    if (ch === 1) { assert.equal(f.bars, 1, s.id); assert.equal(f.weak.length, 3, s.id); }
    else assert.equal(f.bars, s.kind === 'bitbot' ? 1 : s.kind === 'chonkbot' ? 3 : 2, s.id);
  }
  assert.equal(spellOf(['ice', 'fire'], 0), 'ice'); assert.equal(spellOf(['ice', 'fire'], 3), 'fire'); assert.equal(spellOf([], 0), null);
});

test('applyCastOn: its own weakness and bars; a wrong element bounces off at no cost', () => {
  const r = { kind: 'bitbot', weak: ['ice', 'fire', 'earth'], bars: 1, max: 1 };
  assert.equal(applyCastOn(r, 'earth', 'zap').rebooted, true);
  const c = { kind: 'chonkbot', weak: ['earth'], bars: 3, max: 3 };
  assert.equal(applyCastOn(c, 'fire', 'zap').bounced, true);
  assert.equal(applyCastOn(c, 'earth', 'zap').robot.bars, 2);
  assert.equal(applyCastOn({ ...c, bars: 3 }, 'earth', 'miss').robot.bars, 3);
  assert.equal(applyCastOn({ kind: 'clunkbot', bars: 1 }, 'earth', 'miss').robot.bars, BARS);
});

test('regions show by chapter; lairs open on the need count; the finale waits for four gems', () => {
  assert.equal(regionShown(at({ ch: 0 }), 'meadows'), false);
  assert.equal(regionShown(at({ ch: 1 }), 'meadows'), true);
  assert.equal(regionShown(at({ ch: 1 }), 'gear'), false);
  assert.equal(regionShown(at({ ch: 3 }), 'gear'), true);
  assert.equal(lairOpen(at({ ch: 1, reboots: { meadows: 2 } }), 'meadows'), false);
  assert.equal(lairOpen(at({ ch: 1, reboots: { meadows: 3 } }), 'meadows'), true);
  assert.equal(lairOpen(at({ ch: 1, reboots: { gear: 9 } }), 'gear'), false, 'a later chapter stays shut');
  assert.equal(lairOpen(at({ ch: 2 }), 'meadows'), true, 'a re-fight after the chapter');
  assert.equal(justOpened(at({ ch: 1, reboots: { meadows: 2 } }), at({ ch: 1, reboots: { meadows: 3 } }), 'meadows'), true);
  assert.equal(justOpened(at({ ch: 1, reboots: { meadows: 3 } }), at({ ch: 1, reboots: { meadows: 4 } }), 'meadows'), false);
  assert.equal(finaleStage(at({ ch: 4, gems: ['leaf', 'gear', 'snow'] })), 'none');
  assert.equal(finaleStage(at({ ch: 4, gems: ['leaf', 'gear', 'snow', 'ink'] })), 'boss');
  assert.equal(finaleStage(at({ ch: 5 })), 'done');
  const old = at({ ch: 1 }); old.robotQuest.bossDone = true;
  assert.equal(finaleStage(old), 'done', 'an old save that beat Robo-Daddy');
});

test('each lair: a bout of two region helpers and its Big Bot; the gate is outside the yard; rewards', () => {
  for (const region of STORY_REGIONS) {
    const l = lairOf(region);
    assert.ok(l && BOSSES[BOSS_OF[region]], region);
    assert.equal(LAIR_HELPERS[region].length, 2);
    for (const k of LAIR_HELPERS[region]) { const b = makeBot(k, ELEMENTS); assert.ok(b.weak.length >= 1 && b.bars >= 1, k); }
    const g = gatePoint(l);
    assert.ok(Math.hypot(g.x - l.x, g.z - l.z) > l.r + 3 + 1, region);
  }
  assert.deepEqual(lairReward('p1', true), { cents: 200, blocks: [{ type: 'star', n: 3 }] });
  assert.equal(lairReward('p3', true).cents, 250);
  assert.equal(lairReward('p1', false).cents, 50);
});

test('the saga through the chapters with the reboot, lair and boss events', () => {
  let s = at({ ch: 1 });
  for (const id of ['meadows-11', 'meadows-21', 'meadows-31']) s = noteSaga(s, 'reboot', id).save;
  assert.equal(s.saga.reboots.meadows, 3); assert.equal(lairOpen(s, 'meadows'), true);
  for (const region of STORY_REGIONS) s = noteSaga({ ...s, saga: { ...s.saga, reboots: { ...s.saga.reboots, [region]: NEED[region] } } }, 'bossBeaten', BOSS_OF[region]).save;
  assert.equal(s.saga.gems.length, 4); assert.equal(finaleStage(s), 'boss');
  s = noteSaga(s, 'finale').save;
  assert.equal(finaleStage(s), 'done');
});
