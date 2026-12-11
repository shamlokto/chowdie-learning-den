/* Den Island remake (Stream D): the Big Bot lairs. Each chapter region has a lair (regions.js LAIRS); it opens once the
   chapter's reboots are done (lair-rules.js) and then runs a story bout with the Robot Rumble's engine at the lair centre
   (places/rumble.js with opt.story): two helper robots of the region, then the Big Bot with its own trick. Winning gives
   the gem (noteSaga 'bossBeaten'), coins and star blocks; losing bumps the hero back to the lair gate with everything kept.
   A soft light pillar (one mesh) stands on the open lair of the current chapter. Robots are rebooted, never destroyed. */
import { createRumble } from './places/rumble.js';
import { BOSSES } from './rumble.js';
import { STORY_REGIONS, LAIR_HELPERS, BOSS_OF, REGION_CHAPTER, lairOf, lairOpen, bossBeaten, gatePoint, lairReward, chapter } from './lair-rules.js';
import { noteSaga } from './saga.js';
import { REGION_NAME } from './regions.js';
import { addCoins, award } from './state.js';
import { addMark } from './minimap-rules.js';

/* the fallback words for each bout (Stream B's scenes and voice clips replace them when they are there) */
export const LAIR_LINES = {
  meadows: { b1: 'Chonk King: BEEP. I am big. I am round. I am sitting on a gem.', b2: 'Chowdie: Lots of spells! Keep casting!' },
  gear: { b1: 'Professor Magnet: BEEP! Everything sticks to me. Even gems!', b2: 'Baddie: Earth spells! And walk away from his magnet!' },
  frost: { b1: 'Snowglobe: Brrr-BEEP! My snow is too cosy. I\'m keeping the gem!', b2: 'Chowdie: Ice spells! Watch out for his little snow bots.' },
  ink: { b1: 'Captain Inkblot: Ahoy-BEEP! My ink umbrella stops wobbly spells!', b2: 'Chowdie: Only spells right the first time get through. Take your time!' },
};
export const LAIR_TEXT = { locked: 'A Big Bot lives here. Reboot more robots first!', open: 'The way to the Big Bot is open!', gem: 'A Spark Gem! Back to the Beacon it goes!' };

for (const region of STORY_REGIONS) {
  const l = lairOf(region);
  if (l) addMark({ id: 'lair-' + region, name: l.name || REGION_NAME[region], icon: '⭐', x: l.x, z: l.z, open: s => lairOpen(s, region) });
}

/* ex: { spell, walkTo, questRight, noteReboot, bankBonus, reduceMotion, scene(id, lines, done) (optional), place(x, z),
   fade(on), loot(x, z) (optional) } */
export function createLairs(ctx, ex) {
  const { THREE, scene, player } = ctx;
  const save = () => ctx.state.save, commit = (s, o) => ctx.state.commit(s, o);
  const toast = (m, s = 3) => ctx.toast(m, s);
  function play(ids, after) { if (ex.scene && ids.length) ex.scene(ids, after); else if (after) after(); }
  const places = STORY_REGIONS.map(region => {
    const l = lairOf(region); if (!l) return null;
    const boss = BOSS_OF[region], ch = REGION_CHAPTER[region];
    const arena = { x: l.x, z: l.z, r: Math.max(3.5, l.r - 1.5), ring: l.r + 1, radius: l.r + 3, castR: 9, megaR: 9 };
    const story = {
      region, name: l.name || REGION_NAME[region], boss, helpers: LAIR_HELPERS[region],
      open: () => lairOpen(save(), region),
      onStart() { toast(`${BOSSES[boss].name} is waiting! Helpers first.`, 3); },
      onBoss() {
        const lines = LAIR_LINES[region], sc = `ch${ch}.boss`, sg = save().saga;
        if (sg && sg.seen.includes(sc)) { toast(`${BOSSES[boss].name}: BEEP! Again? Let's go!`, 3); return; }   // a re-fight: a short line, not the whole scene
        if (ex.scene) ex.scene([sc], null, [lines.b1, lines.b2]);
        else { toast(lines.b1, 4); setTimeout(() => toast(lines.b2, 4), 4200); }
      },
      onWin() {
        const first = !bossBeaten(save(), region);
        const rw = lairReward(save().level, first);
        let s = addCoins(save(), rw.cents);
        for (const b of rw.blocks) s = award(s, b.type, b.n);
        const n = noteSaga(s, 'bossBeaten', boss);
        commit(n.save, { pop: rw.blocks[0] ? rw.blocks[0].type : null });
        if (ex.loot) ex.loot(l.x, l.z, true);
        if (first) {
          toast(LAIR_TEXT.gem, 4);
          if (ex.bankBonus) ex.bankBonus('lair-' + boss, `Den Island · ${BOSSES[boss].name} rebooted`);
          play(n.play || [], null);
        } else toast(`${BOSSES[boss].name} says thank you! A little gift for you.`, 3);
        if (n.toast) toast(n.toast, 4);
      },
      onLose() {
        const g = gatePoint(l);
        if (ex.fade) ex.fade(true);
        setTimeout(() => { ex.place(g.x, g.z); if (ex.fade) ex.fade(false); toast('Boing! Back to the gate. Everything is kept. Try again!', 4); }, ex.reduceMotion ? 120 : 500);
      },
    };
    const place = ctx.registerPlace(createRumble(ctx, ex, { id: 'lair-' + region, arena, story }));
    return { region, lair: l, place };
  }).filter(Boolean);

  /* the light pillar on the current chapter's open lair, and the "locked" / "open" words once per visit */
  let pillar = null, pillarAt = null;
  const near = {};
  function tick() {
    const s = save();
    let want = null;
    for (const p of places) {
      const d = Math.hypot(player.x - p.lair.x, player.z - p.lair.z), open = lairOpen(s, p.region);
      if (open && !bossBeaten(s, p.region) && chapter(s) === REGION_CHAPTER[p.region]) want = p;
      const close = d < p.lair.r + 6;
      if (close && !near[p.region]) {
        near[p.region] = true;
        if (!open && chapter(s) >= REGION_CHAPTER[p.region] && !ctx.paused) toast(LAIR_TEXT.locked, 3.5);
      } else if (!close && d > p.lair.r + 9) near[p.region] = false;
    }
    if (want && !pillar) {
      const g = new THREE.CylinderGeometry(1.2, 1.6, 24, 16, 1, true);
      const m = new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false });
      pillar = new THREE.Mesh(g, m); pillar.name = 'lairPillar'; pillar.renderOrder = 2; scene.add(pillar);
    }
    if (pillar) {
      if (!want) { scene.remove(pillar); pillar.geometry.dispose(); pillar.material.dispose(); pillar = null; pillarAt = null; }
      else if (pillarAt !== want.region) { pillarAt = want.region; const y = ctx.world.floorAt(want.lair.x, want.lair.z, 30) ?? 6; pillar.position.set(want.lair.x, y + 12, want.lair.z); }
    }
  }
  /* a reboot in the field: did it open this region's lair? (called with the save before and after) */
  function noteOpen(before, after, region) {
    if (!region || lairOpen(before, region) || !lairOpen(after, region)) return false;
    const n = noteSaga(after, 'lairOpen', region);
    commit(n.save);
    toast(n.toast || LAIR_TEXT.open, 4);
    return true;
  }
  return {
    tick, noteOpen,
    get(region) { const p = places.find(q => q.region === region); return p ? p.place : null; },
    snapshot() {
      const s = save();
      return places.map(p => ({ region: p.region, boss: BOSS_OF[p.region], x: p.lair.x, z: p.lair.z, open: lairOpen(s, p.region), beaten: bossBeaten(s, p.region), radius: p.place.radius, ...p.place.snapshot() }));
    },
    get pillar() { return pillarAt; },
  };
}
