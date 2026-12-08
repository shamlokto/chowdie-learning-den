/* Den games: the pure shared core (no DOM, no storage, no Math.random), used by every game's questions.js and by the
   tests in Node. window.DenGameCore in the browser; require()-able in Node.
   - rngFrom(seed): a seeded random generator, so any round can be replayed in a test.
   - int / pick / sample: draws from that generator.
   - dollars(cents) / money(cents): Singapore money strings from integer cents (never floats).
   - score(outcomes): 1 point right first time, ½ right after the hint; the game decides the pass mark. */
(function (root) {
  'use strict';
  function rngFrom(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = (rng, list) => list[Math.floor(rng() * list.length)];
  function sample(rng, list, k) {  // k different items, in random order
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, k);
  }
  const dollars = c => `$${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;  // always $x.yz
  const money = c => (c >= 100 ? dollars(c) : `${c}¢`);                              // 60¢ or $1.20
  function score(outcomes) {
    const points = outcomes.reduce((n, o) => n + (o === 'first' ? 1 : o === 'second' ? 0.5 : 0), 0);
    return { points, served: outcomes.filter(o => o === 'first' || o === 'second').length, of: outcomes.length, perfect: outcomes.every(o => o === 'first') };
  }
  const api = { rngFrom, int, pick, sample, dollars, money, score };
  root.DenGameCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
