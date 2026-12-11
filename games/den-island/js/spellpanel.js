/* Den Island wave 3: the spell panel. Casting pauses the world for one question from the staff's bank.
   Right first time: zap. Wrong, then right: stun. Both wrong: miss (see fight.js castOutcome). "Chowdie, help!" shows the
   hint (free, unlimited; a right answer after it still counts as first try). "Run away" closes it with no cast and no cost.
   Only pre-made clips are voiced: the prompt (or a find item's say), the hint and a listening item's options. The
   "Not <choice>." note is shown, never voiced. */
import { bankFor, pickItem, checkItem, hintText } from './spells/spells.js';
import { castOutcome } from './fight.js';

const CJK = /[㐀-鿿]/;
const SVGNS = 'http://www.w3.org/2000/svg';
const PICS = {
  ice: '<path d="M20 3v34M5 11.5l30 17M5 28.5l30-17" stroke="#3fa8e0" stroke-width="4" stroke-linecap="round"/><path d="M15 6l5 4 5-4M15 34l5-4 5 4M6 17l6-1-2-6M34 23l-6 1 2 6M6 23l6 1-2 6M34 17l-6-1 2-6" fill="none" stroke="#9fe0ff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  fire: '<path d="M20 4c3 8 12 12 12 22a12 12 0 0 1-24 0c0-6 4-9 5-14 2 4 3 6 5 7 0-6 0-10 2-15z" fill="#ff8a30" stroke="#c9531a" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 22c2 4 6 5 6 9a6 6 0 0 1-12 0c0-3 3-4 6-9z" fill="#ffd84a"/>',
  earth: '<path d="M7 27c0-9 6-16 14-16s12 6 12 14c0 6-5 9-13 9S7 33 7 27z" fill="#a8743a" stroke="#6e4a22" stroke-width="2.5"/><path d="M13 22l4-3M22 17l3 2M24 27l4-1" stroke="#c99a5e" stroke-width="2.5" stroke-linecap="round"/>',
};

/* createSpellPanel({ voice, level, rng, setPaused, hero, firstTime, root }) */
export function createSpellPanel({ voice, level, rng = Math.random, setPaused = () => {}, hero = () => null, firstTime = () => false, root, sfx = () => {} }) {   // remake C: sfx, the element frame and the fizzle
  let fizzleNow = false;   // remake C: a wrong answer puffs once
  let po = {}, isOpen = false, element = null, item = null, tries = 0, greyed = new Set(), hintShowing = false, note = '', onDone = null, spoken = true;
  const recent = {}, missed = {};
  const lv = () => (level() === 'p3' ? 'p3' : 'p1');
  const keyOf = () => lv() + ':' + element;

  /* ---------- DOM ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const p = el('div', 'spell'); p.id = 'spellPanel'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', 'Spell question');
  (root || document.body).appendChild(p);
  p.addEventListener('click', ev => { const b = ev.target.closest('button[data-act]'); if (b && !b.disabled) act(b.dataset.act, b.dataset.arg !== undefined ? Number(b.dataset.arg) : undefined); });
  const btn = (cls, text, a, arg) => { const b = el('button', 'sp-btn ' + cls, text); b.type = 'button'; b.dataset.act = a; if (arg !== undefined) b.dataset.arg = String(arg); return b; };

  function render() {
    p.hidden = !isOpen;
    if (!isOpen) { p.replaceChildren(); delete p.dataset.el; document.body.removeAttribute('data-casting'); return; }
    p.dataset.el = element; document.body.dataset.casting = element;   // remake C: the element frame and the staff glow (feel.css)
    const head = el('div', 'sp-head');
    const pic = document.createElementNS(SVGNS, 'svg'); pic.setAttribute('viewBox', '0 0 40 40'); pic.setAttribute('class', 'sp-el sp-' + element); pic.setAttribute('aria-hidden', 'true'); pic.innerHTML = PICS[element] || '';
    head.appendChild(pic);
    if (po.title) head.appendChild(el('p', 'sp-title', po.title));   // e.g. "Story Tent · 2 of 5": shown, never voiced
    const say = btn('sp-say', '', 'speaker'); say.setAttribute('aria-label', 'Say it again');
    say.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12h6l7-6v20l-7-6H5z" fill="#ffcf3a" stroke="#8e5a2c" stroke-width="2" stroke-linejoin="round"/><path d="M22 11q4 5 0 10M25 8q7 8 0 16" fill="none" stroke="#22b8b0" stroke-width="2.6" stroke-linecap="round"/></svg>';
    head.appendChild(say);
    p.appendChild(head);
    p.appendChild(el('p', 'sp-prompt', item.prompt));
    if (item.kind === 'find' && !spoken && item.say) p.appendChild(el('p', 'sp-said', item.say));   // no clip: show what would be said
    if (item.pic) p.appendChild(el('div', 'sp-pic', item.pic));
    const opts = el('div', 'sp-opts' + (item.options.length > 3 ? ' four' : ''));
    item.options.forEach((o, i) => { const b = btn('sp-opt' + (CJK.test(o) ? ' zh' : ''), o, 'choose', i); b.disabled = greyed.has(i); opts.appendChild(b); });
    p.appendChild(opts);
    if (fizzleNow) { fizzleNow = false; p.appendChild(el('div', 'sp-fizzle', 'Fizzle!')); }
    if (note) p.appendChild(el('p', 'sp-note', note));
    if (hintShowing) p.appendChild(el('p', 'sp-hint', hintText(item)));
    const foot = el('div', 'sp-foot');
    foot.appendChild(btn('sp-help', 'Chowdie, help!', 'help'));
    foot.appendChild(btn('sp-run', po.runLabel || 'Run away', 'run'));
    p.appendChild(foot);
  }

  /* ---------- voice ---------- */
  const promptParts = () => [{ item, part: 'prompt' }].concat(item.sayOptions ? item.options.map((_, i) => ({ item, part: 'option:' + i })) : []);
  function speakPrompt(first) {
    const list = (first ? [{ line: 'spell.first' }] : []).concat(promptParts());
    return !!(voice && voice.sayAll(list, hero()));
  }

  /* title, runLabel: a learning place's round shows its name and "Stop"; spellLines false: no spell lines (spell.first,
     spell.wrong), only the question's own clips */
  function open({ element: e, onDone: done, title = '', runLabel = '', spellLines = true }) {
    const bank = bankFor(lv(), e);
    if (!bank || !bank.length) return false;
    po = { title, runLabel, spellLines }; element = e; onDone = done || null; tries = 0; greyed = new Set(); hintShowing = false; note = '';
    const k = keyOf(); recent[k] = recent[k] || []; missed[k] = missed[k] || [];
    item = pickItem(bank, recent[k], rng, missed[k]);
    isOpen = true; setPaused(true);
    const first = spellLines && firstTime();
    spoken = speakPrompt(first);
    render();
    return true;
  }
  function close(result = null) {
    const done = onDone, wasOpen = isOpen;
    isOpen = false; item = null; onDone = null; hintShowing = false; note = '';
    if (voice) voice.stop();
    render(); if (wasOpen) setPaused(false);
    if (wasOpen && done && result) done(result);
  }
  function finish(firstRight, retryRight) {
    const k = keyOf(), id = item.id;
    recent[k] = recent[k].concat(id).slice(-30);
    missed[k] = firstRight ? missed[k].filter(x => x !== id) : missed[k].filter(x => x !== id).concat(id);
    close({ firstRight, retryRight, itemId: id, outcome: castOutcome(firstRight, retryRight), element });
  }
  function act(name, arg) {
    if (!isOpen) return null;
    if (name === 'run') { close({ cancelled: true }); return 'run'; }
    if (name === 'speaker') { speakPrompt(false); return 'speaker'; }
    if (name === 'help') { hintShowing = true; if (voice) voice.sayAll([{ item, part: 'hint' }], hero()); render(); return 'help'; }
    if (name === 'speed') return null;
    if (name !== 'choose') return null;
    const i = Number(arg);
    if (!(i >= 0 && i < item.options.length) || greyed.has(i)) return null;
    const right = checkItem(item, item.options[i]);
    if (tries === 0 && !right) {
      tries = 1; greyed.add(i); hintShowing = true; note = `Not ${item.options[i]}.`; fizzleNow = true; sfx('fizzle');
      if (voice) voice.sayAll((po.spellLines ? [{ line: 'spell.wrong' }] : []).concat([{ item, part: 'hint' }]), hero());
      render(); return 'wrong';
    }
    if (tries === 0) { finish(true, false); return 'zap'; }
    finish(false, right); return right ? 'stun' : 'miss';
  }
  return {
    open, close: () => close(null), act,
    snapshot: () => ({ open: isOpen, element, itemId: item ? item.id : null, answer: item ? item.answer : null, options: item ? item.options.slice() : [],
      tries, hintShowing, hint: hintShowing && item ? hintText(item) : '', note, kind: item ? item.kind : null }),
  };
}
