# Den Island 2: village, mining and spells — design

Date: 2026-12-08. Approved by the owner in conversation ("your plan look good and start").
Builds on: `docs/superpowers/specs/2026-12-08-den-island-design.md` (Den Island 1: island base, Robot Path, Hawker Stall, River).

## Why

Den Island 1 went live and "is a big hit. We all love it." The kids (Willis, P1; Megan, P3) love Minecraft. The owner wants the island to feel more like a real game: a village to trade in, things to buy, mining, a house to build, monsters to fight, and places you can only reach once you've earned the way in. Learning stays at the centre: blocks and coins are earned by answering maths at the three places, and spells are cast by answering Chinese, English and Science (or Willis's simple questions).

Success: the kids keep coming back to the island by choice, and every reward they chase passes through a school-level question.

## Goals

- Willis plays as **Wala**, Megan plays as **Flamecharge**. **Chowdie** follows the hero and can be asked to fight alongside or to give a hint.
- A **larger map** with a **village**, a **mine**, and **wild areas**.
- Parts of the map are **locked** until earned: broken bridges to repair, rock that needs an upgraded pickaxe, gates that open when you bring enough blocks.
- **Villagers**: Mommy (the elephant), Flame, and new original villagers. They run the shops and talk.
- **Economy**: blocks are earned at the maths places and by mining; blocks can be **sold for coins** or used to **repair houses**; coins **buy pickaxes, swords, potions and staffs**.
- **Guided house build**: the fenced plot shows a ghost outline of a house; each spot needs a particular block; a checklist tells the child what to go and collect.
- **Mining** with pickaxes; better pickaxes reach rarer ore and gems.
- **Fighting**: runaway robots roam the wild areas (Baddie and Baddie Daddy built them and lost control); haywire ones are rebooted to friendly. Swords work on some robots and not others. **Spells** (ice, fire, earth) need a **staff**; casting **pauses the game** and asks a question; a right answer casts a powerful spell.

## Non-goals

- No online play, accounts or real money. Everything stays in localStorage per child, as now.
- No copying Minecraft: no Minecraft names, textures, mobs, items or sounds. Our own blocky style, as in Den Island 1.
- No new maths places in this project; the three existing places are the maths income.

## Anti-goals (would make it a failure even if it works)

- Scary or gory fighting. Haywire robots are cute-blocky and get rebooted, not destroyed. Losing a fight never deletes anything.
- A spell question that can be guessed or that shows its answer, or one that is wrong for the child's level.
- Grinding: a child should never have to repeat the same thing for long to progress. Prices and gates are tuned so that a normal play session moves something forward.
- A slower game on the 2019 iPad. The larger map must keep the frame rate of Den Island 1.
- Breaking existing saves. Blocks, plot and stage progress from Den Island 1 carry over.

## Constraints (carried over from Den Island 1)

- Static GitHub Pages; three.js 0.160.0 vendored; ES modules; no build step.
- Works on iPad (touch) and laptop (keys and mouse); tap targets ≥ 44 px; phone layout at 390×844 works.
- Per-child save under `denIsland:<child>`; guests and parents (daddy, mommy) choose a level; guests earn no DenStars, parents may.
- MOE wording rules for anything the child reads: one "=" per line; more/fewer for groups, greater/smaller for numbers; no rounding or ≈ at P1–P3; hints never give the answer.
- No real person's face in art. Characters come from the site's own crew art (`img/crew/`).
- e2e blocks `https://script.google.com/**`.

## Approaches considered

1. **Grow the existing island in three waves (chosen).** Each wave ships playable on its own: (1) heroes and village, (2) mining, (3) fighting. Reuses the engine, places and save. Risk: the larger map needs chunk culling; handled in wave 1.
2. **A second, separate "village" page** linked from the island. Simpler to build, but splits the world and the save; the kids would lose the "one world" feel the owner chose for Den Island.
3. **Everything at once.** Fastest to "finished" on paper, but nothing playable for a long time and one huge review. Rejected.

## The design, by wave

### Wave 1: heroes, larger map, village, economy, house build

**Heroes.** The player character is the hero: Willis → Wala, Megan → Flamecharge. Guests and parents pick a hero on first play (Wala or Flamecharge), saved per child. Chowdie becomes the follower (today the companion follows the player; swap the roles). Chowdie's "hint" button works in places today via the hint system; in wave 1 Chowdie can also be tapped to say where to collect the next missing block.

**Larger map.** Grow from 48×48 to about 96×96 (the builder may tune), with chunked rendering and distance culling so the frame rate on a 2019 iPad holds. Layout (builder's call within this): the existing three places and the plot stay together as the "home" area; the village sits nearby on open ground; the mine entrance is in hills; wild areas around the edge. Existing saves must still load; the plot keeps its blocks (its world position may move, so store plot blocks relative to the plot, which the save already does).

**Locked areas.** At least one lock of each kind in wave 1's map, with the content behind it arriving in later waves:
- a **broken bridge** you repair by bringing planks (the bridge fills in as a ghost build, like the house);
- **hard rock** that needs an upgraded pickaxe (opens in wave 2);
- a **gate** a villager opens when you bring enough of a block type.

**Village and villagers.** A few blocky houses, a shop, and villagers: Mommy (elephant), Flame, and 2–3 new original villagers. Villagers stand or wander, show a speech bubble when you come near, and one line of friendly talk. Some village houses start damaged; repairing them (ghost-block fill) earns a thank-you and coins.

**Coins.** A new currency shown in the HUD. Earned by selling blocks to the village trader and by repairing houses. Not earned directly from questions (blocks already are).

**Selling and buying (money practice).** Prices are in dollars and cents, matching each child's level:
- Willis (P1): whole dollars or cents under $1, no decimals; he pays exact amounts with coin and note pieces, as at the Hawker Stall.
- Megan (P3): $x.yz prices; she works out change.
Wave 1's shop sells starter items whose effects arrive later (pickaxe works in wave 2, staff and sword in wave 3), plus the house blueprints. To avoid selling something useless, wave 1's shop shows wave 2/3 items as "coming soon" and sells only what works now: blueprints, decorations, and the first pickaxe only if wave 2 ships together. Builder's call on the exact stock.

**Guided house build.** The plot shows a ghost outline of a house. Each ghost cell names its block; placing the right block fills it; a wrong block is refused with a gentle line. A checklist shows what's still needed ("6 bricks, 2 glass, 4 roof") and Chowdie can say where to get each. Finishing the house is a celebration and unlocks a second, bigger design. Free building remains in a corner of the plot. Existing plot blocks from Den Island 1 stay where they are; if they clash with the ghost, the child can take them back.

### Wave 2: mining and potions

- **Mine** area reached through the hills; diggable blocks with a pickaxe.
- **Pickaxe tiers**: wood → stone → iron (our own names and look). Each tier digs harder rock and opens the hard-rock locks from wave 1.
- **Ore and gems** to collect and sell; rarer finds need better pickaxes.
- Mined blocks join the inventory and can fill the house checklist.
- **Potions** (bought at the shop): gentle effects such as run faster, jump higher, glow in the mine. Timed, shown in the HUD.
- Digging is limited to the mine (and marked areas) so the kids can't dig holes through the village or the places.

### Wave 3: runaway robots, swords, staffs, spells

**Story (owner's change, 2026-12-08).** Baddie (Baddie Vampire) and Baddie Daddy are silly inventors who live on the island. They are not enemies. They built robots they can't control, and they ask Chowdie, the hero and friends to help fix them. The lines are in `docs/superpowers/specs/2026-12-08-den-island-story.md`, section 4.

- **Robots** replace the monsters. They are our own blocky designs, and they stay in the wild areas (not the village or the home area).
  - **Friendly robots** wander about and drop blocks.
  - **Haywire robots** are the opponents. Each is colour-coded by weakness:
    - Frostbot is weak to fire;
    - Sparkbot is weak to ice;
    - Clunkbot is weak to earth;
    - Wobblebot is fixed by a sword bonk on its reset button.

    Swords don't work on the first three.
  - Beating a haywire robot **reboots** it: it spins, beeps "thank you", turns friendly and starts giving blocks. Nothing is destroyed.
- **Swords** (bought; tiers) work on sword-weak robots.
- **Staffs** (bought) unlock spells: **ice = Chinese, fire = English, earth = Science**.
- **Casting** pauses the game and shows one question; a right answer casts a strong spell; a wrong answer shows a hint and lets the child try once more (counts as a weaker cast or a fizzle — builder's call, tuned so guessing never wins a fight).
- **Questions** come from the child's own lessons: Megan — P3 Chinese, English, Science; Willis — ice: Pinyin/P1 Chinese, fire: P1 English, earth: simple **life science or music** questions written fresh for P1 (short, picture-led, read aloud).
- **Chowdie** can be called to fight alongside (a modest helper attack) or to give a hint on the current spell question (the same hint rules: never the answer).
- **Baddie and Baddie Daddy** are the quest-givers. Wave 3 opens when Baddie scoots into the village asking for help.
- **The boss** is **Robo-Daddy**, the runaway robot that looks like Baddie Daddy (a tin top hat and a spinning cane) and wants to replace the real Baddie Daddy. It is funny, not scary: the two argue "I'm the real one!" Rebooting it turns it into a polite helper robot.
- **Losing**: the hero is knocked back to the village; nothing is lost.
- Haywire robots may bump village houses; repairing uses the wave 1 ghost-fill.

## Save format

Bump `SAVE_VERSION` to 2 and migrate version 1 saves: keep `level`, `counts`, `plot`, `places`; add `hero`, `coins`, `inventory` (tools, potions), `house` (blueprint id and filled cells), `village` (repairs done), `unlocks` (bridges, gates), and later `mine` and `bestiary`. A version 1 save must load into version 2 with nothing lost.

## Rollout

Each wave is its own plan and PRs, reviewed and merged before the next starts. Den Island 1's Task 5 (River) finishes first.

## Left to the builder

Exact map size and layout; villager names and looks (original, from the crew art where it exists); prices and gate amounts (tuned to avoid grinding); pickaxe and sword tier names; robot designs; potion effects and durations; the spell question format.

## Settled after the builder check (controller's calls)

1. **Scope now.** Plan and build wave 1 only. Wave 1 also adds the save fields and the inventory shape that waves 2–3 need (`inventory.tools`, `inventory.potions`, `unlocks`), and the empty terrain for the mine hills and wild edge, so later waves add content without migrating again. Wave 1 is done when: the hero swap, larger map, village with villagers, coins, selling, buying, the guided house and the three locks all work on desktop, iPad and phone; v1 saves load with nothing lost; and the e2e and node suites pass.
2. **What coins buy in wave 1.** The three places pay their own blocks (Robot Path → stone, Hawker → plank, River → brick, plus the stage reward blocks). The shop sells the blocks the places don't pay often — glass, roof, lantern, flower — plus house blueprints after the first. The first house needs some shop-only blocks, so coins always have a use. Pickaxes, swords, staffs and potions show as "coming soon" on a sign, not for sale.
3. **What the locks open in wave 1.** The broken bridge leads to the village itself (repairing it is the first goal, with planks). The gate (opened by bringing stone to a villager) leads to a garden lookout with a one-time chest of coins. The hard rock is a visible boulder with a pickaxe pictogram sign; it opens in wave 2. Nothing locked is empty.
4. **House size and pacing.** The first house is about 40–60 cells using brick, plank, stone, glass and roof. It should take a child about three to four play sessions of normal play at the places. The builder tunes counts and prices to that target and records the arithmetic in the plan.
5. **Saves.** New code migrates version 1 saves to version 2: keep level, counts, plot (stored relative to the plot origin, so it stays valid if the plot moves) and places; add hero, coins, inventory, house, village, unlocks. Hero is chosen once and saved; hero and level are independent.
6. **Trading.** Selling to the trader is a quick tap: the screen shows the sum as one line (for example "6 bricks × 20¢ = $1.20" for Megan, "6 bricks, 10¢ each" with a running count for Willis) and the coins are added. Buying is the money practice, reusing the Hawker mechanics with the child as the customer: Willis pays the exact amount with coin and note pieces; Megan pays with a note and types her change. A wrong payment shows a hint and lets the child try again or cancel; nothing is lost.
7. **Frame rate.** The e2e records Den Island 1's draw calls and triangles at the start view as a baseline; wave 1 must stay within 1.3× of it at the start view and in the village, with distance culling. The automatic quality step-down stays.
8. **Hero and Chowdie.** The hero is cosmetic and unlocks nothing. Chowdie's hints and "where to get this block" lines are free and unlimited.
