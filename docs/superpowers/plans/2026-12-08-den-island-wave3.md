# Den Island 2, Wave 3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wave 3 of Den Island 2. It adds:
- Baddie's quest: Baddie scoots into the village for help once the mine is open;
- runaway robots in the wild areas: friendly Tidybots and Beep-Beeps, and haywire Frostbots, Sparkbots, Clunkbots and Wobblebots that are **rebooted**, never destroyed;
- swords (Mommy's shop, three tiers) and staffs (Immortal Dash, three elements);
- spells that pause the game for one question: **ice = Chinese, fire = English, earth = Science** (for P1, life science or music);
- Chowdie fighting alongside (a stun bonk) and giving spell hints;
- the Robo-Daddy boss;
- the first pre-made voices in Den Island, for the wave 3 lines and the spell questions.

A knock-back returns the hero to the village with the save intact.

**Architecture:**
- The rules live in pure modules that Node can test:
  - `quest.js`: the quest stage, the mine adapter and the wave 3 lines;
  - `fight.js`: robot kinds, tools, hits, casts, bounces and the fight odds;
  - `spells/`: six static question banks and the picker;
  - `voice.js` (pure half): clip keys, the same as the Den decks'.
- The browser modules turn those rules into meshes, taps and DOM panels:
  - `robots.js`: one instanced fleet for every robot;
  - `spellpanel.js`: the paused question panel;
  - `boss.js`: Robo-Daddy and his arena;
  - `voice.js` (browser half): plays clips only, never the device voice.
- Every action is a direct tap, as in wave 1. The only walk-on trigger is picking up a dropped block, through the Hawker's stop-to-drop `dwellStep`.
- Robots are cheap: six `InstancedMesh` draw calls for the whole fleet, AI updates only near the camera, and distance culling.

**Tech Stack:** three.js 0.160.0 (vendored), ES modules with no build step, `node --test`, Playwright (`require('playwright')`), and `tools/den-voices.js` (xAI text-to-speech, ffmpeg) for the clips.

**Spec:**
- `docs/superpowers/specs/2026-12-08-den-island-village-design.md`: sections "Wave 3", "Save format" and "Settled after the builder check".
- `docs/superpowers/specs/2026-12-08-den-island-story.md`: section 4 and the cast list. Every voiced line comes word for word from section 4.
- Builds on `docs/superpowers/plans/2026-12-08-den-island-wave1.md` (its Interfaces names) and on wave 2 (mining and potions), whatever names it shipped.

**Prerequisite.** Waves 1 and 2 are merged to `main` before Task 1 starts (spec "Rollout"). This plan does not assume wave 2's exact names. Task 1 reads them from the merged code and pins them in one place, `quest.js` `mineOpen`. Task 6 does the same for any tool selector wave 2 added.

## Global Constraints

**Platform**
- Static GitHub Pages. three.js 0.160.0 is vendored. Plain ES modules, no build step.
- Works on iPad (touch) and on a laptop (keys and mouse). Every tap target is at least 44 px. The phone layout at 390×844 works.

**Frame rate**
- The baseline is the one wave 1 recorded: `games/den-island/test/perf-baseline.json`.
- Draw calls and triangles stay within 1.3× of that baseline at four views: the start view, the village, a robot zone and the boss arena. Use distance culling, and never raise the 1.3 limit.
- **Robots must be cheap:**
  - the whole fleet is six `InstancedMesh` draw calls, with per-instance colour and no shadows;
  - robots more than `CULL_FAR` from the camera get a zero-scale matrix;
  - AI and matrices update only within `ACTIVE_R = 40` of the camera.
- Robo-Daddy is one small rig (at most 14 meshes) that exists only within 30 of the arena.
- The automatic quality step-down stays, and so does `?q=low|high`.

**Saving**
- The save key stays `denIsland:<child>`, and `SAVE_VERSION` stays 2.
- Wave 1 already added the fields wave 3 needs (`inventory.tools`, `unlocks`). Wave 3 adds `robots`, `bestiary` and `robotQuest` with per-field salvage defaults, so a wave 1 or wave 2 save loads with nothing lost and needs no migration.
- **Losing never touches the save.** A knock-back moves the hero to the village and refills the bounces. It writes nothing.

**Stars**
- Guests earn no DenStars; parents may.
- Wave 3 adds one key: a first-time bonus for rebooting Robo-Daddy, `bonus:<STAR_PATH>:robo-daddy`, through `DenGame.bankStars`.
- Spell questions bank no stars.

**Wording and content**
- MOE wording rules for anything the child reads:
  - one "=" per line;
  - more/fewer for groups, greater/smaller for numbers;
  - no rounding or ≈ at P1–P3;
  - hints never give the answer.
- **Exactly one right answer per spell question.** Each question has its answer among its options exactly once, the options are all different, and a reviewer reads every item.
- **Hints never give the answer.** A hint points to the picture, the first sound or the rule. It never contains the answer text, and it never describes only the answer.
- Prices follow wave 1:
  - Willis (P1): whole dollars, or cents under $1. Written through `moneyText(c, 'p1')`.
  - Megan (P3): $x.yz.
- **Nothing scary for a 6-year-old:**
  - robots are cute and blocky, with round eyes and no teeth or red glowing eyes;
  - a hit is a cartoon "boing" with stars, and there are no damage numbers and no hearts;
  - a rebooted robot spins, beeps "thank you" and turns its lights green;
  - nothing is destroyed;
  - a knock-back is a soft white fade and Chowdie's line.
- **Names.** No Minecraft names, mobs, items, phrases or sounds. Our own items are the Foam Sword, Bamboo Sword, Star Sword, Ice Staff, Fire Staff and Earth Staff. Question items name no children except Mei, Zack, Arjun and Hana.
- **Baddie and Baddie Daddy** look and talk as in the Den decks:
  - their colours come from `daddy()` and `baddie()` in `maths/boss-maths.html`, and Baddie's portrait is `img/crew/baddie.webp`;
  - Baddie Daddy says "Ho ho ho!" and is proud of his gold cane;
  - their voices are the decks' cast voices, `baddie` and `daddy`;
  - they are silly friends who need help, not enemies.

**Voice**
- **Every voiced line has a clip.**
  - `voice.js` plays only clips listed in `audio/den-island.js`. It never falls back to the device voice.
  - Code can voice only by line id (`sayLine`) or by a bank item (`sayItem`). There is no raw-text say.
- **A live value the child creates is never voiced.** That covers typed or tapped answers ("Not 马."), counts, coins and robot tallies. They are shown as text only.
- `{hero}` is not a live value: the clips exist for both Wala and Flamecharge.
- Making clips needs `XAI_API_KEY` in the environment. The key is never written anywhere.

**Den Island 1 and wave 1 review lessons** (each one applies to every task)
- Walking past an object never acts on it. Actions are direct taps, or the stop-to-drop dwell rule (`dwellStep`, `DWELL = {speed: 0.6, time: 0.3}`), proven with 60 fps walk simulations at 4.3 u/s.
  - The one deliberate exception is a haywire robot's contact bounce, which is the danger of the wild.
- Every interactive piece is visible and readable on desktop 1280×800, iPad (gen 7) and phone 390×844, with an e2e projection check that also tests occlusion (`__den.seen`).
- `leave()` and `close()` reset everything. Closing a panel, walking away, a knock-back or a level switch clears all cast, pay and scene state.
- Keep the e2e fast with `?q=low`, `__den.teleport`, the `speed` act hooks and `__den` state hooks. Use generous waits (60 s) on real walks.
- Pausing really pauses. While the spell panel or a scene is open, robots, the hero, Chowdie, bounce refill and drop timers do not move. The e2e proves it.

**Before every commit**
- The node suite passes: `node --test games/*/test/*.mjs games/den-island/test/*.mjs games/shared/test/quit-during-delay.test.mjs`.
- The e2e passes: `node games/den-island/test/e2e.mjs`.
  - It blocks `https://script.google.com/**`.
  - It stubs `HTMLMediaElement.prototype.play` to log the clip src into `window.__denVoiceLog`, and plays nothing.
  - New sections are numbered so `DEN_ONLY` can run them alone.
- The hub check passes: `python3 tools/den-levels.py && node tools/den-check.js --hub`, with 5 checks and 0 failures.
- No model identifiers in code, commits or PRs.
- Every commit ends with:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01Kw1wEm86bZXpPpoZo8FUTd
  ```
- Commit after each task. After Task 10, open one PR to `main` with `gh api` REST.

## Review Focus

1. **A child guessing spell answers.** Taps cannot make guessing impossible, so the rules make it lose.
   - A pure guesser is knocked back in most fights, and an 85% child wins nearly all of them.
   - Pinned in Task 2 by the exact `winChance` odds at both levels. The thresholds are fixed; the builder tunes `BARS` and `BOUNCES`.
2. **A knock-back, reload, level switch or walk-away in the middle of a cast, a scene, a sword bonk or the boss.**
   - The save is deep-equal before and after a knock-back.
   - No panel stays open, and nothing is charged or rebooted twice.
   - The boss resumes at the start of its current phase.
   - Pinned in Task 5 (knock-back save), Task 7 (reload and level switch mid-cast) and Task 9 (knock-back mid-boss).
3. **A wave 1 or wave 2 save, or a save with odd wave 3 fields.**
   - The new fields salvage per field, and unknown robot ids are dropped.
   - The Toffee bump repair is not counted in `allNeeds` before the bump happens.
   - Pinned in Task 1 (salvage) and Task 8 (`allNeeds` before and after the bump).
4. **A spell question that is wrong for the child's level, has two right answers, or leaks the answer in its hint, picture or voice.**
   - The bank tests check shape and leaks.
   - A reviewer reads every item against its source deck.
   - Reading items never voice their options.
   - Pinned in Tasks 3 and 4.
5. **A phone in portrait with the spell panel, the scene panel, the tool belt and the bounce pips all showing.** Nothing overlaps the hotbar or stick, everything stays inside 390×844, and every button is at least 44 px. Pinned in Tasks 6, 7 and 8 (phone e2e).

---

## File structure

```
games/den-island/js/
  state.js        MODIFY  robots, bestiary, robotQuest fields: emptySave, clone, salvage
  layout.js       MODIFY  ROBOT_ZONES, ROBOT_SPAWNS, WORKSHOP, ARENA, DASH_SPOT, BADDIE_SPOT, DADDY_SPOT, TOFFEE_BUMP
  quest.js        CREATE  PURE: mineOpen (the wave 2 adapter), robotStage, startQuest, markSeen/markFixed, LINES, lineText, saidOnce
  voice.js        CREATE  pure: denKey, denParts, voiceLines(); browser: createVoice (clips only)
  fight.js        CREATE  PURE: KINDS, TOOLS, BARS, BOUNCES, swordBonks, castOutcome, applyCast, applyBonk, bounce, chowdieHelp, winChance
  spells/
    spells.js     CREATE  PURE: ELEMENTS, bankFor(level, element), pickItem, checkItem, hintText
    p1-ice.js p1-fire.js p1-earth.js p3-ice.js p3-fire.js p3-science.js   CREATE  PURE data (30 items each)
  robots.js       CREATE  browser: instanced fleet, wander/approach AI, bounces, knock-back, drops, reboot animation
  spellpanel.js   CREATE  browser DOM: #spellPanel (pause, question, hint, retry, Chowdie help, speaker)
  boss.js         CREATE  browser: the workshop arena, Robo-Daddy rig and phases, the argument scene
  portraits.js    CREATE  SVG strings: baddieDaddy(), roboDaddy(), dash(), ported from the decks
  characters.js   MODIFY  makeBaddie (on a scooter), makeBaddieDaddy, makeDash, makeRoboDaddy
  economy.js      MODIFY  TOOL_SHOP (swords), STAFF_SHOP (staffs), buy() for tools, COMING_SOON without sword and staff
  market.js       MODIFY  makeShop takes a stock() and a title
  village.js      MODIFY  dash, baddie, baddieDaddy talk; the Toffee bump
  sites.js        MODIFY  'repair:toffee2', gated on robotQuest.bumped
  hud.js          MODIFY  #belt, #bounces, #helpBtn, #voiceBtn, showTalk portrait, showScene
  main.js         MODIFY  ctx.paused; wiring; __den hooks
games/den-island/index.html, style.css   MODIFY  the new DOM and the <script src="../../audio/den-island.js">
games/den-island/test/
  quest.test.mjs fight.test.mjs spells.test.mjs voice.test.mjs robots.test.mjs   CREATE
  state.test.mjs world.test.mjs economy.test.mjs village.test.mjs e2e.mjs   MODIFY
tools/den-voices.js   MODIFY  --lines mode, CAST robot/robodaddy/toffee, exports denKey/denParts
audio/den-island/*.mp3, audio/den-island.js   CREATE (generated in Task 10)
```

## Prices and pacing (the arithmetic)

**Prices** (cents; the P1 and P3 rules are wave 1's tests):

| id | gives | sold by | p1 | p3 |
|---|---|---|---|---|
| `sword-foam` | Foam Sword | Mommy | 100 | 95 |
| `sword-bamboo` | Bamboo Sword | Mommy | 200 | 190 |
| `sword-star` | Star Sword | Mommy | 300 | 285 |
| `staff-ice` | Ice Staff | Immortal Dash | 200 | 185 |
| `staff-fire` | Fire Staff | Immortal Dash | 200 | 185 |
| `staff-earth` | Earth Staff | Immortal Dash | 200 | 185 |

**What the boss needs.** Every kind must be rebooted, so the child needs the three staffs and any sword (Chowdie's help also counts towards a Wobblebot). That is $7 at P1 and $6.50 at P3.

**Coins a session after the cottage.**
- Spare blocks from the places (wave 1's table) sell for $3.00 at P1 (30 × 10¢) and $4.20 at P3 (18 × 10¢ + 7 × 20¢ + 5 × 20¢).
- Robot gifts add up to 12 blocks a session plus 2 for each first reboot: about $1.20 to $2.40 more.
- Wave 2's ore sales come on top, and are not counted here.

**Sessions to the boss.**
- The first staff ($2) is bought in the first wave 3 session, so fighting starts at once.
- The whole kit takes about 2 sessions at P3 and 2 to 3 at P1.
- The 12 haywire robots take about 24 good casts plus bonks. The boss needs one of each kind, not all twelve.
- No step needs grinding. Prices may be tuned, but the P1 and P3 price rules stay.

---

### Task 1: Save fields, the quest model, the lines and the voice player

**Files:**
- Create: `games/den-island/js/quest.js`, `games/den-island/js/voice.js`, `games/den-island/test/quest.test.mjs`, `games/den-island/test/voice.test.mjs`
- Modify: `games/den-island/js/state.js`, `games/den-island/js/hud.js`, `games/den-island/js/main.js`, `games/den-island/index.html`, `games/den-island/style.css`, `tools/den-voices.js` (exports only)
- Test: `games/den-island/test/state.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: the v2 Save and `salvage` (wave 1 Task 1); wave 2's mine-open field, whatever it is.
- Produces, from `state.js`. `emptySave` gains:
  ```
  robots: { rebooted: [] },                      // robot ids, e.g. 'frost-2'
  bestiary: { seen: [], fixed: [] },             // kinds: KIND_IDS
  robotQuest: { started: false, bumped: false, bossDone: false, said: [] }   // said: line ids played once
  ```
  - `KIND_IDS = ['tidybot', 'beepbeep', 'frostbot', 'sparkbot', 'clunkbot', 'wobblebot']`.
  - Salvage rules:
    - `rebooted` keeps unique strings matching `/^[a-z]+-\d+$/`;
    - `seen` and `fixed` keep `KIND_IDS` members;
    - the three flags are `=== true`;
    - `said` keeps unique strings.
  - `clone` copies the new fields.
- Produces, from `quest.js` (pure; imports `state.js`):
  - `mineOpen(save) -> boolean`. **The only place that reads wave 2's field.** Step 0 sets it.
  - `robotStage(save) -> 'locked'|'waiting'|'robots'|'boss'|'done'`:
    - `locked`: the mine is not open;
    - `waiting`: the mine is open but the quest has not started;
    - `robots`: the quest has started and some haywire kind is not yet fixed;
    - `boss`: `frostbot`, `sparkbot`, `clunkbot` and `wobblebot` are all in `bestiary.fixed`, and `bossDone` is false;
    - `done`.
  - `startQuest(save) -> Save`, `markSeen(save, kind) -> Save`, `markFixed(save, robotId, kind) -> Save` (it adds the id to `rebooted` and the kind to `fixed`), `markSaid(save, lineId) -> Save`, `bossDone(save) -> Save`.
  - `LINES`: a frozen object of `id -> { who, text }`, or `{ who, w, m }` for the [W]/[M] pairs. `who` is the den-voices cast name: `otter` (Chowdie), `baddie`, `daddy`, `owl` (Immortal Dash), `mommy`, `toffee`, `robot` (any friendly or fixed robot) and `robodaddy`. `text` keeps `{hero}` where the story has it. The ids and copy are the story's section 4 table, **word for word**:

    | id | who | from the table row |
    |---|---|---|
    | `start.baddie`, `start.daddy`, `start.chowdie` | baddie, daddy, otter | Wave 3 starts |
    | `friendly.robot`, `friendly.chowdie` | robot, otter | First friendly robot |
    | `staff.dash` | owl | Staff bought |
    | `haywire.first` | otter | First haywire robot seen |
    | `sword.bounce` | otter | Sword bounces off |
    | `spell.first` | otter | First spell question |
    | `spell.reboot`, `spell.fixed` | otter, robot | Right answer, robot rebooted |
    | `spell.wrong` | otter | Wrong answer |
    | `chowdie.help` | otter | Asking Chowdie to help |
    | `knockback` | otter | Knocked back to the village |
    | `toffee.bump` | toffee | A robot bumped a house |
    | `boss.1`…`boss.4`, `boss.5` (w/m), `boss.6` | robodaddy, daddy, robodaddy, baddie, otter, mommy | Boss appears |
    | `boss.hit` | robodaddy | Robo-Daddy hit by a spell |
    | `boss.end.1`…`boss.end.4` | robodaddy, daddy, baddie, otter | Boss rebooted |

  - `lineText(id, hero) -> string`: picks `w` for wala and `m` for flamecharge, and fills `{hero}` with 'Wala' or 'Flamecharge'.
  - `saidOnce(save, id) -> boolean`.
- Produces, from `voice.js`:
  - Pure exports:
    - `denKey(who, s)` and `denParts(s)`, character for character the same as `tools/den-voices.js` (FNV-1a of `who|text`, base 36; English and Chinese parts).
    - `voiceLines() -> [{who, s}]`: the parts (through `denParts`) of every `LINES` entry for both heroes. Task 3 adds `bankVoice()` from `spells/spells.js` to it.
  - `createVoice({ dir, clips, enabled }) -> { sayLine(id, hero), sayItem(item, part), stop(), get enabled, setEnabled(b) }`, browser only.
    - It plays a line only when every part's key is in `clips`. Otherwise it is silent.
    - There is no export that takes free text.
    - `part` is `'prompt' | 'hint' | 'option:<i>'`. Options are voiced only when `item.sayOptions === true`.
- Produces, from `hud.js`: `#voiceBtn`, a 44 px speaker toggle. It is on by default and stored in `localStorage['denIsland:voice']` (try/catch). It emits `'voice'`.
- Produces, from `main.js`: `ctx.voice`, `ctx.sayLine(id)` (it passes `save.hero`), and `__den.voiceLog` (the e2e's play log).
- Produces, from `tools/den-voices.js`: `module.exports = { denKey, denParts: <the same split as CORE> }`. The CLI body runs only under `require.main === module`.

- [ ] **Step 0: Pin wave 2.** Read the merged wave 2 `state.js` and its plan. Write `mineOpen` against the field it sets when the boulder breaks. Write one quest test using a real wave 2 save shape for that field.
- [ ] **Step 1: Write the failing tests.**
  - In `state.test.mjs`:
    ```js
    test('a wave 2 save without wave 3 fields loads with the defaults and nothing else changed', () => {
      // take emptySave('p1','wala') with coins, plot, house fields set; delete robots/bestiary/robotQuest; round trip → old fields deep-equal,
      // robots {rebooted: []}, bestiary {seen: [], fixed: []}, robotQuest {started:false,bumped:false,bossDone:false,said:[]}
    });
    test('wave 3 salvage per field', () => {
      const bad = { ...S.emptySave('p3', 'flamecharge'), robots: { rebooted: ['frost-1', 'frost-1', 'x', 7, 'boss'] },
        bestiary: { seen: ['frostbot', 'creeper'], fixed: 'all' }, robotQuest: { started: 'yes', bumped: true, bossDone: 1, said: ['a', 'a', 3] } };
      const s = S.loadSave(store({ 'denIsland:megan': JSON.stringify(bad) }), 'megan');
      assert.deepEqual(s.robots.rebooted, ['frost-1']); assert.deepEqual(s.bestiary, { seen: ['frostbot'], fixed: [] });
      assert.deepEqual(s.robotQuest, { started: false, bumped: true, bossDone: false, said: ['a'] });
    });
    ```
  - In `quest.test.mjs`:
    - `robotStage` steps through all five stages, using fixtures built with `startQuest`, `markFixed` for the four haywire kinds, and `bossDone`;
    - `markFixed` is idempotent;
    - **every `LINES` text, with `{hero}` left as written, appears verbatim in `docs/superpowers/specs/2026-12-08-den-island-story.md`** (read with `fs`);
    - every `who` is one of the eight cast names;
    - `lineText('boss.end.2', 'wala')` is "Ho ho ho! Thank you, Wala! No more robots for me… maybe just one.";
    - `lineText('boss.5', 'flamecharge')` is the [M] line;
    - no line contains a Minecraft word. Use `BANNED = /minecraft|creeper|zombie|skeleton|enderman|nether|redstone|diamond sword|mob\b/i`, kept in `quest.js` and reused by every copy test.
  - In `voice.test.mjs`:
    ```js
    const T = createRequire(import.meta.url)('../../../tools/den-voices.js');
    test('the page and the tool make the same keys and parts', () => {
      for (const [who, s] of [['otter', 'Spell time! Answer the question to cast it.'], ['otter', 'Listen: 马. Which tone is it?'], ['daddy', 'Ho ho ho!']])
        { assert.equal(denKey(who, s), T.denKey(who, s)); assert.deepEqual(denParts(s), T.denParts(s)); }
    });
    test('voiceLines covers every line for both heroes and nothing with a digit the child made', () => {
      // every LINES id appears; boss.end.2 appears with Wala and with Flamecharge; no part contains '{'
    });
    test('voice.js has no free-text export', () => { /* Object.keys(await import('../js/voice.js')) has no say/speak */ });
    ```
- [ ] **Step 2: Run** `node --test games/den-island/test/quest.test.mjs games/den-island/test/voice.test.mjs games/den-island/test/state.test.mjs`. Expected: FAIL (the modules are missing).
- [ ] **Step 3: Implement the Task 1 interfaces.**
  - `index.html` loads `<script src="../../audio/den-island.js"></script>` with `onerror` ignored. When it is missing, `window.DEN_AUDIO` is undefined and the voice is silent.
  - Give `createVoice` one `Audio` element. A new line stops the old one.
- [ ] **Step 4: Run** the three node tests. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.**
  - `#voiceBtn` is visible and at least 44 px on all three sizes.
  - Toggling it persists across a reload.
  - `__den.sayLine('knockback')` with no manifest logs nothing in `__denVoiceLog`. That proves there is no device fallback.
  - The existing wave 1 and wave 2 sections still pass.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 7: Commit** "Den Island 2 wave 3: save fields, quest model, lines and voice player".

### Task 2: Fight rules (pure)

**Files:**
- Create: `games/den-island/js/fight.js`, `games/den-island/test/fight.test.mjs`

**Interfaces:**
- Consumes: `KIND_IDS` (Task 1).
- Produces, from `fight.js`:
  - `ELEMENT_COLOR = { ice: 0x6cc8ff, fire: 0xff8a30, earth: 0xa8743a, sword: 0xd8dde3 }`. Friendly lights are `0x5fd35f`.
  - `KINDS`:
    ```
    { tidybot:  { haywire: false, gift: 'stone' },
      beepbeep: { haywire: false, gift: 'plank' },
      frostbot: { haywire: true, weak: ['fire'],                       gift: 'brick' },
      sparkbot: { haywire: true, weak: ['ice'],                        gift: 'stone' },
      clunkbot: { haywire: true, weak: ['earth'],                      gift: 'plank' },
      wobblebot:{ haywire: true, weak: ['sword', 'ice', 'fire', 'earth'], gift: 'brick' } }
    ```
    Each kind is colour-coded by its weakness: the chest badge is `ELEMENT_COLOR[weak[0]]`.
  - `TOOLS`:
    - `{ id: 'sword-foam', type: 'sword', bonks: 3 }`, `{ id: 'sword-bamboo', type: 'sword', bonks: 2 }`, `{ id: 'sword-star', type: 'sword', bonks: 1 }`;
    - `{ id: 'staff-ice', type: 'staff', element: 'ice' }`, plus `staff-fire` and `staff-earth`.
    - `TOOL_NAMES` holds the display names from the price table.
  - `bestSword(tools) -> tool|null`: the owned sword with the fewest bonks.
  - `BARS = 2` (each haywire robot), `BOSS_PHASES = ['fire', 'ice', 'earth']` with `BOSS_BARS = 2` per phase, and `BOUNCES = 3`.
  - `OPTIONS = { p1: 3, p3: 4 }`, shared with Task 3.
  - `castOutcome(firstRight, retryRight) -> 'zap'|'stun'|'miss'`:
    - right first time is `zap`;
    - wrong first time then right is `stun`;
    - both wrong is `miss`.
  - `applyCast(robot, element, outcome) -> { robot, bounce: 0|1|2, rebooted, bounced: boolean }`. `robot` is `{ kind, bars, stunned }`.
    - An element the kind is not weak to returns `{ bounced: true }` and changes nothing.
    - `zap`: bars − 1, with no bounce.
    - `stun`: `stunned = STUN_S` (4) and bounce 1. The wrong first answer cost one bounce.
    - `miss`: bars + 1 up to `BARS`, and bounce 2.
    - `rebooted` is true when bars reach 0.
  - `applyBonk(robot, sword) -> { robot, bounced, rebooted }`.
    - It bounces off unless `weak` includes 'sword'.
    - Otherwise `robot.bonks = (robot.bonks || 0) + 1`, and it reboots when `bonks >= sword.bonks`.
  - `chowdieHelp(robot) -> robot`: sets `stunned = STUN_S`. A Wobblebot also gets `bonks + 1`. It never reboots a spell-weak robot on its own. `HELP_COOLDOWN = 20` s.
  - `bounce(state, now) -> state`: `{ left, lastHit }`. `left − 1`, floored at 0. `knockedOut(state)` is true when `left === 0`. `refill(state, now, haywireNear) -> state` adds 1 every `REFILL_S = 8` s once 8 s have passed since `lastHit` and no haywire robot is within 8.
  - `CONTACT = { r: 1.1, push: 2.5, cooldown: 1.5 }`.
  - `HAYWIRE_MOVE = { wander: 1.2, approach: 1.6, sense: 6, leash: 7 }`. The hero walks at 4.3, so every bounce can be avoided.
  - `winChance({ bars, bounces, options, pRight }) -> number`. This is the exact probability of rebooting a robot before the bounces run out, by recursion over `(bars, left)`, with retry odds `pRight` (the child) or `1 / (options − 1)` (the guesser). A guesser's `pRight` is `1 / options`.

- [ ] **Step 1: Write the failing tests** in `fight.test.mjs`:
```js
test('weakness: the sword bounces off Frostbot, Sparkbot and Clunkbot; Wobblebot takes the sword or any spell', () => {
  for (const k of ['frostbot', 'sparkbot', 'clunkbot']) assert.equal(applyBonk({ kind: k, bars: 2 }, TOOLS[0]).bounced, true);
  assert.equal(applyCast({ kind: 'frostbot', bars: 2 }, 'ice', 'zap').bounced, true);
  assert.equal(applyCast({ kind: 'frostbot', bars: 2 }, 'fire', 'zap').robot.bars, 1);
  assert.equal(applyCast({ kind: 'wobblebot', bars: 2 }, 'earth', 'zap').robot.bars, 1);
});
test('two zaps reboot; stun and miss cost bounces; a miss winds a bar back', () => { /* zap,zap → rebooted; stun → bounce 1, bars same; miss at 1 → bars 2, bounce 2 */ });
test('sword tiers: foam 3 bonks, bamboo 2, star 1; bestSword picks the strongest owned', () => { /* ... */ });
test('Chowdie stuns but never reboots a spell robot alone; he counts one bonk on a Wobblebot', () => { /* 10 helps on clunkbot → never rebooted */ });
test('guessing loses most fights; a child who is right 85% of the time wins nearly all', () => {
  const guess = o => winChance({ bars: BARS, bounces: BOUNCES, options: o, pRight: 1 / o });
  assert.ok(guess(3) <= 0.40, guess(3)); assert.ok(guess(4) <= 0.25, guess(4));
  for (const o of [3, 4]) assert.ok(winChance({ bars: BARS, bounces: BOUNCES, options: o, pRight: 0.85 }) >= 0.95);
});
test('bounces: three hits knock out; refill waits 8 s and needs no haywire near', () => { /* ... */ });
```
- [ ] **Step 2: Run** `node --test games/den-island/test/fight.test.mjs`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `fight.js`. If the odds test fails, tune `BARS` and `BOUNCES`, never the thresholds, and record the final odds in a comment.
- [ ] **Step 4: Run** the fight test. Expected: PASS.
- [ ] **Step 5: Commit** "Den Island 2 wave 3: fight rules".

### Task 3: Spell questions for P1 (ice, fire, earth) and the picker

**Sourcing (the call).** The banks are static, checked-in data written from the Den's own decks. They are not read from the decks at runtime, because:
- deck quizzes lean on their slide's drawing and HTML;
- only fixed data can be proven to have one right answer;
- only fixed data can have clips made ahead.

Each item cites the deck that teaches it in `src`. P1 earth is written fresh (`src: 'fresh'`), following `science/sci-01`, `sci-03`, `sci-04` and `sci-05` for the life science. The `music/` decks are Grade 5 theory, so they are too hard to adapt for P1, and the music items are fresh too.

**Files:**
- Create: `games/den-island/js/spells/spells.js`, `games/den-island/js/spells/p1-ice.js`, `games/den-island/js/spells/p1-fire.js`, `games/den-island/js/spells/p1-earth.js`, `games/den-island/test/spells.test.mjs`
- Modify: `games/den-island/js/voice.js` (wire `bankVoice` into `voiceLines`)

**Interfaces:**
- Consumes: `OPTIONS` (Task 2), `BANNED` (Task 1).
- Produces, from each bank: `export default [Item]`, with 30 items. An Item is:
  ```
  { id: 'p1-ice-07', topic: 'tones'|'words'|'sounds'|'sight'|'naming'|'sentences'|'living'|'plants'|'animals'|'body'|'music'|…,
    kind: 'choose'|'find',           // 'find': the prompt names the target on purpose (e.g. a sight word), so its options are never voiced
    prompt: 'Which word means fish?', say?: 'text to voice when it differs from prompt',
    pic?: '🐟',                      // a picture-led P1 item; never voiced
    options: ['鱼', '马', '猫'], answer: '鱼',
    hint: 'Look at the picture. Which word has the water lines on its left?',
    sayOptions?: true,               // only for listening items (tone names, science words), never for reading items
    src: 'chinese/cn06.html' | 'fresh' }
  ```
- **What each P1 bank holds:**
  - `p1-ice`: 15 pinyin items from `py01` and `py02`, covering initials, single and double vowels, nose vowels and tones. For tone items, the prompt voices a character and the options are tone names. There are also 15 P1 Chinese word items from `cn01`–`cn08`, matching a meaning with the help of a picture to the right characters.
  - `p1-fire`: from `p1-eng01`–`04`:
    - letter sounds (8): the first sound, the vowel in the middle;
    - sight words (8), as `kind: 'find'`;
    - naming words (7);
    - first sentences (7): the capital letter, the full stop, a word that completes the sentence.
  - `p1-earth`: 18 life science items (alive or not, what plants need, plant parts, animal homes and coverings, body parts and senses) and 12 music items (loud or soft, high or low, fast or slow, how an instrument is played, claps in a word). All are picture-led, short and read aloud.
- Produces, from `spells.js`:
  - `ELEMENTS = ['ice', 'fire', 'earth']`.
  - `bankFor(level, element) -> Item[]`. The P3 banks are wired in Task 4. Until then P3 throws "not yet".
  - `pickItem(bank, recent, rng) -> Item`:
    - never one of the last `min(10, bank.length − 1)` ids in `recent`;
    - an item missed this session comes back after at least 5 others;
    - the option order is shuffled with `rng`, and `answer` is kept by value.
  - `checkItem(item, choice) -> boolean`.
  - `hintText(item) -> string`.
  - `bankVoice() -> [{who: 'otter', s}]`: every item's `say ?? prompt` (when `kind !== 'find'`; a find item voices `say`, which must name the target the way a teacher would) and `hint`, and every option where `sayOptions`.
- **Who voices the questions.** Chowdie (`otter`) reads every question, like the decks' narrator.

- [ ] **Step 1: Write the failing tests** in `spells.test.mjs`. The checks run on every bank `bankFor` knows:
```js
const BANKS = () => ELEMENTS.flatMap(e => ['p1', 'p3'].flatMap(l => { try { return [[l, e, bankFor(l, e)]]; } catch { return []; } }));
test('shape: 30 items, unique ids, options per level, the answer exactly once, all options different', () => {
  for (const [l, e, bank] of BANKS()) { assert.equal(bank.length, 30, l + e);
    for (const it of bank) { assert.equal(it.options.length, OPTIONS[l], it.id); assert.equal(it.options.filter(o => o === it.answer).length, 1, it.id);
      assert.equal(new Set(it.options.map(o => o.trim().toLowerCase())).size, it.options.length, it.id); } }
});
test('no leaks: the hint never contains the answer; the prompt and say only on a find item', () => {
  // case-insensitive includes on hint, prompt, say (skip prompt/say when kind === 'find'); also no option-index words like "the first one"
});
test('copy rules: one "=" a line at most, no ≈, no BANNED word, names only from the allowed list', () => {
  // capitalised words not at sentence start must be in ALLOWED = Mei Zack Arjun Hana Chowdie Wala Flamecharge Mommy Singapore Monday…Sunday, plus words inside the item's Chinese text
});
test('P1 items are short and read aloud: prompt ≤ 60 characters; every earth item has a pic', () => { /* ... */ });
test('every src is a deck that exists, or "fresh" for P1 earth only', () => { /* fs.existsSync(path.join(root, it.src)) */ });
test('reading items never voice their options', () => { /* every item with topic in sight|words|naming|sentences → !sayOptions */ });
test('pickItem never repeats the recent ones and keeps the answer through the shuffle', () => { /* 500 picks with a seeded rng */ });
test('bankVoice holds no answer-revealing option on a reading item', () => { /* ... */ });
```
- [ ] **Step 2: Run** `node --test games/den-island/test/spells.test.mjs`. Expected: FAIL (module not found).
- [ ] **Step 3: Write `spells.js` and the three P1 banks.**
  - Read each `src` deck's Learn slides and quiz before writing its items. Use the deck's words, at the deck's level.
  - Distractors are clearly wrong for a child who knows the topic, and never a second right answer. For example:
    - no "a whale lives in water" next to "a fish lives in water";
    - no tone question on a neutral-tone syllable.
  - Hints state a rule or what to look at, and are true whatever the options are. For example:
    - "First tone stays high and flat. Listen to how the voice moves." is good;
    - "It dips down and goes up." is not, because it describes only the answer.
- [ ] **Step 4: Run** the spells test and `voice.test.mjs`. Expected: PASS.
- [ ] **Step 5: Run** `node -e` to print every P1 item as `id | prompt | options | answer | hint | src`. Read the whole list once for one-right-answer and level, and attach it to the commit message body as "read: 90 items".
- [ ] **Step 6: Commit** "Den Island 2 wave 3: P1 spell questions".

### Task 4: Spell questions for P3 (ice, fire, science)

**Files:**
- Create: `games/den-island/js/spells/p3-ice.js`, `games/den-island/js/spells/p3-fire.js`, `games/den-island/js/spells/p3-science.js`
- Modify: `games/den-island/js/spells/spells.js` (wire P3 into `bankFor`)
- Test: `games/den-island/test/spells.test.mjs` (unchanged: it now covers six banks)

**Interfaces:**
- Consumes: the Item shape, `bankFor`, and the Task 3 tests.
- **What each P3 bank holds** (30 items each, 4 options, no `pic` needed):
  - `p3-ice`: from `chinese/p3cn01`–`03` and `megan-cn`:
    - radicals and phono-semantic characters (8): which radical, which meaning;
    - measure words (8): 个 只 条 张 本 把 朵 棵 辆 双 件 杯 碗;
    - AABB and ABB words (4);
    - sentence patterns (10): 因为…所以…, 一边…一边…, 先…再….
    Prompts may mix English and Chinese, and `denParts` splits them for the voice.
  - `p3-fire`: from `english/p3-eng01`–`04`:
    - past and present (8);
    - "Is it happening now?" (7);
    - subject–verb agreement (8);
    - answering in full sentences (7).
    Each is one sentence with a blank and four forms of one verb, or four answers of which only one is a full, correct sentence.
  - `p3-science`: from `science/p3-sci01`–`03`: living and non-living (10), plants (10), animals (10).

- [ ] **Step 1: Run** `node --test games/den-island/test/spells.test.mjs` after switching `bankFor` to the P3 files (still empty). Expected: FAIL (length 0).
- [ ] **Step 2: Write the three banks**, reading each `src` deck first.
  - For grammar items, check that exactly one option is correct English. For example, "Every one of the children ___ a hat." takes "has", and "have" must not also be acceptable.
  - For measure words, choose nouns with one standard 量词 at P3. For example, 鱼 takes 条, and 一只鱼 must not be among the options.
- [ ] **Step 3: Run** the spells and voice tests. Expected: PASS.
- [ ] **Step 4: Print and read all 90 P3 items**, as in Task 3 Step 5. Note "read: 90 items" in the commit body.
- [ ] **Step 5: Commit** "Den Island 2 wave 3: P3 spell questions".

### Task 5: Robots in the world

**Files:**
- Create: `games/den-island/js/robots.js`, `games/den-island/test/robots.test.mjs`
- Modify: `games/den-island/js/layout.js`, `games/den-island/js/main.js`, `games/den-island/js/hud.js`, `games/den-island/index.html`, `games/den-island/style.css`
- Test: `games/den-island/test/world.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes: `KINDS`, `CONTACT`, `HAYWIRE_MOVE`, `bounce`, `refill` and `knockedOut` (Task 2); `robotStage`, `markSeen`, `saidOnce` and `markSaid` (Task 1); `reachable`, `floorAt` and `CULL_FAR` (wave 1); `dwellStep` and `DWELL` (hawker.js); `award` (wave 1).
- Produces, from `layout.js` (first values; the builder picks the coordinates on the built map, and the tests pin the rules):
  - `ROBOT_ZONES = [{ id, x, z, r: 7 }]`: four zones on the wild edges.
  - `ROBOT_SPAWNS = [{ id, kind, zone }]`: `tidy-1..3`, `beep-1..2`, `frost-1..3`, `spark-1..3`, `clunk-1..3`, `wobble-1..3`. Each zone has a mix of kinds, and the first zone has one of each haywire kind.
  - `WORKSHOP = { x, z }`: Baddie Daddy's workshop by the mine hills. `ARENA = { x, z, r: 6 }`, next to it.
  - `DASH_SPOT`, `BADDIE_SPOT` and `DADDY_SPOT`: in the village square.
- Produces, from `robots.js`:
  - Pure exports:
    - `stepRobot(r, dt, hero, zone, rng) -> r`: a wander and approach step. It never leaves `zone.r + HAYWIRE_MOVE.leash`, it stands still while `stunned > 0`, and a friendly robot never approaches.
    - `contactHit(r, hero, now) -> boolean`, with the `CONTACT.cooldown` per robot.
    - `GIFTS = { every: 90, near: 10, perSession: 12, onReboot: 2 }`.
  - Browser: `createRobots(ctx) -> { update(dt, time), tap(raycaster) -> id|null, get(id), list(), reboot(id), resetZone(zoneId), close() }`.
    - **The fleet.** It is six `InstancedMesh`es: body, head, eyes, wheels, accent and badge, with a `BoxGeometry` each and per-instance colour. No robot casts a shadow. Each kind is built from these six parts by its own scale and offsets:
      - Tidybot: low and wide, with bristles;
      - Beep-Beep: tall, on one wheel;
      - Frostbot: ice chunks;
      - Sparkbot: spark tips;
      - Clunkbot: rust patches and big feet;
      - Wobblebot: a big round reset button.
    - Eyes are round and white with dark pupils. Haywire robots have orange swirl lights, and friendly robots have green lights.
    - **Haywire wobble.** Haywire robots tilt and jitter a little. Rebooting plays a 1.2 s spin, then the lights turn green.
    - **Culling.** Robots more than `CULL_FAR` from the camera get a zero matrix. Robots more than `ACTIVE_R` away skip `stepRobot`.
    - **Contact.** A haywire contact pushes the hero `CONTACT.push` away from the robot, through `floorAt`. The hud shows a "boing" star burst and the bounce pips drop.
    - **Knock-back.**
      1. Fade to white over 0.6 s.
      2. Teleport the hero and Chowdie to the wave 1 `VILLAGE`.
      3. Refill the bounces.
      4. Run `resetZone` for that zone: un-rebooted robots return to full bars.
      5. Toast and voice `knockback`.
      Nothing is written to the save.
    - **Gifts.**
      - A friendly robot within `GIFTS.near` drops one gift block every 90 s, up to 12 a session.
      - Each new reboot drops `onReboot` blocks at once.
      - A gift is a small spinning block. It is picked up by a tap on it or by `dwellStep`, and `award` adds it.
    - **Lines.** The first friendly robot within 8 plays `friendly.robot` then `friendly.chowdie`, once. The first haywire robot within 8 plays `haywire.first`, once, and runs `markSeen`.
  - Robots exist only when `robotStage` is `robots`, `boss` or `done`. Ids in `save.robots.rebooted` start friendly.
- Produces, from `hud.js`: `#bounces`, three bolt pips at the top right, shown only near haywire robots. `setBounces(left)`, and `boing(x, y)` for the star burst.
- Produces, from `main.js`:
  - `ctx.robots`, and `ctx.paused`. When `ctx.paused` is true, the frame skips `controls`, `robots.update`, `updateCompanion`, refill and gift timers, and still renders.
  - `__den.robots -> [{id, kind, x, z, haywire, bars, stunned}]`, `__den.bounces`, `__den.gifts`, `__den.robotSpeed(k)`.

- [ ] **Step 1: Write the failing tests.**
  - In `world.test.mjs`:
    ```js
    test('robot zones are wild: reachable after the bridge, away from home, the village and the lookout', () => {
      for (const z of ROBOT_ZONES) { assert.equal(reachable(w2, info.start, z), true, z.id);
        assert.ok(!(z.x - z.r - 7 < HOME && z.z - z.r - 7 < HOME), z.id);                 // the leash never reaches the home island
        assert.ok(Math.hypot(z.x - VILLAGE.x, z.z - VILLAGE.z) >= 16 + z.r, z.id);          // nor the village square
        assert.ok(Math.hypot(z.x - LOOKOUT.x, z.z - LOOKOUT.z) >= 10 + z.r, z.id); }
    });
    test('the arena and Dash/Baddie spots are reachable once the mine is open', () => { /* with BOULDER cleared */ });
    test('every spawn names a zone and a kind; the first zone holds all four haywire kinds', () => { /* ... */ });
    ```
  - In `robots.test.mjs`:
    ```js
    test('a haywire robot never leaves its leash in 10 minutes of 60 fps steps with the hero circling', () => { /* ... */ });
    test('a haywire robot approaches at 1.6 and the hero at 4.3 always gets away', () => { /* ... */ });
    test('a stunned robot stands still; a friendly one never approaches', () => { /* ... */ });
    test('contact hits once per cooldown, and walking past a friendly robot or a gift at 4.3 u/s takes nothing', () => {
      // dwellStep over a gift: pass-through from four sides never picks up; stopping 0.3 s does
    });
    ```
- [ ] **Step 2: Run** `node --test games/den-island/test/world.test.mjs games/den-island/test/robots.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** the layout constants, `robots.js`, `#bounces`, `ctx.paused` and the hooks.
- [ ] **Step 4: Run** the two tests. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.** Use Willis, with a fixture whose quest has started and whose mine is open, at `?q=low`.
  - **Perf.** At `?q=high`, check the start view, the village and the first zone (`__den.teleport(zone)` and the standard camera). Each is within 1.3× of `perf-baseline.json`. `renderInfo.calls` rises by at most 6 from robots in the zone view.
  - **They stay wild.** At `robotSpeed(10)` for 30 s, no robot is within 16 of `VILLAGE` or inside the home box.
  - **Bounces.** Teleport into the first zone next to a Frostbot and stand still. The pips drop. After 3 bounces, the hero is in the village, `knockback` is in the voice log (once clips exist) or the toast shows, and **localStorage `denIsland:willis` is byte-equal to before**.
  - **Pause.** With `ctx.paused` set through `__den.pause(true)`, robot positions and the hero are unchanged after 2 s.
  - **Gifts.** Walking past a gift does nothing. Stopping on it adds 1 block.
  - **Visibility.** On all three sizes, a robot in the first zone is `seen` on screen and not occluded from the zone's approach.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS. Look at the zone shots on all three sizes: the robots must read as cute, not scary.
- [ ] **Step 7: Commit** "Den Island 2 wave 3: runaway robots in the wild".

### Task 6: Swords, staffs, Immortal Dash and the tool belt

**Files:**
- Create: `games/den-island/js/portraits.js` (`dash()` only in this task)
- Modify: `games/den-island/js/economy.js`, `games/den-island/js/market.js`, `games/den-island/js/village.js`, `games/den-island/js/characters.js`, `games/den-island/js/hud.js`, `games/den-island/js/main.js`, `games/den-island/js/robots.js`, `games/den-island/index.html`, `games/den-island/style.css`
- Test: `games/den-island/test/economy.test.mjs`, `games/den-island/test/village.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes:
  - from wave 1: `SHOP`, `buy`, `payQuestion`, `payCheck`, `payHint`, `noteFor`, `canAfford`, `makeShop`, `lineFor`, `showTalk` and `spendCoins`;
  - from Task 2: `TOOLS`, `TOOL_NAMES`, `bestSword` and `applyBonk`;
  - from Task 1: `robotStage`, `markFixed`, `saidOnce` and `sayLine`;
  - from Task 5: `robots.tap`.
- **Wave 2 check (Step 0).** If wave 2 added a tool selector (for the pickaxe), extend it with the API below, and keep its DOM id. Record the mapping in the commit body.
- Produces, from `economy.js`:
  - `TOOL_SHOP` (Mommy) and `STAFF_SHOP` (Dash): items `{ id, gives: { tool: id }, price: { p1, p3 } }` from the price table.
  - `COMING_SOON` loses 'sword' and 'staff' once `robotStage` is not `locked` or `waiting`. Before that they stay on the sign.
  - `buy(save, level, itemId)` handles a tool:
    - `spendCoins`, then push to `inventory.tools`;
    - null when the tool is already owned;
    - a sword tier may be bought in any order.
- Produces, from `market.js`: `makeShop({ hud, getSave, commit, level, showHint, stock: () => items, title })`. With no `stock`, it is wave 1's SHOP, so wave 1 behaviour is unchanged.
- Produces, from `village.js`: villager `dash` at `DASH_SPOT`. Dash shows only from stage `robots` onwards.
  - Dash's talk line: "Spells need a staff and a clever answer." with the action `staffs` "Staffs". This is a shown line, not voiced, because it is not in the story.
  - After a first staff purchase, `staff.dash` is voiced, once per staff element, through `saidOnce` with id `staff.dash:<element>`.
- Produces, from `characters.js`: `makeDash()`, an owl in the deck palette from `stories/dash-adv.html` `owl()`: brown `#9C6B3F`, dark `#80542E`, cream `#F1DDB8`, yellow eyes `#FFC83D`.
- Produces, from `hud.js`:
  - `setTools([{id, icon}], selectedId)` drives `#belt`, a row of 44 px tool buttons above the hotbar. The icons are pictograms with no words: a foam, bamboo or star sword; a staff with a blue, orange or brown orb.
  - It emits `'tool'`. Selecting a tool clears the block selection and leaves build mode, and selecting a block clears the tool.
- Produces, from `main.js`, for a tap on a robot when not in build mode:
  - **A sword selected.** Within reach 2.2, run `applyBonk(robot, bestSword(tools))`.
    - Bounced: the "boing" plays and `sword.bounce` is voiced.
    - Rebooted: `robots.reboot`, then `markFixed`, then `spell.reboot` and `spell.fixed`.
    - A hit that does not yet reboot: a wobble and a toast "Bonk! N more." (not voiced).
    - Farther than 2.2: the toast "Walk closer first." (wave 1's line).
  - **A staff selected.** Task 7 owns it. This task only toasts "Spells come next!" behind a flag that Task 7 removes.
  - **No tool.** Chowdie's line from wave 1.
  - `__den.tools`, `__den.selectTool(id)` and `__den.bonk(robotId)`, which takes the same path as a tap.

- [ ] **Step 1: Write the failing tests.**
  - In `economy.test.mjs`:
    ```js
    test('tool prices fit each level and P3 change has one answer', () => {
      for (const it of [...TOOL_SHOP, ...STAFF_SHOP]) { const p = it.price.p1; assert.ok(p % 5 === 0 && (p < 100 || p % 100 === 0), it.id); assert.ok(it.price.p3 % 100 !== 0, it.id);
        const q = payQuestion('p3', it); assert.equal(payCheck(q, q.answer), true); assert.ok(q.answer > 0); }
    });
    test('buy a tool once; it needs the coins', () => {
      assert.equal(buy(addCoins(emptySave('p1'), 199), 'p1', 'staff-fire'), null);
      const b = buy(addCoins(emptySave('p1'), 400), 'p1', 'staff-fire'); assert.deepEqual(b.inventory.tools, ['staff-fire']); assert.equal(b.coins, 200);
      assert.equal(buy(b, 'p1', 'staff-fire'), null);
    });
    test('wave 1 SHOP is unchanged and sells no tool', () => { /* SHOP ids as wave 1 */ });
    ```
  - In `village.test.mjs`: Dash is absent at stages `locked` and `waiting`, and has the `staffs` action at `robots`. Every new line passes the "=" and `BANNED` checks.
- [ ] **Step 2: Run** the economy and village tests. Expected: FAIL.
- [ ] **Step 3: Implement** the Task 6 interfaces.
- [ ] **Step 4: Run** the economy and village tests. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.**
  - **Willis buys a staff from Dash.** He has 300¢ and the quest has started. He pays 200¢ with pieces. The belt shows the Fire Staff, `inventory.tools` has it, and `staff.dash:fire` is in `said`.
  - **Megan buys the Foam Sword from Mommy.** She pays with a $2 note and types change of $1.05.
  - **The sign.** Before the quest, Mommy's coming-soon sign still shows the sword and staff pictograms.
  - **The sword.** It bounces off a Clunkbot, and the voice log has `sword.bounce` once clips exist. With the Foam Sword, 3 bonks reboot a Wobblebot: it spins and turns green, `robots.rebooted` includes it, `bestiary.fixed` has 'wobblebot', and 2 gift blocks drop.
  - **Walk away.** Walking away from Dash mid-payment charges nothing, as in wave 1.
  - **Phone 390×844.** The belt, hotbar, stick and bounce pips do not overlap, and every tool button is at least 44 px. Check iPad too.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 7: Commit** "Den Island 2 wave 3: swords, staffs and Immortal Dash".

### Task 7: Casting a spell: the paused question panel and Chowdie's help

**Files:**
- Create: `games/den-island/js/spellpanel.js`
- Modify: `games/den-island/js/main.js`, `games/den-island/js/hud.js`, `games/den-island/js/robots.js`, `games/den-island/index.html`, `games/den-island/style.css`
- Test: `games/den-island/test/e2e.mjs`, `games/den-island/test/spells.test.mjs` (one pure helper)

**Interfaces:**
- Consumes:
  - from Task 2: `castOutcome`, `applyCast`, `chowdieHelp`, `HELP_COOLDOWN` and `bounce`;
  - from Tasks 3 and 4: `bankFor`, `pickItem`, `checkItem` and `hintText`;
  - from Task 1: `sayLine`, `sayItem`, `saidOnce`, `markSaid` and `markFixed`;
  - from Task 5: `robots`, `ctx.paused` and `boing`.
- Produces, from `spells.js`: `elementFor(tool) -> 'ice'|'fire'|'earth'|null`.
- Produces, from `spellpanel.js`: `createSpellPanel({ hud, voice, level: () => level, rng }) -> { open({ element, onDone(result) }), close(), act(name, arg), snapshot() }`.
  - `#spellPanel` is a modal card, with:
    - an element pictogram (an ice crystal, a flame or a pebble; no words);
    - the prompt, the `pic` (large) and the option buttons, each at least 44 px, with Chinese options at 32 px or larger;
    - a 44 px speaker button that replays the prompt;
    - "Chowdie, help!", which shows `hintText` and voices the hint, free and unlimited. A right answer after it still counts as first try;
    - "Run away", which closes with `{ cancelled: true }`, with no cast and no cost.
  - The first time per child, `spell.first` plays before the prompt.
  - **Wrong first answer:**
    1. `spell.wrong` plays.
    2. The hint shows, with the text "Not <choice>." shown and not voiced.
    3. The wrong option greys out.
    4. One retry is allowed.
  - **Result.** `{ firstRight, retryRight, itemId }` goes to `onDone` through `castOutcome`.
  - **Pausing.** `open` sets `ctx.paused = true` and `close` clears it. `close()` throws away the item and any pending result, and it runs on a level switch, a knock-back and `pagehide`.
  - `snapshot() -> { open, element, itemId, answer, tries, hintShowing }`. `answer` is only for the test hooks.
  - `act` takes 'choose' (index), 'help', 'speaker', 'run' and 'speed'.
- Produces, from `main.js`, for a tap on a robot with a staff selected:
  - Within `CAST_R = 8` and in clear line of sight (`__den.seen`-style raycast), the panel opens for `elementFor(tool)`.
  - On a result, run `applyCast`. A `bounced` result means the wrong element: the toast "That spell bounced off. Look at the robot's badge colour." (not voiced) and no bounce cost.
  - Apply the `bounce` count to the hero's bounces, with the boing.
  - Rebooted: the spin, `spell.reboot`, `spell.fixed`, `markFixed` and the gifts.
  - A zap that leaves a bar: the toast "Zap! One more spell to reboot it." (not voiced).
  - **"Chowdie, help!" in the world.** `#helpBtn` (44 px, Chowdie's face) shows while a haywire robot is within 8 and the cooldown is over.
    1. Chowdie runs to the nearest haywire robot.
    2. `chowdie.help` plays.
    3. `chowdieHelp` runs and stars play.
    4. The cooldown is 20 s, shown as a ring.
  - `__den.cast(robotId)`, `__den.spell` (the snapshot), `__den.spellAct(name, arg)` and `__den.help()`.

- [ ] **Step 1: Write the failing test** in `spells.test.mjs`: `elementFor` maps the three staffs and returns null for swords.
- [ ] **Step 2: Write the failing e2e checks.** Use Willis at P1, with the three staffs and the quest started, at `?q=low`.
  - **A right cast.** `cast('frost-1')` with the Fire Staff opens the panel. `spell.first` is in the voice log once clips exist. Robot positions do not change for 2 s while the panel is open. Choosing `answer` zaps, and a second right cast reboots: green, `bestiary.fixed` has 'frostbot', and the gifts drop.
  - **A wrong cast.**
    - A wrong first answer then a right one gives a stun, costs 1 bounce, and leaves the bars unchanged.
    - The hint text does not contain the answer.
    - The voice log has no key for the "Not …" text.
  - **The wrong element.** The Ice Staff on a Frostbot gives the bounced toast and no bounce cost.
  - **Help.** "Chowdie, help!" shows the hint without counting as a try. A right answer after it still zaps.
  - **Run away** costs nothing.
  - **Interruptions.** A reload with the panel open loses nothing and reboots nothing. A level switch with the panel open closes it, and the next cast asks a question from the new level's bank.
  - **Megan.** Her P3 cast shows 4 options from `p3-ice`.
  - **Chowdie's help in the world.** `help()` near a Clunkbot stuns it: its position holds for 4 s. The button then shows its cooldown.
  - **Phone 390×844.** The panel fits, every option and button is at least 44 px, and Chinese options are readable (font size ≥ 32 px). Check iPad too.
- [ ] **Step 3: Run** the e2e. Expected: FAIL (`__den.cast` is undefined).
- [ ] **Step 4: Implement** `spellpanel.js` and the main wiring. Remove Task 6's "Spells come next!" flag.
- [ ] **Step 5: Run** the node suite and the e2e. Expected: PASS.
- [ ] **Step 6: Commit** "Den Island 2 wave 3: spells pause for one question".

### Task 8: Baddie's quest: the arrival, Baddie and Baddie Daddy, and the Toffee bump

**Files:**
- Modify: `games/den-island/js/portraits.js` (add `baddieDaddy()`), `games/den-island/js/characters.js`, `games/den-island/js/village.js`, `games/den-island/js/sites.js`, `games/den-island/js/layout.js` (`TOFFEE_BUMP`), `games/den-island/js/state.js` (`REPAIR_IDS` gains 'toffee2'), `games/den-island/js/hud.js`, `games/den-island/js/main.js`, `games/den-island/index.html`, `games/den-island/style.css`
- Test: `games/den-island/test/quest.test.mjs`, `games/den-island/test/sites.test.mjs`, `games/den-island/test/village.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes:
  - from Task 1: `robotStage`, `startQuest`, `LINES`, `lineText`, `sayLine` and `markSaid`;
  - from wave 1: `siteCells`, `fillCell`, `allNeeds`, `finishRepair`, `REPAIR_CENTS` and `showTalk`.
- Produces, from `portraits.js`:
  - `baddieDaddy()` returns the SVG of `daddy()` from `maths/boss-maths.html`, ported as an SVG string with the deck's colours: green `#4E8A47`, cape `#4B2A6B`, gold `#E3B23C`, the top hat, the monocle and the gold cane.
  - Baddie's portrait is `img/crew/baddie.webp`.
- Produces, from `characters.js`. Both use `animateCritter`, cast no shadow, and are no more than 16 meshes:
  - `makeBaddie()`: a blocky crocodile in green `#5DAE4E`, with a dark cape `#2B2B3A` lined red `#B3243A`, yellow eyes, and a scooter.
  - `makeBaddieDaddy()`: green `#4E8A47`, with a purple cape and gold trim, a black top hat with a purple band, a gold monocle, white brows, and a brown cane with a gold knob.
- Produces, from `hud.js`:
  - `showTalk({ name, say, actions, portrait })`, where `portrait` is an image src or an SVG string.
  - `showScene(steps: [{ lineId, name, portrait }], onDone)`. It shows one line at a time with a 44 px "Next" button, voices each line through `sayLine`, sets `ctx.paused` while open, and `close()` ends it.
- Produces, from `village.js`:
  - **The arrival.** When `robotStage(save) === 'waiting'` and the hero comes within 12 of `VILLAGE`:
    1. Baddie scoots in from the wild edge to `BADDIE_SPOT` over 4 s, and Baddie Daddy walks in to `DADDY_SPOT`.
    2. The scene `start.baddie`, `start.daddy`, `start.chowdie` plays.
    3. `onDone` runs `startQuest` and commits.
  - **The arrival is resumable.** A reload or walk-away mid-scene leaves `started` false, and the scene replays next time.
  - **Talk after the arrival.** These are shown lines, not voiced, because they hold live counts:
    - **baddie**: "N robots are still haywire. Can you help?" while the stage is `robots`; "Robo-Daddy is at the workshop!" at `boss`; and "Can we have cookies now?" at `done`. The last one is the story's line, so it is voiced as `boss.end.3`.
    - **baddieDaddy**: "Ho ho ho! Look for the badge colour on each robot." while `robots`, and "Ho ho ho! Thank you, {hero}! No more robots for me… maybe just one." at `done` (voiced as `boss.end.2`).
  - **The Toffee bump.** The first time `robots.rebooted.length >= 1` and `bumped` is false:
    1. The `TOFFEE_BUMP` cells (2 cells of Toffee's house wall: 1 stone and 1 plank) are removed from the world.
    2. `bumped` is set.
    3. `toffee.bump` plays when the hero is next near Toffee.
  - Site `'repair:toffee2'` fills by ghost cells as in wave 1. Finishing it pays `REPAIR_CENTS` once through `finishRepair(save, 'toffee2')`. It counts in `allNeeds` **only while `bumped` is true and it is not done**.
  - `__den.scene` (as `{ open, step, lineId }`), `__den.sceneNext()` and `__den.quest` (as `robotStage`).

- [ ] **Step 1: Write the failing tests.**
  - In `sites.test.mjs`: `allNeeds` is unchanged by 'toffee2' before the bump. After `bumped`, it adds 1 stone and 1 plank. After the repair, the extra goes away, and `finishRepair(save, 'toffee2')` pays 100 once.
  - In `village.test.mjs`:
    - the baddie and baddieDaddy lines at each stage;
    - no voiced id carries a number;
    - "Can we have cookies now?" equals `LINES['boss.end.3'].text`.
  - In `quest.test.mjs`: the arrival is not complete until `startQuest` runs.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement** the Task 8 interfaces.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.** Use Willis, with the mine open and the quest not started.
  - **The arrival.** Walk to the village for real, with a 60 s wait. The scene opens with Baddie's portrait. Three "Next" taps end it, and `__den.quest === 'robots'`.
  - **Reload mid-scene.** Reloading after the first "Next" leaves the quest at `waiting`, and the scene plays again.
  - **The bump.** After one reboot, Toffee's wall has 2 ghost cells. Filling them by clicking pays $1, and the coins pill shows the right amount. Megan sees "$1.00".
  - **Visibility.** Baddie, Baddie Daddy and Dash are `seen` and not occluded in the village on all three sizes.
  - **Perf.** Rerun the village perf check: still within 1.3×.
  - **Phone 390×844.** The scene panel and its portrait fit, and "Next" is at least 44 px.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS. Look at the village shots: Baddie and Baddie Daddy must match the deck art.
- [ ] **Step 7: Commit** "Den Island 2 wave 3: Baddie's quest".

### Task 9: The Robo-Daddy boss

**Files:**
- Create: `games/den-island/js/boss.js`
- Modify: `games/den-island/js/portraits.js` (add `roboDaddy()`), `games/den-island/js/characters.js` (add `makeRoboDaddy`), `games/den-island/js/main.js`, `games/den-island/js/village.js`, `games/den-island/js/world.js` (the workshop, if wave 2 did not build it)
- Test: `games/den-island/test/fight.test.mjs`, `games/den-island/test/e2e.mjs`

**Interfaces:**
- Consumes:
  - from Task 2: `BOSS_PHASES`, `BOSS_BARS`, `applyCast` (with kind 'robodaddy') and `bounce`;
  - from Task 7: the spell panel;
  - from Task 8: `showScene`;
  - from Task 1: `bossDone`, `robotStage` and the `boss.*` lines;
  - from wave 1: `bankStars` (through `ctx.bankBonus`).
- Produces, from `fight.js`:
  - `KINDS.robodaddy = { haywire: true, boss: true }`.
  - `bossStep(state, element, outcome) -> { state, bounce, phaseDone, done }`. `state` is `{ phase: 0..2, bars }`.
    - Only `BOSS_PHASES[phase]` counts. Another element bounces with no cost.
    - A phase ends at 0 bars, and the next phase starts at `BOSS_BARS`.
  - `winChance` covers the boss: a guesser's odds of finishing a phase are within the Task 2 thresholds.
- Produces, from `characters.js`: `makeRoboDaddy()`, at most 14 meshes.
  - It is Baddie Daddy's shape in tin grey `#A9B2BC` with darker joints, a tin top hat that spins on a hit, a spinning cane, a bulb on the hat and round friendly eyes.
  - Its hat band glows the current phase's `ELEMENT_COLOR`.
  - Once rebooted, the band and lights are green.
- Produces, from `portraits.js`: `roboDaddy()`, the `baddieDaddy()` SVG with the tin palette and a hat bulb.
- Produces, from `boss.js`: `createBoss(ctx) -> { update(dt), tap(raycaster), close(), snapshot() }`.
  - **When it builds.** The arena group exists only within 30 of `ARENA`, and only at stage `boss` or `done`.
  - **The start.** At stage `boss`, entering the arena plays the scene `boss.1` to `boss.6`:
    - `boss.5` is the hero's variant;
    - `boss.6`, Mommy's cameo, uses Mommy's portrait.
    - Baddie Daddy and Baddie are moved to the arena edge for it.
  - **The fight.** Robo-Daddy waddles within 3 of the centre. He has no contact bounce, so he is funny, not chasing. Tapping him with a staff opens the spell panel, and the result goes through `bossStep`.
    - Each zap plays `boss.hit` and spins his hat.
    - Each bounce costs bounces as in Task 7.
  - **A knock-back mid-boss.** The fight resumes later at the start of the current phase. That state lives in memory only, and the save is untouched.
  - **The end.**
    1. The scene `boss.end.1` to `boss.end.4` plays.
    2. `bossDone` runs and commits.
    3. `ctx.bankBonus('robo-daddy', 'Den Island · Robo-Daddy rebooted')` runs, first time only. Guests bank nothing, as `bankStars` already ensures.
    4. A big burst plays.
  - **Afterwards.** Robo-Daddy stands by the workshop with green lights. A tap shows "Beep! I am a helper now." This is shown and not voiced; it is not a story line, so it gets no clip.
- `__den.boss -> { phase, bars, sceneOpen, done }`.

- [ ] **Step 1: Write the failing tests** in `fight.test.mjs`:
```js
test('boss: three phases in the order fire, ice, earth; other elements bounce at no cost; two zaps a phase', () => { /* ... */ });
test('a guesser finishes a boss phase no more often than a normal robot fight allows', () => { /* winChance thresholds */ });
```
- [ ] **Step 2: Run** `node --test games/den-island/test/fight.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `bossStep`, the rigs, the portrait, `boss.js` and `ctx.bankBonus`.
- [ ] **Step 4: Run** the fight test. Expected: PASS.
- [ ] **Step 5: Add the e2e checks.** Use Willis, with all four kinds fixed and all three staffs.
  - **The start.** Teleport to the arena edge. The scene plays 6 steps: the [W] Chowdie line shows for Willis, and the [M] line for a Megan run.
  - **The fight.**
    - Six right casts in the order fire, fire, ice, ice, earth, earth end it.
    - The Ice Staff in phase 0 bounces at no cost.
    - After the end scene, `robotQuest.bossDone` is true and `__den.quest === 'done'`.
    - One `denStars` bonus key exists for Willis, and none for a guest run.
  - **A knock-back mid-boss.** Three wrong-wrong answers knock the hero back. The save is byte-equal to before. Going back, the boss is at the start of the same phase.
  - **Perf.** At the arena view (`?q=high`), within 1.3× of the baseline.
  - **Visibility.** Robo-Daddy is `seen` and not occluded from the arena edge on all three sizes.
- [ ] **Step 6: Run** the node suite and the e2e. Expected: PASS. Look at the arena shots: funny, not scary.
- [ ] **Step 7: Commit** "Den Island 2 wave 3: the Robo-Daddy boss".

### Task 10: The voice clips, and the wave 3 sweep

**Files:**
- Modify: `tools/den-voices.js` (the `--lines` mode and new CAST entries), `games/den-island/test/voice.test.mjs`, `games/den-island/test/e2e.mjs`
- Create (generated): `audio/den-island/*.mp3`, `audio/den-island.js`

**Interfaces:**
- Consumes: `voiceLines()` (Tasks 1 and 3), and `denKey`/`denParts`.
- Produces, from `tools/den-voices.js`:
  - `node tools/den-voices.js --lines games/den-island/js/voice.js --id den-island`. It `import()`s the module, calls `voiceLines()`, and keys each part with `denKey(who, part)`.
  - It writes the clips to `audio/den-island/<key>.mp3` and writes `audio/den-island.js` with `DEN_AUDIO_DIR='../../audio/den-island/'`.
  - `DRY=1`, `REDO=`, `PRUNE=1` and `FORCE=1` work as they do for decks. Chinese parts are sent as `zh`.
  - New CAST entries:
    - `robot: { voice: 'eve', pitch: 1.3, tempo: 1.1 }`: a little beeping helper;
    - `robodaddy: { voice: 'atlas', pitch: 0.95, tempo: 1.05 }`: Baddie Daddy's growl, a little higher and quicker;
    - `toffee: { voice: 'eve', pitch: 1.12, tempo: 1.08 }`: a bouncy goat.
  - The existing `baddie`, `daddy`, `owl`, `mommy` and `otter` voices are unchanged, so the characters sound as they do in the decks.

- [ ] **Step 1: Write the failing test** in `voice.test.mjs`:
```js
test('every voiced line has a clip', () => {
  const src = fs.readFileSync(path.join(root, 'audio/den-island.js'), 'utf8');
  const clips = new Set(JSON.parse(src.match(/new Set\((\[.*\])\)/)[1]));
  const missing = voiceLines().filter(l => !clips.has(denKey(l.who, l.s)));
  assert.deepEqual(missing, []);
});
```
- [ ] **Step 2: Run** `node --test games/den-island/test/voice.test.mjs`. Expected: FAIL (`audio/den-island.js` is missing).
- [ ] **Step 3: Add the `--lines` mode and CAST.** Run `DRY=1 node tools/den-voices.js --lines games/den-island/js/voice.js --id den-island`. Expected: about 550 lines and about $0.50.
- [ ] **Step 4: Make the clips.**
  - Check whether `XAI_API_KEY` is set (`test -n "$XAI_API_KEY"`), and never print it.
  - **If it is not set, stop here and report BLOCKED.** The controller asks the owner for the key for host `api.x.ai`.
  - With the key, run the same command without `DRY`, then `PRUNE=1` to check that nothing is unused.
  - Listen to a sample of each cast voice: a robot line, a Robo-Daddy line, Toffee's line, and one Chinese prompt.
- [ ] **Step 5: Run** `voice.test.mjs`. Expected: PASS.
- [ ] **Step 6: Add the e2e sweep.**
  - **The voice log.** During the whole e2e run, every entry in `__denVoiceLog` has its key in `DEN_AUDIO` and in `voiceLines()`, and none matches a typed or chosen answer. Gather and check the log at the end.
  - **Speaking.** `spell.first` is in the log after the first cast, and the `boss.*` lines after the boss scene. With `#voiceBtn` off, nothing new is logged.
  - **Guest.** A guest who completes the arrival, buys a staff and casts once writes only `denIsland:guest` and no `denStars:` keys.
  - **Perf.** Rerun all four perf views.
  - **Visibility sweep.** On desktop, iPad and phone, each of these is `seen` and not occluded from its approach: Dash, Baddie, Baddie Daddy, one robot of each kind, a gift block, Robo-Daddy, and the workshop.
- [ ] **Step 7: Run the full wave 3 verification.**
  - The node suite.
  - `node games/den-island/test/e2e.mjs`.
  - `python3 tools/den-levels.py && node tools/den-check.js --hub`. Expected: 5 checks, 0 failures.
  - Look at every new screenshot in `test/shots/` on all three sizes.
- [ ] **Step 8: Commit, then open the PR.** Commit "Den Island 2 wave 3: voices and sweep", including `audio/den-island/` and `audio/den-island.js`. Then push and open one PR to `main` for wave 3 with `gh api` REST. List what wave 3 delivers against the spec's Wave 3 bullets and the story's section 4 table.
