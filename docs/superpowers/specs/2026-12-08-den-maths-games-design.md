# Three Den maths games (design)

**Intent.** The owner wants a playable game, built with HKUDS Game-Anything, in which Megan (P3 in 2027) and Willis (P1 in 2027) learn maths while playing. The owner asked HQ to propose the game and to delegate to the artwork, story and software teams.

**The owner's choice (2026-12-08):** build all three proposed games. Chowdie and Baddie host games aimed at Megan (P2 and P3 maths); Wala hosts the game aimed at Willis (P1 maths).

**Game 1: Chowdie's Hawker Stall (Megan, P2–P3).** The child runs a hawker stall with Chowdie. Customers queue with orders; the child serves the right amount, works out the bill, and gives the right change. Correct service earns coins; coins unlock dishes and stall decorations. A wrong amount or wrong change means the customer leaves unhappy and no coins are earned. Calm pace, no timer. Maths: P2 (multiplication tables 2, 3, 4, 5, 10; dollars and cents to $10; adding and subtracting to 1000) through P3 (tables 6–9, 2- and 3-digit × 1-digit, division with remainder, change from $5, $10, $20, two-step orders). 5 stages of 8 customers.

**Game 2: Baddie's Robot Rush (Megan, P2–P3).** Baddie's robots march toward the Den carrying sums; the child stops each robot by tapping or typing its answer. Waves get faster within a stage but the first wave of each stage is untimed, and a wrong answer slows the robots instead of ending the game. Maths: P2 tables 2, 3, 4, 5, 10 and their division facts; P3 tables 6–9, missing-number facts (7 × ? = 56). A "boss robot" ends each stage with a two-step word problem. 5 stages.

**Game 3: Wala's Bridge Builder (Willis, P1).** Wala needs to cross a river; gaps in the bridge show a target length, and the child drags planks whose lengths add up to the gap. Maths: number bonds within 10, then 20; adding two and three numbers; later, measuring a gap in units and in cm with a ruler; later still, tens and ones planks to 100. No timer, no losing: a wrong plank wobbles and falls, Wala tries again. 5 rivers of 6 gaps.

**Shared rules for all three.** A wrong answer gets a picture hint (groups drawn out, coins laid out, a number line, plank lengths shown) and a second try. A stage unlocks when the one before is finished with at least 6 of 8 (or 5 of 6) right. Questions are generated from rules, so rounds differ. Each game can be played by either child; the hub lists Robot Rush and Hawker Stall under Megan's level and Bridge Builder under Willis's.

**Goals.** For each game: playable on iPad and phone by touch; a round takes 5–10 minutes; every question is generated from rules so rounds differ; progress and coins are saved on the device per child; finishing a stage for the first time gives Den stars.

**Non-goals.** No accounts, no online play, no leaderboards, no publishing to Game-Anything's GameHub, no timer pressure, no in-game purchases.

**Anti-goals.** A game that can be won by tapping at random; maths errors in any generated question or hint; text in pictures; anything that needs a paid service or a network connection to play.

**Constraints.** Static files only, served from GitHub Pages under `games/hawker-stall/`, `games/robot-rush/`, `games/bridge-builder/`; any engine or library is bundled locally (no CDN at play time); Singapore setting and prices that make sense ($0.60–$6); British spelling; MOE terms; characters from the Den; no real people; voices optional (xAI clips for Chowdie's lines if cheap); art through the owner's Pod B Studio job list or xAI Grok, never the old RunPod toolkit.

**Approaches considered.** HQ proposed Hawker Stall alone; the owner chose all three, each aimed at one child, which also answers the concern that Robot Rush's speed would suit a P1 child badly (it is Megan's).

**How it gets made (HQ's calls).**
- Software team builds it with Game-Anything (`ga` workflow: requirements, knowledge file, template, checkpoints, `ga verify`), installed in a scratch folder outside the Den repo. If Game-Anything cannot run here or needs a paid key, build the same design as plain HTML/JS and say so.
- Story team writes the knowledge file: the question rules per stage, the hint for each kind of mistake, customers, dishes and prices, Chowdie's lines.
- Artwork team lists the pictures needed (stall, 8 dishes, 6 customers, coins and notes, decorations) and HQ sends the list to the Pod B Studio session; artwork adds the hub entry (a "Games" spot or card) once the game is merged.
- Stars: the game records a star event in the same localStorage format `stars.js` uses, keyed `games/<game>/index.html`, so the Star Bank counts it.

**Left to the builders.** Engine choice within Game-Anything's templates, screen layout, exact stage tuning, sound effects.

**Order.** Hawker Stall first (it sets the shared code: question generators, hints, saving, stars), then Robot Rush, then Bridge Builder.

**Done when.** For each game, every stage can be played start to finish on a 390-wide and a 1280-wide screen with touch; a script proves that random tapping cannot finish a stage and that 500 generated questions per stage all have a correct keyed answer; `ga verify` (if used) passes its "domain rules decide outcomes" check; HQ plays it and merges.
