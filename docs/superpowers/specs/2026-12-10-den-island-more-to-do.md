# Den Island: more to do (owner request, 2026-12-10)

Owner: "the den island is a bit primitive, I haven't seen a single english, chinese, and science questions although my
kids are building big house. Make the place bigger with more activities. make the house area bigger and perhaps allow
more places that they can build on, so that it would be more fun."

Why they saw no English, Chinese or Science: those questions only appear when casting a spell, which needs the mine
open (a $2 pick), then Baddie's quest, then a bought staff. Kids who love building never get there.

## What to build (three milestones, each playable and merged on its own)

### M1: English, Chinese and Science in the main loop
- Three new learning places on the mainland near the village, each with a host and a clear sign, visible as soon as the
  bridge is fixed. Working names (builder may improve, our own style):
  - **Story Tent** (English, uses the `fire` banks),
  - **Lantern Pond** (Chinese, uses the `ice` banks),
  - **Bug Garden** (Science; for Willis life science and music; uses the `earth` banks).
- A visit is a round of 5 questions from the child's level bank, shown with the existing spell question panel
  (paused game, voiced prompt and options, hint then retry). Right first time pays 1 block; a retry pays nothing.
  A round with 4 or 5 right first time pays a bonus block.
- Blocks paid: Story Tent pays roof, Lantern Pond pays lantern, Bug Garden pays glass. The bonus block is a new
  colour block (add red, blue, yellow and white blocks; placeable, sellable for a little).
- Spells come sooner: Baddie's robot quest starts once the bridge is fixed (no longer needs the mine), and Immortal
  Dash gives the first staff free (the child picks ice, fire or earth). Other staffs stay for sale.
- Chowdie's goal line and the checklist's "where to get this block" point at the new places.

### M2: more room to build
- The home plot grows from 8x8x6 to at least 12x12x10. Saved blocks stay where they are (plot-relative save); flatten
  the ground and move the fence and sign as needed. The ghost house stays in its corner.
- Three more build plots, free build with the same hotbar and build mode, each fenced with a sign:
  - **Meadow plot** (about 16x16x10) on the mainland, open once the bridge is fixed;
  - **Garden plot** (about 10x10x8) inside Pebble's garden, open with the gate;
  - **Beach plot** (about 12x12x8), opened by a land deed from Mommy's shop (P1 $3, P3 $3.50).
- Save: add `plots: { meadow: [], garden: [], beach: [] }` (plot-relative, salvaged per field) and the deed unlock.
  No save version bump unless needed; nothing is ever lost.

### M3: a bigger island and a quest board
- The map grows from 96 to 128 (east and south). Every existing coordinate stays. New land gets paths, trees, a
  beach, and room for the new plots and places if they are better there. Keep distance culling; keep the iPad smooth.
- A **quest board** in the village square: three small quests a day (a mix such as "answer 3 Chinese questions",
  "sell 5 blocks", "place 10 blocks", "reboot a robot"), each paying coins. Resets by date.
- More friendly life: a few wandering animals or friendly robots that give a block when tapped (after a short wait).

## Rules that still hold
Exactly one right answer; hints never give the answer; never voice a live value; Willis's money in whole dollars or
cents under $1; our own blocky style, nothing from Minecraft; nothing scary; old saves load with nothing lost; guests
earn no DenStars. Owner's working rules: this is a game, it need not be perfect; quick unit tests and a short smoke
check only; no reviews, no long play-through tests; merge at each milestone and debug as the kids find things.
