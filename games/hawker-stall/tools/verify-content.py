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
                        items = re.findall(r"\$\d+\.\d\d", q); note = int(re.search(r"(?:Here's|pay with) \$(\d+)\.", q)[1]) * 100
                        assert cents(a) == note - sum(cents(m) for m in items) > 0
                    elif ty == "two_step_whole":
                        g, s, sold = nums(q)[:3]; assert a == g * s - sold > 0
                    else: raise Exception("unknown type " + ty)
                    # prices quoted in the prompt match the dish list
                    for d in p.get("items", []): assert f"{price[d]//100}" in q
                except Exception as ex:
                    bad += 1; print("BAD", ty, q, a, ex)
print("examples", n, "bad", bad)
