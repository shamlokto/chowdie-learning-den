/* The Den Portal in the world: a glowing blocky door in the village square (one mesh, one draw call, built once), its
   card, the gentle suggestions at natural pauses, the traveller's gift on coming back from a lesson and the mystery egg.
   The rules are in portal-rules.js; this file only shows them. Nothing here blocks, locks, slows or takes anything away. */
import { addMark } from './minimap-rules.js';
import { VILLAGE } from './layout.js';
import { BLOCK_NAMES } from './blocks.js';
import * as P from './portal-rules.js';

export const PORTAL = { x: 30.5, z: 49.5, stand: { x: 28.6, z: 49.5 } };   // the north of the square, beside the bridge path; it faces the path (west)
const bridgeFixed = save => !!(save && save.unlocks && Array.isArray(save.unlocks.bridge) && save.unlocks.bridge.length >= 6);
addMark({ id: 'portal', name: 'Den Portal', icon: '🚪', x: PORTAL.stand.x, z: PORTAL.stand.z, open: bridgeFixed });

const REACH = 3.4;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- the door: blocky pillars and a lintel, a glowing pane; vertex colours, one MeshBasicMaterial ---------- */
function makeDoor(THREE) {
  const pos = [], col = [], glow = [];
  const SH = [0.82, 0.82, 1, 0.55, 0.68, 0.68];   // +x -x +y -y +z -z: light baked in
  const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  function box(x0, y0, z0, x1, y1, z1, colour, isGlow = false) {
    const c = hex(colour);
    const F = [
      [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
      [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
      [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    ];
    F.forEach((q, f) => {
      for (const k of [0, 1, 2, 0, 2, 3]) {
        if (isGlow) glow.push({ i: pos.length / 3, y: q[k][1], z: q[k][2] });
        pos.push(...q[k]); col.push(c[0] * SH[f], c[1] * SH[f], c[2] * SH[f]);
      }
    });
  }
  const A = '#5b6fd6', B = '#4a5cc0', GOLD = '#ffcf3a';
  box(-1.3, -0.02, -2.6, 1.3, 0.22, 2.6, '#c9c2b4');                     // a stone step
  for (let y = 0; y < 4; y++) for (const z of [-2, 1]) box(-0.5, 0.2 + y, z, 0.5, 1.2 + y, z + 1, (y + (z > 0 ? 1 : 0)) % 2 ? A : B);   // two pillars
  box(-0.6, 4.2, -2.2, 0.6, 5.1, 2.2, GOLD);                              // the lintel
  box(-0.35, 5.1, -0.35, 0.35, 5.8, 0.35, '#7fe8ff');                     // a gem on top
  for (let y = 0; y < 8; y++) for (let z = 0; z < 4; z++) box(-0.08, 0.2 + y * 0.5, -1 + z * 0.5, 0.08, 0.7 + y * 0.5, -0.5 + z * 0.5, '#b48cff', true);   // the glowing pane, in little blocks
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }));
  return { mesh, glow };
}

/* ctx: { THREE, scene, player, floorAt, getSave, commit, toast, voiceOn(), busy(), view() -> { rumbleMode, round, bossDone },
   level(), iconFor, moneyText, saveNow(), pause(on), walkTo, walking(), T, storage, user, base, go(url), reduceMotion, now() } */
export function createPortal(ctx) {
  const { THREE, scene, player } = ctx;
  const door = makeDoor(THREE);
  const groundY = ctx.floorAt(PORTAL.x, PORTAL.z, 30) ?? 6;
  door.mesh.position.set(PORTAL.x, groundY, PORTAL.z);
  scene.add(door.mesh);
  const colAttr = door.mesh.geometry.attributes.color;

  let visit = 0, shown = false, quiet = false, wrong = P.WRONG_DEFAULT(), pending = null, idleT = 0, lastXZ = null, walkingTo = false;
  let prev = null, welcomed = false, lineN = Math.floor(Math.random() * 6), card = null, glowT = 0;
  const said = [], log = [];
  let data = { loaded: false, list: [], subjectOf: () => null, titleOf: p => p };

  /* ---------- the lessons: levels.json and the hub's order (fetched once; offline: no suggestions, nothing breaks) ---------- */
  const base = ctx.base || '../../';
  const lessons = Promise.allSettled([fetch(base + 'docs/curriculum/levels.json').then(r => r.json()), fetch(base + 'index.html').then(r => r.text())])
    .then(([lv, hub]) => {
      const decks = lv.status === 'fulfilled' && lv.value && Array.isArray(lv.value.decks) ? lv.value.decks : [];
      const order = hub.status === 'fulfilled' ? P.hubOrder(hub.value) : [];
      const byPath = new Map(decks.map(d => [d.path, d]));
      data = { loaded: true, decks, order, subjectOf: p => (byPath.get(p) || {}).subject || null, titleOf: p => P.cleanTitle((byPath.get(p) || {}).title) || '' };
    }).catch(() => { data = { ...data, loaded: true }; });

  /* ---------- reading island time (today's finished lessons) and the DenStars book ---------- */
  function todayLessons() {
    try {
      const st = ctx.T.load(ctx.storage, ctx.now ? ctx.now() : new Date()), k = ctx.T.kidOf(ctx.user);
      const ls = st && st.kids && st.kids[k] && Array.isArray(st.kids[k].lessons) ? st.kids[k].lessons : [];
      return { day: st.day || '', paths: ls.filter(p => typeof p === 'string') };
    } catch (e) { return { day: '', paths: [] }; }
  }
  function book() {
    try { const D = window.DenStars; return D && D.USERS && D.USERS[ctx.user] ? D.book(ctx.user) : null; } catch (e) { return null; }
  }
  function pick() {
    const list = P.lessonList(data.decks || [], data.order || [], ctx.level());
    const done = P.finishedSet({ book: book(), today: todayLessons().paths, done: (ctx.getSave().portal || {}).done || [] });
    const weak = P.weakElement(wrong), prefer = weak ? P.EL_SUBJECT[weak] : null;
    const day = Math.floor(Date.now() / 864e5);
    const r = P.pickLesson(list, done, { prefer, day });
    return r ? { ...r, spell: weak && r.lesson.subject === prefer ? weak : null } : null;
  }

  /* ---------- the card ---------- */
  const wrap = document.createElement('div');
  wrap.className = 'pt-wrap'; wrap.hidden = true; wrap.id = 'portalCard';
  wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'ptSay');
  document.body.appendChild(wrap);
  const chowdie = (window.DenIslandUI && window.DenIslandUI.CHOWDIE) || '';
  function speak(text) {
    if (!ctx.voiceOn()) return;
    said.push(text);
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.lang = 'en-GB'; speechSynthesis.speak(u); } catch (e) { /* no device voice */ }
  }
  function openCard(c) {
    card = c; ctx.pause(true); log.push(c.kind);
    const l = c.pick && c.pick.lesson;
    const lessonHtml = l ? `<div class="pt-lesson"><span class="pt-pic pt-${esc(l.subject)}" aria-hidden="true">${P.SUBJECT_PIC[l.subject] || '📚'}</span>
<span class="pt-info"><b class="pt-name">${esc(l.title)}</b><span class="pt-meta">${esc(P.SUBJECT_NAME[l.subject] || '')}${c.pick.kind === 'again' ? ' · play again' : c.pick.kind === 'boss' ? ' · challenge' : ''} · about ${P.MINUTES[l.level] || 10} minutes</span></span></div>` : '';
    const giftHtml = c.gift ? `<div class="pt-gift"><span class="pt-coin">🪙 ${esc(ctx.moneyText(c.gift.coins, ctx.level()))}</span>
<span class="pt-block"><img alt="" src="${esc(ctx.iconFor(c.gift.block))}">${esc(BLOCK_NAMES[c.gift.block] || c.gift.block)}</span></div>
${c.gift.star ? `<p class="pt-extra">⭐ ${esc(P.LINES.star[c.gift.star])}</p>` : ''}${c.gift.hatch ? `<p class="pt-extra">🐣 ${esc(P.LINES.hatch)}</p>` : ''}` : '';
    const buttons = c.kind === 'gift' || c.kind === 'none'
      ? `<div class="pt-btns"><button type="button" class="pt-btn pt-ok">${c.kind === 'gift' ? 'Thank you!' : 'OK'}</button></div>`
      : `<div class="pt-btns"><button type="button" class="pt-btn pt-go">Let's go!</button><button type="button" class="pt-btn pt-no">Not now</button></div>`;
    wrap.innerHTML = `<div class="pt-card${c.kind === 'gift' ? ' gift' : ''}">${chowdie}<p class="pt-say" id="ptSay">${esc(c.text)}</p>${lessonHtml}${giftHtml}${buttons}</div>`;
    wrap.hidden = false;
    const go = wrap.querySelector('.pt-go'), no = wrap.querySelector('.pt-no'), ok = wrap.querySelector('.pt-ok');
    if (go) go.onclick = () => letsGo();
    if (no) no.onclick = () => notNow();
    if (ok) ok.onclick = () => closeCard();
    setTimeout(() => { const b = wrap.querySelector('.pt-go, .pt-ok'); if (b && !wrap.hidden) try { b.focus({ preventScroll: true }); } catch (e) { /* old browser */ } }, 30);
    speak(c.voice);
  }
  function closeCard() { if (!card) return false; card = null; wrap.hidden = true; wrap.innerHTML = ''; ctx.pause(false); return true; }
  function notNow() { quiet = true; pending = null; closeCard(); return true; }   // no suggestion again this visit
  function letsGo() {
    if (!card || !card.pick) return false;
    const p = card.pick, url = base + p.lesson.path;
    if (p.spell) ctx.commit(P.setBoost(ctx.getSave(), p.spell));
    ctx.saveNow();
    log.push('go:' + p.lesson.path);
    closeCard(); quiet = true;
    ctx.go(url);
    return url;
  }
  wrap.addEventListener('keydown', e => { if (e.key === 'Escape' && card) { e.stopPropagation(); card.kind === 'gift' || card.kind === 'none' ? closeCard() : notNow(); } });

  function portalCard() {
    const pk = pick();
    if (!pk) { openCard({ kind: 'none', text: 'The Den is resting. Come back soon!', voice: 'The Den is resting. Come back soon!' }); return 'none'; }
    const text = pk.spell ? P.LINES.spell[pk.spell] : P.LINES.portal;
    openCard({ kind: 'portal', text, voice: text, pick: pk });
    return 'portal';
  }
  function suggest(trigger) {
    const pk = pick();
    if (!pk) return false;
    shown = true; pending = null;
    const text = P.suggestLine(pk, { spell: pk.spell, n: lineN++ });
    openCard({ kind: 'suggest', trigger, text, voice: text, pick: pk });
    return true;
  }
  function welcome() {
    welcomed = true;
    const t = todayLessons();
    const keys = t.day ? t.paths.map(p => t.day + '|' + p) : [];
    const r = P.welcomeBack(ctx.getSave(), keys, data.subjectOf);
    if (!r.gift) return false;
    ctx.commit(r.save, { pop: r.gift.block });
    const title = data.titleOf(r.gift.paths[r.gift.paths.length - 1]);
    openCard({ kind: 'gift', text: P.backText(title), voice: P.LINES.back + (r.gift.hatch ? ' ' + P.LINES.hatch : ''), gift: r.gift });
    return true;
  }

  /* ---------- tap: the door (a tap from afar walks up to it first) ---------- */
  const ray0 = new THREE.Raycaster();
  function tap(ray, wallDist = Infinity) {
    if (!door.mesh.visible) return false;
    const h = ray.intersectObject(door.mesh, false)[0];
    if (!h || h.distance > wallDist + 0.5) return false;
    if (Math.hypot(player.x - PORTAL.stand.x, player.z - PORTAL.stand.z) <= REACH) { if (!card) portalCard(); return true; }
    ctx.walkTo(PORTAL.stand.x, PORTAL.stand.z); walkingTo = true;
    return true;
  }

  /* ---------- every frame ---------- */
  function update(dt) {
    const camD = Math.hypot(player.x - PORTAL.x, player.z - PORTAL.z);
    door.mesh.visible = camD < 70;
    if (door.mesh.visible && !ctx.reduceMotion) {   // the pane shimmers (a few times a second, a few dozen colours)
      glowT += dt;
      if (glowT > 0.12) {
        const t = performance.now() / 1000, c = colAttr.array;
        for (const g of door.glow) {
          const w = 0.5 + 0.5 * Math.sin(t * 2.2 + g.y * 1.7 + Math.sin(t * 0.9 + g.z * 2.1) * 1.4);
          c[g.i * 3] = 0.55 + 0.35 * w; c[g.i * 3 + 1] = 0.5 + 0.4 * (1 - w); c[g.i * 3 + 2] = 1;
        }
        colAttr.needsUpdate = true; glowT = 0;
      }
    }
    if (card) return;
    visit += dt;
    const save = ctx.getSave();
    // a pause the child reached: a Rumble run ended, the boss was beaten, a learning-place round ended
    const v = ctx.view();
    if (prev) {
      if (prev.rumbleMode === 'fight' && v.rumbleMode !== 'fight') pending = { trigger: 'rumble', at: visit };
      if (!prev.bossDone && v.bossDone) pending = { trigger: 'boss', at: visit };
      if (prev.round && !v.round) pending = { trigger: 'learn', at: visit };
    }
    prev = v;
    if (lastXZ && Math.hypot(player.x - lastXZ.x, player.z - lastXZ.z) < 0.02 && Math.hypot(player.x - VILLAGE.x, player.z - VILLAGE.z) < 16) idleT += dt; else idleT = 0;
    lastXZ = { x: player.x, z: player.z };
    if (idleT >= P.IDLE_SECS && !pending) pending = { trigger: 'idle', at: visit };
    if (pending && visit - pending.at > 30) pending = null;   // a pause that never came free is let go
    if (walkingTo) {
      if (Math.hypot(player.x - PORTAL.stand.x, player.z - PORTAL.stand.z) <= REACH && !ctx.busy()) { walkingTo = false; portalCard(); return; }
      if (!ctx.walking()) walkingTo = false;
    }
    if (!welcomed && data.loaded) { if (!ctx.busy()) welcome(); return; }
    if (P.eggDue(save.portal, visit, false) && bridgeFixed(save) && !ctx.busy()) {
      ctx.commit(P.findEgg(save)); ctx.toast('🥚 ' + P.LINES.egg, 6); speak(P.LINES.egg); return;
    }
    if (pending && P.maySuggest({ visitSecs: visit, shown, quiet, busy: false, trigger: pending.trigger, lesson: true }) && !ctx.busy()) suggest(pending.trigger);
  }

  /* every spell panel answer: a wrong first try counts towards spell help (this visit only) */
  function watchSpell(spell) {
    const open0 = spell.open.bind(spell);
    spell.open = o => open0({ ...o, onDone: res => { wrong = P.noteSpell(wrong, o && o.element, res); if (o && o.onDone) o.onDone(res); } });
  }

  return {
    update, tap, watchSpell, lessons,
    get open() { return !!card; },
    snapshot: () => ({ visit, shown, quiet, wrong: { ...wrong }, pending: pending ? pending.trigger : null, idle: idleT, welcomed, loaded: data.loaded,
      card: card ? { kind: card.kind, text: card.text, lesson: card.pick ? { ...card.pick.lesson, kind: card.pick.kind, spell: card.pick.spell } : null, gift: card.gift || null } : null,
      portal: JSON.parse(JSON.stringify(ctx.getSave().portal || null)), said: said.slice(), log: log.slice(), visible: door.mesh.visible, pick: data.loaded ? pick() : null }),
    act(name, arg) {
      if (name === 'visit') { visit = +arg || 0; return visit; }
      if (name === 'trigger') { pending = { trigger: arg, at: visit }; return pending.trigger; }
      if (name === 'tap') return portalCard();
      if (name === 'go') return letsGo();
      if (name === 'notNow') return notNow();
      if (name === 'ok') return closeCard();
      if (name === 'spell') { wrong = P.noteSpell(wrong, arg.el, arg.res); return { ...wrong }; }
      if (name === 'screen') { const v = door.mesh.position.clone(); v.y += 2.5; v.project(ctx.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }
      return null;
    },
  };
}
