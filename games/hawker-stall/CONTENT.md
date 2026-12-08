# Chowdie's Hawker Stall: game content (Megan, P2–P3)

The story team wrote this content for the game. The software team builds the game around it.

| File | What it is |
|---|---|
| `content.json` | Full knowledge file: question rules per stage, worked examples, picture hints, dishes, customers and Chowdie's lines. |
| `content.js` | `window.HAWKER_CONTENT = {dishes, customers, lines}`, in the shape the software team asked for. It is generated from the same data, so the two always agree. |
| `tools/make-content.py` | Reference generator. Rebuilds both files exactly (seeded): `python3 tools/make-content.py content.json content.js`. |
| `tools/verify-content.py` | Independent re-check of every worked example, from the JSON alone. |

Neither tool is loaded by the game. Port the rules into `questions.js`, and use the worked examples as test fixtures.

## Money facts (Singapore)

- **Notes:** $2, $5, $10, $50, $100. There is **no ordinary $20 note**, so "$20" is written as "two $10 notes".
- **Coins:** 5¢, 10¢, 20¢, 50¢, $1.
- **All amounts are integer cents** (`price_cents` in `content.json`, `price` in `content.js`). Compare answers in cents, never as floats. Show money as `$x.yz`. P2 questions use whole dollars only (adding and subtracting dollars and cents is P3).

## Dishes (8, realistic hawker prices)

| Dish | Price |
|---|---|
| Chwee kueh | 60¢ |
| Satay stick | 80¢ |
| Roti prata | $1.20 |
| Kopi | $1.40 |
| Curry puff | $1.60 |
| Ice kachang | $3 |
| Chicken rice | $4 |
| Char kway teow | $5 |

The three whole-dollar dishes (marked `p2: "dollars"`) are the only ones used in P2 bills. Each dish has `one`, the singular phrase ("plate of chicken rice"), and `plural`.

## Stages (8 customers each; 6 of 8 right unlocks the next)

| Stage | Level | Questions |
|---|---|---|
| 1 Plates of food | P2 | g plates × 2, 3, 4, 5 or 10 on each (g = 2–10) |
| 2 Busy kitchen | P2 | Add within 1000 (customers 1–4), subtract within 1000 (customers 5–8); regrouping allowed |
| 3 Counting the money | P2 | Count 3–7 notes and coins, totalling $1–$10 (customers 1–4); dollars-only bill or change from a $10 note (customers 5–8) |
| 4 Big orders | P3 | Tables 6–9 (customers 1–3), 2-digit then 3-digit × 1-digit (customers 4–6), division with remainder (customers 7–8) |
| 5 Bills, change and two-step | P3 | Bills of 2–3 dishes (1–2); change from $5, $10, two $10 notes or $50 (3–5); add-then-change (6–7); multiply-then-subtract (8) |

In `content.json`, each stage lists its `types[]`. Each type has:
- `rule`: the exact generation rule, ready to code.
- `answer_input`: how the child answers and how it is checked.
- `hint`: the hint key(s); `a / b` means choose by the kind of mistake.
- `examples`: 5 worked examples, each with `params`, `prompt` and `answer`. Two-step questions also have `steps`, and money questions also have `answer_cents`.

## Hints

`hints[key]` has three parts:
- `when`: how to detect the mistake.
- `picture`: the drawing to show. Draw it in code; no words in pictures, numbers only.
- `chowdie`: his line.

`content.js` `lines.hint` gives Chowdie's line for the software's eight keys (count, add, sub, coins, times, share, bill, change).

Special checks:
- **Division**: the answer is right only when `each × plates + left == sticks` **and** `left < plates`. If only the second condition fails, use `remainder_too_big`.
- **Two-step**: if the answer equals the step-1 result, use `two_step_one_step`.

## Customers (6, all invented)

Uncle Tan (taxi uncle), Auntie Mei, Auntie Rosnah (school canteen), Jun Wei (P2), Priya (P4) and Grandpa Bala. Each has a `greeting`, `thanks`, `unhappy` line, and `phrases`: templates where `{order}` is the generated prompt, unchanged, after an optional short greeting.

## How the arithmetic is checked

- Every question type has a generator and a **separate checker that recomputes the answer a different way**: column addition with carrying, column multiplication, `q × d + r == n`, cents arithmetic, and coin-by-coin totals.
- `make-content.py` checks the 65 worked examples, then generates and checks **500 more questions per type** (6,500 in all) before it writes anything.
- `verify-content.py` takes the numbers straight from each prompt and recomputes all 65 answers. Result: 0 wrong.
