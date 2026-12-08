#!/usr/bin/env python3
"""Builds games/robot-rush/content.json (Baddie's Robot Rush, Megan, P2–P3).
Each question type has a generator and a separate checker that recomputes the answer another way; 500 extra
questions per type are generated and checked before anything is written. Seeded, so the output is reproducible.
    python3 tools/make-content.py content.json"""
import json, random, sys

R = random.Random(20261208 + 1)

# ---------- fact generators ----------
def g_mul(tables, other=(2, 10)):
    t = R.choice(tables); o = R.randint(*other)
    a, b = (t, o) if R.random() < .5 else (o, t)
    return {"params": {"a": a, "b": b, "table": t}, "prompt": f"{a} × {b} = ?", "answer": a * b}
def c_mul(e):
    p = e["params"]; assert sum(p["a"] for _ in range(p["b"])) == e["answer"] and p["table"] in (p["a"], p["b"])

def g_div(tables, other=(2, 10)):
    t = R.choice(tables); q = R.randint(*other); n = t * q
    return {"params": {"dividend": n, "divisor": t, "table": t}, "prompt": f"{n} ÷ {t} = ?", "answer": q}
def c_div(e):
    p = e["params"]; n, d = p["dividend"], p["divisor"]; k = 0
    while n >= d: n -= d; k += 1
    assert n == 0 and k == e["answer"]

def g_missing(tables, other=(2, 10)):
    t = R.choice(tables); o = R.randint(*other); prod = t * o
    form = R.choice(["t×?", "?×t", "p÷?", "?÷t"])
    if form == "t×?":  prompt, ans = f"{t} × ? = {prod}", o
    elif form == "?×t": prompt, ans = f"? × {t} = {prod}", o
    elif form == "p÷?": prompt, ans = f"{prod} ÷ ? = {t}", o
    else:               prompt, ans = f"? ÷ {t} = {o}", prod
    return {"params": {"table": t, "other": o, "form": form}, "prompt": prompt, "answer": ans}
def c_missing(e):
    p = e["params"]; t, o, f, a = p["table"], p["other"], p["form"], e["answer"]
    if f in ("t×?", "?×t"): assert t * a == t * o and a == o
    elif f == "p÷?": assert (t * o) % a == 0 and (t * o) // a == t
    else: assert a % t == 0 and a // t == o

# ---------- boss robots: one two-step word problem per stage ----------
def g_boss1():  # P2: a × b + c   (tables 2, 5, 10)
    t = R.choice([2, 5, 10]); n = R.randint(2, 10); c = R.randint(2, 20)
    return {"params": {"robots": n, "each": t, "extra": c},
            "prompt": f"Boss robot! {n} little robots each carry {t} bolts. The boss robot carries {c} more bolts. How many bolts altogether?",
            "steps": [f"Step 1: {n} × {t} = {n*t}", f"Step 2: {n*t} + {c} = {n*t+c}"], "answer": n * t + c}
def c_boss1(e):
    p = e["params"]; assert sum([p["each"]] * p["robots"]) + p["extra"] == e["answer"]

def g_boss2():  # P2: a × b − c   (tables 3, 4)
    t = R.choice([3, 4]); n = R.randint(3, 10); c = R.randint(1, n * t - 1)
    return {"params": {"boxes": n, "each": t, "lost": c},
            "prompt": f"Boss robot! Baddie packs {n} boxes with {t} batteries in each box. {c} batteries roll away. How many batteries are left?",
            "steps": [f"Step 1: {n} × {t} = {n*t}", f"Step 2: {n*t} − {c} = {n*t-c}"], "answer": n * t - c}
def c_boss2(e):
    p = e["params"]; assert sum([p["each"]] * p["boxes"]) - p["lost"] == e["answer"] > 0

def g_boss3():  # P3: (a × b) ÷ c, exact   (tables 6, 7)
    while True:
        t = R.choice([6, 7]); n = R.randint(2, 10); c = R.choice([2, 3, 4, 5, 6, 7])
        if (n * t) % c == 0 and c != n: break
    return {"params": {"robots": n, "each": t, "bins": c},
            "prompt": f"Boss robot! {n} robots each have {t} gears. Baddie shares all the gears equally into {c} bins. How many gears are in each bin?",
            "steps": [f"Step 1: {n} × {t} = {n*t}", f"Step 2: {n*t} ÷ {c} = {n*t//c}"], "answer": n * t // c}
def c_boss3(e):
    p = e["params"]; tot = sum([p["each"]] * p["robots"]); assert e["answer"] * p["bins"] == tot

def g_boss4():  # P3: a × b + c × d   (tables 8, 9)
    a, b = R.randint(2, 9), R.choice([8, 9]); c, d = R.randint(2, 9), R.choice([8, 9])
    return {"params": {"big": a, "big_each": b, "small": c, "small_each": d},
            "prompt": f"Boss robot! {a} big robots have {b} lights each, and {c} small robots have {d} lights each. How many lights altogether?",
            "steps": [f"Step 1: {a} × {b} = {a*b} and {c} × {d} = {c*d}", f"Step 2: {a*b} + {c*d} = {a*b+c*d}"], "answer": a * b + c * d}
def c_boss4(e):
    p = e["params"]; assert sum([p["big_each"]] * p["big"]) + sum([p["small_each"]] * p["small"]) == e["answer"]

def g_boss5():  # P3: (a × b − c) ÷ d, exact   (mixed 6–9)
    while True:
        a, b = R.randint(3, 9), R.choice([6, 7, 8, 9]); d = R.choice([2, 3, 4, 5]); c = R.randint(1, a * b - d)
        if (a * b - c) % d == 0 and (a * b - c) // d >= 2: break
    return {"params": {"robots": a, "each": b, "broken": c, "teams": d},
            "prompt": f"Boss robot! {a} robots carry {b} springs each. {c} springs are broken and thrown away. The rest are shared equally among {d} teams. How many springs does each team get?",
            "steps": [f"Step 1: {a} × {b} − {c} = {a*b-c}", f"Step 2: {a*b-c} ÷ {d} = {(a*b-c)//d}"], "answer": (a * b - c) // d}
def c_boss5(e):
    p = e["params"]; left = sum([p["each"]] * p["robots"]) - p["broken"]; assert e["answer"] * p["teams"] == left and e["answer"] >= 2

GEN = {"multiply": g_mul, "divide": g_div, "missing_number": g_missing, "boss1": g_boss1, "boss2": g_boss2, "boss3": g_boss3, "boss4": g_boss4, "boss5": g_boss5}
CHECK = {"multiply": c_mul, "divide": c_div, "missing_number": c_missing, "boss1": c_boss1, "boss2": c_boss2, "boss3": c_boss3, "boss4": c_boss4, "boss5": c_boss5}

def ex(t, kw, n=5):
    out, seen, tries = [], set(), 0
    while len(out) < n:
        e = GEN[t](**kw); tries += 1; k = json.dumps(e["params"], sort_keys=True)
        if k in seen and tries < 500: continue
        seen.add(k); CHECK[t](e); out.append(e)
    return out
def qt(t, rule, hint, kw={}, label=None):
    return {"type": t, "label": label or t, "rule": rule, "answer_input": "number pad; check == answer", "hint": hint, "examples": ex(t, kw), "_kw": kw}

STAGES = [
 {"stage": 1, "title": "Rusty robots (P2)", "level": "P2", "facts": "tables 2, 5 and 10",
  "types": [qt("multiply", "One factor from the stage's tables (2, 5, 10), the other 2–10, in either order.", "times_wrong", {"tables": [2, 5, 10]}, "× facts"),
            qt("divide", "Division facts of the stage's tables: (table × q) ÷ table, q = 2–10.", "divide_wrong", {"tables": [2, 5, 10]}, "÷ facts")],
  "boss": qt("boss1", "n = 2–10 robots × t bolts (t = 2, 5 or 10), plus c = 2–20 more.", "boss_one_step / times_wrong", {}, "boss: multiply, then add")},
 {"stage": 2, "title": "Speedy robots (P2)", "level": "P2", "facts": "tables 3 and 4",
  "types": [qt("multiply", "One factor 3 or 4, the other 2–10.", "times_wrong", {"tables": [3, 4]}, "× facts"),
            qt("divide", "(t × q) ÷ t, t = 3 or 4, q = 2–10.", "divide_wrong", {"tables": [3, 4]}, "÷ facts")],
  "boss": qt("boss2", "n = 3–10 boxes × t batteries (t = 3 or 4), minus c = 1…(n × t − 1).", "boss_one_step / times_wrong", {}, "boss: multiply, then subtract")},
 {"stage": 3, "title": "Clever robots (P3)", "level": "P3", "facts": "tables 6 and 7",
  "types": [qt("multiply", "One factor 6 or 7, the other 2–10.", "times_wrong", {"tables": [6, 7]}, "× facts"),
            qt("divide", "(t × q) ÷ t, t = 6 or 7.", "divide_wrong", {"tables": [6, 7]}, "÷ facts"),
            qt("missing_number", "Fact family of t = 6 or 7 and o = 2–10, one number hidden: t × ? = p, ? × t = p, p ÷ ? = t, or ? ÷ t = o.", "missing_wrong", {"tables": [6, 7]}, "missing numbers")],
  "boss": qt("boss3", "n = 2–10 robots × t gears (t = 6 or 7), then shared equally into c = 2–7 bins; only exact shares are used.", "boss_one_step / divide_wrong", {}, "boss: multiply, then share")},
 {"stage": 4, "title": "Giant robots (P3)", "level": "P3", "facts": "tables 8 and 9",
  "types": [qt("multiply", "One factor 8 or 9, the other 2–10.", "times_wrong", {"tables": [8, 9]}, "× facts"),
            qt("divide", "(t × q) ÷ t, t = 8 or 9.", "divide_wrong", {"tables": [8, 9]}, "÷ facts"),
            qt("missing_number", "As stage 3, with t = 8 or 9.", "missing_wrong", {"tables": [8, 9]}, "missing numbers")],
  "boss": qt("boss4", "a × b + c × d with a, c = 2–9 and b, d = 8 or 9.", "boss_one_step / times_wrong", {}, "boss: two products, then add")},
 {"stage": 5, "title": "Baddie's mega robot (P3)", "level": "P3", "facts": "all tables 2–10, mostly 6–9",
  "types": [qt("multiply", "One factor 2–10 (6–9 twice as likely), the other 2–10.", "times_wrong", {"tables": [2, 3, 4, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10]}, "× facts"),
            qt("divide", "Division facts of any table 2–10.", "divide_wrong", {"tables": [2, 3, 4, 5, 6, 7, 8, 9, 10]}, "÷ facts"),
            qt("missing_number", "Fact families of tables 6–9.", "missing_wrong", {"tables": [6, 7, 8, 9]}, "missing numbers")],
  "boss": qt("boss5", "a = 3–9 robots × b = 6–9 springs, minus c broken, shared equally among d = 2–5 teams; only exact shares with each team getting ≥ 2 are used.", "boss_one_step / divide_wrong", {}, "boss: multiply, subtract, then share")},
]
for st in STAGES:
    st["waves"] = {"robots_per_wave": [6, 6, 8], "first_wave": "untimed", "then": "each wave a little faster; a wrong answer slows the robots down instead of ending the game",
                   "mix": "facts drawn evenly from the stage's types; the boss robot comes after the last wave"}
    st["pass_mark"] = {"right": 6, "of": 8, "note": "scored on the last wave's 8 robots, or the boss plus 7 robots; the software team may tune this"}

HINTS = {
 "times_wrong": {"when": "answer ≠ a × b", "picture": "An array of robot bolts: a rows of b, with skip-counting numbers at the end of each row.", "baddie": "Bzzt! Skip-count along the rows. My robots do it in their sleep!", "chowdie": "Count in steps of the table: one row at a time."},
 "divide_wrong": {"when": "answer × divisor ≠ dividend", "picture": "The dividend as dots, ringed into equal groups of the divisor; the number of rings is the answer.", "baddie": "Ha! Share them out fairly, if you can!", "chowdie": "How many groups of that size make the big number? Use the times table backwards."},
 "missing_wrong": {"when": "the completed fact is false", "picture": "A fact-family triangle: the product at the top, the two factors at the bottom corners, the hidden one glowing.", "baddie": "My robot hid a number! Find it before it finds you… just kidding!", "chowdie": "Use the fact family: multiplication and division are partners."},
 "boss_one_step": {"when": "the answer equals the step-1 result", "picture": "Two step boxes: Step 1 filled in, Step 2 empty and glowing.", "baddie": "Ooh, so close! The boss robot has TWO steps!", "chowdie": "That's step 1. Now use it for step 2!"},
}
LINES = {
 "baddie": {
  "intro": ["Mwahaha! My robots are coming for the Den's snacks!", "Beep boop! Can you stop my robots? I bet you can't! (Okay, maybe you can.)"],
  "robot_stopped": ["Noooo! Not my shiny robot!", "Hmph. Lucky guess… or are you just clever?", "Bzzt! That one needed an oil change anyway.", "Wait, how did you know that?!", "My robots will be back… after a little nap."],
  "wrong": ["Ha! My robot just did a happy dance!", "Close, but my robot keeps marching… slowly!", "Oops! My robot is going slower so you can try again. I'm too kind."],
  "boss_appears": ["Behold, the BOSS robot! It has a two-step brain!", "The boss robot is here! It eats sums for breakfast!"],
  "stage_clear": ["You beat my robots… this time. Next time they'll be shinier!", "Fine! Have a Den star. I'm going to build bigger robots!"],
  "stage_retry": ["Mwahaha! Try again. My robots love a rematch!"]},
 "chowdie": {
  "welcome": "Megan, Baddie's robots are coming! Answer each sum to stop them. Take your time on the first wave.",
  "praise": ["Zap! Robot stopped!", "Brilliant! You know your tables!", "Super fast and super right!", "Spot on, Megan!"],
  "encourage": ["Don't worry, the robots slowed down. Look at the picture and try again.", "Almost! Use the hint.", "Mistakes are how we learn. Have another go!"]},
}
content = {"version": 1, "title": "Baddie's Robot Rush", "child": "Megan", "level": "P2–P3", "stages": STAGES, "hints": HINTS, "lines": LINES,
           "rules_note": "All answers are whole numbers. Use a number pad (not a few big buttons) so random tapping cannot win. Baddie is funny, never mean: he only boasts about his robots, never about the child."}

for st in STAGES:
    for t in st["types"] + [st["boss"]]:
        assert len(t["examples"]) == 5
        for e in t["examples"]: CHECK[t["type"]](e)
        for h in t["hint"].split(" / "): assert h in HINTS, h
n = 0
for st in STAGES:
    for t in st["types"] + [st["boss"]]:
        for _ in range(500): CHECK[t["type"]](GEN[t["type"]](**t["_kw"])); n += 1
        del t["_kw"]
print("swept", n, "generated questions, all checked")
json.dump(content, open(sys.argv[1], "w"), ensure_ascii=False, indent=1)
