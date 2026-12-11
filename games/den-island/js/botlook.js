/* Den Island robots' look (pure data: parts per kind in robot-local units, feet at y 0, facing +z). Moved here from
   robots.js and places/rumble.js (remake, Stream D) so the field fleet can show the Rumble's kinds too, and every robot can
   carry its region's prop. mesh: 0 body, 1 head, 2 eye, 3 pupil, 4 wheel, 5 deco. */
import { ELEMENT_COLOR, badgeColor } from './fight.js';

/* ---------- the look: parts per kind, in robot-local units (feet at y 0, facing +z) ---------- */
const BODY = { tidybot: 0xcfe8f5, beepbeep: 0xffd36b, frostbot: 0xbfe3ff, sparkbot: 0xffc27a, clunkbot: 0xb98b5e, wobblebot: 0xc9a6ff };
export const HAYWIRE_LIGHT = 0xffa030;
/* mesh: 0 body, 1 head, 2 eye, 3 pupil, 4 wheel, 5 deco. role 'light' parts turn green on reboot. */
function oldParts(kind) {
  const c = BODY[kind], P = [];
  const add = (mesh, pos, scale, color, role) => P.push({ mesh, pos, scale, color, role });
  const tall = kind === 'beepbeep', low = kind === 'tidybot';
  const bodyY = low ? 0.42 : tall ? 0.72 : 0.55, bodyS = low ? [1.0, 0.42, 0.72] : tall ? [0.56, 0.8, 0.5] : [0.8, 0.56, 0.6];
  const headY = bodyY + bodyS[1] / 2 + 0.24;
  add(0, [0, bodyY, 0], bodyS, c);
  add(1, [0, headY, 0], low ? [0.62, 0.4, 0.52] : [0.6, 0.46, 0.52], c);
  for (const s of [-1, 1]) { add(2, [s * 0.14, headY + 0.02, 0.265], [1, 1, 1], 0xffffff); add(3, [s * 0.14, headY + 0.02, 0.29], [1, 1, 1], 0x2b2b3a); }
  if (tall) add(4, [0, 0.2, 0], [1.3, 1.3, 1.3], 0x3b3f4a);
  else for (const s of [-1, 1]) add(4, [s * (bodyS[0] / 2 + 0.04), 0.2, 0], [1, 1, 1], 0x3b3f4a);
  add(5, [0, headY + 0.36, 0], [0.12, 0.12, 0.12], HAYWIRE_LIGHT, 'light');                 // the antenna light
  add(5, [0, headY + 0.26, 0], [0.04, 0.16, 0.04], 0x8a8f99);                                // its stalk
  add(5, [0, bodyY + 0.02, bodyS[2] / 2 + 0.02], [0.22, 0.22, 0.04], kind === 'wobblebot' ? ELEMENT_COLOR.sword : badgeColor(kind), 'badge');
  if (kind === 'tidybot') add(5, [0, 0.12, bodyS[2] / 2 + 0.06], [0.9, 0.1, 0.12], 0xe6c86e);                       // bristles
  if (kind === 'frostbot') for (const s of [-1, 1]) add(5, [s * 0.44, bodyY + 0.22, 0], [0.24, 0.2, 0.24], 0xeefaff);   // ice chunks
  if (kind === 'sparkbot') for (const s of [-1, 1]) add(5, [s * 0.2, headY + 0.3, 0], [0.07, 0.2, 0.07], 0xfff15a, 'light');   // spark tips
  if (kind === 'clunkbot') { add(5, [0.41, bodyY - 0.05, 0.08], [0.02, 0.2, 0.22], 0x8a4b22); for (const s of [-1, 1]) add(5, [s * 0.22, 0.08, 0.08], [0.32, 0.16, 0.5], 0x6d5a48); }   // rust and big feet
  if (kind === 'wobblebot') add(5, [0, bodyY + 0.2, bodyS[2] / 2 + 0.05], [0.3, 0.3, 0.08], 0xff6fa8);   // the big reset button
  return P;
}

/* ---------- the look of the Rumble's own kinds and bosses (robot-local units, feet at y 0, facing +z) ---------- */
export const OLD = new Set(['tidybot', 'beepbeep', 'frostbot', 'sparkbot', 'clunkbot', 'wobblebot']);
const BOT_BODY = { foambot: 0xf4f7fb, splitbot: 0x9fe3c9, bitbot: 0xbfe7ff, peekabot: 0xffe0a8, mixbot: 0xf2f2f2, chonkbot: 0xa7b0bd,
  snowglobe: 0xf4fbff, inkblot: 0x3a4a8a, magnet: 0xd9d4cc, chonkking: 0xc0a0ff };
const LIGHT = HAYWIRE_LIGHT;
export function botParts(kind, boss) {
  if (!boss && OLD.has(kind)) return oldParts(kind).map(p => ({ ...p, role: p.role || null }));
  const key = boss || kind, c = BOT_BODY[key] || 0xdddddd, P = [];
  const add = (mesh, pos, scale, color, role = null) => P.push({ mesh, pos, scale, color, role });
  const wide = kind === 'chonkbot' || boss === 'snowglobe' || boss === 'magnet';
  const bodyY = wide ? 0.6 : 0.55, bodyS = wide ? [1.05, 0.74, 0.82] : [0.8, 0.56, 0.6];
  const headY = bodyY + bodyS[1] / 2 + 0.24, headS = wide ? [0.56, 0.42, 0.5] : [0.6, 0.46, 0.52];
  if (kind === 'splitbot') { add(0, [-0.205, bodyY, 0], [0.39, bodyS[1], bodyS[2]], c); add(0, [0.205, bodyY, 0], [0.39, bodyS[1], bodyS[2]], 0x6fcaa8); add(5, [0, bodyY, 0], [0.03, 0.6, 0.62], 0x2b2b3a); }
  else if (kind === 'mixbot') { add(0, [-0.2, bodyY, 0], [0.4, bodyS[1], bodyS[2]], c, 'half0'); add(0, [0.2, bodyY, 0], [0.4, bodyS[1], bodyS[2]], c, 'half1'); }
  else add(0, [0, bodyY, 0], bodyS, c);
  if (boss === 'snowglobe') add(1, [0, headY + 0.08, 0], [0.86, 0.64, 0.76], 0xbfe8ff);   // the glass dome
  else add(1, [0, headY, 0], headS, c);
  const eyeZ = (boss === 'snowglobe' ? 0.38 : headS[2] / 2) + 0.005;
  for (const s of [-1, 1]) { add(2, [s * 0.14, headY + 0.02, eyeZ], [1, 1, 1], 0xffffff); add(3, [s * 0.14, headY + 0.02, eyeZ + 0.025], [1, 1, 1], 0x2b2b3a); }
  for (const s of [-1, 1]) add(4, [s * (bodyS[0] / 2 + 0.04), 0.2, 0], [1, 1, 1], 0x3b3f4a);
  const top = boss === 'snowglobe' ? headY + 0.4 : headY + headS[1] / 2;
  add(5, [0, top + 0.13, 0], [0.12, 0.12, 0.12], LIGHT, 'light');
  add(5, [0, top + 0.03, 0], [0.04, 0.16, 0.04], 0x8a8f99);
  add(5, [0, bodyY + 0.02, bodyS[2] / 2 + 0.02], [0.22, 0.22, 0.04], 0xffffff, 'badge');
  if (kind === 'foambot') { add(5, [0.18, headY + 0.3, 0.05], [0.16, 0.16, 0.42], 0x9fb4c8); for (const [x, z] of [[-0.25, 0.1], [0.05, -0.15], [0.28, 0.12]]) add(5, [x, bodyY + bodyS[1] / 2 + 0.06, z], [0.16, 0.12, 0.16], 0xffffff); }
  if (kind === 'peekabot') add(5, [0, 0.42, 0], [0.98, 0.84, 0.86], 0xc8955a, 'crate');
  if (kind === 'chonkbot' && !boss) for (const s of [-1, 1]) add(5, [s * 0.3, 0.08, 0.1], [0.36, 0.16, 0.56], 0x6d5a48);
  if (boss === 'chonkking') { add(5, [0, top + 0.3, 0], [0.5, 0.16, 0.5], 0xffd84a); for (const s of [-1, 1]) add(5, [s * 0.19, top + 0.44, 0], [0.1, 0.14, 0.1], 0xffd84a); }
  if (boss === 'snowglobe') { add(5, [0, headY + 0.42, 0], [0.7, 0.1, 0.62], 0xffffff); add(5, [0, headY - 0.06, 0.42], [0.07, 0.07, 0.18], 0xff8a30); for (const s of [-1, 1]) add(5, [s * 0.62, bodyY, 0], [0.2, 0.2, 0.2], 0xffffff); }
  if (boss === 'inkblot') {
    add(5, [0, top + 0.07, 0], [0.8, 0.08, 0.62], 0x20202a); add(5, [0, top + 0.24, 0], [0.5, 0.3, 0.46], 0x20202a); add(5, [0, top + 0.18, 0.24], [0.16, 0.12, 0.02], 0xffd84a);
    add(5, [0.62, bodyY + 0.6, 0], [0.04, 1.2, 0.04], 0x6b4423); add(5, [0.62, bodyY + 1.22, 0], [1.1, 0.08, 1.1], 0x8b5bd6, 'brolly');
  }
  if (boss === 'magnet') {
    for (const s of [-1, 1]) { add(5, [s * 0.28, top + 0.36, 0], [0.16, 0.48, 0.16], 0xe23b3b); add(5, [s * 0.28, top + 0.66, 0], [0.17, 0.14, 0.17], 0xd8dde3); }
    add(5, [0, top + 0.14, 0], [0.72, 0.16, 0.16], 0xe23b3b);
  }
  return P;
}

/* a field robot's parts: the old kinds as before, the Rumble's kinds from botParts */
export const partsOf = kind => (OLD.has(kind) ? oldParts(kind) : botParts(kind, null));
/* the region's prop on a muddled robot's head (it belongs there): a flower pot, a cog, a snowball, an ink bucket */
export function propParts(prop, parts) {
  const heads = parts.filter(p => p.mesh === 1);
  const top = heads.length ? Math.max(...heads.map(p => p.pos[1] + p.scale[1] / 2)) : 1.2;
  const P = [], add = (pos, scale, color) => P.push({ mesh: 5, pos, scale, color, role: 'prop' });
  if (prop === 'pot') { add([0.16, top + 0.1, -0.05], [0.24, 0.2, 0.24], 0xc8643c); add([0.16, top + 0.27, -0.05], [0.3, 0.16, 0.3], 0xff8fb8); }
  else if (prop === 'cog') { add([0.14, top + 0.05, -0.04], [0.36, 0.1, 0.36], 0x9aa3ad); add([0.14, top + 0.05, -0.04], [0.5, 0.06, 0.12], 0x9aa3ad); add([0.14, top + 0.05, -0.04], [0.12, 0.06, 0.5], 0x9aa3ad); }
  else if (prop === 'snow') add([0.12, top + 0.14, -0.04], [0.3, 0.28, 0.3], 0xffffff);
  else if (prop === 'bucket') { add([0.14, top + 0.12, -0.04], [0.28, 0.24, 0.28], 0x6b4fb0); add([0.14, top + 0.25, -0.04], [0.22, 0.03, 0.22], 0x2a1d55); }
  return P;
}
