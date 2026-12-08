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
                if ty in ("bond", "fill_three"):
                    gap = nums(q)[0]; k = 2 if ty == "bond" else 3
                    sets = [sorted(x) for x in combinations(p["tray"], k) if sum(x) == gap]
                    assert len(p["tray"]) == (8 if k == 2 else 7) and len(sets) == 1 and sets[0] == sorted(e["example_answer"])
                elif ty == "equal_planks": g_, k_ = nums(q)[:2]; assert a == g_ * k_
                elif ty == "add_three": assert a == sum(nums(q)[:3]) <= 20
                elif ty == "measure_units": assert a == p["length"]
                elif ty == "measure_cm": assert not nums(q) and a == p["ruler_end_cm"] - p["ruler_start_cm"] > 0  # the prompt gives no numbers: the child reads the ruler
                elif ty == "tens_ones_read": t_, o = nums(q)[:2]; assert a == 10 * t_ + o
                elif ty == "tens_ones_fill": g = nums(q)[0]; assert a["fewest"]["tens"] * 10 + a["fewest"]["ones"] == g
                else: raise Exception("unknown type " + ty)
            except Exception as ex:
                bad += 1; print("BAD", ty, q, a, ex)
print("examples", n, "bad", bad)
