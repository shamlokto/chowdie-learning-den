/* Den Island remake, the game around the play: the objective banner (a pill under the top bar; tap it and the guide
   starts), the chapter title card, the region arrival (its name big, the fog tints to its colour, the music changes),
   the quest arrow (the guide turns on by itself after 20 s without progress) and a soft light pillar on an open lair.
   Rules live in feel-rules.js. One three.js mesh (the pillar), only while a lair waits.
   createObjective({ THREE, scene, player, getSave, objective, robots, guideTo, guiding, busy, hidden, fog, horizon,
     tunes, sfx, sayLine, reduceMotion, cardHook }) -> { update(dt), card(ch), tap(), snapshot() } */
import { normalizeObjective, bannerFor, cardFor, chapterIn, regionAt, REGION_NAME, REGION_COLOR, fogFor, shouldAutoGuide, IDLE_GUIDE } from './feel-rules.js';

const ICONS = {
  bridge: '<path d="M4 22h32M8 22v-6M32 22v-6M4 16q16-12 32 0" fill="none" stroke="#8e5a2c" stroke-width="3.5" stroke-linecap="round"/><path d="M10 22v6M30 22v6" stroke="#8e5a2c" stroke-width="3.5"/>',
  leaf: '<path d="M8 32C8 14 20 6 34 6c0 16-8 28-26 26z" fill="#5CCB5F" stroke="#2f7a32" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 32L26 14" stroke="#2f7a32" stroke-width="2.5" stroke-linecap="round"/>',
  cog: '<path d="M17 3h6l1 5 4 2 4-3 4 4-3 4 2 4 5 1v6l-5 1-2 4 3 4-4 4-4-3-4 2-1 5h-6l-1-5-4-2-4 3-4-4 3-4-2-4-5-1v-6l5-1 2-4-3-4 4-4 4 3 4-2z" transform="scale(.9) translate(2 2)" fill="#F08A2C" stroke="#8a4a12" stroke-width="2.5" stroke-linejoin="round"/><circle cx="20" cy="20" r="6" fill="#fff3c4" stroke="#8a4a12" stroke-width="2.5"/>',
  snow: '<path d="M20 3v34M5 11.5l30 17M5 28.5l30-17" stroke="#3fa8e0" stroke-width="4" stroke-linecap="round"/><path d="M15 6l5 4 5-4M15 34l5-4 5 4" fill="none" stroke="#9fe0ff" stroke-width="2.5" stroke-linecap="round"/>',
  drop: '<path d="M20 4C26 14 32 20 32 26a12 12 0 0 1-24 0c0-6 6-12 12-22z" fill="#9B6BE0" stroke="#4a2a80" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 26a6 6 0 0 0 6 6" stroke="#e6d8ff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  lamp: '<rect x="13" y="12" width="14" height="24" fill="#b9b3a8" stroke="#6b645a" stroke-width="2.5"/><rect x="11" y="5" width="18" height="9" rx="3" fill="#FFD45A" stroke="#b8860b" stroke-width="2.5"/><path d="M4 9h4M32 9h4M8 2l3 3M32 2l-3 3" stroke="#FFD45A" stroke-width="2.5" stroke-linecap="round"/>',
};
const CARD_ART = { 0: 'art/intro-1.webp', 1: 'art/ch1.webp', 2: 'art/ch2.webp', 3: 'art/ch3.webp', 4: 'art/ch4.webp', 5: 'art/beacon.webp' };
export const iconSvg = (id, cls = '') => `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true">${ICONS[id] || ICONS.lamp}</svg>`;

export function createObjective({ THREE, scene, player, getSave, objective = () => null, robots = () => [], guideTo = () => false, guiding = () => false,
  busy = () => false, hidden = () => false, fog = null, sky = null, horizon = [0.8, 0.93, 1], tunes = null, sfx = () => {}, sayLine = () => {}, reduceMotion = false, cardHook = null, autoCards = () => true } = {}) {
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

  /* ---------- the banner ---------- */
  const banner = el('button', 'obj-banner'); banner.type = 'button'; banner.id = 'objective'; banner.hidden = true;
  const bIcon = el('span', 'ob-icon'), bText = el('span', 'ob-text'), bTop = el('span', 'ob-top'), bMain = el('span', 'ob-main');
  bText.append(bTop, bMain); banner.append(bIcon, bText);
  document.body.appendChild(banner);
  /* ---------- the chapter card and the region name ---------- */
  const card = el('div', 'ch-card'); card.id = 'chapterCard'; card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-live', 'polite');
  document.body.appendChild(card);
  const arrive = el('div', 'region-name'); arrive.id = 'regionName'; arrive.hidden = true; arrive.setAttribute('aria-live', 'polite');
  document.body.appendChild(arrive);

  let obj = null, ban = null, banKey = '', lastCh = null, cardT = 0, cardShown = null, pendingCard = null;
  let region = null, arriveT = 0, pendingArrive = null, regionT = 0;
  /* colours in sRGB (as HORIZON in main.js); the fog colour is stored linear, the sky's horizon uniform raw */
  const SRGB = THREE.SRGBColorSpace, tmpC = new THREE.Color();
  const fogNow = () => { fog.color.getRGB(tmpC, SRGB); return [tmpC.r, tmpC.g, tmpC.b]; };
  let fogFrom = fog ? fogNow() : null, fogTo = fogFrom, fogK = 1;
  let progKey = '', idle = 0, autoDone = false, autoCount = 0;
  const cardsShown = new Set();

  function resolveTarget(o) {
    if (!o || !o.target) return null;
    const t = o.target;
    if (t.kind === 'robot') {   // the nearest muddled robot of the region, else the lair
      let best = null;
      for (const r of robots()) {
        if (!r.haywire || regionAt(r.x, r.z) !== o.region) continue;
        const d = Math.hypot(r.x - player.x, r.z - player.z);
        if (!best || d < best.d) best = { d, x: r.x, z: r.z };
      }
      if (best) return { id: 'objective', name: 'A muddled robot', icon: '🤖', x: best.x, z: best.z };
    }
    const name = t.kind === 'bridge' ? 'The bridge' : t.kind === 'lair' ? (ban ? ban.main.replace(/^Find /, '') : 'The Big Bot') : 'There';
    return { id: 'objective', name, icon: t.kind === 'bridge' ? '🌉' : '⭐', x: t.x, z: t.z };
  }
  function tap() {
    sfx('pop');
    const t = resolveTarget(obj);
    if (!t) return false;
    idle = 0;
    return guideTo(t, false);
  }
  banner.addEventListener('click', tap);

  function paintBanner() {
    const key = ban ? ban.top + '|' + ban.main : '';
    if (key === banKey) return;
    const grew = ban && banKey && obj && obj.step === 'reboot' && banKey.split('|')[0] === ban.top;
    banKey = key;
    if (!ban) return;
    bTop.textContent = ban.top; bMain.textContent = ban.main;   // the count is shown, never voiced
    banner.style.setProperty('--rc', ban.color);
    bIcon.innerHTML = iconSvg(cardFor(Math.min(5, obj.ch))?.icon || 'lamp');
    banner.setAttribute('aria-label', `${ban.top}. ${ban.main}. Tap to find the way.`);
    if (grew && !reduceMotion) { banner.classList.remove('bump'); void banner.offsetWidth; banner.classList.add('bump'); }
  }

  /* ---------- the chapter card: B's storybook card when there, else ours ---------- */
  function showCard(ch) {
    const c = cardFor(ch); if (!c) return false;
    cardsShown.add(ch);
    if (cardHook && cardHook(ch) === true) return true;
    card.style.setProperty('--rc', c.color);
    const art = CARD_ART[ch];   // Pod B's picture for the chapter; the region colour shows while it loads
    card.style.backgroundImage = art ? `linear-gradient(rgba(255, 246, 230, .05) 30%, rgba(40, 24, 10, .45)), url("${art}")` : '';
    card.classList.toggle('has-art', !!art);
    card.innerHTML = '';
    const box = el('div', 'cc-box');
    box.append(el('div', 'cc-icon', iconSvg(c.icon)), el('p', 'cc-label', ''), el('h2', 'cc-name', ''), el('p', 'cc-goal', ''), el('p', 'cc-line', ''));
    box.querySelector('.cc-label').textContent = c.label; box.querySelector('.cc-name').textContent = c.name;
    box.querySelector('.cc-goal').textContent = c.goal; box.querySelector('.cc-line').textContent = c.line;
    card.appendChild(box);
    card.hidden = false; card.classList.remove('out');
    cardT = performance.now() + 2500; cardShown = ch;   // wall-clock: 2.5 s even when frames are slow
    sfx('chime');
    if (c.lineId) sayLine(c.lineId);
    return true;
  }
  function hideCard() { card.hidden = true; cardShown = null; cardT = 0; }
  card.addEventListener('click', hideCard);

  function setRegion(r, announce) {
    region = r;
    if (tunes) tunes.setRegion(r);
    if (fog) { fogFrom = fogNow(); fogTo = fogFor(r, horizon); fogK = 0; }
    if (announce) pendingArrive = r;
  }
  function showArrive(r) {
    arrive.textContent = REGION_NAME[r] || '';
    arrive.style.setProperty('--rc', REGION_COLOR[r] || '#fff');
    arrive.hidden = false; arrive.classList.remove('go'); void arrive.offsetWidth; arrive.classList.add('go');
    arriveT = performance.now() + 2000;
  }

  let edgeT = 0;
  function fitPhone() {   // on a phone the banner sits right of the money pill, whose width changes with the money
    const c = document.getElementById('coins'), r = c && c.getBoundingClientRect();
    banner.style.left = innerWidth <= 600 && r && r.width ? Math.round(r.right + 8) + 'px' : '';
  }
  function update(dt) {
    const save = getSave();
    edgeT -= dt; if (edgeT <= 0) { edgeT = 0.5; fitPhone(); }
    const off = hidden();   // the title, a scene, a place: no banner, no cards
    let raw = null; try { raw = objective(save); } catch (e) { raw = null; }
    obj = normalizeObjective(raw, save);
    ban = bannerFor(obj);
    paintBanner();
    const showB = !!ban && !off && card.hidden;
    banner.hidden = !showB;
    document.body.classList.toggle('obj-on', showB);

    // the chapter card: when the chapter goes up (not on load), once nothing else is on screen
    const ch = chapterIn(save);
    if (lastCh === null) lastCh = ch;
    else if (ch > lastCh) { lastCh = ch; if (!cardsShown.has(ch) && autoCards()) pendingCard = ch; }
    if (pendingCard !== null && !off && !busy()) { const c = pendingCard; pendingCard = null; showCard(c); }
    if (cardT > 0 && performance.now() >= cardT) hideCard();

    // the region: checked four times a second
    regionT -= dt;
    if (regionT <= 0) {
      regionT = 0.25;
      const r = regionAt(player.x, player.z);
      if (r !== region) setRegion(r, true);   // shown once nothing else is up (after the title)
    }
    if (pendingArrive && !off && card.hidden && !busy()) { showArrive(pendingArrive); pendingArrive = null; }
    if (arriveT > 0 && performance.now() >= arriveT) { arriveT = 0; arrive.hidden = true; }
    if (fog && fogK < 1) {
      fogK = reduceMotion ? 1 : Math.min(1, fogK + dt);   // over 1 s
      const k = fogK * fogK * (3 - 2 * fogK), c = [0, 1, 2].map(i => fogFrom[i] + (fogTo[i] - fogFrom[i]) * k);
      fog.color.setRGB(c[0], c[1], c[2], SRGB);
      if (sky) sky.set(c[0], c[1], c[2]);
    }

    // the quest arrow: 20 s with no progress (and no guide on), the guide starts by itself, once per step
    const pk = obj ? `${obj.ch}|${obj.step}|${obj.count}` : '';
    if (pk !== progKey) { progKey = pk; idle = 0; autoDone = false; }
    if (!off && !busy()) idle += dt;
    if (!autoDone && shouldAutoGuide({ idle, guiding: guiding(), busy: off || busy(), target: obj && obj.target })) {
      autoDone = true;
      const t = resolveTarget(obj);
      if (t && guideTo(t, true) === true) autoCount++;
    }
    updatePillar(dt, obj);
  }

  /* ---------- the light pillar on an open lair (one mesh, made the first time it is needed) ---------- */
  let pillar = null, pillarT = 0;
  function updatePillar(dt, o) {
    const want = o && o.target && (o.step === 'boss' || o.step === 'finale') ? o.target : null;
    if (!want) { if (pillar) pillar.visible = false; return; }
    if (!pillar) {
      const geo = new THREE.CylinderGeometry(1.6, 2.4, 40, 20, 1, true);
      geo.translate(0, 20, 0);
      pillar = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      pillar.frustumCulled = false; pillar.renderOrder = 4; scene.add(pillar);
    }
    pillar.visible = true;
    pillar.position.set(want.x, 5, want.z);
    pillar.material.color.set(REGION_COLOR[o.region] || '#fff1a8');
    pillarT += dt;
    pillar.material.opacity = 0.24 + (reduceMotion ? 0 : Math.sin(pillarT * 2) * 0.08);
  }

  return {
    update, tap, card: showCard, hideCard,
    get open() { return !card.hidden; },
    snapshot: () => ({
      banner: !banner.hidden, top: bTop.textContent, main: bMain.textContent, objective: obj ? { ...obj, target: obj.target ? { ...obj.target } : null } : null,
      card: card.hidden ? null : cardShown, region, regionName: arrive.hidden ? null : arrive.textContent, idle, autoCount, pillar: !!pillar && pillar.visible,
      fog: fog ? fogNow().map(v => +v.toFixed(3)) : null,
    }),
    act(name, arg) {
      if (name === 'tap') return tap();
      if (name === 'card') return showCard(arg);
      if (name === 'idle') { idle = +arg || 0; autoDone = false; return idle; }
      return null;
    },
  };
}
export { IDLE_GUIDE };
