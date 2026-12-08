#!/usr/bin/env python3
"""Builds games/bridge-builder/content.json (Wala's Bridge Builder, Willis, P1). Each question type has a generator
and a separate checker; 500 extra questions per type are checked before writing. Seeded, so the output is reproducible.
    python3 tools/make-content.py content.json"""
import json, random, sys

R = random.Random(20261208 + 2)

def pairs(n, lo, hi):
    return [[a, n - a] for a in range(lo, hi + 1) if lo <= n - a <= hi and a <= n - a]

from itertools import combinations
def unique_tray(n, k, size, lo, hi):
    """A tray of `size` planks (lengths lo–hi) in which EXACTLY ONE set of k planks adds up to n (so random tapping
    almost never crosses). Rejection sampling: pick a working set, add random distractors, keep it only if unique."""
    while True:
        good = [R.randint(lo, hi) for _ in range(k - 1)]; last = n - sum(good)
        if not lo <= last <= hi: continue
        good.append(last); tray = good + [R.randint(lo, hi) for _ in range(size - k)]
        if sum(1 for c in combinations(range(size), k) if sum(tray[i] for i in c) == n) == 1:
            R.shuffle(tray); return sorted(good), tray

def g_bond(nlo, nhi, plo, phi):
    n = R.randint(nlo, nhi); good, tray = unique_tray(n, 2, 8, plo, phi)
    return {"params": {"gap": n, "tray": tray}, "prompt": f"The gap is {n} units long. Pick two planks that fill it exactly.",
            "answer": {"rule": "the only two planks in the tray whose lengths add up to the gap", "pair": good}, "example_answer": good}
def c_bond(e):
    p = e["params"]; n = p["gap"]
    found = [sorted((p["tray"][i], p["tray"][j])) for i, j in combinations(range(len(p["tray"])), 2) if p["tray"][i] + p["tray"][j] == n]
    assert len(p["tray"]) == 8 and len(found) == 1 and found[0] == e["answer"]["pair"] == e["example_answer"]

def g_add3():
    while True:
        a, b, c = R.randint(1, 9), R.randint(1, 9), R.randint(1, 9)
        if 6 <= a + b + c <= 20: break
    return {"params": {"planks": [a, b, c]}, "prompt": f"Wala lays three planks: {a}, {b} and {c} units long. How long is the bridge?", "answer": a + b + c}
def c_add3(e):
    t = 0
    for x in e["params"]["planks"]: t += x
    assert t == e["answer"] <= 20

def g_fill3():
    n = R.randint(8, 20); good, tray = unique_tray(n, 3, 7, 1, 9)
    return {"params": {"gap": n, "tray": tray}, "prompt": f"The gap is {n} units long. Pick three planks that fill it exactly.",
            "answer": {"rule": "the only three planks in the tray (each used once) whose lengths add up to the gap", "set": good}, "example_answer": good}
def c_fill3(e):
    p = e["params"]; t = p["tray"]
    found = [sorted(t[i] for i in c) for c in combinations(range(len(t)), 3) if sum(t[i] for i in c) == p["gap"]]
    assert len(t) == 7 and len(found) == 1 and found[0] == e["answer"]["set"] == e["example_answer"]

def g_equal():
    g = R.randint(2, 5); k = R.randint(2, 5)
    return {"params": {"planks": g, "each": k}, "prompt": f"Wala lays {g} planks, each {k} units long. How long is the bridge?", "answer": g * k}
def c_equal(e):
    p = e["params"]; t = 0
    for _ in range(p["planks"]): t += p["each"]
    assert t == e["answer"] <= 25

def g_units():
    n = R.randint(3, 15); unit = R.choice(["paper clips", "blocks", "pencils"])
    return {"params": {"length": n, "unit": unit}, "prompt": f"How many {unit} long is the gap?", "answer": n}
def c_units(e): assert 3 <= e["answer"] == e["params"]["length"] <= 15

def g_cm():
    start = 0 if R.random() < .6 else R.randint(1, 5); n = R.randint(2, 15)
    return {"params": {"ruler_start_cm": start, "ruler_end_cm": start + n},
            "prompt": "How long is the gap? Use the ruler.", "answer": n}
def c_cm(e):
    p = e["params"]; assert p["ruler_end_cm"] - p["ruler_start_cm"] == e["answer"] > 0

def g_tens_ones():
    n = R.randint(20, 100)
    return {"params": {"gap": n}, "prompt": f"The gap is {n} units long. Use ten-planks and one-planks to fill it.",
            "answer": {"rule": "any number of 10-planks and 1-planks whose total is the gap", "fewest": {"tens": n // 10, "ones": n % 10}}}
def c_tens_ones(e):
    n = e["params"]["gap"]; f = e["answer"]["fewest"]; assert f["tens"] * 10 + f["ones"] == n and 0 <= f["ones"] <= 9

def g_read_tens():
    t, o = R.randint(1, 9), R.randint(0, 9)
    return {"params": {"tens": t, "ones": o}, "prompt": f"Wala has {t} ten-plank{'s' if t != 1 else ''} and {o} one-plank{'s' if o != 1 else ''}. How long is her bridge?", "answer": t * 10 + o}
def c_read_tens(e):
    p = e["params"]; assert int(f"{p['tens']}{p['ones']}") == e["answer"]

GEN = {"equal_planks": g_equal, "bond": g_bond, "add_three": g_add3, "fill_three": g_fill3, "measure_units": g_units, "measure_cm": g_cm, "tens_ones_fill": g_tens_ones, "tens_ones_read": g_read_tens}
CHECK = {"equal_planks": c_equal, "bond": c_bond, "add_three": c_add3, "fill_three": c_fill3, "measure_units": c_units, "measure_cm": c_cm, "tens_ones_fill": c_tens_ones, "tens_ones_read": c_read_tens}

def ex(t, kw, n=5):
    out, seen, tries = [], set(), 0
    while len(out) < n:
        e = GEN[t](**kw); tries += 1; k = json.dumps(e["params"], sort_keys=True)
        if k in seen and tries < 500: continue
        seen.add(k); CHECK[t](e); out.append(e)
    return out
def qt(t, rule, inp, hint, kw={}, label=None, level="P1", enabled=True):
    return {"type": t, "label": label or t, "level": level, "enabled": enabled, "rule": rule, "answer_input": inp, "hint": hint, "examples": ex(t, kw), "_kw": kw}

RIVERS = [
 {"river": 1, "title": "Little stream", "gaps": 6, "mix": "all 6 gaps",
  "types": [qt("bond", "Gap n = 3–10. The tray has 8 planks (lengths 1–9) with EXACTLY ONE pair that adds to n (so random tapping almost never wins).", "drag two planks into the gap; check sum == n", "bond10_wrong", {"nlo": 3, "nhi": 10, "plo": 1, "phi": 9}, "number bonds to 10")]},
 {"river": 2, "title": "Wide stream", "gaps": 6, "mix": "all 6 gaps",
  "types": [qt("bond", "Gap n = 11–20. The tray has 8 planks (lengths 1–10) with exactly one pair that adds to n.", "drag two planks; check sum == n", "bond20_wrong", {"nlo": 11, "nhi": 20, "plo": 1, "phi": 10}, "number bonds to 20")]},
 {"river": 3, "title": "Three-plank river", "gaps": 6, "mix": "gaps 1–2 add three planks, 3–4 fill with three planks, 5–6 equal planks",
  "types": [qt("add_three", "Three planks a, b, c = 1–9 already laid, total 6–20. Answer a + b + c.", "number pad; check == a + b + c", "add3_wrong", {}, "add three numbers"),
            qt("equal_planks", "g = 2–5 planks, each k = 2–5 units long (equal groups, total ≤ 25). Answer g × k, shown as repeated addition k + k + … (g times).", "number pad; check == g × k", "equal_wrong", {}, "equal planks"),
            qt("fill_three", "Gap n = 8–20. The tray has 7 planks (1–9) with exactly one set of three that adds to n.", "drag three planks; check sum == n", "add3_wrong", {}, "fill with three planks")]},
 {"river": 4, "title": "Measuring river", "gaps": 6, "mix": "gaps 1–2: optional warm-up in non-standard units (may be dropped; then all 6 gaps use cm); gaps 3–6: centimetres with a ruler (the main content, P1)",
  "types": [qt("measure_units", "Optional warm-up. The gap is n = 3–15 units long, shown with paper clips, blocks or pencils laid end to end. Answer n.", "number pad; check == n", "measure_wrong", {}, "warm-up: measure in units", level="P1 warm-up"),
            qt("measure_cm", "A cm ruler under the gap; the gap runs from s to s + n cm, s = 0 (60% of the time) or 1–5, n = 2–15. Answer n, the length in cm (MOE 2021 P1: measuring length in centimetres, to the nearest cm).", "number pad; check == end − start", "measure_wrong", {}, "measure in cm")]},
 {"river": 5, "title": "Big river", "gaps": 6, "mix": "gaps 1–3 read tens and ones, 4–6 fill with tens and ones",
  "types": [qt("tens_ones_read", "t ten-planks (1–9) and o one-planks (0–9). Answer 10t + o.", "number pad; check == 10 × tens + ones", "tens_ones_wrong", {}, "tens and ones"),
            qt("tens_ones_fill", "Gap n = 20–100. Planks of 10 and 1. Any number of tens and ones adding to n is right (the hint shows the fewest planks).", "drag planks; check total == n", "tens_ones_wrong", {}, "fill with tens and ones")]},
]
HINTS = {
 "bond10_wrong": {"when": "the two planks do not add up to the gap", "picture": "A ten-frame with the gap's number of counters, split into two colours for a pair that works.", "wala": "Hmm, wobbly! Let's look at the ten-frame and find two parts that make the whole."},
 "bond20_wrong": {"when": "the two planks do not add up to the gap", "picture": "A number line from 0 to 20: a jump to 10 first, then the rest.", "wala": "Let's jump to 10 first, then count on the rest!"},
 "add3_wrong": {"when": "the total is not a + b + c", "picture": "The three planks, with two that make 10 (or the biggest two) joined first, then the third.", "wala": "Find two planks that make 10 first, then add the last one!"},
 "equal_wrong": {"when": "the answer is not planks × length", "picture": "The equal planks end to end, with a running total under each one (e.g. 3, 6, 9).", "wala": "Same-size planks! Count on by the same number each time."},
 "measure_wrong": {"when": "the answer is not the length", "picture": "The ruler (or the units) under the gap, with the mark where the gap STARTS highlighted and the cm spaces (or units) numbered 1, 2, 3… from that mark to the end of the gap.", "wala": "Find where the gap starts, then count the spaces to the end, one by one!"},
 "tens_ones_wrong": {"when": "tens and ones do not make the number", "picture": "Ten-planks in one group, one-planks in another, with the tens counted 10, 20, 30… then the ones.", "wala": "Count the long planks in tens, then the little ones!"},
}
LINES = {
 "wala": {
  "welcome": "Hi, Willis! I want to cross the river to see Chowdie. Can you help me build the bridge?",
  "praise": ["Yay! The plank fits!", "You did it! Step, step, step, across we go!", "Wheee! Perfect bridge!", "Thank you, Willis! You're a super builder!", "Snug as a bug! Next gap!"],
  "wobble": ["Oops! That plank went wobble-wobble and splash! Let's try again.", "Uh-oh, too long! Or too short? Let's look again.", "Splash! Silly plank. We can do it!"],
  "river_clear": ["We crossed the whole river! Here's a Den star for you!", "Hooray! Chowdie is waving at us! Next river!"],
  "river_retry": ["We got {points} points. 5 points cross the river! Try again with me!"]},
 "chowdie": {"cheer": ["Go, Willis, go!", "Great building, Willis!"]},
}
content = {"version": 1, "title": "Wala's Bridge Builder", "child": "Willis", "level": "P1", "rivers": RIVERS, "hints": HINTS, "lines": LINES,
           "rules_note": "No timer and no losing: a wrong plank wobbles and falls, Wala tries again. A river opens when the one before is finished with at least 5 of 6 gaps right. Plank lengths are whole numbers (units). Use dragging or a number pad so random tapping cannot win."}

for rv in RIVERS:
    for t in rv["types"]:
        assert len(t["examples"]) == 5
        for e in t["examples"]: CHECK[t["type"]](e)
        assert t["hint"] in HINTS
n = 0
for rv in RIVERS:
    for t in rv["types"]:
        for _ in range(500): CHECK[t["type"]](GEN[t["type"]](**t["_kw"])); n += 1
        del t["_kw"]
print("swept", n, "generated questions, all checked")
json.dump(content, open(sys.argv[1], "w"), ensure_ascii=False, indent=1)
