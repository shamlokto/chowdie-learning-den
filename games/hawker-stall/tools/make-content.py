#!/usr/bin/env python3
"""Builds games/hawker-stall/content.json: rules per stage, worked examples (answers computed and re-checked two ways),
hints per mistake kind, dishes, customers and Chowdie's lines. All money is held in integer cents."""
import json, random, sys

R = random.Random(20261208)

def money(c):
    return f"${c//100}.{c%100:02d}" if c >= 100 else f"{c}¢"
def dollars(c):  # always $x.yy (for P3)
    return f"${c//100}.{c%100:02d}"

DISHES = [
 {"id":"chwee_kueh","name":"chwee kueh","one":"chwee kueh","plural":"chwee kueh","unit":"piece","price_cents":60,"p1":"cents"},
 {"id":"satay","name":"satay","one":"satay stick","plural":"satay sticks","unit":"stick","price_cents":80,"p1":"cents"},
 {"id":"roti_prata","name":"roti prata","one":"roti prata","plural":"roti prata","unit":"piece","price_cents":120,"p1":None},
 {"id":"kopi","name":"kopi","one":"cup of kopi","plural":"cups of kopi","unit":"cup","price_cents":140,"p1":None},
 {"id":"curry_puff","name":"curry puff","one":"curry puff","plural":"curry puffs","unit":"piece","price_cents":160,"p1":None},
 {"id":"ice_kachang","name":"ice kachang","one":"bowl of ice kachang","plural":"bowls of ice kachang","unit":"bowl","price_cents":300,"p1":"dollars"},
 {"id":"chicken_rice","name":"chicken rice","one":"plate of chicken rice","plural":"plates of chicken rice","unit":"plate","price_cents":450,"p1":None},
 {"id":"char_kway_teow","name":"char kway teow","one":"plate of char kway teow","plural":"plates of char kway teow","unit":"plate","price_cents":500,"p1":"dollars"},
]
COUNTABLE = ["curry_puff","satay","chwee_kueh","roti_prata"]  # things you can lay out one by one
D = {d["id"]: d for d in DISHES}
def N(n, dish): return f"{n} {D[dish]['one'] if n == 1 else D[dish]['plural']}"

def ex(type_, n=5, **kw):
    out = []
    seen = set()
    tries = 0
    while len(out) < n:
        e = GEN[type_](**kw); tries += 1
        k = json.dumps(e["params"], sort_keys=True)
        if k in seen and tries < 500: continue
        seen.add(k)
        CHECK[type_](e)          # second, independent check
        out.append(e)
    return out

# ---------- question generators (first computation) and checkers (second, independent computation) ----------
def g_count(lo, hi):
    n = R.randint(lo, hi); dish = R.choice(COUNTABLE)
    return {"params":{"n":n,"dish":dish},"prompt":f"{N(n,dish)}, please!","answer":n}
def c_count(e): assert e["answer"] == e["params"]["n"] and e["params"]["n"] >= 1

def g_add(max_sum, min_sum=3):
    s = R.randint(min_sum, max_sum); a = R.randint(1, s-1); b = s - a; dish = R.choice(COUNTABLE)
    return {"params":{"a":a,"b":b,"dish":dish},"prompt":f"{N(a,dish)}, and {b} more, please!","answer":a+b}
def c_add(e):
    p=e["params"]; assert sum([p["a"], p["b"]]) == e["answer"] and p["a"]>=1 and p["b"]>=1

def g_sub(lo, hi):
    a = R.randint(lo, hi); b = R.randint(1, a-1); dish = R.choice(COUNTABLE)
    return {"params":{"ordered":a,"keep":a-b,"dish":dish},"prompt":f"I ordered {N(a,dish)}, but I only want {a-b}. How many do you take back?","answer":b}
def c_sub(e):
    p=e["params"]; assert p["keep"] + e["answer"] == p["ordered"] and 1 <= e["answer"] < p["ordered"]

def g_groups(gmin, gmax, smin, smax):
    g = R.randint(gmin, gmax); s = R.randint(smin, smax); dish = R.choice(["satay","curry_puff","chwee_kueh"])
    return {"params":{"plates":g,"each":s,"dish":dish},"prompt":f"{g} plates, {s} {D[dish]['plural']} on each plate. How many altogether?","answer":g*s}
def c_groups(e):
    p=e["params"]; assert sum([p["each"]]*p["plates"]) == e["answer"]

def g_tens_add():
    # 2-digit + 1-digit or + tens, within 100, no regrouping
    while True:
        a = R.randint(10, 89)
        if R.random() < .5:
            b = R.randint(1, 9)
            if a % 10 + b <= 9: break
        else:
            b = R.randint(1, 8) * 10
            if a + b <= 99: break
    return {"params":{"a":a,"b":b,"dish":"satay"},"prompt":f"The stall has {a} satay sticks. We make {b} more. How many now?","answer":a+b}
def c_tens_add(e):
    p=e["params"]; t=(p["a"]//10+p["b"]//10)*10+(p["a"]%10+p["b"]%10); assert t==e["answer"]<=100 and p["a"]%10+p["b"]%10<=9

def g_tens_sub():
    while True:
        a = R.randint(20, 99)
        if R.random() < .5:
            b = R.randint(1, 9)
            if a % 10 >= b: break
        else:
            b = R.randint(1, 8) * 10
            if b < a: break
    return {"params":{"a":a,"b":b,"dish":"satay"},"prompt":f"The stall has {a} satay sticks. We sell {b}. How many are left?","answer":a-b}
def c_tens_sub(e):
    p=e["params"]; assert e["answer"]+p["b"]==p["a"] and p["a"]%10>=p["b"]%10

COINS_C = [10,20,50,100]   # 100 = $1 coin
def g_make_cents():
    amt = R.choice(range(20, 101, 10))
    return {"params":{"amount_cents":amt,"coins":COINS_C},"prompt":f"That's {money(amt) if amt<100 else '$1'}, please. Make it with coins.","answer":{"amount_cents":amt,"rule":"any coins whose values add up to exactly this amount"}}
def c_make_cents(e):
    a=e["params"]["amount_cents"]; assert a%10==0 and 20<=a<=100
    # a way to make it exists (greedy with 50,20,10 always works for multiples of 10)
    r=a; [r:=r-(r//c)*c for c in (100,50,20,10)]; assert r==0

NOTES_D = [1,2,5,10]   # $1 coin, $2, $5, $10 notes
def g_make_dollars():
    amt = R.randint(2, 20)
    return {"params":{"amount_dollars":amt,"money":NOTES_D},"prompt":f"That's ${amt}, please. Pay with notes and $1 coins.","answer":{"amount_dollars":amt,"rule":"any notes/coins whose values add up to exactly this amount"}}
def c_make_dollars(e):
    a=e["params"]["amount_dollars"]; r=a; [r:=r-(r//c)*c for c in (10,5,2,1)]; assert r==0 and 2<=a<=20

def g_bill_dollars():
    k = R.randint(2, 3); items = [R.choice(["ice_kachang","char_kway_teow"]) for _ in range(k)]
    ps = [D[i]["price_cents"]//100 for i in items]
    lst = ", ".join(f"one {D[i]['one']} (${D[i]['price_cents']//100})" for i in items)
    return {"params":{"items":items,"prices_dollars":ps},"prompt":f"{lst[0].upper()+lst[1:]}. How much altogether?","answer":sum(ps)}
def c_bill_dollars(e):
    p=e["params"]; assert all(D[i]["price_cents"]%100==0 for i in p["items"]); assert sum(D[i]["price_cents"] for i in p["items"])//100==e["answer"]<=20 and 2<=len(p["items"])<=3

# ---- P3 ----
def g_times(per_from, plates_lo, plates_hi):
    per = R.choice(per_from); g = R.randint(plates_lo, plates_hi)
    return {"params":{"plates":g,"each":per,"dish":"satay"},"prompt":f"{g} plates, {per} satay sticks on each plate. How many sticks?","answer":g*per}
def c_times(e):
    p=e["params"]; assert sum(p["plates"] for _ in range(p["each"]))==e["answer"]

def g_mult(dlo, dhi):
    a = R.randint(dlo, dhi); b = R.randint(2, 9); dish = R.choice(["curry_puff","chwee_kueh","satay"])
    return {"params":{"per_order":a,"orders":b,"dish":dish},"prompt":f"A school orders {a} {D[dish]['plural']} for its canteen. {b} schools order the same. How many {D[dish]['plural']} altogether?","answer":a*b}
def c_mult(e):
    p=e["params"]; a,b=p["per_order"],p["orders"]
    # column method: ones, tens, hundreds with carrying
    digits=[int(x) for x in str(a)][::-1]; carry=0; out=[]
    for d in digits: v=d*b+carry; out.append(v%10); carry=v//10
    while carry: out.append(carry%10); carry//=10
    assert int(''.join(map(str,out[::-1])))==e["answer"]<=9999

def g_div(nlo, nhi):
    n = R.randint(nlo, nhi); d = R.randint(2, 9)
    return {"params":{"sticks":n,"plates":d,"dish":"satay"},"prompt":(f"Share {n} satay sticks equally onto {d} plates. How many on each plate, and how many are left over?" if n<100 else f"Pack {n} satay sticks equally into {d} party boxes. How many in each box, and how many are left over?"),"answer":{"each":n//d,"left":n%d}}
def c_div(e):
    p=e["params"]; q=e["answer"]["each"]; r=e["answer"]["left"]; assert q*p["plates"]+r==p["sticks"] and 0<=r<p["plates"]

P3_ITEMS = [d["id"] for d in DISHES]
def g_bill(k_lo, k_hi):
    k = R.randint(k_lo, k_hi); items = R.sample(P3_ITEMS, k)
    tot = sum(D[i]["price_cents"] for i in items)
    lst = ", ".join(f"one {D[i]['one']} ({dollars(D[i]['price_cents'])})" for i in items)
    return {"params":{"items":items},"prompt":f"{lst[0].upper()+lst[1:]}. How much altogether?","answer":dollars(tot),"answer_cents":tot}
def c_bill(e):
    t=0
    for i in e["params"]["items"]:
        pr=D[i]["price_cents"]; t+=pr
    dd=sum(D[i]["price_cents"]//100 for i in e["params"]["items"]); cc=sum(D[i]["price_cents"]%100 for i in e["params"]["items"])
    assert dd*100+cc==t==e["answer_cents"] and dollars(t)==e["answer"]

def g_change(k_lo, k_hi):
    while True:
        k = R.randint(k_lo, k_hi); items = R.sample(P3_ITEMS, k); tot = sum(D[i]["price_cents"] for i in items)
        notes = [n for n in (500,1000,2000) if n > tot]
        if notes: break
    note = notes[0] if R.random()<.6 else R.choice(notes)
    lst = " and ".join(f"one {D[i]['one']} ({dollars(D[i]['price_cents'])})" for i in items)
    return {"params":{"items":items,"pays_with_cents":note},"prompt":f"{lst[0].upper()+lst[1:]}. Here's {dollars(note)[:-3]}. How much change?","answer":dollars(note-tot),"answer_cents":note-tot,"bill_cents":tot}
def c_change(e):
    p=e["params"]; tot=sum(D[i]["price_cents"] for i in p["items"]); ch=e["answer_cents"]
    assert tot+ch==p["pays_with_cents"] and ch>0 and dollars(ch)==e["answer"] and tot==e["bill_cents"]

def g_two_money():
    while True:
        a, b = R.sample(P3_ITEMS, 2); tot = D[a]["price_cents"]+D[b]["price_cents"]
        note = R.choice([500,1000,2000])
        if note > tot: break
    return {"params":{"items":[a,b],"pays_with_cents":note},
            "prompt":f"One {D[a]['one']} ({dollars(D[a]['price_cents'])}) and one {D[b]['one']} ({dollars(D[b]['price_cents'])}). I pay with {dollars(note)[:-3]}. How much change?",
            "steps":[f"Step 1: {dollars(D[a]['price_cents'])} + {dollars(D[b]['price_cents'])} = {dollars(tot)}", f"Step 2: {dollars(note)} − {dollars(tot)} = {dollars(note-tot)}"],
            "answer":dollars(note-tot),"answer_cents":note-tot}
def c_two_money(e):
    p=e["params"]; s1=sum(D[i]["price_cents"] for i in p["items"]); assert p["pays_with_cents"]-s1==e["answer_cents"]>0 and dollars(e["answer_cents"])==e["answer"]

def g_two_whole():
    g = R.randint(3, 9); per = R.randint(6, 9); sold = R.randint(2, g*per-1)
    return {"params":{"plates":g,"each":per,"sold":sold,"dish":"satay"},
            "prompt":f"We made {g} plates of satay, {per} sticks on each plate. We sold {sold} sticks. How many sticks are left?",
            "steps":[f"Step 1: {g} × {per} = {g*per}", f"Step 2: {g*per} − {sold} = {g*per-sold}"],"answer":g*per-sold}
def c_two_whole(e):
    p=e["params"]; made=sum([p["each"]]*p["plates"]); assert made-p["sold"]==e["answer"]>0

GEN = {"count":g_count,"add":g_add,"subtract":g_sub,"equal_groups":g_groups,"add_tens_ones":g_tens_add,"subtract_tens_ones":g_tens_sub,
       "make_cents":g_make_cents,"make_dollars":g_make_dollars,"bill_whole_dollars":g_bill_dollars,
       "times_table":g_times,"multiply_1digit":g_mult,"divide_remainder":g_div,"bill":g_bill,"change":g_change,
       "two_step_money":g_two_money,"two_step_whole":g_two_whole}
CHECK = {"count":c_count,"add":c_add,"subtract":c_sub,"equal_groups":c_groups,"add_tens_ones":c_tens_add,"subtract_tens_ones":c_tens_sub,
       "make_cents":c_make_cents,"make_dollars":c_make_dollars,"bill_whole_dollars":c_bill_dollars,
       "times_table":c_times,"multiply_1digit":c_mult,"divide_remainder":c_div,"bill":c_bill,"change":c_change,
       "two_step_money":c_two_money,"two_step_whole":c_two_whole}

def qt(type_, rule, answer_input, hint, gen_kw={}, label=None):
    return {"type":type_,"label":label or type_,"rule":rule,"answer_input":answer_input,"hint":hint,"examples":ex(type_, **gen_kw),"_kw":gen_kw}

W = {"id":"willis","child":"Willis","level":"P1","pass_mark":{"right":6,"of":8},"stages":[
 {"stage":1,"title":"Count it out","customers":8,"mix":"customers 1–4 use the first range, 5–8 the second",
  "types":[qt("count","Serve exactly n items. n = 1–10 for customers 1–4, then 11–20 for customers 5–8. Dish: one of curry puff, satay, chwee kueh, roti prata.","tap items onto the plate; check count == n","count_wrong",{"lo":1,"hi":10},"count to 10"),
           qt("count","as above, n = 11–20","tap items onto the plate (shown in a ten-frame tray)","count_wrong",{"lo":11,"hi":20},"count to 20")]},
 {"stage":2,"title":"And some more","customers":8,"mix":"customers 1–4 sum 3–10, customers 5–8 sum 11–20",
  "types":[qt("add","Customer orders a, then b more; a ≥ 1, b ≥ 1. Pick sum s first: 3–10 (customers 1–4) or 3–20 (customers 5–8), then a = random 1…s−1, b = s − a. Answer a + b.","number pad, or serve items; check == a + b","add_wrong",{"max_sum":10},"add within 10"),
           qt("add","as above, s = 11–20 (crossing ten)","number pad; check == a + b","add_wrong",{"max_sum":20,"min_sum":11},"add within 20")]},
 {"stage":3,"title":"Changed my mind","customers":8,"mix":"customers 1–4 ordered = 5–10, customers 5–8 ordered = 11–20",
  "types":[qt("subtract","ordered a, keeps k; take back b = a − k. a = 5–10 then 11–20; b = 1…a−1.","tap items to take back, or number pad; check == a − k","subtract_wrong",{"lo":5,"hi":10},"subtract within 10"),
           qt("subtract","as above, a = 11–20","number pad; check == a − k","subtract_wrong",{"lo":11,"hi":20},"subtract within 20")]},
 {"stage":4,"title":"Busy lunchtime","customers":8,"mix":"alternate: equal groups, add within 100, equal groups, subtract within 100 …",
  "types":[qt("equal_groups","plates g = 2–5, each s = 2–5 (total ≤ 25). Answer g × s, taught as repeated addition: s + s + … (g times).","number pad; check == g × s","groups_wrong",{"gmin":2,"gmax":5,"smin":2,"smax":5},"equal groups"),
           qt("add_tens_ones","Within 100, NO regrouping. Either 2-digit + 1-digit with ones digits adding to ≤ 9, or 2-digit + a multiple of ten (10–80) with total ≤ 99. a = 10–89.","number pad; check == a + b","tens_ones_wrong",{},"add within 100"),
           qt("subtract_tens_ones","Within 100, NO regrouping. Either 2-digit − 1-digit where the ones digit of a ≥ b, or 2-digit − a multiple of ten smaller than a. a = 20–99.","number pad; check == a − b","tens_ones_wrong",{},"subtract within 100")]},
 {"stage":5,"title":"Pay with money","customers":8,"mix":"3 make-cents, 3 make-dollars, 2 whole-dollar bills. NEVER mix dollars and cents in one question (P1).",
  "types":[qt("make_cents","Amount = 20¢–$1 in steps of 10¢. Coins offered: 10¢, 20¢, 50¢, $1. Any combination adding to exactly the amount is right.","tap coins into the tray; check sum(coins) == amount","money_wrong",{},"make an amount in cents"),
           qt("make_dollars","Amount = $2–$20 in whole dollars. Money offered: $1 coin, $2, $5, $10 notes. Any combination adding to exactly the amount is right.","tap notes/coins; check sum == amount","money_wrong",{},"make an amount in dollars"),
           qt("bill_whole_dollars","2 or 3 whole-dollar dishes only (ice kachang $3, char kway teow $5; repeats allowed). Answer the total in dollars ($6–$15, always within 20).","number pad in dollars; check == total","bill_wrong",{},"add a bill in dollars")]}]}

M = {"id":"megan","child":"Megan","level":"P3","pass_mark":{"right":6,"of":8},"stages":[
 {"stage":1,"title":"Satay by the plate","customers":8,"mix":"customers 1–4 use tables 6 and 7, customers 5–8 use 8 and 9",
  "types":[qt("times_table","plates g = 2–10, each = 6 or 7 (customers 1–4), 8 or 9 (5–8). Answer g × each.","number pad; check == g × each","times_wrong",{"per_from":[6,7],"plates_lo":2,"plates_hi":10},"tables 6 and 7"),
           qt("times_table","as above, each = 8 or 9","number pad","times_wrong",{"per_from":[8,9],"plates_lo":2,"plates_hi":10},"tables 8 and 9")]},
 {"stage":2,"title":"Trays and trays","customers":8,"mix":"customers 1–4 2-digit × 1-digit, 5–8 3-digit × 1-digit",
  "types":[qt("multiply_1digit","one order a = 12–99 items, number of orders b = 2–9. Answer a × b.","number pad; check == a × b","multiply_wrong",{"dlo":12,"dhi":99},"2-digit × 1-digit"),
           qt("multiply_1digit","one order a = 100–999 items, orders b = 2–9 (answer ≤ 8991, within the P3 range of 10 000).","number pad","multiply_wrong",{"dlo":100,"dhi":999},"3-digit × 1-digit")]},
 {"stage":3,"title":"Fair shares","customers":8,"mix":"customers 1–4 n = 10–99, 5–8 n = 100–999",
  "types":[qt("divide_remainder","n sticks, d plates (2–9; for n ≥ 100 the wording says party boxes). Answer quotient q = n ÷ d and remainder r, with 0 ≤ r < d. A remainder of 0 is allowed.","two boxes: each plate, left over; check q*d + r == n and r < d","divide_wrong / remainder_too_big",{"nlo":10,"nhi":99},"2-digit ÷ 1-digit"),
           qt("divide_remainder","as above, n = 100–999","two boxes","divide_wrong / remainder_too_big",{"nlo":100,"nhi":999},"3-digit ÷ 1-digit")]},
 {"stage":4,"title":"Bills and change","customers":8,"mix":"4 bills (2 items, then 3 items), 4 change (from the smallest of $5/$10/$20 that covers it 60% of the time, else any larger)",
  "types":[qt("bill","k = 2 or 3 different dishes from the 8 (prices in dollars and cents). Answer the total, written $x.yz.","money pad ($ and ¢); compare in cents","bill_wrong",{"k_lo":2,"k_hi":3},"add a bill"),
           qt("change","k = 1–3 dishes, customer pays with a $5, $10 or $20 note larger than the bill. Answer note − bill.","money pad; compare in cents","change_wrong",{"k_lo":1,"k_hi":3},"give change")]},
 {"stage":5,"title":"Two-step orders","customers":8,"mix":"alternate money and whole-number two-step problems",
  "types":[qt("two_step_money","Two different dishes; pays with $5, $10 or $20 (larger than the total). Step 1 add the prices, step 2 subtract from the note.","money pad; compare in cents","two_step_one_step / change_wrong",{},"add, then change"),
           qt("two_step_whole","g = 3–9 plates of satay, each = 6–9 sticks; sold = 2…(g × each − 1). Step 1 g × each, step 2 subtract sold.","number pad","two_step_one_step / times_wrong",{},"multiply, then subtract")]}]}

HINTS = {
 "count_wrong":{"picture":"The items in a ten-frame tray: rows of 5, the ones already served ticked.","chowdie":"Let's count them together, row by row: five, ten, and then the rest!"},
 "add_wrong":{"picture":"Both groups side by side; the bigger group circled, the smaller one numbered as we count on.","chowdie":"Start from the bigger number and count on the rest. You can do it!"},
 "subtract_wrong":{"picture":"All the items ordered; the ones to take back crossed out.","chowdie":"Cross out the ones they still want. How many are left to take back?"},
 "groups_wrong":{"picture":"The plates drawn in a row, each with its items, and a running total under each plate (e.g. 3, 6, 9).","chowdie":"Count plate by plate: add the same number each time!"},
 "tens_ones_wrong":{"picture":"Tens as bundles of 10 satay sticks, ones as single sticks, in two columns.","chowdie":"Tens with tens, ones with ones. Line them up!"},
 "money_wrong":{"picture":"The chosen coins/notes laid out in a row with a running total under each one.","chowdie":"Let's add the money one piece at a time and see if it matches."},
 "bill_wrong":{"picture":"Each dish with its price tag; the prices stacked as a sum (dollars and cents in columns for P3).","chowdie":"Add the dollars, then the cents. Remember, 100 cents make 1 dollar!"},
 "times_wrong":{"picture":"An array: one row of satay sticks per plate, with skip-counting numbers at the end of each row.","chowdie":"Skip-count by the sticks on one plate: one row at a time!"},
 "multiply_wrong":{"picture":"Place-value columns (hundreds, tens, ones): multiply the ones first, carry, then the tens and hundreds.","chowdie":"Ones first, then tens, then hundreds. Don't forget to carry!"},
 "divide_wrong":{"picture":"The plates in a row; sticks dealt out one round at a time; the leftover pile set aside.","chowdie":"Deal them out one round at a time, the same number on every plate."},
 "remainder_too_big":{"picture":"The leftover pile next to the plates, showing it is big enough to give every plate one more.","chowdie":"The leftover must be smaller than the number of plates. Can every plate get one more?"},
 "change_wrong":{"picture":"A number line counting up from the bill to the note, with the jumps labelled.","chowdie":"Count up from the bill to the note: that's the change!"},
 "two_step_one_step":{"picture":"Two step boxes: Step 1 filled in with their answer, Step 2 empty and glowing.","chowdie":"That's step 1 done! Now use that answer for step 2."},
}
MISTAKES = {
 "count_wrong":"served count ≠ n",
 "add_wrong":"answer ≠ a + b (often a − b, or off by one when counting on)",
 "subtract_wrong":"answer ≠ a − k (often gave k, the number kept, instead)",
 "groups_wrong":"answer ≠ g × s (often g + s)",
 "tens_ones_wrong":"answer ≠ the sum/difference (often tens and ones mixed up)",
 "money_wrong":"coins/notes do not add up to the amount",
 "bill_wrong":"total ≠ sum of prices (often cents not carried into dollars)",
 "times_wrong":"answer ≠ g × each",
 "multiply_wrong":"answer ≠ a × b (often the carry was forgotten)",
 "divide_wrong":"q*d + r ≠ n",
 "remainder_too_big":"q*d + r == n but r ≥ d (the shares could be bigger)",
 "change_wrong":"change ≠ note − bill",
 "two_step_one_step":"the answer equals the step-1 result (stopped after one step)",
}
for k,v in HINTS.items(): v["when"]=MISTAKES[k]

CUSTOMERS = [
 {"id":"uncle_tan","name":"Uncle Tan","kind":"taxi uncle","greeting":"Hello, boss! Busy today, ah?","thanks":"Wah, so fast! Thank you!","unhappy":"Aiyah, not quite right. Never mind, try again next time!",
  "phrases":["{order}","Boss! {order}","Busy day, ah? {order}"]},
 {"id":"auntie_mei","name":"Auntie Mei","kind":"market auntie","greeting":"Good morning, dear!","thanks":"Very good! Your stall is the best.","unhappy":"Oh dear, that's not what I asked for.",
  "phrases":["{order}","Hello, dear. {order}"]},
 {"id":"auntie_rosnah","name":"Auntie Rosnah","kind":"school canteen auntie","greeting":"Hello, little hawkers!","thanks":"Terima kasih! Thank you!","unhappy":"Hmm, let's check that again.",
  "phrases":["{order}","For the canteen. {order}"]},
 {"id":"jun_wei","name":"Jun Wei","kind":"P2 schoolboy","greeting":"Hi! I just finished school!","thanks":"Yay, thank you!","unhappy":"Huh? That's not right…",
  "phrases":["{order}","Um… {order}"]},
 {"id":"priya","name":"Priya","kind":"P4 schoolgirl","greeting":"Hello! Recess time!","thanks":"Thanks! See you tomorrow!","unhappy":"Oops, I think there's a mistake.",
  "phrases":["{order}","Hi! {order}"]},
 {"id":"grandpa_bala","name":"Grandpa Bala","kind":"retired uncle","greeting":"Good afternoon, young chef!","thanks":"Excellent! You are a clever one.","unhappy":"Take your time, and count again.",
  "phrases":["{order}","Young chef! {order}"]},
]

CHOWDIE = {
 "praise":["Well done! Your customer is so happy!","Spot on! That's exactly right.","Yes! You're a super hawker!","Brilliant counting!","Perfect! Ka-ching!","Great job! Here come your coins."],
 "encourage":["Not quite. Let's look at the picture together.","Almost! Try once more.","That's okay. Mistakes help us learn!","Let's slow down and check it step by step.","Good try! Look at the hint and have another go."],
 "second_try_wrong":["That's all right. Let's see the answer together, and you'll get the next one!"],
 "stage_clear":["Stage cleared! You've earned a Den star!","Wow, the whole queue is happy! Next stage unlocked!"],
 "stage_retry":["You got {right} out of 8. Get 6 to open the next stage. Let's try again!"],
 "welcome":{"willis":"Hi, Willis! Let's open our hawker stall. Count carefully and serve every customer!","megan":"Hi, Megan! Today's queue is long. Let's serve every customer and give the right change!"},
}

content = {"version":1,"title":"Chowdie's Hawker Stall","money_note":"All prices and money are integers in cents (price_cents). Display P1 cents as '60¢', P3 money as '$x.yz'. Compare answers in cents, never as floats.",
  "dishes":DISHES,"customers":CUSTOMERS,"chowdie":CHOWDIE,"hints":HINTS,"modes":[W,M]}

# ---------- final sweep: regenerate 500 per type and re-check, and validate examples' wording ----------
for mode in content["modes"]:
    for st in mode["stages"]:
        for t in st["types"]:
            assert len(t["examples"])==5
            for e in t["examples"]: CHECK[t["type"]](e)
            for h in t["hint"].split(" / "): assert h in HINTS, h
n=0
for mode in content["modes"]:
    for st in mode["stages"]:
        for t in st["types"]:
            for _ in range(500):
                CHECK[t["type"]](GEN[t["type"]](**t["_kw"])); n+=1
            del t["_kw"]
print("swept",n,"generated questions, all checked")
print(json.dumps({"ok":True,"types":sum(len(s["types"]) for m in content["modes"] for s in m["stages"])}))
json.dump(content, open(sys.argv[1],"w"), ensure_ascii=False, indent=1)
