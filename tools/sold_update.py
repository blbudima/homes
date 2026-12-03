"""Add new Redfin sold-home CSVs to tools/sold-sales.json (the table behind "How it compares").

Usage: python3 tools/sold_update.py <folder of Redfin CSVs> [--asof YYYY-MM-DD]

- Reads every *.csv in the folder (Redfin's "Download all" CSV from a ZIP's sold-homes page).
- Keeps SALE TYPE "PAST SALE" rows of single family, townhouse and condo homes.
- Adds the ones not already in the table (matched by ZIP, sold date, price, sq ft and map point).
- Drops sales older than 24 months before --asof (default: the newest sold date in the table).
- Never stores addresses: only ZIP, group, price, sq ft, lot, year built, map point and sold date.
Monthly routine: download each ZIP's "sold in the last 3 months" (Redfin include=sold-3mo; every
ZIP is under Redfin's 350-row download cap at 3 months) and run this on the folder."""
import csv, glob, json, os, sys
from datetime import date, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, "sold-sales.json")


def num(x):
    try:
        return float(str(x).replace(",", "").replace("$", "").strip())
    except Exception:
        return None


def months_back(d, m):
    y, mo = d.year, d.month - m
    while mo <= 0:
        mo += 12; y -= 1
    return date(y, mo, min(d.day, 28))


def main():
    folder = sys.argv[1]
    asof = None
    if "--asof" in sys.argv:
        asof = date.fromisoformat(sys.argv[sys.argv.index("--asof") + 1])
    d = json.load(open(PATH))
    rows = d["rows"]
    have = {(r[0], r[8], r[2], r[3], r[6], r[7]) for r in rows}
    added = 0
    for f in sorted(glob.glob(os.path.join(folder, "*.csv"))):
        for r in csv.DictReader(open(f, encoding="utf-8-sig")):
            if (r.get("SALE TYPE") or "").strip().upper() != "PAST SALE":
                continue
            try:
                sd = datetime.strptime(r.get("SOLD DATE", "").strip(), "%B-%d-%Y").date()
            except ValueError:
                continue
            pt = (r.get("PROPERTY TYPE") or "").lower()
            hoa = num(r.get("HOA/MONTH"))
            g = ("dethoa" if hoa and hoa > 0 else "det") if "single family" in pt else \
                "town" if "townhouse" in pt else "condo" if "condo" in pt else None
            if not g:
                continue
            p, sq, lot, yb, la, lo = [num(r.get(k)) for k in
                                      ["PRICE", "SQUARE FEET", "LOT SIZE", "YEAR BUILT", "LATITUDE", "LONGITUDE"]]
            if not p or not sq or sq < 300 or not (150 <= p / sq <= 4000):
                continue
            row = [str(r.get("ZIP OR POSTAL CODE", "")).strip()[:5], g, int(p), int(sq),
                   int(lot) if lot and lot > 500 else None, int(yb) if yb and yb > 1850 else None,
                   round(la, 5) if la else None, round(lo, 5) if lo else None, sd.isoformat()]
            k = (row[0], row[8], row[2], row[3], row[6], row[7])
            if k in have:
                continue
            have.add(k); rows.append(row); added += 1
    newest = max(date.fromisoformat(r[8]) for r in rows)
    asof = asof or newest
    cut = months_back(asof, 24).isoformat()
    before = len(rows)
    rows = sorted([r for r in rows if r[8] >= cut], key=lambda r: r[8])
    d.update(rows=rows, asof=asof.isoformat(), **{"from": rows[0][8]})
    d["source"] = "Redfin sold homes by ZIP (rolling 24 months; updated %s)" % asof.isoformat()
    json.dump(d, open(PATH, "w"), separators=(",", ":"))
    print("added %d new sales, dropped %d older than %s; %d sales from %s to %s"
          % (added, before - len(rows), cut, len(rows), d["from"], d["asof"]))


if __name__ == "__main__":
    main()
