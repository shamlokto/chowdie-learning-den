/* Island life: the sticker book (pure: no DOM, no three.js). A small registry of pages; each page lists stickers that are
   found or not yet found, worked out from the save. Another feature adds a page with addStickerPage({ id, title, when?,
   items(save) -> [{ id, name, found, note?, pic: { shape, color, color2 } }] }). save.stickers.looked remembers which found
   stickers the child has already seen in the book (the rest show "New!"). */
import { CROPS } from './farm.js';
import { FISH } from './fishing.js';
import { PET_IDS, petName, owns, fedCount, favLine, FEED_N, EGG_PETS } from './pets.js';
import { KIND_IDS } from './state.js';
import { KIND_NAMES } from './fight.js';

const pages = [];
export function addStickerPage(page) {
  if (!page || !page.id || typeof page.items !== 'function') return false;
  const i = pages.findIndex(p => p.id === page.id);
  if (i >= 0) pages[i] = page; else pages.push(page);
  return true;
}
const CROP_COL = { carrot: ['#f08a24', '#4caf3a'], strawberry: ['#e8343a', '#4caf3a'], tomato: ['#e5452f', '#3f9a36'], sunflower: ['#ffcf3a', '#7a4a22'],
  corn: ['#f2d34a', '#5aa83a'], potato: ['#c99a5e', '#7a5a32'], pumpkin: ['#ff8a1f', '#3f7a2a'], watermelon: ['#3fa34a', '#e8343a'] };
const PET_COL = { bun: ['#efd9b0', '#a9743f'], pip: ['#3fb04c', '#e8412e'], dot: ['#5cbf4a', '#d8f0a0'], shelly: ['#6aa955', '#8b6a3c'], twinkle: ['#b9a8ff', '#ffd84a'] };
const RARITY = { common: 'Common', uncommon: 'Not so common', rare: 'Rare', big: 'Big fish!' };

addStickerPage({ id: 'fish', title: 'Fish', items: s => FISH.map(f => ({ id: 'fish:' + f.id, name: f.name, found: !!(s.fish && s.fish.caught[f.id] > 0),
  note: RARITY[f.rarity], pic: { shape: 'fish', color: f.color, color2: f.color2 } })) });
addStickerPage({ id: 'crops', title: 'Crops', items: s => CROPS.map(c => ({ id: 'crop:' + c.id, name: c.name, found: !!(s.farm && s.farm.grown[c.id] > 0),
  note: `${c.mins} min to grow`, pic: { shape: 'crop', color: CROP_COL[c.id][0], color2: CROP_COL[c.id][1] } })) });
addStickerPage({ id: 'pets', title: 'Pets', items: s => PET_IDS.map(id => ({ id: 'pet:' + id, name: EGG_PETS.includes(id) && !owns(s, id) ? 'Mystery egg' : petName(id), found: owns(s, id), pet: id,
  note: owns(s, id) ? (s.pets.walking === id ? 'Walking with you' : 'Your pet') : EGG_PETS.includes(id) ? (s.portal && s.portal.egg === 'found' ? 'Chowdie is keeping it warm.' : 'A mystery! Keep playing.') : `${favLine(id)} Fed ${fedCount(s, id)} of ${FEED_N}.`,
  pic: { shape: 'pet', color: PET_COL[id] ? PET_COL[id][0] : '#ccc', color2: PET_COL[id] ? PET_COL[id][1] : '#888' } })) });
addStickerPage({ id: 'robots', title: 'Robots', when: s => !!s.bestiary, items: s => KIND_IDS.map(k => ({ id: 'robot:' + k, name: KIND_NAMES[k] || k,
  found: s.bestiary.fixed.includes(k), note: s.bestiary.fixed.includes(k) ? 'Rebooted' : 'Not rebooted yet', pic: { shape: 'robot', color: '#9aa4b0', color2: '#22b8b0' } })) });
/* fossils: once the Deep Mine has given one (a 'fossil' block in the counts), or another feature lists some (save.deep.fossils) */
const fossilIds = s => { const f = s.deep && s.deep.fossils; const ids = Array.isArray(f) ? f.filter(v => typeof v === 'string') : f && typeof f === 'object' ? Object.keys(f).filter(k => f[k]) : [];
  return (s.counts && s.counts.fossil > 0 ? ['fossil'] : []).concat(ids); };
addStickerPage({ id: 'fossils', title: 'Fossils', when: s => fossilIds(s).length > 0, items: s => [...new Set(fossilIds(s))].map(id => ({ id: 'fossil:' + id,
  name: id.replace(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase()), found: true, note: 'Found in the mine', pic: { shape: 'fossil', color: '#e6d3a0', color2: '#a9743f' } })) });

/* the pages to show now, each with its stickers and how many are found */
export function stickerPages(save) {
  const looked = new Set((save.stickers && save.stickers.looked) || []);
  return pages.filter(p => !p.when || p.when(save)).map(p => {
    const items = p.items(save).map(it => ({ ...it, fresh: it.found && !looked.has(it.id) }));
    return { id: p.id, title: p.title, items, found: items.filter(i => i.found).length, total: items.length };
  });
}
export const freshCount = save => stickerPages(save).reduce((a, p) => a + p.items.filter(i => i.fresh).length, 0);
/* the child looked at a page: its found stickers are no longer new */
export function markLooked(save, pageId) {
  const p = stickerPages(save).find(x => x.id === pageId);
  const add = p ? p.items.filter(i => i.fresh).map(i => i.id) : [];
  if (!add.length) return save;
  return { ...save, stickers: { looked: ((save.stickers && save.stickers.looked) || []).concat(add) } };
}
export const STICKERS_DEFAULT = () => ({ looked: [] });
export const salvageStickers = s => ({ looked: s && Array.isArray(s.looked) ? [...new Set(s.looked.filter(v => typeof v === 'string' && v.length < 64))] : [] });
