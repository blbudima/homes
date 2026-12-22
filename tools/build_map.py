"""Build the Home Hunt Map pages (new design, Dec 2026) from the map's satellite edition.

    HH_OWNER_PASSWORD=... python3 tools/build_map.py <Home-Hunt-Map-Satellite.html> <out-dir> ["<sheet data as of>"]

Writes three UNLOCKED pages into <out-dir> (keep it outside the repo; deploy.sh uses a temp folder):
  share.html  - what friends see: no personal money, no budget or stretch framing, no family names
  owner.html  - everything, for the owner (locked later with the owner password)
  satellite.html - the owner page as a standalone file to keep on a computer (same as owner.html)

The input can be the old satellite edition or a page this script built (both carry MAPDATA).
Private settings (down payment, budget, names to hide) come from tools/owner.enc, which only
HH_OWNER_PASSWORD opens. The build stops if anything private is left in the share page."""
import json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "src")
sys.path.insert(0, HERE)
import compare  # noqa: E402

PREF_ZIPS = ["95133", "95131", "95050", "95134", "95132"]
# Pages that belong to one home. The map links to them from the home's details.
PAGES = {"1255 Briarberry Ct": {"share": "briarberry.html", "owner": "briarberry-owner.html",
                                "label": "Report and visits", "title": "Inspection report, visit videos and notes"}}
# Which tab of the home page each visit opens, by the visit's date.
VISIT_TAB = [(r"Dec 22", "#dec22"), (r"Dec 4", "#dec4"), (r"Dec 3", "#dec3"), (r"Dec 2\b", "#visit")]


def read(p):
    return open(p, encoding="utf-8").read()


def extract(t):
    i = re.search(r"MAPDATA\s*=\s*", t).end()
    d, _ = json.JSONDecoder().raw_decode(t[i:])
    m = re.search(r"Sheet data as of ([^<]+?)\.</p>", t) or re.search(r'"asof"\s*:\s*"([^"]+)"', t)
    return d, (m.group(1) if m else "")


def owner_cfg():
    if not os.environ.get("HH_OWNER_PASSWORD"):
        raise SystemExit("build_map.py: set HH_OWNER_PASSWORD (it opens tools/owner.enc)")
    out = subprocess.run(["node", os.path.join(HERE, "private.js"), "decrypt", os.path.join(HERE, "owner.enc")],
                         capture_output=True, text=True)
    if out.returncode:
        raise SystemExit("build_map.py: " + out.stderr.strip())
    return json.loads(out.stdout)


def add_compare(d):
    sales, asof, start = compare.load_sales()
    when = "%s %d, %d" % (compare.MON[asof.month - 1], asof.day, asof.year)
    n = 0
    for h in d["homes"]:
        b = compare.compare(h, sales, asof, start)
        if b:
            h["cmp"] = {"asof": when, "b": b}
            n += 1
        else:
            h.pop("cmp", None)
    print("build_map.py: compared %d of %d homes (sales to %s)" % (n, len(d["homes"]), when), file=sys.stderr)


def fix_visits(d):
    """Keep a visit only on the home whose page it belongs to, and point it at that page's tab."""
    for h in d["homes"]:
        page = next((k for k in PAGES if h["a"].startswith(k)), None)
        vs = []
        for v in h.get("visits") or []:
            if not page:
                continue  # the sheet once copied one home's visit onto others toured the same day
            tab = next((t for pat, t in VISIT_TAB if re.search(pat, v.get("d", ""))), "")
            v["href"] = "{page}" + tab
            v.pop("url", None)
            v.pop("n", None)
            v.pop("noreport", None)
            if v.get("btn"):
                v["btn"] = re.sub(r"^\W+\s*", "", v["btn"])
            vs.append(v)
        if vs:
            h["visits"] = vs
        else:
            h.pop("visits", None)


# ---------- share-view clean-up ----------
DROP_ITEM = re.compile(r"stretch|budget|comfortable line|under comfortable|over comfortable|\$1\.35M max|your max", re.I)
DROP_SENT = re.compile(r"budget|comfortable line|\$1\.35M max", re.I)
YOU = [(r"\bon your area list\b", "on the area ranking"), (r"\byour red area\b", "the preferred area"),
       (r"\bred area\b", "preferred area"),
       (r"\byou're\b", "we're"), (r"\bYou're\b", "We're"), (r"\byou've\b", "we've"), (r"\byou'd\b", "we'd"),
       (r"\byou'll\b", "we'll"), (r"\byours\b", "ours"), (r"\byour\b", "our"), (r"\bYour\b", "Our"),
       (r"\byou\b", "we"), (r"\bYou\b", "We")]
TEXT_KEYS = ("area", "why", "whyT", "pros", "cons", "hist", "st")


def clean_text(s, names):
    for pat, rep in names:
        s = re.sub(pat, rep, s)
    s = re.sub(r"((?:offer|accepted)[^.;()]*?)\s*\(\$[\d,]+[^)]*\)", r"\1", s)  # offer amounts
    s = re.sub(r"\s*\bSTRETCH\b:?", "", s)
    s = re.sub(r"\bstretch (home|house)\b", r"\1", s, flags=re.I)
    for pat, rep in YOU:
        s = re.sub(pat, rep, s)
    return re.sub(r"\s{2,}", " ", s).strip(" ;,")


def clean_list(a, names):
    return [clean_text(x, names) for x in a or [] if not DROP_ITEM.search(x)]


def clean_para(s, names):
    parts = re.split(r"(?<=[.;])\s+", s or "")
    return clean_text(" ".join(p for p in parts if not DROP_SENT.search(p)), names)


def share_home(h, names):
    h = json.loads(json.dumps(h))
    for k in ("mo", "src", "row", "rowN", "typ"):
        h.pop(k, None)
    h["hist"] = clean_list(h.get("hist"), names)
    h["pros"] = clean_list(h.get("pros"), names)
    h["cons"] = clean_list(h.get("cons"), names)
    h["whyT"] = clean_para(h.get("whyT"), names)
    h["why"] = clean_text(h.get("why") or "", names)
    for k in ("area", "st"):
        if h.get(k):
            h[k] = clean_text(h[k], names)
    for v in h.get("visits") or []:
        v.pop("who", None)
        v.pop("plan", None)
        v["liked"] = [clean_text(x, names) for x in v.get("liked") or []]
        v["bad"] = [clean_text(x, names) for x in v.get("bad") or []]
        v["d"] = clean_text(v.get("d", ""), names)
    if h.get("comp") and h["comp"].get("g"):
        pass
    return h


def check_share(html, data, oc):
    blob = json.dumps(data, ensure_ascii=False)
    bad = []
    for w in oc.get("forbid", []):
        pat = r"(?<![A-Za-z])" + re.escape(w) + r"(?![A-Za-z])"
        if re.search(pat, blob):
            bad.append(w)
    # the owner's settings as they would appear if the owner config leaked into the page
    for f in (str(oc["down"]), str(oc["budget"]), str(oc["rate"]), '"budget":', '"down":'):
        if f in html:
            bad.append(f)
    # figures private to one home (e.g. the offer on the house being bought)
    for h in data["homes"]:
        for k, figs in oc.get("homeFigures", {}).items():
            if h["a"].startswith(k):
                s = json.dumps(h, ensure_ascii=False)
                bad += [k + ": " + f for f in figs if f in s]
    if bad:
        raise SystemExit("build_map.py: STOP, private text left in the share page: " + ", ".join(sorted(set(bad))))
    left = sorted(set(re.findall(r"[^.;]{0,40}\byou(?:r)?\b[^.;]{0,30}", blob)))
    if left:
        print("build_map.py: note, second-person text kept in the share page (listing quotes?):", file=sys.stderr)
        for x in left[:8]:
            print("   ", x.strip(), file=sys.stderr)


# ---------- page assembly ----------
def js_json(v):
    return json.dumps(v, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


def page(cfg, data):
    t = read(os.path.join(SRC, "map", "app.html"))
    parts = {
        "/*LEAFLET_CSS*/": read(os.path.join(SRC, "vendor", "leaflet.css")),
        "/*BASE_CSS*/": read(os.path.join(SRC, "shared", "fonts.css")) + read(os.path.join(SRC, "shared", "base.css")),
        "/*APP_CSS*/": read(os.path.join(SRC, "map", "app.css")),
        "/*CFG*/": js_json(cfg),
        "/*DATA*/": js_json(data),
        "/*LEAFLET_JS*/": read(os.path.join(SRC, "vendor", "leaflet.js")),
        "/*APP_JS*/": read(os.path.join(SRC, "map", "app.js")),
    }
    for k, v in parts.items():
        if t.count(k) != 1:
            raise SystemExit("build_map.py: template needs exactly one " + k)
        t = t.replace(k, v)
    return t


def main():
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    src, out = sys.argv[1], sys.argv[2]
    d, asof = extract(read(src))
    if len(sys.argv) > 3 and sys.argv[3]:
        asof = sys.argv[3]
    oc = owner_cfg()
    names = [(p, r) for p, r in oc.get("replace", [])]
    add_compare(d)
    fix_visits(d)
    os.makedirs(out, exist_ok=True)

    def pages_for(view):
        return {k: {"href": v[view], "label": v["label"], "title": v["title"]} for k, v in PAGES.items()}

    def link_visits(homes, view):
        for h in homes:
            page = next((k for k in PAGES if h["a"].startswith(k)), None)
            for v in h.get("visits") or []:
                v["href"] = v["href"].replace("{page}", PAGES[page][view] if page else "")

    # owner
    od = json.loads(json.dumps(d))
    link_visits(od["homes"], "owner")
    ocfg = {"view": "owner", "asof": asof, "owner": {k: oc[k] for k in ("down", "budget", "stretchMax", "rate")},
            "pages": pages_for("owner"), "prefZips": PREF_ZIPS, "links": {"share": "./"}, "sheetLabel": "Sheet",
            "calc": {"downPct": 0.2, "rate": oc["rate"]}}
    owner_html = page(ocfg, od)
    # share
    sd = {"homes": [share_home(h, names) for h in d["homes"]], "roads": d.get("roads"), "red": d.get("red"), "zips": d.get("zips")}
    link_visits(sd["homes"], "share")
    scfg = {"view": "share", "asof": asof, "owner": None, "pages": pages_for("share"), "prefZips": [],
            "links": {"owner": "owner.html"}, "calc": {"downPct": 0.2, "rate": 0.0675}}
    share_html = page(scfg, sd)
    check_share(share_html, sd, oc)
    for name, html in (("share.html", share_html), ("owner.html", owner_html), ("satellite.html", owner_html)):
        open(os.path.join(out, name), "w", encoding="utf-8").write(html)
    print("build_map.py: wrote share.html (%d KB) and owner.html (%d KB), sheet data as of %s" % (
        len(share_html) // 1024, len(owner_html) // 1024, asof), file=sys.stderr)


if __name__ == "__main__":
    main()
