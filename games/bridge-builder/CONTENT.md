# Wala's Bridge Builder: game content (Willis, P1)

The story team wrote this content. `content.json` is the knowledge file.

- `tools/make-content.py content.json` rebuilds it exactly (seeded).
- `tools/verify-content.py content.json` re-checks every worked example from the JSON alone.

The game loads neither tool.

## Rivers

There are 5 rivers of 6 gaps each; finishing 5 of 6 gaps opens the next river. There is no timer and no losing: a wrong plank wobbles and falls, and Wala tries again.

| River | What the child does |
|---|---|
| 1 Little stream | Gap 3–10 units. Pick 2 planks from a tray of 5 (lengths 1–9) that add up to the gap (number bonds to 10). |
| 2 Wide stream | Gap 11–20 units. Pick 2 planks from a tray of 5 (lengths 1–10) (number bonds to 20). |
| 3 Three-plank river | Gaps 1–2: add three laid planks (each 1–9, total 6–20). Gaps 3–4: pick 3 planks from a tray of 6 to fill a gap of 8–20 units. Gaps 5–6: equal planks (2–5 planks, each 2–5 units long). |
| 4 Measuring river | All 6 gaps: measure a gap of 3–15 units, using paper clips, blocks or pencils laid end to end (non-standard units, P1). |
| 5 Big river | Gaps 1–3: read t ten-planks and o one-planks (10t + o). Gaps 4–6: fill a gap of 20–100 units with tens and ones. |

**Syllabus note (HQ decision):** the game stays strictly P1. Measuring in centimetres is P2, so the `measure_cm` type is kept in `content.json` with `level: "P2 preview"` and **`enabled: false`**. Don't use it in the game. Every type has an `enabled` flag; use only the types where it is true.

**Answer checks:**
- Any planks that add up exactly to the gap are right.
- For bond questions, `answer.pairs_in_tray` lists every pair in that tray that works.
- `example_answer` is one valid choice.
- For tens and ones, any mix that totals the gap is right; `answer.fewest` gives the tens and ones that the hint shows.

## Hints

`hints[key]` has three parts:
- `when`: how to detect the mistake.
- `picture`: the drawing to show; no words, numbers only.
- `wala`: her line.

The hint keys are `bond10_wrong` (ten-frame), `bond20_wrong` (jump to 10 on a number line), `add3_wrong` (make 10 first), `equal_wrong` (count on by the same number), `measure_wrong` (count units from the start of the gap) and `tens_ones_wrong` (count the tens, then the ones).

## Lines

- **`lines.wala`**: welcome, praise, wobble (for a wrong plank: it splashes and she tries again), river_clear, river_retry (`{right}` = the number of gaps right).
- **`lines.chowdie`**: cheer.

## How the arithmetic is checked

- Every type has a generator and a separate checker.
- The 45 worked examples are checked, plus 500 generated questions per type (4,500 in all).
- `verify-content.py` re-checks every example. For tray questions it searches every combination of planks, so a tray always has at least one valid answer and the listed pairs are exactly the valid ones: 0 wrong.
