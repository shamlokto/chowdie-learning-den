import json, re, sys
c = json.load(open(sys.argv[1]))
price = {d["id"]: d["price_cents"] for d in c["dishes"]}
def cents(s):  # "$4.20" -> 420
    m = re.fullmatch(r"\$(\d+)\.(\d\d)", s); assert m, s; return int(m[1]) * 100 + int(m[2])
nums = lambda s: [int(x) for x in re.findall(r"\d+", s)]
bad = 0; n = 0
for mode in c["modes"]:
    for st in mode["stages"]:
        for t in st["types"]:
            for e in t["examples"]:
                n += 1; p = e["params"]; a = e["answer"]; q = e["prompt"]; ty = t["type"]
                try:
                    if ty == "count": assert a == nums(q)[0]
                    elif ty == "add": x, y = nums(q)[:2]; assert a == x + y
                    elif ty == "subtract": x, y = nums(q)[:2]; assert a == x - y and a > 0
                    elif ty in ("equal_groups", "times_table"): g, s = nums(q)[:2]; assert a == g * s
                    elif ty == "add_tens_ones": x, y = nums(q)[:2]; assert a == x + y <= 100
                    elif ty == "subtract_tens_ones": x, y = nums(q)[:2]; assert a == x - y >= 0
                    elif ty == "make_cents": assert a["amount_cents"] == (100 if "$1" in q else nums(q)[0])
                    elif ty == "make_dollars": assert a["amount_dollars"] == nums(q)[0]
                    elif ty == "bill_whole_dollars": assert a == sum(int(x) for x in re.findall(r"\$(\d+)\)", q))
                    elif ty == "multiply_1digit": x, y = nums(q)[:2]; assert a == x * y
                    elif ty == "divide_remainder":
                        x, y = nums(q)[:2]; assert a == {"each": x // y, "left": x % y}
                    elif ty == "bill":
                        assert cents(a) == sum(cents(m) for m in re.findall(r"\$\d+\.\d\d", q))
                    elif ty in ("change", "two_step_money"):
                        items = re.findall(r"\$\d+\.\d\d", q)
                        paid = {"a $5 note": 500, "a $10 note": 1000, "two $10 notes": 2000, "a $50 note": 5000}[re.search(r"pay with (a \$\d+ note|two \$10 notes)", q)[1]]
                        assert cents(a) == paid - sum(cents(m) for m in items) > 0
                    elif ty == "share_p2": n_, d_ = nums(q)[:2]; assert a * d_ == n_
                    elif ty == "change_p2":
                        pr = nums(q)[0]; paid = 100 if "$1 coin" in q else (500 if "$5 note" in q else 1000)
                        if "cents of change" in q: assert a == paid - pr
                        else:
                            ps = [int(x) for x in re.findall(r"\(\$(\d+)\)", q)]; assert a == paid // 100 - sum(ps) > 0
                    elif ty == "times_p2": g, s_ = nums(q)[:2]; assert s_ in (2, 3, 4, 5, 10) and a == g * s_
                    elif ty == "add_1000": x, y = nums(q)[:2]; assert a == x + y <= 999
                    elif ty == "subtract_1000": x, y = nums(q)[:2]; assert a == x - y > 0
                    elif ty == "count_money":
                        W = {"one": 1, "two": 2, "three": 3}
                        tot = 0
                        for w, v in re.findall(r"(one|two|three) (\$\d+|\d+¢) (?:note|coin)s?", q):
                            tot += W[w] * (int(v[1:]) * 100 if v.startswith("$") else int(v[:-1]))
                        assert tot == cents(a) <= 1000
                    elif ty == "bill_dollars_p2":
                        ps = [int(x) for x in re.findall(r"\(\$(\d+)\)", q)]
                        assert a == (10 - sum(ps) if "$10 note" in q else sum(ps)) and sum(ps) <= 10
                    elif ty == "two_step_whole":
                        g, s, sold = nums(q)[:3]; assert a == g * s - sold > 0
                    else: raise Exception("unknown type " + ty)
                    # prices quoted in the prompt match the dish list
                    for d in p.get("items", []): assert f"{price[d]//100}" in q
                except Exception as ex:
                    bad += 1; print("BAD", ty, q, a, ex)
print("examples", n, "bad", bad)
