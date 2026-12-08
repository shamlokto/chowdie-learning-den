# Wala's Bridge Builder: game content (Willis, P1)

The story team wrote this content. `content.json` is the knowledge file.

- `tools/make-content.py content.json` rebuilds it exactly (seeded).
- `tools/verify-content.py content.json` re-checks every worked example from the JSON alone.

The game loads neither tool.

## Rivers

There are 5 rivers of 6 gaps each; finishing 5 of 6 gaps opens the next river. There is no timer and no losing: a wrong plank wobbles and falls, and Wala tries again.

| River | What the child does |
|---|---|
| 1 Little stream | Gap 3–10 units. Pick the 2 planks, from a tray of 8 (lengths 1–9), that add up to the gap (number bonds to 10). |
| 2 Wide stream | Gap 11–20 units. Pick the 2 planks from a tray of 8 (lengths 1–10) (number bonds to 20). |
| 3 Three-plank river | Gaps 1–2: add three laid planks (each 1–9, total 6–20). Gaps 3–4: pick the 3 planks, from a tray of 7, that fill a gap of 8–20 units. Gaps 5–6: equal planks (2–5 planks, each 2–5 units long). |
| 4 Measuring river | Gaps 3–6, the main content: measure a gap with a cm ruler, 2–15 cm; the gap may start at 0 cm or at 1–5 cm. The prompt is just "How long is the gap? Use the ruler.", with no numbers, so the child reads the ruler (start and end marks are in `params`). Gaps 1–2 are an optional warm-up in non-standard units (paper clips, blocks or pencils, 3–15 long). If the warm-up is dropped, all 6 gaps use cm. |
| 5 Big river | Gaps 1–3: read t ten-planks and o one-planks (10t + o). Gaps 4–6: fill a gap of 20–100 units with tens and ones. |

**Syllabus note:** the MOE 2021 Primary Mathematics syllabus (updated Oct 2025) puts measuring length in centimetres in **P1**, and no longer mentions non-standard units. So `measure_cm` is the main content of river 4 (`level: "P1"`). `measure_units` is an optional warm-up (`level: "P1 warm-up"`) for at most the first 2 gaps. Every type has an `enabled` flag; use only the types where it is true (all are true now).

**Answer checks:**
- Every tray has **exactly one** working set: one pair in an 8-plank tray, or one set of three in a 7-plank tray. This means random tapping almost never crosses a river. The working set is `answer.pair` / `answer.set`, also given as `example_answer`.
- For tens and ones, any mix that totals the gap is right; `answer.fewest` gives the tens and ones that the hint shows.

## Hints

`hints[key]` has three parts:
- `when`: how to detect the mistake.
- `picture`: the drawing to show; no words, numbers only.
- `wala`: her line.

The hint keys are `bond10_wrong` (ten-frame), `bond20_wrong` (jump to 10 on a number line), `add3_wrong` (make 10 first), `equal_wrong` (count on by the same number), `measure_wrong` (find the start mark, then count the cm spaces to the end) and `tens_ones_wrong` (count the tens, then the ones).

## Lines

- **`lines.wala`**: welcome, praise, wobble (for a wrong plank: it splashes and she tries again), river_clear, river_retry (`{points}` = points scored: 1 for right first time, ½ after the hint, so 4.5 is possible).
- **`lines.chowdie`**: cheer.

## How the arithmetic is checked

- Every type has a generator and a separate checker.
- The 45 worked examples are checked, plus 500 generated questions per type (4,500 in all).
- `verify-content.py` re-checks every example. For tray questions it searches every combination of planks and confirms there is exactly one working set: 0 wrong.
