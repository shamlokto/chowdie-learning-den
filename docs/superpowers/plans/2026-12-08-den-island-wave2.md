# Den Island 2, Wave 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wave 2 of Den Island 2: mining and potions. It adds:
- three picks (Twig Pick, Pebble Pick, Shiny Pick) sold at Mommy's shop;
- the boulder breaking open, and a three-room mine behind it with Digby the mole;
- digging rock, sun-stone and moon gems, which join the inventory and sell to Flame;
- ore that grows back when the child passes a stage at a place;
- Fizz the frog's potion stall: Zoom Juice, Bouncy Tea and Glow Drink, timed and shown in the HUD;
- the optional foreshadowing: smoke and clanks from Baddie Daddy's workshop near the mine.

Wave 1 saves (and v1 saves, through wave 1's migration) load with nothing lost.

**Architecture:**
- Wave 2 starts once wave 1 is merged to `main`. It builds on wave 1's modules and uses the names their Interfaces blocks give. It extends them and never redefines them. If wave 1's merged code differs from its plan, follow the code and say so in the task's commit.
- The new rules live in pure modules that Node can test:
  - `mine.js`: picks, the mine's cell list, hardness, reach, digging, story beats;
  - `potions.js`: potion effects and timers;
  - additions to `state.js`, `layout.js` and `economy.js`.
- The browser modules turn them into meshes, taps and DOM:
  - `digging.js` (new): tap-to-dig, the dark deep room, sparkles;
  - additions to `village.js`, `market.js`, `hud.js`, `main.js`.
- The mine is an open-top quarry dug into the hills, so the orbit camera always sees the hero. Digging is a single tap on a block in reach: no dig mode, no repeated hits.

**Tech Stack:** three.js 0.160.0 (vendored), ES modules with no build step, `node --test`, and Playwright (`require('playwright')`).

**Spec:**
- `docs/superpowers/specs/2026-12-08-den-island-village-design.md`: sections "Wave 2", "Save format" and "Settled after the builder check".
- `docs/superpowers/specs/2026-12-08-den-island-story.md`: section 3 (the mine), the wave 2 foreshadowing lines, and the cast list (Digby, Fizz, the items).
- `docs/superpowers/plans/2026-12-08-den-island-wave1.md`: the Interfaces this plan consumes.

## Global Constraints

**Platform**
- Static GitHub Pages. three.js 0.160.0 is vendored. Plain ES modules, no build step.
- Works on iPad (touch) and on a laptop (keys and mouse). Every tap target is at least 44 px. The phone layout at 390×844 works.

**Frame rate**
- The baseline is wave 1's `test/perf-baseline.json` (Den Island 1's start view). Do not re-record it.
- Wave 2 must stay within 1.3× of that baseline in draw calls and triangles at the start view, in the village and in the mine, using wave 1's distance culling.
- New effects add at most 3 draw calls in total: the sparkles, the smoke and the hero glow are one `THREE.Points` or one sprite each. Darkness is done by lowering light intensities, never by adding or removing lights (that recompiles shaders on the 2019 iPad).
- The automatic quality step-down stays, and so does `?q=low|high`.

**Saving**
- The save key stays `denIsland:<child>`, and `SAVE_VERSION` stays 2. Wave 2 adds fields with defaults, so salvage fills them in: a wave 1 save loads with nothing lost.
- New fields: `mine = { rock: [], ore: [], seen: [] }` and `unlocks.boulder = false`. `inventory.tools` and `inventory.potions` (reserved by wave 1) now hold known ids only.
- `mine.rock` and `mine.ore` hold indexes into `mineCells()`. That list is append-only: never reorder or remove an entry, because saves point at indexes.
- `rewardFor` must return exactly what it returned in wave 1 for every place and stage, even though `BLOCK_TYPES` grows.

**Stars**
- Guests earn no DenStars; parents may.
- Wave 2 adds no new star keys. Mining, picks and potions bank nothing.

**Learning first** (the spec's intent)
- Every mining reward passes through a school-level question:
  - picks are bought with coins through the wave 1 pay flow (Willis pays exact pieces; Megan works out change);
  - coins come from blocks earned at the places;
  - the mine is finite: each rock block is dug once, and ore grows back only when the child passes a stage at a place.
- No grinding: one tap digs one block. Every rock lump hides treasure. No hidden ore to search for.

**Wording**
- MOE wording rules for anything the child reads:
  - one "=" per line;
  - more/fewer for groups, greater/smaller for numbers;
  - no rounding or ≈ at P1–P3;
  - hints never give the answer.
- Prices are in dollars and cents at the child's level, through wave 1's `moneyText`:
  - Willis (P1): whole dollars, or cents under $1. Every P1 price in this wave is a whole dollar or under $1.
  - Megan (P3): $x.yz, never a whole dollar.
- Story lines are used word for word from story section 3. A line tagged [W] or [M] is chosen by `save.hero` (`'wala'` → [W], `'flamecharge'` → [M]).

**Art and style**
- No Minecraft names, textures, blocks, mobs, items or sounds. Our own blocky style, as in Den Island 1. The names are fixed: Twig Pick, Pebble Pick, Shiny Pick, sun-stone, moon gem, Zoom Juice, Bouncy Tea, Glow Drink, Digby, Fizz. Never "ore" in child-facing text; never diamond, iron, redstone, cobblestone, bedrock, obsidian, torch.
- No text inside textures. Picks and potions are pictograms.
- No real person's face. Digby (a mole with a helmet lamp) and Fizz (a frog) are original animals, built with `makeVillager(look)`.
- Potions are gentle, short and fun: at most 90 seconds, one active at a time, and never needed to progress.

**Den Island 1 review lessons** (each one applies to every task)
- Walking past an object never acts on it. Actions are direct taps, or the stop-to-drop dwell rule (`dwellStep`, `DWELL = {speed: 0.6, time: 0.3}`), proven with 60 fps walk simulations at 4.3 u/s. Zoom Juice runs at 6.45 u/s, so every walk-past test also runs at that speed.
- Every interactive piece is visible and readable on desktop 1280×800, iPad (gen 7) and phone 390×844, with an e2e projection check that also tests occlusion (`__den.seen`).
- Exactly one right answer per question. For Willis paying, that is one right amount: any pieces that add up to it.
- `leave()` resets everything. Closing a panel or walking away clears all pay, trade and dig state.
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
- Commit after each task. After Task 6, open one PR to `main` with `gh api` REST.

## Review Focus

1. **Tapping to dig from too far, through a wall, at the mine floor, outside the mine, without a pick, or on rock too hard for the pick.** Nothing is dug or paid, the tap falls through to walk-to where it would today, and a too-hard block gets Digby's line. Pinned in Task 2 (`canDig`, `inReach` tests) and Task 4 (the e2e real clicks).
2. **A potion that breaks a lock or a place.** Bouncy Tea climbs 2-high steps and Zoom Juice runs at 1.5×. Neither may get the hero past the strait, the gate hedge, the boulder or a mine door, or trip a place's stop-to-drop rule. Effects switch off inside a place. Pinned in Task 2 (`reachable` with `stepUp: 2`) and Task 5 (the Zoom walk-past and in-place tests).
3. **A wave 1 save with no `mine` field, junk tool or potion ids, or out-of-range dig indexes.** It loads with defaults per field and nothing else lost. Pinned in Task 1 (salvage tests).
4. **Getting stuck, or ore growing back in the way.** The floor can't be dug. No ore sits on a room's door path. Every room is still reachable with every ore cell grown back. Pinned in Task 2 (reachability with all ore present) and Task 4 (the regrow e2e).
5. **A phone in portrait with the potion bar, the pick badge, the hotbar and a panel all showing.** Nothing overlaps, everything stays inside 390×844, and every button is at least 44 px. Pinned in Tasks 3, 5 and 6 (phone e2e).

---

## File structure

```
games/den-island/js/
  state.js       MODIFY  BLOCK_TYPES + sunstone, moongem; frozen REWARD_TYPES; mine field; unlocks.boulder; TOOL_IDS, POTION_IDS;
                         addTool, addPotion, dropPotion, regrowOre (called by markPassed)
  layout.js      MODIFY  MINE, MINE_ROOMS, MINE_DOORS, MINE_LEDGE, WORKSHOP; VILLAGERS + fizz, digby
  mine.js        CREATE  PURE picks, mineCells(), hardness, inReach, canDig, dig, breakBoulder, mine story lines and beats
  potions.js     CREATE  PURE POTIONS, drink, tick, mods
  world.js       MODIFY  B.MINEROCK .. B.MOONGEM; addMine(world); reachable(..., {stepUp})
  blocks.js      MODIFY  textures for the mine kinds and the two new blocks; pick and potion icons
  economy.js     MODIFY  picks and potions in SHOP with a stall; itemState; COMING_SOON shrinks; ore sell prices; blockWords
  market.js      MODIFY  makeShop takes a stall; row states (owned, carried, hidden)
  village.js     MODIFY  Digby, Fizz, the boulder breaks, the workshop smoke and lines
  characters.js  MODIFY  VILLAGER_LOOKS + digby (mole, helmet lamp), fizz (frog)
  digging.js     CREATE  browser: tap-to-dig, the crack burst, chunk rebuild, the dark deep room, moon gem sparkles
  hud.js         MODIFY  #pickBadge, #potionBar (carried potions, the active timer ring), #dark overlay
  main.js        MODIFY  speed and step-up from potion mods; glow sprite; wiring; __den hooks
games/den-island/index.html, style.css   MODIFY  #pickBadge #potionBar #dark
games/den-island/test/
  state.test.mjs MODIFY   mine.test.mjs CREATE   potions.test.mjs CREATE   world.test.mjs MODIFY
  economy.test.mjs MODIFY   village.test.mjs MODIFY   e2e.mjs MODIFY
```

## Mining pacing (the arithmetic)

**Prices.**

| Item | P1 | P3 | Sold by |
|---|---|---|---|
| Twig Pick (tier 1) | $2 (200) | $2.40 (240) | Mommy |
| Pebble Pick (tier 2) | $4 (400) | $4.35 (435) | Mommy, after the Twig Pick |
| Shiny Pick (tier 3) | $6 (600) | $6.80 (680) | Mommy, after the Pebble Pick |
| Zoom Juice | 30¢ | $0.35 | Fizz |
| Bouncy Tea | 40¢ | $0.45 | Fizz |
| Glow Drink | 50¢ | $0.55 | Fizz |

| Flame buys | P1 | P3 |
|---|---|---|
| sun-stone | 20¢ | 25¢ |
| moon gem | 50¢ | 80¢ |

**What is in the mine.** Every rock lump sits in front of one treasure, so two taps (rock, then treasure) find something every time.

| Room | Way in | Rock lumps (give stone) | Door cells (give stone) | sun-stone | moon gem |
|---|---|---|---|---|---|
| 1 | the boulder (Twig) | 6 | | 6 | |
| 2 | the tough door (Pebble), 8 cells | 11 | 8 | 8, plus 2 on the ledge | 3 |
| 3 | the deep door (Shiny), 8 cells | 10 | 8 | 4 | 6 |

That is 27 lumps and 16 door cells: 43 stone, once, ever.

**Sessions.** A wave 1 child finishes the cottage with about $1.65 to $2.70 left over.
- **Twig Pick:** affordable at the end of the cottage, or after one session of selling spare stone.
- **Room 1** pays 6 sun-stone (P1 $1.20, P3 $1.50) and 6 stone (60¢). With one session's spare place blocks (about $2), the Pebble Pick ($4 / $4.35) is about one session away.
- **Room 2** pays 10 sun-stone and 3 moon gems (P1 $3.50, P3 $4.90) and 19 stone ($1.90). That is about $5.40 to $6.80, so the Shiny Pick ($6 / $6.80) is about one session away.
- **Room 3** pays 4 sun-stone and 6 moon gems (P1 $3.80, P3 $5.80), with nothing left to buy in wave 2 but potions and the Tall House plan.
- So the mine takes **3 to 4 sessions** from Twig Pick to the last moon gem, and every session moves something forward.

**Grow-back.** Each time the child passes a stage at any place (first time or again), up to 2 dug treasure cells grow back, the oldest first. A session is about 3 stage passes, so at most 6 treasures (at most P1 $3, P3 $4.80). That income needs about 35 right answers, so mining never earns more than learning does.

**Potions** cost 30¢ to 55¢: about one or two spare blocks each, so they are a treat, not a sink.

---

### Task 1: Save fields and the two new blocks

**Files:**
- Modify: `games/den-island/js/state.js`, `games/den-island/js/blocks.js`, `games/den-island/js/world.js` (`B.SUNSTONE`, `B.MOONGEM`, `BLOCK_ID`, `FACE_TEX` only)
- Test: `games/den-island/test/state.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: wave 1 `state.js` (`emptySave`, `clone`, `salvage`, `loadSave`, `markPassed`, `rewardFor`, `award`).
- Produces, from `state.js`:
  - `BLOCK_TYPES = ['brick', 'glass', 'roof', 'plank', 'stone', 'lantern', 'flower', 'star', 'sunstone', 'moongem']`. Append only.
  - `REWARD_TYPES`: the frozen first 8 entries. `rewardFor` cycles `REWARD_TYPES`, not `BLOCK_TYPES`.
  - `TOOL_IDS = ['twig', 'pebble', 'shiny']`, `POTION_IDS = ['zoom', 'bouncy', 'glow']`.
  - `emptySave` adds `mine: { rock: [], ore: [], seen: [] }` and `unlocks.boulder: false`. `clone` copies them.
  - Salvage:
    - `inventory.tools` and `inventory.potions` keep only known ids, unique, in `TOOL_IDS` / `POTION_IDS` order;
    - `mine.rock` and `mine.ore` keep unique integers ≥ 0 in their stored order (Task 2's code ignores indexes past the list);
    - `mine.seen` keeps unique strings;
    - `unlocks.boulder` is `=== true`.
  - `addTool(save, id) -> Save|null`: null for an unknown or already owned id.
  - `addPotion(save, id) -> Save|null`: null for an unknown id or one already carried. A child carries at most one of each potion.
  - `dropPotion(save, id) -> Save`: removes it if carried.
  - `regrowOre(save, n = 2) -> Save`: removes the first `n` entries of `mine.ore`.
  - `markPassed(save, placeId, stage)` now also applies `regrowOre` to the returned save whenever the stage is valid (first time or again). Places are unchanged: they already call `markPassed` only on a pass.
- Produces, from `blocks.js`:
  - textures `sunstone` (a warm gold faceted block) and `moongem` (a pale blue-violet faceted block);
  - `BLOCK_TEX.sunstone = 'sunstone'`, `BLOCK_TEX.moongem = 'moongem'`;
  - `BLOCK_NAMES.sunstone = 'Sun-stone'`, `BLOCK_NAMES.moongem = 'Moon gem'`.
- Produces, from `world.js`: `B.SUNSTONE`, `B.MOONGEM` (new ids after wave 1's last), and `BLOCK_ID` entries for both. Both are placeable on the plot like any block.

- [ ] **Step 1: Record the reward table.** Before touching `state.js`, print `rewardFor(p, s)` for every place and stages 1..8, and paste it into `state.test.mjs` as `REWARDS_W1`.
- [ ] **Step 2: Write the failing tests** in `state.test.mjs`. Change the existing `BLOCK_TYPES.length` assertion from 8 to 10. Add:
```js
test('rewardFor is unchanged by the new block types', () => {
  for (const [p, s, type] of REWARDS_W1) assert.equal(S.rewardFor(p, s).type, type);
});
test('a wave 1 save gets the mine and boulder defaults with nothing lost', () => {
  const w1 = S.emptySave('p1', 'wala'); delete w1.mine; delete w1.unlocks.boulder; w1.coins = 340; w1.counts.stone = 9;
  const s = S.loadSave(store({ 'denIsland:willis': JSON.stringify(w1) }), 'willis');
  assert.deepEqual(s.mine, { rock: [], ore: [], seen: [] }); assert.equal(s.unlocks.boulder, false);
  assert.equal(s.coins, 340); assert.equal(s.counts.stone, 9); assert.equal(s.counts.sunstone, 0);
});
test('salvage keeps known tools and potions and clean dig indexes', () => {
  const bad = { ...S.emptySave('p3', 'flamecharge'), inventory: { tools: ['diamond', 'twig', 'twig', 3], potions: ['glow', 'zoom', 'x'] },
    mine: { rock: [4, 4, -1, 'a', 2], ore: [7, 1.5, 3], seen: ['enter', 5, 'enter'] }, unlocks: { bridge: [], gate: true, chest: false, boulder: 'yes' } };
  const s = S.loadSave(store({ 'denIsland:megan': JSON.stringify(bad) }), 'megan');
  assert.deepEqual(s.inventory, { tools: ['twig'], potions: ['zoom', 'glow'] });
  assert.deepEqual(s.mine, { rock: [4, 2], ore: [7, 3], seen: ['enter'] }); assert.equal(s.unlocks.boulder, false); assert.equal(s.unlocks.gate, true);
});
test('tools and potions: one of each', () => {
  const a = S.addTool(S.emptySave('p1'), 'twig'); assert.deepEqual(a.inventory.tools, ['twig']);
  assert.equal(S.addTool(a, 'twig'), null); assert.equal(S.addTool(a, 'axe'), null);
  const p = S.addPotion(a, 'glow'); assert.equal(S.addPotion(p, 'glow'), null); assert.deepEqual(S.dropPotion(p, 'glow').inventory.potions, []);
});
test('passing a stage grows back the two oldest dug treasures, first time or again', () => {
  const s = { ...S.emptySave('p1'), mine: { rock: [0], ore: [5, 9, 2], seen: [] } };
  const a = S.markPassed(s, 'robot', 1).save; assert.deepEqual(a.mine.ore, [2]); assert.deepEqual(a.mine.rock, [0]);
  assert.deepEqual(S.markPassed(a, 'robot', 1).save.mine.ore, []);
  assert.deepEqual(S.markPassed(s, 'nowhere', 1).save.mine.ore, [5, 9, 2]);
});
test('round trip with mine, tools and potions', () => { /* write then load deep-equals */ });
```
- [ ] **Step 3: Run** `node --test games/den-island/test/state.test.mjs`. Expected: FAIL (`REWARD_TYPES` and `addTool` are not defined).
- [ ] **Step 4: Implement** the Task 1 interfaces in `state.js`, then the textures, names and voxel ids. Check `hud.js`: the hotbar pages over 10 types with no change.
- [ ] **Step 5: Run** the state test (PASS) and the node suite (the place tests still pass).
- [ ] **Step 6: Add the e2e check.** Load a Willis v2 fixture with 2 sun-stone and 1 moon gem. The hotbar shows both with their counts. Placing a sun-stone on the plot in build mode works, and `__den.blockAt` returns `B.SUNSTONE` there.
- [ ] **Step 7: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 8: Commit** "Den Island 2 wave 2: mine save fields, sun-stone and moon gem".

### Task 2: The mine: rules and terrain

**Files:**
- Create: `games/den-island/js/mine.js`, `games/den-island/test/mine.test.mjs`
- Modify: `games/den-island/js/layout.js`, `games/den-island/js/world.js`, `games/den-island/js/blocks.js`
- Test: `games/den-island/test/world.test.mjs`

**Interfaces:**
- Consumes: wave 1 `BOULDER`, `MINE_INSIDE`, `GATE`, `BRIDGE`, `VILLAGE`, `LOOKOUT` (layout.js); `floorAt`, `reachable`, `generate`, `addMainland` (world.js); `TOOL_IDS`, `addTool`, `award`, `BLOCK_TYPES` (Task 1).
- Produces, from `layout.js` (first values; the builder may tune them to wave 1's hills, but the tests read the constants):
  - `MINE = { x0: 59, z0: 67, x1: 82, z1: 88, floorY: 6, rimTop: 10 }`. The quarry box, inclusive. `MINE_INSIDE` is inside room 1, and `BOULDER` is the only way in.
  - `MINE_ROOMS`: `[{ id: 1, x0, z0, x1, z1 }, { id: 2, … }, { id: 3, … }]`. Three open-floor rooms of about 8×8. Room 1 is by the boulder, room 2 is east of room 1, and room 3 is south of room 2.
  - `MINE_DOORS = { tough: { cells: [[x,y,z]…] }, deep: { cells: [...] } }`. Each is 2 wide, 2 high and 2 thick (8 cells), through the rim between rooms 1 and 2 and between rooms 2 and 3.
  - `MINE_LEDGE = { x0, z0, x1, z1, top: floorY + 2 }`: a 2×3 ledge of rim stone in a corner of room 2, 2 blocks high.
  - `WORKSHOP = { x, z, chimney: { x, y, z } }`: Baddie Daddy's workshop, on open ground outside the mine and within 12 of the boulder. Used in Task 6.
- Produces, from `mine.js` (pure):
  - `PICKS = [{ id: 'twig', name: 'Twig Pick', tier: 1 }, { id: 'pebble', name: 'Pebble Pick', tier: 2 }, { id: 'shiny', name: 'Shiny Pick', tier: 3 }]`
  - `pickTier(save) -> 0..3`: the highest tier owned.
  - `nextPick(save) -> pick|null`: the next tier to buy.
  - `KINDS = { rock: { tier: 1, gives: 'stone' }, tough: { tier: 2, gives: 'stone' }, deep: { tier: 3, gives: 'stone' }, sun: { tier: 1, gives: 'sunstone' }, moon: { tier: 2, gives: 'moongem' } }`
  - `mineCells() -> [{ i, x, y, z, kind, room }]`. Deterministic, built from the layout constants and `rng(2026)`, and append-only. It holds:
    - **Treasure in the rim.** Each room's treasure cells sit in its rim wall at `floorY` or `floorY + 1`, each with exactly one `rock` lump directly in front (room side, same y). The counts come from the pacing table.
    - **The ledge.** Room 2's 2 ledge sun-stones sit on top of `MINE_LEDGE` with no rock in front.
    - **The doors.** The 16 door cells, as `tough` and `deep`.
    - **Nothing else.** No cell is on a room's door path or under `floorY`.
  - `isDug(save, i) -> boolean`: rock and door cells look in `mine.rock`, and treasure cells in `mine.ore`. Indexes past the list are ignored.
  - `inReach(feet: {x, y, z}, cell) -> boolean`: horizontal distance from `(feet.x, feet.z)` to the cell centre ≤ 2.6, and `cell.y` within `floor(feet.y) − 1 .. floor(feet.y) + 1`.
  - `canDig(save, i) -> null|'closed'|'noPick'|'tooHard'|'dug'|'unknown'`. 'closed' means the boulder is still there.
  - `dig(save, i) -> { save, gives: type } | null`. It records `i`, then awards 1 of `KINDS[kind].gives`.
  - `breakBoulder(save) -> Save|null`: needs tier ≥ 1 and a whole boulder. It sets `unlocks.boulder = true` and pays nothing.
  - `LINES` (fixed copy; story section 3 word for word where it has the line):
    ```
    pickTwig:   { who: 'Mommy',   say: 'Here is your Twig Pick. Dig carefully!' }
    pickFirst:  { who: 'Chowdie', say: "Our first pickaxe! Let's try it on that big rock!" }
    pickPebble: { who: 'Chowdie', say: 'A Pebble Pick! Now we can dig deeper!' }
    pickShiny:  { who: 'Chowdie', say: 'A Shiny Pick! Now we can dig the deepest rock!' }
    boulderNoPick: { who: 'Chowdie', say: 'That rock is too hard. Mommy sells pickaxes now!' }
    boulder:    { who: 'Chowdie', say: 'Crunch! The mine is open! New area unlocked!' }
    enter:      { who: 'Digby',   say: 'Welcome to my mine! Look for shiny stones.' }
    tooHard:    { who: 'Digby',   say: 'This rock needs a better pickaxe. Try Mommy\'s shop.' }
    sun:        { who: 'Chowdie', say: 'Ooh, sun-stone! That will sell for lots of coins.' }
    moonW:      { who: 'Chowdie', say: 'A sparkly moon gem! Wow, Wala!' }
    moonM:      { who: 'Chowdie', say: 'A moon gem, the rarest find! Nice mining, Flamecharge!' }
    regrow:     { who: 'Digby',   say: 'New shiny stones grew in the mine!' }
    ```
  - `beat(save, id) -> { save, first }`: records `id` in `mine.seen` once. `first` is true only the first time.
  - `say({who, say}) -> string`: `` `${who}: ${say}` ``, the toast form.
- Produces, from `world.js`:
  - `B.MINEROCK`, `B.TOUGHROCK`, `B.DEEPROCK`, `B.SUNORE`, `B.MOONORE`, `B.MINEFLOOR`.
  - `addMine(world)`, called by `generate()` after `addMainland`:
    - the floor is `MINEFLOOR` at `floorY − 1`, with air above;
    - each room is carved open to the sky;
    - the rim is natural `STONE` up to `rimTop`;
    - then every `mineCells()` voxel is written.
  - `applyMine(world, save)` clears dug cells and the boulder on load, and returns the changed `[x, z]` columns for `rebuildAround`.
  - `reachable(world, from, to, opts = { stepUp: 1 })`: extends wave 1's BFS so a step up of `opts.stepUp` is allowed.
- Produces, from `blocks.js`: textures `mineRock` (grey-brown lumpy), `toughRock` (blue-grey with pebbles), `deepRock` (dark purple-grey with fine sparkles), `sunOre` (rock with gold flecks), `moonOre` (rock with pale violet flecks) and `mineFloor` (packed earth). All are our own patterns: no square-grid ore dots.

- [ ] **Step 1: Write the failing tests** in `mine.test.mjs`:
```js
test('mineCells: the agreed counts per room and kind', () => {
  const by = countBy(mineCells(), c => `${c.room}:${c.kind}`);
  assert.deepEqual(by, { '1:rock': 6, '1:sun': 6, '2:rock': 11, '2:sun': 10, '2:moon': 3, '2:tough': 8, '3:rock': 10, '3:sun': 4, '3:moon': 6, '3:deep': 8 });
});
test('mineCells is stable: indexes never move', () => { assert.equal(hashCells(mineCells()), MINE_HASH); });  // MINE_HASH pinned on first green run
test('every rim treasure has one rock lump in front; ledge treasure sits on the ledge; nothing below the floor', () => { /* ... */ });
test('canDig: closed, no pick, too hard, dug', () => {
  const t = mineCells().find(c => c.kind === 'tough').i, r = mineCells().find(c => c.kind === 'rock').i;
  assert.equal(canDig(emptySave('p1'), r), 'closed');
  const open = { ...emptySave('p1'), unlocks: { ...emptySave('p1').unlocks, boulder: true } };
  assert.equal(canDig(open, r), 'noPick');
  const twig = addTool(open, 'twig'); assert.equal(canDig(twig, r), null); assert.equal(canDig(twig, t), 'tooHard');
  const d = dig(twig, r); assert.equal(d.gives, 'stone'); assert.equal(d.save.counts.stone, 1); assert.equal(canDig(d.save, r), 'dug'); assert.equal(dig(d.save, r), null);
  assert.equal(canDig(twig, 9999), 'unknown');
});
test('a moon gem needs the Pebble Pick; dig records treasure in mine.ore', () => { /* ... gives 'moongem', ore [i] */ });
test('breakBoulder needs a pick and happens once', () => { /* null without; boulder true with twig; null again */ });
test('inReach: 2.6 across, one block up or down', () => {
  const c = { x: 10, y: 6, z: 10 };
  assert.equal(inReach({ x: 10.5, y: 6, z: 12.9 }, c), true); assert.equal(inReach({ x: 10.5, y: 6, z: 13.2 }, c), false);
  assert.equal(inReach({ x: 10.5, y: 4, z: 10.5 }, c), false);   // ledge treasure from the floor
});
test('beat fires once; LINES never use "=" or Minecraft words', () => {
  // every LINES.say: no '=', and no /diamond|iron|redstone|cobble|bedrock|obsidian|torch|creeper|ore\b/i
});
```
Add to `world.test.mjs`:
```js
test('the boulder closes the mine; each door closes the next room, even with Bouncy Tea', () => {
  // bridge built, gate open; with BOULDER in place: reachable(w, start, MINE_INSIDE, {stepUp: 2}) false
  // clear BOULDER → room 1 reachable; room 2 centre false with stepUp 1 and 2; clear tough cells → true; room 3 likewise with deep
});
test('Bouncy Tea opens no wave 1 lock', () => {
  // stepUp 2 from start: VILLAGE false with bridge unbuilt; LOOKOUT false with gate shut
});
test('with every treasure present and every rock dug, every room centre is reachable from MINE_INSIDE', () => { /* ... */ });
test('the ledge top is reachable with stepUp 2 and not with stepUp 1', () => { /* ... */ });
test('the home hash is unchanged', () => { assert.equal(homeHash(w), HOME_HASH); });
```
- [ ] **Step 2: Run** `node --test games/den-island/test/mine.test.mjs games/den-island/test/world.test.mjs`. Expected: FAIL (`mine.js` is missing).
- [ ] **Step 3: Implement** the layout constants, `mine.js`, `addMine` and `applyMine`, the `reachable` option and the textures. Pin `MINE_HASH` (the same 32-bit fold as `HOME_HASH`, over `x, y, z, kind index`) on the first green run, with a comment: append-only.
- [ ] **Step 4: Run** both tests. Expected: PASS.
- [ ] **Step 5: Run** the node suite and the e2e. The wave 1 e2e still passes: `walkTo(MINE_INSIDE)` still leaves the player outside. Add a perf check: `__den.teleport` just outside the boulder, the start camera, then the 1.3× limits.
- [ ] **Step 6: Commit** "Den Island 2 wave 2: the mine terrain and digging rules".

### Task 3: Picks at Mommy's shop, the boulder breaks, ore sells to Flame

**Files:**
- Modify: `games/den-island/js/economy.js`, `games/den-island/js/market.js`, `games/den-island/js/village.js`, `games/den-island/js/blocks.js` (pick icons), `games/den-island/js/hud.js`, `games/den-island/js/main.js`, `games/den-island/index.html`, `games/den-island/style.css`
- Test: `games/den-island/test/economy.test.mjs`, `games/den-island/test/village.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: wave 1 `SHOP`, `COMING_SOON`, `buy`, `canAfford`, `payQuestion`, `payCheck`, `payHint`, `SELLABLE`, `SELL_PRICE`, `blockWords`, `sellLine` (economy.js); `makeShop`, `makeTrade` (market.js); the boulder tap and `lineFor` (village.js). From Task 2: `PICKS`, `nextPick`, `pickTier`, `breakBoulder`, `applyMine`, `LINES`, `beat`, `say`. From Task 1: `addTool`.
- Produces, from `economy.js`:
  - `SHOP` items gain `stall: 'mommy'|'fizz'`. Wave 1 items are `'mommy'`.
  - Three pick items, `{ id: 'pick-twig'|'pick-pebble'|'pick-shiny', tool, stall: 'mommy', price }`, at the pacing-table prices.
  - `COMING_SOON = ['sword', 'staff']`.
  - `itemState(save, level, item) -> 'ok'|'poor'|'have'|'hidden'`:
    - a pick is `'hidden'` unless it is `nextPick(save)`;
    - the plan keeps wave 1's rule (`'hidden'` until the cottage is done; `'have'` once owned);
    - `'poor'` when the child can't afford it.
  - `buy(save, level, itemId)` returns null unless `itemState` is `'ok'`. A pick goes through `addTool` after `spendCoins`.
  - `SELLABLE` adds `'sunstone'` and `'moongem'`. `SELL_PRICE` adds p1 `{ sunstone: 20, moongem: 50 }` and p3 `{ sunstone: 25, moongem: 80 }`.
  - `blockWords` handles '1 sun-stone', '3 sun-stones', '1 moon gem' and '2 moon gems'.
- Produces, from `market.js`:
  - `makeShop({ hud, getSave, commit, level, showHint, stall = 'mommy' })` lists only that stall's items, by `itemState`:
    - `'hidden'` rows don't show;
    - `'poor'` rows are disabled with wave 1's line;
    - `'have'` rows show "You have this." with no button.
  - The coming-soon sign shows only at Mommy's stall, now with 2 pictograms (sword, staff).
  - After a pick is bought, the shop toasts `say(LINES.pickTwig)` and then the matching Chowdie line: `pickFirst`, `pickPebble` or `pickShiny`.
- Produces, from `village.js`:
  - Tapping the boulder:
    - with no pick, it toasts `say(LINES.boulderNoPick)`;
    - with a pick and within 3.5, it runs `breakBoulder`, commits, clears the boulder voxels through `rebuildAround`, plays a 40-piece burst and toasts `say(LINES.boulder)`;
    - with a pick but farther than 3.5, it walks there (wave 1's walk-to).
  - On load, `applyMine` clears the boulder when `unlocks.boulder` is set.
- Produces, from `hud.js`: `#pickBadge`, a 44 px badge by the coins pill showing the best pick's icon, hidden with no pick. `setPick(tier)`.
- Produces, from `__den`: `pickTier`, `boulderOpen`, `boulderTap()` (the same path as a real tap).

- [ ] **Step 1: Write the failing tests** in `economy.test.mjs`. Replace wave 1's `!SHOP.some(... /pick|sword|staff|potion/ ...)` assertion with `/sword|staff/`. Keep the price-fit test unchanged: it now also covers the picks. Add:
```js
test('picks: only the next one shows; each needs the last; bought once', () => {
  const s = addCoins(emptySave('p1'), 1200), pick = id => SHOP.find(it => it.id === id);
  assert.equal(itemState(s, 'p1', pick('pick-twig')), 'ok'); assert.equal(itemState(s, 'p1', pick('pick-pebble')), 'hidden');
  assert.equal(buy(s, 'p1', 'pick-pebble'), null);
  const a = buy(s, 'p1', 'pick-twig'); assert.deepEqual(a.inventory.tools, ['twig']); assert.equal(a.coins, 1000);
  assert.equal(itemState(a, 'p1', pick('pick-twig')), 'hidden'); assert.equal(itemState(a, 'p1', pick('pick-pebble')), 'ok');
  assert.equal(itemState(addCoins(emptySave('p3'), 239), 'p3', pick('pick-twig')), 'poor');
});
test('the P3 change for every pick: one right answer, never shown in a hint', () => { /* as wave 1's change-hint test, over the picks */ });
test('ore sells at both levels', () => {
  assert.equal(sellLine('p1', 'sunstone', 3), '3 sun-stones, 20¢ each'); assert.equal(sellLine('p3', 'moongem', 2), '2 moon gems × 80¢ = $1.60');
  assert.equal(sell(award(emptySave('p1'), 'moongem', 1), 'p1', 'moongem', 1).cents, 50);
});
```
Add to `village.test.mjs`: `boulder tap: no pick gives the Chowdie line; a pick in reach breaks it once`, through the pure part of the tap handler (exported `boulderAction(save, dist) -> 'say'|'break'|'walk'`).
- [ ] **Step 2: Run** `node --test games/den-island/test/economy.test.mjs games/den-island/test/village.test.mjs`. Expected: FAIL (`itemState` is not defined).
- [ ] **Step 3: Implement** the Task 3 interfaces.
- [ ] **Step 4: Run** both tests. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.**
  - **Willis buys the Twig Pick.** He has 250¢, the bridge is done, and he is at Mommy.
    - The list shows the Twig Pick at "$2". The Pebble Pick is not shown. The sign shows 2 pictograms.
    - Pay $1 + 50¢ + 50¢ (`P1MoneyQ.check`): coins 50, and `save.inventory.tools` is `['twig']`.
    - Both toasts show, and `#pickBadge` is visible.
  - **Reload mid-pay.** Coins are unchanged and no tool is added.
  - **Megan buys the Twig Pick.** With 300¢, the prompt names a $5 note. A wrong change shows a hint that does not contain "$2.60". The right change buys it.
  - **The boulder.**
    - With no pick, tapping it toasts the Chowdie line.
    - With the Twig Pick, a real click from 3 away breaks it: `__den.boulderOpen`. Then `walkTo(MINE_INSIDE)` arrives, with a 60 s wait.
    - After a reload the boulder stays gone.
  - **Selling ore.** Megan sells 2 moon gems at Flame and sees "2 moon gems × 80¢ = $1.60".
  - **Phone 390×844.** The pick badge, coins pill and hotbar don't overlap, and the shop's pick row fits.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 7: Commit** "Den Island 2 wave 2: picks, the boulder, ore at the trader".

### Task 4: Digging and Digby

**Files:**
- Create: `games/den-island/js/digging.js`
- Modify: `games/den-island/js/layout.js` (`VILLAGERS` + digby), `games/den-island/js/characters.js`, `games/den-island/js/village.js`, `games/den-island/js/main.js`
- Test: `games/den-island/test/mine.test.mjs`, `games/den-island/test/village.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: Task 2 (`mineCells`, `canDig`, `dig`, `inReach`, `isDug`, `KINDS`, `LINES`, `beat`, `say`, `B.*`); wave 1 `talkTarget`, `lineFor`, `makeVillager`, `rebuildAround`, `burst`, `ctx.toast`, `state.commit`, the ghost and build tap order in `tapAt`.
- Produces:
  - **`layout.js`:** `VILLAGERS` gains `{ id: 'digby', name: 'Digby', role: 'mine', x, z }`, standing in room 1 a few steps in from the boulder.
  - **`characters.js`:** `VILLAGER_LOOKS.digby` is a dark brown mole with a yellow helmet and a small emissive lamp box on the helmet (no light object).
  - **`village.js`:** `lineFor('digby', save, level)`:
    - before `mine.seen` has 'enter', it says `LINES.enter.say`;
    - after that, the workshop line from Task 6 (until Task 6 lands: `LINES.enter.say`);
    - it has no actions.
    The first time the talk panel shows Digby, `beat(save, 'enter')` is committed.
  - **`digging.js`:** `createDigging(ctx) -> { tap(hit) -> boolean, applySave(save), update(dt), snapshot() }`.
    - **When a tap digs.** In `tapAt`, the order is: build mode first, then ghosts, then villagers, then `digging.tap(hit)`, then walk-to. `tap(hit)` handles the tap only when the hit voxel is a `mineCells()` cell (looked up by `x,y,z`), build mode is off, and no place is active. Otherwise it returns false and the tap falls through to walk-to.
    - **What a handled tap does:**
      - out of reach (`inReach`): it returns false, so the hero walks there;
      - `'tooHard'`: it toasts `say(LINES.tooHard)` and returns true;
      - `'noPick'`: it toasts `say(LINES.boulderNoPick)`;
      - `null`: it runs `dig`, commits, sets the voxel to air, calls `rebuildAround`, plays a 12-piece burst in the kind's colour and pops the hotbar slot.
    - **First finds.** The first sun-stone fires `beat('sun')` with its line. The first moon gem fires `beat('moon')` with `moonW` or `moonM` by `save.hero`.
    - **Grow-back.** On each commit where `mine.ore` gets shorter, the regrown voxels are set back, and the toast `say(LINES.regrow)` shows once per commit.
  - **`__den`:** `mine` (as `{ open, tier, rock, ore, seen }`), `mineCells` (the list), and `digTap(i)`, which builds a hit for cell `i` and takes the same path as a real tap, reach included.

- [ ] **Step 1: Write the failing tests.**
  - In `village.test.mjs`: `digby: the welcome line first, nothing to buy, and the 60 fps walk past him at 4.3 and 6.45 u/s changes nothing in the save`.
  - In `mine.test.mjs`: `a dig tap's decision`, through an exported pure `digDecision(save, feet, cell) -> 'walk'|'say:tooHard'|'say:noPick'|'dig'`. It covers in reach, out of reach, too hard, no pick, dug (which gives 'walk') and closed.
- [ ] **Step 2: Run** `node --test games/den-island/test/mine.test.mjs games/den-island/test/village.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** Digby, `digging.js` and the `tapAt` wiring.
- [ ] **Step 4: Run** both tests. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.** Use Willis with the boulder open and the Twig Pick, at `?q=low`.
  - **Welcome.** Walk to Digby. The talk panel shows the welcome line, and `mine.seen` gets 'enter'.
  - **A real dig.** Teleport next to a room 1 rock lump. A real click on its projected centre digs it: stone +1, and the voxel is air. Click the sun-stone behind it: sunstone +1, and the Chowdie line shows once.
  - **From far away.** A click on a lump 6 away walks the hero toward it and digs nothing.
  - **Through a wall.** A click on the projected point of a treasure still behind its lump hits the lump, not the treasure.
  - **Too hard.** Clicking a tough door cell with the Twig Pick shows Digby's line and digs nothing.
  - **The floor and outside the mine.** Clicking the mine floor walks. Clicking village ground walks. Neither digs.
  - **Mined stone fills the house.** With the cottage needing stone, the checklist count falls after digging.
  - **Grow-back.** Dig 2 sun-stones, then pass a River stage through the existing speed hooks. `mine.ore` is empty again, both voxels are back, and Digby's regrow toast shows.
  - **Reload.** Dug cells stay dug, and the counts are kept.
  - **Visibility.** Digby and one lump per room are `seen` on screen and not occluded on all three sizes.
  - **Perf.** At `MINE_INSIDE` with the start camera, within 1.3×.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 7: Commit** "Den Island 2 wave 2: digging and Digby".

### Task 5: Potions, Fizz and the dark deep room

**Files:**
- Create: `games/den-island/js/potions.js`, `games/den-island/test/potions.test.mjs`
- Modify: `games/den-island/js/economy.js`, `games/den-island/js/market.js`, `games/den-island/js/layout.js` (`VILLAGERS` + fizz), `games/den-island/js/characters.js`, `games/den-island/js/village.js`, `games/den-island/js/digging.js`, `games/den-island/js/hud.js`, `games/den-island/js/main.js`, `games/den-island/js/blocks.js` (potion icons), `games/den-island/index.html`, `games/den-island/style.css`
- Test: `games/den-island/test/economy.test.mjs`, `games/den-island/test/village.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: `POTION_IDS`, `addPotion`, `dropPotion` (Task 1); `itemState`, `buy`, `makeShop({stall})` (Task 3); `MINE_ROOMS`, `beat`, `say` (Task 2); wave 1 `floorAt`, `tryMove`, `settle`, the place `active` flag, and `dwellStep`/`DWELL`.
- Produces, from `potions.js` (pure):
  - `POTIONS`:
    ```
    zoom:   { name: 'Zoom Juice', secs: 60, speed: 1.5 }
    bouncy: { name: 'Bouncy Tea', secs: 60, stepUp: 2 }
    glow:   { name: 'Glow Drink', secs: 90, glow: true }
    ```
  - `drink(save, effect, id) -> effect|null`, where effect is `{ id, left }`. It returns null when the potion isn't carried or another is already active. One potion at a time.
  - `tick(effect, dt) -> { effect: effect|null, ended: id|null }`
  - `mods(effect, inPlace) -> { speed, stepUp, glow }`. The neutral value is `{ 1, 1, false }`, and it is always neutral when `inPlace`.
  - The potion is removed from the save (`dropPotion`) only when its effect ends. A reload mid-effect keeps the potion, so nothing is lost.
- Produces, from `economy.js`: three Fizz items, `{ id: 'potion-zoom'|'potion-bouncy'|'potion-glow', potion, stall: 'fizz', price }`, at the pacing-table prices. `itemState` is `'have'` while that potion is carried. `buy` uses `addPotion`.
- Produces, from the village side:
  - `VILLAGERS` gains `{ id: 'fizz', name: 'Fizz', role: 'potions', x, z }` in the village square. `VILLAGER_LOOKS.fizz` is a green frog with a little apron.
  - `lineFor('fizz')` says "Bubble, bubble! Want a potion?" and has the action `potions` "Potions", which opens `makeShop({ stall: 'fizz' })`.
  - The first potion bought toasts "Fizz: Bubble, bubble! Drink it and see what happens!" (the story line, through `beat('potion')`).
- Produces, from `hud.js`:
  - `#potionBar`: one 44 px button per carried potion, with its icon. Tapping one emits `'drink'`.
  - While a potion is active, its button shows a draining ring, and the other buttons are disabled.
  - `#dark`: a full-screen radial vignette overlay with `pointer-events: none`. `setDark(0..1)` sets its opacity, up to 0.45 at most.
- Produces, from `main.js`:
  - Movement uses `SPEED * mods.speed`. `tryMove` and `settle` pass `feet + mods.stepUp − 1` to `floorAt`.
  - With Bouncy Tea the hero rig bobs (no bob with reduced motion).
  - With Glow Drink the hero has one additive glow sprite.
- Produces, from `digging.js`, the dark deep room:
  - Inside `MINE_ROOMS[2]` (room 3) with no glow, `hemi.intensity` and `sun.intensity` ease (over 0.5 s) to 0.35× their base, and `setDark(1)`.
  - With glow, they ease to 0.85×, and `setDark(0.2)`.
  - Moon gem cells within 8 of the hero sparkle, drawn as one `Points` object.
  - The first time glow is active inside room 3, it toasts "Chowdie: Whoa, we're glowing! Now we can see!" (`beat('glow')`).
  - Digging in the dark works the same. The glow only makes it nicer.
- Produces, from `__den`: `effect` (as `{ id, left }` or null), `drink(id)` (the same path as the button), `effectSkip(s)` (test only), and `light` (as `{ hemi, sun, dark }`).

- [ ] **Step 1: Write the failing tests** in `potions.test.mjs`:
```js
test('drink needs the potion carried and nothing else active', () => {
  const s = addPotion(addPotion(emptySave('p1'), 'zoom'), 'glow');
  const e = drink(s, null, 'zoom'); assert.deepEqual(e, { id: 'zoom', left: 60 });
  assert.equal(drink(s, e, 'glow'), null); assert.equal(drink(emptySave('p1'), null, 'zoom'), null);
});
test('tick ends the effect exactly once', () => {
  let r = tick({ id: 'glow', left: 1 }, 0.6); assert.equal(r.ended, null);
  r = tick(r.effect, 0.6); assert.equal(r.effect, null); assert.equal(r.ended, 'glow');
});
test('mods are neutral inside a place and with no potion', () => {
  assert.deepEqual(mods({ id: 'zoom', left: 5 }, false), { speed: 1.5, stepUp: 1, glow: false });
  assert.deepEqual(mods({ id: 'zoom', left: 5 }, true), { speed: 1, stepUp: 1, glow: false });
  assert.deepEqual(mods(null, false), { speed: 1, stepUp: 1, glow: false });
});
test('every potion lasts 90 s or less, and no name is a Minecraft word', () => { /* ... */ });
```
Add to `economy.test.mjs`: `potions sell at Fizz only, one carried at a time, and fit the price rules`. Add to `village.test.mjs`:
- `walking past the Hawker blocks at Zoom speed (6.45 u/s) from four sides never drops; stopping still does`, with the wave 1 harness and `v` = 6.45;
- `walking past Fizz and Digby at 6.45 u/s changes nothing`.
- [ ] **Step 2: Run** `node --test games/den-island/test/potions.test.mjs games/den-island/test/economy.test.mjs games/den-island/test/village.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** the Task 5 interfaces.
- [ ] **Step 4: Run** those tests. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.**
  - **Willis buys Zoom Juice.** He has 100¢ and pays 20¢ + 10¢ at Fizz. The potion bar shows it, and Fizz's first-potion toast shows. The Zoom row then says "You have this."
  - **Zoom.** Drink it. A 2 s keyboard walk covers at least 1.4× the distance of a 2 s walk without it. `effectSkip(60)` ends it: the potion has left `inventory.potions` and the speed is back to normal.
  - **Reload mid-effect.** The potion is still carried and no effect is active.
  - **Inside a place.** Drink Zoom, then enter the Hawker Stall: `__den.effect` is still counting down, but a walk across a block at full speed drops nothing, and the place runs as in wave 1.
  - **Bouncy.** Drink Bouncy Tea in room 2. `walkTo` the ledge top arrives (60 s wait), and the ledge sun-stone can be dug. Without the tea, the same walk stops at the ledge foot.
  - **Glow and the dark.** Teleport into room 3: `__den.light.dark > 0.9`, and the hemi intensity is under 0.4× base. Drink Glow Drink: dark < 0.25, the glow toast shows once, and the sparkle `Points` is visible.
  - **Phone 390×844.** The potion bar, pick badge, hotbar and stick don't overlap, every button is at least 44 px, and the vignette doesn't block taps (a ground tap still walks).
  - **Perf.** In room 3 with glow, within 1.3×.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 7: Commit** "Den Island 2 wave 2: potions, Fizz and the dark deep room".

### Task 6: Baddie Daddy's workshop, and the wave 2 sweep

**Files:**
- Modify: `games/den-island/js/world.js` (the workshop voxels), `games/den-island/js/village.js`, `games/den-island/js/mine.js` (`LINES.workshop`, `LINES.beeping`)
- Test: `games/den-island/test/village.test.mjs`, `games/den-island/test/world.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: `WORKSHOP` (Task 2), `lineFor('digby')` (Task 4), `beat`, `say`.
- Produces:
  - **`world.js`:** a small blocky workshop at `WORKSHOP`, built from plank, brick and stone, with a stone chimney. Its door is shut (no way in, a wave 3 hook). It doesn't block any path in the `reachable` tests.
  - **`village.js`:**
    - **Smoke.** Grey puffs rise from the chimney, as one `Points` object of 8 particles. They are hidden past `CULL_FAR` and slowed with reduced motion.
    - **Clanks.** Every 6 to 10 s, the chimney top gives a short wobble. There is no sound.
    - **Chowdie.** The first time the hero comes within 6 of the workshop, Chowdie toasts "Did you hear that beeping?" (`beat('beeping')`). Walking near only shows a line.
  - **`mine.js`:**
    - `LINES.workshop = { who: 'Digby', say: "Those clanks come from Baddie Daddy's workshop. What is he building?" }`
    - `LINES.beeping = { who: 'Chowdie', say: 'Did you hear that beeping?' }`
  - **Digby.** `lineFor('digby')` says the workshop line once `mine.seen` has 'enter'.

- [ ] **Step 1: Write the failing tests.**
  - `village.test.mjs`: Digby's second line is the workshop line; the beeping beat fires once; neither line has "=".
  - `world.test.mjs`: the workshop chimney stands within 12 of the boulder; every wave 1 and wave 2 reachability test still passes with the workshop built.
- [ ] **Step 2: Run** `node --test games/den-island/test/village.test.mjs games/den-island/test/world.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** the workshop, the smoke, and the lines.
- [ ] **Step 4: Run** those tests. Expected: PASS.
- [ ] **Step 5: Add the e2e sweep.**
  - **Visibility.** On desktop, iPad and phone, each of these is `seen` on screen and not occluded from its approach: the chimney, Fizz, Digby, the boulder spot, one lump per room, each door, and the ledge sun-stone.
  - **Guest.** A guest who buys a pick, breaks the boulder, digs, sells and buys a potion writes only to `denIsland:guest`, and there are no `denStars:` keys in localStorage.
  - **Megan's money lines.** Every price and sell line she sees in this wave matches `/^\$\d+\.\d\d$/` where a price shows.
  - **Willis's money lines.** Every price he sees is a whole dollar or under $1: `/^(\$\d+|\d{1,2}¢)$/`.
  - **Wave 1 saves.** The v1 fixture and a wave 1 v2 fixture with a half-built cottage both load: the cottage cells are filled, `mine` has its defaults, and the boulder is in place.
  - **Perf.** The start, village, mine entrance and room 3 views are all within 1.3×.
- [ ] **Step 6: Run the full wave 2 verification.**
  - The node suite.
  - `node games/den-island/test/e2e.mjs`.
  - `python3 tools/den-levels.py && node tools/den-check.js --hub`. Expected: 5 checks, 0 failures.
  - Look at every new screenshot in `test/shots/` on all three sizes, including the dark room with and without glow.
- [ ] **Step 7: Commit, then open the PR.** Commit "Den Island 2 wave 2: workshop smoke and the wave 2 sweep". Then push and open one PR to `main` for wave 2 with `gh api` REST. List what wave 2 delivers against each bullet of the spec's "Wave 2" section, and include the pacing table.
