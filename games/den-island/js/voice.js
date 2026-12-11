/* Den Island voice: pre-made clips only (tools/den-voices.js), never the device voice.
   Pure half: denKey and denParts, character for character the same as tools/den-voices.js, and voiceLines(), every part
   the game can ever say. Browser half: createVoice plays a line by id or a bank item, only when every part has a clip.
   There is no way to say free text, so a live value the child makes (an answer, a count, coins) is never voiced. */
import { LINES, lineText } from './quest.js';
import { bankVoice } from './spells/spells.js';
import { SAGA_LINES, sagaLineText } from './saga-lines.js';   // remake b: the saga's scenes and small lines

const DEN_CJK = /([⺀-鿿　-〿＀-￯]+)/;
export function denKey(who, s) { let h = 2166136261; const k = who + '|' + s; for (let n = 0; n < k.length; n++) { h ^= k.charCodeAt(n); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
export function denParts(s) {
  const parts = s.split(DEN_CJK).map(p => p.trim()).filter(p => /[\p{L}\p{N}]/u.test(p));
  for (let k = parts.length - 2; k > 0; k--) if (/^[\s\dA-Z%.:,-]+$/.test(parts[k]) && DEN_CJK.test(parts[k - 1]) && DEN_CJK.test(parts[k + 1])) parts.splice(k - 1, 3, parts[k - 1] + parts[k] + parts[k + 1]);
  return parts;
}
const clean = s => String(s).replace(/\s+/g, ' ').trim();
/* a quest line or a saga line (remake b): { who, text } for this hero, or null */
const lineOf = (id, hero) => (LINES[id] ? { who: LINES[id].who, text: lineText(id, hero) } : SAGA_LINES[id] ? { who: SAGA_LINES[id].who, text: sagaLineText(id, hero) } : null);

/* every {who, s} part the game may voice: each wave 3 line for both heroes, and the spell banks */
export function voiceLines() {
  const out = new Map();
  const add = (who, text) => { for (const s of denParts(clean(text))) out.set(denKey(who, s), { who, s }); };
  for (const [id, l] of Object.entries(LINES)) for (const hero of ['wala', 'flamecharge']) add(l.who, lineText(id, hero));
  for (const id of Object.keys(SAGA_LINES)) for (const hero of ['wala', 'flamecharge']) add(SAGA_LINES[id].who, sagaLineText(id, hero));   // remake b
  for (const l of bankVoice()) add(l.who, l.s);
  return [...out.values()];
}
/* the text of one part of a bank item: 'prompt' | 'hint' | 'option:<i>' (options only on listening items) */
export function itemText(item, part) {
  if (!item) return '';
  if (part === 'prompt') return item.kind === 'find' ? (item.say || '') : (item.say ?? item.prompt);
  if (part === 'hint') return item.hint || '';
  const m = /^option:(\d+)$/.exec(part || '');
  if (m && item.sayOptions === true) return item.options[+m[1]] || '';
  return '';
}

/* ---------- browser ---------- */
/* helpText(key): the how-to help's fixed lines (howto-rules.js helpText). sayHelp(key) reads one with a clip when there is
   one, else the device voice: it takes a key, never text, so nothing a child makes can be read out. */
export function createVoice({ dir, clips, enabled = true, helpText = null } = {}) {
  let on = !!enabled, audio = null, token = 0;
  const log = [];
  const has = k => !!clips && typeof clips.has === 'function' && clips.has(k);
  let spoke = false;
  function stop() { token++; if (audio) try { audio.pause(); } catch (e) { /* nothing to stop */ } if (spoke) { spoke = false; try { speechSynthesis.cancel(); } catch (e) { /* no device voice */ } } }
  const keysOf = (who, text) => { const parts = denParts(clean(text)); if (!parts.length) return null; const k = parts.map(p => denKey(who, p)); return k.every(has) ? k : null; };
  function play(who, text) { const k = on && dir ? keysOf(who, text) : null; return k ? run(k) : false; }   // a missing clip: silent
  function run(keys) {
    stop();
    if (!audio) audio = new Audio();
    const tok = token; let n = 0;
    const next = () => {
      if (tok !== token || n >= keys.length) return;
      const k = keys[n++]; log.push(k);
      audio.src = dir + k + '.mp3';
      try { const p = audio.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* autoplay blocked: silent */ }
    };
    audio.onended = next; next();
    return true;
  }
  return {
    sayLine(id, hero) { const l = lineOf(id, hero); return l ? play(l.who, l.text) : false; },
    /* several pieces one after another: [{ line: id } | { item, part }]; a piece with no clip is skipped */
    sayAll(list, hero) {
      if (!on || !dir) return false;
      const keys = [];
      for (const x of list) {
        const k = x.line ? (lineOf(x.line, hero) ? keysOf(lineOf(x.line, hero).who, lineOf(x.line, hero).text) : null) : keysOf('otter', itemText(x.item, x.part));
        if (k) keys.push(...k);
      }
      return keys.length ? run(keys) : false;
    },
    sayItem(item, part) { const t = itemText(item, part); return t ? play('otter', t) : false; },
    sayHelp(key) {
      const t = on && helpText ? clean(helpText(key) || '') : '';
      if (!t) return false;
      if (dir && keysOf('otter', t)) return play('otter', t);
      stop(); log.push('help:' + key);
      try { const u = new SpeechSynthesisUtterance(t); u.rate = 0.9; u.lang = 'en-GB'; speechSynthesis.speak(u); spoke = true; return true; } catch (e) { return false; }
    },
    stop,
    get enabled() { return on; },
    get busy() { try { return (!!audio && !audio.paused && !audio.ended) || (spoke && speechSynthesis.speaking); } catch (e) { return false; } },   // remake C: the music ducks under a clip
    setEnabled(b) { on = !!b; if (!on) stop(); },
    get log() { return log.slice(); },
  };
}
