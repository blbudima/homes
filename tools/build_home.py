"""Build a home's report-and-visits page (today: 1255 Briarberry Ct) in the new design.

    HH_OWNER_PASSWORD=... python3 tools/build_home.py briarberry <out-dir>

Reads the page's full source from tools/pages/<name>.src.enc (locked with the owner password),
then writes two UNLOCKED pages into <out-dir> (keep it outside the repo):
  <name>.share.html - for friends: no family names, no insurer or agent names, no offer plan
  <name>.owner.html - everything
deploy.sh locks them as <name>.html (share password) and <name>-owner.html (owner password).

What it changes on top of the source: the shared look and light/dark toggle, a new header with
the home's key facts and sticky tabs, an Overview tab, sharp pan-and-zoom maps (no blur when
zoomed), and live satellite tiles on the liquefaction map. To change the content itself, decrypt the
source (node tools/private.js decrypt tools/pages/<name>.src.enc > /tmp/x.html), edit it, and
encrypt it back (node tools/private.js encrypt /tmp/x.html tools/pages/<name>.src.enc)."""
import json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "src")

SVG = {
    "map": '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    "ext": '<path d="M14 4.5h5.5V10M19.5 4.5 11 13"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
    "nav": '<path d="M3.5 11.2 20 4l-7.2 16.5-2-7.3z"/>',
    "home": '<path d="M4 10.5 12 4l8 6.5V20H4z"/>',
    "doc": '<path d="M7 3.5h7l4 4V20.5H7z"/><path d="M14 3.5v4h4M9.5 12h6M9.5 15.5h6"/>',
    "play": '<path d="M7 4.5v15l12-7.5z"/>',
    "wave": '<path d="M3 12h2l2-6 3 12 3-9 2 6 2-3h4"/>',
    "check": '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M8.8 12.8l2.3 2.3 4.2-4.6"/>',
    "moon": '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    "shield": '<path d="M12 3.5 19 6v5.5c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6z"/>',
    "ok": '<path d="M5 12.5 10 17l9-10"/>',
    "tag": '<path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1L21 11.9a1.4 1.4 0 0 1 0 2L13.9 21a1.4 1.4 0 0 1-2 0z"/><circle cx="8.2" cy="8.2" r="1.6"/>',
    "key": '<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8 20 3M17 6l2.5 2.5M14.5 8.5 16.5 10.5"/>',
    "wrench": '<path d="M14.7 6.3a4 4 0 0 0-5.3 5.3L3.5 17.5a2.1 2.1 0 0 0 3 3l5.9-5.9a4 4 0 0 0 5.3-5.3l-2.5 2.5-2.6-.4-.4-2.6z"/>',
    "fence": '<path d="M5 21V7l2-3 2 3v14M15 21V7l2-3 2 3v14M3 10h18M3 16h18"/>',
    "pin": '<path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    "warn": '<path d="M12 8v5M12 16.5v.5"/><path d="M10.3 4.3 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z"/>',
}


def svg(n):
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + SVG[n] + "</svg>"


HOMES = {
    "briarberry": {
        "addr": "1255 Briarberry Ct", "where": "San Jose 95131 · Berryessa, North-East San Jose",
        "listing": "https://www.redfin.com/CA/San-Jose/1255-Briarberry-Ct-95131/home/1103706",
        "lat": 37.378918, "lng": -121.8785429,
        "status": ("Under contract", "Offer accepted Dec 6 · appraised at the contract price, as is (Dec 16) · loan cleared to close (Dec 17) · walkthrough done Dec 22, a few fixes to go · closing Dec 31 · listed at $1,299,888"),
        "facts": [("3", "Beds"), ("2", "Baths"), ("1,310", "Sq ft, measured"), ("6,600", "Lot sq ft"), ("1985", "Built"), ("$0", "HOA")],
        "tabs": [("overview", "Overview", "home"), ("report", "Inspection", "doc"), ("visit", "Dec 2 visit", "play"),
                 ("dec3", "Dec 3 visit", "wave"), ("dec4", "Dec 4 night", "moon"), ("dec22", "Dec 22 walkthrough", "check"), ("ins", "Insurance and ground", "shield"),
                 ("appraisal", "Appraisal", "tag"), ("fixit", "Fix-it plan", "wrench"), ("lot", "Lot and history", "fence"),
                 ("area", "Neighborhood", "pin"), ("closing", "Closing", "key", "own")],
        # map frame fit (svg = a * mercator + b), worked out from the liquefaction map's freeway lines
        "lqfit": [101605.5866, -101128.7588, 216473.0566, 71448.5675],
        # the cover photo: the appraiser's front view, taken from the page's own appraisal gallery
        "photo_id": "i-004", "photo_cap": "From the cul-de-sac, Dec 9 (appraisal photo)", "photo_blur": [(300, 472, 356, 506)],
    }
}


def overview(h, view="owner"):
    find = [
        ("b", "warn", "Dec 22 walkthrough: three things to fix before closing",
         "The kitchen sink leaks at the new disposal, a bedroom window won't lock and the window screens are off. The seller has agreed to fix the leak. The trampoline is gone.", "dec22"),
        ("w", "warn", "Inspection: <span id=\"ovFlags\">several items</span> flagged",
         "Mostly age and wear: two Federal Pacific electric panels, a 1984 furnace, a 2010 water heater and no AC. Budget about $25,000–45,000 for those.", "report"),
        ("w", "warn", "Found on the Dec 2 walk-through",
         "Mold under the kitchen sink, a dead garbage disposal (since replaced), water damage under the hall-bath vanity and some rotted fascia. Roughly $2,000–5,500 to fix.", "visit"),
        ("g", "ok", "BART noise: quieter than feared",
         "On Dec 3, trains peaked at 46–48 dB in the primary bedroom, about as loud as a fan. At night on Dec 4 a train read 39–46 dB on the floor, for 10–15 seconds.", "dec3"),
        ("g", "ok", "No vibration to feel, and Lundy Ave didn't stand out",
         "The vibration app read 0.00 through every train and a cup of water stayed still. No car noise from Lundy Ave, about 162 ft away, stood out on a Friday evening.", "dec4"),
        ("w", "warn", "Ground: moderate liquefaction risk",
         "The house sits inside the state's liquefaction zone. Earthquake damage needs its own policy.", "ins"),
        ("g", "ok", "Insured from closing day",
         "The policy was bound Dec 13 after the trampoline came out. It covers fire, including wildfire; the panels and the old furnace didn't block it.", "ins"),
        ("g", "ok", "Appraised at the contract price, as is",
         "No repairs required. Measured 1,310 sq ft (records say 1,215) and graded Q4 / C3. The rail line cost about $20,000 against quiet-street sales.", "appraisal"),
    ]
    tl = [
        ("done", "Jul 15, 2026", "Home inspection", "The seller's inspector photographs every room and system.", "report"),
        ("done", "Jul 21", "Listed at $1,375,333", "Cut to $1,299,888 on Aug 26, then relisted Oct 7.", None),
        ("done", "Dec 2", "Walk-through with family", "A room-by-room video with 29 chapters and a map of where we were.", "visit"),
        ("done", "Dec 3", "BART noise and the sinks", "A sound meter in the bedroom while trains passed, and a look under both sinks.", "dec3"),
        ("done", "Dec 4", "The night check", "Trains after dark, vibration, and Lundy Ave traffic.", "dec4"),
        ("done", "Dec 6", "Insurance quote, and the offer accepted", "What the policy covers, and how shaky the ground is.", "ins"),
        ("done", "Dec 7", "Deposit in escrow, loan rate locked", "The good-faith deposit reached escrow and the loan's interest rate was locked.", None),
        ("done", "Dec 8", "Loan papers signed, appraisal ordered", "The lender's disclosures were signed and the appraisal was paid for and scheduled.", None),
        ("done", "Dec 9", "Appraisal visit", "An independent appraiser measured and photographed the house for the lender.", "appraisal"),
        ("done", "Dec 10–13", "Trampoline out, insurance bound", "The seller removed the backyard trampoline; the policy was bound on Dec 13.", "ins"),
        ("done", "Dec 16", "Appraisal report", "Value at the contract price, as is. Sketch, grades, comps and market charts are on the Appraisal tab.", "appraisal"),
        ("done", "Dec 17", "Loan cleared to close", "Underwriting signed off; only the closing step is left.", None),
        ("done", "Dec 22", "Final walkthrough", "The trampoline is gone. The sink leak, one window lock and the screens still need fixing.", "dec22"),
        ("next", "About Dec 23–24", "Closing Disclosure", "The final loan numbers, at least three business days before signing.", None),
        ("next", "About Dec 28", "One last look", "Check that the leak, the window and the screens are fixed before signing.", "dec22"),
        ("next", "Dec 28–30", "Signing", "Loan papers signed with escrow.", None),
        ("next", "Dec 31", "Closing", "Escrow is set to close; keys when the deed records.", "closing"),
    ]
    cards = [("report", "doc", "Inspection report", "Every photo from the report, with what the inspector wrote. <span id=\"ovPhotos\"></span> photos."),
             ("visit", "play", "Dec 2 visit", "The walk-through video, chapter by chapter, on a plan of the house."),
             ("dec3", "wave", "Dec 3 visit", "BART noise measured inside, second by second."),
             ("dec4", "moon", "Dec 4 night", "Night trains, vibration, Lundy Ave, and the national noise map."),
             ("dec22", "check", "Dec 22 walkthrough", "What's fixed, what isn't, and photos of the sink leak and the window."),
             ("ins", "shield", "Insurance and ground", "What the policy covers and won't, and the liquefaction map."),
             ("appraisal", "tag", "Appraisal", "The value, the measured floor plan, the four comps, the market charts and every photo from the report."),
             ("fixit", "wrench", "Fix-it plan", "What to fix first, in what order, and roughly what it costs."),
             ("lot", "fence", "Lot and history", "The zero-lot wall, the yard and fruit trees, 41 years of sales and permits, and why it sat 138 days."),
             ("area", "pin", "Neighborhood", "The three schools, everyday drive times, the commute to Palo Alto and the street."),
             ("closing", "key", "Closing", "Dates to keys, cash to close, the loan, a move-in checklist and who to call.")]
    if view != "owner":
        cards = [c for c in cards if c[0] != "closing"]
        tl = [(c, d, tt, p, None if go == "closing" else go) for c, d, tt, p, go in tl]
    x = ['<div id="tab-overview" class="tabp" role="tabpanel" aria-labelledby="tb-overview"><div class="ov"><div class="wrap">']
    x.append('<p class="ov-lead">Everything we learned about this house before buying it: the inspection report, three visits '
             '(one at night) and the final walkthrough, a BART noise study, the insurance, the earthquake ground map, the lender\'s appraisal, a fix-it plan and the neighborhood. Start here, then open any section.</p>')
    x.append('<div class="ov-grid"><div><h2>Findings at a glance</h2><ul class="ov-find">')
    for cls, ic, t, d, go in find:
        x.append('<li class="%s"><span class="dot">%s</span><div><b>%s</b><span>%s</span></div><a href="#%s" data-go="%s">Details</a></li>' % (cls, svg(ic), t, d, go, go))
    x.append('</ul></div><div><h2>Timeline</h2><ol class="ov-tl">')
    for cls, d, t, p, go in tl:
        link = ' <a href="#%s" data-go="%s">Open</a>' % (go, go) if go else ""
        x.append('<li class="%s"><time>%s</time><b>%s</b><p>%s%s</p></li>' % (cls, d, t, p, link))
    x.append('</ol></div></div><div class="ov-cards">')
    for go, ic, t, p in cards:
        x.append('<a class="ov-card" href="#%s" data-go="%s"><span class="k">%s%s</span><p>%s</p><span class="go">Open</span></a>' % (go, go, svg(ic), t, p))
    x.append('</div><p class="ov-note">Sound levels come from a phone sound-meter app, so treat them as rough. Costs are rough ranges, not quotes.</p></div></div></div>')
    return "".join(x)


def header(h, view):
    gmap = "https://www.google.com/maps/dir/?api=1&destination=%s,%s" % (h["lat"], h["lng"])
    top = ('<header class="hp-top"><div class="in"><a class="hp-back" href="./%s"><span class="mk">%s</span>'
           '<span>Home Hunt<small>Back to the map</small></span></a><div class="hp-sp"></div>%s'
           '<a class="hp-btn ghost" href="%s" target="_blank" rel="noopener">%s<span class="lbl">Directions</span></a>'
           '<a class="hp-btn ghost" href="%s" target="_blank" rel="noopener">%s<span class="lbl">Listing</span></a>'
           '<button type="button" class="hp-btn icon ghost" id="hpTheme"></button></div></header>') % (
        "owner.html" if view == "owner" else "", svg("map"),
        '<span class="hp-view lbl">Owner view</span>' if view == "owner" else "", gmap, svg("nav"), h["listing"], svg("ext"))
    st = h["status"]
    photo = ""
    if h.get("photo"):
        photo = '<figure class="hp-photo"><img src="%s" alt="%s" width="1125" height="844" decoding="async"><figcaption>%s</figcaption></figure>' % (
            h["photo"], h["photo_cap"], h["photo_cap"])
    hero = ('<section class="hp-hero"><div class="wrap"><div class="txt"><p class="hp-kicker">%s</p><h1>%s</h1>'
            '<ul class="hp-status"><li class="hp-pill">%s</li>%s</ul><ul class="hp-facts">%s</ul></div>%s</div></section>') % (
        h["where"].replace(" · ", ", "), h["addr"], st[0], "".join("<li>%s</li>" % (s[:1].upper() + s[1:]) for s in st[1].split(" · ")),
        "".join("<li><b>%s</b><span>%s</span></li>" % f for f in h["facts"]), photo)
    tabs = "".join('<button role="tab" id="tb-%s" aria-controls="tab-%s" aria-selected="%s" data-t="%s">%s%s</button>' % (
        tb[0], tb[0], "true" if i == 0 else "false", tb[0], svg(tb[2]), tb[1]) for i, tb in enumerate(h["tabs"]) if view == "owner" or len(tb) < 4)
    arr = lambda d, lab, path: '<button type="button" class="hp-tarr %s" aria-label="%s" tabindex="-1" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="%s"/></svg></button>' % (d, lab, path)
    nav = ('<nav class="hp-nav" aria-label="Sections of this page"><div class="hp-tabsw">%s<div class="cb-tabs" role="tablist">%s</div>%s</div></nav>'
           % (arr("l", "Show earlier sections", "M15 5l-7 7 7 7"), tabs, arr("r", "Show more sections", "M9 5l7 7-7 7")))
    return top + hero + nav


def cover(uri, boxes):
    """The cover photo, with boxes blurred (a neighbor's licence plate). No Pillow, no photo:
    the hero then shows text only rather than an unblurred plate."""
    if not boxes:
        return uri
    try:
        import base64, io
        from PIL import Image, ImageFilter
    except ImportError:
        print("build_home.py: Pillow missing, so no cover photo (pip install pillow)", file=sys.stderr)
        return ""
    im = Image.open(io.BytesIO(base64.b64decode(uri.split(",", 1)[1]))).convert("RGB")
    for b in boxes:
        im.paste(im.crop(b).filter(ImageFilter.GaussianBlur(9)), b[:2])
    out = io.BytesIO()
    im.save(out, "JPEG", quality=86, progressive=True)
    return "data:image/jpeg;base64," + base64.b64encode(out.getvalue()).decode()


def rep(t, old, new, n=1):
    c = t.count(old)
    if c != n:
        raise SystemExit("build_home.py: expected %d of %r, found %d" % (n, old[:70], c))
    return t.replace(old, new)


def transform(t, name, view):
    h = HOMES[name]
    # fonts: the shared embedded fonts (src/shared/fonts.css), no web font links
    t = re.sub(r'<link rel="preconnect" href="https://fonts\.googleapis\.com">\s*', "", t)
    t = re.sub(r'<link href="https://fonts\.googleapis\.com/css2\?[^"]*" rel="stylesheet">\s*', "", t)
    for f in ("Archivo,Inter,system-ui,sans-serif", "Inter,system-ui,sans-serif", "Archivo,Inter,sans-serif", "Archivo,sans-serif", "Inter,sans-serif"):
        t = t.replace(f, "var(--f)")
    # theme before first paint, shared with the map
    t = rep(t, "</head>", "<script>try{var m=localStorage.getItem('hh-theme');if(m==='light'||m==='dark')document.documentElement.setAttribute('data-theme',m)}catch(e){}</script>"
            '<meta name="theme-color" content="#f9f5ec" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#171512" media="(prefers-color-scheme: dark)"></head>')
    t = re.sub(r"<title>[^<]*</title>", "<title>%s</title>" % h["addr"], t, count=1)
    # header and tabs
    i = t.find("<style>\n.cb-head")
    j = t.find('<div id="tab-report"')
    if i < 0 or j < i:
        raise SystemExit("build_home.py: old header not found")
    m = re.search(r'data-ph="%s"[^>]*><img src="(data:image/jpeg;base64,[A-Za-z0-9+/=]+)"' % h.get("photo_id", "-"), t)
    h = dict(h, photo=cover(m.group(1), h.get("photo_blur", [])) if m else "")
    t = t[:i] + header(h, view) + overview(h, view) + t[j:]
    t = rep(t, "if(!ids.includes(t))t='report'", "if(!ids.includes(t))t='overview'")
    t = rep(t, "(location.hash||'#report')", "(location.hash||'#overview')")
    # sharp pan and zoom: keep the layer as a live GPU layer only while it moves
    t = rep(t, ".pz-layer{transform-origin:0 0;will-change:transform}", ".pz-layer{transform-origin:0 0}\n.pz-live .pz-layer{will-change:transform}")
    t = rep(t, "function apply(){clamp();layer.style.transform=",
            "function apply(){clamp();frame.classList.add('pz-live');clearTimeout(frame._pzT);frame._pzT=setTimeout(()=>frame.classList.remove('pz-live'),200);layer.style.transform=")
    t = rep(t, "opt.onchange&&opt.onchange(s)}", "opt.onchange&&opt.onchange(s,tx,ty)}")
    t = rep(t, "PZ(document.getElementById('lqMap'),document.getElementById('lqLayer'),{max:5});",
            "window.LQFIT=%s;PZ(document.getElementById('lqMap'),document.getElementById('lqLayer'),{max:8,onchange:(s,x,y)=>window.lqTiles&&window.lqTiles(s,x,y)});" % json.dumps(h["lqfit"]))
    # visit videos: let the shell's on-screen chapter titles and captions read each player's chapters,
    # quotes and notes, and its time across the video's parts
    t = rep(t, "const urls={};let cur=-1;",
            "const urls={};let cur=-1;(window.HHV=window.HHV||[]).push({v,ch:CH,parts:PARTS,now:()=>cur<0?0:PARTS[cur].start+v.currentTime,"
            "q:()=>{try{return Q}catch(e){return null}},f:()=>{try{return F}catch(e){return null}}});", 3)
    # shared tokens and the shell's styles and script, after the page's own
    base = open(os.path.join(SRC, "shared", "base.css"), encoding="utf-8").read()
    tokens = open(os.path.join(SRC, "shared", "fonts.css"), encoding="utf-8").read() + base[:base.index("*,*::before")]
    css = open(os.path.join(SRC, "home", "home.css"), encoding="utf-8").read()
    js = open(os.path.join(SRC, "home", "home.js"), encoding="utf-8").read()
    k = t.rfind("</body>")
    t = t[:k] + "<style>" + tokens + css + "</style><script>" + js + "</script>" + t[k:]
    return t


def check(t, words):
    plain = re.sub(r"data:[a-z/+.-]+;base64,[A-Za-z0-9+/=]+", "", t)
    bad = [w for w in words if re.search(r"(?<![A-Za-z])" + re.escape(w) + r"(?![A-Za-z])", plain)]
    if bad:
        raise SystemExit("build_home.py: STOP, private text left in the share page: " + ", ".join(bad))


def main():
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    name, out = sys.argv[1], sys.argv[2]
    if not os.environ.get("HH_OWNER_PASSWORD"):
        raise SystemExit("build_home.py: set HH_OWNER_PASSWORD")
    run = lambda *a: subprocess.run(["node", os.path.join(HERE, "private.js"), "decrypt"] + list(a), capture_output=True)
    r = run(os.path.join(HERE, "pages", name + ".src.enc"))
    if r.returncode:
        raise SystemExit("build_home.py: " + r.stderr.decode().strip())
    src = r.stdout.decode("utf-8")
    oc = json.loads(run(os.path.join(HERE, "owner.enc")).stdout)
    os.makedirs(out, exist_ok=True)
    owner = transform(src, name, "owner")
    share = src
    for pat, new in oc.get("pageEdits", {}).get(name, []) + [tuple(x) for x in oc.get("replace", [])]:
        share = re.sub(pat, new, share, flags=re.S)
    share = transform(share, name, "share")
    check(share, oc.get("pageForbid", []))
    open(os.path.join(out, name + ".owner.html"), "w", encoding="utf-8").write(owner)
    open(os.path.join(out, name + ".share.html"), "w", encoding="utf-8").write(share)
    print("build_home.py: wrote %s.share.html (%d KB) and %s.owner.html (%d KB)" % (name, len(share) // 1024, name, len(owner) // 1024), file=sys.stderr)


if __name__ == "__main__":
    main()
