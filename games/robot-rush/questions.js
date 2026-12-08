/* Baddie's Robot Rush (Megan, P2–P3): question generators, answer checks and hints. Pure functions only.
   Rules ported from the story team's games/robot-rush/content.json and tools/make-content.py (same wording, same ranges).
   window.RobotQ in the browser; require()-able in Node for the tests.

   | stage | level | robots (3 waves: 6, 6, 8; facts drawn evenly from the types) | boss robot (two steps)         |
   |-------|-------|--------------------------------------------------------------|--------------------------------|
   | 1     | P2    | × and ÷, tables 2, 5, 10                                     | n × t bolts + c                |
   | 2     | P2    | × and ÷, tables 3, 4                                         | n × t batteries − c            |
   | 3     | P3    | × and ÷, tables 6, 7, missing numbers                        | n × t gears ÷ c bins (exact)   |
   | 4     | P3    | × and ÷, tables 8, 9, missing numbers                        | a × b + c × d lights           |
   | 5     | P3    | all tables (6–9 twice as likely), missing numbers 6–9        | (a × b − c) ÷ d teams (exact)  |
   Missing numbers: t × ? = p, ? × t = p, p ÷ ? = t, ? ÷ t = o (t the table, o = 2–10).
   All answers are whole numbers, typed on a number pad. Scoring: 1 point first try, ½ after the picture hint; a stage
   is passed with 6 points from the last wave's 8 robots and the boss robot stopped. */
(function (root) {
  'use strict';
  const core = root.DenGameCore || (typeof require !== 'undefined' ? require('../shared/den-games-core.js') : null);
  const { int, pick } = core;

  function multiply(rng, tables) {
    const t = pick(rng, tables), o = int(rng, 2, 10), [a, b] = rng() < 0.5 ? [t, o] : [o, t];
    return { kind: 'multiply', hint: 'times_wrong', params: { a, b, table: t }, prompt: `${a} × ${b} = ?`, answer: a * b };
  }
  function divide(rng, tables) {
    const t = pick(rng, tables), q = int(rng, 2, 10);
    return { kind: 'divide', hint: 'divide_wrong', params: { dividend: t * q, divisor: t, table: t }, prompt: `${t * q} ÷ ${t} = ?`, answer: q };
  }
  function missing(rng, tables) {
    const t = pick(rng, tables), o = int(rng, 2, 10), p = t * o, form = pick(rng, ['t×?', '?×t', 'p÷?', '?÷t']);
    const [prompt, answer] = form === 't×?' ? [`${t} × ? = ${p}`, o] : form === '?×t' ? [`? × ${t} = ${p}`, o]
      : form === 'p÷?' ? [`${p} ÷ ? = ${t}`, o] : [`? ÷ ${t} = ${o}`, p];
    return { kind: 'missing_number', hint: 'missing_wrong', params: { table: t, other: o, form }, prompt, answer };
  }
  const ALL = [2, 3, 4, 5, 6, 7, 8, 9, 10], WEIGHTED = [2, 3, 4, 5, 10, 6, 6, 7, 7, 8, 8, 9, 9];  // stage 5: 6–9 twice as likely

  const BOSS = {
    1(rng) { const t = pick(rng, [2, 5, 10]), n = int(rng, 2, 10), c = int(rng, 2, 20);
      return { params: { robots: n, each: t, extra: c }, step1: n * t, answer: n * t + c, steps: [`Step 1: ${n} × ${t} = ?`, `Step 2: ? + ${c} = ?`],
        prompt: `Boss robot! ${n} little robots each carry ${t} bolts. The boss robot carries ${c} more bolts. How many bolts altogether?` }; },
    2(rng) { const t = pick(rng, [3, 4]), n = int(rng, 3, 10), c = int(rng, 1, n * t - 1);
      return { params: { boxes: n, each: t, lost: c }, step1: n * t, answer: n * t - c, steps: [`Step 1: ${n} × ${t} = ?`, `Step 2: ? − ${c} = ?`],
        prompt: `Boss robot! Baddie packs ${n} boxes with ${t} batteries in each box. ${c} batteries roll away. How many batteries are left?` }; },
    3(rng) { let t, n, c; do { t = pick(rng, [6, 7]); n = int(rng, 2, 10); c = pick(rng, [2, 3, 4, 5, 6, 7]); } while (!((n * t) % c === 0 && c !== n));
      return { params: { robots: n, each: t, bins: c }, step1: n * t, answer: n * t / c, steps: [`Step 1: ${n} × ${t} = ?`, `Step 2: ? ÷ ${c} = ?`],
        prompt: `Boss robot! ${n} robots each have ${t} gears. Baddie shares all the gears equally into ${c} bins. How many gears are in each bin?` }; },
    4(rng) { const a = int(rng, 2, 9), b = pick(rng, [8, 9]), c = int(rng, 2, 9), d = pick(rng, [8, 9]);
      return { params: { big: a, big_each: b, small: c, small_each: d }, step1: [a * b, c * d], answer: a * b + c * d, steps: [`Step 1: ${a} × ${b} = ? and ${c} × ${d} = ?`, `Step 2: ? + ? = ?`],
        prompt: `Boss robot! ${a} big robots have ${b} lights each, and ${c} small robots have ${d} lights each. How many lights altogether?` }; },
    5(rng) { let a, b, c, d; do { a = int(rng, 3, 9); b = pick(rng, [6, 7, 8, 9]); d = pick(rng, [2, 3, 4, 5]); c = int(rng, 1, a * b - d); } while (!((a * b - c) % d === 0 && (a * b - c) / d >= 2));
      return { params: { robots: a, each: b, broken: c, teams: d }, step1: a * b - c, answer: (a * b - c) / d, steps: [`Step 1: ${a} × ${b} − ${c} = ?`, `Step 2: ? ÷ ${d} = ?`],
        prompt: `Boss robot! ${a} robots carry ${b} springs each. ${c} springs are broken and thrown away. The rest are shared equally among ${d} teams. How many springs does each team get?` }; },
  };

  const STAGES = [
    { stage: 1, level: 'P2', title: 'Rusty robots', tables: [2, 5, 10], kinds: ['multiply', 'divide'] },
    { stage: 2, level: 'P2', title: 'Speedy robots', tables: [3, 4], kinds: ['multiply', 'divide'] },
    { stage: 3, level: 'P3', title: 'Clever robots', tables: [6, 7], kinds: ['multiply', 'divide', 'missing_number'] },
    { stage: 4, level: 'P3', title: 'Giant robots', tables: [8, 9], kinds: ['multiply', 'divide', 'missing_number'] },
    { stage: 5, level: 'P3', title: "Baddie's mega robot", tables: WEIGHTED, kinds: ['multiply', 'divide', 'missing_number'] },
  ];
  const WAVES = [6, 6, 8], PASS = 6;

  function fact(stage, kind, rng) {
    const s = STAGES[stage - 1];
    if (kind === 'multiply') return multiply(rng, s.tables);
    if (kind === 'divide') return divide(rng, stage === 5 ? ALL : s.tables);
    return missing(rng, stage === 5 ? [6, 7, 8, 9] : s.tables);
  }
  function boss(stage, rng) { const q = BOSS[stage](rng); return Object.assign(q, { kind: 'boss' + stage, hint: stage === 3 || stage === 5 ? 'divide_wrong' : 'times_wrong', boss: true }); }

  /* a whole stage: 3 waves of robots with the kinds dealt out evenly and shuffled, then the boss.
     The same sum never comes twice in a row. */
  function round(stage, rng) {
    const s = STAGES[stage - 1], waves = []; let last = null;
    for (const n of WAVES) {
      const kinds = Array.from({ length: n }, (_, k) => s.kinds[k % s.kinds.length]);
      for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
      waves.push(kinds.map(kind => { let q; do { q = fact(stage, kind, rng); } while (q.prompt === last); last = q.prompt; return finish(q); }));
    }
    return { waves, boss: finish(boss(stage, rng)) };
  }
  const finish = q => Object.assign(q, { input: 'number', maxDigits: Math.max(2, String(q.answer).length + 1) });  // a spare digit gives nothing away

  const check = (q, r) => Number.isInteger(r) && r === q.answer;

  /* the hint after a wrong answer: the line key and the numbers for the picture */
  function hint(q, r) {
    const p = q.params;
    if (q.boss) {
      const s1 = Array.isArray(q.step1) ? q.step1 : [q.step1];
      if (s1.includes(r)) return { key: 'boss_one_step', picture: { type: 'steps', steps: q.steps } };
      return { key: q.hint, picture: { type: 'steps', steps: q.steps } };
    }
    if (q.kind === 'multiply') return { key: 'times_wrong', picture: { type: 'array', rows: p.a, cols: p.b } };
    if (q.kind === 'divide') return { key: 'divide_wrong', picture: { type: 'rings', total: p.dividend, size: p.divisor } };
    const t = p.table, o = p.other, prod = t * o;
    const hide = p.form === '?÷t' ? 'top' : 'corner';
    return { key: 'missing_wrong', picture: { type: 'family', top: prod, left: t, right: o, hide } };
  }

  /* a stage's result: points from the last wave (8 robots) and whether the boss was stopped */
  function result(outcomes) {
    const last = outcomes.waves[outcomes.waves.length - 1], s = core.score(last);
    const bossStopped = outcomes.boss === 'first' || outcomes.boss === 'second';
    return { points: s.points, of: last.length, bossStopped, passed: s.points >= PASS && bossStopped,
      allStopped: outcomes.waves.flat().filter(o => o !== 'missed').length };
  }

  const api = { STAGES, WAVES, PASS, round, fact, boss, check, hint, result };
  root.RobotQ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
