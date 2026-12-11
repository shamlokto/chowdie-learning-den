# Den Island remake: The Friend Beacon (design)

Owner's ask (11 Dec): look at the island with a clean mind, redesign the map, rearrange the robots, make the story stand
out, beautify with Pod B art, add an introduction and scenes between parts, "more like a game than repetitive work
house". Standing rules: decide, don't over-review; it is a game, it need not be perfect; the kids should love learning;
nothing scary (robots are rebooted, never destroyed); our own blocky style, nothing copied; no real faces; old saves load
with nothing lost. Owner, later: "Please save the old map before you push" and "Also my kids progress" (see Stream S).

Screenshots from a fresh play (1280x800 and iPad 810x1080, deviceScaleFactor 1) are in the lead designer's scratchpad
`remake-shots/` (/tmp/claude-0/s/670449558749/scratchpad/remake-shots/: 01-guest-start, 02/03-willis-arrival, 06-village,
11-robots-east, 20-south-empty, 21-east-empty, 22-bigmap, 23-25 megan-ipad, 26-robots-east-active, 27-spell-panel,
28-boss-arena, 29-learn-round, .png). The numbers below refer to these. HQ can re-take them with `__den.teleport`.

## 1. What is wrong today (the critique)

1. No title, no introduction: the game opens on a "Which maths today?" card over the world, then four text toasts (01, 02).
2. The first thing on screen is a floating "6 + 7 = ?" and number cubes: it reads as a worksheet, not a game (02, 03).
3. The story does not stand out: it is single toast lines spread over three waves; why robots went haywire ("we built a
   few too many") gives no stakes; there are no chapters and no sense of progress (06, 26).
4. The mainland is a flat green carpet: the same grass, red flowers and cube trees everywhere; one place looks like the
   next (11, 20, 21).
5. Nothing is visible from afar. Fog ends at 52 blocks and there is no tall landmark, so children steer only by the
   minimap (20, 21).
6. The big map is a crowd of 22 grey padlocked labels with no journey in it (22).
7. Robots stand in four bare fields called "Robots" with nothing around them and no reason to be there (11, 26).
8. Fighting is a plain question card over the world. No build-up, no spell flash, and the reward is "a block" (27).
9. Toasts pile up and fight the how-to cards. A "Robot Rumble opened" toast showed while the village was still locked (06, 24, 25).
10. The places have no order: portal, three learning places, shop and board are all crammed by the square, while Rumble,
    Deep Mine, forge and bench sit far east with no reason to go there (22).
11. The final boss arena is next to the village (28), so the finale is not the end of a journey.
12. Chore loops: daily board picks, errands, "bring 10 stone", filling holes. Each is fine alone, but together they feel like homework.

## 2. The story: "Den Island: The Friend Beacon"

**The idea in two lines.** On Beacon Hill stands the Friend Beacon, a tall tower whose warm light keeps every robot
happy and helpful. Robo-Daddy, the helper robot Baddie Daddy built to polish it, wanted to be "the REAL Baddie Daddy".
He pulled out the four Spark Gems and gave them to four Big Bots to guard. The Beacon went dark and every robot got
muddled. The heroes reboot the muddled robots, win back the gems one region at a time and light the Beacon again in
time for the Lantern Festival.

**Stakes a 6 and 8 year old care about.** The robots are not bad, they are muddled and have forgotten their friends.
There is a festival coming. Every gem the child wins visibly lights up part of the Beacon, which they can see from
anywhere on the island.

**Cast** (all existing designs, all animals or robots, no real faces):
- **Chowdie** (brown otter): the hero's friend and the narrator. Voice `otter`.
- **Baddie** (little green crocodile in a cape, Baddie Daddy's son): comic helper who gives tips. Voice `baddie`.
- **Baddie Daddy** (big crocodile, top hat, gold cane): the inventor who caused it all, sorry and silly. Voice `daddy`.
- **Robo-Daddy** (a tin copy of Baddie Daddy who beeps when he fibs): the friendly-comic villain. Voice `robodaddy`.
- **Immortal Dash** (wise owl): gives the magic staffs, one per chapter. Voice `owl`.
Mommy (purple elephant) appears in the finale. The four Big Bots already exist as Rumble bosses (rumble.js `BOSSES`).

**Chapters**, each tied to one region, all on the same main road:

| # | Chapter | Region | Goal | Big Bot (set-piece) | Gem | Staff given at start |
|---|---|---|---|---|---|---|
| 0 | Prologue: The Broken Bridge | Den Cove (home island) | fix the bridge (today's maths places) | none | none | none |
| 1 | Blossom Meadows | south of the village | reboot 3 robots | Chonk King (any spell) | Leaf (green) | child picks one |
| 2 | Gearwork Canyon | the mesa, the old mine, the workshop | reboot 4 robots | Professor Magnet (Earth, Science) | Gear (orange) | Earth |
| 3 | Frostpeak Falls | the north highland | reboot 4 robots | Snowglobe (Ice, Chinese) | Snow (blue) | Ice |
| 4 | Inkwater Cove | the east and south-east coast | reboot 5 robots | Captain Inkblot (Fire, English) | Ink (purple) | Fire |
| F | Finale: Light the Beacon | Beacon Hill | climb the hill | Robo-Daddy (existing boss.js) | the Beacon lights | none |

If the child already owns the chapter's staff, Dash gives a pouch of coins instead (line `dash.have`). Maths stays the
coin and block engine (home island places, the hawker, the river, the farm); spells stay Chinese, English and Science,
as today. After the finale: free play. The Big Bots can be re-fought at their lairs, the Robot Rumble is the endless
mode, and the Deep Mine, farm and fishing are the treasure side game.

### 2.1 Scenes, word for word

Scenes are storybook pages: a full-screen picture (Pod B art, or the code-drawn fallback), the speaker's portrait,
one line at a time, voiced from clips, a big Next arrow and a small Skip. Every scene is replayable from the help book
("Story so far"). `{hero}` is Wala or Flamecharge (two clips per line, as quest.js does today). Never a live value.
The ids are the line ids (`saga-lines.js`).

**intro** (first launch of the new island; also once for old saves, see 4.3)
- page `intro-1` (art S1): `intro.1` Chowdie: "Welcome to Den Island! See the tall tower on the hill? That's the Friend Beacon."
  `intro.2` Chowdie: "Its warm light keeps every robot happy and helpful."
- page `intro-2` (S2): `intro.3` Baddie Daddy: "Ho ho ho! I built a helper robot to polish the Beacon. Meet Robo-Daddy!"
  `intro.4` Robo-Daddy: "Beep! Polish, polish… Ooh, what a shiny gold cane you have."
- page `intro-3` (S3, clip V2): `intro.5` Robo-Daddy: "Ho-ho-BEEP! I want to be the REAL Baddie Daddy! I'm taking the four Spark Gems!"
  `intro.6` Chowdie: "Oh no! He took the gems, and the Beacon went dark!"
- page `intro-4` (S4): `intro.7` Baddie: "Now the robots are all muddled. They spin and bump and forget their friends!"
  `intro.8` Chowdie: "They're not bad. They just need a reboot."
- page `intro-5` (S5): `intro.9` Immortal Dash: "{hero}, answer well and your spells will be strong. Find the four gems and light the Beacon."
  `intro.10` Chowdie: "Before the Lantern Festival! First, let's fix the bridge to the village. Come on!"

**ch1.open** (the bridge is fixed; plays in the village)
- `ch1.1` Baddie: "You fixed the bridge! Welcome to Sunny Village."
- `ch1.2` Immortal Dash: "Every wizard needs a staff. Choose one: Ice, Fire or Earth." (the staff picker opens; uses freeStaff)
- `ch1.3` Chowdie: "Chapter one! The meadows are full of muddled robots. Let's go!"
- card: "Chapter 1 · Blossom Meadows · Reboot 3 robots"

**ch1.boss** (at the lair) · `ch1.b1` Chonk King: "BEEP. I am big. I am round. I am sitting on a gem."
`ch1.b2` Chowdie: "Lots of spells, {hero}! Keep casting!"
**ch1.end** · `ch1.e1` Chonk King: "Whirr… I feel much better. Here, this gem was tickling me."
`ch1.e2` Chowdie: "The Leaf Gem! Look, the Beacon is glowing green!"
`ch1.e3` Baddie: "Next is Daddy's workshop. Uh-oh. It sounds very clanky over there."

**ch2.open** · `ch2.1` Immortal Dash: "Here is the Earth Staff. Earth spells love science questions."
`ch2.2` Baddie Daddy: "My workshop robots are all in a muddle. Sorry, everyone!" · card: "Chapter 2 · Gearwork Canyon · Reboot 4 robots"
**ch2.boss** · `ch2.b1` Professor Magnet: "BEEP! Everything sticks to me. Even gems!" · `ch2.b2` Baddie: "Earth spells! And walk away from his magnet!"
**ch2.end** · `ch2.e1` Professor Magnet: "Thank you! I will only pick up paper clips now."
`ch2.e2` Chowdie: "The Gear Gem! Two gems back in the Beacon!" · `ch2.e3` Baddie: "The next gem went up to the snowy falls. Brrr!"

**ch3.open** · `ch3.1` Immortal Dash: "The Ice Staff. Ice spells love Chinese words." · card: "Chapter 3 · Frostpeak Falls · Reboot 4 robots"
**ch3.boss** · `ch3.b1` Snowglobe: "Brrr-BEEP! My snow is too cosy. I'm keeping the gem!" · `ch3.b2` Chowdie: "Ice spells, {hero}! Watch out for his little snow bots."
**ch3.end** · `ch3.e1` Snowglobe: "Beep… that was fun. Thank you!" · `ch3.e2` Chowdie: "The Snow Gem! Three gems. Just one more!"
`ch3.e3` Baddie: "I saw the last gem go to a pirate ship in the cove!"

**ch4.open** · `ch4.1` Immortal Dash: "The Fire Staff. Fire spells love English words." · card: "Chapter 4 · Inkwater Cove · Reboot 5 robots"
**ch4.boss** · `ch4.b1` Captain Inkblot: "Ahoy-BEEP! My ink umbrella stops wobbly spells!" · `ch4.b2` Chowdie: "Only spells right the first time get through. Take your time!"
**ch4.end** · `ch4.e1` Captain Inkblot: "Thank you! My ink is all tidy now." · `ch4.e2` Chowdie: "All four gems! To the Beacon, {hero}!"

**finale** (at the top of Beacon Hill): first the existing lines `boss.1` to `boss.6` (the two daddies, already voiced),
then the existing fight, then `boss.end.1` to `boss.end.4`, then the new pages:
- page `fin-1` (art FIN, clip V3): `fin.1` Immortal Dash: "The four gems are home. The Friend Beacon shines again!"
- page `fin-2` (art F1): `fin.2` Mommy: "Lanterns, everyone! The festival can begin!" · `fin.3` Baddie: "Can we have cookies now?"
- page `fin-3` (art F2): `fin.4` Robo-Daddy: "Beep. May I be the Beacon polisher? Just polishing. No more gems."
  `fin.5` Chowdie: "{hero}, you saved the island! The Robot Rumble and the Deep Mine are open for more adventures."

**Small lines** (toasts with voice, once each): `dash.have` Immortal Dash: "You have this staff already. Have some coins instead!"
`lair.locked` Chowdie: "A Big Bot lives here. Reboot more robots first!" · `lair.open` Chowdie: "The way to the Big Bot is open!"
`gem.got` Chowdie: "A Spark Gem! Back to the Beacon it goes!" · `region.wrong` Chowdie: "These robots are tricky. Let's finish our chapter first!"
`beacon.far` Chowdie: "Look up! You can see the Beacon from here."

### 2.2 How the old waves fit
The bridge stays the prologue. Mango's and Toffee's holes, Pebble's gate, the chest and the cottage stay as optional
village jobs; Pebble's gate also opens free at the end of chapter 1 (sets `unlocks.gate`). The boulder and the old mine
become part of chapter 2 (the boulder breaks once chapter 2 starts, if not broken already). The old wave-3 quest
(`robotStage`) is replaced by the saga for new saves; `robotStage` keeps working and reads `done` when the finale is done.

## 3. The map

Keep what saves point at; reshape everything else. These keep their exact cells (so built blocks, repairs, the mine, the
plots, the farm and the Deep Mine stay valid): the home island (x, z < 48 north of the strait), the bridge, the village
square and houses, the learning places, the hedge garden, the meadow plot, the beach plot, the mesa with the quarry,
canyon and workshop, the farm, the pier, the Deep Mine apron and lift, the Robot Rumble ring, the Den Portal.

New or reshaped: the north highland and waterfall, Beacon Hill with its tower, the Inkwater coast and ship, region
colours, paths, the robot zones, the lairs, critter spots, and the finale arena (moves from the workshop to the hilltop).

### 3.1 Layout (one character = 4 x 4 blocks, north up, x to the right)

```
 x→ 0   8   16  24  32  40  48  56  64  72  80  88  96  104 112 120
z0  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    ~HHHHHHHHHH~FFFFFFFFF^^^^^^^^^^F      F Frostpeak highland (ch3)
    ~HHHHHHHHHH~FFFFFF|FF^^^^^^^^^^F      ^ snow peak (over the Deep Mine)
    ~HHHHHHHHHH~FFFFFF|FF^^^^^^^^^^F      | waterfall and river
z16 ~HHHHHHHHHH~FFFFFF|F*^^^^^^^^^^F      * a Big Bot lair (5 of them)
    ~HHHHHHHHHH~FFFFFF|FF^^^^^^^^^^F
    ~HHHHHHHHHH~FFFFFF|FF^^^^^^^^^^F      H Den Cove: home island (prologue)
z28 ~HHHHHHHHHH~ssssFF|FFFFFFFFDDFFF      s Falls Beach (beach plot)
    ~HHHHHHHHHH~ssssFF|FFFFFFFFDDFFF      D Deep Mine lift
    ~HHHHHHHHHH~ssssFF|FFFFFFFFDDFFF
z40 ~HHHHHbHHHH~sss==FFFFBBBBBBBFFFF      b the bridge
    ~~~VVVVVVVV~...==....BBBBBBB....      B Beacon Hill (finale), T the tower
    ...VVVVVVVLLL..==....BBTTBBB....      V Sunny Village (hub)
z52 ...VVVVVVVLLL..==....BBT*BBB....      L learning places
    .LLVVVVVVVLLG##==####BBBBBBB....
    .LLVVVVVVV=============B=BBB....      = main road and paths
    .LLVVVVVVVLLG########GII=IIIIIII      G Gearwork Canyon (ch2), # the mesa and quarry
z64 ...VVVVVVVV.G########GII=IIIIIII      I Inkwater Cove (ch4)
    .ggggVVVV=V.G########GII=IIIIIII      g hedge garden and lookout
    mggggmmmm=m*G########GII=IIIIIII      (lair west of the mesa = Workshop Yard)
    mggggmmmm=mmG########GRR=RRRIIII      R Robot Rumble ring
z80 mggggmmmm=mmG########GRRRRRRIIII
    mmmmmmmmm=mmGGGGGGGGGGRRRRRRIIII      m Blossom Meadows (ch1)
    mmmmmmmmm=mmGGGGGGGGGGRRRRRRIIII
    mmmmmmmmm=mmmmmffffmmmRRRRRRIIII      f farm
z96 mmmmmmmmm=mmmmmffffmmmIIIIIIIIII
    mmmmmmmmm=mmmmmffffmmmIIIIIIIIII
    mmmmmmm*m=mmmmmffffmmmIIIIIISSSI      S Inkblot's beached ship
    mmmmmmmmmmmmmmmpmmmmmmIIIIIISSSI      p fishing pier
z112mmmmmmmmmmmmmmmpmmmmmmIIIIII*SSI
    mmmmmmmmmmmmmmmpmmmmmmIIIIIIIIII
    mmmmmmmmmmmmmmmpmmmmmmIIIIIIIIII      (beaches and sea all round the edge)
```

### 3.2 Regions and landmarks (new module `js/regions.js`, pure, owned by Stream A)

```
REGIONS (checked in this order; regionAt(x, z) returns the first hit, else 'meadows'):
  cove      x 0..47,   z 0..43     prologue   grass, palms (unchanged)
  village   x 0..48,   z 47..74    hub        (unchanged)
  beacon    x 86..108, z 40..62    finale     stepped hill: terraces at y 7, 9, 11, 13; a spiral path
  frost     x 48..127, z 0..41     ch3        highland 8..12 rising north; snow (white top) above y 11; waterfall
  gear      x 40..86,  z 48..92    ch2        the mesa as today + orange rock, cog and chimney decor
  ink       x 87..127, z 63..127   ch4        sand, purple ink puddles (flat decal blocks), palms, the ship
  meadows   x 0..86,   z 75..127   ch1        pink blossom trees, flower beds, the farm and pier
LAIRS (flat yard r 6 each; a ring of glow blocks that opens when the chapter's reboots are done):
  meadows  Picnic Hill    x 30.5, z 108.5   chonkking
  gear     Workshop Yard  x 43.5, z 79.5    magnet       (the old ARENA spot)
  frost    Frost Pool     x 80.5, z 16.5    snowglobe    (beside the waterfall's top)
  ink      Shipwreck Beach x 110.5, z 114.5 inkblot      (beside the ship)
  beacon   Beacon Top     x 97.5, z 51.5    robodaddy    (finale; boss.js ARENA moves here; yard at y 13)
BEACON tower: footprint x 95..99, z 47..50 (north edge of the hilltop, the yard stays clear), from y 13 to y 27,
  4 gem sockets (rings at y 17, 20, 23, 26), a lamp on top.
PATHS (two wide, tiled): the east road z 61..62 from the village to x 96; the meadow road x 36..37 south to z 110 then
  west to Picnic Hill; the north path x 62..63 from z 56 up to the highland (a ramp of half-steps, no jumps needed);
  a highland path east along z 38 to the Deep Mine apron and north along x 79 to Frost Pool; the cove path x 96..97 from
  the east road south to the Rumble and on to Shipwreck Beach; the spiral up Beacon Hill from (96, 62).
SIGNS: a region arch (two posts and a coloured beam) where each path enters a region, in the region's colour.
```

Region colours (fog tint and banner colour): meadows #F6A6C1, gear #E9964A, frost #8FD3F4, ink #9B7BD8, beacon #FFD45A.

### 3.3 What changes in the world generator (`world.js`, `layout.js`)
- `addMainland`: replace the "mostly flat" height with per-region shapes from `regions.js`: frost highland (heights
  8..12 with fbm, snow top block above 11, a one-wide waterfall column of water blocks at x 73..74 down the cliff into a
  pool, the river to the strait at Falls Beach); Beacon Hill terraces; the Inkwater beach band and ink decals; blossom
  trees in the meadows (pink leaf block), cogs and chimneys in gear. Keep every kept area (list above) flat and exact.
- New blocks are append-only in `B` (snow, blossom leaves, ink puddle, orange rock, glow ring). New textures go in the
  same atlas.
- `flatAreas` adds the lairs and the Beacon top yard.
- The Beacon tower is not voxels: it is one merged mesh (`js/beacon.js`) built once, with `fog: false`, outside chunk
  culling, so it can be seen from everywhere (2 draw calls at most: stone and glow). Its rings light by `saga.gems`.
- `layout.js`: `ROBOT_ZONES`, `ROBOT_SPAWNS` and `CRITTERS` are rewritten (Stream D owns the robot lists, Stream A the
  critters); `ARENA` moves to Beacon Top; `PATHS` replaced from `regions.js`. The old `ROBOT_ZONES` ids stay valid as
  names only (old reboot ids stay in the save).
- `minimap-rules.js`: marks become fewer and grouped by region: region names on the big map in region colours, the
  current chapter's lair and objective with a star, everything else small. Locked marks are hidden, not grey.
- Perf: the highland adds side faces; keep chunk triangle counts within 20% of today (check `__den.renderInfo`).

### 3.4 Old saves and positions
Terrain is generated by code, so it simply changes. Saved positions: all kept areas keep their cells, so `plot`,
`plots`, `village.repairs`, `mine`, `farm`, `deep` are untouched. Only `land` columns and `landBuilt` blocks can collide
with new ground. Rule: on first load, any land column or built block that falls inside a reshaped area (frost, beacon,
ink ship, lairs, paths, arches) is removed and refunded to the bag (land blocks and each block type to `counts`), with
one toast: "The island changed! Your blocks are safe in your bag." Nothing is lost. The hero starts at the home start spot.

## 4. Robots by region

### 4.1 Spawns (ids are new: `<region>-<n>`, so old reboot ids never clash)

| Chapter | Region zones (x, z, r) | Haywire robots | Friendly | Need |
|---|---|---|---|---|
| 1 | m1 (22, 96, 6), m2 (48, 104, 6), m3 (14, 118, 5) | 5 wobblebot, 1 bitbot (any spell works on these in ch1) | 2 tidybot, 1 beepbeep | 3 |
| 2 | g1 (56, 52, 5), g2 (84, 90, 5), g3 (50, 90, 5) | 3 clunkbot, 2 peekabot, 1 chonkbot, 1 wobblebot | 1 tidybot | 4 |
| 3 | f1 (64, 30, 6), f2 (92, 30, 6), f3 (70, 10, 5) | 3 sparkbot, 2 splitbot, 2 bitbot, 1 clunkbot | 1 beepbeep | 4 |
| 4 | i1 (94, 106, 6), i2 (116, 74, 6), i3 (120, 96, 5) | 3 frostbot, 2 foambot, 2 mixbot, 1 chonkbot, 1 wobblebot | 1 tidybot | 5 |

The zone centres are starting points: Stream D nudges each until this rule passes. Zone rule for `world.test`: a zone centre is at least r + leash + 2 from every place footprint,
lair and path crossing. Weakness: the open-world kinds use their fight.js element; the Rumble-only kinds (bitbot,
peekabot, splitbot, mixbot, chonkbot, foambot) use rumble.js `makeBot` weakness from the staffs owned, so a chapter
never shows a robot the child cannot reboot (check `canFight`; skip a spawn that cannot be fought yet).

### 4.2 Ramp and pacing
- Robots of a region appear when its chapter opens (earlier regions stay populated for free play). A muddled robot does
  a region job (prop on its head: a flower pot, a cog, a snowball, an ink bucket) so it looks like it belongs there.
- Rebooted robots stay as friendly helpers in their region, give a gift now and then (today's gift clock), and follow
  the hero a few steps when near: the region fills up with friends as the child plays.
- Robots respawn muddled the next day only in regions whose chapter is done (gentle free-play loot), never in the
  current chapter (no grinding).
- Need counts (3, 4, 4, 5) are "any of the region's robots", not all, so the child chooses.
- Each lair: a set-piece bout using the Rumble engine at the lair centre: two helper robots of that region, then the Big
  Bot with its existing trick (snowmen, umbrella, magnet). Bars as rumble.js (6), with the extra-bar ramp off. Losing
  is a "bump back to the lair gate", everything kept, try again at once.
- Finale: boss.js Robo-Daddy at Beacon Top, as today (two-daddies scene, then the fight), with its ARENA moved.

## 5. Game feel

- **Title screen** (`js/title.js`): the title art (or fallback: sky gradient, a code-drawn Beacon silhouette and
  island) with the game's name in big rounded type, a big Play button, a small "Old island" link (to
  `games/den-island-classic/`), and for a guest the hero choice (Wala / Flamecharge cards using img/crew art) and a
  P1/P3 toggle. Known children skip the level card entirely (their level comes from denUser). The world loads behind
  the title. Play unlocks audio and starts the music.
- **Storybook scenes** (`js/storybook.js`): full screen, the art fills the screen (cover), a cream speech panel at the
  bottom with portrait, name and line, a page dot row, Next (big) and Skip (small, top right). Clips play muted under the
  still (the still is the poster). Reduce-motion: no page slide, no clip. Lines are voiced from clips via voice.js.
- **Chapter title card**: 2.5 s full-screen card (art, "Chapter 2", the name, the goal line), a rising chime, Chowdie
  says "Chapter two! Gearwork Canyon!" (fixed lines `card.1` to `card.4`, `card.fin` "The Beacon! Let's climb!").
- **Objective banner** (`js/objective.js`): a pill under the top bar, always on outside scenes:
  "Chapter 2 · Gearwork Canyon — Reboot robots 2/4" then "Find Professor Magnet" then "Bring the gem to the Beacon"
  (gem goes in automatically; the step just plays the gem flight). Tap it: the minimap guide starts toward the target
  (the nearest muddled robot of the region, or the lair). Count text is shown, never voiced.
- **Quest arrow**: the existing guide arrow turns on by itself for the current objective after 20 s without progress,
  and a soft light pillar (one mesh) stands on the lair once it opens.
- **Region arrival**: entering a region shows its name big for 2 s ("Frostpeak Falls"), tints the fog to the region
  colour over 1 s and switches the music motif.
- **Music and sfx** (`js/tunes.js`, `js/sfx.js`): a gentle Web Audio pentatonic loop like the site's music.js, one
  motif per region (meadow: bright pluck; gear: wood-block ticks; frost: bells; ink: marimba; beacon: slow pad), a
  faster boss motif, ducked while a voice clip plays; the Sound button turns both off. Move rumble.js's `sfx()` (zap, pop,
  level) into `sfx.js` and add `chime`, `whoosh`, `gem`, `fizzle`, `coin`.
- **Spells feel like spells**: the question panel gets an element frame (ice blue, fire orange, earth brown), the staff
  glows while open, a right answer fires a beam from hero to robot with a burst, the robot spins, sparkles and hops;
  a wrong answer is a puff and "Fizzle! Look at the hint." (existing lines). Combo toast "2 in a row!" for quick reboots.
- **Loot, not chores**: a reboot pops 3 to 5 bouncy pickups (coins, a block, sometimes a sticker or potion) that fly to the
  HUD; a Big Bot drops a chest (img/den/chest-open.webp) with a staff level-up, coins, a sticker and the gem.
- **Toasts**: one queue, one at a time, story lines win, never on top of a how-to card; area toasts only when that area is open.
- **First minutes**: title, intro (skippable), then the home island with only three how-to cards (walk, tap Chowdie, the
  map). The floating "6 + 7 = ?" cubes and HUD sum only show within 10 blocks of their spot. Other how-to cards wait
  until their feature is first used.
- **Cut or fold**: the quest board stays but is "Bonus jobs" with no banner nag; errands stay optional; the 10-stone gate
  opens free at chapter 1's end; the help book gets "Story so far" (replay any seen scene) and "Chapters" (gems won).

## 6. Pod B art

Style line (in every prompt): "Warm children's picture-book gouache, soft brush texture, gentle colours, a chunky toy
world built from soft rounded cubes. No text, no letters, no numbers, no logos, no people." Characters are animals and
toy robots only, no human faces. Scenes are 1280x720 opaque; cut-outs are 1024x1024 on plain pale cream (cut out
afterwards). One variant each; only the title asks for 2. 20 stills and 3 short clips, in one batched list in
`games/den-island/ART-PODB.md`. Webp, under 250 KB each. Clips: Wan 2.2 image-to-video from the named still, 4 to 5 s,
silent, mp4 under 1.5 MB.

Character notes for prompts: Chowdie a small brown otter; Wala a small grey koala with a red bow; Flamecharge a little
orange phoenix chick; Baddie Daddy a big round green crocodile in a purple cape, a tall black top hat and a gold-topped
cane; Baddie a small green crocodile in a red-lined black cape; Robo-Daddy a silver tin toy copy of Baddie Daddy (tin
top hat, tin snout, little cape, round lamp on his hat); Immortal Dash a wise round owl; Mommy a purple elephant with a
red bow. The heroes are shown from behind or small, the Den's established look.

Every slot has a code fallback, so the game works before the art lands: scenes use a sky gradient in the region colour
plus the existing SVG portraits (portraits.js) and img/crew webps; chapter cards use the region colour and a big code
drawn icon (leaf, cog, snowflake, drop, lamp); Big Bot portraits fall back to a snapshot of the in-game rig; gems are
code-drawn octagons; clips fall back to the still.

The job list is in `games/den-island/ART-PODB.md` (same text as below).

```
T1  | games/den-island/art/title.webp (1280x720, opaque) | <style> A blocky toy island seen from the sea at golden hour: a cosy village of rounded cube houses, pink blossom trees, a snowy peak to one side, and on a hill in the middle a tall stone tower with a softly glowing lamp on top; a few small cute toy robots wave from the beach. Plain soft sky across the top third for the game's name. | 2 | title screen; logo text drawn by code
S1  | games/den-island/art/intro-1.webp (1280x720, opaque) | <style> A tall blocky stone tower on a green hill shining a warm golden light over a cosy blocky village; happy little toy robots carry blocks, water flowers and wave. Calm, sunny, cheerful. | 1 | intro page 1
S2  | games/den-island/art/intro-2.webp (1280x720, opaque) | <style> Inside a cosy cluttered inventor's workshop with cogs and springs: a big round green cartoon crocodile gentleman in a purple cape, a tall black top hat and a gold-topped cane proudly shows off a silver tin toy robot that is a funny copy of him, with a tin top hat, a tin snout and a little cape. Funny, warm. | 1 | intro page 2
S3  | games/den-island/art/intro-3.webp (1280x720, opaque) | <style> At dusk, a silver tin toy robot with a tin top hat and a little cape tiptoes away from a tall blocky tower on a hill, carrying four glowing gems (green, orange, blue, purple) in a cloth sack; the lamp on the tower is going dark. Comic sneaky pose, funny not scary, soft evening colours. | 1 | intro page 3; poster for V2
S4  | games/den-island/art/intro-4.webp (1280x720, opaque) | <style> Cute round toy robots in a blocky meadow in a silly muddle: one spins in circles, one has a flower pot on its head, two bump into each other, little swirly dizzy marks above them. Funny, not scary, soft afternoon light. | 1 | intro page 4
S5  | games/den-island/art/intro-5.webp (1280x720, opaque) | <style> Seen from behind on a grassy blocky hill at sunrise: a small brown otter, a small grey koala with a red bow and a little orange phoenix chick stand side by side looking toward a dark stone tower on a far hill. Brave, hopeful, ready for an adventure. | 1 | intro page 5
C1  | games/den-island/art/ch1.webp (1280x720, opaque) | <style> Rolling blocky meadows with pink blossom trees, neat farm patches, a little wooden fishing pier, and in the distance a big round sleepy toy robot sitting on a picnic hill. Bright spring colours. | 1 | chapter 1 card
C2  | games/den-island/art/ch2.webp (1280x720, opaque) | <style> A blocky orange-stone canyon with big friendly cogs set in the cliffs, little chimneys puffing round clouds, a small wooden workshop and rail tracks. Warm afternoon colours. | 1 | chapter 2 card
C3  | games/den-island/art/ch3.webp (1280x720, opaque) | <style> A snowy blocky mountain top with a sparkling waterfall pouring into a turquoise pool, icicles, soft snow on cube rocks, and in the distance a round toy robot shaped like a snow globe. Cool blues and whites. | 1 | chapter 3 card
C4  | games/den-island/art/ch4.webp (1280x720, opaque) | <style> A sunny blocky cove with palm trees, purple ink puddles on golden sand and a funny toy pirate ship beached on its side. Bright, playful. | 1 | chapter 4 card
FIN | games/den-island/art/beacon.webp (1280x720, opaque) | <style> Night: a tall blocky stone tower on a hill blazes with warm light, four coloured rings (green, orange, blue, purple) glow around it and a soft beam sweeps the starry sky over a blocky island. Magical, joyful. | 1 | finale card; poster for V3
B1  | games/den-island/art/boss-chonk.webp (1024x1024, cut out) | <style> A big round chunky toy robot king, lime green and silver, a tiny wobbly crown, sleepy happy eyes, sitting on its round bottom, centred on a plain flat pale cream background. Funny, not scary. | 1 | Chonk King portrait
B2  | games/den-island/art/boss-magnet.webp (1024x1024, cut out) | <style> A toy robot professor with a big red horseshoe magnet for a head, round glasses, a little bow tie, paper clips stuck all over its tin body, centred on a plain flat pale cream background. Funny, not scary. | 1 | Professor Magnet portrait
B3  | games/den-island/art/boss-snowglobe.webp (1024x1024, cut out) | <style> A round toy robot whose head is a snow globe with a tiny blocky house and snowflakes inside, a knitted scarf, mitten hands, centred on a plain flat pale cream background. Cosy and funny. | 1 | Snowglobe portrait
B4  | games/den-island/art/boss-inkblot.webp (1024x1024, cut out) | <style> A toy pirate robot with a tricorn hat, an inky purple umbrella, a bottle-shaped body with a little ink splash pattern, a cheeky grin, centred on a plain flat pale cream background. Funny, not scary. | 1 | Captain Inkblot portrait
B5  | games/den-island/art/boss-robodaddy.webp (1024x1024, cut out) | <style> A silver tin toy robot copy of a round crocodile gentleman: tin top hat with a round lamp on it, tin snout with a goofy grin, a little purple cape, holding a shiny gold-topped cane, centred on a plain flat pale cream background. Funny, not scary. | 1 | Robo-Daddy portrait
P1  | games/den-island/art/dash.webp (1024x1024, cut out) | <style> A wise round owl wizard with soft grey-brown feathers, small round spectacles and a short wooden staff with a glowing tip, kind eyes, centred on a plain flat pale cream background. | 1 | Immortal Dash portrait
G1  | games/den-island/art/gems.webp (1280x720, cut out) | <style> Four chunky faceted gems in a row, evenly spaced, each softly glowing: a green leaf-shaped gem, an orange cog-shaped gem, a blue snowflake-shaped gem, a purple drop-shaped gem, on a plain flat pale cream background. | 1 | code crops it into quarters
F1  | games/den-island/art/festival.webp (1280x720, opaque) | <style> A blocky village at night strung with glowing paper lanterns, the tall tower shining on its hill, happy toy robots and small animal friends (an otter, a purple elephant, little crocodiles) dancing and eating cookies. Joyful, warm. | 1 | finale page 2
F2  | games/den-island/art/polisher.webp (1280x720, opaque) | <style> Sunrise on a hilltop: a silver tin toy robot with a tin top hat happily polishes a big glowing lamp at the top of a stone tower with a cloth, little sparkles, a small brown otter waving below. Gentle, happy ending. | 1 | finale page 3
V1  | games/den-island/art/title.mp4 (from T1, 5 s, loop) | Gentle waves, the tower lamp pulses softly, the little robots bob and wave, a few clouds drift. Calm, no camera cuts. | 1 | title loop
V2  | games/den-island/art/dark.mp4 (from S3, 4 s) | The robot tiptoes a few steps with the sack of glowing gems while the tower lamp fades out. Gentle and comic. | 1 | intro page 3
V3  | games/den-island/art/relight.mp4 (from FIN, 5 s) | Four coloured lights fly up into the tower one by one, each ring glows, then the lamp bursts into a warm beam that sweeps the sky. | 1 | finale
```

## 7. Build split

Five streams. Stream S merges first and alone; then A, B, C and D work at the same time. Each keeps to its files;
shared files get only small additive blocks (marked `// remake <stream>:`). e2e sections are at the end of
`test/e2e.mjs`, numbered as below. Builder rules: `/home/user/den-tools/COMMON.md`.

**Names everyone codes against** (so streams don't wait on each other): `regions.js` exports `REGIONS`, `regionAt(x, z)`,
`LAIRS` (id, region, x, z, r, boss), `BEACON`, `REGION_COLOR`, `REGION_NAME`. `saga.js` exports `SAGA_DEFAULT`,
`CHAPTERS`, `chapterOf(save)`, `objective(save)`, `noteSaga(save, ev, arg) -> { save, play: [sceneId], toast }` with events
`bridge`, `reboot` (robot id), `lairOpen`, `bossBeaten` (boss id), `finale`, and `sceneSeen(save, id)`. A stream that needs
the other's file before it lands writes a tiny stub with the same names in its own branch and drops it at merge.

### S. Save the old island and the kids' progress (first, small; e2e 110 to 114)
Owns: `games/den-island-classic/` (the whole copy), `js/backup.js` + `test/backup.test.mjs` (new), the save-load wrapper
in `state.js` (`loadSave`, `writeSave` only), and the parent panel in `island-ui.js` (one button).
1. Copy `games/den-island/` to `games/den-island-classic/` as it is on main ae85126 (branch
   `claude/island-classic-2026-12-11`), without `test/`. In the copy change only: `childKey` prefix
   `denIslandClassic:` (its `:keep` copy follows), the first-load seeding (below), the page title "Den Island (old
   island)", and a small "New island" link. Nobody changes the classic copy after this stream.
2. Hard rules, each with a unit test:
   - Before the new island changes a save for the first time (a save with no `saga` field), it writes an untouched
     copy of every island save key it is about to touch to `<key>.backup-2026-12-11` (`denIsland:<user>` and
     `denIsland:<user>:keep`, raw strings, byte for byte). It never overwrites an existing backup key.
   - The classic copy, on its first ever load (no `denIslandClassic:<user>`), seeds itself from
     `denIsland:<user>.backup-2026-12-11`, else from `denIsland:<user>` if that has no `saga` field. So the old island
     opens exactly where the child left it. After that it only uses its own key.
   - The migration keeps everything earned. Only terrain and positions may reset (land refund rule, 3.4).
   - The parent panel (PIN) gets "Restore old island save" per child: it copies the backup back over
     `denIsland:<user>` (and `:keep`) after a confirm, then reloads. The next load migrates again from it.
3. Every save key and what happens to it:

| key | new island | classic copy |
|---|---|---|
| `denIsland:<user>` (willis, megan, daddy, mommy, guest) | migrated in place (adds `saga`, refunds land, see table below) after the backup | read once to seed, never written |
| `denIsland:<user>:keep` | follows its save as today | read once only if needed, never written |
| `denIsland:<user>.backup-2026-12-11`, `...:keep.backup-2026-12-11` | written once, never overwritten; restored only by the parent button | read once to seed |
| `denIslandClassic:<user>` (+ `:keep`) | never touched | its own save |
| `denIslandTime`, `denIslandTimeSpeed` (island time, PIN) | shared, unchanged | shared, unchanged |
| `denIsland:voice`, `denUser`, `denTreats`, DenStars (stars.js and backend) | unchanged | unchanged (guests still earn no DenStars) |

Inside `denIsland:<user>`: `level`, `hero`, `coins`, `counts`, `plot`, `places`, `inventory` (tools, potions),
`house`, `village`, `unlocks`, `plots`, `mine`, `story`, `robots`, `bestiary`, `robotQuest`, `deep`, `battle`, `board`,
`critterNaps`, `farm`, `fish`, `pets`, `errands`, `stickers`, `howto`, `portal`: all kept as they are. `land` and
`landBuilt`: kept except cells inside reshaped ground, which are refunded to `counts`. New: `saga = { ch: 0..5 (5 = finale done), seen: [scene ids], gems: [], beaten: [boss ids], reboots: { <region>: n }, landFixed: bool }`, salvaged per field like the rest.
`saga` from an old save: bridge not fixed → chapter 0; bridge fixed → chapter 1; `robotQuest.bossDone` → all
chapters, all gems, finale done (the Beacon is lit, lairs are re-fight only). Old saves with a fixed bridge still see
the intro once, and then the card "The island has a new story!".
e2e 110: classic URL loads from a seeded old save with the same coins and blocks. 111: new island writes the backup,
migrates, keeps coins, tools and stickers. 112: the parent restore button puts the old save back.

### A. Map and world (after S; e2e 120 to 126)
Owns: `world.js`, `regions.js` (new), `beacon.js` (new), `layout.js` except the robot lists, `minimap-rules.js`,
`minimap.js`, `critters.js` spots, `world.test`/`layout` tests, the land refund (`refundLand(save)` in a new
`js/landfix.js`, called by S's load wrapper with one line).
Does: 3.2 and 3.3; region arches; new blocks and textures; Beacon mesh with lit rings from `save.saga.gems`; region
detection for others; the big map restyle. Ship `regions.js` first (within the first hour) so B, C and D can import it.
e2e: 120 walk from the village to each region's arch along the paths (reachable), 121 Beacon seen from the village
and from Picnic Hill, 122 an old save with land in a reshaped area gets the refund, 123 frame rate and draw calls on iPad size.

### B. Story, chapters and scenes (parallel; e2e 130 to 136)
Owns: `saga.js`, `saga-lines.js`, `storybook.js` (new), `storybook.css` (new), `test/saga.test.mjs`; the voice list in
`voice.js` (add saga lines to `voiceLines`); the help book pages in `howto.js`/`howto-rules.js` ("Story so far",
"Chapters"); the art folder loader `art.js` (new: `artUrl(id)` returns the file or null, with the fallbacks in 6).
Does: all of 2 (chapter table, every line), the staff gifts and `dash.have`, deriving `saga` for old saves (shares the
derive function with S), Pebble's free gate at chapter 1's end, the scene replay. Voice clips: add lines, then HQ runs
`node tools/den-voices.js --lines games/den-island/js/voice.js --id den-island` (needs the xAI key); until then lines show as text.
e2e: 130 a new guest sees the 5 intro pages and can skip, 131 fixing the bridge plays ch1.open and the staff pick, 132
noteSaga through all chapters (with test hooks) ends in the finale, 133 replay a scene from the help book.

### C. Game feel and HUD (parallel; e2e 140 to 146)
Owns: `title.js`, `objective.js`, `tunes.js`, `sfx.js` (new), `hud.js` (toast queue, banner slot), `style.css`,
`index.html` (title markup, script tags), the level-card flow in `main.js` (behind the title), the spell panel look in
`spellpanel.js` (frame and beam only, not the banks), loot pickups.
Does: all of 5 except the scenes themselves; the chapter title card (calls B's `storybook.card(ch)` when there, a plain
card before); quieter first minutes; the "Old island" link on the title and in the help book.
e2e: 140 title then Play then the world, 141 banner shows the chapter and the count rises after a reboot, 142 banner
tap starts the guide, 143 the toast queue never shows two at once, 144 reduce-motion and touch on iPad.

### D. Robots, lairs and the finale (parallel; e2e 150 to 156)
Owns: `robots.js`, `fight.js` (append only), `ROBOT_ZONES`/`ROBOT_SPAWNS` in `layout.js`, `lairs.js` (new: the Rumble
engine running a story bout at a lair; refactor `places/rumble.js` so its ring centre is a parameter, the Rumble ring
itself unchanged), `boss.js` (ARENA from `LAIRS.beacon`), region props on robots, loot drops on reboot (calls C's
`loot.burst` when there, else today's block gift).
Does: all of 4; calls `noteSaga` on reboot, lair open, boss beaten and finale.
e2e: 150 chapter 1 robots appear only after the bridge, 151 three reboots open Picnic Hill, 152 a lair bout with test
hooks gives the gem, 153 the finale at Beacon Top, 154 a bump-back keeps everything.

### Order and shared files
1. S ships alone (small). 2. A ships `regions.js` in its first slice; B, C, D start straight away on stubs. 3. All
ship small slices through `ship.sh`. 4. HQ, after the last merge, plays one new guest from title to chapter 2 at both
sizes, adds the Pod B art as it arrives, and runs the voice clips.
`main.js`: each stream adds one import block and one `createX(ctx)` call in its own marked block near the end of setup,
and its `__den` hooks at the end of the `__den` object; no stream edits another's block. `state.js`: S owns the
load/write wrapper; B adds `saga` to `emptySave`/`clone`/`salvage` (one line each). `layout.js`: A, except D's robot lists.
`index.html`: C; others ask C's markup by adding their own element from JS. Save fields: only `saga` is new.
