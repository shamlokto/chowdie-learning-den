/* Shared by den-voices.js (to find every line a deck says) and den-check.js (to prove each one has a clip).
   playSlide(p, k, tick, count): go to slide k, tap everything, play every try-it round (right and wrong answers) and
   every quiz. A slide may carry  plan: [round, ...]  where a round is a list of attempts and an attempt is a list of
   button labels: the labels are pressed in order (a repeated label presses the next button with that label that is
   not disabled, so letter tiles can spell 'swimming'), then the Check button, then the clock runs on. Use it for builders
   whose rounds need exact presses (counters, rows, regrouping), so every round's prompt, hint and praise is reached. */
async function playSlide(p, k, tick, count) {
  await p.evaluate(k => document.querySelectorAll('#dots button')[k].click(), k);
  await tick(400);
  const plan = await p.evaluate(() => (typeof S !== 'undefined' && typeof i !== 'undefined' && S[i] && S[i].plan) || null);
  if (plan) for (const round of plan) for (const attempt of round) {
    await p.evaluate(labels => {
      const press = l => { const bs = [...document.querySelectorAll('#ui button')].filter(x => x.textContent.trim() === l); const b = bs.find(x => !x.disabled) || bs[0]; if (b) b.click(); };
      labels.forEach(press); press('Check');
    }, attempt);
    await tick(2800);
  }
  for (let round = 0; round < 8; round++) {  // tap everything, let the round move on, repeat while new lines appear
    const before = await count();
    await p.evaluate(() => {
      document.querySelectorAll('#stage [data-zh]').forEach(g => g.dispatchEvent(new MouseEvent('click', {bubbles: true})));
      document.querySelectorAll('#ui button, #stage button').forEach(b => { try { b.click(); } catch (e) {} });
    });
    await tick(3500);
    if (await count() === before) break;
  }
  // Buttons that need a sequence (a deck marks them data-den="step|back|reset|check"): for each step count t, reset,
  // press step t times, press check. Every round's target is hit, and every "too few / too many" hint is said.
  const hasCheck = await p.evaluate(() => !!document.querySelector('#ui [data-den="check"]'));
  if (hasCheck) for (let sweep = 0; sweep < 5; sweep++) for (let t = 0; t <= 10; t++) {
    await p.evaluate(t => {
      const one = r => document.querySelector('#ui [data-den="' + r + '"]'), all = r => [...document.querySelectorAll('#ui [data-den="' + r + '"]')];
      const rs = one('reset'); if (rs) rs.click(); else all('back').forEach(b => { for (let i = 0; i < 12; i++) b.click(); });
      all('step').forEach(b => { for (let i = 0; i < t; i++) b.click(); });
      const c = one('check'); if (c) c.click();
    }, t);
    await tick(2200);
  }
  // Choice buttons (quizzes, multiple-choice rounds): press them one at a time, so each wrong answer's hint is said
  // as well as the right answer's praise (pressing them all in one go ends the round at the right one).
  const nb = await p.evaluate(() => document.querySelectorAll('#ui button').length);
  if (nb > 1 && !hasCheck) for (let pass = 0; pass < 6; pass++) {
    const before = await count();
    for (let i = 0; i < nb; i++) {
      await p.evaluate(({i, k}) => {
        let bs = [...document.querySelectorAll('#ui button')];
        if (bs[i] && bs[i].disabled) { document.querySelectorAll('#dots button')[k].click(); bs = [...document.querySelectorAll('#ui button')]; }
        if (bs[i]) bs[i].click();
      }, {i, k});
      await tick(2800);
    }
    if (await count() === before) break;
  }

}
module.exports = { playSlide };
