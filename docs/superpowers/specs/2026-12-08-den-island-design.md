# Den Island: one blocky world for the Den games (design)

**Intent.** The owner found the three Den maths games (Hawker Stall, Robot Rush, Bridge Builder) underwhelming, both in graphics and in variety of game mechanics. Megan (P3 in 2027) and Willis (P1 in 2027) love Minecraft. The owner chose to replace the three separate games with **one blocky 3D island world**. The story is that Chowdie and the crew are playing a video game themselves, and the children play it with them. The owner saw the look-and-feel test (`games/den-island-test/`, PR #114) and said: "the game is fantastic. i think they would love it. keep building that as a good learning supplement." Their earlier steer still holds: "Start simple. We can add content later."

**Why it matters / success.** The children *choose* to open it, come back to it, and do real P1/P3 maths while playing. Success means:
- both children play it on their own;
- the maths is correct and at their level;
- it runs smoothly on their iPad and on a laptop.

## Goals
- The test island grows into the real game at `games/den-island/`, reached from the hub's Games panel.
- **Places on the island, each with its own kind of play.** The first release has three places. Each is a small 3D activity, not a quiz screen:
  1. **Hawker Stall** (money). Block customers queue at the stall. A customer orders a dish and pays. The child gives change by walking to coin and note blocks and dropping them on the counter. The total shows as the child adds money. Content follows the current Hawker Stall P2/P3 modes and price ranges ($0.60–$6), in Singapore coins and notes (no $20 note).
  2. **Robot Path** (quick sums and times tables). The block robot rolls along the track. Answer gates (number blocks across the track, as in the test's 6 + 7 blocks) appear ahead. The child steers the robot (or Chowdie riding it) through the right gate. P1 sums for Willis; tables of 6, 7, 8 and 9 for Megan. There is no timer pressure: the robot waits at each gate until the child picks one.
  3. **River** (length). The river has a gap. The child measures it with a block ruler in cm. The child then picks or cuts planks of the right length and places them to cross. P1 measures in cm; P3 measures in m and cm where the syllabus has it.
- **Earn and build.** Correct work earns blocks into the 5-slot hotbar. The test has one kind of block; the real game adds more as rewards. Each child has a **building plot** on the island and can place and remove blocks freely there to build a house. The plot and the block counts are saved per child on the device.
- **Level by child.** The game reads the signed-in Den user (`denUser`, as `games/shared` does now). Willis gets P1 maths, Megan gets P3 maths, and a guest can pick a level. The same island is used for both.
- **Stars.** Finishing a place's stage gives a one-time Den star bonus through the existing `DenGame.bankStars` (key `bonus:games/den-island/index.html:<place>-stage-N`).
- **Crew as block characters.** Chowdie leads, as in the test. Wala follows Willis, and Flamecharge follows Megan. Their look comes from `img/crew/`.
- **Works on iPad (touch) and laptop (keyboard).** iPad: thumb-stick, tap-to-walk and drag to look. Laptop: WASD or arrows, click to walk, and drag or scroll. Tap targets are at least 44 px. Reduced motion is honoured.

## Non-goals (first release)
- No online play, accounts or leaderboards, and no in-game purchases.
- No free mining or terraforming of the whole island. Building happens only on the child's plot.
- No new subjects yet; it is maths only. English, Chinese and Science places come later.
- No day/night cycle, no enemies, and no fail states that lose progress.

## Anti-goals
- **Not a Minecraft copy.** No Minecraft textures, creatures, logo, fonts, UI or sounds. The style is our own: 16×16 pixel textures drawn in code, a warm Singapore-island palette and Den characters.
- **Not a game that can be won by guessing.** A wrong answer gets a picture hint and a second try. A stage needs at least 6 of 8 correct.
- **No maths errors.** Every generated question has one correct keyed answer.
- **No text inside pictures or textures**, apart from numbers on answer blocks and the question sign.
- **Nothing that needs a network** or a paid service at play time.

## Constraints
- Static files on GitHub Pages. three.js 0.160.0 is vendored, as in the test; no CDN and no build step; plain ES modules.
- Question generation reuses `games/shared/den-games-core.js` (pure maths, already tested) wherever it fits. Hints reuse its picture hints where possible, drawn on a canvas sprite.
- Singapore context, British spelling and MOE terms. Children named in examples: Mei, Zack, Arjun, Hana. No real people.
- Performance target: smooth on a 2019 iPad. Keep the test's automatic quality step-down and its `?q=low|high` override.
- Tests: Node unit tests for the generators and the save format, plus Playwright runs at 1280×800 and on 'iPad (gen 7)' with touch. Block `https://script.google.com/**`.
- Art: drawn in code by default. Pod B (budget ≈ $2.83 left) only for things code can't draw well, through the Pod B Studio session.

## Approaches considered
1. **Real 3D blocky island in the browser with three.js.** Closest to what the children love; works offline on GitHub Pages; keeps stars and tests. Risk: iPad performance, handled by a small island, merged chunk meshes and a quality step-down. **Chosen by the owner, after playing the test.**
2. **2.5D isometric (Phaser or canvas).** Smooth anywhere and quicker to build, but less exciting, and the children can't really walk around in it. Dropped.
3. **Godot or Unity through HKUDS Game-Anything templates.** Strong engines, but 30–50 MB web builds load slowly on iPad Safari and are harder to tie into the Den's stars and tests. Dropped. Game-Anything's working steps (style checkpoint, greybox, verify) are still used as our process.

## Decided by the owner
- One blocky island world (option B), not three separate improved games.
- The story: the crew are playing a video game.
- Both iPad and laptop.
- The three.js look of the test: "fantastic".
- Start simple; add content later.

## HQ's calls (owner can overrule)
- **Rollout:** build in this order, each step playable and merged on its own:
  1. Island base: the test turned into real code, with save, levels and the building plot.
  2. Robot Path. Closest to the test's walk-into-the-answer loop, so it is the quickest first place.
  3. Hawker Stall.
  4. River.

  The old games stay on the hub until their place replaces them, then move to the archive.
- **The building plot** is a fixed area of about 8×8 blocks near the start, 6 blocks high.
- **Reward:** blocks earned are counted per type. Each correct answer gives 1 block; finishing a stage gives a bundle of 5 plus a new block type.
- **Save format:** `localStorage` key `denIsland:<child>`, a JSON object holding the plot's block list, the block counts and stage progress per place.
- **Hosting:** the hub's Games panel gets one "Den Island" card for each child's section. The test page is removed once the real one is live.

## Details settled after the builder check (HQ's calls)
- **Maths content.** Reuse the old games' tested generators. Don't write new ones where these fit:
  - `games/robot-rush/questions.js` (stages 3–5: P3 tables of 6–9 and missing numbers) for Megan's Robot Path;
  - `games/bridge-builder/questions.js` (rivers 1–5, P1, cm at river 4) for Willis's River;
  - `games/hawker-stall/questions.js` (P3 mode) for Megan's Hawker Stall.

  New generators are needed for three gaps, each following `docs/curriculum/sources.md`:
  - Willis's Robot Path: P1 addition and subtraction within 20, then within 100.
  - Willis's Hawker Stall: P1 money, i.e. recognising coins and notes and paying an exact amount, as in `maths/p1-deck15.html`.
  - Megan's River: P3 length in m and cm, including compound units.
- **Stages and passing.** A "stage" keeps each old game's own unit:
  - Robot Path: 3 waves and a boss.
  - River: one river of 6 gaps.
  - Hawker: one service of customers.

  Passing uses `DenGameCore.score()`: right first time = 1, right after the hint = ½. The pass marks are the old games' (6 of 8, or 5 of 6). A retry draws fresh questions.
- **Levels.** Willis starts on P1 and Megan on P3. Anyone (a guest included) can switch level at a signpost near the start; switching never deletes saved progress. A guest saves under `denIsland:guest`.
- **Old games.** Their progress and stars don't carry over. The new star keys `bonus:games/den-island/index.html:<place>-stage-N` stay separate from theirs.
- **Hub card timing.** The hub card appears when Robot Path is playable (step 2). Step 1 lives at `games/den-island/` without a hub card.
- **Block types.** The builder picks a fixed list of about 8 original types (e.g. brick, glass, roof tile, plank, stone, lantern, flower, star). The hotbar shows 5 at a time, with arrows to page through the rest, and each type shows its count.
- **Save.** The save is `{version: 1, level, counts: {type: n}, plot: [[x, y, z, type], …], places: {robot: {passed: [..]}, …}}`. The plot can only be edited while no place's activity is running. Saves are per child, so siblings on one device don't share a plot.

## Left to the builder
Module layout, the exact island map and where the places sit, camera tuning, sound effects (optional, made in code), block-type designs, how many stages per place (at least 2 for P1 and 2 for P3 in the first release), and how the hotbar and the building controls feel on touch. The test showed "tap places a block while holding one", which may confuse children; the builder should try a clear build-mode toggle.

## Done when (per rollout step)
- Every place's stages can be played start to finish on 1280×800 and on iPad (gen 7) with touch.
- A script shows that random choices cannot finish a stage.
- 500 generated questions per stage all have one correct keyed answer.
- The save survives a reload, and stars bank once.
- HQ plays it, then merges.
