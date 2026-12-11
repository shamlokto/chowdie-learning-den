/* Den Island remake: the saga (pure). STUB by Stream D with the names of the spec (§7 "Names everyone codes against"),
   so the robots, lairs and finale work before Stream B's real module lands. At merge, Stream B's saga.js wins. */
import { BRIDGE } from './layout.js';

export const SAGA_DEFAULT = () => ({ ch: 0, seen: [], gems: [], beaten: [], reboots: {}, landFixed: false });
/* chapter n: its region, the reboots that open its lair, the Big Bot there and the gem it gives */
export const CHAPTERS = [
  { n: 0, region: 'cove', need: 0, boss: null, gem: null },
  { n: 1, region: 'meadows', need: 3, boss: 'chonkking', gem: 'leaf' },
  { n: 2, region: 'gear', need: 4, boss: 'magnet', gem: 'gear' },
  { n: 3, region: 'frost', need: 4, boss: 'snowglobe', gem: 'snow' },
  { n: 4, region: 'ink', need: 5, boss: 'inkblot', gem: 'ink' },
  { n: 5, region: 'beacon', need: 0, boss: 'robodaddy', gem: null },
];
const bridgeFixed = s => !!(s && s.unlocks && Array.isArray(s.unlocks.bridge) && s.unlocks.bridge.length >= BRIDGE.cells.length);
const isObj = o => o !== null && typeof o === 'object' && !Array.isArray(o);
/* an old save: bridge not fixed -> 0; fixed -> 1; Robo-Daddy rebooted -> everything done */
export function deriveSaga(save) {
  const g = SAGA_DEFAULT();
  if (save && save.robotQuest && save.robotQuest.bossDone) return { ...g, ch: 5, gems: ['leaf', 'gear', 'snow', 'ink'], beaten: ['chonkking', 'magnet', 'snowglobe', 'inkblot', 'robodaddy'] };
  if (bridgeFixed(save)) g.ch = 1;
  return g;
}
export function salvageSaga(s) {
  if (!isObj(s.saga)) return deriveSaga(s);
  const g = SAGA_DEFAULT(), v = s.saga, strs = a => [...new Set(Array.isArray(a) ? a.filter(x => typeof x === 'string') : [])];
  g.ch = Number.isInteger(v.ch) && v.ch >= 0 && v.ch <= 5 ? v.ch : deriveSaga(s).ch;
  g.seen = strs(v.seen); g.gems = strs(v.gems); g.beaten = strs(v.beaten); g.landFixed = v.landFixed === true;
  if (isObj(v.reboots)) for (const [k, n] of Object.entries(v.reboots)) if (/^[a-z]+$/.test(k) && Number.isInteger(n) && n >= 0) g.reboots[k] = n;
  return g;
}
export const cloneSaga = v => (v ? { ...v, seen: v.seen.slice(), gems: v.gems.slice(), beaten: v.beaten.slice(), reboots: { ...v.reboots } } : SAGA_DEFAULT());
const sagaOf = save => (save && isObj(save.saga) ? save.saga : deriveSaga(save));
export const chapterOf = save => sagaOf(save).ch;
export function objective(save) {
  const g = sagaOf(save), c = CHAPTERS[g.ch];
  if (!c || g.ch === 0) return { text: 'Fix the bridge', target: null };
  if (g.ch >= 5) return { text: 'Free play', target: null };
  return { text: `Reboot robots ${Math.min(c.need, g.reboots[c.region] || 0)}/${c.need}`, target: c.region };
}
export const sceneSeen = (save, id) => sagaOf(save).seen.includes(id);
/* events: bridge, reboot (robot id), lairOpen (region), bossBeaten (boss id), finale */
export function noteSaga(save, ev, arg) {
  const g = cloneSaga(sagaOf(save)), play = [];
  let toast = null;
  if (ev === 'bridge' && g.ch === 0) { g.ch = 1; play.push('ch1.open'); }
  else if (ev === 'reboot' && typeof arg === 'string') { const r = arg.split('-')[0]; g.reboots[r] = (g.reboots[r] || 0) + 1; }
  else if (ev === 'lairOpen') toast = 'The way to the Big Bot is open!';
  else if (ev === 'bossBeaten') {
    const c = CHAPTERS.find(k => k.boss === arg);
    if (c && !g.beaten.includes(arg)) {
      g.beaten.push(arg);
      if (c.gem && !g.gems.includes(c.gem)) g.gems.push(c.gem);
      if (c.n === g.ch && g.ch < 4) { g.ch += 1; play.push(`ch${c.n}.end`, `ch${g.ch}.open`); }
      else if (c.n === 4) play.push('ch4.end');
    }
  } else if (ev === 'finale') { if (!g.beaten.includes('robodaddy')) g.beaten.push('robodaddy'); g.ch = 5; play.push('finale'); }
  return { save: { ...save, saga: g }, play, toast };
}
