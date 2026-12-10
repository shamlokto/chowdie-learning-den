# Den Island: the big round (debug, deep mine, big fights, island life)

Date: 2026-12-10. Owner's ask, word for word:

> run one round of debugging of the den island. I want more tasks and variety as well other than the three things for
> collecting blocks. The mining is too minimal. Research minecraft and build things. Fighting will be a big thing (with
> spells cast by chinese/english/science)

## Why

Willis (P1, hero Wala) and Megan (P3, hero Flamecharge) play Den Island a lot. They have built big houses. The game
now runs out of things to do: three learning places, a mine with about fifty fixed blocks, and robot fights that are
one question each. The owner wants the game loop of a block-building adventure game: dig deep, find things, make
things, fight with spells. The learning is in the spells and the tasks, not bolted on.

## What we take from the genre (and what we do not)

A block adventure game keeps children busy with a loop: go out, gather, come home, make something better, go further.
Ores sit deeper the rarer they are, a better pick reaches them, a furnace turns ore into bars, a bench turns bars and
blocks into tools and furniture. Around that loop sit calm jobs (farming, fishing, pets, trading) and exciting ones
(fights, bosses, exploring). Surveys of children put fighting, building and exploring at the top.

We take the loop and the kinds of activity. We copy nothing else: our own names, looks, creatures, recipes and words.
No word on `quest.js` `BANNED` may appear anywhere a child reads or hears. Nothing scary. Robots are rebooted, never
destroyed. No hunger, no dying, nothing is ever lost.

## Five streams, built in parallel

Each stream works in its own worktree and branch, and ships to main by itself when a milestone works (see Shipping).

### D. Debug round (ships first)

One round, not a campaign. Play the real game in a browser as Willis, as Megan and as a guest, on desktop, iPad and
phone sizes: start, build, bridge, village, shop and trade, the three learning places, quest board, critters, mine,
robots, boss, land blocks, plots. Write down what is broken or confusing, fix what a child would hit, list the rest.

Known issues to fix in this round:
- The village draws too much (323 calls against a 237 baseline; e2e section 18 fails). Get it back under budget.
- Critter naps reset on reload (a reload gives another block). Save the nap.
- First play shows five toasts in a row. Queue or trim them.
- The snack line plays once per save. It should play once per day.
- On a phone the shop panels cover the house button and the coins pill, and Mommy's shop list is very long.
- Boss fight progress is lost on reload mid-fight. Saving the phase is enough.
- An old v1 build must not wreck a v2 save (a guard on load is enough).

### M. Deep Mine, forge and making things

The mine becomes a place to dig for real.
- **Dig anywhere.** A new mine region where every rock block can be dug, going down many layers. The old quarry stays
  and is the way in (or sits beside it). The child must always be able to see the hero underground (a cutaway view,
  an open pit, or another answer the builder finds), and must never get stuck: a way back up always exists.
- **Layers.** Rarer finds sit deeper and need a better pick. At least five finds beyond sunstone and moongem, with our
  own names (for example copper pebbles, silver, gold, star crystal), plus fossils and a rare treasure chest.
- **Fresh every day.** The mine refills from the date, so there is always more to dig. Tunnels from yesterday go.
- **Light and movement.** Lanterns to place, ladders or stairs, and a mine cart or lift back to the top.
- **Forge.** Digby's forge turns ore into bars (a short wait, no fuel fuss). Bars sell for good coins.
- **Making bench.** Recipes turn bars and blocks into better picks and into furniture and decor blocks to place in the
  house: at least ten (door, window, bed, table, chair, lamp, fence, stairs, rug, bookshelf, flowerpot and the like).
- **Learning.** Fossils and the treasure chest ask a Science question to open (the spell panel, earth bank). Stone
  tablets ask a Chinese or English question. These pay well. Plain digging asks nothing.

### F. Big fights with spells

Fighting becomes a main activity. Ice is Chinese, Fire is English, Earth is Science. A spell is cast by answering.
- **Robot Rumble.** A new arena place with rounds. Each round sends in more haywire robots; every fifth round has a
  mini-boss. Clear rounds for coins, trophies and rare blocks. The best round is saved. No timers.
- **More robots.** At least five new haywire kinds with their own silly behaviour (one throws foam balls, one needs two
  different spells, one splits into two small ones, one hides, a big one with more bars, and so on).
- **Spell growth.** Right answers give spell stars per element. Stars raise the spell's level (five levels with
  titles). A higher level looks bigger and does more (a level 3 spell also stuns robots nearby, and so on).
- **Streaks.** Three right first time in a row charges a Mega Spell that hits every robot near the hero.
- **Three new bosses**, one per subject, each with its own trick, then a Robo-Daddy rematch. All silly, none scary.
- **Gear.** Pillow armour (more bounces) and a shield, bought with coins.
- **Feel.** Spell bolts that fly, bars over robots, a pop when a robot reboots, a short win tune (made in code).
  Respect reduce-motion. The game pauses while a question is open (it already does).

### A. Island life

Calm jobs that are not "answer five questions for blocks".
- **Farm.** Soil beds, seeds, a watering can, crops that grow in real minutes (carrot, corn, pumpkin, sunflower and
  more). A Science "plant doctor" question can speed one up. Crops sell, and feed critters.
- **Pets.** Feed a critter its favourite crop a few times and it becomes a pet that follows the hero.
- **Fishing.** A pier, a rod, a bobber that dips: tap to catch. A dozen fish of our own invention. A big fish asks a
  Chinese or English question. Fish sell.
- **Errands.** Villagers ask for things ("Bring me 2 carrots", "Catch a fish for me") and pay in coins and blocks.
  The quest board offers these too.
- **Sticker book.** A collection of fish, crops, pets and (if they exist in the save) fossils and robots fixed.

### Q. More questions

Each spell bank has 30 questions per child, so they repeat. Grow all six banks to at least 90 each, same shape, same
rules, aligned to MOE P1 and P3 (Chinese: 欢乐伙伴 vocabulary for the level). Add clips for new voiced lines with
`tools/den-voices.js` if the dry run costs under 3 US dollars in total; otherwise the device voice reads them.

## Rules every stream follows

- Old saves load with nothing lost. New save fields live under the stream's own key (`deep`, `battle`, `farm`, `fish`,
  `pets`, `errands`, `stickers`), with defaults filled in by `migrate`/salvage. Guests earn no DenStars.
- `BLOCK_TYPES`, `TOOL_IDS`, `KIND_IDS`, `POTION_IDS` are append-only. On a merge conflict keep main's order first.
- Exactly one right answer per question. Hints never give the answer. Never voice a live value the child creates.
- Willis's money is whole dollars, or cents under $1. Megan's is $x.yz.
- The only children named are Mei, Zack, Arjun and Hana. No real person's face. MOE wording.
- Works by touch on an iPad and a phone. Keep the frame rate: do not add draw calls to the village; build far things
  only when the hero is near (see `boss.js` `BUILD_R`).
- New code goes in new modules with a `createX(ctx)` factory and pure rule files beside them. Touch `main.js` only to
  wire (import, create, update, tap routing, save hooks).
- Never print or commit API keys. Tests block `https://script.google.com/**`.

## Where things go on the map

Regions (the builder checks the ground and may shift inside the region):
- Deep Mine: the north-east, x 96 to 124, z 14 to 40, plus the forge and bench near the old mine or the village.
- Robot Rumble: the south-east, x 90 to 110, z 82 to 100.
- Farm, pier and pets: the south, x 44 to 90, z 90 to 124.

## Testing, sized for a game

Unit tests for new rules. One short browser smoke section per feature. e2e section numbers: D 43 to 49, M 50 to 59,
F 60 to 69, A 70 to 79. No full e2e runs, no review rounds, no long play-throughs. We fix what the children find.

## Shipping

A stream ships a milestone as soon as it works: merge main in, run the unit suite, the hub check and its own smoke
sections, open a PR and merge it. Streams ship several times. Small and often beats one big merge.
