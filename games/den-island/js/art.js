/* Den Island remake: the Pod B art slots (games/den-island/ART-PODB.md) and their code fallbacks (pure: SVG strings only).
   artUrl(id) is the file's URL (relative to index.html) once the file is in the repo, else null: the game never asks the
   server for a file that is not there. When Pod B's files land, add their ids to ART_FILES (test/saga.test.mjs fails until
   ART_FILES matches the files on disk, so nobody can forget). */
export const ART = Object.freeze({
  title: 'art/title.webp', 'intro-1': 'art/intro-1.webp', 'intro-2': 'art/intro-2.webp', 'intro-3': 'art/intro-3.webp',
  'intro-4': 'art/intro-4.webp', 'intro-5': 'art/intro-5.webp', ch1: 'art/ch1.webp', ch2: 'art/ch2.webp', ch3: 'art/ch3.webp',
  ch4: 'art/ch4.webp', beacon: 'art/beacon.webp', 'boss-chonk': 'art/boss-chonk.webp', 'boss-magnet': 'art/boss-magnet.webp',
  'boss-snowglobe': 'art/boss-snowglobe.webp', 'boss-inkblot': 'art/boss-inkblot.webp', 'boss-robodaddy': 'art/boss-robodaddy.webp',
  dash: 'art/dash.webp', gems: 'art/gems.webp', festival: 'art/festival.webp', polisher: 'art/polisher.webp',
  'title-loop': 'art/title.mp4', dark: 'art/dark.mp4', relight: 'art/relight.mp4',
});
/* the ids whose files are in games/den-island/art/ now */
export const ART_FILES = new Set(['title', 'intro-1', 'intro-2', 'intro-3', 'intro-4', 'intro-5', 'ch1', 'ch2', 'ch3', 'ch4', 'beacon', 'boss-chonk', 'boss-magnet', 'boss-snowglobe', 'boss-inkblot', 'boss-robodaddy', 'dash', 'gems', 'festival', 'polisher', 'title-loop', 'dark', 'relight']);   // Pod B's files have landed (art/)
export const artPath = id => ART[id] || null;
export const artUrl = id => (ART_FILES.has(id) ? ART[id] : null);

/* region colours (spec 3.2) and the extra skies the scenes use */
export const SKY = Object.freeze({
  meadows: ['#FFE3EE', '#F6A6C1'], gear: ['#FFE2C2', '#E9964A'], frost: ['#E6F7FF', '#8FD3F4'], ink: ['#EDE4FF', '#9B7BD8'],
  beacon: ['#FFF4C9', '#FFD45A'], cove: ['#D8F3FF', '#7FD1C7'], dusk: ['#FFC9A8', '#6B5B9A'], dawn: ['#FFE9C4', '#F7A86B'], night: ['#3A3F7A', '#15183A'],
});
export const sky = region => SKY[region] || SKY.beacon;

/* ---------- code-drawn pictures ---------- */
const svg = (vb, body, cls = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${body}</svg>`;
const INK = '#3B2A4A';
/* a chapter card icon: leaf, cog, snow, drop, lamp */
export function iconSvg(kind) {
  const s = `stroke="${INK}" stroke-width="5" stroke-linejoin="round"`;
  if (kind === 'leaf') return svg('-60 -60 120 120', `<path d="M-38 38 Q-44 -30 40 -42 Q44 30 -38 38z" fill="#6CC66C" ${s}/><path d="M-38 38 L22 -22" stroke="${INK}" stroke-width="4" fill="none"/>`);
  if (kind === 'cog') {
    let teeth = '';
    for (let i = 0; i < 8; i++) teeth += `<rect x="-9" y="-52" width="18" height="20" rx="3" fill="#F08A2C" ${s} transform="rotate(${i * 45})"/>`;
    return svg('-60 -60 120 120', `${teeth}<circle r="36" fill="#F08A2C" ${s}/><circle r="13" fill="#FFE2C2" ${s}/>`);
  }
  if (kind === 'snow') {
    let arms = '';
    for (let i = 0; i < 6; i++) arms += `<g transform="rotate(${i * 60})"><path d="M0 0 V-48 M0 -30 L-12 -42 M0 -30 L12 -42" stroke="#59B8F0" stroke-width="9" stroke-linecap="round" fill="none"/></g>`;
    return svg('-60 -60 120 120', arms + '<circle r="8" fill="#fff" stroke="#59B8F0" stroke-width="4"/>');
  }
  if (kind === 'drop') return svg('-60 -60 120 120', `<path d="M0 -50 Q34 -6 34 16 A34 34 0 0 1 -34 16 Q-34 -6 0 -50z" fill="#9B6BE0" ${s}/><ellipse cx="-12" cy="10" rx="7" ry="11" fill="#fff" opacity=".6"/>`);
  return beaconSvg(true, 4);   // lamp
}
/* the Friend Beacon: a stepped stone tower with four gem rings and a lamp; lit = the lamp glows */
export function beaconSvg(lit = false, gems = 0) {
  const ring = ['#5BC25B', '#F08A2C', '#59B8F0', '#9B6BE0'];
  let rings = '';
  for (let i = 0; i < 4; i++) rings += `<rect x="-22" y="${44 - i * 26}" width="44" height="7" rx="3" fill="${i < gems ? ring[i] : '#8C8194'}" stroke="${INK}" stroke-width="2.5"/>`;
  const glow = lit ? `<circle cx="0" cy="-92" r="38" fill="#FFE07A" opacity=".45"/><circle cx="0" cy="-92" r="22" fill="#FFF3B0" opacity=".7"/>` : '';
  return svg('-70 -140 140 230', `${glow}
    <path d="M-30 86 L-20 -66 H20 L30 86z" fill="#CFC6B8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-26 30 H26 M-24 -10 H24 M-22 -45 H22" stroke="#A99E90" stroke-width="3"/>${rings}
    <rect x="-26" y="-78" width="52" height="14" rx="4" fill="#B4A897" stroke="${INK}" stroke-width="4"/>
    <rect x="-14" y="-108" width="28" height="30" rx="6" fill="${lit ? '#FFD45A' : '#5F5870'}" stroke="${INK}" stroke-width="4"/>
    <path d="M-20 -108 L0 -126 L20 -108z" fill="#B4A897" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`);
}
/* a Spark Gem: a code-drawn octagon in the gem's colour */
export const GEM_FILL = { leaf: '#5BC25B', gear: '#F08A2C', snow: '#59B8F0', ink: '#9B6BE0' };
export function gemSvg(gem, dim = false) {
  const c = GEM_FILL[gem] || '#ccc';
  return svg('-50 -50 100 100', `<path d="M-20 -46 H20 L46 -20 V20 L20 46 H-20 L-46 20 V-20z" fill="${dim ? '#D9D2E0' : c}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-20 -46 L0 -10 L20 -46 M46 -20 L0 -10 M-46 -20 L0 -10" stroke="#fff" stroke-width="3" opacity="${dim ? 0.3 : 0.55}" fill="none"/>
    ${dim ? '' : '<circle cx="-16" cy="-22" r="6" fill="#fff" opacity=".7"/>'}`, 'gem');
}
/* a Big Bot's portrait (until the cut-out lands): a round toy robot in its colours, with its trick on its head */
const BOTS = {
  'boss-chonk': { body: '#B8E06A', trim: '#8DA9B8', hat: `<path d="M-26 -84 L-20 -104 L-8 -90 L0 -108 L8 -90 L20 -104 L26 -84z" fill="#FFD45A" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`, eyes: 'sleepy' },
  'boss-magnet': { body: '#C9D3DC', trim: '#E2483D', hat: `<path d="M-30 -80 V-110 A30 30 0 0 1 30 -110 V-80 H14 V-108 A14 14 0 0 0 -14 -108 V-80z" fill="#E2483D" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><rect x="-30" y="-88" width="16" height="9" fill="#ddd"/><rect x="14" y="-88" width="16" height="9" fill="#ddd"/>`, eyes: 'glasses' },
  'boss-snowglobe': { body: '#F3F7FB', trim: '#E2483D', hat: `<circle cx="0" cy="-104" r="28" fill="#CFEFFF" stroke="${INK}" stroke-width="4" opacity=".95"/><rect x="-8" y="-104" width="16" height="12" fill="#B36B3D"/><path d="M-11 -104 L0 -114 L11 -104z" fill="#E2483D"/><circle cx="-14" cy="-118" r="2.5" fill="#fff"/><circle cx="12" cy="-112" r="2.5" fill="#fff"/>`, eyes: 'happy', scarf: true },
  'boss-inkblot': { body: '#7F64C8', trim: '#3B2A4A', hat: `<path d="M-40 -84 Q0 -120 40 -84 Q0 -96 -40 -84z" fill="#2E2440" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="0" cy="-96" r="5" fill="#FFD45A"/>`, eyes: 'wink' },
  'boss-robodaddy': { body: '#B8C0C8', trim: '#7A3B8F', hat: `<rect x="-20" y="-120" width="40" height="34" rx="3" fill="#8A939D" stroke="${INK}" stroke-width="4"/><rect x="-30" y="-90" width="60" height="8" rx="3" fill="#6B737C" stroke="${INK}" stroke-width="3"/><circle cx="0" cy="-130" r="8" fill="#FFE066" stroke="${INK}" stroke-width="3"/>`, eyes: 'happy' },
};
export function botSvg(id) {
  const b = BOTS[id] || BOTS['boss-chonk'];
  const eye = b.eyes === 'sleepy' ? '<path d="M-24 -50 q8 6 16 0 M8 -50 q8 6 16 0" stroke="#1F3A4A" stroke-width="5" fill="none" stroke-linecap="round"/>'
    : b.eyes === 'glasses' ? '<circle cx="-16" cy="-50" r="11" fill="#fff" stroke="#1F3A4A" stroke-width="4"/><circle cx="16" cy="-50" r="11" fill="#fff" stroke="#1F3A4A" stroke-width="4"/><path d="M-5 -50 H5" stroke="#1F3A4A" stroke-width="4"/><circle cx="-15" cy="-49" r="4" fill="#1F3A4A"/><circle cx="17" cy="-49" r="4" fill="#1F3A4A"/>'
    : b.eyes === 'wink' ? '<circle cx="-16" cy="-50" r="7" fill="#1F3A4A"/><path d="M8 -50 h16" stroke="#1F3A4A" stroke-width="5" stroke-linecap="round"/>'
    : '<circle cx="-16" cy="-50" r="7" fill="#1F3A4A"/><circle cx="16" cy="-50" r="7" fill="#1F3A4A"/><circle cx="-14" cy="-52" r="2.5" fill="#fff"/><circle cx="18" cy="-52" r="2.5" fill="#fff"/>';
  return svg('-80 -150 160 200', `<ellipse cx="0" cy="44" rx="56" ry="8" fill="#000" opacity=".12"/>
    <rect x="-46" y="-10" width="92" height="56" rx="24" fill="${b.body}" stroke="${INK}" stroke-width="5"/>
    <circle cx="0" cy="16" r="10" fill="${b.trim}" stroke="${INK}" stroke-width="3"/>
    <rect x="-62" y="0" width="18" height="30" rx="9" fill="${b.body}" stroke="${INK}" stroke-width="4"/><rect x="44" y="0" width="18" height="30" rx="9" fill="${b.body}" stroke="${INK}" stroke-width="4"/>
    <rect x="-44" y="-84" width="88" height="70" rx="26" fill="${b.body}" stroke="${INK}" stroke-width="5"/>
    ${eye}<path d="M-14 -30 q14 10 28 0" stroke="#1F3A4A" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="-30" cy="-36" r="6" fill="#FF9BB8" opacity=".7"/><circle cx="30" cy="-36" r="6" fill="#FF9BB8" opacity=".7"/>
    ${b.scarf ? `<rect x="-40" y="-18" width="80" height="14" rx="7" fill="${b.trim}" stroke="${INK}" stroke-width="3"/>` : ''}${b.hat}`);
}
/* the scene backdrop when a still has no file yet: a sky in the region colour, rolling blocky hills, and the Beacon */
export function sceneSvg(region, { lit = true, gems = 0, stars = false, tower = true } = {}) {
  const [a, b] = sky(region), night = region === 'night' || region === 'dusk';
  let st = '';
  if (stars || night) for (let i = 0; i < 18; i++) st += `<circle cx="${(i * 137) % 1280}" cy="${30 + (i * 71) % 260}" r="${2 + (i % 3)}" fill="#fff" opacity=".8"/>`;
  const hill = night ? '#3E5B4A' : '#8CCB6A', hill2 = night ? '#2E4A3C' : '#6DB257';
  return svg('0 0 1280 720', `<defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs>
    <rect width="1280" height="720" fill="url(#skyg)"/>${st}
    <circle cx="1040" cy="150" r="60" fill="#FFF6D8" opacity="${night ? 0.9 : 0.6}"/>
    <path d="M0 470 Q200 380 420 450 T860 430 T1280 440 V720 H0z" fill="${hill2}"/>
    ${tower ? `<g transform="translate(640 330) scale(1.6)">${beaconSvg(lit, gems).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>` : ''}
    <path d="M0 540 Q260 470 520 530 T1000 520 T1280 520 V720 H0z" fill="${hill}"/>
    <path d="M0 640 H1280 V720 H0z" fill="${night ? '#24384A' : '#5DB7D9'}" opacity=".7"/>`, 'sb-fallback').replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
}
