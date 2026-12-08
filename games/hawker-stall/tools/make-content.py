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
 {"id":"chwee_kueh","name":"chwee kueh","one":"chwee kueh","plural":"chwee kueh","unit":"piece","price_cents":60,"p2":None},
 {"id":"satay","name":"satay","one":"satay stick","plural":"satay sticks","unit":"stick","price_cents":80,"p2":None},
 {"id":"roti_prata","name":"roti prata","one":"roti prata","plural":"roti prata","unit":"piece","price_cents":120,"p2":None},
 {"id":"kopi","name":"kopi","one":"cup of kopi","plural":"cups of kopi","unit":"cup","price_cents":140,"p2":None},
 {"id":"curry_puff","name":"curry puff","one":"curry puff","plural":"curry puffs","unit":"piece","price_cents":160,"p2":None},
 {"id":"ice_kachang","name":"ice kachang","one":"bowl of ice kachang","plural":"bowls of ice kachang","unit":"bowl","price_cents":300,"p2":"dollars"},
 {"id":"chicken_rice","name":"chicken rice","one":"plate of chicken rice","plural":"plates of chicken rice","unit":"plate","price_cents":400,"p2":"dollars"},
 {"id":"char_kway_teow","name":"char kway teow","one":"plate of char kway teow","plural":"plates of char kway teow","unit":"plate","price_cents":500,"p2":"dollars"},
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


SG_NOTES = [200, 500, 1000, 5000, 10000]
SG_COINS = [5, 10, 20, 50, 100]
def pay_phrase(c):  # how the customer pays (2000 = two $10 notes: there is no ordinary $20 note)
    return {500: "a $5 note", 1000: "a $10 note", 2000: "two $10 notes", 5000: "a $50 note"}[c]
def coin_name(c):
    return f"${c//100}" if c >= 100 else f"{c}¢"
WHOLE = [d["id"] for d in DISHES if d.get("p2") == "dollars"]

def g_times_p2(tables=(2,3,4,5,10)):
    per = R.choice(tables); g = R.randint(2, 10); dish = R.choice(["satay","curry_puff","chwee_kueh"])
    return {"params":{"plates":g,"each":per,"dish":dish},"prompt":f"{g} plates, {N(per,dish)} on each plate. How many {D[dish]['plural']} altogether?","answer":g*per}
def c_times_p2(e):
    p=e["params"]; assert p["each"] in (2,3,4,5,10) and sum(p["each"] for _ in range(p["plates"]))==e["answer"]

def g_share_p2(tables=(2,3,4,5,10)):
    d = R.choice(tables); q = R.randint(2, 10); dish = R.choice(["curry_puff","chwee_kueh","satay"])
    return {"params":{"count":d*q,"plates":d,"dish":dish},"prompt":f"Share {d*q} {D[dish]['plural']} equally onto {d} plates. How many on each plate?","answer":q}
def c_share_p2(e):
    p=e["params"]; n=p["count"]; k=0
    while n>0: n-=p["plates"]; k+=1
    assert n==0 and k==e["answer"]

def g_change_p2():
    kind = R.choice(["cents","five","ten"])
    if kind == "cents":
        i = R.choice(["chwee_kueh","satay"]); pr = D[i]["price_cents"]
        return {"params":{"items":[i],"pays_with_cents":100,"unit":"cents"},"prompt":f"One {D[i]['one']} ({pr}¢). I pay with a $1 coin. How many cents of change?","answer":100-pr}
    if kind == "five":
        i = R.choice(["ice_kachang","chicken_rice"]); pr = D[i]["price_cents"]//100
        return {"params":{"items":[i],"pays_with_cents":500,"unit":"dollars"},"prompt":f"One {D[i]['one']} (${pr}). I pay with a $5 note. How many dollars of change?","answer":5-pr}
    while True:
        items = [R.choice(WHOLE) for _ in range(R.randint(1,2))]; t = sum(D[i]["price_cents"] for i in items)//100
        if t < 10: break
    lst = " and ".join(f"one {D[i]['one']} (${D[i]['price_cents']//100})" for i in items)
    return {"params":{"items":items,"pays_with_cents":1000,"unit":"dollars"},"prompt":f"{lst[0].upper()+lst[1:]}. I pay with a $10 note. How many dollars of change?","answer":10-t}
def c_change_p2(e):
    p=e["params"]; t=sum(D[i]["price_cents"] for i in p["items"]); ch=p["pays_with_cents"]-t
    assert ch>0 and e["answer"]==(ch if p["unit"]=="cents" else ch//100) and (p["unit"]=="cents" or ch%100==0)

def g_add1000():
    a = R.randint(100, 899); b = R.randint(10, 999 - a)
    return {"params":{"a":a,"b":b,"dish":"curry_puff"},"prompt":f"We baked {a} curry puffs this morning and {b} more after lunch. How many curry puffs altogether?","answer":a+b}
def c_add1000(e):
    p=e["params"]; a,b=p["a"],p["b"]; carry=0; out=0; place=1
    while a or b or carry:
        v=a%10+b%10+carry; out+=(v%10)*place; carry=v//10; a//=10; b//=10; place*=10
    assert out==e["answer"]<=999
def g_sub1000():
    a = R.randint(200, 999); b = R.randint(10, a - 1)
    return {"params":{"a":a,"b":b,"dish":"satay"},"prompt":f"We had {a} satay sticks. We sold {b}. How many satay sticks are left?","answer":a-b}
def c_sub1000(e):
    p=e["params"]; assert e["answer"]+p["b"]==p["a"] and e["answer"]>0

def g_count_money():
    while True:
        pieces = {500:R.randint(0,1),200:R.randint(0,2),100:R.randint(0,2),50:R.randint(0,1),20:R.randint(0,3),10:R.randint(0,2),5:R.randint(0,1)}
        tot = sum(k*v for k,v in pieces.items()); n = sum(pieces.values())
        if 100 <= tot <= 1000 and 3 <= n <= 7: break
    words = {1:"one",2:"two",3:"three"}
    parts = [f"{words[v]} {coin_name(k)} {'note' if k>=200 else 'coin'}{'s' if v>1 else ''}" for k,v in sorted(pieces.items(), reverse=True) if v]
    return {"params":{"pieces_cents":{str(k):v for k,v in pieces.items() if v}},"prompt":f"The customer pays with {', '.join(parts[:-1])} and {parts[-1]}. How much money is that?","answer":dollars(tot),"answer_cents":tot}
def c_count_money(e):
    t=0
    for k,v in e["params"]["pieces_cents"].items():
        for _ in range(v): t+=int(k)
    assert t==e["answer_cents"]<=1000 and dollars(t)==e["answer"]

def g_bill_p2():
    a, b = R.choice(WHOLE), R.choice(WHOLE); pa, pb = D[a]["price_cents"]//100, D[b]["price_cents"]//100
    one = lambda i,pr: f"one {D[i]['one']} (${pr})"
    if True:
        return {"params":{"items":[a,b],"pays_with_dollars":None},"prompt":f"{one(a,pa)[0].upper()+one(a,pa)[1:]} and {one(b,pb)}. How many dollars altogether?","answer":pa+pb}
    return {"params":{"items":[a,b],"pays_with_dollars":10},"prompt":f"{one(a,pa)[0].upper()+one(a,pa)[1:]} and {one(b,pb)}. I pay with a $10 note. How many dollars of change?","answer":10-(pa+pb)}
def c_bill_p2(e):
    p=e["params"]; t=sum(D[i]["price_cents"] for i in p["items"]); assert t%100==0 and t<=1000
    assert e["answer"]==(t//100 if p["pays_with_dollars"] is None else 10-t//100) and e["answer"]>=0

def g_change(k_lo, k_hi):
    while True:
        k = R.randint(k_lo, k_hi); items = R.sample(P3_ITEMS, k); tot = sum(D[i]["price_cents"] for i in items)
        notes = [n for n in (500,1000,2000,5000) if n > tot]
        if notes: break
    note = notes[0] if R.random()<.6 else R.choice(notes)
    lst = " and ".join(f"one {D[i]['one']} ({dollars(D[i]['price_cents'])})" for i in items)
    return {"params":{"items":items,"pays_with_cents":note},"prompt":f"{lst[0].upper()+lst[1:]}. I pay with {pay_phrase(note)}. How much change?","answer":dollars(note-tot),"answer_cents":note-tot,"bill_cents":tot}
def c_change(e):
    p=e["params"]; tot=sum(D[i]["price_cents"] for i in p["items"]); ch=e["answer_cents"]
    assert tot+ch==p["pays_with_cents"] and ch>0 and dollars(ch)==e["answer"] and tot==e["bill_cents"]

def g_two_money():
    while True:
        a, b = R.sample(P3_ITEMS, 2); tot = D[a]["price_cents"]+D[b]["price_cents"]
        note = R.choice([500,1000,2000,5000])
        if note > tot: break
    return {"params":{"items":[a,b],"pays_with_cents":note},
            "prompt":f"One {D[a]['one']} ({dollars(D[a]['price_cents'])}) and one {D[b]['one']} ({dollars(D[b]['price_cents'])}). I pay with {pay_phrase(note)}. How much change?",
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

GEN = {"share_p2":g_share_p2,"change_p2":g_change_p2,"times_p2":g_times_p2,"add_1000":g_add1000,"subtract_1000":g_sub1000,"count_money":g_count_money,"bill_dollars_p2":g_bill_p2,"count":g_count,"add":g_add,"subtract":g_sub,"equal_groups":g_groups,"add_tens_ones":g_tens_add,"subtract_tens_ones":g_tens_sub,
       "make_cents":g_make_cents,"make_dollars":g_make_dollars,"bill_whole_dollars":g_bill_dollars,
       "times_table":g_times,"multiply_1digit":g_mult,"divide_remainder":g_div,"bill":g_bill,"change":g_change,
       "two_step_money":g_two_money,"two_step_whole":g_two_whole}
CHECK = {"share_p2":c_share_p2,"change_p2":c_change_p2,"times_p2":c_times_p2,"add_1000":c_add1000,"subtract_1000":c_sub1000,"count_money":c_count_money,"bill_dollars_p2":c_bill_p2,"count":c_count,"add":c_add,"subtract":c_sub,"equal_groups":c_groups,"add_tens_ones":c_tens_add,"subtract_tens_ones":c_tens_sub,
       "make_cents":c_make_cents,"make_dollars":c_make_dollars,"bill_whole_dollars":c_bill_dollars,
       "times_table":c_times,"multiply_1digit":c_mult,"divide_remainder":c_div,"bill":c_bill,"change":c_change,
       "two_step_money":c_two_money,"two_step_whole":c_two_whole}

def qt(type_, rule, answer_input, hint, gen_kw={}, label=None):
    return {"type":type_,"label":label or type_,"rule":rule,"answer_input":answer_input,"hint":hint,"examples":ex(type_, **gen_kw),"_kw":gen_kw}

P2 = {"id":"p2","child":"Megan","level":"P2","pass_mark":{"right":6,"of":8},"stages":[
 {"stage":1,"title":"Plates of food","customers":8,"mix":"customers 1–5 multiply, 6–8 share",
  "types":[qt("times_p2","plates g = 2–10, each = 2, 5 or 10. Answer g × each.","number pad","times_wrong",{"tables":[2,5,10]},"× tables 2, 5, 10"),
           qt("share_p2","n = d × q items shared equally onto d plates (d = 2, 5 or 10, q = 2–10). Answer q. Always exact.","number pad","divide_wrong",{"tables":[2,5,10]},"÷ facts of 2, 5, 10")]},
 {"stage":2,"title":"More plates","customers":8,"mix":"customers 1–5 multiply, 6–8 share",
  "types":[qt("times_p2","plates g = 2–10, each = 3 or 4.","number pad","times_wrong",{"tables":[3,4]},"× tables 3, 4"),
           qt("share_p2","n = d × q onto d = 3 or 4 plates, q = 2–10.","number pad","divide_wrong",{"tables":[3,4]},"÷ facts of 3, 4")]},
 {"stage":3,"title":"Busy kitchen","customers":8,"mix":"customers 1–4 add, 5–8 subtract",
  "types":[qt("add_1000","a = 100–899, b = 10…(999 − a). Answer a + b (≤ 999, regrouping allowed).","number pad","add_wrong",{},"add within 1000"),
           qt("subtract_1000","a = 200–999, b = 10…(a − 1). Answer a − b (regrouping allowed).","number pad","subtract_wrong",{},"subtract within 1000")]},
 {"stage":4,"title":"Counting the money","customers":8,"mix":"customers 1–4 count money, 5–8 dollars-only bills",
  "types":[qt("count_money","3–7 pieces of Singapore money: up to one $5 note, two $2 notes, two $1 coins, one 50¢, three 20¢, two 10¢, one 5¢; total $1.00–$10.00. Answer $x.yz.","money pad; compare in cents","coins",{},"count money to $10"),
           qt("bill_dollars_p2","Two whole-dollar dishes (ice kachang $3, chicken rice $4, char kway teow $5; repeats allowed). Answer the total in dollars (≤ $10).","number pad in dollars","bill_wrong",{},"dollars-only bills")]},
 {"stage":5,"title":"Giving change","customers":8,"mix":"a mix of the three kinds below",
  "types":[qt("change_p2","One of: a dish under $1 (chwee kueh 60¢, satay stick 80¢) paid with a $1 coin, answer in cents; one $3 or $4 dish paid with a $5 note, answer in dollars; or 1–2 whole-dollar dishes (total < $10) paid with a $10 note, answer in dollars. P2 keeps dollars and cents apart.","number pad (in cents or dollars, as asked)","change_wrong",{},"change from $1, $5 and $10")]}]}

P3 = {"id":"p3","child":"Megan","level":"P3","pass_mark":{"right":6,"of":8},"stages":[
 {"stage":1,"title":"Satay by the plate","customers":8,"mix":"customers 1–4 tables 6 and 7, 5–8 tables 8 and 9",
  "types":[qt("times_table","plates g = 2–10, each = 6 or 7.","number pad","times_wrong",{"per_from":[6,7],"plates_lo":2,"plates_hi":10},"tables 6 and 7"),
           qt("times_table","plates g = 2–10, each = 8 or 9.","number pad","times_wrong",{"per_from":[8,9],"plates_lo":2,"plates_hi":10},"tables 8 and 9")]},
 {"stage":2,"title":"School orders","customers":8,"mix":"customers 1–4 2-digit, 5–8 3-digit",
  "types":[qt("multiply_1digit","one order a = 12–99 items, number of orders b = 2–9. Answer a × b.","number pad","multiply_wrong",{"dlo":12,"dhi":99},"2-digit × 1-digit"),
           qt("multiply_1digit","one order a = 100–999 items, orders b = 2–9 (answer ≤ 8991, within 10 000).","number pad","multiply_wrong",{"dlo":100,"dhi":999},"3-digit × 1-digit")]},
 {"stage":3,"title":"Fair shares","customers":8,"mix":"customers 1–4 n = 10–99, 5–8 n = 100–999",
  "types":[qt("divide_remainder","n sticks onto d = 2–9 plates. Answer each = n ÷ d and left = the remainder, 0 ≤ left < d.","two boxes; check each × d + left == n and left < d","divide_wrong / remainder_too_big",{"nlo":10,"nhi":99},"2-digit ÷ 1-digit"),
           qt("divide_remainder","n = 100–999 sticks into d = 2–9 party boxes.","two boxes","divide_wrong / remainder_too_big",{"nlo":100,"nhi":999},"3-digit ÷ 1-digit")]},
 {"stage":4,"title":"Bills and change","customers":8,"mix":"customers 1–4 bills, 5–8 change",
  "types":[qt("bill","k = 2 or 3 different dishes (dollars and cents). Answer $x.yz.","money pad; compare in cents","bill_wrong",{"k_lo":2,"k_hi":3},"add a bill"),
           qt("change","k = 1–3 dishes, paid with a $5 note, a $10 note, two $10 notes (no ordinary $20 note) or a $50 note, always more than the bill: the smallest that covers it 60% of the time, otherwise any larger one.","money pad; compare in cents","change_wrong",{"k_lo":1,"k_hi":3},"give change")]},
 {"stage":5,"title":"Two-step orders","customers":8,"mix":"alternate the two kinds",
  "types":[qt("two_step_money","Two different dishes; paid with $5, $10, two $10 notes or $50 (more than the total). Step 1 add, step 2 subtract from what was paid.","money pad; compare in cents","two_step_one_step / change_wrong",{},"add, then change"),
           qt("two_step_whole","g = 3–9 plates of satay, each = 6–9 sticks; sold = 2…(g × each − 1). Step 1 g × each, step 2 subtract sold.","number pad","two_step_one_step / times_wrong",{},"multiply, then subtract")]}]}

HINTS = {
 "count_wrong":{"picture":"The items in a ten-frame tray: rows of 5, the ones already served ticked.","chowdie":"Let's count them together, row by row: five, ten, and then the rest!"},
 "add_wrong":{"picture":"Place-value columns (hundreds, tens, ones) with both numbers lined up; the ones added first, then tens, then hundreds, with any regrouping shown.","chowdie":"Line up the hundreds, tens and ones. Add the ones first, and regroup when you make ten!"},
 "subtract_wrong":{"picture":"Place-value columns with the starting number on top and the number sold below; the ones taken away first, with regrouping from the tens or hundreds shown.","chowdie":"Take away the ones that were sold. Line up the columns and start with the ones, then tens, then hundreds."},
 "groups_wrong":{"picture":"The plates drawn in a row, each with its items, and a running total under each plate (e.g. 3, 6, 9).","chowdie":"Count plate by plate: add the same number each time!"},
 "tens_ones_wrong":{"picture":"Tens as bundles of 10 satay sticks, ones as single sticks, in two columns.","chowdie":"Tens with tens, ones with ones. Line them up!"},
 "money_wrong":{"picture":"The chosen coins/notes laid out in a row with a running total under each one.","chowdie":"Let's add the money one piece at a time and see if it matches."},
 "coins":{"picture":"The notes and coins laid out from biggest to smallest, with a running total under each one.","chowdie":"Count the notes first, then the coins, biggest to smallest."},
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
 "add_wrong":"answer ≠ a + b (often a missed regrouping)",
 "subtract_wrong":"answer ≠ a − b (often subtracted the smaller digit from the bigger one in a column instead of regrouping)",
 "groups_wrong":"answer ≠ g × s (often g + s)",
 "tens_ones_wrong":"answer ≠ the sum/difference (often tens and ones mixed up)",
 "money_wrong":"coins/notes do not add up to the amount",
 "coins":"total ≠ the value of the notes and coins",
 "bill_wrong":"total ≠ sum of prices (often cents not carried into dollars)",
 "times_wrong":"answer ≠ g × each",
 "multiply_wrong":"answer ≠ a × b (often the carry was forgotten)",
 "divide_wrong":"q*d + r ≠ n",
 "remainder_too_big":"q*d + r == n but r ≥ d (the shares could be bigger)",
 "change_wrong":"change ≠ note − bill",
 "two_step_one_step":"the answer equals the step-1 result (stopped after one step)",
}
for k,v in HINTS.items(): v["when"]=MISTAKES[k]

CUSTOMERS = [  # the art team's customer pictures cust-1 … cust-6 (Den characters)
 {"id":"wala","art":"cust-1","name":"Wala","kind":"little koala","greeting":"Hello! I'm sooo hungry!","thanks":"Yummy! Thank you!","unhappy":"Hmm, that's not what I asked for…",
  "phrases":["{order}","Um, excuse me! {order}"]},
 {"id":"flamecharge","art":"cust-2","name":"Flamecharge","kind":"phoenix, spelling champion","greeting":"Greetings, hawkers! Spelling practice makes me hungry!","thanks":"Blazing service! Thank you!","unhappy":"Oops, let's check that again.",
  "phrases":["{order}","Quick, before my next spelling test! {order}"]},
 {"id":"mommy","art":"cust-3","name":"Mommy","kind":"elephant music teacher","greeting":"Good afternoon, dear chefs!","thanks":"Lovely! That was music to my ears.","unhappy":"Hmm, let's count that again, slowly.",
  "phrases":["{order}","After my music class: {order}"]},
 {"id":"flame","art":"cust-4","name":"Flame","kind":"eagle","greeting":"Flying in for lunch!","thanks":"Thanks! Now I can fly all afternoon!","unhappy":"Not quite right. Let's look again.",
  "phrases":["{order}","Landing at your stall! {order}"]},
 {"id":"mei","art":"cust-5","name":"Mei","kind":"P2 schoolgirl","greeting":"Hi! School just finished!","thanks":"Yay, thank you!","unhappy":"Huh? I think there's a mistake.",
  "phrases":["{order}","Hi! {order}"]},
 {"id":"arjun","art":"cust-6","name":"Arjun","kind":"P4 schoolboy","greeting":"Hello! Recess time!","thanks":"Thanks! See you tomorrow!","unhappy":"Oops, that's not right.",
  "phrases":["{order}","For my football team! {order}"]},
]

CHOWDIE = {
 "praise":["Well done! Your customer is so happy!","Spot on! That's exactly right.","Yes! You're a super hawker!","Brilliant counting!","Perfect! Ka-ching!","Great job! Here come your coins."],
 "encourage":["Not quite. Let's look at the picture together.","Almost! Try once more.","That's okay. Mistakes help us learn!","Let's slow down and check it step by step.","Good try! Look at the hint and have another go."],
 "second_try_wrong":["That's all right. Let's see the answer together, and you'll get the next one!"],
 "stage_clear":["Stage cleared! You've earned a Den star!","Wow, the whole queue is happy! Next stage unlocked!"],
 "stage_retry":["You scored {points} points. Get 6 to open the next stage. Let's try again!"],
 "welcome":"Hi, Megan! Today's queue is long. Let's serve every customer and give the right change!",
}

content = {"version":1,"title":"Chowdie's Hawker Stall","money_note":"All prices and money are integers in cents (price_cents). Show money as '$x.yz' (P2 dollars-only questions use whole dollars). Singapore notes: $2, $5, $10, $50, $100 (no ordinary $20 note); coins: 5¢, 10¢, 20¢, 50¢, $1. Compare answers in cents, never as floats.",
  "dishes":DISHES,"customers":CUSTOMERS,"chowdie":CHOWDIE,"hints":HINTS,"modes":[P2,P3]}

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
if len(sys.argv) > 2:
    H = content["hints"]
    js = {"dishes":[{"id":d["id"],"name":d["name"],"one":d["one"],"unit":d["unit"],"plural":d["plural"],"price":d["price_cents"]} for d in DISHES],
          "customers":[{"id":c["id"],"art":c["art"],"name":c["name"],"kind":c["kind"],"greeting":c["greeting"],"thanks":c["thanks"],"unhappy":c["unhappy"]} for c in CUSTOMERS],
          "lines":{"welcome":CHOWDIE["welcome"],"happy":CHOWDIE["praise"],"sad":CHOWDIE["encourage"],
                   "hint":{"count":H["count_wrong"]["chowdie"],"add":H["add_wrong"]["chowdie"],"sub":H["subtract_wrong"]["chowdie"],"coins":H["coins"]["chowdie"],
                           "times":H["times_wrong"]["chowdie"],"share":H["divide_wrong"]["chowdie"],"bill":H["bill_wrong"]["chowdie"],"change":H["change_wrong"]["chowdie"]},
                   "hints":{k:v["chowdie"] for k,v in H.items()},"hintPictures":{k:v["picture"] for k,v in H.items()},
                   "stageClear":CHOWDIE["stage_clear"],"stageRetry":CHOWDIE["stage_retry"],"secondTryWrong":CHOWDIE["second_try_wrong"]}}
    open(sys.argv[2],"w").write("/* Chowdie's Hawker Stall: dishes, customers and Chowdie's lines (story team; generated by tools/make-content.py from the same data as content.json).\n   Prices are in cents. The full question rules, worked examples and picture hints are in content.json. */\nwindow.HAWKER_CONTENT = "+json.dumps(js, ensure_ascii=False, indent=1)+";\n")
