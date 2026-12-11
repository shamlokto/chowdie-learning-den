/* Den Island remake, game feel: the pure rules behind the title, the objective banner, the chapter cards, the toast queue,
   loot pickups, the combo counter and the region music. No DOM, no three.js (tests read it). Region names and colours
   come from regions.js (Stream A); the chapter table mirrors the spec (2) so the banner works before saga.js lands. */
import { REGION_NAME, REGION_COLOR, LAIRS, regionAt } from './regions.js';   // only the names every regions.js version has
import { siteDone } from './sites.js';

export { REGION_NAME, REGION_COLOR, regionAt };

/* chapter n -> what the card and the banner say. need: reboots to open the lair; boss: the Big Bot's name */
export const CH_INFO = {
  0: { n: 0, region: 'cove', label: 'Prologue', name: 'The Broken Bridge', goal: 'Fix the bridge', icon: 'bridge', word: 'Prologue' },
  1: { n: 1, region: 'meadows', label: 'Chapter 1', name: 'Blossom Meadows', need: 3, boss: 'Chonk King', bossId: 'chonkking', icon: 'leaf', word: 'one' },
  2: { n: 2, region: 'gear', label: 'Chapter 2', name: 'Gearwork Canyon', need: 4, boss: 'Professor Magnet', bossId: 'magnet', icon: 'cog', word: 'two' },
  3: { n: 3, region: 'frost', label: 'Chapter 3', name: 'Frostpeak Falls', need: 4, boss: 'Snowglobe', bossId: 'snowglobe', icon: 'snow', word: 'three' },
  4: { n: 4, region: 'ink', label: 'Chapter 4', name: 'Inkwater Cove', need: 5, boss: 'Captain Inkblot', bossId: 'inkblot', icon: 'drop', word: 'four' },
  5: { n: 5, region: 'beacon', label: 'Finale', name: 'Light the Beacon', boss: 'Robo-Daddy', bossId: 'robodaddy', icon: 'lamp', word: 'Finale' },
};
for (const c of Object.values(CH_INFO)) if (c.need) c.goal = `Reboot ${c.need} robots`;
CH_INFO[5].goal = 'Climb Beacon Hill';

/* the chapter card: { ch, label, name, goal, color, icon, line, lineId } (line: Chowdie's fixed words, card.1..card.4, card.fin) */
export function cardFor(ch) {
  const c = CH_INFO[ch]; if (!c) return null;
  const line = ch === 5 ? 'The Beacon! Let\'s climb!' : ch === 0 ? 'Let\'s fix the bridge!' : `Chapter ${c.word}! ${c.name}!`;
  return { ch, label: c.label, name: c.name, goal: c.goal, color: REGION_COLOR[c.region] || '#FFE3A3', icon: c.icon, line, lineId: ch === 5 ? 'card.fin' : ch >= 1 ? `card.${ch}` : null };
}

const BRIDGE_SPOT = { x: 24.5, z: 44 };
const bridgeFixed = save => { try { return !!save && siteDone(save, 'bridge'); } catch (e) { return false; } };

/* where the story is, from save.saga (or, before saga.js, from the bridge): the banner's own reading of the save.
   { ch, step: 'bridge'|'reboot'|'boss'|'gem'|'finale'|'free', region, count, need, target: { kind, x, z } | null } */
export function objectiveFallback(save) {
  const sg = save && save.saga;
  if (!sg) return bridgeFixed(save) ? stepFor(1, {}, save) : { ch: 0, step: 'bridge', region: 'cove', count: 0, need: 0, target: { kind: 'bridge', ...BRIDGE_SPOT } };
  const ch = Math.max(0, Math.min(5, sg.ch | 0));
  if (ch === 0) return { ch: 0, step: 'bridge', region: 'cove', count: 0, need: 0, target: { kind: 'bridge', ...BRIDGE_SPOT } };
  if (ch >= 5) return { ch: 5, step: 'free', region: 'beacon', count: 0, need: 0, target: null };
  return stepFor(ch, sg, save);
}
function stepFor(ch, sg, save) {
  const c = CH_INFO[ch], region = c.region, lair = LAIRS[region];
  const beaten = Array.isArray(sg.beaten) ? sg.beaten : [], gems = Array.isArray(sg.gems) ? sg.gems : [];
  if (ch === 4 && beaten.includes(c.bossId) || gems.length >= 4) {   // all four gems: up the hill
    const top = LAIRS.beacon;
    return { ch: 5, step: 'finale', region: 'beacon', count: 0, need: 0, target: { kind: 'lair', x: top.x, z: top.z, lair: 'beacon' } };
  }
  if (beaten.includes(c.bossId)) return { ch, step: 'gem', region, count: c.need, need: c.need, target: null };
  const count = Math.min(c.need, (sg.reboots && sg.reboots[region]) | 0);
  if (count < c.need) return { ch, step: 'reboot', region, count, need: c.need, target: { kind: 'robot', x: lair.x, z: lair.z } };
  return { ch, step: 'boss', region, count, need: c.need, target: { kind: 'lair', x: lair.x, z: lair.z, lair: region } };
}

/* saga.js's objective(save) may come in any shape it settles on: fold it onto ours, keeping what it says */
export function normalizeObjective(obj, save) {
  const base = objectiveFallback(save);
  if (!obj) return base;
  if (typeof obj === 'string') return { ...base, text: obj };
  const out = { ...base };
  for (const k of ['ch', 'step', 'region']) if (obj[k] !== undefined && obj[k] !== null) out[k] = obj[k];
  if (Number.isFinite(obj.n) && obj.ch === undefined) out.ch = obj.n;   // saga.js: n is the chapter
  if (out.step === 'lair') out.step = 'boss';
  if (out.step === 'beacon') out.step = 'finale';
  if (typeof obj.text === 'string' && obj.text) {   // saga.js: "Chapter 2 · Gearwork Canyon — Reboot robots 2/4"
    const [a, b] = obj.text.split(/\s+[—–]\s+/);
    if (b) { out.topText = a; out.text = b; } else out.text = a;
  }
  const count = obj.count ?? obj.have ?? obj.done, need = obj.need ?? obj.of ?? obj.total;
  if (Number.isFinite(count)) out.count = count;
  if (Number.isFinite(need)) out.need = need;
  if (obj.target && typeof obj.target === 'object' && Number.isFinite(obj.target.x) && Number.isFinite(obj.target.z)) out.target = { kind: obj.target.kind || (out.step === 'reboot' ? 'robot' : 'spot'), ...obj.target };
  else if (out.step === 'free') out.target = null;
  else if (out.step === 'bridge') out.target = { kind: 'bridge', ...BRIDGE_SPOT };
  else {   // saga.js names a region or a lair: the guide goes to that region's lair (a reboot step looks for a robot first)
    const l = LAIRS[typeof obj.lair === 'string' ? obj.lair : out.region] || LAIRS[out.region];
    if (l) out.target = { kind: out.step === 'reboot' ? 'robot' : 'lair', x: l.x, z: l.z, lair: l.id };
  }
  return out;
}

/* the banner: { top: "Chapter 2 · Gearwork Canyon", main: "Reboot robots 2/4", color } or null (no banner in free play) */
export function bannerFor(o) {
  if (!o || o.step === 'free') return null;
  const c = CH_INFO[o.ch] || CH_INFO[0];
  const top = o.topText || (o.ch === 0 ? 'Prologue · Den Cove' : o.ch >= 5 ? 'Finale · Beacon Hill' : `${c.label} · ${c.name}`);
  let main = o.text;
  if (!main) {
    if (o.step === 'bridge') main = 'Fix the bridge to the village';
    else if (o.step === 'reboot') main = `Reboot robots ${o.count}/${o.need}`;
    else if (o.step === 'boss') main = `Find ${c.boss}`;
    else if (o.step === 'gem') main = 'Bring the gem to the Beacon';
    else if (o.step === 'finale') main = 'Climb Beacon Hill';
    else main = c.goal || '';
  }
  return { top, main, color: REGION_COLOR[o.ch >= 5 ? 'beacon' : (o.region || c.region)] || '#FFE3A3' };
}

/* ---------- the toast queue: one toast at a time ----------
   push(text, secs, { story }) queues a toast. A plain toast (the answer to a tap) shows at once; story lines queue ahead
   of every plain toast that waits and show in turn, each for its full time; a story line cut short by a tap's answer
   comes back right after it with the time it had left, so a story line is never lost. Only the newest
   plain toast waits. While blocked (a how-to card, a scene, the title, a hint) nothing shows and the clock waits.
   tick(dt, blocked) returns { show: item } | { hide: true } | null for the DOM to follow. dt: real seconds. */
export const TOAST_MIN = 0, TOAST_MAX_WAIT = 5;
export function makeToastQueue() {
  let cur = null, shownFor = 0, left = 0, hidden = false;
  const q = [];
  return {
    push(text, secs = 3, { story = false } = {}) {
      text = String(text || ''); if (!text) return false;
      if (cur && cur.text === text) { left = Math.max(left, secs); return true; }
      if (q.some(i => i.text === text)) return true;
      const item = { text, secs: Math.max(0.8, +secs || 3), story: !!story };
      if (story) { const i = q.findIndex(x => !x.story); if (i < 0) q.push(item); else q.splice(i, 0, item); }
      else { for (let i = q.length - 1; i >= 0; i--) if (!q[i].story) q.splice(i, 1); q.unshift(item); }   // the answer to a tap goes first
      while (q.length > TOAST_MAX_WAIT) { const i = q.findIndex(x => !x.story); q.splice(i >= 0 ? i : 0, 1); }
      return true;
    },
    tick(dt, blocked = false) {
      if (blocked) { if (cur && !hidden) { hidden = true; return { hide: true }; } return null; }
      if (cur && hidden) { hidden = false; return { show: cur }; }
      if (cur) {
        shownFor += dt; left -= dt;
        const next = q[0];
        const handOver = !!next && !next.story && shownFor >= TOAST_MIN;
        if (left <= 0 || handOver) {
          const back = left > 0.5 && cur.story && next && !next.story ? { ...cur, secs: Math.max(1.5, left) } : null;
          cur = null;
          if (back) q.splice(1, 0, back);   // the story line comes back after the quick answer
          if (!q.length) return { hide: true };
        }
      }
      if (!cur && q.length) { cur = q.shift(); shownFor = 0; left = cur.secs; hidden = false; return { show: cur }; }
      return null;
    },
    clear() { cur = null; q.length = 0; },
    get current() { return cur ? { ...cur } : null; },
    get waiting() { return q.map(i => ({ ...i })); },
  };
}

/* ---------- loot: a reboot pops 3 to 5 bouncy pickups ----------
   kind 'robot' | 'boss'. Returns [{ type: 'coin'|'block'|'potion'|'sticker'|'chest'|'gem', n, block? }] (coin n in cents).
   A robot: one block, the rest 5-cent coins, now and then a potion in place of a coin. A Big Bot: the chest, coins, a
   sticker and the gem (the caller grants the staff level, the sticker and the gem; loot.js grants coins, blocks, potions). */
export const LOOT_BLOCKS = ['brick', 'plank', 'stone', 'glass', 'roof', 'flower'];
export function lootFor(kind = 'robot', rng = Math.random) {
  if (kind === 'boss') return [{ type: 'chest', n: 1 }, { type: 'coin', n: 50 }, { type: 'coin', n: 50 }, { type: 'sticker', n: 1 }, { type: 'gem', n: 1 }];
  const n = 3 + Math.floor(rng() * 3);   // 3, 4 or 5
  const out = [{ type: 'block', n: 1, block: LOOT_BLOCKS[Math.floor(rng() * LOOT_BLOCKS.length) % LOOT_BLOCKS.length] }];
  for (let i = 1; i < n; i++) out.push({ type: 'coin', n: 5 });
  if (rng() < 0.15) out[out.length - 1] = { type: 'potion', n: 1 };
  return out;
}
/* what loot.js adds to the save: { cents, blocks: { type: n }, potion: bool } */
export function lootTotals(items) {
  const t = { cents: 0, blocks: {}, potion: false };
  for (const i of items || []) {
    if (i.type === 'coin') t.cents += i.n | 0;
    else if (i.type === 'block' && i.block) t.blocks[i.block] = (t.blocks[i.block] || 0) + (i.n | 0 || 1);
    else if (i.type === 'potion') t.potion = true;
  }
  return t;
}

/* ---------- combo: reboots close together ("2 in a row!") ---------- */
export const COMBO_GAP = 25;   // seconds between reboots that still count as a row
export function comboStep(state, t) {
  const last = state && Number.isFinite(state.t) ? state.t : -Infinity;
  const count = t - last <= COMBO_GAP ? (state.count || 1) + 1 : 1;
  return { state: { t, count }, say: count >= 2 ? `${count} in a row!` : null };
}

/* ---------- music: one motif per region, a faster one for a boss ---------- */
export const MOTIFS = {
  cove: { voice: 'pluck', beat: 0.6, tune: ['E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'C5', null, 'D5', 'E5', 'G5', 'E5', 'D5', 'C5', 'A4', null], bass: ['C3', null, null, null, 'A3', null, null, null] },
  village: { voice: 'pluck', beat: 0.62, tune: ['C5', 'D5', 'E5', 'G5', 'A5', 'G5', 'E5', null, 'D5', 'C5', 'A4', 'C5', 'D5', 'C5', null, null], bass: ['C3', null, null, null, 'G3', null, null, null] },
  meadows: { voice: 'pluck', beat: 0.5, tune: ['G5', 'A5', 'C6', 'A5', 'G5', 'E5', 'G5', null, 'A5', 'G5', 'E5', 'D5', 'E5', 'G5', null, null], bass: ['C3', null, 'G3', null, 'A3', null, 'G3', null] },
  gear: { voice: 'wood', beat: 0.42, tune: ['C5', null, 'G4', 'C5', 'D5', null, 'C5', 'A4', 'G4', null, 'A4', 'C5', 'D5', 'E5', 'D5', null], bass: ['C3', 'C3', null, 'G3', null, 'G3', null, null] },
  frost: { voice: 'bell', beat: 0.75, tune: ['E6', null, 'D6', null, 'A5', null, 'G5', null, 'A5', null, 'C6', null, 'D6', null, null, null], bass: ['A3', null, null, null, 'E3', null, null, null] },
  ink: { voice: 'marimba', beat: 0.45, tune: ['A4', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4', null, 'G4', 'A4', 'C5', 'A4', 'G4', 'E4', null, null], bass: ['A3', null, 'E3', null, 'A3', null, 'G3', null] },
  beacon: { voice: 'pad', beat: 1.0, tune: ['C5', null, 'E5', null, 'G5', null, 'E5', null, 'D5', null, 'G5', null, 'C5', null, null, null], bass: ['C3', null, null, null, 'G3', null, null, null] },
  boss: { voice: 'pluck', beat: 0.3, tune: ['A4', 'C5', 'E5', 'A4', 'D5', 'C5', 'A4', 'G4', 'A4', 'C5', 'E5', 'G5', 'E5', 'D5', 'C5', 'A4'], bass: ['A3', null, 'A3', null, 'G3', null, 'G3', null] },
};
export const motifFor = (region, boss = false) => (boss ? 'boss' : MOTIFS[region] ? region : 'cove');

/* ---------- fog: mix the horizon colour toward the region colour (k 0..1); colours as [r, g, b] 0..1 ---------- */
export const hexRgb = hex => { const h = String(hex || '').replace('#', ''); const n = parseInt(h.length === 3 ? h.replace(/./g, c => c + c) : h, 16); return Number.isFinite(n) ? [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] : [1, 1, 1]; };
export const fogFor = (region, base, k = 0.35) => { if (region === 'cove' || region === 'village') return base.slice(); const c = hexRgb(REGION_COLOR[region]); return base.map((v, i) => v + (c[i] - v) * k); };

/* ---------- the quest arrow: the guide turns itself on after this long without progress ---------- */
export const IDLE_GUIDE = 20;
export const shouldAutoGuide = ({ idle, guiding, busy, target }) => !!target && !guiding && !busy && idle >= IDLE_GUIDE;

/* the title: who still needs to choose (a guest picks a hero and a level; known children skip both) */
export function titleNeeds(save) { return { hero: !save || !save.hero, level: !save || !save.level }; }

/* the chapter in a save (for "the chapter changed" checks); saga.ch, else 0/1 from the bridge */
export const chapterIn = save => (save && save.saga && Number.isFinite(save.saga.ch) ? save.saga.ch : bridgeFixed(save) ? 1 : 0);
export const CHAPTER_REGION = { 0: 'cove', 1: 'meadows', 2: 'gear', 3: 'frost', 4: 'ink', 5: 'beacon' };
