# Baddie's Robot Rush (Megan, P2–P3)

A maths game for the Den (design: `docs/superpowers/specs/2026-12-08-den-maths-games-design.md`). Plain HTML/JS, no libraries, no network needed to play. Built on the shared kit in `../shared/`.

| File | Owner | What it holds |
|---|---|---|
| `questions.js` | software | Pure generators, checks and hints for the 5 stages (rules table at the top, ported from the story team's `content.json`). |
| `content.json`, `CONTENT.md`, `tools/` | story | Baddie's and Chowdie's lines, hint lines, and the rules with 90 worked examples. |
| `content.js` | generated | `node games/shared/tools/content-js.mjs games/robot-rush ROBOT_CONTENT` after `content.json` changes. |
| `ART.md`, `art/` | artwork | `path`, `title`, `robot-1`…`robot-4`, `robot-boss`, `robot-sleep`, `shield`. Each is used once it loads (a missing file falls back to the robots drawn in code). The sum sits on each robot's chest panel; `PANEL` in `game.js` gives the panel's box per picture, so a redrawn robot needs its box measured again. |
| `game.js`, `index.html`, `style.css` | software | The game screens. |

**Stages:** 1 × and ÷ by 2, 5, 10 · 2 by 3, 4 · 3 by 6, 7 with missing numbers · 4 by 8, 9 with missing numbers · 5 all tables (6–9 twice as often). Each stage ends with a boss robot: a two-step word problem.

**Play:** 3 waves of robots (6, 6, 8), each with a sum on its chest. Wave 1 waits. In waves 2 and 3 a robot walks to the Den in about 25 s, then 20 s; a wrong answer shows a picture hint (dot array, groups in rings, fact-family triangle, or the two steps) and halves the robot's speed. Two wrong answers, or a robot reaching the Den, means it slips past and the answer is shown. The game never ends early.

**Passing:** right first time is 1 point, after the hint ½. Stage passed = 6 points from wave 3's 8 robots and the boss robot stopped. The first pass banks a 3-star Den bonus (key `bonus:games/robot-rush/index.html:stage-<n>`). Progress is kept on the device (`denRobot:<child>`).

**Tests:** `node --test games/robot-rush/test/questions.test.mjs`
- the story team's 90 worked examples pass our checks;
- 500 robots and bosses per stage are re-worked a second way (repeated addition, sharing out, fact family);
- wording matches the story team's templates; stage 5's weighting is checked;
- the stopped-after-step-1 boss hint fires, and every hint picture adds up;
- 100,000 random-tapping runs per stage pass nothing.

Adding `?test` to the address exposes the current robot to browser tests (`window.RobotTest`); nothing else changes.
