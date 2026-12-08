# Chowdie's Hawker Stall: a maths game for the Den (design)

**Intent.** The owner wants a playable game, built with HKUDS Game-Anything, in which Megan (P3 in 2027) and Willis (P1 in 2027) learn maths while playing. The owner asked HQ to propose the game and to delegate to the artwork, story and software teams.

**The game.** The child runs a hawker stall with Chowdie. Customers queue with orders; the child serves the right amount, works out the bill, and gives the right change. Correct service earns coins; coins unlock dishes and stall decorations. The maths decides the outcome: a wrong amount or wrong change means the customer leaves unhappy and no coins are earned. Calm pace, no countdown timer in the first version.

**Two modes, chosen from the signed-in child (`denUser`), switchable on the title screen.**
- *Willis (P1):* count out items (to 10, then 20); "2 curry puffs and 3 more" (add within 10, then 20); "I ordered 7 but only want 4" (subtract); make an amount with coins (10¢, 20¢, 50¢, $1) in whole dollars or cents only.
- *Megan (P3):* "4 plates, 6 satay each" (tables 6, 7, 8, 9, then 2-digit × 1-digit); share sticks equally with remainders; bills in dollars and cents; change from $5, $10, $20; two-step orders.
- Each mode has 5 stages of 8 customers; a stage unlocks when the one before is finished with at least 6 of 8 right. Wrong answers get a picture hint (groups drawn out, coins laid out), then a second try.

**Goals.** Playable on iPad and phone by touch; a round takes 5–10 minutes; every question is generated from rules so rounds differ; progress and coins are saved on the device per child; finishing a stage for the first time gives Den stars.

**Non-goals.** No accounts, no online play, no leaderboards, no publishing to Game-Anything's GameHub, no timer pressure, no in-game purchases.

**Anti-goals.** A game that can be won by tapping at random; maths errors in any generated question or hint; text in pictures; anything that needs a paid service or a network connection to play.

**Constraints.** Static files only, served from GitHub Pages under `games/hawker-stall/`; any engine or library is bundled locally (no CDN at play time); Singapore setting and prices that make sense ($0.60–$6); British spelling; MOE terms; characters from the Den; no real people; voices optional (xAI clips for Chowdie's lines if cheap); art through the owner's Pod B Studio job list or xAI Grok, never the old RunPod toolkit.

**Approaches considered.** (1) Hawker Stall: covers the most P1 and P3 maths including money, calm pace; chosen by HQ, the owner having handed over the choice. (2) Wala's Bridge Builder: good puzzle, fewer topics. (3) Baddie's Robot Rush: fastest tables drill but speed pressure suits a P1 child badly.

**How it gets made (HQ's calls).**
- Software team builds it with Game-Anything (`ga` workflow: requirements, knowledge file, template, checkpoints, `ga verify`), installed in a scratch folder outside the Den repo. If Game-Anything cannot run here or needs a paid key, build the same design as plain HTML/JS and say so.
- Story team writes the knowledge file: the question rules per stage, the hint for each kind of mistake, customers, dishes and prices, Chowdie's lines.
- Artwork team lists the pictures needed (stall, 8 dishes, 6 customers, coins and notes, decorations) and HQ sends the list to the Pod B Studio session; artwork adds the hub entry (a "Games" spot or card) once the game is merged.
- Stars: the game records a star event in the same localStorage format `stars.js` uses, keyed `games/hawker-stall/index.html`, so the Star Bank counts it.

**Left to the builders.** Engine choice within Game-Anything's templates, screen layout, exact stage tuning, sound effects.

**Done when.** Both modes can be played start to finish on a 390-wide and a 1280-wide screen with touch; a script proves that random tapping cannot finish a stage and that 500 generated questions per stage all have a correct keyed answer; `ga verify` (if used) passes its "domain rules decide outcomes" check; HQ plays it and merges.
