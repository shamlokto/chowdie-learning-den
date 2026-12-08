/* Den Island wave 3: talk and scene portraits, as SVG strings (ported from the Den decks; colours as there). No words. */
const INK = '#1F3A4A';
const svg = (vb, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" aria-hidden="true">${body}</svg>`;

/* Baddie Daddy: maths/boss-maths.html daddy(), still, not busted */
export function baddieDaddy(tin = false) {
  const g = tin ? '#A9B2BC' : '#4E8A47', g2 = tin ? '#7d8691' : '#3E7238', belly = tin ? '#d6dbe0' : '#D2E5A4', cape = tin ? '#6f7882' : '#4B2A6B', gold = tin ? '#c9d0d8' : '#E3B23C', ink = INK;
  return svg('-80 -210 160 216', `
  <path d="M-36 -84 q-30 34 -38 84 h148 q-8 -50 -38 -84z" fill="${cape}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-74 0 h148" stroke="${gold}" stroke-width="5"/><path d="M-30 -78 q-24 34 -30 74 h120 q-6 -40 -30 -74z" fill="#7A3B8F"/>
  <path d="M-30 -10 q-36 2 -46 -20 q24 6 44 -4z" fill="${g}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="0" cy="-40" rx="32" ry="38" fill="${g}" stroke="${ink}" stroke-width="3"/>
  <ellipse cx="0" cy="-36" rx="20" ry="28" fill="${belly}"/><path d="M-17 -50 h34 M-19 -37 h38 M-17 -24 h34" stroke="${g2}" stroke-width="2"/>
  <path d="M-16 -74 l16 10 l16 -10 l-6 14 h-20z" fill="#fff" stroke="${ink}" stroke-width="2"/><path d="M-8 -68 l8 8 l8 -8 l-8 -4z" fill="#B3243A" stroke="${ink}" stroke-width="1.5"/>
  <ellipse cx="-17" cy="-2" rx="15" ry="7" fill="${g}" stroke="${ink}" stroke-width="3"/><ellipse cx="17" cy="-2" rx="15" ry="7" fill="${g}" stroke="${ink}" stroke-width="3"/>
  <ellipse cx="-30" cy="-50" rx="9" ry="14" fill="${g}" stroke="${ink}" stroke-width="3" transform="rotate(20 -30 -50)"/>
  <ellipse cx="30" cy="-50" rx="9" ry="14" fill="${g}" stroke="${ink}" stroke-width="3" transform="rotate(-20 30 -50)"/><line x1="40" y1="-44" x2="46" y2="0" stroke="#5B3A1E" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="-46" r="6" fill="${gold}" stroke="${ink}" stroke-width="2"/>
  <path d="M-44 -78 l-18 -40 l24 18 l7 -24 l13 33z M44 -78 l18 -40 l-24 18 l-7 -24 l-13 33z" fill="${cape}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="0" cy="-104" rx="36" ry="28" fill="${g}" stroke="${ink}" stroke-width="3"/>
  <path d="M12 -112 q52 -4 56 13 q2 16 -54 18z" fill="${g}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="62" cy="-106" r="2.3" fill="${ink}"/><circle cx="53" cy="-107" r="2.3" fill="${ink}"/>
  <path d="M10 -84 q14 10 26 0 q12 10 26 -2 q-6 12 -26 6 q-20 8 -26 -4z" fill="#F4F6F8" stroke="${ink}" stroke-width="2"/>
  <circle cx="-16" cy="-124" r="12" fill="${g}" stroke="${ink}" stroke-width="3"/><circle cx="13" cy="-126" r="12" fill="${g}" stroke="${ink}" stroke-width="3"/>
  ${tin ? `<circle cx="-16" cy="-123" r="8" fill="#fff" stroke="${ink}" stroke-width="2"/><circle cx="-15" cy="-122" r="4" fill="${ink}"/><circle cx="13" cy="-125" r="8" fill="#fff" stroke="${ink}" stroke-width="2"/><circle cx="14" cy="-124" r="4" fill="${ink}"/>` : `  <ellipse cx="-16" cy="-123" rx="7" ry="8" fill="#FFE066" stroke="${ink}" stroke-width="2"/><ellipse cx="-15" cy="-122" rx="1.8" ry="5" fill="${ink}"/>
  <ellipse cx="13" cy="-125" rx="7" ry="8" fill="#FFE066" stroke="${ink}" stroke-width="2"/><ellipse cx="14" cy="-124" rx="1.8" ry="5" fill="${ink}"/>
  <circle cx="13" cy="-125" r="11" fill="none" stroke="${gold}" stroke-width="3"/><path d="M23 -120 q14 20 4 46" stroke="${gold}" stroke-width="1.5" fill="none"/>`}
  <path d="M-28 -138 q10 -6 20 2 M2 -140 q10 -8 22 0" stroke="#E9EEF1" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${tin ? `<line x1="-2" y1="-182" x2="-2" y2="-194" stroke="${ink}" stroke-width="2.5"/><circle cx="-2" cy="-198" r="7" fill="#FFE066" stroke="${ink}" stroke-width="2"/>` : ''}
  <rect x="-26" y="-182" width="48" height="40" rx="4" fill="${tin ? '#8a939d' : '#1E1E28'}" stroke="${ink}" stroke-width="2.5"/><rect x="-26" y="-156" width="48" height="9" fill="${tin ? '#FF8A30' : cape}"/><rect x="-38" y="-146" width="72" height="9" rx="4" fill="${tin ? '#6b737c' : '#1E1E28'}" stroke="${ink}" stroke-width="2.5"/>
  <circle cx="-24" cy="-98" r="2" fill="${g2}"/><circle cx="-16" cy="-92" r="2" fill="${g2}"/><circle cx="-28" cy="-90" r="2" fill="${g2}"/>`);
}

/* Immortal Dash: stories/dash-adv.html owl(), still */
export function dash() {
  const ink = INK, br = '#9C6B3F', dk = '#80542E', cr = '#F1DDB8', yl = '#FFC83D', bk = '#E8A23C';
  return svg('-50 -150 100 160', `
  <path d="M-12 -4 l-6 8 M-8 -4 v9 M-4 -4 l4 8 M4 -4 l-4 8 M8 -4 v9 M12 -4 l6 8" stroke="${bk}" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="0" cy="-44" rx="36" ry="44" fill="${br}" stroke="${ink}" stroke-width="3"/>
  <ellipse cx="0" cy="-38" rx="24" ry="31" fill="${cr}"/>
  ${[[-10, -52], [6, -52], [-14, -38], [2, -38], [-8, -24], [8, -24]].map(([a, b]) => `<path d="M${a} ${b} l4 4 l4 -4" stroke="${dk}" stroke-width="2" fill="none" stroke-linecap="round"/>`).join('')}
  <path d="M-32 -70 q-16 26 -4 58 q12 -4 16 -22z" fill="${dk}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M32 -70 q16 26 4 58 q-12 -4 -16 -22z" fill="${dk}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-32 -118 l-6 -26 l20 16z M32 -118 l6 -26 l-20 16z" fill="${dk}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="0" cy="-104" rx="40" ry="32" fill="${br}" stroke="${ink}" stroke-width="3"/>
  <path d="M0 -122 q-14 -6 -30 2 q-14 14 -4 30 q14 12 34 0 q20 12 34 0 q10 -16 -4 -30 q-16 -8 -30 -2z" fill="${cr}"/>
  <circle cx="-15" cy="-106" r="11" fill="${yl}" stroke="${ink}" stroke-width="2"/><circle cx="15" cy="-106" r="11" fill="${yl}" stroke="${ink}" stroke-width="2"/>
  <circle cx="-14" cy="-105" r="5.5" fill="${ink}"/><circle cx="14" cy="-105" r="5.5" fill="${ink}"/><circle cx="-12" cy="-107" r="2" fill="#fff"/><circle cx="16" cy="-107" r="2" fill="#fff"/>
  <circle cx="-15" cy="-106" r="15" fill="none" stroke="#5B3A1E" stroke-width="2.5"/><circle cx="15" cy="-106" r="15" fill="none" stroke="#5B3A1E" stroke-width="2.5"/><path d="M-2 -108 q2 -3 4 0" stroke="#5B3A1E" stroke-width="2.5" fill="none"/>
  <path d="M-6 -94 l6 12 l6 -12z" fill="${bk}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`);
}

/* the portraits each speaker gets; Baddie, Chowdie and Mommy use the crew art */
export const CREW_ART = { baddie: '../../img/crew/baddie.webp', otter: '../../img/crew/chowdie.webp', mommy: '../../img/crew/mommy.webp' };
/* Robo-Daddy: the same drawing in tin, with a bulb on his hat */
export const roboDaddy = () => baddieDaddy(true);
export function portraitFor(who) {
  if (who === 'robodaddy') return roboDaddy();
  if (who === 'daddy') return baddieDaddy();
  if (who === 'owl') return dash();
  return CREW_ART[who] || null;
}
