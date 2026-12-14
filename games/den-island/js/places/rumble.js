/* Den Island big fights: the Robot Rumble, a sand ring in the south-east. Tap Start; rounds of haywire robots come in; tap one
   with a staff to cast (one question at a time in the spell panel, the world paused); a boss every fifth round. No timers.
   Rules live in rumble.js (pure); this file is the place: the ring in blocks (addRumble), the robots (instanced, built only
   while the hero is in the ring), bars over them, spell bolts, foam balls, confetti, a little tune made in code, and the bar
   at the top. Robots are rebooted, never destroyed: they spin, turn green, say thank you and roll home. */
import { B, H } from '../world.js';
import * as R from '../rumble.js';
import { botParts, OLD, HAYWIRE_LIGHT as LIGHT } from '../botlook.js';
import { ELEMENT_COLOR, FRIENDLY_COLOR, KIND_NAMES, STUN_S } from '../fight.js';
import { makeRoboDaddy, animateCritter } from '../characters.js';
import { moneyText } from '../economy.js';
import { BLOCK_NAMES } from '../blocks.js';
import { addMark } from '../minimap-rules.js';
import { questOpen } from '../quest.js';

const A = R.RUMBLE;
addMark({ id: 'rumble', name: 'Robot Rumble', icon: '⚡', x: A.x + 3, z: A.z, open: questOpen });
export const BUILD_R = 30;
export const RING_BOX = { x0: 91, x1: 110, z0: 82, z1: 99 };
/* the ring in blocks (it culls with its chunks: no extra draw calls): the box cleared to flat grass, a sand floor, a tile
   ring, posts with coloured flags (open east and west), a brick gate arch on the east where the path runs, a star in the middle */
export function addRumble(world) {
  const F = RING_BOX;
  for (let z = F.z0; z <= F.z1; z++) for (let x = F.x0; x <= F.x1; x++) {
    for (let y = 6; y < H; y++) world.set(x, y, z, 0);
    if (!world.get(x, 4, z)) world.set(x, 4, z, B.DIRT);
    const d = Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z);
    world.set(x, 5, z, d <= 6.9 ? B.SAND : d <= 7.9 ? B.TILE : B.GRASS);
  }
  const COL = [B.RED, B.YELLOW, B.BLUE];
  for (let i = 0; i < 16; i++) {
    if (i === 0 || i === 8) continue;   // the ways in, east and west
    const a = i / 16 * Math.PI * 2, x = Math.floor(A.x + Math.cos(a) * 8.2), z = Math.floor(A.z + Math.sin(a) * 8.2);
    world.set(x, 6, z, B.LOG); world.set(x, 7, z, COL[i % 3]);
  }
  for (const z of [88, 93]) for (let y = 6; y <= 9; y++) world.set(110, y, z, B.BRICK);
  for (let z = 88; z <= 93; z++) world.set(110, 10, z, COL[z % 3]);
  world.set(110, 11, 90, B.LANTERN); world.set(110, 11, 91, B.LANTERN);
  for (const [dx, dz] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) world.set(A.cx + dx + 1, 5, A.cz + dz + 1, B.YELLOW);
}

const KIND_LIST = [...OLD].filter(k => k !== 'tidybot' && k !== 'beepbeep').concat(R.RUMBLE_KINDS);
const SHAPES = [...KIND_LIST.map(k => botParts(k, null)), ...Object.keys(R.BOSSES).filter(b => b !== 'robodaddy2').map(b => botParts(b === 'chonkking' ? 'chonkbot' : b, b))];
const CAP = [0, 1, 2, 3, 4, 5].map(k => Math.max(...SHAPES.map(P => P.filter(p => p.mesh === k).length)));
const SLOTS = 12, BARMAX = 10;

/* ex: { spell, walkTo, selectTool, questRight, noteReboot, bankBonus, reduceMotion }
   opt (remake, Stream D): the same engine at another centre for a story bout at a Big Bot lair (lairs.js).
   opt.arena: { x, z, r, ring, radius, castR, megaR } (default the Rumble ring); opt.id: the place id; opt.story: {
   region, name, boss, helpers: [kind], open() -> bool, onStart(), onBoss(boss), onWin(), onLose() }. A story bout is two
   helpers, then the Big Bot (its own trick, no extra bars); losing calls onLose (the bump back to the gate). */
export function createRumble(ctx, ex, opt = {}) {
  const { THREE, scene, camera, player } = ctx;
  const A = opt.arena || R.RUMBLE, story = opt.story || null, placeId = opt.id || 'rumble';
  const reduceMotion = !!ex.reduceMotion;
  const save = () => ctx.state.save;
  const commit = (s, o) => ctx.state.commit(s, o);
  const rng = ctx.rng || Math.random;
  const floorAt = (x, z, f) => ctx.world.floorAt(x, z, f);
  const toast = (m, s = 3) => ctx.toast(m, s);
  const owned = () => R.ELEMENTS.slice();   // simple spells: every child has all three spells (no staffs to own)
  const lv = el => R.spellLevel(save().battle.stars[el]);
  const money = c => moneyText(c, save().level === 'p3' ? 'p3' : 'p1');

  let mode = 'idle', round = 0, guard = R.freshGuard([]), streak = R.freshStreak(), bots = [], nextId = 1, speedK = 1, splatAt = -99, clangAt = -99, now = 0;
  let built = false, meshes = [], barMesh = null, bolts = [], foams = [], rig = null, rigBot = null, last = null, inside = false;
  const sfxLog = [];

  /* ---------- the bar at the top ---------- */
  const bar = document.createElement('div');
  bar.id = story ? 'lairBar-' + story.region : 'rumbleBar'; bar.className = 'rumble-bar'; bar.hidden = true; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', story ? story.name : 'Robot Rumble');
  bar.innerHTML = '<p class="rb-title"></p><p class="rb-sub"></p><div class="rb-row"><span class="rb-pillows" role="img"></span><span class="rb-streak" role="img"></span></div>'
    + '<div class="rb-acts"><button type="button" class="rb-go" data-act="go"></button><button type="button" class="rb-mega" data-act="mega">Mega Spell!</button></div>';
  document.body.appendChild(bar);
  bar.addEventListener('click', ev => { const b = ev.target.closest('button[data-act]'); if (b && !b.disabled) act(b.dataset.act); });
  const $ = q => bar.querySelector(q);
  let sub = '', stage = 0, turn = 0;   // story: stage 0 the helpers, 1 the Big Bot; turn: a many-spell robot's next spell
  function paint() {
    if (story) return paintStory();
    const best = save().battle.best, own = owned();
    $('.rb-title').textContent = mode === 'fight' || mode === 'cleared' ? `Robot Rumble · Round ${round}` : `Robot Rumble · Best round ${best}`;
    const left = bots.filter(b => b.haywire).length;
    $('.rb-sub').textContent = mode === 'fight' ? (sub || `${left} to reboot`) : mode === 'nostaff' ? 'You need a staff to cast spells. Immortal Dash in the village has one.'
      : mode === 'cleared' ? sub : mode === 'over' ? sub : own.map(e => `${R.EL_NAME[e]} Lv ${lv(e)}`).join(' · ');
    const pill = $('.rb-pillows'); pill.hidden = mode !== 'fight';
    pill.setAttribute('aria-label', `${guard.left} bounces left`);
    pill.innerHTML = Array.from({ length: guard.max }, (_, i) => `<i class="${i < guard.left ? '' : 'gone'}"></i>`).join('') + (guard.shield ? '<b class="rb-shield" title="Shield"></b>' : '');
    const st = $('.rb-streak'); st.hidden = mode !== 'fight';
    st.setAttribute('aria-label', streak.mega ? 'Mega Spell ready' : `Streak ${streak.n} of ${R.MEGA_AT}`);
    st.innerHTML = Array.from({ length: R.MEGA_AT }, (_, i) => `<i class="${streak.mega || i < streak.n ? 'on' : ''}"></i>`).join('');
    const go = $('.rb-go');
    go.hidden = !['idle', 'cleared', 'over'].includes(mode);
    go.textContent = mode === 'cleared' ? `Round ${round + 1}` : `Start round ${R.startRound(best)}`;
    $('.rb-mega').hidden = !(mode === 'fight' && streak.mega);
  }

  function paintStory() {
    const Bo = R.BOSSES[story.boss];
    $('.rb-title').textContent = `${story.name} · ${Bo ? Bo.name : 'Big Bot'}`;
    const left = bots.filter(b => b.haywire && !b.leaving).length;
    $('.rb-sub').textContent = mode === 'fight' ? (sub || (stage === 0 ? `Helpers first! ${left} to reboot` : `${Bo.name}! ${Bo.tip}`)) : sub || 'A Big Bot lives here. Tap Start when you are ready.';
    const pill = $('.rb-pillows'); pill.hidden = mode !== 'fight';
    pill.setAttribute('aria-label', `${guard.left} bounces left`);
    pill.innerHTML = Array.from({ length: guard.max }, (_, i) => `<i class="${i < guard.left ? '' : 'gone'}"></i>`).join('') + (guard.shield ? '<b class="rb-shield" title="Shield"></b>' : '');
    const st = $('.rb-streak'); st.hidden = mode !== 'fight';
    st.setAttribute('aria-label', streak.mega ? 'Mega Spell ready' : `Streak ${streak.n} of ${R.MEGA_AT}`);
    st.innerHTML = Array.from({ length: R.MEGA_AT }, (_, i) => `<i class="${streak.mega || i < streak.n ? 'on' : ''}"></i>`).join('');
    const go = $('.rb-go');
    go.hidden = !['idle', 'won', 'over'].includes(mode);
    go.textContent = mode === 'over' ? 'Try again' : mode === 'won' ? 'Fight again' : 'Start';
    $('.rb-mega').hidden = !(mode === 'fight' && streak.mega);
  }

  /* ---------- sounds made in code (only while the voice is on) ---------- */
  let ac = null;
  function audio() {
    if (!ctx.voice || !ctx.voice.enabled) return null;
    try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = ac || new C(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; }
  }
  function tone(a, f0, f1, t0, dur, type = 'triangle', vol = 0.1) {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function sfx(name) {
    sfxLog.push(name); if (sfxLog.length > 30) sfxLog.shift();
    const a = audio(); if (!a) return;
    if (name === 'zap') tone(a, 500, 1400, 0, 0.16, 'square', 0.05);
    else if (name === 'pop') { tone(a, 900, 200, 0, 0.18, 'square', 0.06); tone(a, 1200, 1600, 0.08, 0.12, 'triangle', 0.06); }
    else if (name === 'boing') tone(a, 320, 140, 0, 0.3, 'sine', 0.12);
    else if (name === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(a, f, f, i * 0.13, 0.16, 'triangle', 0.1)); [523, 659, 784].forEach(f => tone(a, f, f, 0.55, 0.5, 'triangle', 0.06)); }
    else if (name === 'mega') [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(a, f, f * 1.02, i * 0.06, 0.14, 'square', 0.05));
    else if (name === 'level') [659, 784, 988, 1319].forEach((f, i) => tone(a, f, f, i * 0.1, 0.18, 'triangle', 0.08));
  }

  /* ---------- three.js: built only while the hero is in the ring ---------- */
  const geos = [];
  function build() {
    if (built) return;
    built = true;
    geos.push(new THREE.BoxGeometry(1, 1, 1), new THREE.BoxGeometry(1, 1, 1),
      new THREE.CylinderGeometry(0.1, 0.1, 0.04, 8).rotateX(Math.PI / 2), new THREE.CylinderGeometry(0.05, 0.05, 0.04, 6).rotateX(Math.PI / 2),
      new THREE.CylinderGeometry(0.18, 0.18, 0.12, 8).rotateZ(Math.PI / 2), new THREE.BoxGeometry(1, 1, 1));
    meshes = geos.map((g, k) => {
      const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: k === 5 ? 0x222222 : 0x000000 }), SLOTS * CAP[k]);
      m.frustumCulled = false; m.name = 'rumble' + k; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < m.count; i++) { m.setMatrixAt(i, ZERO); m.setColorAt(i, col.setHex(0xffffff)); }
      scene.add(m); return m;
    });
    barMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), SLOTS * BARMAX);
    barMesh.frustumCulled = false; barMesh.name = 'rumbleBars'; barMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < barMesh.count; i++) { barMesh.setMatrixAt(i, ZERO); barMesh.setColorAt(i, col.setHex(0xffffff)); }
    scene.add(barMesh);
    const bg = new THREE.IcosahedronGeometry(1, 0);
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; m.name = 'rumbleBolt'; scene.add(m); bolts.push({ m, t: 1, dur: 0.35 }); }
    const fg = new THREE.SphereGeometry(0.22, 8, 6);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x666666 })); m.visible = false; m.name = 'rumbleFoam'; scene.add(m); foams.push({ m, t: 1 }); }
    for (const b of bots) paintBot(b);
  }
  function drop() {
    if (!built) return;
    built = false;
    for (const m of [...meshes, barMesh, ...bolts.map(b => b.m), ...foams.map(f => f.m)]) { scene.remove(m); if (m.material) m.material.dispose(); }
    for (const g of geos) g.dispose(); geos.length = 0;
    if (barMesh) barMesh.geometry.dispose();
    if (bolts[0]) bolts[0].m.geometry.dispose(); if (foams[0]) foams[0].m.geometry.dispose();
    meshes = []; barMesh = null; bolts = []; foams = [];
    if (rig) { scene.remove(rig.root); rig = null; rigBot = null; }
  }
  const col = new THREE.Color();
  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), S = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const idx = (b, p) => b.slot * CAP[p.mesh] + p.k;
  function paintBot(b) {
    if (!built || !b.parts.length) return;
    const badge = R.badgeHex(b);
    for (const p of b.parts) {
      let c = p.color;
      if (p.role === 'light') c = b.haywire ? (p.color === LIGHT ? LIGHT : p.color) : FRIENDLY_COLOR;
      if (p.role === 'badge') c = b.haywire ? badge : FRIENDLY_COLOR;
      if (p.role === 'half0' || p.role === 'half1') c = b.seq ? ELEMENT_COLOR[b.seq[p.role === 'half0' ? 0 : 1]] : p.color;
      meshes[p.mesh].setColorAt(idx(b, p), col.setHex(c));
    }
    for (const m of meshes) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  function clearSlot(slot) {
    if (!built) return;
    meshes.forEach((m, k) => { for (let j = 0; j < CAP[k]; j++) m.setMatrixAt(slot * CAP[k] + j, ZERO); });
    for (let j = 0; j < BARMAX; j++) barMesh.setMatrixAt(slot * BARMAX + j, ZERO);
  }

  /* ---------- robots ---------- */
  function spawn(spec, x, z, fall = true) {
    const used = new Set(bots.map(b => b.slot));
    let slot = 0; while (used.has(slot) && slot < SLOTS) slot++;
    if (slot >= SLOTS) return null;
    const parts = spec.boss === 'robodaddy2' ? [] : botParts(spec.kind, spec.boss);
    const seen = [0, 0, 0, 0, 0, 0]; for (const p of parts) p.k = seen[p.mesh]++;
    const b = { ...spec, id: 'rb' + (nextId++), slot, parts, x, z, y: floorAt(x, z, 8) ?? 6, face: Math.atan2(A.x - x, A.z - z), wob: rng() * 9, haywire: true,
      stunned: 0, spin: 0, exit: 0, leaving: false, goal: null, wait: rng(), drop: fall && !reduceMotion ? 1 : 0, hidden: false, peekT: 2 + rng() * 2,
      foamT: 2 + rng() * 2, hitT: 0 };
    bots.push(b); paintBot(b);
    if (b.boss === 'robodaddy2' && built && !rig) { rig = makeRoboDaddy(); rig.root.scale.setScalar(b.scale); scene.add(rig.root); rigBot = b; }
    if (R.RUMBLE_KINDS.includes(b.kind) && !b.boss && !save().bestiary.seen.includes(b.kind)) { commit(R.noteKind(save(), b.kind, false)); if (R.MEET[b.kind]) toast(R.MEET[b.kind], 4); }
    return b;
  }
  const near = (b, x, z, r) => Math.hypot(b.x - x, b.z - z) <= r;
  const live = () => bots.filter(b => b.haywire && !b.leaving);
  /* a story bout: two helpers of the region come in first; the Big Bot drops in once they are rebooted */
  function startBout() {
    const own = owned();
    for (const b of bots) b.leaving = true;
    round = 0; stage = 0; guard = R.freshGuard(save().inventory.tools); sub = ''; turn = 0;
    story.helpers.forEach((kind, i) => {
      const a = Math.atan2(player.z - A.z, player.x - A.x) + Math.PI + (i - (story.helpers.length - 1) / 2) * 0.9;
      spawn(R.makeBot(kind, own, rng), A.x + Math.cos(a) * 4, A.z + Math.sin(a) * 4);
    });
    mode = 'fight'; sfx('level');
    if (story.onStart) story.onStart();
    else toast('Helpers first! Tap a robot to cast a spell.', 3);
    paint();
    return true;
  }
  function bossIn() {
    const own = owned(), b = R.makeBoss(story.boss, own, 0, rng);
    if (story.boss === 'chonkking') b.weak = own.slice();   // chapter 1: any spell works on the Chonk King
    stage = 1; spawn(b, A.x, A.z);
    if (story.onBoss) story.onBoss(story.boss); else toast(`${R.BOSSES[story.boss].name}: ${R.BOSSES[story.boss].hi}`, 5);
    paint();
  }
  function startRun(n) {
    if (story) return startBout();
    const own = owned();
    if (!own.length) { mode = 'nostaff'; paint(); return false; }
    for (const b of bots) b.leaving = true;
    round = n; guard = R.freshGuard(save().inventory.tools); sub = '';
    const plan = R.roundPlan(n, own, rng);
    plan.bots.forEach((spec, i) => {
      const a = Math.atan2(player.z - A.z, player.x - A.x) + Math.PI + (i - (plan.bots.length - 1) / 2) * 0.9;
      const r = spec.boss ? 3 : 5;
      spawn(spec, A.x + Math.cos(a) * r, A.z + Math.sin(a) * r);
    });
    mode = 'fight';
    if (plan.boss) {
      const Bo = R.BOSSES[plan.boss];
      if (plan.wanted) toast(`${R.BOSSES[plan.wanted].name} wants a ${R.EL_NAME[R.BOSSES[plan.wanted].element]} Staff. The Chonk King came instead!`, 5);
      else toast(`${Bo.name}: ${Bo.hi}`, 5);
      sub = `${Bo.name}! ${Bo.tip}`;
      setTimeout(() => { if (mode === 'fight') { sub = ''; paint(); } }, 9000);
    } else toast(`Round ${n}! Tap a robot to cast a spell.`, 2.5);
    sfx('level');
    paint();
    return true;
  }
  function endRun() { for (const b of bots) b.leaving = true; mode = 'idle'; sub = ''; paint(); }

  /* ---------- casting ---------- */
  function title(el, arena = false) {
    const l = lv(el);
    const st = arena ? (streak.mega ? ' · Mega ready!' : ` · Streak ${streak.n} of ${R.MEGA_AT}`) : '';
    return `${R.levelTitle(el, l)} · Lv ${l}${st}`;
  }
  function cast(id) {
    const b = bots.find(x => x.id === id);
    if (!b || !b.haywire || b.leaving || mode !== 'fight' || ctx.paused) return 'none';
    const own = owned();
    if (!own.length) { toast('You need a staff to cast spells.', 3); return 'nostaff'; }
    const wn = R.weakNow(b);
    const el = (story && wn.length > 1 ? wn[turn++ % wn.length] : wn[0]) || own[0];   // simple spells: always the spell this robot needs right now (story: a many-spell robot takes turns)
    if (b.hidden) { toast('It is hiding in its box! Wait for it to peek out.', 2.5); return 'hidden'; }
    if (!near(b, player.x, player.z, A.castR)) {   // walk up and stop short (never into the robot), then tap again
      const dx = player.x - b.x, dz = player.z - b.z, d = Math.hypot(dx, dz) || 1, k = (A.castR - 3) / d;
      toast('Walking closer… tap again to cast.', 2.5); if (ex.walkTo) ex.walkTo(b.x + dx * k, b.z + dz * k); return 'far';
    }
    const ok = ex.spell.open({ element: el, title: title(el, true), onDone: res => castDone(id, el, res) });
    return ok ? 'open' : 'none';
  }
  /* stars for any fight's right-first-time answer (the field robots and Robo-Daddy too); the streak only in the ring */
  function record(el, res, arena = false) {
    if (!res || res.cancelled || !R.ELEMENTS.includes(el)) return;
    if (res.outcome === 'zap') {
      const r = R.addStar(save(), el); commit(r.save);
      if (r.up) { toast(`Your ${R.EL_NAME[el]} spell grew! Level ${r.level}: ${R.LEVEL_TITLES[r.level - 1]}.`, 4); sfx('level'); }
    }
    if (arena) { streak = R.streakStep(streak, res.outcome); if (streak.charged) toast('Mega Spell ready! Tap it to hit every robot near you.', 4); }
  }
  function castDone(id, el, res) {
    if (ex.questRight) ex.questRight(res);
    if (!res || res.cancelled) return;
    record(el, res, true);
    const b = bots.find(x => x.id === id);
    if (!b || !b.haywire || b.leaving || mode !== 'fight') { paint(); return; }
    const pw = R.power(lv(el)), before = b.bars;
    const out = R.castOnBot(b, el, res.outcome, pw);
    bolt(el, b, pw.size);
    if (out.bounced) { toast("That spell bounced off. Look at the robot's badge colour.", 4); paint(); return; }
    Object.assign(b, out.bot); b.hitT = 0.5; paintBot(b);
    if (res.outcome === 'zap') {
      sfx('zap'); burstAt(b, 10);
      if (pw.stunR) for (const o of live()) if (o !== b && near(o, b.x, b.z, pw.stunR)) o.stunned = STUN_S;
      if (pw.splash) {
        const o = live().find(o => o !== b && near(o, b.x, b.z, 3.5) && R.weakNow(o).includes(el));
        if (o) { const r = R.castOnBot(o, el, 'zap', R.power(1)); const ob = o.bars; Object.assign(o, r.bot); bolt(el, o, pw.size * 0.7); after(o, ob, r); }
      }
    }
    after(b, before, out);
    if (!out.rebooted && res.outcome === 'zap' && b.haywire) toast(b.bars === 1 ? 'Zap! One more spell.' : `Zap! ${b.bars} more spells.`, 2);
    if (out.bounce > 0) hurt(out.bounce);
    checkClear(); paint();
  }
  /* after a robot loses bars: Snowglobe's snow bots, Robo-Daddy's helpers, a reboot */
  function after(b, before, out) {
    if (b.trick === 'snowmen' && R.snowmanDue(before, b.bars) && bots.filter(o => o.snow && o.haywire).length < 2) {
      const s = spawn({ ...R.makeBot('bitbot', ['ice']), snow: true }, b.x + (rng() - 0.5) * 2, b.z + 1.5); if (s) toast('Snowglobe made a little snow bot!', 2.5);
    }
    if (out.phaseDone) {
      const el = R.weakNow(b)[0]; toast(`Robo-Daddy: BEEP! Now try ${R.EL_NAME[el]}! Here comes my helper!`, 4);
      spawn({ ...R.makeBot('bitbot', [el]), weak: [el] }, b.x + 1.5, b.z + 1);
      if (rig) rig.robo.setColor(ELEMENT_COLOR[el]);
    }
    if (out.rebooted) reboot(b);
  }
  function reboot(b) {
    b.haywire = false; b.stunned = 0; b.hidden = false; b.spin = reduceMotion ? 0.3 : 1.2; paintBot(b);
    sfx('pop'); burstAt(b, reduceMotion ? 12 : 30);
    toast(b.boss ? `${R.BOSSES[b.boss].name}: ${R.BOSSES[b.boss].bye}` : R.THANKS[Math.floor(rng() * R.THANKS.length) % R.THANKS.length], b.boss ? 4 : 2);
    if (R.RUMBLE_KINDS.includes(b.kind) && !b.boss) commit(R.noteKind(save(), b.kind, true));
    if (ex.noteReboot) ex.noteReboot();
    if (b.kind === 'splitbot' && !b.boss) for (const s of [-1, 1]) spawn({ ...R.makeBot('bitbot', b.weak), weak: b.weak.slice() }, b.x + s * 0.9, b.z, false);
    if (rig && rigBot === b) rig.robo.setColor(FRIENDLY_COLOR);
  }
  function hurt(n) {
    const r = R.takeBounce(guard, n); guard = r.guard;
    if (r.caught) toast('Your shield caught that one!', 2.5);
    sfx('boing'); ctx.hud.boing && ctx.hud.boing();
    if (guard.left <= 0) over();
  }
  function over() {
    mode = 'over'; sub = story ? 'Boing! Out of bounces. Try again whenever you like!' : `Boing! Out of bounces in round ${round}. Rest, then try again!`;
    for (const b of bots) b.leaving = true;
    if (ex.spell.snapshot().open) ex.spell.close();
    if (story) { stage = 0; paint(); if (story.onLose) story.onLose(); return; }
    toast('Boing! Out of bounces. Everything you won is saved.', 4); paint();
  }
  function checkClear() {
    if (mode !== 'fight' || live().length) return;
    if (story) {
      if (stage === 0) { bossIn(); return; }
      mode = 'won'; sub = `${R.BOSSES[story.boss].name} is rebooted!`; sfx('win');
      burstAt({ x: player.x, y: player.y, z: player.z, scale: 1 }, reduceMotion ? 16 : 40);
      paint(); if (story.onWin) story.onWin();
      return;
    }
    const w = R.winRound(save(), round); commit(w.save, { pop: w.reward.blocks[0] ? w.reward.blocks[0].type : null });
    mode = 'cleared';
    const blocks = w.reward.blocks.map(x => ` and ${x.n} ${BLOCK_NAMES[x.type].toLowerCase()}${x.n > 1 ? 's' : ''}`).join('');
    sub = `Round ${round} done! +${money(w.reward.cents)}${blocks}${w.newBest ? '. New best!' : '.'}`;
    if (w.reward.trophy) sub += ' A trophy!';
    toast(`Round ${round} cleared!`, 3); sfx('win');
    burstAt({ x: player.x, y: player.y, z: player.z, scale: 1 }, reduceMotion ? 16 : 40);
    const boss = R.isBossRound(round) ? R.bossFor(round, owned()).id : null;
    if (w.reward.trophy && boss && ex.bankBonus) ex.bankBonus('rumble-' + boss, `Den Island · Robot Rumble ${R.BOSSES[boss].name}`);
    paint();
  }
  function mega() {
    if (mode !== 'fight' || !streak.mega || ctx.paused) return false;
    streak = R.useMega(); sfx('mega');
    const hit = live().filter(b => near(b, player.x, player.z, A.megaR));
    for (const b of hit) { const before = b.bars, r = R.megaHit(b); Object.assign(b, r.bot); b.hitT = 0.5; paintBot(b); bolt(R.weakNow(b)[0] || 'fire', b, 0.5); after(b, before, r); }
    burstAt({ x: player.x, y: player.y + 0.5, z: player.z, scale: 1 }, reduceMotion ? 16 : 40);
    toast(hit.length ? 'MEGA SPELL!' : 'Mega Spell! Walk closer to the robots next time.', 2.5);
    checkClear(); paint();
    return hit.length;
  }

  /* ---------- feel: bolts, foam, confetti ---------- */
  function burstAt(b, n) { if (ctx.burst) ctx.burst(new THREE.Vector3(b.x, (b.y ?? 6) + 1 * (b.scale || 1), b.z), n); }
  function bolt(el, b, size) {
    if (!built) return;
    const k = bolts.find(x => x.t >= 1) || bolts[0];
    k.m.material.color.setHex(ELEMENT_COLOR[el] || 0xffffff); k.m.scale.setScalar(size);
    k.from = new THREE.Vector3(player.x, player.y + 1.3, player.z); k.to = new THREE.Vector3(b.x, (b.y ?? 6) + 0.8 * (b.scale || 1), b.z);
    k.t = reduceMotion ? 0.999 : 0; k.m.visible = !reduceMotion; k.m.position.copy(reduceMotion ? k.to : k.from);
  }
  function throwFoam(b) {
    if (!built) return;
    const f = foams.find(x => x.t >= 1); if (!f) return;
    f.from = new THREE.Vector3(b.x, b.y + 1, b.z); f.to = new THREE.Vector3(player.x, player.y + 0.3, player.z); f.t = 0; f.m.visible = true; f.m.position.copy(f.from);
  }

  /* ---------- the frame ---------- */
  function step(dt, t) {
    now = t;
    const paused = !!ctx.paused, hero = { x: player.x, z: player.z };
    for (const b of bots.slice()) {
      if (b.drop > 0) b.drop = Math.max(0, b.drop - dt * 2);
      if (b.hitT > 0) b.hitT = Math.max(0, b.hitT - dt);
      if (paused) continue;
      if (b.spin > 0) { b.spin = Math.max(0, b.spin - dt); if (b.spin === 0) b.leaving = true; continue; }
      if (b.leaving) {
        const a = Math.atan2(b.z - A.z, b.x - A.x), sp = 3.2 * dt;
        b.x += Math.cos(a) * sp; b.z += Math.sin(a) * sp; b.face = Math.atan2(Math.cos(a), Math.sin(a)); b.exit += dt; b.wob += dt * 2;
        if (b.exit > 2.6 || reduceMotion || Math.hypot(b.x - A.x, b.z - A.z) > A.ring + 1) { bots.splice(bots.indexOf(b), 1); clearSlot(b.slot); if (rigBot === b && rig) { scene.remove(rig.root); rig = null; rigBot = null; } }
        continue;
      }
      if (b.stunned > 0) { b.stunned = Math.max(0, b.stunned - dt); continue; }
      const k = dt * speedK;
      if (b.kind === 'peekabot' && !b.boss) { b.peekT -= k; if (b.peekT <= 0) { b.hidden = !b.hidden; b.peekT = b.hidden ? 2.5 : 4; } if (b.hidden) continue; }
      if (b.kind === 'foambot' && speedK > 0) { b.foamT -= k; if (b.foamT <= 0) { b.foamT = 4 + rng() * 2; if (near(b, hero.x, hero.z, 7)) throwFoam(b); } }
      if (b.trick === 'magnet' && speedK > 0 && mode === 'fight') {
        const d = Math.hypot(hero.x - b.x, hero.z - b.z);
        if (d < 9 && d > 1.6) { const s = 0.55 * k, nx = player.x - (hero.x - b.x) / d * s, nz = player.z - (hero.z - b.z) / d * s; if (floorAt(nx, nz, player.y + 0.6) != null) { player.x = nx; player.z = nz; } }
        if (d <= 1.6 && t - clangAt > 2.5) { clangAt = t; toast('Clang! Stuck to the magnet! Walk away from him.', 3); for (let i = 0; i < 10; i++) { const nx = player.x + (hero.x - b.x) / (d || 1) * 0.25, nz = player.z + (hero.z - b.z) / (d || 1) * 0.25; if (floorAt(nx, nz, player.y + 0.6) != null) { player.x = nx; player.z = nz; } } hurt(1); paint(); }
      }
      /* wander inside the ring; near the hero, come and wiggle close by (they never bump in the ring) */
      const dh = Math.hypot(hero.x - b.x, hero.z - b.z), speed = (b.kind === 'chonkbot' || b.boss ? 0.7 : b.kind === 'bitbot' ? 1.6 : 1.1) * k;
      let tx = null, tz = null;
      if (dh < 6 && dh > 2.2 && !b.boss) { tx = hero.x + (b.x - hero.x) / dh * 2; tz = hero.z + (b.z - hero.z) / dh * 2; }
      else if (dh >= 6 || b.boss) {
        if (!b.goal) { b.wait -= k; if (b.wait <= 0) { const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * (b.boss ? 2.5 : A.r); b.goal = { x: A.x + Math.cos(a) * d, z: A.z + Math.sin(a) * d }; } }
        if (b.goal) { tx = b.goal.x; tz = b.goal.z; }
      }
      if (tx !== null && speed > 0) {
        const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz);
        if (d < 0.15) { b.goal = null; b.wait = 0.8 + rng() * 2; }
        else { const s = Math.min(d, speed); const nx = b.x + dx / d * s, nz = b.z + dz / d * s; if (Math.hypot(nx - A.x, nz - A.z) <= A.r) { b.x = nx; b.z = nz; b.face = Math.atan2(dx, dz); b.wob += k * 1.5; } else b.goal = null; }
      } else b.wob += k * 0.4;
      if (dh <= 2.4) b.face = Math.atan2(hero.x - b.x, hero.z - b.z);
    }
    /* bolts and foam */
    for (const k of bolts) {
      if (k.t >= 1) continue;
      k.t = Math.min(1, k.t + dt / k.dur);
      k.m.position.lerpVectors(k.from, k.to, k.t); k.m.position.y += Math.sin(k.t * Math.PI) * 0.6; k.m.rotation.y += dt * 12;
      if (k.t >= 1) k.m.visible = false;
    }
    for (const f of foams) {
      if (f.t >= 1) continue;
      if (!paused) f.t = Math.min(1, f.t + dt / 1.0);
      f.m.position.lerpVectors(f.from, f.to, f.t); f.m.position.y += Math.sin(f.t * Math.PI) * 2;
      if (f.t >= 1) {
        f.m.visible = false;
        if (Math.hypot(player.x - f.to.x, player.z - f.to.z) < 1.1 && t - splatAt > 5) { splatAt = t; toast('Splat! Just foam. It tickles!', 2); sfx('boing'); }
      }
    }
    render(t);
  }
  function render(t) {
    if (!built) return;
    const cam = camera.position;
    for (const b of bots) {
      if (rigBot === b && rig) {
        rig.root.position.set(b.x, b.y + (b.drop > 0 ? b.drop * 4 : 0), b.z);
        rig.root.rotation.y = b.face + (b.spin > 0 ? (1.2 - b.spin) * Math.PI * 4 : 0);
        rig.robo.hat.rotation.y = b.hitT > 0 ? b.hitT * Math.PI * 8 : 0;
        rig.robo.cane.rotation.y += 0.05;
        animateCritter(rig, 1 / 60, b.leaving || b.goal ? 0.6 : 0, reduceMotion, t);
      }
      const s = b.scale || 1;
      const tilt = b.haywire && !reduceMotion ? Math.sin(b.wob * 7) * 0.08 : 0;
      const spinA = b.spin > 0 ? (1.2 - b.spin) * Math.PI * 4 : 0;
      E.set(0, b.face + spinA, tilt); Q.setFromEuler(E);
      const hop = b.spin > 0 ? Math.sin((1.2 - b.spin) / 1.2 * Math.PI) * 0.5 : b.leaving ? Math.abs(Math.sin(b.wob * 6)) * 0.3 : (b.haywire && !b.stunned && !reduceMotion ? Math.abs(Math.sin(b.wob * 9)) * 0.04 : 0);
      const shake = b.hitT > 0 && !reduceMotion ? Math.sin(b.hitT * 60) * 0.06 : 0;
      M.compose(V.set(b.x + shake, b.y + hop + (b.drop > 0 ? b.drop * 4 : 0), b.z), Q, SC.set(s, s, s));
      for (const p of b.parts) {
        const show = b.hidden ? p.role === 'crate' || p.role === 'light' : p.role !== 'crate' && !(p.role === 'brolly' && !b.haywire);
        if (!show) { meshes[p.mesh].setMatrixAt(idx(b, p), ZERO); continue; }
        L.makeTranslation(p.pos[0], p.pos[1], p.pos[2]); S.makeScale(p.scale[0], p.scale[1], p.scale[2]);
        meshes[p.mesh].setMatrixAt(idx(b, p), L.premultiply(M).multiply(S));
      }
      /* the bars over a haywire robot: one block per bar, the badge colour while full, grey once used */
      const segs = Math.min(b.max, BARMAX), showBars = b.haywire && !b.leaving && !b.hidden;
      const top = b.boss === 'robodaddy2' ? 2.9 * s : 1.75 * s + 0.2, w = b.boss ? 0.34 : 0.3, ry = Math.atan2(cam.x - b.x, cam.z - b.z);
      E.set(0, ry, 0); Q.setFromEuler(E);
      const filled = Math.round(b.bars / b.max * segs), hex = R.badgeHex(b);
      for (let j = 0; j < BARMAX; j++) {
        const i = b.slot * BARMAX + j;
        if (!showBars || j >= segs) { barMesh.setMatrixAt(i, ZERO); continue; }
        const off = (j - (segs - 1) / 2) * (w + 0.05);
        V.set(b.x + Math.cos(ry) * off, b.y + top + (b.drop > 0 ? b.drop * 4 : 0), b.z - Math.sin(ry) * off);
        M.compose(V, Q, SC.set(w, 0.22, 0.08)); barMesh.setMatrixAt(i, M);
        barMesh.setColorAt(i, col.setHex(j < filled ? hex : 0x4a4f5c));
      }
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    barMesh.instanceMatrix.needsUpdate = true; if (barMesh.instanceColor) barMesh.instanceColor.needsUpdate = true;
  }

  /* ---------- the sign at the gate (built near) and the "it is open" toast ---------- */
  let sign = null, calm = 0, toldAt = 0;
  function signTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#8e5a2c'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff4dc'; g.fillRect(8, 8, 240, 112);
    g.fillStyle = '#e6494f'; g.fillRect(8, 8, 240, 16);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3b2414';
    g.font = '900 36px "Trebuchet MS", system-ui, sans-serif'; g.fillText('Robot Rumble', 128, 62);
    g.font = '800 24px "Trebuchet MS", system-ui, sans-serif'; g.fillStyle = '#6b4423'; g.fillText('Spell fights!', 128, 98);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function tick() {
    if (story) return;
    const d = Math.hypot(player.x - 112, player.z - 86);
    if (d < BUILD_R && !sign) {
      const wood = new THREE.MeshLambertMaterial({ color: 0x8e5a2c }), face = new THREE.MeshLambertMaterial({ map: signTexture(), emissive: 0xffffff, emissiveIntensity: 0.15 });
      const y = floorAt(112.5, 86.5, 9) ?? 6;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.16), wood); post.position.set(112.5, y + 0.95, 86.5);
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 0.1), [wood, wood, wood, wood, face, wood]); board.position.set(112.5, y + 2.15, 86.5); board.rotation.y = Math.PI / 2;
      sign = [post, board]; for (const m of sign) { m.name = 'rumbleSign'; scene.add(m); }
    } else if (d > BUILD_R + 4 && sign) { for (const m of sign) { scene.remove(m); m.geometry.dispose(); [].concat(m.material).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); } sign = null; }
    const s = save();
    if (s.battle.told) return;
    /* the "it is open" toast comes later than chapter 1's card and scene: after a calm spell, or when the hero walks near */
    const t = performance.now() / 1000, dt = toldAt ? t - toldAt : 0; toldAt = t;
    const open = questOpen(s) && owned().length > 0, h = ctx.hud;
    const busy = !!ctx.paused || !!(h && (h.toastBlocked || h.toastVisible || (h.scene && h.scene.open) || (h.toastQueue && h.toastQueue.waiting.length)));
    calm = R.toldCalm(calm, dt, { open, busy });
    if (R.rumbleToldDue({ told: s.battle.told, open, busy, calm, dist: Math.hypot(player.x - R.TOLD_GATE.x, player.z - R.TOLD_GATE.z) })) {
      const n = { ...s, battle: { ...s.battle, told: true } }; commit(n);
      toast('A Robot Rumble arena opened in the south-east! Follow the path east, then south.', 6);
    }
  }

  /* ---------- the place ---------- */
  function tap(ray) {
    if (!built || mode !== 'fight') return false;
    let hit = null, hd = Infinity;
    const mh = ray.intersectObjects(meshes, false)[0];
    if (mh && mh.instanceId != null) { const k = meshes.indexOf(mh.object), slot = Math.floor(mh.instanceId / CAP[k]); const b = bots.find(x => x.slot === slot); if (b) { hit = b; hd = mh.distance; } }
    if (rig && rigBot) { const rh = ray.intersectObject(rig.root, true)[0]; if (rh && rh.distance < hd) hit = rigBot; }
    if (!hit) return false;
    cast(hit.id);
    return true;
  }
  function act(name, arg) {
    if (name === 'go' || name === 'start') {
      if (!inside || mode === 'fight' || ctx.paused) return false;
      if (story) return story.open() ? startBout() : false;
      return startRun(name === 'start' && Number.isInteger(arg) ? arg : mode === 'cleared' ? round + 1 : R.startRound(save().battle.best));
    }
    if (name === 'mega') return mega();
    if (name === 'cast') return cast(arg);
    if (name === 'speed') { speedK = Number(arg) || 0; return speedK; }
    if (name === 'place') { const b = bots.find(x => x.id === arg.id); if (b) Object.assign(b, arg.fields); return !!b; }
    if (name === 'streak') { streak = { ...streak, ...arg }; paint(); return streak; }
    return null;
  }
  const place = {
    id: placeId, anchor: { x: A.x, z: A.z },
    /* a story lair is a place only while it is open (a locked lair is walked past, not entered) */
    get radius() { return story && !inside && !story.open() ? 0 : A.radius; },
    enter() {
      inside = true; build(); bar.hidden = false;
      if (story) { mode = 'idle'; sub = ''; stage = 0; paint(); return; }
      mode = owned().length ? 'idle' : 'nostaff'; paint();
      if (owned().length) toast('Robot Rumble! Tap Start, then tap a robot to cast a spell.', 4);
    },
    leave() {
      inside = false;
      if (mode === 'fight') toast(story ? 'You left the Big Bot. Come back any time!' : 'You left the Rumble. Everything you won is saved.', 3);
      for (const b of bots.slice()) clearSlot(b.slot);
      bots = []; mode = 'idle'; streak = R.freshStreak(); drop(); bar.hidden = true; stage = 0;
    },
    update(dt, t) { step(dt, t); if (last !== mode) { last = mode; paint(); } },
    tap, act, record, tick,
    title: el => title(el, false),
    story: story ? { region: story.region, boss: story.boss } : null,
    snapshot: () => ({ id: placeId, stage, mode, round, best: save().battle.best, start: R.startRound(save().battle.best), built, inside, barShown: !bar.hidden,
      guard: { ...guard }, streak: { ...streak }, stars: { ...save().battle.stars }, trophies: save().battle.trophies.slice(), sfx: sfxLog.slice(),
      bots: bots.map(b => ({ id: b.id, kind: b.kind, name: b.boss ? R.BOSSES[b.boss].name : KIND_NAMES[b.kind], boss: b.boss, x: b.x, y: b.y, z: b.z, bars: b.bars, max: b.max,
        weak: R.weakNow(b), haywire: b.haywire, leaving: b.leaving, hidden: b.hidden, stunned: b.stunned })),
      sub: $('.rb-sub').textContent, rig: !!rig }),
  };
  return place;
}
