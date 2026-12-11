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
    setArt(url) { const a = $('titleArt'); if (!a || !url) return; a.style.backgroundImage = `url("${url}")`; a.classList.add('has-art'); },
    choose(name, v) { if (name === 'hero' && HERO_NAME[v]) pickHero = v; if (name === 'level' && (v === 'p1' || v === 'p3')) pickLevel = v; paint(); return { hero: pickHero, level: pickLevel }; },
    snapshot: () => ({ open, needs: { ...needs }, hero: pickHero, level: pickLevel, pickShown: open && !pick.hidden }),
  };
}
