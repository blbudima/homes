"""Keep the Rates page's data (tools/rates.enc, locked with the owner password).

    HH_OWNER_PASSWORD=... python3 tools/rates.py add <day.json>   # merge one day's check
    HH_OWNER_PASSWORD=... python3 tools/rates.py summary          # plain-text verdict for the day's message
    HH_OWNER_PASSWORD=... python3 tools/rates.py dump             # print the data (keep the output out of the repo)

<day.json> (write it outside the repo). Optional keys: "remove" (rows entered by mistake that day), "directory" (every
lender checked: {"lender", "kind", "status": "posted"|"ask", "note"}), and "no_cost": true on a quote whose lender
pays the closing costs, and "drivers" (10-yr Treasury, Freddie Mac 30-yr average, fed funds range, next Fed
meeting; see the procedure file):
  {"date": "2026-12-19",
   "quotes": [{"lender": "First Tech FCU", "product": "7/6 ARM", "rate": 6.75, "apr": 6.901, "points_pct": 0,
               "source": "posted rate on the lender's site", "note": "optional"}],
   "market": {"fixed30": 7.37, "jumbo30": 7.47, "arm76": 6.76},     # Mortgage News Daily index, optional
   "sofr": [{"date": "2026-12-18", "value": 3.996}],                 # 30-day average SOFR, optional
   "check": {"sites": ["First Tech FCU", "..."], "note": "one or two plain sentences"}}
points_pct is points as a percent of the loan (1 point = 1.0; a lender credit is negative). A quote for the same
date, lender, product and rate replaces the old one. Product names: "7/6 ARM", "7/1 ARM", "10/6 ARM", "5/6 ARM",
"30-yr fixed", "25-yr fixed", "20-yr fixed", "15-yr fixed" (the page groups ARMs by the number before the slash and fixed loans by term)."""
import datetime, json, os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ENC = os.path.join(HERE, "rates.enc")


def node(*a):
    return subprocess.run(["node", os.path.join(HERE, "private.js")] + list(a), capture_output=True, check=True).stdout


def load():
    return json.loads(node("decrypt", ENC))


def save(d):
    fd, tmp = tempfile.mkstemp(suffix=".json")
    try:
        with os.fdopen(fd, "w") as f:
            json.dump(d, f, indent=1)
        node("encrypt", tmp, ENC)
    finally:
        os.remove(tmp)


def add(path):
    d, day = load(), json.load(open(path))
    date = day["date"]
    datetime.date.fromisoformat(date)
    for r in day.get("remove", []):  # drop a wrong row: {"lender", "product", "rate"} on this date
        d["quotes"] = [o for o in d["quotes"] if not (o["date"] == date and o["lender"] == r["lender"] and o["product"] == r["product"] and o["rate"] == r["rate"])]
    d["lender_fees"].update(day.get("lender_fees", {}))  # a lender's own fees in dollars, when it posts them
    if day.get("directory"):  # every lender checked today, with what it posts or why it needs a quote
        d["directory"] = day["directory"]
    for q in day.get("quotes", []):
        for k in ("lender", "product", "rate"):
            if k not in q:
                sys.exit("quote missing %s: %r" % (k, q))
        q = dict(q, date=date)
        q.setdefault("points_pct", 0)
        q.setdefault("source", "posted rate on the lender's site")
        d["quotes"] = [o for o in d["quotes"] if not (o["date"] == date and o["lender"] == q["lender"] and o["product"] == q["product"] and o["rate"] == q["rate"])]
        d["quotes"].append(q)
    if day.get("market"):
        d["market"] = [m for m in d["market"] if m["date"] != date] + [dict(day["market"], date=date)]
        d["market"].sort(key=lambda m: m["date"])
    for s in day.get("sofr", []):
        d["sofr"] = [o for o in d["sofr"] if o["date"] != s["date"]] + [s]
    d["sofr"].sort(key=lambda s: s["date"])
    dr = day.get("drivers")  # market drivers: {"t10": [{date, value}], "pmms30": [...], "fed": [{date, lo, hi}], "next_fomc": "2027-01-27"}
    if dr:
        D = d.setdefault("drivers", {"t10": [], "pmms30": [], "fed": []})
        for k in ("t10", "pmms30", "fed"):
            for o in dr.get(k, []):
                D.setdefault(k, [])
                D[k] = [x for x in D[k] if x["date"] != o["date"]] + [o]
                D[k].sort(key=lambda x: x["date"])
        if dr.get("next_fomc"): D["next_fomc"] = dr["next_fomc"]
    if day.get("check"):
        d["checks"] = [c for c in d["checks"] if c["date"] != date] + [dict(day["check"], date=date)]
        d["checks"].sort(key=lambda c: c["date"])
    d["quotes"].sort(key=lambda q: (q["date"], q["lender"], q["product"]))
    d["updated"] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    save(d)
    print("saved %d quotes for %s" % (len(day.get("quotes", [])), date))


# ---- the same math as src/rates/rates.js, for the daily message ----
def pmt(bal, rate, n):
    r = rate / 1200
    return bal * r / (1 - (1 + r) ** -n) if r else bal / n


def group(p):
    p = p.lower()
    if "fixed" in p:
        m = re.search(r"(\d+)\s*-?\s*(yr|year)", p)
        t = int(m.group(1)) if m else 30
        return "fixed" if t == 30 else "fixed%d" % t
    for g, k in (("arm10", "10/"), ("arm7", "7/"), ("arm5", "5/")):
        if k in p: return g
    return "other"


def term(g):
    return int(g[5:]) * 12 if re.fullmatch(r"fixed\d+", g) else 360


def fixed_months(g):
    return {"arm7": 84, "arm10": 120, "arm5": 60}.get(g, term(g))


def ym(s):
    y, m = map(int, s.split("-")[:2])
    return y * 12 + m - 1


def run(bal, rate, n, fixed_m, reset, L, start_life=0, start_pay=None, life_max=360, extra=0):
    pay, bals, b, p, r = [], [], bal, start_pay if start_pay else pmt(bal, rate, n), rate
    for i in range(1, 361):
        life = start_life + i
        if life == fixed_m + 1 and fixed_m < 360:
            r = min(max(reset, L["floor"]), rate + 5, L["max"])
            p = pmt(b, r, 360 - fixed_m)
        if b <= 0 or life > life_max:
            pay.append(0); bals.append(0); continue
        it = b * r / 1200
        pr = min(p + extra - it, b)
        b -= pr
        pay.append(it + pr); bals.append(b)
    return pay, bals


def compare(d, q, refi_n, third, horizon, reset):
    L = d["loan"]
    first = ym(L["first_payment"])
    paid = max(0, refi_n - first)
    b = L["amount"]
    for _ in range(paid):
        b -= pmt(L["amount"], L["rate"], 360) - b * L["rate"] / 1200
    fee = (0 if refi_n <= ym(L["perk_until"]) else 1495) if q["lender"] == "SoFi" else d["lender_fees"].get(q["lender"], 1500)
    if q.get("no_cost"): fee, third = 0, 0  # the lender pays the closing costs (priced into the rate)
    cost = q.get("points_pct", 0) * b / 100 + fee + third
    g = group(q["product"])
    # same extra payment on the current loan when the new one costs more a month (rate effect only)
    extra = max(0, pmt(b, q["rate"], term(g)) - pmt(L["amount"], L["rate"], 360))
    op, ob = run(b, L["rate"], 360, L["fixed_months"], reset, L, paid, pmt(L["amount"], L["rate"], 360), extra=extra)
    np_, nb = run(b, q["rate"], term(g), fixed_months(g), reset, L, life_max=term(g))
    cum, be, net = -cost, None, 0
    for m in range(360):
        cum += op[m] - np_[m]
        n = cum + ob[m] - nb[m]
        if be is None and n >= 0: be = m + 1
        if m == horizon - 1: net = n
    return {"q": q, "cost": cost, "be": be, "net": net}


def summary():
    d = load()
    L = d["loan"]
    newest = max(q["date"] for q in d["quotes"])
    nd = datetime.date.fromisoformat(newest)
    cur, latest = {}, {}
    for q in d["quotes"]:
        if q.get("history_only"): continue
        latest[q["lender"]] = max(latest.get(q["lender"], ""), q["date"])
    for q in d["quotes"]:
        if q.get("history_only"): continue
        if (nd - datetime.date.fromisoformat(q["date"])).days > 14 or q["date"] != latest[q["lender"]]: continue
        k = (q["lender"], q["product"], q.get("points_pct", 0) > 0.2)
        if k not in cur or cur[k]["date"] < q["date"] or (cur[k]["date"] == q["date"] and cur[k]["rate"] > q["rate"]):
            cur[k] = q
    today = datetime.date.today()
    refi = max(today.year * 12 + today.month, ym(L["first_payment"]) + 1)
    reset = d["sofr"][-1]["value"] + L["margin"] if d["sofr"] else 6.75
    rows = [compare(d, q, refi, d["defaults"]["third_party"], d["defaults"]["horizon_months"], reset) for q in cur.values()]
    ok = [r for r in rows if group(r["q"]["product"]) not in ("arm5", "other") and r["be"] is not None and r["net"] > 0]
    ok.sort(key=lambda r: r["be"])
    arm = sorted([q for q in cur.values() if group(q["product"]) == "arm7" and q.get("points_pct", 0) <= 0.2], key=lambda q: q["rate"])
    fx = sorted([q for q in cur.values() if group(q["product"]) == "fixed" and q.get("points_pct", 0) <= 0.2], key=lambda q: q["rate"])
    if ok and ok[0]["be"] <= 24: v = "WORTH A CALL"
    elif ok and ok[0]["be"] <= 48: v = "GETTING CLOSE"
    else: v = "NOT YET"
    print("Verdict: %s (your loan: %.3f%% %s)" % (v, L["rate"], L["product"]))
    if arm: print("Lowest posted 7-year ARM, no points: %s %.3f%% (%s)" % (arm[0]["lender"], arm[0]["rate"], arm[0]["date"]))
    if fx: print("Lowest posted 30-year fixed, no points: %s %.3f%% (%s)" % (fx[0]["lender"], fx[0]["rate"], fx[0]["date"]))
    if ok: print("Best payback: %s %s %.3f%%, costs $%s, pays back in %d months, net $%s over %d years"
                 % (ok[0]["q"]["lender"], ok[0]["q"]["product"], ok[0]["q"]["rate"], format(round(ok[0]["cost"]), ","), ok[0]["be"],
                    format(round(ok[0]["net"]), ","), d["defaults"]["horizon_months"] // 12))
    names = [("arm10", "10-year ARM"), ("arm7", "7-year ARM"), ("arm5", "5-year ARM"), ("fixed", "30-year fixed"),
             ("fixed25", "25-year fixed"), ("fixed20", "20-year fixed"), ("fixed15", "15-year fixed")]
    print("Best posted by kind (net over %d years):" % (d["defaults"]["horizon_months"] // 12))
    for g, nm in names:
        rs = sorted([r for r in rows if group(r["q"]["product"]) == g], key=lambda r: -r["net"])
        if not rs: print("  %s: none posted" % nm); continue
        r = rs[0]
        print("  %s: %s %.3f%%%s, costs $%s, %s, net $%s" % (nm, r["q"]["lender"], r["q"]["rate"],
              " + %.3f pts" % r["q"]["points_pct"] if r["q"].get("points_pct") else "", format(round(r["cost"]), ","),
              "pays back in %d months" % r["be"] if r["be"] else "never pays back", format(round(r["net"]), ",")))
    print("Lenders checked: %d posted rates, %d need a quote" % (len({q["lender"] for q in cur.values()}),
          sum(1 for x in d.get("directory", []) if x.get("status") == "ask")))
    if d["market"]: m = d["market"][-1]; print("Market (MND %s): 30-yr fixed %.2f%%, 7/6 ARM %.2f%%" % (m["date"], m.get("fixed30", 0), m.get("arm76", 0)))
    dv = d.get("drivers") or {}
    if dv.get("t10") and dv.get("pmms30"):
        t, m = dv["t10"][-1], dv["pmms30"][-1]
        f = dv["fed"][-1] if dv.get("fed") else None
        print("Drivers: 10-yr Treasury %.2f%% (%s); 30-yr average %.2f%% (Freddie Mac %s), spread %.2f%%%s%s" % (
            t["value"], t["date"], m["value"], m["date"], m["value"] - t["value"],
            "; fed funds %.2f-%.2f%% (since %s)" % (f["lo"], f["hi"], f["date"]) if f else "",
            "; next Fed meeting %s" % dv["next_fomc"] if dv.get("next_fomc") else ""))
    if d["sofr"]: print("30-day avg SOFR %.3f%% (%s): your reset rate would be %.3f%%" % (d["sofr"][-1]["value"], d["sofr"][-1]["date"], reset))


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "add": add(sys.argv[2])
    elif cmd == "summary": summary()
    elif cmd == "dump": print(json.dumps(load(), indent=1))
    else: sys.exit(__doc__)
