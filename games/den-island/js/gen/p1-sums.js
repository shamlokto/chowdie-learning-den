/* Den Island's P1 sums: question generators, answer checks and hints. Pure functions only.
   Same shape as RobotQ (games/robot-rush/questions.js), so the Robot Path treats both alike.
   window.P1SumsQ in the browser; require()-able in Node for the tests. Wording follows docs/curriculum/sources.md (P1).

   | stage | MOE P1 topic                                  | robots (3 waves: 6, 6, 8)                    | boss robot (two steps)           |
   |-------|-----------------------------------------------|----------------------------------------------|----------------------------------|
   | 1     | add and subtract within 10, number bonds      | a + b, a − b, a + ? = n                      | a + b − c, all within 10         |
   | 2     | add and subtract within 20, make ten          | crossing ten: a + b, a − b, a + ? = n        | a + b − c, within 20             |
   | 3     | within 100, without regrouping                | 2-digit ± 1-digit, tens or 2-digit, no carry | a + b − c, no regrouping         |
   | 4     | within 100, with regrouping                   | every sum needs a carry or a borrow          | a + b − c, both steps regroup    |
   Scoring is RobotQ's: 1 point first try, ½ after the picture hint; a stage is passed with 6 points from the last wave
   and the boss robot stopped. */
(function (root) {
  'use strict';
  const core = root.DenGameCore || (typeof require !== 'undefined' ? require('../../../shared/den-games-core.js') : null);
  const { int, pick } = core;

  const STAGES = [
    { stage: 1, level: 'P1', title: 'Little robots', max: 10 },
    { stage: 2, level: 'P1', title: 'Make-ten robots', max: 20 },
    { stage: 3, level: 'P1', title: 'Tens robots', max: 100 },
    { stage: 4, level: 'P1', title: 'Regrouping robots', max: 100 },
  ];
  const WAVES = [6, 6, 8], PASS = 6;
  const KINDS = { 1: ['add', 'sub', 'bond'], 2: ['add', 'sub', 'bond'], 3: ['add', 'sub'], 4: ['add', 'sub'] };

  const carries = (a, b) => (a % 10) + (b % 10) >= 10;
  const borrows = (a, b) => (a % 10) < (b % 10);
  const sum = (a, b) => ({ a, op: '+', b });
  const diff = (a, b) => ({ a, op: '−', b });

  /* one addition (or subtraction) for a stage: [a, b] with a op b in range and the stage's regrouping rule */
  function addPair(stage, rng) {
    for (;;) {
      let a, b;
      if (stage === 1) { a = int(rng, 1, 9); b = int(rng, 1, 10 - a); }
      else if (stage === 2) { a = int(rng, 2, 9); b = int(rng, 11 - a, Math.min(9, 20 - a)); }  // crosses ten
      else {
        a = int(rng, 11, 98); b = pick(rng, [int(rng, 1, 9), int(rng, 1, 9), 10 * int(rng, 1, 9), int(rng, 11, 89)]);
        if (a + b > 99 || b === a && rng() < 0.7) continue;   // stage 3 and 4 sums stop at 99, so a column hint never needs a third digit
      }
      if (stage === 3 && (carries(a, b) || a + b > 99)) continue;
      if (stage === 4 && (!carries(a, b) || a + b > 99)) continue;
      if (a + b <= STAGES[stage - 1].max) return [a, b];
    }
  }
  function subPair(stage, rng) {
    for (;;) {
      let a, b;
      if (stage === 1) { a = int(rng, 2, 10); b = int(rng, 1, a - 1); }
      else if (stage === 2) { a = int(rng, 11, 18); b = int(rng, a % 10 + 1, 9); }              // crosses ten
      else {
        a = int(rng, 11, 99); b = pick(rng, [int(rng, 1, 9), 10 * int(rng, 1, 9), int(rng, 11, 89)]);
        if (b >= a) continue;
      }
      if (stage === 3 && borrows(a, b)) continue;
      if (stage === 4 && !borrows(a, b)) continue;
      if (b < a && b >= 1) return [a, b];
    }
  }

  const finish = (q, stage) => Object.assign(q, { stage, input: 'number', maxDigits: Math.max(2, String(q.answer).length + 1) });
  const eq = (a, op, b) => `${a} ${op} ${b} = ?`;

  function fact(stage, kind, rng) {
    if (kind === 'add') { const [a, b] = addPair(stage, rng); return { kind, hint: 'add_wrong', params: sum(a, b), prompt: eq(a, '+', b), answer: a + b }; }
    if (kind === 'sub') { const [a, b] = subPair(stage, rng); return { kind, hint: 'sub_wrong', params: diff(a, b), prompt: eq(a, '−', b), answer: a - b }; }
    // number bond: part + ? = whole (stage 1: whole up to 10, stage 2: whole 11 to 18)
    const whole = stage === 1 ? int(rng, 3, 10) : int(rng, 11, 18);
    const part = stage === 1 ? int(rng, 1, whole - 1) : int(rng, whole - 9, 9);
    return { kind: 'bond', hint: 'bond_wrong', params: { whole, part }, prompt: `${part} + ? = ${whole}`, answer: whole - part };
  }

  /* the boss: step 1 is an addition, step 2 takes some away. Names are Mei, Zack, Arjun and Hana. */
  const NAMES = ['Mei', 'Zack', 'Arjun', 'Hana'], THINGS = [['bolt', 'bolts'], ['battery', 'batteries'], ['gear', 'gears'], ['light', 'lights']];
  const num = (n, t) => `${n} ${n === 1 ? t[0] : t[1]}`;   // 1 battery, 2 batteries
  function boss(stage, rng) {
    for (;;) {
      const [a, b] = addPair(stage, rng), s = a + b;
      let c;
      if (stage === 4) { const lo = 11; if (s < lo) continue; c = int(rng, 1, s - 1); if (!borrows(s, c)) continue; }
      else if (stage === 3) { c = pick(rng, [int(rng, 1, 9), 10 * int(rng, 1, 9)]); if (c >= s || borrows(s, c)) continue; }
      else { c = int(rng, 1, s - 1); }
      if (stage === 1 && s > 10) continue;
      const who = pick(rng, NAMES), what = pick(rng, THINGS);
      const q = { kind: 'boss' + stage, hint: 'boss_wrong', boss: true, params: { a, op1: '+', b, step1: s, op2: '−', c },
        answer: s - c, step1: s,
        steps: [`Step 1: ${a} + ${b} = ?`, `Step 2: ? − ${c} = ?`],
        prompt: `Boss robot! ${who} has ${num(a, what)}. The boss robot gives ${b} more. Then ${num(c, what)} ${c === 1 ? 'rolls' : 'roll'} away. How many ${what[1]} are left?` };
      return q;
    }
  }

  /* a whole stage: 3 waves with the kinds dealt out evenly and shuffled, then the boss. The same prompt never comes twice in a row. */
  function round(stage, rng) {
    const kinds = KINDS[stage], waves = []; let last = null;
    for (const n of WAVES) {
      const ks = Array.from({ length: n }, (_, k) => kinds[k % kinds.length]);
      for (let i = ks.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]]; }
      waves.push(ks.map(kind => { let q; do { q = fact(stage, kind, rng); } while (q.prompt === last); last = q.prompt; return finish(q, stage); }));
    }
    let b; do { b = boss(stage, rng); } while (b.prompt === last);
    return { waves, boss: finish(b, stage) };
  }

  const check = (q, r) => Number.isInteger(r) && r === q.answer;

  /* the hint after a wrong answer: the line key and the numbers for the picture (drawn by DenGame.drawHint) */
  function hint(q, r) {
    const p = q.params;
    if (q.boss) return { key: r === q.step1 ? 'boss_one_step' : 'boss_wrong', picture: { type: 'steps', steps: q.steps } };
    if (q.kind === 'bond') {
      return p.whole <= 10 ? { key: 'bond_wrong', picture: { type: 'tenframe', whole: p.whole, a: p.part } }
        : { key: 'make_ten', picture: { type: 'steps', steps: [`${p.part} + ? = ${p.whole}`, `${p.part} + ${10 - p.part} = 10`, `10 + ? = ${p.whole}`] } };
    }
    const { a, b, op } = p;
    if (q.stage <= 2 && q.kind === 'add' && a + b <= 10) return { key: 'count_on', picture: { type: 'steps', steps: [`${a} + ${b} = ?`, `Start at ${a}.`, `Count on ${b}.`] } };
    if (q.stage <= 2 && q.kind === 'sub' && a <= 10) return { key: 'bond_wrong', picture: { type: 'tenframe', whole: a, a: b } };
    if (q.stage <= 2 && q.kind === 'add' && a + b <= 20) { const to10 = 10 - a; return { key: 'make_ten', picture: { type: 'steps', steps: [`${a} + ${b} = ?`, `${a} + ${to10} = 10`, `10 + ${b - to10} = ?`] } }; }
    if (q.stage <= 2 && q.kind === 'sub' && a <= 20) { const back = a - 10; return { key: 'make_ten', picture: { type: 'steps', steps: [`${a} − ${b} = ?`, `${a} − ${back} = 10`, `10 − ${b - back} = ?`] } }; }
    if (q.stage === 3) {
      return { key: 'tens_first', picture: { type: 'tensones', tens: Math.floor(b / 10), ones: b % 10 } };
    }
    return { key: 'regroup_wrong', picture: { type: 'column', a, b, op } };
  }

  /* a stage's result: points from the last wave (8 robots) and whether the boss was stopped */
  function result(outcomes) {
    const last = outcomes.waves[outcomes.waves.length - 1], s = core.score(last);
    const bossStopped = outcomes.boss === 'first' || outcomes.boss === 'second';
    return { points: s.points, of: last.length, bossStopped, passed: s.points >= PASS && bossStopped,
      allStopped: outcomes.waves.flat().filter(o => o !== 'missed').length };
  }

  const api = { STAGES, WAVES, PASS, round, fact, boss, check, hint, result };
  root.P1SumsQ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
