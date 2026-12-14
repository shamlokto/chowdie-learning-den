/* Den Island remake: the title screen. The markup is in index.html (so it shows while the world loads behind it).
   A guest (or a parent) picks a hero and P1/P3 here; known children only see "Wala is ready!" and Play. Play unlocks
   audio (browsers need a tap), starts the music and closes the title. The art slot takes Pod B's picture when there.
   createTitle({ needs, hero, level, onPlay({ hero, level }), sfx, off }) -> { open, close, play, snapshot, setArt } */
const HERO_NAME = { wala: 'Wala', flamecharge: 'Flamecharge' };

export function createTitle({ needs = { hero: false, level: false }, hero = null, level = null, onPlay = () => {}, sfx = () => {}, off = false } = {}) {
  const $ = id => document.getElementById(id);
  const root = $('title');
  if (!root) return { open: false, close() {}, play() { return false; }, snapshot: () => ({ open: false }), setArt() {} };
  let open = !off, pickHero = hero || 'wala', pickLevel = level || 'p1';
  const pick = $('titlePick'), ready = $('titleReady'), play = $('titlePlay');
  /* Den Island beta (island-time.js BETA_OPEN): a small "Beta" pill by the "The Friend Beacon" ribbon */
  const T = window.DenIslandTime, beta = !!(T && T.betaOpen && T.betaOpen());
  const sub = root.querySelector('.t-sub');
  if (beta && sub && !root.querySelector('.t-beta')) { const b = document.createElement('span'); b.className = 't-beta'; b.textContent = 'Beta'; sub.appendChild(b); }

  function paint() {
    root.hidden = !open;
    document.body.classList.toggle('title-on', open); document.body.classList.toggle('den-title', open);   // den-title: B's storybook waits for it
    if (!open) return;
    pick.hidden = !(needs.hero || needs.level);
    pick.querySelector('.title-heroes').hidden = !needs.hero;
    pick.querySelector('.title-levels').hidden = !needs.level;
    root.querySelectorAll('[data-hero]').forEach(b => { const on = b.dataset.hero === pickHero; b.classList.toggle('sel', on); b.setAttribute('aria-checked', String(on)); });
    root.querySelectorAll('[data-level]').forEach(b => { const on = b.dataset.level === pickLevel; b.classList.toggle('sel', on); b.setAttribute('aria-checked', String(on)); });
    ready.hidden = needs.hero;
    ready.textContent = `${HERO_NAME[pickHero] || 'Your hero'} is ready!`;
  }
  root.querySelectorAll('[data-hero]').forEach(b => b.addEventListener('click', () => { pickHero = b.dataset.hero; sfx('pop'); paint(); }));
  root.querySelectorAll('[data-level]').forEach(b => b.addEventListener('click', () => { pickLevel = b.dataset.level; sfx('pop'); paint(); }));
  function doPlay() {
    if (!open) return false;
    open = false;
    sfx('whoosh');
    root.classList.add('leaving');
    paint();
    onPlay({ hero: needs.hero ? pickHero : null, level: needs.level ? pickLevel : null });
    window.dispatchEvent(new CustomEvent('den:title-done'));
    return true;
  }
  play.addEventListener('click', doPlay);
  paint();
  if (open) setTimeout(() => { try { play.focus({ preventScroll: true }); } catch (e) { /* no focus */ } }, 50);

  return {
    get open() { return open; },
    close() { if (open) { open = false; paint(); } },
    play: doPlay,
    /* Pod B's title art (an image url): it covers the code-drawn scene */
    setArt(url) {
      const a = $('titleArt'); if (!a || !url) return;
      const img = new Image();   // only once it loads: a missing file keeps the code-drawn scene
      img.onload = () => { a.style.backgroundImage = `url("${url}")`; a.classList.add('has-art'); };
      img.src = url;
    },
    /* Pod B's title clip (silent, not a seamless loop): two copies take turns and crossfade near the end */
    setVideo(url) {
      const a = $('titleArt'); if (!a || !url || !open) return;
      const vids = [0, 1].map(() => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.className = 'title-vid'; v.setAttribute('aria-hidden', 'true'); v.src = url; a.appendChild(v); return v; });
      let on = 0, fading = false;
      const start = v => { try { v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* no video: the still stays */ } };
      vids[0].addEventListener('playing', () => vids[0].classList.add('show'), { once: true });
      vids.forEach((v, i) => v.addEventListener('timeupdate', () => {
        if (i !== on || fading || !v.duration || v.currentTime < v.duration - 0.9) return;
        fading = true; const n = vids[1 - i]; start(n);
        n.classList.add('show'); v.classList.remove('show');
        setTimeout(() => { on = 1 - i; fading = false; try { v.pause(); } catch (e) { /* fine */ } }, 900);
      }));
      vids.forEach(v => v.addEventListener('error', () => vids.forEach(x => x.remove()), { once: true }));
      start(vids[0]);
      window.addEventListener('den:title-done', () => vids.forEach(v => { try { v.pause(); } catch (e) { /* fine */ } v.remove(); }), { once: true });
    },
    choose(name, v) { if (name === 'hero' && HERO_NAME[v]) pickHero = v; if (name === 'level' && (v === 'p1' || v === 'p3')) pickLevel = v; paint(); return { hero: pickHero, level: pickLevel }; },
    snapshot: () => ({ open, needs: { ...needs }, hero: pickHero, level: pickLevel, pickShown: open && !pick.hidden, beta: !!root.querySelector('.t-beta') }),
  };
}
