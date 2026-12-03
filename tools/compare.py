"""'How it compares' in every pop-up: this home against same-type homes sold nearby.

apply(t) takes the built web page (mkweb.py's output), reads tools/sold-sales.json and adds
a 'cmp' entry to every home in MAPDATA plus the code that draws it. The sales table holds
only public sold-home data (no addresses, nothing about the homes on the map).

Groups follow the home-search rules (by what the home physically is):
  det -> detached, no HOA; dethoa -> detached with an HOA; town/duet/towncondo -> townhouses;
  stacked -> condos. Same ZIP if it has 8+ such sales, else within 1.5 miles, then 3 miles;
  a detached-with-HOA home with too few falls back to all detached houses.
Refresh sold-sales.json about monthly (Redfin sold CSVs per ZIP, last 6 months)."""
import json, math, os, re, statistics
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
CSS = """
/* how it compares */
.pp .cmp-sub{font-size:12.5px;color:var(--muted);margin:-2px 0 8px;line-height:1.4}
.pp .cmp{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.pp .cmp li{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:baseline}
.pp .cmp .k{font-size:13px;font-weight:600;color:var(--ink)}
.pp .cmp .v{font-size:13px;font-variant-numeric:tabular-nums;color:var(--ink);text-align:right;white-space:nowrap}
.pp .cmp .v small{color:var(--muted);font-weight:400}
.pp .cmp .bar{grid-column:1/-1;position:relative;height:6px;border-radius:3px;background:var(--line);margin:4px 0 2px}
.pp .cmp .bar::after{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:1.5px;margin-left:-.75px;background:var(--muted);opacity:.7}
.pp .cmp .dot{position:absolute;top:50%;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:var(--c,var(--ink));box-shadow:0 0 0 2px var(--bg);z-index:1}
.pp .cmp .s{grid-column:1/-1;font-size:12.5px;line-height:1.35;color:var(--muted)}
.pp .cmp .s b{color:var(--c,var(--ink));font-weight:600}
"""

JS = r"""
/* how it compares (cmp) */
const CMPK={
  ppsf:{t:'Price per sq ft',f:v=>'$'+v.toLocaleString('en-US'),hi:'Costs more per sq ft than',lo:'Costs less per sq ft than',good:-1},
  ppl:{t:'Price per sq ft of lot',f:v=>'$'+v.toLocaleString('en-US'),hi:'Costs more per sq ft of land than',lo:'Costs less per sq ft of land than',good:-1},
  sq:{t:'Living space',f:v=>v.toLocaleString('en-US')+' sq ft',hi:'Bigger inside than',lo:'Smaller inside than',good:1},
  lot:{t:'Lot size',f:v=>v.toLocaleString('en-US')+' sq ft',hi:'Bigger lot than',lo:'Smaller lot than',good:1},
  yb:{t:'Year built',f:v=>String(v),hi:'Newer than',lo:'Older than',good:1}};
function cmpBlock(h){const c=h.cmp;if(!c||!c.r||!c.r.length)return '';
  const rows=c.r.map(([k,v,m,p,n])=>{const K=CMPK[k];if(!K||p==null)return '';
    const mid=p>=40&&p<=60, up=p>60, share=up?p:100-p;
    const fav=mid?0:(up?1:-1)*K.good, col=fav>0?'var(--good)':fav<0?'var(--bad)':'var(--ink)';
    const s=mid?'About in the middle: close to the median.':(up?K.hi:K.lo)+' <b>'+share+'%</b> of them.';
    return '<li style="--c:'+col+'"><span class="k">'+esc(K.t)+'</span><span class="v">'+esc(K.f(v))+' <small>· median '+esc(K.f(m))+'</small></span>'+
      '<span class="bar" role="img" aria-label="'+esc(K.t)+': '+p+'th percentile"><span class="dot" style="left:'+Math.max(2,Math.min(98,p))+'%"></span></span>'+
      '<span class="s">'+s+(n<c.n?' ('+n+' sales had this figure.)':'')+'</span></li>'}).join('');
  return '<h4>How it compares</h4><div class="cmp-sub">Against all '+c.n+' '+esc(c.g)+' sold '+esc(c.w)+' in the last 6 months'+(c.n<12?' (a small group, so treat it as rough)':'')+'. Lowest is on the left; the tick is the median.</div><ul class="cmp">'+rows+'</ul>'}
function likeSqft(h){const c=h.comp;if(!c||!c.cv||!h.sq)return '';const v=Math.round(parseFloat(String(c.cv).replace(/[^\d.]/g,''))/parseFloat(String(h.sq).replace(/[^\d.]/g,'')));return v?' They\'re all close to its size, and their median is $'+v.toLocaleString('en-US')+'/sq ft.':''}
function ppsfzTxt(z){return String(z).replace(/ZIP (\d{5}) median (\$[\d,]+)/,'the $2 median for all home types in ZIP $1')}
"""


def num(x):
    try:
        return float(str(x).replace(",", "").replace("$", "").strip())
    except Exception:
        return None


def miles(a, b, c, d):
    r = math.pi / 180
    x = math.sin((c - a) * r / 2) ** 2 + math.cos(a * r) * math.cos(c * r) * math.sin((d - b) * r / 2) ** 2
    return 2 * 3958.8 * math.asin(math.sqrt(x))


GMAP = {"det": ["det"], "dethoa": ["dethoa"], "town": ["town"], "duet": ["town"], "towncondo": ["town"], "stacked": ["condo"]}
GNAME = {"det": "detached houses with no HOA", "dethoa": "detached houses with an HOA", "town": "townhouses",
         "condo": "condos", "alldet": "detached houses"}


def load_sales():
    d = json.load(open(os.path.join(HERE, "sold-sales.json")))
    keys = d["cols"]
    return [dict(zip(keys, r)) for r in d["rows"]], d.get("asof", "")


def pick(sales, h, zipc):
    gs = GMAP.get(h.get("kind"), ["det"])
    lat, lng = num(h.get("lat")), num(h.get("lng"))
    tries = [("zip", gs)] + ([(1.5, gs), (3.0, gs)] if lat is not None else [])
    if h.get("kind") == "dethoa":
        both = ["det", "dethoa"]
        tries += [("zip", both)] + ([(1.5, both), (3.0, both)] if lat is not None else [])
    best = None
    for where, groups in tries:
        if where == "zip":
            pool = [x for x in sales if x["zip"] == zipc and x["group"] in groups]
            w = "in ZIP " + zipc
        else:
            pool = [x for x in sales if x["group"] in groups and x["lat"] is not None
                    and miles(lat, lng, x["lat"], x["lng"]) <= where]
            w = "within %s miles" % ("1.5" if where == 1.5 else "3")
        name = GNAME["alldet"] if len(groups) == 2 else GNAME[groups[0]]
        if len(pool) >= 8:
            return pool, name, w
        if best is None or len(pool) > len(best[0]):
            best = (pool, name, w)
    return best


def pct(vals, v):
    vals = [x for x in vals if x is not None]
    if not vals or v is None:
        return None
    below = sum(1 for x in vals if x < v) + 0.5 * sum(1 for x in vals if x == v)
    return round(100 * below / len(vals))


def med(vals):
    vals = [x for x in vals if x is not None]
    return statistics.median(vals) if vals else 0


def compare(h, sales):
    m = re.search(r"(\d{5})\s*$", h.get("a", ""))
    if not m:
        return None
    price, sq = num(h.get("price")), num(h.get("sq"))
    lot = num(re.sub(r"[^\d.]", "", h.get("lot") or "") or None)
    yb = num(h.get("yb"))
    pool, name, where = pick(sales, h, m.group(1))
    if not pool:
        return None
    det = h.get("kind") in ("det", "dethoa")
    ppsf = [x["price"] / x["sqft"] for x in pool]
    ppl = [x["price"] / x["lot"] if x["lot"] else None for x in pool]
    rows = []
    if price and sq:
        rows.append(["ppsf", round(price / sq), round(med(ppsf)), pct(ppsf, price / sq), len(ppsf)])
    if det and price and lot and lot > 500:
        rows.append(["ppl", round(price / lot), round(med(ppl)), pct(ppl, price / lot), len([x for x in ppl if x])])
    if sq:
        sv = [x["sqft"] for x in pool]
        rows.append(["sq", round(sq), round(med(sv)), pct(sv, sq), len(sv)])
    if det and lot and lot > 500:
        lv = [x["lot"] for x in pool]
        rows.append(["lot", round(lot), round(med(lv)), pct(lv, lot), len([x for x in lv if x])])
    if yb:
        yv = [x["year_built"] for x in pool]
        rows.append(["yb", int(yb), int(med(yv)), pct(yv, yb), len([x for x in yv if x])])
    return {"g": name, "w": where, "n": len(pool), "r": rows}


def apply(t):
    sales, asof = load_sales()
    i = re.search(r"MAPDATA\s*=\s*", t).end()
    d, e = json.JSONDecoder().raw_decode(t[i:])
    n = 0
    for h in d["homes"]:
        c = compare(h, sales)
        if c:
            h["cmp"] = c; n += 1
    t = t[:i] + json.dumps(d, separators=(",", ":"), ensure_ascii=False) + t[i + e:]

    def rep(old, new):
        if t.count(old) != 1:
            raise SystemExit("compare.py: expected 1 of %r, found %d" % (old[:60], t.count(old)))
        return t.replace(old, new)
    y, mo, dd = (asof or "2026-12-02").split("-")
    when = "%s %d, %s" % (["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][int(mo) - 1], int(dd), y)
    js = JS.replace("' in the last 6 months'+(c.n<12", "' in the 6 months to " + when + "'+(c.n<12")
    t = rep("function popupHtml(h){", js.strip() + "\nfunction popupHtml(h){")
    t = rep("(h.ppsfz?' ('+esc(h.ppsfz)+')':'')", "(h.ppsfz?' ('+esc(ppsfzTxt(h.ppsfz))+')':'')")
    t = rep("' in the last 6 months.</div>'}", "' in the last 6 months.'+(H?likeSqft(H):'')+'</div>'}")
    t = rep("function compBlock(c){if(!c)return '';", "function compBlock(c,H){if(!c)return '';")
    t = rep("compBlock(h.comp)+", "compBlock(h.comp,h)+cmpBlock(h)+")
    k = t.index("</style>")  # the page's main stylesheet comes first
    t = t[:k] + CSS.strip("\n") + "\n" + t[k:]
    print("compare.py: %d of %d homes compared (sales data as of %s)" % (n, len(d["homes"]), asof))
    return t
