# Wala's Bridge Builder (Willis, P1)

A maths game for the Den (design: `docs/superpowers/specs/2026-12-08-den-maths-games-design.md`). Plain HTML/JS, no libraries, no network needed to play. Built on the shared kit in `../shared/`.

| File | Owner | What it holds |
|---|---|---|
| `questions.js` | software | Pure generators, checks and hints for the 5 rivers (rules table at the top, ported from the story team's `content.json`). |
| `content.json`, `CONTENT.md`, `tools/` | story | Wala's and Chowdie's lines, hint lines, and the rules with worked examples. |
| `content.js` | generated | `node games/shared/tools/content-js.mjs games/bridge-builder BRIDGE_CONTENT` after `content.json` changes. |
| `ART.md`, `art/` | artwork | `river-1`…`river-5`, `plank`, `splash` (.webp). Each is used as soon as its file loads; until then the river and planks are drawn in code. Wala is the Den's crew picture (`img/crew/wala.webp`), posed in code: a walking bob, a wobble on a wrong plank and a cheer hop with a sparkle (held still when the device asks for reduced motion). |
| `game.js`, `index.html`, `style.css` | software | The game screens. |

**Rivers** (6 gaps each): 1 number bonds to 10 · 2 number bonds to 20 · 3 add three planks, fill a gap with three planks, equal planks · 4 measuring: two warm-up gaps in paper clips, blocks or pencils, then four with a cm ruler (MOE 2021 P1) · 5 tens and ones to 100.

**Answering:** tap planks in the tray (tap again to put one back) and Build; type a number on the pad; or add ten-planks and one-planks to a pile. No timer, no losing: a wrong answer falls in with a splash, Wala wobbles, a picture hint shows (ten-frame, jump to 10, make 10 first, running totals, numbered units or cm, tens then ones), and Willis tries again. After a second miss Wala shows how.

**Trays:** 8 planks for a pair and 7 for three, with exactly one set that works (agreed with the story team, whose content.json now uses the same rule). With 5 planks random tapping crossed a river about once in 10,000 tries; with 8, about once in a million.

**Passing:** right first time is 1 point, after the hint ½. A river is crossed with 5 points from its 6 gaps. The first crossing banks a 3-star Den bonus (key `bonus:games/bridge-builder/index.html:river-<n>`). Progress is kept on the device (`denBridge:<child>`).

**Tests:** `node --test games/bridge-builder/test/questions.test.mjs`
- the story team's 45 worked P1 examples pass our checks (their trays also hold exactly one working set);
- 500 gaps per river are re-worked a second way (searching the tray by hand, counting on, repeated addition, counting units or cm spaces, tens and ones as digits);
- wording matches the story team's templates; trays hold exactly one working set; hint pictures add up;
- 100,000 random-tapping runs per river cross nothing.

Adding `?test` to the address exposes the current gap to browser tests (`window.BridgeTest`); nothing else changes.
