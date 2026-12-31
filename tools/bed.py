"""Keep the Mattress and bed page's data (tools/bed.enc, locked with the owner password).

    HH_OWNER_PASSWORD=... python3 tools/bed.py dump                # print the data (keep the output out of the repo)
    HH_OWNER_PASSWORD=... python3 tools/bed.py day <day.json>      # merge one day's sale check
    HH_OWNER_PASSWORD=... python3 tools/bed.py summary             # what changed, and which sales end soon
    HH_OWNER_PASSWORD=... python3 tools/bed.py replace <all.json>  # swap in a full edited copy from "dump"

<day.json> (write it outside the repo). Every key but "date" is optional:
  {"date": "2026-12-31",
   "prices": {"dreamcloud": {"q": 1049, "k": 1499, "qWas": 1699, "kWas": 2149}},   # mattress or frame id
   "deals": [{"id": "mancini", "ends": "2027-01-04"}],    # changes the deal with that id, or adds a new one
   "gone": ["purplematch"],                                # deals that ended or no longer work
   "notes": ["Mancini's moved the end of its clearance to Jan 11."],   # anything new, in plain words
   "note": "All 10 sellers checked."}
Price changes are worked out and written to the check log for you. A deal needs id, who, what and note;
"code", "ends" and "mine" (a code tied to one person) are optional."""
import datetime, json, os, subprocess, sys, tempfile
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__))
ENC = os.path.join(HERE, "bed.enc")
PT = ZoneInfo("America/Los_Angeles")
SIZE = {"q": "queen", "k": "king"}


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


def usd(v):
    return "${:,.2f}".format(v) if v % 1 else "${:,.0f}".format(v)


def merge(d, day):
    date = day["date"]
    datetime.date.fromisoformat(date)
    items = {x["id"]: x for x in d["mattresses"] + d["frames"]}
    new = []
    for i, p in day.get("prices", {}).items():
        if i not in items:
            sys.exit("unknown item in prices: %s (known: %s)" % (i, ", ".join(sorted(items))))
        it = items[i]
        for k in ("q", "k"):
            a, b = it["price"].get(k), p.get(k)
            if b is not None and a is not None and a != b:
                new.append("%s %s: %s, %s from %s." % (it.get("short") or it["name"], SIZE[k], usd(b), "down" if b < a else "up", usd(a)))
        it["price"].update({k: v for k, v in p.items() if k in ("q", "k", "qWas", "kWas")})
        d["history"] = [h for h in d["history"] if not (h["date"] == date and h["id"] == i)]
        d["history"].append({"date": date, "id": i, "q": it["price"].get("q"), "k": it["price"].get("k")})
    deals = {x["id"]: x for x in d["deals"]}
    for i in day.get("gone", []):
        if deals.pop(i, None):
            pass
    for x in day.get("deals", []):
        if x["id"] in deals:
            deals[x["id"]].update(x)
        else:
            for k in ("who", "what", "note"):
                if k not in x:
                    sys.exit("new deal %s needs %s" % (x["id"], k))
            x.setdefault("ends", None)
            deals[x["id"]] = x
    d["deals"] = [x for x in deals.values() if not x.get("ends") or x["ends"] >= date]
    new += day.get("notes", [])
    old = next((l for l in d["log"] if l["date"] == date), None)
    if old:  # a second check on the same day adds to the first
        old["new"] = old["new"] + [n for n in new if n not in old["new"]]
        old["note"] = day.get("note", old.get("note", ""))
    else:
        d["log"].append({"date": date, "new": new, "note": day.get("note", "" if new else "No changes.")})
    d["updated"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return d


def summary(d, today=None):
    today = today or datetime.datetime.now(PT).date()
    l = max(d["log"], key=lambda x: x["date"])
    out = ["Last check: " + l["date"]] + ["NEW: " + n for n in l["new"]] + (["(nothing new)"] if not l["new"] else [])
    for x in sorted((x for x in d["deals"] if x.get("ends")), key=lambda x: x["ends"]):
        n = (datetime.date.fromisoformat(x["ends"]) - today).days
        if n >= 0:
            out.append("%s %s: %s ends %s (%d days)" % ("ENDING SOON" if n <= 3 else "ends", x["who"], x["what"], x["ends"], n))
    return "\n".join(out)


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "dump":
        print(json.dumps(load(), indent=1))
    elif cmd == "day":
        d = merge(load(), json.load(open(sys.argv[2])))
        save(d)
        print(summary(d))
    elif cmd == "summary":
        print(summary(load()))
    elif cmd == "replace":
        d = json.load(open(sys.argv[2]))
        for k in ("updated", "partner", "budget", "firm", "mattresses", "frames", "deals", "todo", "history", "log"):
            if k not in d:
                sys.exit("missing " + k)
        save(d)
        print(summary(d))
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
