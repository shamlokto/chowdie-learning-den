/* Den Island remake: loot you can see. A reboot pops 3 to 5 bouncy pickups at the robot that hop and then fly to the
   HUD (coins to the money pill, a block to the hotbar); a Big Bot drops a chest that opens. DOM only (no draw calls):
   each pickup is a small element placed where the world point lands on screen.
   createLoot({ project, iconFor, getSave, commit, sfx, reduceMotion, potionIds })
     give(at, kind = 'robot', items?)  rolls (feel-rules lootFor), grants coins, blocks and a potion, animates; returns the items
     burst(at, items)                  animates only (the caller grants), e.g. a Big Bot's chest with the gem and a sticker
   at: { x, y, z } in the world. */
import { lootFor, lootTotals } from './feel-rules.js';
import { addCoins, award, addPotion } from './state.js';

const COIN_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#ffcf3a" stroke="#b07a12" stroke-width="3"/><circle cx="16" cy="16" r="7" fill="none" stroke="#fff2a8" stroke-width="2.5"/></svg>';
const STICKER_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l3.8 8.2 8.9 1-6.6 6.1 1.8 8.8L16 22.6l-7.9 4.5 1.8-8.8-6.6-6.1 8.9-1z" fill="#ff8fb8" stroke="#b8406a" stroke-width="2.4" stroke-linejoin="round"/></svg>';
const POTION_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 3h8v6l6 10a7 7 0 0 1-6 10h-8a7 7 0 0 1-6-10l6-10z" fill="#bfe9ff" stroke="#2a6a8a" stroke-width="2.4" stroke-linejoin="round"/><path d="M8 19h16l1.5 3a6 6 0 0 1-5.5 5h-8a6 6 0 0 1-5.5-5z" fill="#8a6af0"/></svg>';
const gemSvg = c => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M11 3h10l8 8v10l-8 8H11l-8-8V11z" fill="${c}" stroke="#2a2a3a" stroke-width="2.4" stroke-linejoin="round"/><path d="M11 8h6l-6 6z" fill="#fff" opacity=".55"/></svg>`;

export function createLoot({ project, iconFor = () => '', getSave, commit, sfx = () => {}, reduceMotion = false, potionIds = [], gemColor = '#5CCB5F' } = {}) {
  const layer = document.createElement('div'); layer.className = 'loot-layer'; layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  const log = [];
  const targetOf = type => {
    const id = type === 'block' ? 'hotbar' : 'coins';
    const el = document.getElementById(id), r = el && el.getBoundingClientRect();
    return r && r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : { x: innerWidth / 2, y: 30 };
  };
  function pickupEl(it) {
    const d = document.createElement('div'); d.className = 'loot loot-' + it.type;
    if (it.type === 'coin') d.innerHTML = COIN_SVG;
    else if (it.type === 'block') { const i = new Image(); i.alt = ''; i.src = iconFor(it.block || 'brick'); d.appendChild(i); }
    else if (it.type === 'sticker') d.innerHTML = STICKER_SVG;
    else if (it.type === 'potion') d.innerHTML = POTION_SVG;
    else if (it.type === 'gem') d.innerHTML = gemSvg(it.color || gemColor);
    else if (it.type === 'chest') { const i = new Image(); i.alt = ''; i.src = '../../img/den/chest-open.webp'; d.appendChild(i); }
    return d;
  }
  /* the pickups: hop out from the spot (staggered), wait, then fly to the HUD */
  function burst(at, items) {
    const p = project(at.x, at.y ?? 7, at.z);
    const sx = Math.max(20, Math.min(innerWidth - 20, p.x)), sy = Math.max(60, Math.min(innerHeight - 60, p.y));
    const n = items.length;
    items.forEach((it, k) => {
      const d = pickupEl(it);
      const ang = (k / Math.max(1, n)) * Math.PI * 2 + 0.4, r = it.type === 'chest' ? 0 : 46 + (k % 2) * 14;
      const ox = Math.cos(ang) * r, oy = Math.sin(ang) * r * 0.5 - (it.type === 'chest' ? 30 : 10);
      d.style.left = sx + 'px'; d.style.top = sy + 'px';
      d.style.setProperty('--ox', ox.toFixed(0) + 'px'); d.style.setProperty('--oy', oy.toFixed(0) + 'px');
      d.style.animationDelay = (reduceMotion ? 0 : k * 0.07) + 's';
      layer.appendChild(d);
      const hold = it.type === 'chest' ? 1.6 : 0.85 + k * 0.08;
      setTimeout(() => {
        const t = targetOf(it.type);
        d.classList.add('fly');
        d.style.left = t.x + 'px'; d.style.top = t.y + 'px';
        setTimeout(() => { d.remove(); if (it.type === 'coin') sfx('coin'); }, reduceMotion ? 50 : 520);
      }, (reduceMotion ? 0.3 : hold) * 1000);
    });
    sfx(items.some(i => i.type === 'gem') ? 'gem' : 'pop');
    log.push({ at: { x: at.x, z: at.z }, items: items.map(i => i.type) }); if (log.length > 20) log.shift();
    return items;
  }
  function give(at, kind = 'robot', items = null) {
    const list = items || lootFor(kind);
    const t = lootTotals(list);
    let s = getSave();
    if (t.cents) s = addCoins(s, t.cents);
    for (const [type, n] of Object.entries(t.blocks)) s = award(s, type, n);
    if (t.potion) { const want = potionIds.filter(id => !s.inventory.potions.includes(id)); const next = want.length ? addPotion(s, want[Math.floor(Math.random() * want.length)]) : null; if (next) s = next; else s = addCoins(s, 5); }
    commit(s, { pop: Object.keys(t.blocks)[0] || null });
    return burst(at, list);
  }
  return { give, burst, get live() { return layer.children.length; }, snapshot: () => ({ live: layer.children.length, log: log.slice() }) };
}
