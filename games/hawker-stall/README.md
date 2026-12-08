# Chowdie's Hawker Stall (Megan, P2–P3)

A maths game for the Den (design: `docs/superpowers/specs/2026-12-08-den-maths-games-design.md`). Plain HTML/JS, no libraries, no network needed to play.

| File | Owner | What it holds |
|---|---|---|
| `questions.js` | software | Pure question generators, answer checks and hints for the 5 stages. The rules table is at the top, ported from the story team's `content.json`. |
| `content.js`, `content.json`, `CONTENT.md`, `tools/` | story | Menu (prices in integer cents), customers, Chowdie's lines, and the knowledge file with the rules and 65 worked examples. |
| `art/*.webp`, `ART.md` | artwork | `dish-<id without underscores>`, `cust-1`…`cust-6`, `coin-10c/20c/50c/1`, `note-2/5/10`, `deco-<name>`. A picture is used as soon as its file exists; until then a placeholder is shown. |
| `game.js`, `index.html`, `style.css` | software | The stall screens. |
| `../shared/` | software | Shared by all three Den games: `den-games-core.js` (seeded random numbers, money in cents, scoring), `den-games-ui.js` (saving, stars, read-aloud, answer pads, picture hints, Chowdie), `den-games.css`. |

**Stages** (8 customers each): 1 plates × 2, 3, 4, 5, 10 · 2 add and subtract within 1000 · 3 count notes and coins, dollar bills and change from $10 · 4 tables 6–9, 2- and 3-digit × 1-digit, sharing with a remainder · 5 bills in $ and ¢, change (from $5, $10, two $10 notes or $50), two-step orders.

**Answering:** a number pad, a money pad (type the cents and the dot is put in: 2 2 5 is $2.25) or two boxes (each plate, left over). Right first time is 1 point, right after the picture hint is ½; 6 points from 8 customers opens the next stage. Finishing a stage the first time banks a 3-star Den bonus through `stars.js` (key `bonus:games/hawker-stall/index.html:stage-<n>`). Progress and coins are kept on the device (`denHawker:<child>`).

**Tests:** `node --test games/hawker-stall/test/questions.test.mjs`
- the story team's 65 worked examples pass our checks;
- 500 questions per stage are re-worked a second way (column addition, adding back, coin by coin, cents, q × d + r);
- the wording matches the story team's templates, and the menu matches their prices;
- the leftover-too-big and stopped-after-step-1 hints fire;
- 100,000 random-tapping runs per stage pass nothing.

Adding `?test` to the address exposes the current question to browser tests (`window.HawkerTest`); nothing else changes.
