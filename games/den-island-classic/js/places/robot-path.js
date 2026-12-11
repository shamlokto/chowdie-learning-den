// Den Island place 1: the Robot Path. A robot rolls round the track and stops at a row of three number gates before each
// question. The child walks Chowdie into a gate. No timer: the robot waits for as long as it takes.
// The question sets are RobotQ (games/robot-rush/questions.js) and P1SumsQ (js/gen/p1-sums.js), which have one shape.
// Pure helpers (answerOnce, nearMisses, gateChoices) are exported for the node tests; createRobotPath(ctx) needs the browser.
import { award, markPassed, rewardFor, stageResult, P3_BASE } from '../state.js';

const globalOf = name => (typeof globalThis !== 'undefined' ? globalThis[name] : undefined);

/* true once per gate. False while a hint is showing, while the gate is locked (still shaking after a wrong answer) or when
   this gate has already been answered. The caller sets state.hintShowing from the HUD every time it asks. */
export function answerOnce(gate, state) {
  if (!gate || state.hintShowing || (state.lock || 0) > 0) return false;
  if (state.answered.has(gate.id)) return false;
  state.answered.add(gate.id);
  return true;
}

const capOf = q => (q.stage ? [10, 20, 100, 100][q.stage - 1] : Infinity);
const uniq = list => [...new Set(list)];
function shuffled(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/* the slips a child is likely to make: the other way round a regroup, the first step of a boss, a table next door */
export function nearMisses(q) {
  const a = q.answer, p = q.params || {}, special = [];
  if (q.boss) special.push(...[].concat(q.step1));
  if (q.kind === 'add') { special.push(a - 10, a + 10); }
  else if (q.kind === 'sub') {
    const ones = Math.abs((p.a % 10) - (p.b % 10)), tens = Math.floor(p.a / 10) - Math.floor(p.b / 10);
    special.push(tens * 10 + ones, a + 10, a - 10);   // the smaller digit taken from the larger, or the ten left out
  } else if (q.kind === 'bond') special.push(p.part, p.whole);
  else if (q.kind === 'multiply') { const t = p.a * p.b; special.push(t - p.a, t + p.a, t - p.b, t + p.b); }
  else if (q.kind === 'divide') special.push(p.divisor, a - 1, a + 1);
  else if (q.kind === 'missing_number') special.push(p.table, p.other);
  const cap = capOf(q);   // P1 gates stay inside the stage's own range (10, 20 or 100)
  const ok = v => Number.isInteger(v) && v >= 0 && v !== a && v <= cap;
  return uniq([...special, a + 1, a - 1, a + 2, a - 2, a + 10, a - 10, a + 3, a - 3]).filter(ok);
}
/* three different whole numbers in order: the answer and two near misses */
export function gateChoices(q, rng) {
  const a = q.answer, cap = capOf(q);
  const ok = v => Number.isInteger(v) && v >= 0 && v !== a && v <= cap;
  const special = uniq([...(q.boss ? [].concat(q.step1) : []), ...nearMisses(q)]).filter(ok);
  const first = shuffled(special.slice(0, 4), rng).slice(0, 2);
  const picks = [...first];
  for (const v of shuffled(special.slice(4), rng)) if (picks.length < 2) picks.push(v);
  for (let v = 0; picks.length < 2 && v < 1000; v++) if (ok(v) && !picks.includes(v)) picks.push(v);
  return [a, ...picks].sort((x, y) => x - y);
}

const SAY = {
  count_on: 'Start at the first number and count on.',
  bond_wrong: 'Count the counters. The two colours make the whole.',
  make_ten: 'Make ten first. Then do the rest.',
  tens_first: 'Do the tens first. Then the ones.',
  regroup_wrong: 'Line up the ones. Do you need to regroup?',
  times_wrong: 'Count in steps of the table, one row at a time.',
  divide_wrong: 'How many groups of that size make the big number? Use the times table backwards.',
  missing_wrong: 'Use the fact family: multiplication and division are partners.',
  boss_one_step: 'That is step 1. Now use it for step 2!',
  boss_wrong: 'The boss has two steps. Do step 1, then step 2.',
};

const SPEED = 3.4;                 // the robot's speed along the track
const ROW_SPACING = 2.6;
const COLOURS = [['#ff8fa3', '#d9506c'], ['#7fd3ff', '#2f8fcf'], ['#9be38a', '#47a33a']];

export function createRobotPath(ctx) {
  const { THREE } = ctx;
  const info = ctx.world.info, T = info.track, loop = info.loop;
  const cx = (T.x0 + T.x1 + 1) / 2, cz = (T.z0 + T.z1 + 1) / 2;
  const segs = []; let total = 0;
  for (let i = 0; i < 4; i++) { const a = loop[i], b = loop[(i + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, len]); total += len; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* a point on the loop at distance s (clockwise from the north-west corner) and the heading there */
  function onLoop(s) {
    s = ((s % total) + total) % total;
    for (const [a, b, len] of segs) {
      if (s <= len) { const t = s / len; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, face: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
      s -= len;
    }
    return { x: loop[0][0], z: loop[0][1], face: 0 };
  }
  /* four stops, one per side of the track; the gate row sits two blocks in from the robot, facing it */
  const mid = i => segs.slice(0, i).reduce((n, s) => n + s[2], 0) + segs[i][2] / 2;
  const STOPS = [0, 1, 2, 3].map(i => {
    const at = onLoop(mid(i)), vertical = i % 2 === 1, inward = [[0, 1], [-1, 0], [0, -1], [1, 0]][i];
    const row = [-1, 0, 1].map(k => ({ x: at.x + inward[0] * 2.2 + (vertical ? 0 : k * ROW_SPACING), z: at.z + inward[1] * 2.2 + (vertical ? k * ROW_SPACING : 0) }));
    return { s: mid(i), robot: at, row, face: Math.atan2(inward[0], inward[1]) };
  });

  // ---------- scene ----------
  const group = new THREE.Group(); group.visible = false; ctx.scene.add(group);
  const gateGroup = new THREE.Group(); group.add(gateGroup);
  const ambient = ctx.ambientRobot;
  const boss = ctx.makeRobot();
  boss.root.scale.setScalar(2.7); boss.root.visible = false; group.add(boss.root);
  boss.bulb.color.set(0xff8a30); boss.bulb.emissive.set(0xff6a10);
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,170,0.95)'); gr.addColorStop(0.4, 'rgba(255,200,60,0.45)'); gr.addColorStop(1, 'rgba(255,200,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();

  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  /* the question sign: a short sum on one line, a boss word problem wrapped over several */
  function labelSprite(text, isBoss) {
    const W = 1024, font = isBoss ? 56 : 104, lineH = isBoss ? 72 : 120;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = W; g.font = `900 ${font}px "Trebuchet MS", "Avenir Next", system-ui, sans-serif`;
    const lines = []; let cur = '';
    for (const word of text.split(' ')) { const t = cur ? cur + ' ' + word : word; if (g.measureText(t).width > W - 120 && cur) { lines.push(cur); cur = word; } else cur = t; }
    lines.push(cur);
    const H = lines.length * lineH + 80; c.height = H;
    g.font = `900 ${font}px "Trebuchet MS", "Avenir Next", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(80,40,10,0.35)'; roundRect(g, 26, 34, W - 40, H - 44, 40); g.fill();
    g.fillStyle = '#fff6e6'; g.strokeStyle = '#8e5a2c'; g.lineWidth = 12; roundRect(g, 16, 16, W - 40, H - 44, 40); g.fill(); g.stroke();
    g.fillStyle = '#3b2414'; lines.forEach((l, i) => g.fillText(l, W / 2 - 4, 40 + lineH * (i + 0.5) + 6));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
    const w = isBoss ? 4.6 : 3.6; s.scale.set(w, w * H / W, 1); s.renderOrder = 5;
    return s;
  }
  function numberMaterial(n, k) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const [light, dark] = COLOURS[k];
    g.fillStyle = dark; g.fillRect(0, 0, 64, 64); g.fillStyle = light; g.fillRect(4, 4, 56, 56);
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(4, 4, 56, 4); g.fillRect(4, 4, 4, 56);
    g.font = `900 ${String(n).length > 2 ? 30 : 38}px "Trebuchet MS", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 7; g.strokeStyle = '#3b2414'; g.strokeText(String(n), 32, 34); g.fillStyle = '#fff'; g.fillText(String(n), 32, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveIntensity: 0.08 });
  }
  function disposeGates() {
    gateGroup.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      for (const m of [].concat(o.material || [])) { if (m.map && m.map !== glowTex) m.map.dispose(); m.dispose(); }
    });
    gateGroup.clear();
  }

  /* the boss's word problem is too long for a sign in the world: it goes in a bar at the top of the screen (real text, so it stays crisp on a phone) */
  const bar = document.createElement('p');
  bar.className = 'question-bar'; bar.hidden = true; bar.setAttribute('role', 'status');
  document.body.appendChild(bar);

  // ---------- the stage ----------
  const place = {
    id: 'robot', anchor: { x: cx, z: cz }, center: { x: cx, z: cz }, radius: 7.5,
    touchables: [],
  };
  let on = false, t = 0, speed = 1;
  let Q = null, stage = 1, storeStage = 1, items = [], qi = 0, outcomes = null, phase = 'idle', phaseT = 0;
  let stopIx = 0, rs = 0, gates = [], label = null, attempts = 0, glowRight = false, lock = 0;
  let activeRig = null, unsub = null;
  const astate = { answered: new Set(), hintShowing: false, lock: 0 };
  let unanswerOnClose = null;

  const levelStages = () => (ctx.level === 'p3' ? { Q: globalOf('RobotQ'), first: 3, n: 3, base: P3_BASE.robot } : { Q: globalOf('P1SumsQ'), first: 1, n: 4, base: 0 });
  /* progress is stored per place as stage numbers. P1 uses 1-4; P3 uses 5-7 (shown as stages 1-3), so the two levels never share a tick. */
  function pickStage() {
    const L = levelStages(), passed = ctx.state.save.places.robot.passed;
    let n = 1; while (n < L.n && passed.includes(L.base + n)) n++;
    return { L, n };
  }
  function startStage() {
    const { L, n } = pickStage();
    Q = L.Q; stage = n; storeStage = L.base + n;
    const r = Q.round(L.first + n - 1, ctx.rng);
    items = [...r.waves.flat(), r.boss];
    outcomes = { waves: r.waves.map(w => w.map(() => 'missed')), boss: 'missed' };
    qi = -1;
    const info_ = Q.STAGES[L.first + n - 2], title = info_ ? info_.title : '';
    ctx.toast(`Robot Path, stage ${n}${title ? ': ' + title : ''}. Walk into the right number!`, 3.5);
    nextQuestion();
  }
  const waveSizes = () => outcomes.waves.map(w => w.length);
  function recordOutcome(i, value) {
    const sizes = waveSizes();
    if (i >= items.length - 1) { outcomes.boss = value; return; }
    let k = i, w = 0; while (k >= sizes[w]) { k -= sizes[w]; w++; }
    outcomes.waves[w][k] = value;
  }

  function setRig(boss_) {
    activeRig = boss_ ? boss : ambient.rig;
    boss.root.visible = !!boss_ && on;
    ambient.rig.root.visible = !boss_ || !on;
  }
  function nextQuestion() {
    qi++;
    if (qi >= items.length) { finishStage(); return; }
    const isBoss = qi === items.length - 1;
    // the next stop is the first one ahead of the robot
    let best = 0, bestD = Infinity;
    STOPS.forEach((s, i) => { const d = ((s.s - rs) % total + total) % total; const dd = d < 0.5 ? d + total : d; if (dd < bestD) { bestD = dd; best = i; } });
    stopIx = best;
    setRig(isBoss);
    clearGates();
    phase = 'drive'; phaseT = 0; attempts = 0; glowRight = false; lock = 0; astate.lock = 0; astate.answered.clear();
  }
  function clearGates() { disposeGates(); gates = []; label = null; place.touchables = []; bar.hidden = true; }

  function openGates() {
    const q = items[qi], isBoss = qi === items.length - 1, stop = STOPS[stopIx];
    const choices = gateChoices(q, ctx.rng);
    clearGates();
    choices.forEach((n, k) => {
      const mat = numberMaterial(n, k), plain = numberMaterial('', k);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), [mat, mat, mat, plain, mat, mat]);
      const p = stop.row[k], y = ctx.world.groundTop(p.x, p.z) + 0.45;
      m.position.set(p.x, y, p.z); m.castShadow = true; m.scale.setScalar(0.01);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
      glow.scale.setScalar(2.4); m.add(glow);
      const gate = { id: `${qi}-${k}`, n, k, mesh: m, glow, base: new THREE.Vector3(p.x, y, p.z), shake: 0, armed: false, right: Q.check(q, n), gone: 0 };
      m.userData.gate = gate;
      gateGroup.add(m); gates.push(gate);
    });
    const mid = stop.row[1], gy = ctx.world.groundTop(mid.x, mid.z);
    label = labelSprite(isBoss ? 'Boss robot! ? ' : q.prompt, false);
    bar.textContent = isBoss ? q.prompt : ''; bar.hidden = !isBoss;
    if (isBoss) ctx.hud.hideToast();   // the toasts and this bar share the top of a phone
    label.position.set(mid.x, gy + (isBoss ? 4.6 : 3.1), mid.z); gateGroup.add(label);
    phase = 'ask'; phaseT = 0;
  }

  /* the words go in the hint panel itself (a toast on top of it would cover the picture on a phone) */
  function showHint(q, wrongN, lead) {
    const h = Q.hint(q, wrongN);
    ctx.showHint(h.picture, { say: `${lead} ${SAY[h.key] || ''}`.trim() });
  }
  function shove(g) {
    const dx = ctx.player.x - g.base.x, dz = ctx.player.z - g.base.z, d = Math.hypot(dx, dz) || 1;
    for (let k = 0; k < 8; k++) {
      const nx = ctx.player.x + dx / d * 0.2, nz = ctx.player.z + dz / d * 0.2;
      if (ctx.world.floorAt(nx, nz, ctx.player.y) === null) break;
      ctx.player.x = nx; ctx.player.z = nz;
    }
    ctx.clearWalk();
  }

  /* a gate was walked into (or the test hook said so). The one place an answer can score. */
  function answerGate(g) {
    if (!on || phase !== 'ask' || !g) return false;
    astate.hintShowing = ctx.hud.hintVisible;
    astate.lock = lock;
    if (!answerOnce(g, astate)) return false;
    const q = items[qi], isBossQ = !!q.boss;
    if (Q.check(q, g.n)) {
      phase = 'won'; phaseT = 0;             // the phase changes first, so this question can only ever score once
      ctx.hud.hideHint();
      recordOutcome(qi, attempts === 0 ? 'first' : attempts === 1 ? 'second' : 'missed');
      if (attempts < 2) ctx.state.commit(award(ctx.state.save, 'stone', 1), { pop: 'stone' });
      ctx.burst(g.mesh.position.clone(), 26);
      ctx.toast(attempts === 0 ? 'Yes! A stone block.' : attempts === 1 ? 'You got it! A stone block.' : 'Onwards! Try the next one.', 2);
      return true;
    }
    attempts++;
    g.shake = 0.6; lock = 0.9; astate.lock = 0.9;
    shove(g);
    if (attempts === 1) {
      showHint(q, g.n, `${isBossQ ? q.prompt + ' ' : ''}Not ${g.n}. Try again!`);
      unanswerOnClose = g;                    // the wrong gate opens again once the hint is closed
    } else {
      glowRight = true;                       // a second miss: the right gate lights up, and this robot does not count
      showHint(q, g.n, (isBossQ ? q.prompt + ' ' : '') + 'Not quite. The glowing gate is the right one. Walk into it to go on.');
      unanswerOnClose = g;
    }
    return true;
  }

  function finishStage() {
    phase = 'done'; phaseT = 0; clearGates();
    const sr = stageResult('robot', outcomes, { robotResult: Q.result });
    const sizes = waveSizes(), last = sizes[sizes.length - 1];
    if (sr.passed) {
      const { save, firstTime } = markPassed(ctx.state.save, 'robot', storeStage);
      let next = save;
      if (firstTime) { const r = rewardFor('robot', storeStage); next = award(next, r.type, r.n); }
      ctx.state.commit(next, firstTime ? { pop: rewardFor('robot', storeStage).type } : {});
      if (firstTime) { ctx.bankStars('robot', storeStage); ctx.toast(`Stage ${stage} done! ${sr.points} out of ${last}, and the boss robot is stopped. Bonus blocks!`, 5); }
      else ctx.toast(`Stage ${stage} again: ${sr.points} out of ${last}. Well done!`, 4);
      ctx.burst(new THREE.Vector3(ctx.player.x, ctx.player.y + 1.5, ctx.player.z), 40);
    } else {
      ctx.toast(`${sr.points} out of ${last} this time. You need 6 from the last ${last} robots and the boss robot stopped. Have another go!`, 5);
    }
    place.lastResult = { ...sr, stage, storeStage, passed: sr.passed };
  }

  // ---------- place lifecycle ----------
  place.enter = function () {
    on = true; t = 0;
    group.visible = true;
    ambient.hold(true);
    rs = ambient.rig.s || 0;
    ambient.rig.root.visible = true;
    unsub = ctx.hud.on('hintClosed', () => { if (unanswerOnClose) { astate.answered.delete(unanswerOnClose.id); unanswerOnClose = null; } });
    startStage();
  };
  place.leave = function () {
    on = false; phase = 'idle'; unanswerOnClose = null;
    boss.root.scale.setScalar(2.7); boss.root.rotation.y = 0;
    if (unsub) { unsub(); unsub = null; }
    ctx.hud.hideHint();
    clearGates(); group.visible = false; boss.root.visible = false; bar.hidden = true;
    ambient.rig.s = rs; ambient.rig.root.visible = true; ambient.hold(false);
  };

  function moveRig(rig, s, dt) {
    const p = onLoop(s);
    rig.root.position.set(p.x, ctx.world.groundTop(p.x, p.z) + (reduce ? 0 : Math.abs(Math.sin(t * 12)) * 0.03), p.z);
    let d = p.face - rig.root.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    rig.root.rotation.y += d * Math.min(1, dt * 8);
  }
  place.update = function (dt) {
    dt *= speed; t += dt; phaseT += dt;
    lock = Math.max(0, lock - dt); astate.lock = lock;
    astate.hintShowing = ctx.hud.hintVisible;
    const rig = activeRig || ambient.rig;
    rig.bulb.emissiveIntensity = 0.4 + 0.6 * (Math.sin(t * 6) > 0 ? 1 : 0);
    rig.head.rotation.y = Math.sin(t * 1.7) * 0.4;
    if (phase === 'drive') {
      const stop = STOPS[stopIx], remaining = ((stop.s - rs) % total + total) % total;
      const step = SPEED * dt;
      if (remaining <= step || remaining > total - 0.01) { rs = stop.s; moveRig(rig, rs, dt); openGates(); }
      else { rs = (rs + step) % total; moveRig(rig, rs, dt); }
    } else if (phase === 'ask' || phase === 'won') {
      moveRig(rig, rs, dt);
    }
    if (phase === 'ask') {
      const grow = Math.min(1, phaseT / 0.5), bob = reduce ? 0.02 : 0.1;
      const arm = [];
      for (const g of gates) {
        g.shake = Math.max(0, g.shake - dt);
        const sh = g.shake > 0 ? Math.sin(g.shake * 50) * 0.14 * (g.shake / 0.6) : 0;
        g.mesh.scale.setScalar(Math.max(0.01, grow));
        g.mesh.position.set(g.base.x + sh, g.base.y + Math.sin(t * 2.2 + g.k) * bob * 0.4 + 0.05, g.base.z);
        g.mesh.rotation.y = Math.sin(t * 1.4 + g.k) * 0.15 * (reduce ? 0.2 : 1);
        g.glow.material.opacity = glowRight && g.right ? 0.7 + 0.3 * Math.sin(t * 6) : 0;
        // a gate is live once it has grown and the child is not already standing in it, so a new row never answers by itself
        if (!g.armed && grow >= 1 && Math.hypot(ctx.player.x - g.base.x, ctx.player.z - g.base.z) > 1.2) g.armed = true;
        if (g.armed) arm.push(g.mesh);
      }
      place.touchables = arm;
    } else if (phase === 'won') {
      place.touchables = [];
      const k = Math.min(1, phaseT / 0.5);
      for (const g of gates) g.mesh.scale.setScalar(Math.max(0.01, 1 - k));
      if (label) label.material.opacity = 1 - k;
      if (phaseT > 0.7) { clearGates(); nextQuestion(); }
    } else if (phase === 'done') {
      if (rig === boss) { boss.root.rotation.y += dt * 6; boss.root.scale.setScalar(Math.max(0.5, 2.7 - phaseT * 0.6)); }
      if (phaseT > 2.5) { boss.root.scale.setScalar(2.7); startStage(); }
    }
  };
  place.onWalkInto = function (mesh) { if (mesh && mesh.userData && mesh.userData.gate) answerGate(mesh.userData.gate); };

  // ---------- test hooks (read through window.__den; they do not change normal play) ----------
  place.snapshot = () => ({
    phase, stage, storeStage, qIndex: qi, total: items.length, attempts, hintShowing: ctx.hud.hintVisible,
    prompt: items[qi] ? items[qi].prompt : null, boss: qi === items.length - 1,
    gates: gates.map(g => ({ n: g.n, right: g.right, x: g.base.x, z: g.base.z, armed: g.armed })),
    outcomes: outcomes ? JSON.parse(JSON.stringify(outcomes)) : null, last: place.lastResult || null, speed,
    robot: { x: (activeRig || ambient.rig).root.position.x, z: (activeRig || ambient.rig).root.position.z, boss: activeRig === boss },
    ambientVisible: ambient.rig.root.visible,
  });
  place.act = (name, arg) => {
    if (name === 'speed') { speed = arg || 1; return speed; }
    if (name === 'answer') {   // arg: 'right' | 'wrong'
      const g = gates.find(x => (arg === 'right') === x.right);
      return answerGate(g);
    }
    if (name === 'closeHint') { ctx.hud.hideHint(); return true; }
    return null;
  };
  return place;
}
