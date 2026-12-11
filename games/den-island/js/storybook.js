/* Den Island remake: the storybook (browser half). Full-screen story pages like a game cutscene: the art fills the screen
   (Pod B's still, or a code-drawn sky, hills and the Beacon with the speaker standing big on it), a cream speech panel with
   portrait, name and one line at a time, page dots, a big Next and a small Skip. Lines are voiced from clips (voice.js).
   Also the 2.5 s chapter title card. DOM only; the rules are in saga.js and saga-lines.js. */
import { SCENES, CARDS, SAGA_LINES, sagaLineText, sagaSpeaker } from './saga-lines.js';
import { artUrl, sceneSvg, botSvg, gemSvg, iconSvg } from './art.js';
import { portraitFor } from './portraits.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const NEXT = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M11 5l12 11-12 11z" fill="currentColor"/></svg>';
const LIT = new Set(['intro-1', 'intro-2', 'fin-1', 'fin-2', 'fin-3']);
const STAFFS = [
  { el: 'ice', name: 'Ice Staff', sub: 'Chinese', col: '#59B8F0' },
  { el: 'fire', name: 'Fire Staff', sub: 'English', col: '#F08A2C' },
  { el: 'earth', name: 'Earth Staff', sub: 'Science', col: '#9A6A3A' },
];
const CARD_MS = 2500;
const REGION_ART = { meadows: 'ch1', gear: 'ch2', frost: 'ch3', ink: 'ch4', beacon: 'beacon' };
const GEM_AT = { leaf: 0, gear: 1, snow: 2, ink: 3 };

export function createStorybook(ctx) {
  const { voice, hero, getSave, reduceMotion } = ctx;
  if (!document.querySelector('link[data-sb]')) {   // index.html is Stream C's: the stylesheet comes in from here
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = ctx.css || 'storybook.css'; css.dataset.sb = '1'; document.head.appendChild(css);
  }
  const gemsWon = () => { try { return (getSave().saga.gems || []).length; } catch (e) { return 0; } };

  /* ---------- the page ---------- */
  const root = el('div', 'sb'); root.id = 'storybook'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'sbName');
  const stage = el('div', 'sb-stage'), art = el('div', 'sb-art'), actor = el('div', 'sb-actor'), gemBox = el('div', 'sb-gem');
  stage.append(art, actor, gemBox);
  const title = el('div', 'sb-title');
  const skip = el('button', 'sb-skip', 'Skip <span aria-hidden="true">⏭</span>'); skip.type = 'button';
  const panel = el('div', 'sb-panel');
  const por = el('div', 'sb-por'), words = el('div', 'sb-words'), name = el('b', 'sb-name'), line = el('p', 'sb-line');
  name.id = 'sbName'; line.setAttribute('aria-live', 'polite');
  words.append(name, line);
  const next = el('button', 'sb-next', NEXT); next.type = 'button'; next.setAttribute('aria-label', 'Next');
  panel.append(por, words, next);
  const dots = el('div', 'sb-dots');
  const pick = el('div', 'sb-pick'); pick.hidden = true;
  const pickRow = el('div', 'sb-pick-row');
  pick.append(el('p', 'sb-pick-say', 'Choose your staff!'), pickRow);
  for (const s of STAFFS) {
    const b = el('button', 'sb-staff'); b.type = 'button'; b.dataset.el = s.el; b.style.setProperty('--c', s.col);
    b.innerHTML = `<i class="sb-staff-pic" aria-hidden="true"></i><b>${s.name}</b><span>${s.sub}</span><em class="sb-have">You have it</em>`;
    b.addEventListener('click', () => choose(s.el));
    pickRow.appendChild(b);
  }
  root.append(stage, title, dots, panel, pick, skip);
  document.body.appendChild(root);

  /* ---------- the chapter card ---------- */
  const cardEl = el('div', 'sb-card'); cardEl.id = 'chapterCard'; cardEl.hidden = true; cardEl.setAttribute('role', 'status');
  const cArt = el('div', 'sb-card-art'), cIcon = el('div', 'sb-card-icon'), cKick = el('p', 'sb-card-kick'), cName = el('h2', 'sb-card-name'), cGoal = el('p', 'sb-card-goal');
  const cBox = el('div', 'sb-card-box'); cBox.append(cIcon, cKick, cName, cGoal);
  cardEl.append(cArt, cBox);
  document.body.appendChild(cardEl);

  /* ---------- playing ---------- */
  let queue = [], cur = null, cardNow = null, cardTimer = 0, picking = false, log = [];
  let lastFocus = null;
  const isOpen = () => !root.hidden || !cardEl.hidden;
  function begin() {
    if (isOpen()) return;
    lastFocus = document.activeElement;
    if (ctx.onOpen) ctx.onOpen();
  }
  function end() {
    root.hidden = true; cardEl.hidden = true; document.body.classList.remove('sb-on');
    voice.stop();
    if (ctx.onClose) ctx.onClose();
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { /* gone */ }
  }
  /* play scene ids (and 'card:<k>') one after another. opts: { replay, onDone } */
  function play(ids, opts = {}) {
    const list = [].concat(ids).filter(id => SCENES[id] || /^card:/.test(id));
    if (!list.length) { if (opts.onDone) opts.onDone(); return false; }
    const wasOpen = isOpen();
    for (const id of list) queue.push({ id, replay: !!opts.replay, onDone: null });
    queue[queue.length - 1].onDone = opts.onDone || null;
    if (!wasOpen) { begin(); step(); }
    return true;
  }
  function step() {
    const item = queue.shift();
    if (!item) { cur = null; end(); return; }
    if (/^card:/.test(item.id)) { showCard(item.id.slice(5), item); return; }
    const sc = SCENES[item.id];
    if (!sc.pages.length) { finishScene(item); return; }
    cur = { item, sc, page: 0, line: 0, done: new Set() };
    log.push(item.id);
    root.hidden = false; cardEl.hidden = true; document.body.classList.add('sb-on');
    title.textContent = sc.title || '';
    showPage(true);
    next.focus();
  }
  function finishScene(item) {
    if (!item.replay && ctx.seen) ctx.seen(item.id);
    const sc = SCENES[item.id];
    if (sc && sc.after && !item.replay) queue.unshift({ id: sc.after, replay: false, onDone: null });
    const done = item.onDone; cur = null;
    if (done) try { done(); } catch (e) { console.warn(e); }
    step();
  }

  function showPage(first) {
    const p = cur.sc.pages[cur.page];
    root.dataset.page = p.id;
    const url = artUrl(p.art), clip = !reduceMotion && p.clip ? artUrl(p.clip) : null;
    art.replaceChildren(); art.style.backgroundImage = '';
    art.classList.toggle('cut', !!p.cut);
    if (url && !p.cut) {
      if (clip) { const v = el('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.poster = url; v.src = clip; v.setAttribute('aria-hidden', 'true'); art.appendChild(v); }
      else { const im = new Image(); im.alt = ''; im.src = url; art.appendChild(im); }
      art.style.backgroundImage = `url(${url})`;   // a tall phone: the whole picture, with a soft blur of it behind
      art.classList.remove('fallback');
    } else {
      const back = p.cut && artUrl(REGION_ART[p.region]);   // a Big Bot's page: its chapter's picture behind the cut-out
      if (back) { const im = new Image(); im.alt = ''; im.src = back; art.appendChild(im); art.style.backgroundImage = `url(${back})`; art.classList.remove('fallback'); }
      else { art.innerHTML = sceneSvg(p.region, { lit: LIT.has(p.id), gems: LIT.has(p.id) ? 4 : gemsWon(), tower: !p.cut }); art.classList.add('fallback'); }
    }
    stage.classList.toggle('cutout', !!p.cut);
    gemBox.replaceChildren(); gemBox.hidden = true;
    dots.replaceChildren(...cur.sc.pages.map((_, i) => el('i', i === cur.page ? 'on' : '')));
    dots.hidden = cur.sc.pages.length < 2;
    if (!first && !reduceMotion) { stage.classList.remove('turn'); void stage.offsetWidth; stage.classList.add('turn'); }
    showLine();
  }
  function showLine() {
    const p = cur.sc.pages[cur.page], id = p.lines[cur.line], l = SAGA_LINES[id];
    const h = hero();
    name.textContent = sagaSpeaker(id);
    line.textContent = sagaLineText(id, h);
    root.dataset.line = id;
    /* the speaker: big on the stage (a Big Bot's picture on its own page), small in the panel */
    const pic = l.who === 'robot' ? { svg: artUrl(p.art) ? null : botSvg(p.art), url: artUrl(p.art) } : picOf(l.who);
    putPic(por, pic);
    putPic(actor, pic); actor.hidden = false; actor.dataset.who = l.who; actor.classList.toggle('right', cur.line % 2 === 1);
    actor.classList.toggle('over-art', !!artUrl(p.art) && !p.cut);   // over a full picture the speaker shows only on a tall phone (storybook.css)
    if (!reduceMotion) { line.classList.remove('pop'); actor.classList.remove('pop'); void line.offsetWidth; line.classList.add('pop'); actor.classList.add('pop'); }
    if (p.gem && cur.line >= 1) {
      const sheet = artUrl('gems');   // Pod B's four gems in a row: show this one's quarter
      if (sheet) { gemBox.replaceChildren(); gemBox.style.backgroundImage = `url(${sheet})`; gemBox.style.backgroundPosition = `${GEM_AT[p.gem] * 100 / 3}% 50%`; gemBox.classList.add('sheet'); }
      else { gemBox.style.backgroundImage = ''; gemBox.classList.remove('sheet'); gemBox.innerHTML = gemSvg(p.gem); }
      gemBox.hidden = false;
    }
    next.classList.toggle('last', isLast());
    voice.sayLine(id, h);
    const act = cur.sc.actions && cur.sc.actions[id];
    if (act && !cur.done.has(id)) { cur.done.add(id); if (act === 'pickStaff') openPick(); }
  }
  const isLast = () => cur && cur.page === cur.sc.pages.length - 1 && cur.line === cur.sc.pages[cur.page].lines.length - 1;
  function picOf(who) {
    if (who === 'otter' || who === 'baddie' || who === 'mommy') return { url: portraitFor(who) };
    if (who === 'owl' && artUrl('dash')) return { url: artUrl('dash') };
    if (who === 'robodaddy' && artUrl('boss-robodaddy')) return { url: artUrl('boss-robodaddy') };
    const s = portraitFor(who); return s ? { svg: s } : null;
  }
  function putPic(box, pic) {
    box.replaceChildren();
    if (!pic) return;
    if (pic.url) { const im = new Image(); im.alt = ''; im.src = pic.url; box.appendChild(im); }
    else if (pic.svg) box.innerHTML = pic.svg;
  }
  function advance() {
    if (!cur || picking) { if (cardNow) closeCard(); return false; }
    const p = cur.sc.pages[cur.page];
    if (cur.line < p.lines.length - 1) { cur.line++; showLine(); return true; }
    if (cur.page < cur.sc.pages.length - 1) { cur.page++; cur.line = 0; showPage(false); return true; }
    voice.stop(); finishScene(cur.item); return true;
  }
  /* Skip: the rest of this scene and the ones queued after it. What the story needs still happens: a staff is still chosen. */
  function skipAll() {
    if (picking) return false;
    if (cur && cur.sc.actions) for (const [lid, act] of Object.entries(cur.sc.actions)) if (!cur.done.has(lid) && act === 'pickStaff' && needPick()) {
      cur.page = cur.sc.pages.findIndex(p => p.lines.includes(lid)); cur.line = cur.sc.pages[cur.page].lines.indexOf(lid);
      showPage(true); return true;
    }
    voice.stop();
    const items = cur ? [cur.item, ...queue] : queue.slice();
    queue = []; cur = null;
    if (cardNow) { clearTimeout(cardTimer); items.unshift(cardNow); cardNow = null; }
    for (const it of items) if (it.id && !/^card:/.test(it.id) && !it.replay && ctx.seen) ctx.seen(it.id);
    for (const it of items) if (it.onDone) try { it.onDone(); } catch (e) { console.warn(e); }
    end();
    return true;
  }

  /* ---------- the staff pick (chapter 1) ---------- */
  const needPick = () => !!ctx.pickStaff && !STAFFS.every(s => ctx.ownsStaff && ctx.ownsStaff(s.el));
  function openPick() {
    if (!needPick()) return;
    picking = true; pick.hidden = false; next.disabled = true; skip.disabled = true;
    for (const b of pickRow.children) b.classList.toggle('have', !!(ctx.ownsStaff && ctx.ownsStaff(b.dataset.el)));
    pickRow.firstChild.focus();
  }
  function choose(elem) {
    if (!picking) return false;
    picking = false; pick.hidden = true; next.disabled = false; skip.disabled = false;
    if (ctx.pickStaff) ctx.pickStaff(elem);
    next.focus();
    return true;
  }

  /* ---------- the chapter card: 2.5 s, a rising chime, Chowdie says the chapter's name ---------- */
  function showCard(k, item) {
    const c = CARDS[k];
    if (!c) { step(); return; }
    cardNow = item; root.hidden = true; cardEl.hidden = false; document.body.classList.add('sb-on');
    cardEl.dataset.card = k;
    const url = artUrl(c.art);
    if (url) { const im = new Image(); im.alt = ''; im.src = url; cArt.replaceChildren(im); }
    else cArt.innerHTML = sceneSvg(c.region, { lit: k === 'fin' || k === 'newstory', gems: k === 'fin' ? 4 : gemsWon() });
    cIcon.innerHTML = iconSvg(c.icon);
    cKick.textContent = c.kicker; cName.textContent = c.name; cGoal.textContent = c.goal;
    if (!reduceMotion) { cBox.classList.remove('rise'); void cBox.offsetWidth; cBox.classList.add('rise'); }
    if (ctx.sfx) try { ctx.sfx('chime'); } catch (e) { /* no sound */ }
    if (c.line) voice.sayLine(c.line, hero());
    log.push('card:' + k);
    clearTimeout(cardTimer);
    cardTimer = setTimeout(closeCard, CARD_MS);
  }
  function closeCard() {
    if (!cardNow) return;
    clearTimeout(cardTimer);
    const it = cardNow; cardNow = null; cardEl.hidden = true;
    if (it.onDone) try { it.onDone(); } catch (e) { console.warn(e); }
    step();
  }
  function card(k, onDone) { return play(['card:' + k], { onDone }); }

  next.addEventListener('click', advance);
  skip.addEventListener('click', skipAll);
  stage.addEventListener('click', advance);   // a tap on the picture turns the page too
  cardEl.addEventListener('click', closeCard);
  addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); skipAll(); }
    else if ((e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') && !picking && document.activeElement && !document.activeElement.classList.contains('sb-skip')) { e.preventDefault(); e.stopPropagation(); if (cardNow) closeCard(); else advance(); }
    else e.stopPropagation();   // the world does not walk while a story shows
  }, true);

  return {
    play, card, next: advance, skip: skipAll, choose,
    get open() { return isOpen(); },
    snapshot() {
      return { open: isOpen(), scene: cur ? cur.item.id : null, page: cur ? cur.sc.pages[cur.page].id : null, pages: cur ? cur.sc.pages.length : 0,
        line: cur ? cur.sc.pages[cur.page].lines[cur.line] : null, text: cur ? line.textContent : '', name: cur ? name.textContent : '',
        card: cardNow ? cardNow.id.slice(5) : null, picking, queue: queue.map(q => q.id), log: log.slice(), fallback: art.classList.contains('fallback') };
    },
  };
}
