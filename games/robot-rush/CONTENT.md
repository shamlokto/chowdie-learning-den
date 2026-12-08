# Baddie's Robot Rush: game content (Megan, P2–P3)

The story team wrote this content. `content.json` is the knowledge file.

- `tools/make-content.py content.json` rebuilds it exactly (seeded).
- `tools/verify-content.py content.json` re-checks every worked example from the JSON alone.

The game loads neither tool.

## Stages

Each stage has 3 waves of robots (6, 6, then 8). The first wave is untimed and later waves get a little faster. A wrong answer slows the robots down; it never ends the game. Each stage ends with a boss robot carrying a two-step word problem.

| Stage | Level | Facts | Boss robot (two steps) |
|---|---|---|---|
| 1 Rusty robots | P2 | × and ÷, tables 2, 5, 10 | n robots × t bolts, + c |
| 2 Speedy robots | P2 | × and ÷, tables 3, 4 | n boxes × t batteries, − c |
| 3 Clever robots | P3 | × and ÷, tables 6, 7, plus missing numbers | n × t gears, ÷ c bins (exact) |
| 4 Giant robots | P3 | × and ÷, tables 8, 9, plus missing numbers | a × b + c × d lights |
| 5 Baddie's mega robot | P3 | all tables (6–9 weighted), missing numbers 6–9 | (a × b − c) ÷ d teams (exact) |

**Missing numbers** use the fact family of t (the table) and o (2–10), with one number hidden. The four forms are `t × ? = p`, `? × t = p`, `p ÷ ? = t` and `? ÷ t = o`.

Each type in `content.json` has:
- `rule`: precise enough to code.
- `hint`: the hint key(s); `a / b` means choose by the kind of mistake.
- 5 worked examples, each with `params`, `prompt` and `answer`. Bosses also have `steps`.

All answers are whole numbers. Use a number pad so random tapping can't win.

The pass mark is 6 of 8, which unlocks the next stage. The software team may tune how this is scored across waves (the `pass_mark.note` field in `content.json`).

## Hints

`hints[key]` has four parts:
- `when`: how to detect the mistake.
- `picture`: the drawing to show; no words, numbers only.
- `baddie`: a playful line.
- `chowdie`: the helpful line.

The hint keys are `times_wrong`, `divide_wrong`, `missing_wrong` and `boss_one_step`. Use `boss_one_step` when the answer equals the step-1 result.

## Lines

- **`lines.baddie`**: intro, robot_stopped, wrong, boss_appears, stage_clear, stage_retry. He is funny, never mean: he boasts about his robots and never mocks the child.
- **`lines.chowdie`**: welcome, praise, encourage.

## How the arithmetic is checked

- Every type has a generator and a separate checker that recomputes the answer another way: repeated addition, repeated subtraction for division, and the fact family for missing numbers.
- Divisions in the boss problems are built to come out exactly.
- The 90 worked examples are checked, plus 500 generated questions per type (9,000 in all).
- `verify-content.py` re-checks all 90 examples from the prompts: 0 wrong.
