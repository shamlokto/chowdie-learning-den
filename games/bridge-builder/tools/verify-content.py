"""Independent re-check of every worked example in games/bridge-builder/content.json, reading only the JSON.
    python3 tools/verify-content.py content.json"""
import json, re, sys
from itertools import combinations
c = json.load(open(sys.argv[1]))
nums = lambda s: [int(x) for x in re.findall(r"\d+", s)]
bad = n = 0
for rv in c["rivers"]:
    for t in rv["types"]:
        for e in t["examples"]:
            n += 1; q, a, ty, p = e["prompt"], e["answer"], t["type"], e["params"]
            try:
                if ty == "bond":
                    gap = nums(q)[0]; tray = p["tray"]
                    ok = sorted({tuple(sorted(x)) for x in combinations(tray, 2) if sum(x) == gap})
                    assert ok and ok == [tuple(x) for x in a["pairs_in_tray"]] and sum(e["example_answer"]) == gap
                elif ty == "fill_three":
                    gap = nums(q)[0]; assert any(sum(x) == gap for x in combinations(p["tray"], 3)) and sum(e["example_answer"]) == gap
                elif ty == "equal_planks": g_, k_ = nums(q)[:2]; assert a == g_ * k_
                elif ty == "add_three": assert a == sum(nums(q)[:3]) <= 20
                elif ty == "measure_units": assert a == p["length"]
                elif ty == "measure_cm": s, en = nums(q)[:2]; assert a == en - s > 0
                elif ty == "tens_ones_read": t_, o = nums(q)[:2]; assert a == 10 * t_ + o
                elif ty == "tens_ones_fill": g = nums(q)[0]; assert a["fewest"]["tens"] * 10 + a["fewest"]["ones"] == g
                else: raise Exception("unknown type " + ty)
            except Exception as ex:
                bad += 1; print("BAD", ty, q, a, ex)
print("examples", n, "bad", bad)
