// Den Island HUD: the paged hotbar, build buttons, toasts, the picture-hint panel and the signpost (level) dialog.
// DOM only: no three.js, no game rules. main.js wires the callbacks.
import { BLOCK_TYPES } from './state.js';
import { moneyText } from './economy.js';
import { makeToastQueue } from './feel-rules.js';   // remake C: one toast at a time

const PAGE = 5;
const $ = id => document.getElementById(id);

export function makeHud({ iconFor, names, reduceMotion }) {
  const hotbar = $('hotbar'), slotsEl = $('slots'), prev = $('pagePrev'), next = $('pageNext');
  const buildBtn = $('buildBtn'), takeBtn = $('takeBtn');
  const toastEl = $('toast'), hintEl = $('hint'), hintPic = $('hintPic'), hintSay = $('hintSay');
  const dialog = $('levelDialog'), dialogClose = $('levelClose');
  const subs = {};  // event name -> listeners; hud.on adds one, so several parts of the game can listen to one event
  const emit = (name, ...args) => (subs[name] || []).forEach(fn => fn(...args));
  let counts = {}, page = 0, selected = null, build = false, take = false, buildEnabled = true;
  let hintTimer = 0, shakeTimer = 0;
  const iconCache = {};

  const owned = () => BLOCK_TYPES.filter(t => counts[t] > 0);

  function render(popType = null) {
    const list = owned();
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    if (page >= pages) page = pages - 1;
    if (selected && !list.includes(selected)) selected = null;
    slotsEl.innerHTML = '';
    for (let i = 0; i < PAGE; i++) {
      const type = list[page * PAGE + i] || null;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot' + (type && type === selected ? ' sel' : '') + (type && type === popType && !reduceMotion ? ' pop' : '');
      if (type) {
        b.dataset.type = type;
        b.setAttribute('aria-label', `${names[type]}, ${counts[type]}`);
        b.setAttribute('aria-pressed', String(type === selected));
        const img = document.createElement('img');
        img.src = iconCache[type] || (iconCache[type] = iconFor(type));
        img.alt = ''; b.appendChild(img);
        const n = document.createElement('span'); n.className = 'n'; n.textContent = counts[type]; b.appendChild(n);
        b.addEventListener('click', () => { selected = selected === type ? null : type; if (selected) clearTool(); render(); emit('select', selected); });
      } else {
        b.setAttribute('aria-label', 'Empty slot'); b.disabled = true;
      }
      slotsEl.appendChild(b);
    }
    const paged = list.length > PAGE;
    prev.hidden = next.hidden = !paged;
    prev.disabled = page === 0; next.disabled = page >= pages - 1;
  }
  prev.addEventListener('click', () => { page = Math.max(0, page - 1); render(); });
  next.addEventListener('click', () => { page += 1; render(); });

  /* the house checklist: rows [{type, need, have, where}], need = blocks still to place; opens on its own in build mode */
  const checkBtn = $('checkBtn'), checklist = $('checklist'), checkRows = $('checkRows');
  let checkOpen = false, rows = [];
  function paintChecklist() {
    checklist.hidden = !checkOpen;
    checkBtn.classList.toggle('on', checkOpen); checkBtn.setAttribute('aria-pressed', String(checkOpen));
    checkRows.innerHTML = '';
    if (!rows.length) { const li = document.createElement('li'); li.className = 'done'; li.textContent = 'All done!'; checkRows.appendChild(li); return; }
    for (const r of rows) {
      const li = document.createElement('li'); li.dataset.type = r.type;
      const img = document.createElement('img'); img.alt = ''; img.src = iconCache[r.type] || (iconCache[r.type] = iconFor(r.type));
      const txt = document.createElement('span'); txt.className = 'more';
      const left = Math.max(0, r.need - r.have);
      txt.textContent = left ? `${left} more` : 'Ready!';
      txt.classList.toggle('ok', !left);
      const have = document.createElement('span'); have.className = 'have'; have.textContent = `you have ${r.have}`; txt.appendChild(have);
      const w = document.createElement('button'); w.type = 'button'; w.className = 'where'; w.textContent = 'Where?';
      w.setAttribute('aria-label', `Where do I get ${names[r.type]}?`);
      w.addEventListener('click', () => toast(r.where, 4));
      li.append(img, txt, w); checkRows.appendChild(li);
    }
  }
  checkBtn.addEventListener('click', () => { checkOpen = !checkOpen; paintChecklist(); });

  function paintBuild() {
    buildBtn.classList.toggle('on', build);
    buildBtn.setAttribute('aria-pressed', String(build));
    buildBtn.disabled = !buildEnabled;
    takeBtn.hidden = !build;
    takeBtn.classList.toggle('on', take);
    takeBtn.setAttribute('aria-pressed', String(take));
    document.body.classList.toggle('building', build);
    if (build !== wasBuild) { wasBuild = build; checkOpen = build; paintChecklist(); }
  }
  let wasBuild = false;
  buildBtn.addEventListener('click', () => emit('build', !build));
  takeBtn.addEventListener('click', () => emit('take', !take));

  const coinsEl = $('coins'), talkEl = $('talk'), talkName = $('talkName'), talkSay = $('talkSay'), talkActs = $('talkActs');
  function setCoins(cents, level) { coinsEl.textContent = moneyText(cents, level); }
  /* the best pick's picture under the coins pill (wave 2); hidden with no pick */
  const pickEl = $('pickBadge');
  function setPick(tier, url = null) {
    if (!pickEl) return;
    pickEl.hidden = !(tier > 0);
    pickEl.dataset.tier = String(tier || 0);
    const img = pickEl.querySelector('img');
    if (img && url && img.getAttribute('src') !== url) img.src = url;
  }
  /* the potion bar (wave 2): one 48 px button per carried potion; while one is active it shows a draining ring and the
     others wait. items: [{id, name, url}]. active: {id, frac} or null. A tap emits 'drink' with the potion id. */
  const potEl = $('potionBar'), darkEl = $('dark');
  let potKey = '';
  function setPotions(items, active) {
    if (!potEl) return;
    const key = items.map(i => i.id).join(',') + '|' + (active ? active.id : '');
    if (key !== potKey) {
      potKey = key;
      potEl.replaceChildren(...items.map(it => {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.potion = it.id; b.setAttribute('aria-label', it.name);
        const img = document.createElement('img'); img.alt = ''; img.src = it.url; b.appendChild(img);
        const w = String(it.name || '').split(' ')[0]; if (w) { b.classList.add('lab'); const l = document.createElement('span'); l.className = 'lbl'; l.textContent = w; b.appendChild(l); }   // a word under the picture
        b.disabled = !!active && active.id !== it.id;
        b.classList.toggle('active', !!active && active.id === it.id);
        b.addEventListener('click', () => emit('drink', it.id));
        return b;
      }));
      potEl.hidden = !items.length;
    }
    if (active) { const b = potEl.querySelector(`[data-potion="${active.id}"]`); if (b) b.style.setProperty('--p', String(Math.max(0, Math.min(1, active.frac)))); }
  }
  let dark = 0;
  function setDark(v) { dark = Math.max(0, Math.min(1, v)); if (darkEl) darkEl.style.opacity = String(dark * 0.45); }
  /* a portrait: an image src or an SVG string */
  const putPic = (box, pic) => {
    if (!box) return;
    box.hidden = !pic; box.replaceChildren();
    if (!pic) return;
    if (/^\s*<svg/.test(pic)) box.innerHTML = pic; else { const i = new Image(); i.src = pic; i.alt = ''; box.appendChild(i); }
  };
  function showTalk({ name, say, actions = [], portrait = null }) {
    talkName.textContent = name; talkSay.textContent = say; putPic($('talkPic'), portrait);
    talkActs.replaceChildren(...actions.map(a => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = a.label; b.disabled = !a.enabled; b.dataset.act = a.id;
      b.addEventListener('click', () => emit('talkAction', a.id));
      return b;
    }));
    talkEl.hidden = false;
  }
  function hideTalk() { talkEl.hidden = true; talkActs.replaceChildren(); }

  /* remake C: the toast queue. One toast at a time; story lines ({ story: true }) win; nothing shows on top of a how-to
     card, a scene, a chapter card, the title or a hint (the queue waits). */
  const toasts = makeToastQueue();
  let toastNow = 0;
  const BLOCKERS = ['howCard', 'scene', 'chapterCard', 'objCard', 'title', 'hint', 'storybook'];
  const toastBlocked = () => BLOCKERS.some(id => { const e = $(id); return !!e && !e.hidden; }) || !!document.querySelector('.storybook:not([hidden])');
  function applyToast(a) {
    if (!a) return;
    if (a.hide) { toastEl.hidden = true; toastEl.classList.remove('story'); return; }
    const it = a.show;
    toastEl.textContent = it.text; toastEl.hidden = false; toastEl.classList.toggle('story', !!it.story);
    toastEl.style.animation = 'none'; void toastEl.offsetWidth; toastEl.style.animation = '';
  }
  function toast(msg, secs = 3, opts = {}) {
    if (!toasts.push(msg, secs, opts)) return;
    applyToast(toasts.tick(0, toastBlocked()));
  }
  function shake() {
    hotbar.classList.remove('shake'); void hotbar.offsetWidth; hotbar.classList.add('shake');
    shakeTimer = 0.6;
  }

  /* the old games' picture hints, drawn by DenGame.drawHint (games/shared/den-games-ui.js) */
  function showHint(picture, ctx = {}) {
    if (!window.DenGame || !picture) return false;
    toastEl.hidden = true;   // the hint panel and a toast share the top of the screen (the queue waits while it shows)
    window.DenGame.drawHint(hintPic, picture, ctx);
    hintSay.textContent = ctx.say || '';
    hintSay.hidden = !ctx.say;
    hintEl.hidden = false;
    hintTimer = ctx.secs || 0;
    return true;
  }
  function hideHint() { if (hintEl.hidden) return; hintEl.hidden = true; emit('hintClosed'); }
  $('hintOk').addEventListener('click', hideHint);

  /* the signpost: pick P1 or P3. With no level yet the choice is required (no close button). */
  let lastFocus = null;
  function openLevel(current) {
    lastFocus = document.activeElement;
    dialog.hidden = false;
    dialogClose.hidden = !current;
    dialog.querySelectorAll('[data-level]').forEach(b => b.classList.toggle('sel', b.dataset.level === current));
    (dialog.querySelector(`[data-level="${current}"]`) || dialog.querySelector('[data-level]')).focus();
  }
  function closeLevel() { dialog.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  dialog.querySelectorAll('[data-level]').forEach(b => b.addEventListener('click', () => { closeLevel(); emit('level', b.dataset.level); }));
  dialogClose.addEventListener('click', closeLevel);

  /* the hero: Wala or Flamecharge, chosen once (no close button) */
  const heroDialog = $('heroDialog');
  function openHero() {
    heroDialog.hidden = false;
    heroDialog.querySelector('[data-hero]').focus();
  }
  heroDialog.querySelectorAll('[data-hero]').forEach(b => b.addEventListener('click', () => { heroDialog.hidden = true; emit('hero', b.dataset.hero); }));
  $('signBtn').addEventListener('click', () => emit('openLevel'));

  /* the speaker: voices on or off, remembered per device (wave 3) */
  const voiceBtn = $('voiceBtn');
  let voiceOn = true;
  try { voiceOn = localStorage.getItem('denIsland:voice') !== 'off'; } catch (e) { /* blocked storage: on */ }
  const paintVoice = () => { if (!voiceBtn) return; voiceBtn.setAttribute('aria-pressed', String(voiceOn)); voiceBtn.setAttribute('aria-label', voiceOn ? 'Voices on' : 'Voices off'); };
  paintVoice();
  if (voiceBtn) voiceBtn.addEventListener('click', () => {
    voiceOn = !voiceOn; paintVoice();
    try { localStorage.setItem('denIsland:voice', voiceOn ? 'on' : 'off'); } catch (e) { /* play on */ }
    emit('voice', voiceOn);
  });

  function tick(dt) {
    { const now = performance.now(); applyToast(toasts.tick(Math.min(1, (now - (toastNow || now)) / 1000), toastBlocked())); toastNow = now; }   // real seconds: toasts last as long on a slow device
    if (hintTimer > 0 && !hintEl.hidden) { hintTimer -= dt; if (hintTimer <= 0) hideHint(); }
    if (shakeTimer > 0) { shakeTimer -= dt; if (shakeTimer <= 0) hotbar.classList.remove('shake'); }
  }

  /* wave 3: the bounce pips and the white fade of a knock-back */
  const bouncesEl = $('bounces'), fadeEl = $('fade');
  let bouncesLeft = null;
  function setBounces(left, max) {
    if (!bouncesEl) return;
    if (left == null) { bouncesEl.hidden = true; bouncesLeft = null; return; }
    bouncesEl.hidden = false;
    if (bouncesEl.children.length !== max) bouncesEl.replaceChildren(...Array.from({ length: max }, () => document.createElement('i')));
    [...bouncesEl.children].forEach((p, i) => p.classList.toggle('gone', i >= left));
    bouncesEl.setAttribute('aria-label', `${left} bounces left`);
    bouncesLeft = left;
  }
  function boing() { if (!bouncesEl) return; bouncesEl.classList.remove('boing'); void bouncesEl.offsetWidth; bouncesEl.classList.add('boing'); }
  /* the tool belt: [{id, name, icon}]; one tool at a time; a tool and a block are never both selected */
  const beltEl = $('belt');
  let tools = [], tool = null;
  function paintBelt() {
    if (!beltEl) return;
    beltEl.hidden = tools.length === 0;
    beltEl.replaceChildren(...tools.map(t => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.tool = t.id;
      b.setAttribute('aria-label', t.name); b.setAttribute('aria-pressed', String(t.id === tool));
      if (t.icon) { const i = new Image(); i.src = t.icon; i.alt = ''; b.appendChild(i); }
      const w = String(t.name || '').split(' ').pop(); if (w) { b.classList.add('lab'); const l = document.createElement('span'); l.className = 'lbl'; l.textContent = w; b.appendChild(l); }   // a word under the picture
      b.addEventListener('click', () => selectTool(tool === t.id ? null : t.id));
      return b;
    }));
  }
  function clearTool() { if (tool) { tool = null; paintBelt(); emit('tool', null); } }
  function selectTool(id) {
    tool = id && tools.some(t => t.id === id) ? id : null;
    if (tool && selected) { selected = null; render(); emit('select', null); }
    paintBelt(); emit('tool', tool);
    return tool;
  }
  function setTools(list, sel = tool) { tools = list.slice(); tool = sel && tools.some(t => t.id === sel) ? sel : null; paintBelt(); }
  /* a scene: [{ name, text, portrait, lineId }] one at a time; onStep(step) as each shows (to voice it); onDone at the end */
  const sceneEl = $('scene');
  let scene = null;
  function paintScene() {
    if (!sceneEl) return;
    sceneEl.hidden = !scene;
    if (!scene) return;
    const st = scene.steps[scene.i];
    putPic($('scenePic'), st.portrait); $('sceneName').textContent = st.name; $('sceneSay').textContent = st.text;
    if (scene.onStep) scene.onStep(st, scene.i);
  }
  function showScene(steps, { onStep, onDone } = {}) { if (!steps.length) return; scene = { steps, i: 0, onStep, onDone }; paintScene(); }
  function sceneNext() {
    if (!scene) return false;
    if (scene.i < scene.steps.length - 1) { scene.i++; paintScene(); return true; }
    const done = scene.onDone; scene = null; paintScene(); if (done) done(); return true;
  }
  function closeScene() { scene = null; paintScene(); }
  if (sceneEl) $('sceneNext').addEventListener('click', () => sceneNext());
  function fade(on) { if (fadeEl) fadeEl.classList.toggle('on', !!on); }

  return {
    showScene, sceneNext, closeScene, get scene() { return scene ? { open: true, step: scene.i, lineId: scene.steps[scene.i].lineId || null } : { open: false, step: -1, lineId: null }; },
    setBounces, boing, fade, setTools, selectTool, get tool() { return tool; }, get bounces() { return bouncesLeft; }, get bouncesShown() { return !!bouncesEl && !bouncesEl.hidden; },
    on(name, fn) { (subs[name] || (subs[name] = [])).push(fn); return () => { subs[name] = subs[name].filter(f => f !== fn); }; },
    setCounts(c, popType = null) {
      counts = { ...c };
      if (popType) { const i = owned().indexOf(popType); if (i >= 0) page = Math.floor(i / PAGE); }
      render(popType);
    },
    get selected() { return selected; },
    select(type) { selected = type; render(); },
    selectSlot(i) { const t = owned()[page * PAGE + i]; if (t) { selected = selected === t ? null : t; if (selected) clearTool(); render(); emit('select', selected); } },
    setBuild(on, takeOn = false) { build = on; take = on && takeOn; paintBuild(); },
    setBuildEnabled(on) { buildEnabled = on; paintBuild(); },
    toast, hideToast() { toasts.clear(); toastEl.hidden = true; }, get toastBlocked() { return toastBlocked(); }, get toastQueue() { return { current: toasts.current, waiting: toasts.waiting }; }, shake, showHint, hideHint, tick, openLevel, closeLevel,
    get hintVisible() { return !hintEl.hidden; },
    get levelOpen() { return !dialog.hidden; },
    openHero, get heroOpen() { return !heroDialog.hidden; },
    get toastVisible() { return !toastEl.hidden; },
    setChecklist(list) { rows = list.slice(); paintChecklist(); },
    get checklistOpen() { return checkOpen; },
    get voiceOn() { return voiceOn; },
    setCoins, setPick, setPotions, setDark, get dark() { return dark; }, showTalk, hideTalk, get talkOpen() { return !talkEl.hidden; },
  };
}
