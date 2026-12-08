# Task 8b report: P1 Maths decks 09-12 (Willis)

Branch claude/gifted-lamport-kledoa. One commit, "P1 Maths 09–12". Not pushed.

## Built
All four decks use the deck08 engine and look. Chowdie hosts, Wala cheers on the finish slide. Each has 8 learn slides (the first is "Maths around us"), 3 try-its, 5 star checks and a finish slide.

- **09 Length in Centimetres.** Longer/shorter, taller, why a ruler (clips lead-in), the ruler and 1 cm, measuring from 0, drawing a line, comparing and ordering in cm. Try-its: read the ruler, longer/shorter/taller/order, draw the line (+1 cm builder). Every ruler reading starts at the 0 mark. Star checks use fresh lengths (10, 6/8/11 ribbons, 6/11/9 order, pole heights, "where does the left end go").
- **10 Numbers to 100.** Count in tens, tens and ones (base-ten blocks), read and write, greater/smaller, ordering on a 0 to 100 line, number patterns, missing numbers. Try-its: make the number (+1 ten / +1 one builder), greater or smaller, number patterns.
- **11 Adding and Subtracting within 100.** Add tens and ones, column method, regroup (make a new ten), column with carry, subtract without and with opening a ten, quick sums in your head (2-digit with ones and with tens). Try-its: add, add with regrouping, take away. Star checks 43+26, 45+38, 78-35, 61-28 and a 58-20 story.
- **12 Groups and Sharing.** Equal groups, repeated addition, the times sign, groups of ten (4 x 10 = 40, within 40), sharing equally, making equal groups, groups and sharing together. No division sign, nothing left over. Try-its: how many altogether, share equally, equal groups (and how many groups).

All pictures are inline SVG (rulers, base-ten blocks, number lines, plates of counters). No new image files.

## Hub and manifest
Four new cards with new-stickers in #p1-maths (badge now "12 lessons", intro wording unchanged). levels.json statuses set to live. den-levels.py run (index.html unchanged by it).

## Voices
227 new clips for the four decks (about $0.25). Multi-round try-its have `plan` hooks (mcTry via planOf; deck 10 builder has a three-attempt plan per round). No stale clips, so no pruning was needed. Say lines write "centimetres" in words; "cm" appears in pictures, buttons and where the abbreviation is taught.

## Tests
- den-check on the four decks: 4 decks, 0 failures (includes voice coverage and text-inside-stage at the widths checked).
- den-check --hub: 5 checks, 0 failures.
- Playwright (script.google.com blocked): every deck played to a win, all 3 try-its and 5 star checks earned, 8 stars each, no page errors.
- Screenshots of every slide reviewed by eye.

## Concerns
- sources.md lists "to the nearest cm" (1.4). The brief says no rounding, so all lengths end exactly on a mark and the deck never says "nearest".
- Deck 10 builder and deck 09 line-drawing builder rely on den-play sweeps/plans for clip coverage; coverage passed.
- Decks 05-08 were not touched.

## Fix round 1
Fixed review items 1-9: deck 09 draw-the-line `plan` (overshoot, short, correct per round), deck 10 hint compares tens/ones, singular "1 ten/1 one", "centimetres" in voiced text, star check 5 wording, no 102 distractor, blue leftover cubes, dead code removed, deck 10 finish "Numbers to 100 star!".
Commands and output:
- `PRUNE=1 FORCE=1 node tools/den-voices.js maths/p1-deck09.html` then 10, 11, then a plain run: deck09 63 clips (9 new, 4 pruned), deck10 62 clips (14 new, 12 pruned), deck11 52 clips (0 new).
- `node tools/den-check.js` on decks 09-12: `4 decks, 0 failures`.
- `node tools/den-check.js --hub`: `hub: 5 checks, 0 failures`.
- Playwright win replay (script.google.com blocked), decks 09-11: 8 stars each, errors [].
- Direct key check: all 8 draw-the-line "too short/too long" lines (N = 4, 7, 9, 10) have clips.
