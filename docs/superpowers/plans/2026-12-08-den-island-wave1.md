# Den Island 2, Wave 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wave 1 of Den Island 2. It adds:
- the hero swap, with Chowdie following;
- a 96×96 map with distance culling;
- a village with villagers;
- coins, with selling and buying;
- the guided house build;
- the three locks (bridge, gate, hard rock).

v1 saves load with nothing lost.

**Architecture:**
- The home island keeps its exact coordinates. All three places hard-code world positions, so the map grows east and south around it.
- The new rules live in pure modules that Node can test:
  - `state.js`: save v2;
  - `layout.js`: map constants;
  - `sites.js`: ghost builds;
  - `economy.js`: prices and payments.
- The browser modules turn those rules into meshes, taps and DOM panels:
  - `ghost.js`
  - `village.js`
  - `market.js`
- Every action is a direct tap. Walking near anything only shows a speech line. The one walk-on trigger is the lookout chest, and it uses the Hawker's stop-to-drop `dwellStep`.

**Tech Stack:** three.js 0.160.0 (vendored), ES modules with no build step, `node --test`, and Playwright (`require('playwright')`).

**Spec:** `docs/superpowers/specs/2026-12-08-den-island-village-design.md`: sections "Wave 1", "Save format" and "Settled after the builder check".

## Global Constraints

**Platform**
- Static GitHub Pages. three.js 0.160.0 is vendored. Plain ES modules, no build step.
- Works on iPad (touch) and on a laptop (keys and mouse). Every tap target is at least 44 px. The phone layout at 390×844 works.

**Frame rate**
- The e2e records Den Island 1's draw calls and triangles at the start view as a baseline.
- Wave 1 must stay within 1.3× of that baseline at the start view and in the village, using distance culling.
- The automatic quality step-down stays, and so does `?q=low|high`.

**Saving**
- The save key stays `denIsland:<child>`.
- `SAVE_VERSION` becomes 2. A version 1 save must load into version 2 with nothing lost: keep `level`, `counts`, `plot` and `places`.
- Plot blocks are stored relative to the plot origin.
- Hero and level are independent. The hero is chosen once and saved.

**Stars**
- Guests earn no DenStars; parents may.
- Wave 1 adds no new star keys. Coins, the house and the locks bank nothing.
- Stage storage is unchanged: P3 stages are stored with the per-place `P3_BASE` and copied through migration exactly as stored.

**Wording**
- MOE wording rules for anything the child reads:
  - one "=" per line;
  - more/fewer for groups, greater/smaller for numbers;
  - no rounding or ≈ at P1–P3;
  - hints never give the answer.
- Prices are in dollars and cents at the child's level:
  - Willis (P1): whole dollars, or cents under $1. Written the P1 way through `P1MoneyQ.say`: 65¢, $3, $1 and 65¢.
  - Megan (P3): $x.yz.

**Economy**
- Coins are not earned directly from questions. They come from selling blocks, repairing houses and the lookout chest.
- The shop sells glass, roof, lantern, flower, and house blueprints after the first.
- Pickaxes, swords, staffs and potions show as "coming soon" on a sign and are not for sale.
- A wrong payment shows a hint and lets the child try again or cancel. Nothing is lost.

**Art and style**
- No Minecraft names, textures, mobs, items or sounds. Our own blocky style.
- No text inside textures, except the numbers on answer blocks and the question sign. Ghost cells show their block's texture, not its name.
- No real person's face. Characters come from `img/crew/`: Mommy is the elephant, plus Flame. The new villagers are original animals.
- The hero is cosmetic and unlocks nothing. Chowdie's hints and "where to get this block" lines are free and unlimited.

**Den Island 1 review lessons** (each one applies to every task)
- Walking past an object never acts on it. Actions are direct taps, or the stop-to-drop dwell rule (`dwellStep`, `DWELL = {speed: 0.6, time: 0.3}`), proven with 60 fps walk simulations at 4.3 u/s.
- Every interactive piece is visible and readable on desktop 1280×800, iPad (gen 7) and phone 390×844, with an e2e projection check that also tests occlusion (`__den.seen`).
- Exactly one right answer per question. For Willis paying, that is one right amount: any pieces that add up to it.
- `leave()` resets everything. Closing a villager's panel or walking away clears all pay and trade state.
- Keep the e2e fast with `?q=low`, `__den.teleport`, the `speed` act hooks and `__den` state hooks. Use generous waits (60 s) on real walks and Robot Path steps.

**Before every commit**
- The node suite passes: `node --test games/*/test/*.mjs games/den-island/test/*.mjs games/shared/test/quit-during-delay.test.mjs`.
- The e2e passes: `node games/den-island/test/e2e.mjs`.
- The hub check passes: `python3 tools/den-levels.py && node tools/den-check.js --hub`, with 5 checks and 0 failures.
- The e2e blocks `https://script.google.com/**`.
- No model identifiers in code, commits or PRs.
- Every commit ends with:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01Kw1wEm86bZXpPpoZo8FUTd
  ```
- Commit after each task. After Task 8, open one PR to `main` with `gh api` REST.

## Review Focus

1. **Selling blocks the house still needs, or buying without enough coins.** The trader's default amount is the spare count. Coins never go negative, and a buy that costs too much is refused with a gentle line. Pinned in Task 6 (`spareOf`, `sell`) and Task 7 (`buy` refused, the disabled item in the e2e).
2. **Walking away, reloading or switching level halfway through paying or selling.** Nothing is charged twice or lost, and the panel reopens clean. Pinned in Task 6 (the e2e walk-away mid-count) and Task 7 (walk-away, reload and level switch mid-payment).
3. **An old Den Island 1 plot with blocks where the ghost house goes, or a half-corrupt v2 save.**
   - The salvage works per field.
   - Clashing blocks show red and can be taken back.
   - Out-of-range filled indexes are ignored.
   - Pinned in Task 1 (salvage tests) and Task 4 (`clashes` test and the clash e2e).
4. **Tapping a ghost cell from far away, through a wall, with the wrong block or with nothing selected.** The child gets a gentle refusal and nothing is spent. Pinned in Task 4 (`whyNot` tests and the e2e) and Task 5 (bridge reach).
5. **A phone in portrait with the talk, trade or shop panel open.** The panel does not cover the hotbar or stick, stays inside 390×844, and every button is at least 44 px. Pinned in Tasks 5, 6 and 7 (phone e2e).

---

## File structure

```
games/den-island/js/
  state.js       MODIFY  save v2: hero, coins, inventory, house, village, unlocks; plot stored plot-relative; migrate v1
  layout.js      CREATE  PURE map constants: HOME, N, landmarks, bridge/repair/gate/boulder/chest cells, villager spots
  world.js       MODIFY  N = 96; home pass bit-identical; addMainland(); floorAt() moved here; chunkVisible(); per-chunk decor
  sites.js       CREATE  PURE ghost builds: blueprints, site cells, fill, needs, clashes, Chowdie's lines, gate/chest/repair rewards
  economy.js     CREATE  PURE money: moneyText, sell prices and lines, shop stock, pay questions, checks and hints, buy
  ghost.js       CREATE  browser: translucent ghost cells per site (instanced), clash markers, ghost raycast
  village.js     CREATE  browser: villagers, wandering, talk lines and actions, the gate, the chest, the boulder sign
  market.js      CREATE  browser DOM: the trade panel and the shop panel (P1 coin tray, P3 change pad)
  characters.js  MODIFY  makeMommy (elephant), makeFlame, makeVillager(look) + VILLAGER_LOOKS
  blocks.js      MODIFY  textures: hardRock, gate, hedge; pictograms: pickaxe, sword, staff, potion
  build.js       MODIFY  house ghost cells: fill or refuse; plot cells via plotCells()
  hud.js         MODIFY  hero dialog, coins pill, checklist panel, talk panel
  main.js        MODIFY  hero rig is the player, Chowdie follows; culling; perf hook; ghost/village/market wiring
  places/hawker.js MODIFY lift drawPiece to a module export (no behaviour change)
games/den-island/index.html, style.css   MODIFY  the new DOM: #heroDialog #coins #checkBtn #checklist #talk #tradePanel #shopPanel
games/den-island/test/
  state.test.mjs MODIFY   world.test.mjs CREATE   sites.test.mjs CREATE   village.test.mjs CREATE   economy.test.mjs CREATE
  perf-baseline.json CREATE (recorded once, Task 3 Step 1)   e2e.mjs MODIFY
```

## House pacing (spec settled point 4: the arithmetic)

**A session.** A normal play session is about 25 minutes, with one stage attempt at each place and about 85% of answers right.

| Place | Questions a stage | Pays | Per session |
|---|---|---|---|
| Robot Path | 21 | 1 stone | about 18 stone |
| Hawker Stall | 8 | 1 plank | about 7 plank |
| River | 6 | 1 brick | about 5 brick |

First-pass stage rewards (5 blocks) and the sample question's star blocks are a bonus on top, so they are left out of the arithmetic.

**What the blocks are needed for:**

| Need | stone | plank | brick | glass | roof |
|---|---|---|---|---|---|
| Bridge (first goal) | | 6 | | | |
| Gate (Pebble) | 10 | | | | |
| Repairs (Mango 3+1, Toffee 3+1) | 6 | 2 | | | |
| Cottage (54 cells) | 11 | 15 | 9 | 4 | 15 |
| **Total** | **27** | **23** | **9** | **4** (2 packs) | **15** (3 packs) |

**Sessions to finish:** planks set the pace, at 23 ÷ 7 = 3.3 sessions. Bricks take 9 ÷ 5 = 1.8 sessions, and stone takes 27 ÷ 18 = 1.5 sessions. That gives **3 to 4 sessions**, the target.

**Coins earned over three sessions:**
- Spare stone: 54 − 27 = 27, sold at 10¢ each (both levels) = $2.70.
- The lookout chest: $2.00.
- Two repairs at $1.00 each: $2.00.
- Total: about $6.70.

**Coins needed:**

| Level | Roof (3 packs) | Glass (2 packs) | Total |
|---|---|---|---|
| P1 | 3 × $1 | 2 × 50¢ | $4 |
| P3 | 3 × $1.25 | 2 × $0.65 | $5.05 |

About $1.65 to $2.70 is left over for lanterns, flowers, or towards the Tall House plan ($3 for P1, $3.50 for P3).

**The second house.** The Tall House (74 cells) needs 13 stone, 23 brick, 12 plank, 6 glass and 20 roof. Bricks set the pace at 23 ÷ 5, about 4.6 sessions. That is a bigger goal, and there are no gates in the way.

Children with Den Island 1 stockpiles go faster. That is fine: the target is that a normal session always moves something forward.

---

### Task 1: Save version 2 and migration

**Files:**
- Modify: `games/den-island/js/state.js`, `games/den-island/js/main.js`, `games/den-island/js/build.js`
- Test: `games/den-island/test/state.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Produces, from `state.js`:
  - `SAVE_VERSION = 2`
  - `HEROES = ['wala', 'flamecharge']`
  - `defaultHero(denUser)`: `willis → 'wala'`, `megan → 'flamecharge'`, anyone else → `null`.
  - `emptySave(level, hero = null) -> Save`. A v2 Save is:
    ```
    { version: 2, level, hero, coins: 0,
      counts, plot: [[dx,dy,dz,type]], places,
      inventory: { tools: [], potions: [] },
      house: { current: 'cottage', owned: ['cottage'], filled: { cottage: [] }, done: [] },
      village: { repairs: { mango: [], toffee: [] }, thanked: [] },
      unlocks: { bridge: [], gate: false, chest: false } }
    ```
    `coins` are integer cents. Plot entries are relative to `(PLOT.x0, PLOT.y0, PLOT.z0)`. `PLOT` itself is unchanged.
  - `migrate(v1) -> Save|null`: converts the plot from absolute to relative and adds the defaults.
  - `loadSave(storage, denUser)`: accepts v1 (through `migrate`, then salvage) or v2 (salvage per field). Anything else gives `emptySave(defaultLevel(denUser), defaultHero(denUser))`.
  - `plotCells(save) -> [[x,y,z,type]]` in world coordinates.
  - `setHero(save, hero) -> Save`: sets the hero only while `save.hero === null` and `hero` is in `HEROES`. Otherwise it returns an unchanged clone.
  - `addCoins(save, cents) -> Save`: ignores anything that isn't a positive integer.
  - `spendCoins(save, cents) -> Save|null`: null when the save has too few coins.
  - `spend(save, type, n) -> Save|null`: null when `counts[type] < n`.
  - `canPlace`, `place` and `removeAt` keep their world-coordinate signatures but store plot-relative.
  - `clone` deep-copies every v2 field.

- [ ] **Step 1: Write the failing tests** in `state.test.mjs`. Update the existing tests that compare `plot` entries to the relative form. Add:
```js
const V1 = { version: 1, level: 'p3', counts: { brick: 3, glass: 0, roof: 0, plank: 2, stone: 7, lantern: 0, flower: 0, star: 1 },
  plot: [[21, 6, 30, 'brick'], [99, 6, 30, 'brick']], places: { robot: { passed: [1, 5] }, hawker: { passed: [8] }, river: { passed: [6] } } };
test('v1 migrates to v2 with nothing lost', () => {
  const s = S.loadSave(store({ 'denIsland:megan': JSON.stringify(V1) }), 'megan');
  assert.equal(s.version, 2); assert.equal(s.level, 'p3'); assert.equal(s.hero, 'flamecharge'); assert.equal(s.coins, 0);
  assert.deepEqual(s.counts, V1.counts); assert.deepEqual(s.places, V1.places);          // P3 stages stay as stored (P3_BASE)
  assert.deepEqual(s.plot, [[1, 0, 1, 'brick']]); assert.deepEqual(S.plotCells(s), [[21, 6, 30, 'brick']]);
  assert.deepEqual(s.inventory, { tools: [], potions: [] });
  assert.deepEqual(s.house, { current: 'cottage', owned: ['cottage'], filled: { cottage: [] }, done: [] });
  assert.deepEqual(s.unlocks, { bridge: [], gate: false, chest: false });
});
test('a parent or guest migrates with hero null', () => assert.equal(S.loadSave(store({ 'denIsland:daddy': JSON.stringify({ ...V1, level: 'p1' }) }), 'daddy').hero, null));
test('v2 salvage per field', () => {
  const bad = { ...S.emptySave('p1', 'wala'), coins: -5, hero: 'dragon', unlocks: { bridge: [2, 2, -1, 'x'], gate: 'yes', chest: 1 },
    house: { current: 'tall', owned: ['cottage'], filled: { cottage: [3, 3, 'a'] }, done: [] } };
  const s = S.loadSave(store({ 'denIsland:willis': JSON.stringify(bad) }), 'willis');
  assert.equal(s.coins, 0); assert.equal(s.hero, 'wala'); assert.deepEqual(s.unlocks, { bridge: [2], gate: false, chest: false });
  assert.equal(s.house.current, 'cottage');                    // current must be owned
  assert.deepEqual(s.house.filled.cottage, [3]);
});
test('round trip v2', () => {
  // s = setHero(addCoins(place(award(emptySave('p1'), 'brick', 1), 21, 6, 30, 'brick'), 40), 'wala');
  // writeSave(st, 'willis', s); assert.deepEqual(loadSave(st, 'willis'), s)
});
test('setHero once', () => {
  const a = S.setHero(S.emptySave('p1'), 'flamecharge'); assert.equal(a.hero, 'flamecharge');
  assert.equal(S.setHero(a, 'wala').hero, 'flamecharge'); assert.equal(S.setHero(S.emptySave('p1'), 'x').hero, null);
  assert.equal(S.setLevel(a, 'p3').hero, 'flamecharge');      // hero and level are independent
});
test('coins and spend', () => {
  const s = S.addCoins(S.emptySave('p1'), 150); assert.equal(s.coins, 150);
  assert.equal(S.spendCoins(s, 151), null); assert.equal(S.spendCoins(s, 150).coins, 0);
  assert.equal(S.addCoins(s, 1.5).coins, 150); assert.equal(S.addCoins(s, -3).coins, 150);
  assert.equal(S.spend(S.award(s, 'stone', 3), 'stone', 4), null); assert.equal(S.spend(S.award(s, 'stone', 3), 'stone', 3).counts.stone, 0);
});
test('a version 3 save or a non-object gives a fresh save', () => { /* version: 3, [], 'x' → emptySave(defaultLevel, defaultHero) */ });
```
- [ ] **Step 2: Run** `node --test games/den-island/test/state.test.mjs`. Expected: FAIL (`migrate`, `plotCells`, `setHero` are not defined).
- [ ] **Step 3: Implement** the Task 1 interfaces in `state.js`:
  - Salvage drops any v1 plot cell that is outside `PLOT` before the relative conversion, as it does today.
  - `house.filled.*`, `village.repairs.*` and `unlocks.bridge` keep only unique integers ≥ 0. Task 4 ignores indexes past a site's length.
  - Change `main.js` and `build.applySave` to read the plot through `plotCells(save)`.
- [ ] **Step 4: Run** the state test (PASS), then the node suite and the e2e. The e2e's `fullSave` fixtures are v1, so they now prove migration end to end. Add one e2e check: after loading the v1 fixture with a plot cell, `__den.save.version === 2` and the cell is in the world.
- [ ] **Step 5: Commit** "Den Island 2: save version 2 and v1 migration".

### Task 2: The hero is the player, and Chowdie follows

**Files:**
- Modify: `games/den-island/js/main.js`, `games/den-island/js/hud.js`, `games/den-island/index.html`, `games/den-island/style.css`
- Test: `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: `HEROES`, `defaultHero`, `setHero` (Task 1).
- Produces:
  - `ctx.hero = { name: 'wala'|'flamecharge', rig }`
  - `ctx.companion = { name: 'chowdie', state: compS, rig: chowdie }`
  - `hud.openHero()` opens `#heroDialog`, which has two buttons: `[data-hero="wala"]` and `[data-hero="flamecharge"]`, each showing `img/crew/<hero>.webp`. There is no close button.
  - `hud` emits `'hero'` with the choice.
  - `__den.hero`, `__den.chooseHero(h)`. `__den.companion` now returns `'chowdie'`.

- [ ] **Step 1: Write the failing e2e checks.** Replace the old companion checks:
  - **Willis (desktop):** `__den.hero === 'wala'` and `__den.companion === 'chowdie'`. No hero dialog shows.
  - **Megan (iPad):** `__den.hero === 'flamecharge'`. After the thumb-stick walk, the Chowdie gap is under 3.5.
  - **Guest:** the level dialog shows first. After choosing a level, `#heroDialog` is visible with two buttons, each at least 44 px. Choosing Flamecharge writes `hero: 'flamecharge'` to `denIsland:guest`. After a reload, there is no hero dialog and `__den.hero === 'flamecharge'`.
  - **daddy:** same flow as the guest. Then `__den.setLevel('p3')` keeps `hero`.
  - **Phone 390×844 (guest):** the hero dialog fits on screen and does not overlap the hotbar.
- [ ] **Step 2: Run** `node games/den-island/test/e2e.mjs`. Expected: FAIL (`__den.hero` is undefined).
- [ ] **Step 3: Implement.**
  - In `main.js`, the player's rig is `save.hero === 'flamecharge' ? makeFlamecharge() : makeWala()`, sitting at `player` with the larger blob.
  - `makeChowdie()` sits at `compS` and follows the crumbs, using today's `updateCompanion`.
  - When `save.hero` is null, the hero dialog opens after the level dialog closes, or at once if the level is already set.
  - Choosing a hero rebuilds the player rig.
  - `build`'s `occupied` uses the same two states as before.
- [ ] **Step 4: Run** the e2e and the node suite. Expected: PASS. Look at `shots/` for the hero at the start view on all three sizes.
- [ ] **Step 5: Commit** "Den Island 2: the hero walks, Chowdie follows".

### Task 3: The larger map, culling, and the perf baseline

**Files:**
- Create: `games/den-island/js/layout.js`, `games/den-island/test/world.test.mjs`, `games/den-island/test/perf-baseline.json`
- Modify: `games/den-island/js/world.js`, `games/den-island/js/main.js`, `games/den-island/js/blocks.js`
- Test: `games/den-island/test/e2e.mjs`

**Interfaces:**
- Produces, from `layout.js` (pure; these are first values, and the builder may tune them, but tests read the constants):
  - `N = 96`, `HOME = 48`. The home island loops stay inside `HOME`.
  - `BRIDGE = { cells: [[24,5,44],[25,5,44],[24,5,45],[25,5,45],[24,5,46],[25,5,46]], type: 'plank' }`. These span a 3-cell strait between the home south bank, just south of the start (a plank stub at z 43, top y 6), and the southern mainland (z 47 onwards, top y 6). It is kept well away from every place's radius: the Robot Path (radius 7.5 at about (36, 35)) would otherwise start whenever a child walked to the bridge.
  - `VILLAGE = { x: 26, z: 62 }`
  - `GATE = { cells: [[x,y,z]…], stone: 10 }`: 3 wide and 2 high, in a hedge ring around the garden lookout.
  - `LOOKOUT = { x: 12, z: 80 }`, `CHEST = { x: 12.5, z: 80.5 }`
  - `BOULDER = { cells: [...], sign: {x, z} }`, at the mine mouth near `{ x: 58, z: 66 }`
  - `MINE_INSIDE = { x: 64, z: 72 }`: unreachable in wave 1.
  - `REPAIRS = { mango: [[x,y,z,type]…], toffee: [...] }`: each 3 stone and 1 plank.
  - `VILLAGERS = [{ id, name, role, x, z }]` for mommy (shop), flame (trader), pebble (gate), mango (repair), and toffee (repair, wanders).
  - `CULL_FAR = 64`, `FOG = { near: 36, far: 64 }`
- Produces, from `world.js`:
  - `floorAt(world, x, z, feet, blocked?) -> number|null`, moved out of `main.js` with the same rules.
  - `reachable(world, from:{x,z}, to:{x,z}) -> boolean`: a 4-way BFS over `floorAt` (step up ≤ 1).
  - `chunkVisible(cx, cz, camX, camZ, far) -> boolean`: true when the nearest point of the chunk square is within `far`.
  - `B.HARDROCK`, `B.GATE`, `B.HEDGE`
  - `generate()` returns `info` plus `village`, `bridgeSite`, `gate`, `lookout`, `boulder` and `houses`.
- Produces, from `main.js`:
  - `__den.renderInfo -> {calls, triangles}`, read after the last render.
  - `__den.seen(x, y, z) -> {x, y, onScreen, occluded}`. `occluded` means a visible chunk mesh is hit closer than the point's distance − 0.75.
  - `__den.visibleChunks`

- [ ] **Step 1: Record the baselines before changing the world.**
  - Add only `__den.renderInfo` to `main.js`.
  - Add a `perf` block to the e2e:
    - desktop 1280×800, `?q=high`, `denUser=willis`;
    - `__den.setCam(0, 0.6, 13)`, then wait 1500 ms.
  - If `test/perf-baseline.json` is missing, the block writes `{ view: 'start', q: 'high', calls, triangles }`. Run it once, then commit that file with this task.
  - Record the home hash on today's 48 map: a 32-bit `(h * 31 + id) >>> 0` fold of `world.get(x, y, z)` over x 0..47, y 0..27, z 0..42. This box excludes the bridge stub at z 43. Write it into `world.test.mjs` as `HOME_HASH`.
- [ ] **Step 2: Write the failing tests** in `world.test.mjs`:
```js
test('the map is 96 x 96 and the home island is unchanged', () => { assert.equal(N, 96); assert.equal(homeHash(w), HOME_HASH); });
test('the village is cut off until the bridge is built', () => {
  assert.equal(reachable(w, info.start, VILLAGE), false);
  for (const [x, y, z] of BRIDGE.cells) w2.set(x, y, z, B.PLANKS);
  assert.equal(reachable(w2, info.start, VILLAGE), true);
});
test('the gate closes the lookout; the boulder closes the mine', () => {
  // with bridge planks: lookout unreachable; clear GATE.cells → reachable. MINE_INSIDE unreachable with the boulder in place.
});
test('home places and every villager spot stand on land reachable from the start (bridge built)', () => { /* robot, hawker anchors; VILLAGERS */ });
test('the bridge and its home stub are more than radius + 1 from every place anchor', () => { /* robot ~(36,35) r 7.5, hawker (15.5,25.5) r 5.5, river GAP r 7.5 */ });
test('chunkVisible uses the nearest point of the chunk', () => {
  assert.equal(chunkVisible(0, 0, 8, 8, 1), true); assert.equal(chunkVisible(3, 0, 8, 8, 30), false); assert.equal(chunkVisible(1, 0, 8, 8, 9), true);
});
```
- [ ] **Step 3: Run** `node --test games/den-island/test/world.test.mjs`. Expected: FAIL (`N` is 48, and `layout.js` is missing).
- [ ] **Step 4: Implement.**
  - **Home pass.** `generate()` keeps the home pass bit-identical:
    - Each `for x/z < N` loop in the home pass becomes `< HOME`.
    - Trees use `rng(2024)` picks inside `HOME`.
    - The river loop stops at `HOME`.
  - **Mainland.** A new `addMainland(world, hm)` then adds the rest:
    - the mainland east and south of a sea ring around the home island. The village is south, across the strait from the start;
    - the 3-cell strait, with plank stubs on both banks;
    - a flat village square at y 6, with four or five blocky houses. Mango's and Toffee's houses are missing their `REPAIRS` cells. There are also a shop stall and a trader stall;
    - the hedge ring with `GATE` voxels, and the garden lookout (raised, with flowers);
    - the hills, with the `BOULDER` of `HARDROCK` at the mine mouth;
    - plain wild edges, with trees from `rng(2025)`.
  - **Sea floor.** Outside `HOME`, sea columns of height 1 or less get no voxels; the seabed plane shows instead.
  - **Decor.** Built per chunk, so it culls with its chunk.
  - **Culling in `main.js`.**
    - Each frame, a chunk group's `visible = chunkVisible(cx, cz, camera.x, camera.z, CULL_FAR)`.
    - Home props (stall extras, fence, signpost, the quiz) hide by the same distance from their anchor.
    - `scene.fog = Fog(…, FOG.near, FOG.far)`. Because `FOG.far ≤ CULL_FAR`, no chunk visibly pops.
  - **Lighting and planes.** The sun and its shadow camera follow the camera target. The water, shimmer, seabed and clouds recentre on `N / 2`.
  - **Textures.** `blocks.js` gets `hardRock`, `gate` and `hedge` textures.
- [ ] **Step 5: Add the e2e checks.**
  - **Perf, start view:** `calls ≤ 1.3 × baseline.calls` and `triangles ≤ 1.3 × baseline.triangles`.
  - **Perf, village view:** `__den.teleport(VILLAGE.x, VILLAGE.z)` and the same camera. Same limits.
  - **Strait:** from the home bank, `walkTo` the far bank. After 3 s the player is still at z < 44.
  - **Places:** the Robot Path, Hawker and River runs still pass unchanged.
  - **Tuning:** if the perf checks fail, tune `CULL_FAR`, `FOG` and the mainland detail near the strait. Do not raise the 1.3 limit.
- [ ] **Step 6: Run** the world test, the node suite and the e2e. Expected: PASS. Look at the start-view shots on all three sizes: the home island must look as it did.
- [ ] **Step 7: Commit** "Den Island 2: 96×96 map, culling, perf baseline". Include `perf-baseline.json`.

### Task 4: Ghost sites and the guided house build

**Files:**
- Create: `games/den-island/js/sites.js`, `games/den-island/js/ghost.js`, `games/den-island/test/sites.test.mjs`
- Modify: `games/den-island/js/build.js`, `games/den-island/js/hud.js`, `games/den-island/js/main.js`, `games/den-island/index.html`, `games/den-island/style.css`
- Test: `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: `PLOT` and the v2 Save (Task 1); `BRIDGE`, `REPAIRS` and `GATE` (Task 3).
- Produces, from `sites.js` (pure; it imports `state.js` and `layout.js`):
  - `BLUEPRINTS = { cottage, tall }`. Each is `{ id, name, cells: [[dx,dy,dz,type]…] }`, plot-relative:
    - **cottage**: name 'Cottage', footprint dx 0..4 by dz 0..2, door at (2, ·, 2) for dy 0..1.
      - dy0: the ring in stone, except the door (11).
      - dy1: the ring in brick, except the door and windows at (0,1,1) and (4,1,1) (9 brick, 2 glass).
      - dy2: the ring in plank, except windows at (1,2,2) and (3,2,2) (10 plank, 2 glass).
      - dy3: rows dz 0 and dz 2 in roof (10), and row dz 1 in plank (5).
      - dy4: row dz 1 in roof (5).
      - Totals: stone 11, brick 9, plank 15, glass 4, roof 15, which is 54 cells.
    - **tall**: name 'Tall House', footprint dx 3..7 by dz 4..7, door at (5, ·, 7) for dy 0..1.
      - dy0: the ring in stone (13).
      - dy1 and dy2: the ring in brick with 2 glass each (11 + 12 brick, 4 glass).
      - dy3: the ring in plank with 2 glass (12 plank, 2 glass).
      - dy4: the full 5×4 cap in roof (20).
      - Totals: stone 13, brick 23, plank 12, glass 6, roof 20, which is 74 cells.
    - Everything outside these cells stays free building, including both houses' insides.
  - Site ids are `'house'` (that is, `save.house.current`), `'bridge'`, `'repair:mango'` and `'repair:toffee'`.
  - `siteCells(save, siteId) -> [{i, x, y, z, type}]` in world coordinates.
  - `filledOf(save, siteId) -> number[]`, ignoring indexes past the site's length.
  - `siteNeeds(save, siteId) -> {[type]: n}`, `siteDone(save, siteId) -> boolean`.
  - `allNeeds(save) -> {[type]: n}`: the open house, the bridge until it is done, each repair until it is done, and `stone: GATE.stone` until the gate is open.
  - `whyNot(save, siteId, i, type) -> null|'wrong'|'empty'|'filled'|'clash'`
  - `fillCell(save, siteId, i, type) -> Save|null`: spends 1 block and records `i`.
  - `clashes(save) -> [[x,y,z,type]]`: plot blocks sitting on the current house's unfilled cells.
  - `finishHouse(save) -> {save, firstTime}`: pushes `current` to `house.done`.
  - `checklist(save) -> [{type, need, have}]`, in the order stone, brick, plank, glass, roof, for types with `need > 0`.
  - `WHERE` holds this fixed copy:
    ```
    stone: 'Stone comes from the Robot Path.'
    plank: 'Planks come from the Hawker Stall.'
    brick: 'Bricks come from the River.'
    star:  'Star blocks come from the question by your plot.'
    glass: 'Windows are sold at the village shop.'
    roof:  'Roof tiles are sold at the village shop.'
    lantern: 'Lanterns are sold at the village shop.'
    flower:  'Flower bushes are sold at the village shop.'
    ```
  - `chowdieLine(save) -> string`:
    - While the bridge is not done: `` `Let's fix the bridge to the village. It needs ${n} more planks. ${WHERE.plank}` ``.
    - Otherwise, for the first checklist row with `have < need`: `` `Your house needs ${need - have} more ${plural}. ${WHERE[type]}` ``.
    - When the house is done: `'Your house is finished! A bigger house plan is at the village shop.'`
- Produces, from `ghost.js`:
  - `makeGhosts({THREE, scene, mats, texOf}) -> { sync(save), hit(raycaster, preferType) -> {siteId, i}|null, cellsOf(siteId) }`
  - `sync` draws each unfilled cell as a 0.96 box with its block texture at 45% opacity and `depthWrite: false`, plus a red outline on each clash.
  - `hit` returns the nearest ghost cell whose type is `preferType`, or else the nearest ghost cell. It ignores any ghost cell behind the nearest chunk hit, so nothing can be filled through a wall or a hill.
- Produces, from `build.js`: `fill(siteId, i) -> boolean`. It refuses with these lines:
  - wrong: `` `This spot needs a ${BLOCK_NAMES[type]}.` ``
  - empty: `` `You have no ${plural} yet. ${WHERE[type]}` ``
  - clash: `'Take your old block back first.'`
  - too far (bridge or repair cells more than 6 from the player): `'Walk closer first.'`
- `tryPlace` on a house ghost cell goes through `fill`.
- Produces, from `hud.js`: `#checkBtn` (a house pictogram, 44 px) toggles `#checklist`, which opens on its own in build mode. Each row shows an icon, "`need − have` more" and "you have `have`", plus a 44 px "Where?" button that toasts `WHERE[type]`.
- Produces, from `main.js`:
  - a tap on Chowdie's rig toasts `chowdieLine(save)`;
  - `__den.ghosts(siteId) -> [{i, x, y, z, type, filled}]`;
  - `__den.ghostTap(siteId, i)`, which takes the same path as a real tap.

- [ ] **Step 1: Write the failing tests** in `sites.test.mjs`:
```js
test('cottage: 54 cells, the agreed counts, no duplicates, inside the plot, nothing floating', () => {
  assert.deepEqual(countBy(BLUEPRINTS.cottage), { stone: 11, brick: 9, plank: 15, glass: 4, roof: 15 });
  // every cell dx 0..7, dy 0..5, dz 0..7; unique; dy === 0 or the cell below is in the same blueprint
});
test('tall: 74 cells, the agreed counts, and it does not overlap the cottage', () => {
  assert.deepEqual(countBy(BLUEPRINTS.tall), { stone: 13, brick: 23, plank: 12, glass: 6, roof: 20 });
});
test('fillCell: wrong type, no blocks, done cell, and an old plot block are all refused', () => {
  // s = award(emptySave('p1'), 'stone', 1); cell 0 of cottage is stone
  assert.equal(whyNot(s, 'house', 0, 'brick'), 'wrong'); assert.equal(fillCell(s, 'house', 0, 'brick'), null);
  assert.equal(whyNot(emptySave('p1'), 'house', 0, 'stone'), 'empty');
  const f = fillCell(s, 'house', 0, 'stone'); assert.equal(f.counts.stone, 0); assert.deepEqual(filledOf(f, 'house'), [0]);
  assert.equal(whyNot(award(f, 'stone', 1), 'house', 0, 'stone'), 'filled');
  // a v1 plot block at cell 0's world spot → 'clash', and clashes(save) lists it
});
test('needs fall as cells fill; done after the last; finishHouse is first time once', () => {
  // fill all 54 cottage cells from exact counts: siteNeeds goes 54 → 0 by one each fill; siteDone true only after the last;
  // finishHouse → firstTime true and done ['cottage'], again → firstTime false and done unchanged
});
test('allNeeds counts the bridge, the repairs and the gate stone until each is done', () => {
  assert.deepEqual(allNeeds(emptySave('p1')), { stone: 11 + 6 + 10, plank: 15 + 6 + 2, brick: 9, glass: 4, roof: 15 });
});
test('Chowdie names the bridge first, then the first missing house block, never an "="', () => {
  assert.match(chowdieLine(emptySave('p1')), /bridge.*6 more planks.*Hawker Stall/);
  // bridge filled, stone 11 held → names 9 more bricks and the River; house done → the finished line; no line contains "="
});
test('filled indexes past a site are ignored', () => { /* house.filled.cottage [999] → needs unchanged */ });
```
- [ ] **Step 2: Run** `node --test games/den-island/test/sites.test.mjs`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `sites.js`, then `ghost.js`, the `build.js` changes, the checklist and the Chowdie tap. Filled cells of every site are set as voxels on load (`applySave`) and on fill, through `rebuildAround`.
- [ ] **Step 4: Run** `node --test games/den-island/test/sites.test.mjs`. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.** Use Willis, with a v2 fixture holding exactly the cottage's counts:
  - **Visibility.** In build mode, for every unfilled cottage cell, at least one of the yaws 0, π/2, π, 3π/2 gives `__den.seen(...)` with `onScreen && !occluded`, clear of the HUD boxes. Check this on desktop, iPad and phone.
  - **A real click fills a cell.** Select brick, then `page.mouse.click` on a projected brick cell. The cell fills, and `counts.brick` drops by 1.
  - **No filling through walls.** Fill the front-wall stone cells. Then a click on the projected point of a back-wall stone cell, now hidden behind the filled front wall, fills nothing and spends nothing.
  - **A wrong block is refused.** With glass selected, clicking a brick cell gives the line "This spot needs a Brick." and spends nothing.
  - **Old plot clash.** Load a v1 save with a block at cottage cell 0's world spot. A red marker shows. Take mode removes the block and refunds it. Then the cell can be filled.
  - **Checklist.** It shows "6 more" style rows. "Where?" toasts the `WHERE` line. Tapping Chowdie toasts `chowdieLine`.
  - **Finishing.** Filling all 54 cells (through `__den.ghostTap`) gives the celebration toast, and `save.house.done` includes 'cottage'.
  - **Free building.** Placing at plot-relative (6, 0, 1) still works.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 7: Commit** "Den Island 2: guided house build with ghost cells and checklist".

### Task 5: The village, villagers, the bridge and repairs

**Files:**
- Create: `games/den-island/js/village.js`, `games/den-island/js/economy.js` (only `moneyText` in this task), `games/den-island/test/village.test.mjs`
- Modify: `games/den-island/js/characters.js`, `games/den-island/js/sites.js`, `games/den-island/js/hud.js`, `games/den-island/js/main.js`, `games/den-island/index.html`, `games/den-island/style.css`
- Test: `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: `VILLAGERS`, `BRIDGE`, `REPAIRS` (Task 3); `siteDone`, `fillCell`, the ghost `fill` path (Task 4); `addCoins` (Task 1).
- Produces:
  - **`characters.js`:** `makeMommy()` (the elephant, colours from `img/crew/mommy.webp`) and `makeFlame()` (`img/crew/flame.webp`). Also `VILLAGER_LOOKS` for pebble (a tortoise), mango (a parrot) and toffee (a goat), with `makeVillager(look)`. All use the `animateCritter` rig shape, and none cast a shadow.
  - **`sites.js`:** `REPAIR_CENTS = 100`, `finishRepair(save, id) -> {save, firstTime}`. On the first time it adds 100 cents and pushes to `village.thanked`.
  - **`economy.js`:** `moneyText(cents, level)`. For P1 it uses `P1MoneyQ.say`, with 0 shown as `'0¢'`. For P3 it gives `$x.yz`, for example `'$0.65'`, `'$3.00'`, `'$0.00'`.
  - **`village.js` (pure exports):**
    - `TALK_R = 2.5`
    - `talkTarget(px, pz, spots) -> id|null`: the nearest villager within `TALK_R`.
    - `lineFor(id, save, level) -> { name, say, actions: [{ id, label, enabled }] }`. The copy is fixed here:
      - **mommy**: "Hello! Come and see my shop." with the action `shop` "Shop".
      - **flame**: "I buy blocks from the places." with the action `sell` "Sell".
      - **pebble**: before the gate opens, "Bring me 10 stone and I will open the garden gate. You have N." with the action `give` "Give 10 stone", enabled when stone ≥ 10. After: "The garden is open. Go and look!"
      - **mango** and **toffee**: before the repair, "My house has holes! Can you fill them?". After, "Thank you for fixing my house!"
  - **`village.js` (browser):** `createVillage(ctx) -> { update(dt, time), tap(raycaster) -> boolean, act(name, arg), snapshot(), close() }`.
    - Toffee wanders within 3 of her spot.
    - Villagers more than 30 from the camera are hidden.
    - The talk panel shows only while `talkTarget` is set. `close()` runs when it clears and resets any open panel.
  - **`hud.js`:**
    - `setCoins(cents, level)` fills `#coins`, a pill at the top left.
    - `showTalk({ name, say, actions })` and `hideTalk()` drive `#talk`. Action buttons are at least 44 px, and the panel emits `'talkAction'` with the action id.
  - **`__den`:** `coins`, `talk` (as `{id, say, actions}`), `talkAct(id)`, `villagers` (as `[{id, x, y, z}]`), `village` (the snapshot) and `villageAct(name, arg)`.

- [ ] **Step 1: Write the failing tests** in `village.test.mjs`:
```js
test('talkTarget: nearest villager inside 2.5, none outside', () => { /* ... */ });
test('a 60 fps walk through the village at 4.3 u/s past every villager, ghost and the gate changes nothing in the save', () => {
  // step the pure parts each frame (talkTarget, lineFor) and apply nothing without a tap; assert save deep-equal and only talk targets change
});
test('lineFor: pebble needs 10 stone (button disabled at 9, enabled at 10); mango thanks after the repair', () => { /* ... */ });
test('finishRepair pays $1 once', () => { /* firstTime true +100, then false +0 */ });
test('moneyText at both levels', () => {
  assert.equal(moneyText(0, 'p1'), '0¢'); assert.equal(moneyText(65, 'p1'), '65¢'); assert.equal(moneyText(300, 'p1'), '$3'); assert.equal(moneyText(165, 'p1'), '$1 and 65¢');
  assert.equal(moneyText(0, 'p3'), '$0.00'); assert.equal(moneyText(65, 'p3'), '$0.65'); assert.equal(moneyText(300, 'p3'), '$3.00');
});
test('every villager line: one "=" at most, greater/smaller and more/fewer words only', () => { /* ... */ });
```
- [ ] **Step 2: Run** `node --test games/den-island/test/village.test.mjs`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement.**
  - The bridge is a ghost site from Task 4, reached from the home bank. When the bridge is done, Chowdie toasts "The bridge is fixed! The village is across." and a burst plays.
  - When a repair finishes, `finishRepair` runs, the villager hops, and the toast reads "Thank you! Here is $1." (or "$1.00" at P3).
  - The coins pill updates on every `state.commit`.
- [ ] **Step 4: Run** the village test. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.** Use Willis with 8 plank and 6 stone, at `?q=low`.
  - **Before the bridge.** Teleport to the home bank. Every bridge ghost cell is `seen` on screen and not occluded on desktop, iPad and phone. Walking toward the village leaves the player on the home side.
  - **Building the bridge.** Click each bridge ghost with plank selected. After 6 clicks the bridge is done and 2 planks are left.
  - **A real walk across.** Use `walkTo` to the village with a 60 s wait. The player arrives.
  - **Walking past does nothing.** Walk past all five villagers and both repair sites with stone selected. The save is unchanged. `#talk` shows and hides on the way.
  - **A repair.** Fill Mango's 4 cells by clicking: coins become 100, and the pill reads "$1". At P3, a Megan run reads "$1.00".
  - **Visibility.** Villagers and repair ghosts are `seen` and not occluded on all three sizes.
  - **Phone 390×844.** `#talk` does not overlap the hotbar, stick, sign or build buttons, and every button is at least 44 px.
  - **Perf.** Rerun the village-view perf check: still within 1.3×.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 7: Commit** "Den Island 2: village, villagers, bridge and repairs".

### Task 6: Coins from the trader (selling)

**Files:**
- Create: `games/den-island/js/market.js`, `games/den-island/test/economy.test.mjs`
- Modify: `games/den-island/js/economy.js`, `games/den-island/js/village.js`, `games/den-island/index.html`, `games/den-island/style.css`
- Test: `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: `allNeeds` (Task 4), `moneyText` and the `sell` talk action (Task 5), `addCoins` (Task 1).
- Produces, from `economy.js`:
  - `SELLABLE = ['stone', 'plank', 'brick', 'star']`. The trader buys only what the places pay out. Shop-only blocks can't be sold back, so buying and selling never loops.
  - `SELL_PRICE = { p1: { stone: 10, plank: 10, brick: 10, star: 10 }, p3: { stone: 10, plank: 20, brick: 20, star: 50 } }`, in cents.
  - `blockWords(type, n)` gives '1 brick', '6 bricks', '6 stone blocks', '2 planks' or '3 star blocks'.
  - `spareOf(save, type) -> n`: `max(0, counts[type] − allNeeds(save)[type])`.
  - `sellLine(level, type, n)`:
    - P1: `blockWords(type, n)`, then ", ", then `moneyText(each, 'p1')`, then " each". For example "6 bricks, 10¢ each".
    - P3: `` `${blockWords} × ${moneyText(each)} = ${moneyText(total)}` ``, for example "6 bricks × 20¢ = $1.20".
  - `sellSteps(level, type, n) -> string[]`: for P1, the running count `moneyText(each × k, 'p1')` for k = 1..n. For P3, `[]`.
  - `sell(save, level, type, n) -> {save, cents}|null`: null for a type that isn't sellable, for n < 1, for n > counts, or for a non-integer n.
- Produces, from `market.js`:
  - `makeTrade({ hud, getSave, commit, level, iconFor, names })` returns `{ open(), close(), act(name, arg), snapshot() }`.
  - `#tradePanel` lists the sellable types the child owns. Each row has an icon, "You have N (S spare)", a −/+ stepper (44 px, from 0 up to counts, starting at the spare count) and a Sell button.
  - Pressing Sell commits at once, then plays the P1 running count (0.25 s a step; instant with reduced motion, or with `act('speed', 10)`) and ends on "You get 60¢." At P3 it shows the one line.
  - With a spare count of 0, a row says "Keep these for your house." The stepper can still go up.

- [ ] **Step 1: Write the failing tests** in `economy.test.mjs`:
```js
test('sell lines at both levels, one "=" a line', () => {
  assert.equal(sellLine('p1', 'brick', 6), '6 bricks, 10¢ each'); assert.equal(sellLine('p3', 'brick', 6), '6 bricks × 20¢ = $1.20');
  assert.deepEqual(sellSteps('p1', 'brick', 3), ['10¢', '20¢', '30¢']); assert.equal(sellSteps('p1', 'stone', 12).at(-1), '$1 and 20¢');
});
test('spareOf keeps what the bridge, repairs, gate and house still need', () => {
  const s = award(award(emptySave('p1'), 'stone', 30), 'brick', 12);
  assert.equal(spareOf(s, 'stone'), 30 - 27); assert.equal(spareOf(s, 'brick'), 3);
});
test('sell: adds cents, removes blocks; refuses shop blocks, too many, zero, fractions', () => {
  const r = sell(award(emptySave('p3'), 'plank', 5), 'p3', 'plank', 5); assert.equal(r.cents, 100); assert.equal(r.save.coins, 100); assert.equal(r.save.counts.plank, 0);
  for (const bad of [['glass', 1], ['plank', 6], ['plank', 0], ['plank', 1.5]]) assert.equal(sell(award(emptySave('p3'), 'plank', 5), 'p3', ...bad), null);
});
```
- [ ] **Step 2: Run** `node --test games/den-island/test/economy.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** the economy additions and `market.js` `makeTrade`. Wire Flame's `sell` action to `trade.open()`. `village.close()` calls `trade.close()`.
- [ ] **Step 4: Run** the economy test. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.**
  - **Willis.** Use 30 stone and the bridge done, then teleport to Flame.
    - The talk action "Sell" opens `#tradePanel`.
    - The stone row starts at 3, which is 30 − 27.
    - After Sell, the running count ends at "30¢" and the coins pill shows "30¢". A reload keeps 30.
  - **Walk away mid-count.** Raise the stone stepper to 8, Sell, then teleport away at once. The panel is hidden, the coins went up by exactly 80, and reopening the panel starts clean.
  - **Megan.** Selling 5 planks shows "5 planks × 20¢ = $1.00".
  - **Phone 390×844.** The panel stays inside the screen, does not overlap the hotbar or stick, and every control is at least 44 px.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 7: Commit** "Den Island 2: coins and the trader".

### Task 7: The shop and buying (money practice)

**Files:**
- Modify: `games/den-island/js/economy.js`, `games/den-island/js/market.js`, `games/den-island/js/village.js`, `games/den-island/js/places/hawker.js` (lift `drawPiece` and its `roundRect` and `FACE` helpers to module exports, with no behaviour change)
- Test: `games/den-island/test/economy.test.mjs`, `games/den-island/test/places.test.mjs` (the hawker tests unchanged and still passing), `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes:
  - `P1MoneyQ.say`, `P1MoneyQ.check` and `P1MoneyQ.hint`, read from `globalThis` as hawker.js does;
  - `padNew`, `padPress`, `padEnter`, `padText`, `SAY.change_wrong` and `drawPiece` from `places/hawker.js`;
  - `spendCoins` and `award` (Task 1), `finishHouse` and `BLUEPRINTS` (Task 4).
- Produces, from `economy.js`:
  - `SHOP`, with prices in cents:

    | id | gives | p1 | p3 | condition |
    |---|---|---|---|---|
    | `roof5` | roof × 5 | 100 | 125 | |
    | `glass2` | glass × 2 | 50 | 65 | |
    | `lantern1` | lantern × 1 | 40 | 45 | |
    | `flower3` | flower × 3 | 30 | 35 | |
    | `plan-tall` | blueprint 'tall' | 300 | 350 | needs 'cottage' in `house.done` |

  - `COMING_SOON = ['pickaxe', 'sword', 'staff', 'potion']`. These are pictograms on a sign, with no ids in `SHOP`.
  - `noteFor(price)`: the smallest of 200, 500 or 1000 that is greater than `price`.
  - `payQuestion(level, item) -> q`:
    - P1: `{ kind: 'pay', input: 'pieces', price, prompt: 'Pay 50¢.' }`, with the price written by `say`.
    - P3: `{ kind: 'change', input: 'money', maxDigits: 4, price, note, answer: note − price, prompt: 'You pay $0.65 with a $2 note. How much change?' }`.
  - `payCheck(q, r) -> boolean`:
    - P1: `P1MoneyQ.check`, so any pieces that add up to the price are right.
    - P3: `r === q.answer`.
  - `payHint(q, r) -> { lines, picture }`:
    - P1: `P1MoneyQ.hint`.
    - P3: `` [`Not ${moneyText(r, 'p3')}.`, `Count up from ${moneyText(price)} to ${moneyText(note)}.`, r > answer ? 'That is greater than the change.' : 'That is smaller than the change.', SAY.change_wrong] ``.
  - `canAfford(save, level, item) -> boolean`
  - `buy(save, level, itemId) -> Save|null`: null when the child can't afford it, when the plan is locked, or when the plan is already owned.
    - Blocks: `spendCoins` then `award`.
    - Plan: `owned.push('tall')`, `current = 'tall'`, `filled.tall = []`.
- Produces, from `market.js`:
  - `makeShop({ hud, getSave, commit, level, showHint })` returns `{ open(), close(), act(name, arg), snapshot() }`.
  - **List view.** `#shopPanel` lists the items with their prices in level format. An item the child can't afford is disabled and shows "You need 50¢. You have 30¢. Flame buys spare blocks." The plan row hides until the cottage is done. The coming-soon sign shows 4 pictograms and the words "Coming soon".
  - **Pay view, P1.** Eight piece buttons drawn by `drawPiece` (5¢ to $10, at least 44 px), Take back, Pay and Cancel. Above them, the line "Pay 50¢." and "On the counter: 30¢".
  - **Pay view, P3.** Keys 0–9, back, Pay and Cancel, with the typed amount shown through `padText`.
  - **Pay results.** A right payment runs `buy`, commits, plays a burst and toasts. A wrong one runs `showHint(payHint)`. The child can try again without limit, or Cancel, and nothing is charged until the payment is right.
  - `close()` throws away the pile or pad.
  - `snapshot()` returns `{ view, itemId, q, pile, typed }`, and `act` takes 'open', 'buy', 'piece', 'key', 'pay', 'cancel' and 'speed'.

- [ ] **Step 1: Write the failing tests** in `economy.test.mjs`:
```js
test('shop prices fit each level', () => {
  for (const it of SHOP) { const p = it.price.p1; assert.ok(p % 5 === 0 && (p < 100 || p % 100 === 0), it.id); assert.ok(it.price.p3 % 100 !== 0, it.id); }
  assert.ok(!SHOP.some(it => COMING_SOON.includes(it.id) || /pick|sword|staff|potion/.test(it.id)));
});
test('noteFor and the P3 change: exactly one right answer, never equal to the price', () => {
  for (const it of SHOP) { const q = payQuestion('p3', it); assert.equal(q.note, noteFor(it.price.p3)); assert.ok(q.answer > 0 && q.answer !== q.price);
    assert.equal(payCheck(q, q.answer), true); assert.equal(payCheck(q, q.answer + 5), false); }
});
test('P1 pay: any pieces that add up are right; over and under are wrong', () => { /* roof5: [100] ok, [50,50] ok, [50,20,20,10] ok, [50] no, [200] no */ });
test('P3 change hints never show the change, one "=" a line, greater/smaller only', () => {
  for (const it of SHOP) { const q = payQuestion('p3', it);
    for (const r of [0, q.answer - 5, q.answer + 5, q.price, q.note]) { const lines = payHint(q, r).lines;
      assert.ok(lines.every(l => !l.includes(moneyText(q.answer, 'p3')) && (l.match(/=/g) || []).length <= 1 && !/bigger|larger|more than|less than/i.test(l)), lines.join(' | ')); } }
});
test('buy: needs the coins; blocks arrive; the plan needs the cottage and is bought once', () => {
  assert.equal(buy(addCoins(emptySave('p1'), 99), 'p1', 'roof5'), null);
  const b = buy(addCoins(emptySave('p1'), 100), 'p1', 'roof5'); assert.equal(b.coins, 0); assert.equal(b.counts.roof, 5);
  assert.equal(buy(addCoins(emptySave('p3'), 400), 'p3', 'plan-tall'), null);                  // cottage not done
  // with house.done ['cottage']: coins 400-350, owned includes 'tall', current 'tall', filled.tall []; a second buy → null
});
```
- [ ] **Step 2: Run** `node --test games/den-island/test/economy.test.mjs`. Expected: FAIL (`SHOP` is undefined).
- [ ] **Step 3: Implement** the economy additions, lift `drawPiece` in hawker.js, then write `makeShop` and wire Mommy's `shop` action.
- [ ] **Step 4: Run** the economy test and `places.test.mjs`. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.**
  - **Willis buys a roof pack.** He has 300¢ and is at Mommy.
    - The list shows 4 items and the coming-soon sign with no buy buttons.
    - Buy `roof5`, add 50¢ + 20¢, then Pay. The hint "Not enough yet" shows and the coins stay at 300.
    - Add 20¢ + 10¢, then Pay. The coins become 200 and roof becomes 5.
  - **Cancel, walk away and reload.** Cancel mid-pay: coins unchanged. Walk away mid-pay: the panel is gone and coins unchanged, and it reopens on the list view. Reload mid-pay: coins unchanged.
  - **Megan buys glass.** She has 100¢ and buys `glass2`. The prompt names a $2 note. Typing 1, 3, 0 then Pay shows a hint whose text does not contain "$1.35". Typing 1, 3, 5 then Pay is right: coins 35, glass +2.
  - **Not enough coins.** With 20¢, every item is disabled and the line shows.
  - **Level switch mid-pay.** Switching level closes the shop, and the coins are unchanged.
  - **The plan.** With the cottage done (fixture), the plan row shows. Buying it makes `save.house.current === 'tall'`, and the tall ghost shows on the plot.
  - **Phone 390×844.** The pay view fits, every piece button and key is at least 44 px, and nothing overlaps the hotbar or stick.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 7: Commit** "Den Island 2: the village shop and buying".

### Task 8: The gate, the lookout chest, the hard rock, and the wave 1 sweep

**Files:**
- Modify: `games/den-island/js/sites.js`, `games/den-island/js/village.js`, `games/den-island/js/main.js`, `games/den-island/js/blocks.js` (the pickaxe pictogram sign)
- Test: `games/den-island/test/village.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: `GATE`, `CHEST`, `BOULDER` and `LOOKOUT` (Task 3); `spend` and `addCoins` (Task 1); `dwellStep` and `DWELL` from `places/hawker.js`; Pebble's `give` action (Task 5).
- Produces:
  - **`sites.js`:**
    - `openGate(save) -> Save|null`: needs `counts.stone ≥ GATE.stone` (10) and a closed gate. It spends 10 and sets `unlocks.gate = true`.
    - `CHEST_CENTS = 200`, `openChest(save) -> {save, firstTime}`.
  - **`village.js`:**
    - The gate voxels are removed on open and on load when `unlocks.gate` is set.
    - The chest is a mesh at `CHEST`. It opens through `dwellStep(st, dt, px, pz, v, [{key: 'chest', x, z}])`. A tap on it walks there. Once open it shows its lid open, and it pays nothing again.
    - The boulder sign is a pickaxe pictogram with no words. Tapping the boulder or the sign toasts "This rock is too hard. A pickaxe could break it. Pickaxes are coming soon!"
  - **`__den`:** `chestOpen` and `gateOpen`.

- [ ] **Step 1: Write the failing tests** in `village.test.mjs`:
```js
test('openGate needs 10 stone, spends it, and opens once', () => {
  assert.equal(openGate(award(emptySave('p1'), 'stone', 9)), null);
  const g = openGate(award(emptySave('p1'), 'stone', 10)); assert.equal(g.counts.stone, 0); assert.equal(g.unlocks.gate, true);
  assert.equal(openGate(award(g, 'stone', 10)), null);
});
test('the chest pays $2 once', () => {
  const a = openChest(emptySave('p1')); assert.equal(a.firstTime, true); assert.equal(a.save.coins, 200); assert.equal(a.save.unlocks.chest, true);
  const b = openChest(a.save); assert.equal(b.firstTime, false); assert.equal(b.save.coins, 200);
});
test('chest dwell at 60 fps: walking past at 4.3 u/s from four sides never opens it; stopping 0.3 s does', () => { /* same harness as the hawker drop-rule tests */ });
```
- [ ] **Step 2: Run** `node --test games/den-island/test/village.test.mjs`. Expected: FAIL (`openGate` is undefined).
- [ ] **Step 3: Implement** the Task 8 interfaces.
- [ ] **Step 4: Run** the village test. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.**
  - **The gate.** Willis has 12 stone and the bridge is done. The lookout is unreachable: a `walkTo` leaves the player outside the hedge. At Pebble, "Give 10 stone" opens the gate and leaves 2 stone.
  - **The chest.** Walk to the chest for real, with a 60 s wait. Coins go up by 200 and the pill reads "$2". After a reload the chest stays open and coins stay the same. Walking over it again pays nothing.
  - **The hard rock.** Tapping the boulder toasts the pickaxe line. A `walkTo(MINE_INSIDE)` leaves the player outside.
  - **Visibility sweep.** On desktop, iPad and phone, each of these is `seen` on screen and not occluded from its approach: the gate, Pebble, the chest, the boulder sign, the shop's coming-soon sign, and every villager.
  - **Guest.** A guest who does the bridge, a sale and a purchase writes to `denIsland:guest` and has no `denStars:` keys in localStorage.
  - **Perf.** Rerun both perf checks.
- [ ] **Step 6: Run the full wave 1 verification.**
  - The node suite.
  - `node games/den-island/test/e2e.mjs`.
  - `python3 tools/den-levels.py && node tools/den-check.js --hub`. Expected: 5 checks, 0 failures.
  - Look at every new screenshot in `test/shots/` on all three sizes.
- [ ] **Step 7: Commit, then open the PR.** Commit "Den Island 2: gate, lookout chest and hard rock". Then push and open one PR to `main` for wave 1 with `gh api` REST, listing what wave 1 delivers against the spec's "Wave 1 is done when" line.
