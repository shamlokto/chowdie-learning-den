# Chowdie's Hawker Stall

A maths game for the Den (design: `docs/superpowers/specs/2026-12-08-hawker-stall-game-design.md`). Plain HTML/JS, no libraries, no network needed to play.

| File | Owner | What it holds |
|---|---|---|
| `questions.js` | software | Pure question generators, answer checks, hints and scoring. The stage rules table is at the top. |
| `content.js` | story | Dishes (prices in cents), customers and Chowdie's lines. Edit the text; keep the keys. |
| `art/*.webp` | artwork | `stall`, `dish-<id>`, `cust-1`…`cust-6`, `coin-10c/20c/50c/1`, `note-2/5/10`, `deco-<name>`. Each file is picked up automatically; until it exists the game shows an emoji placeholder. |
| `game.js`, `index.html`, `style.css` | software | Screens and controls. |

Scoring: right first time is 1 point, right after the picture hint is ½. Six points from eight customers passes a stage and opens the next one. Finishing a stage for the first time banks a Star Bank bonus (3 stars), recorded through `stars.js` with the key `bonus:games/hawker-stall/index.html:<mode>-<stage>`. Progress and coins are kept on the device in `localStorage` (`denHawker:<child>`).

Tests: `node --test games/hawker-stall/test/questions.test.mjs`. For each built stage, 500 generated questions are re-worked independently, and 100,000 random-tapping runs that use the game's own controls must pass no stage.
