# Den Island Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the look-and-feel test (`games/den-island-test/`) into the real Den Island at `games/den-island/`: one blocky 3D island where Willis (P1) and Megan (P3) do maths at three places (Robot Path, Hawker Stall, River), earn blocks and build their own house.

**Architecture:**
- The game is plain ES modules on vendored three.js 0.160.0, with no build step.
- Game state (save, level, block counts, the plot, stage results) lives in one pure module that Node can test.
- Each place is one module with a shared shape (`createPlace(ctx)`) that the island loop drives.
- The maths comes from the old games' tested generators (`RobotQ`, `BridgeQ`, `HawkerQ`), loaded as classic scripts. New generators fill the gaps.

**Tech Stack:** three.js 0.160.0 (vendored), ES modules, `node --test` for unit tests, Playwright (pre-installed; `require('playwright')`) for browser checks.

**Spec:** `docs/superpowers/specs/2026-12-08-den-island-design.md`

## Global Constraints

**Platform**
- Static files on GitHub Pages under `games/den-island/`.
- three.js 0.160.0 is vendored, as in the test. No CDN, no build step; use plain ES modules. Nothing may need a network at play time.
- Performance target: smooth on a 2019 iPad. Keep the test's automatic quality step-down and its `?q=low|high` override.
- iPad: thumb-stick, tap-to-walk, drag to look. Laptop: WASD or arrows, click to walk, drag or scroll. Every tap target is at least 44 px. Honour `prefers-reduced-motion`.

**Original style**
- Not a Minecraft copy: no Minecraft textures, creatures, logo, fonts, UI or sounds. Use 16×16 pixel textures drawn in code, a warm Singapore-island palette and Den characters.
- No text inside pictures or textures, except the numbers on answer blocks and the question sign.
- Singapore context, British spelling and MOE terms. Children in examples: Mei, Zack, Arjun, Hana. No real people.
- Chowdie leads. Wala follows Willis and Flamecharge follows Megan; their look comes from `img/crew/`.

**Maths and stages**
- No maths errors: every generated question has one correct keyed answer.
- A wrong answer gets a picture hint and a second try. A stage needs the old games' pass marks via `DenGameCore.score()`: right first time = 1, right after the hint = ½.
- There is no timer pressure. In particular, the robot waits at each gate.
- Prices run from $0.60 to $6, in Singapore coins and notes. There is no $20 note.

**Saving and stars**
- Use the save key `denIsland:<child>`, where `<child>` is the `localStorage` value `denUser` (`willis`, `megan`, `daddy`, `mommy`) or `guest`.
- Willis starts on `p1` and Megan on `p3`. Anyone, guests included, can switch level at a signpost, and switching never deletes saved progress.
- The star key is `bonus:games/den-island/index.html:<place>-stage-<N>`, banked once through `DenGame.bankStars`.

**Tests**
- Tests block `https://script.google.com/**`.

**Commits and PRs**
- Never include model identifiers in commits, PRs or code. Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01Kw1wEm86bZXpPpoZo8FUTd`.
- Each task ends with a PR to `main` and a merge. Use `gh api` REST only.

## Review Focus

1. **A reload in the middle of building**, or with a corrupted or old-format save, must not lose the plot or crash: the save falls back to an empty valid save. Pinned in Task 1 (`loadSave` tests) and Task 2 (the e2e reload).
2. **Rapid or random taps during an answer**, such as walking through two gates at once or tapping while a hint shows, must never score twice or skip the hint. Pinned in Task 3 (`answerOnce` test) and each place's e2e.
3. **A guest or parent** (`daddy`, `mommy`, no `denUser`) must get a level choice and never a broken screen, and must not earn stars when `DenStars` has no such user (`bankStars` already returns null). Pinned in Task 2 (e2e as a guest).
4. **A small phone (390×844) in portrait:** the hotbar, thumb-stick and signpost must not overlap, and every tap target stays at least 44 px. Pinned in Task 2 (e2e at 390×844).
5. **Building outside the plot or above its height**, or removing island blocks, must be refused, with a gentle shake. Pinned in Task 1 (`canPlace` tests).

---

## File structure

```
games/den-island/
  index.html            page shell; classic <script>s for shared + old generators, then module js/main.js
  style.css             HUD, hotbar, thumb-stick, signpost, toasts (from the test's style.css)
  vendor/three.module.min.js, vendor/LICENSE   (moved from den-island-test)
  js/state.js           PURE: save/load, level, counts, plot, stage results (no DOM, no three)
  js/blocks.js          block type list + 16×16 texture painters (from test textures.js)
  js/world.js           voxel island, chunk meshes (from test world.js)
  js/characters.js      Chowdie, Wala, Flamecharge, robot, customers (from test characters.js)
  js/controls.js        thumb-stick, keys, tap-to-walk, camera orbit (split out of test main.js)
  js/hud.js             hotbar (paged), toasts, hint panel, signpost dialog
  js/build.js           build mode on the child's plot
  js/places/robot-path.js, js/places/hawker.js, js/places/river.js
  js/gen/p1-sums.js     NEW generator (classic + require()-able, window.P1SumsQ)
  js/gen/p1-money.js    NEW generator (window.P1MoneyQ)
  js/gen/p3-length.js   NEW generator (window.P3LengthQ)
  js/main.js            loop: wires world, characters, controls, hud, build, places, state
  test/state.test.mjs, test/gen.test.mjs, test/places.test.mjs   (node --test)
  test/e2e.mjs          Playwright: desktop 1280×800, iPad (gen 7) touch, 390×844
```

The new generators follow the old games' pattern: an IIFE that sets `window.<Name>` and `module.exports`. That keeps them usable from Node tests and from classic scripts.

---

### Task 1: Game state module

**Files:**
- Create: `games/den-island/js/state.js`, `games/den-island/test/state.test.mjs`

**Interfaces:**
- Produces, all exported from `js/state.js`:
  - `SAVE_VERSION = 1`
  - `PLOT = { x0, z0, w: 8, d: 8, h: 6 }`, with the plot's grid origin chosen in Task 2 and exported here as constants.
  - `BLOCK_TYPES`: an array of 8 ids, `['brick','glass','roof','plank','stone','lantern','flower','star']`.
  - `childKey(denUser: string|null) -> string`: returns `'denIsland:' + (known ? denUser : 'guest')`.
  - `defaultLevel(denUser) -> 'p1'|'p3'|null`: `willis→'p1'`, `megan→'p3'`, anyone else → `null` (asks).
  - `emptySave(level) -> Save`, where Save is `{version:1, level, counts:{[type]:n}, plot:[[x,y,z,type]...], places:{robot:{passed:[]},hawker:{passed:[]},river:{passed:[]}}}`.
  - `loadSave(storage, denUser) -> Save`. `storage` has `getItem(k)`. A missing, unparsable, wrong-version or wrong-shape save returns `emptySave(defaultLevel(denUser))`.
  - `writeSave(storage, denUser, save) -> void`. It swallows storage errors.
  - `setLevel(save, level) -> Save`. Only the level changes.
  - `award(save, type, n) -> Save`
  - `canPlace(save, x, y, z) -> boolean`: true only inside the PLOT box, at an empty cell, when `counts[type] > 0` is checked by the caller.
  - `place(save, x, y, z, type) -> Save|null`
  - `removeAt(save, x, y, z) -> Save|null`: refunds the block. It returns null for cells outside the plot or cells the child didn't place.
  - `stageResult(place, outcomes) -> {points, passed}`, using `DenGameCore.score` semantics with the pass marks: `robot` uses `RobotQ.result` (3 waves + boss), `river` uses 5 of 6, and `hawker` uses `HawkerQ.PASS`.
  - `markPassed(save, place, stage) -> {save, firstTime: boolean}`
  - `rewardFor(place, stage) -> {type, n: 5}`: the stage bundle. Each place and stage unlocks a fixed type from `BLOCK_TYPES`, cycling.
  - `PER_CORRECT = 1`.
- All functions are pure: they return new objects and never mutate their input.

- [ ] **Step 1: Write the failing tests** in `test/state.test.mjs`. Cover, with exact values:
  - `childKey('willis') === 'denIsland:willis'`, `childKey(null) === 'denIsland:guest'`, `childKey('stranger') === 'denIsland:guest'`.
  - `defaultLevel('willis') === 'p1'`, `defaultLevel('megan') === 'p3'`, `defaultLevel('daddy') === null`.
  - `loadSave` returns `emptySave` for each of: a missing key, `'{bad json'`, `{version:0}`, and `{version:1, plot:'x'}`. A round trip through `writeSave`/`loadSave` returns a deep-equal save. If `getItem` throws, `loadSave` still returns `emptySave`.
  - `canPlace` is true at the plot corner `(x0, y0, z0)` and false at `x0 - 1`, at `x0 + 8`, at height `h`, and on an occupied cell.
  - `place` then `removeAt` leaves the counts unchanged. `removeAt` on an island block (not in `save.plot`) returns null.
  - `setLevel` keeps `counts`, `plot` and `places` deep-equal.
  - `markPassed` reports `firstTime: true` once and then `false` for the same stage.
  - `rewardFor` returns a type in `BLOCK_TYPES` with `n === 5`.

  The plot's `y0` is the ground level the island gives the plot; export it as `PLOT.y0`.
- [ ] **Step 2: Run** `node --test games/den-island/test/state.test.mjs`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `js/state.js` with the exports above. `stageResult` takes the scoring functions as an injected second argument, `{score, robotResult, hawkerPass}`, so the module needs no globals. Pass marks: river 5 of 6 (as in Bridge Builder), and the hawker mark from `HawkerQ.PASS`.
- [ ] **Step 4: Run** the test again. Expected: PASS. Then run the full suite: `node --test games/*/test/*.mjs games/den-island/test/*.mjs games/shared/test/quit-during-delay.test.mjs`. Expected: no failures.
- [ ] **Step 5: Commit** "Den Island: game state module". The PR and merge come together with Task 2; this module ships unused until then.

### Task 2: Island base (hidden page)

**Files:**
- Create: everything under `games/den-island/` in the file structure except `places/` and `gen/`. Move code out of the test's files: `textures.js → blocks.js`, `world.js`, and `characters.js`. Split the test's `main.js` into `controls.js`, `hud.js`, `build.js` and `main.js`.
- Delete: `games/den-island-test/` (the spec says the test page goes once the real one exists).
- Test: `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: `state.js` (Task 1).
- Produces:
  - `js/main.js` exposes `ctx = { THREE, scene, world, player, companion, hud, state: {get save(), commit(save)}, level, rng, toast(msg), showHint(picture), bankStars(place, stage), registerPlace(place) }`.
  - Places are objects `{ id, anchor:{x,z}, radius, enter(), leave(), update(dt, time), onWalkInto?(mesh) }`. `main.js` calls `enter()` when the player comes within `radius` of `anchor` and `leave()` on exit. Only one place is active at a time, and build mode is off while one is active.
  - `hud.showHint(picture, ctx)` draws the hint with `DenGame.drawHint` (from `games/shared/den-games-ui.js`) into a DOM panel. This keeps the old games' picture hints.
  - `window.__den` keeps the test's hooks and adds: `get save()`, `get level()`, `get activePlace()`, `setLevel(l)`, `buildMode(on)`, `placeAt(x,y,z,type)`, `removeAt(x,y,z)`.

- [ ] **Step 1: Write the failing e2e** `test/e2e.mjs`. It serves the repo with `python3 -m http.server`, blocks `https://script.google.com/**`, and checks:
  - Desktop 1280×800, with `denUser=willis` set in localStorage before load:
    - no console errors;
    - `__den.level === 'p1'`;
    - Wala is the companion;
    - `__den.buildMode(true)` followed by `placeAt` inside the plot puts a block there;
    - a reload keeps it (`__den.save.plot.length === 1`).
  - iPad (gen 7) with `denUser=megan`: Flamecharge follows, and the thumb-stick moves the player.
  - Guest, with no `denUser`: the signpost dialog asks P1 or P3. Choosing one sets the level and writes `denIsland:guest`.
  - Corrupted save: `localStorage['denIsland:willis'] = '{bad'` loads with no errors and an empty plot.
  - Placing outside the plot is refused: `placeAt` returns false and a shake class shows.
  - At 390×844, the bounding boxes of the hotbar, thumb-stick and signpost button don't intersect, and each is at least 44 px high.
- [ ] **Step 2: Run** `node games/den-island/test/e2e.mjs`. Expected: FAIL (the page doesn't exist).
- [ ] **Step 3: Build the island base:**
  - Port the test's visuals unchanged where they work. Add the 8 `BLOCK_TYPES` textures in `blocks.js`.
  - Add a Flamecharge block character, from `img/crew/flamecharge.webp` colours.
  - The plot is a fenced 8×8 grass area near the start, with a little sign showing a house pictogram.
  - Build mode is a clear toggle button (hammer pictogram) next to the hotbar. Taps place a block only in build mode; otherwise taps walk.
  - The hotbar shows 5 types at a time, each with its count. Page arrows show when more than 5 types are owned.
  - Keep the signpost near the start for switching level.
  - Keep the test's 6 + 7 sample block, now earning 1 `star` block via `award`, and adapted to the level: P1 asks a sum within 20 from `P1SumsQ` once Task 3 exists. Until then it keeps the test's sums within 20.
- [ ] **Step 4: Run** the e2e. Expected: all checks pass. Also run the node suite from Task 1 Step 4. Then look at screenshots saved to `games/den-island/test/shots/` (desktop, iPad, phone) and fix anything that looks off.
- [ ] **Step 5: Commit** "Den Island: island base, plot and saving", then PR and merge Tasks 1–2 together. The page stays unlinked from the hub.

### Task 3: Robot Path place, P1 sums, and the hub card

**Files:**
- Create: `games/den-island/js/gen/p1-sums.js`, `games/den-island/js/places/robot-path.js`, `games/den-island/test/gen.test.mjs`, `games/den-island/test/places.test.mjs`
- Modify:
  - `games/den-island/index.html`: add classic scripts `../robot-rush/questions.js` and `js/gen/p1-sums.js`.
  - `index.html`, Games panel: add a "Den Island" card in both the P1 and P3 games sections.
  - `docs/curriculum/levels.json`: one entry, `{ "path": "games/den-island/index.html", "level": "p1", "subject": "games", "title": "Den Island", "status": "live", "kind": "page" }`, plus the matching P3 entry if the manifest allows one path per level. Otherwise put the card in both sections and record which way you went in the report.
  - `test/e2e.mjs`.

**Interfaces:**
- Consumes: the `ctx` and place shape from Task 2, and `RobotQ.round(stage, rng)`, `RobotQ.check`, `RobotQ.hint` and `RobotQ.result` from `games/robot-rush/questions.js`.
- Produces:
  - `window.P1SumsQ = { STAGES, round(stage, rng) -> {waves:[[q…]x3], boss:q}, check(q, r), hint(q, r) -> {key, picture}, result(outcomes) }`. It has the same shape as `RobotQ`, so robot-path.js treats both alike.
  - Stages: 1 = add and subtract within 10 (number bonds), 2 = within 20 (make ten), 3 = within 100 without regrouping, 4 = within 100 with regrouping. All follow `docs/curriculum/sources.md` P1 wording.
  - Hint pictures use the existing `drawHint` types: `tenframe`, `numberline` and `tens`.
  - `places/robot-path.js` exports `createRobotPath(ctx)` and `answerOnce(gate, state) -> boolean`. `answerOnce` is pure: it returns false if the gate's question is already answered or a hint is showing.

- [ ] **Step 1: Write the failing tests.**
  - `gen.test.mjs`: for every P1Sums stage, 500 generated questions each have `check(q, q.answer) === true`. Answers lie in range (0–20 for stages 1–2, 0–100 for stages 3–4). Subtraction results are never negative. Stage 3 never needs regrouping, and stage 4 always does. No question repeats its previous prompt.
  - `places.test.mjs`:
    - `answerOnce` returns true once, then false for the same gate, and false while `state.hintShowing`.
    - Over 200 seeded rounds, choosing a random gate each time never passes a stage (expected pass rate under 1%). Use `RobotQ.result` and `P1SumsQ.result`.
- [ ] **Step 2: Run** `node --test games/den-island/test/gen.test.mjs games/den-island/test/places.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `p1-sums.js`, then `robot-path.js`:
  - The robot rolls along the track. Before each question it stops at a row of 3 answer gates (number blocks). The child walks Chowdie into a gate.
  - Right: the robot carries on, and `award(save, 'stone', 1)`.
  - Wrong: the gate shakes, the hint shows, the robot waits, and the second try counts ½.
  - Waves come from `round()`. The boss is a bigger robot with a two-step question.
  - On stage end, use `stageResult` and `markPassed`. On a first pass, award `rewardFor('robot', stage)` and `ctx.bankStars('robot', stage)`.
  - P1 uses `P1SumsQ` stages 1–4. P3 uses `RobotQ` stages 3–5, labelled as stages 1–3.
- [ ] **Step 4: Run** the node tests (PASS), the e2e with new checks, and the full node suite. New e2e checks: as Willis, enter the Robot Path, answer a full stage correctly through `__den` hooks, and confirm that `save.places.robot.passed` includes 1 and that the star bonus key exists in DenStars storage. As Megan, the first gate's question is a times-table fact.
- [ ] **Step 5: Run** `python3 tools/den-levels.py` and `node tools/den-check.js --hub`. Expected: 5 checks, 0 failures.
- [ ] **Step 6: Commit** "Den Island: Robot Path and hub card", then PR and merge.

### Task 4: Hawker Stall place and P1 money

**Files:**
- Create: `games/den-island/js/gen/p1-money.js`, `games/den-island/js/places/hawker.js`
- Modify: `games/den-island/index.html` (scripts `../hawker-stall/questions.js` and `js/gen/p1-money.js`), `test/gen.test.mjs`, `test/places.test.mjs`, `test/e2e.mjs`

**Interfaces:**
- Consumes: `HawkerQ.round(modeId, stage, rng)`, `HawkerQ.check`, `HawkerQ.hint`, `HawkerQ.PASS` and `HawkerQ.DISHES` (P3 mode, as in `games/hawker-stall/`).
- Produces:
  - `window.P1MoneyQ = { STAGES, round(stage, rng) -> q[], check(q, r), hint(q, r), PASS }`.
  - Stage 1: name the coin or note (5¢, 10¢, 20¢, 50¢, $1, $2, $5, $10).
  - Stage 2: pay an exact amount under $10 with the fewest coins and notes allowed. Any correct combination is accepted.
  - All values follow `maths/p1-deck15.html` and sources.md. `r` is an array of denominations in cents, and `check` accepts any multiset that sums to the price.
  - `places/hawker.js` exports `createHawker(ctx)`.

- [ ] **Step 1: Write the failing tests.**
  - `gen.test.mjs`: 500 P1Money questions per stage, each with at least one correct response, and `check` accepting two different valid combinations for the same price. No $20 note ever appears.
  - `places.test.mjs`: random money drops never pass a stage over 200 seeded rounds (pass rate under 1%).
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Block customers (original designs, no real people) queue at the stall and order a dish shown as a pictogram.
  - The child walks to coin and note blocks on a tray and drops them on the counter. A running total shows as numbers.
  - For P3, use the `HawkerQ` P3 mode; the change-giving types follow it. For P1, use `P1MoneyQ`.
  - Score, reward, stars and hints work the same way as in the Robot Path. The block awarded per correct answer is `'plank'`.
- [ ] **Step 4: Run** the node tests, then the e2e. New e2e check: as Willis, pay one exact amount and see it scored. As Megan, give change once.
- [ ] **Step 5: Hub.** Move the old Hawker Stall card into the P2 archive section (`<details class="level-archive">`). Run `python3 tools/den-levels.py` and `node tools/den-check.js --hub`. Expected: 0 failures.
- [ ] **Step 6: Commit** "Den Island: Hawker Stall", then PR and merge.

### Task 5: River place and P3 length

**Files:**
- Create: `games/den-island/js/gen/p3-length.js`, `games/den-island/js/places/river.js`
- Modify: `games/den-island/index.html` (scripts `../bridge-builder/questions.js` and `js/gen/p3-length.js`), the tests, `index.html`

**Interfaces:**
- Consumes: `BridgeQ.round(river, rng)`, `BridgeQ.check`, `BridgeQ.hint`, `BridgeQ.PASS` and `BridgeQ.RIVERS`.
- Produces:
  - `window.P3LengthQ = { STAGES, round(stage, rng) -> q[6], check(q, r), hint(q, r), PASS: 5 }`.
  - Stage 1: read a block ruler in m and cm.
  - Stage 2: convert compound units (m and cm ↔ cm).
  - Stage 3: add and subtract lengths in m and cm to fill a gap.
  - Every item must match sources.md P3 measurement wording. If sources.md doesn't list compound units at P3, drop stage 2 and record it in the report.
  - `places/river.js` exports `createRiver(ctx)`.

- [ ] **Step 1: Write the failing tests.** 500 questions per P3Length stage, all with a correct keyed answer and every cm value a whole number from 1 to 99 in m-and-cm form. Random plank choices never pass a stage over 200 seeded rounds.
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The river has a gap. The child measures it with a block ruler that lies across it, then picks planks from a pile and places them to cross.
  - P1 uses `BridgeQ` rivers 1–5 (number bonds, then cm). P3 uses `P3LengthQ`.
  - Walking across the finished bridge ends the gap.
  - Scoring and rewards work as in the earlier places. The block awarded per correct answer is `'brick'`.
- [ ] **Step 4: Run** the node tests and the e2e. New e2e check: as Willis, finish one gap. As Megan, answer one m-and-cm question.
- [ ] **Step 5: Hub.** Move the old Robot Rush and Bridge Builder cards into the P2 archive section, since all three places are now live. Run den-levels and the hub check. Expected: 0 failures.
- [ ] **Step 6: Commit** "Den Island: River", then PR and merge.
