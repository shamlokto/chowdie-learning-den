# Chowdie's Hawker Stall: game content

This folder's `content.json` is the knowledge file for the game: the maths rules for every stage, worked examples, the hint for each kind of mistake, the dishes and prices, the customers, and Chowdie's lines. The story team wrote it. The software team builds the game around it.

## How to read `content.json`

- **`money_note`**: all money is an integer number of **cents** (`price_cents`). Compare answers in cents, never as floats. Show P1 money as `60¢` or `$5`, and P3 money as `$4.20`.
- **`dishes`** (8): `id`, `name`, `one` (the singular phrase, e.g. "plate of chicken rice"), `plural` and `price_cents`. The prices are realistic for a Singapore hawker centre and run from 60¢ to $5.00. `p1` marks the only dishes that P1 questions may price: `cents` (under $1) or `dollars` (whole dollars). P1 never mixes dollars and cents.
- **`customers`** (6, all invented, no real people): `greeting`, `thanks` (served right), `unhappy` (still wrong after the second try), and `phrases`. These are templates that wrap the generated order: `{order}` is the question's `prompt`, unchanged, after an optional short greeting. Any customer can serve any question type.
- **`chowdie`**: `praise` (right first or second time), `encourage` (first wrong try, shown with the hint), `second_try_wrong`, `stage_clear`, `stage_retry` (`{right}` = the number right), and a `welcome` line per child.
- **`hints`**: one entry per kind of mistake.
  - `when` says how to detect it from the child's answer.
  - `picture` describes the drawing to show (draw it in code or art; **no text inside pictures** except numbers on labels).
  - `chowdie` is the line Chowdie says with it.
- **`modes`**: `willis` (P1) and `megan` (P3). Each has 5 `stages` of 8 customers. The pass mark is 6 of 8, which unlocks the next stage.
  - `mix` says how the 8 customers are split between the stage's question types.
  - Each `types[]` entry has these fields:
    - `rule`: the exact generation rule, precise enough to code.
    - `answer_input`: how the child answers and how it is checked.
    - `hint`: which hint key(s) to use; `a / b` means choose by the mistake.
    - `examples`: 5 worked examples, each with `params`, `prompt` and `answer`. Two-step questions also have `steps`, and money answers also have `answer_cents`.

## Stages at a glance

| Stage | Willis (P1) | Megan (P3) |
|---|---|---|
| 1 | Count out 1–10, then 11–20 items | Tables 6 and 7, then 8 and 9 (plates × sticks) |
| 2 | Add a + b: sum 3–10, then 11–20 | 2-digit × 1-digit, then 3-digit × 1-digit |
| 3 | Take back: ordered 5–10, then 11–20 | Division with remainder: 2-digit ÷ 1-digit, then 3-digit ÷ 1-digit |
| 4 | Equal groups (2–5 plates × 2–5) and add/subtract within 100 **without regrouping** | Bills (2–3 dishes) and change from $5, $10 or $20 |
| 5 | Make amounts with coins (20¢–$1, steps of 10¢) or with notes and $1 coins ($2–$20); whole-dollar bills | Two-step: add a bill then give change; multiply then subtract |

All of this is inside the MOE syllabus:
- **P1**: numbers to 100; addition and subtraction within 20, then within 100; equal groups; money in cents only or dollars only.
- **P3**: multiplication tables to 10; 2- and 3-digit × 1-digit; division with remainder; money in dollars and cents (adding and subtracting only); two-step word problems.

## Rules for the game logic

- **Money answers** (make an amount): any set of coins or notes whose total equals the amount is right. Don't require a particular set.
- **Division** has two answers (`each`, `left`). It is right only when `each × plates + left == sticks` **and** `left < plates`. If the first part holds but `left ≥ plates`, use the `remainder_too_big` hint.
- **Two-step**: if the answer equals the step-1 result, use `two_step_one_step`.
- **Random tapping must not win**: use a number pad, or serve or select items. Avoid a few big answer buttons, or use at least 4 choices with the right one in a random position.

## Checking

`tools/make-content.py` is the reference generator. Running it rebuilds `content.json` exactly (it is seeded). Each question type has a **generator** and a separate **checker** that recomputes the answer a different way, for example the column method for multiplication or `q × d + r == n` for division. The script checks all 110 examples, then generates and checks **500 more questions for every type** (11,000 in all) before it writes the file.

`tools/verify-content.py content.json` is a third, independent check. It re-reads only the JSON, takes the numbers from each prompt, and recomputes every answer. Result: 110 examples, 0 wrong.

Neither tool is loaded by the game. Port the rules into the game's own generator, and use these to test it.
