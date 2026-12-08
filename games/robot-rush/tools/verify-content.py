"""Independent re-check of every worked example in games/robot-rush/content.json, reading only the JSON:
the numbers are taken from each prompt and the answer is recomputed.   python3 tools/verify-content.py content.json"""
import json, re, sys
c = json.load(open(sys.argv[1]))
nums = lambda s: [int(x) for x in re.findall(r"\d+", s)]
bad = n = 0
for st in c["stages"]:
    for t in st["types"] + [st["boss"]]:
        for e in t["examples"]:
            n += 1; q, a, ty = e["prompt"], e["answer"], t["type"]
            try:
                if ty in ("multiply", "divide", "missing_number"):
                    m = re.fullmatch(r"(\d+|\?) ([×÷]) (\d+|\?) = (\d+|\?)", q); assert m, q
                    x, op, y, z = m[1], m[2], m[3], m[4]
                    vals = [a if v == "?" else int(v) for v in (x, y, z)]
                    X, Y, Z = vals
                    assert (X * Y == Z) if op == "×" else (Y != 0 and X == Y * Z)
                elif ty == "boss1": r, e_, c_ = nums(q)[:3]; assert a == r * e_ + c_
                elif ty == "boss2": b, e_, l = nums(q)[:3]; assert a == b * e_ - l > 0
                elif ty == "boss3": r, e_, b = nums(q)[:3]; assert a * b == r * e_
                elif ty == "boss4": a1, b1, c1, d1 = nums(q)[:4]; assert a == a1 * b1 + c1 * d1
                elif ty == "boss5": r, e_, br, tm = nums(q)[:4]; assert a * tm == r * e_ - br and a >= 2
                else: raise Exception("unknown type " + ty)
            except Exception as ex:
                bad += 1; print("BAD", ty, q, a, ex)
print("examples", n, "bad", bad)
