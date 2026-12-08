"""'How it compares' in every pop-up: this home against same-type homes sold nearby.

apply(t) takes a built map page (mkweb.py's output for the website, or the Claude page / the
satellite edition), reads tools/sold-sales.json and adds a 'cmp' entry to every home in
MAPDATA plus the code that draws it. Safe to run again on a page that already has it.
Command line (patches pages in place):  python3 tools/compare.py page.html [more.html ...]

The sales table holds only public sold-home data (ZIP, group, price, sq ft, lot, year built,
map point, sold date): no addresses and nothing about the homes on the map.

Time bands: 6, 12, 18 and 24 months back from the table's "asof" date. A band is offered
only when the table reaches back that far ("from"). The pop-up opens on 6 months.

Groups follow the home-search rules (by what the home physically is):
  det -> detached, no HOA; dethoa -> detached with an HOA; town/duet/towncondo -> townhouses;
  stacked -> condos. For each band: same ZIP if it has 8+ such sales, else within 1.5 miles,
  then 3 miles; a detached-with-HOA home with too few falls back to all detached houses.

Keep the table fresh (about monthly): add each ZIP's sales from Redfin's last 3 months with
tools/sold_update.py, which also drops sales older than 24 months."""
import json, math, os, re, statistics, sys
from datetime import date, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
BANDS = [6, 12, 18, 24]

CSS = """/*cmp:css:start*/
.pp .cmp-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;margin:14px 0 5px}
.pp .cmp-head h4{margin:0}
.pp .cmp-seg{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:2px;gap:2px;background:var(--bg)}
.pp .cmp-seg button{border:0;background:none;color:var(--muted);font:600 12px/1 var(--body);padding:6px 9px;border-radius:999px;cursor:pointer;font-variant-numeric:tabular-nums;min-height:26px}
.pp .cmp-seg button[aria-pressed="true"]{background:var(--ink);color:var(--bg)}
.pp .cmp-seg button:hover:not([aria-pressed="true"]){color:var(--ink)}
.pp .cmp-seg button:focus-visible{outline:2px solid var(--tB);outline-offset:1px}
.pp .cmp-sub{font-size:12.5px;color:var(--muted);margin:0 0 8px;line-height:1.4}
.pp .cmp-tr{font-size:12.5px;line-height:1.4;margin:-2px 0 8px;padding:6px 9px;border-radius:8px;background:color-mix(in srgb,var(--tC) 10%,var(--panel,var(--bg)));color:var(--ink)}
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
/*cmp:css:end*/"""

JS = r"""/*cmp:js:start*/
const CMPK={
  ppsf:{t:'Price per sq ft',f:v=>'$'+v.toLocaleString('en-US'),hi:'Costs more per sq ft than',lo:'Costs less per sq ft than',good:-1},
  ppl:{t:'Price per sq ft of lot',f:v=>'$'+v.toLocaleString('en-US'),hi:'Costs more per sq ft of land than',lo:'Costs less per sq ft of land than',good:-1},
  sq:{t:'Living space',f:v=>v.toLocaleString('en-US')+' sq ft',hi:'Bigger inside than',lo:'Smaller inside than',good:1},
  lot:{t:'Lot size',f:v=>v.toLocaleString('en-US')+' sq ft',hi:'Bigger lot than',lo:'Smaller lot than',good:1},
  yb:{t:'Year built',f:v=>String(v),hi:'Newer than',lo:'Older than',good:1}};
let CMPB='6';const CMPH=[];
function compBand(p,k,h){if(!p)return '';const r=Math.round(p.d),good=r<=5,v=r<=-5?(-r)+'% below comps':r<=5?'In line with comps ('+(r>0?'+':'')+r+'%)':r+'% above comps';
  return '<div class="pp-comp" style="--k:var(--'+(good?'good':'bad')+')"><b class="v">'+esc(v)+' <small style="font-weight:600;color:var(--muted)">· last '+k+' months</small></b>Comp value <span class="cv">'+esc(p.cv)+'</span> from '+p.n+' '+esc(p.g)+' sold '+esc(p.w)+' in the last '+k+' months, all within '+p.s+'% of its size (median $'+p.m.toLocaleString('en-US')+'/sq ft).'+(p.n<8?' A small group, so treat it as rough.':'')+(k!=='6'?' Older sales are at older prices, so the 6-month figure is the one to judge the asking price by.':'')+'</div>'}
function cmpPrice(h,k){if(k==='6'&&h.comp)return compBlock(h.comp,h).replace('</b>',' <small style="font-weight:600;color:var(--muted)">· last 6 months</small></b>');const c=h.cmp&&h.cmp.b&&h.cmp.b[k];return c&&c.pc?compBand(c.pc,k,h):(h.comp?compBlock(h.comp,h):'')}
function cmpInner(h){const C=h.cmp,B=C.b||{},keys=Object.keys(B).sort((a,b)=>a-b);
  const k=B[CMPB]?CMPB:(B['6']?'6':keys[0]),c=B[k];if(!c)return '';
  const seg=keys.length>1?'<span class="cmp-seg" role="group" aria-label="Sales from the last">'+keys.map(x=>'<button type="button" data-cmpb="'+x+'" aria-pressed="'+(x===k)+'">'+x+' mo</button>').join('')+'</span>':'';
  const rows=c.r.map(([kk,v,m,p,n])=>{const K=CMPK[kk];if(!K||p==null)return '';
    const mid=p>=40&&p<=60, up=p>60, share=up?p:100-p;
    const fav=mid?0:(up?1:-1)*K.good, col=fav>0?'var(--good)':fav<0?'var(--bad)':'var(--ink)';
    const s=mid?'About in the middle: close to the median.':(up?K.hi:K.lo)+(share>=100?' <b>all</b> of them.':' <b>'+share+'%</b> of them.');
    return '<li style="--c:'+col+'"><span class="k">'+esc(K.t)+'</span><span class="v">'+esc(K.f(v))+' <small>· median '+esc(K.f(m))+'</small></span>'+
      '<span class="bar" role="img" aria-label="'+esc(K.t)+': '+p+'th percentile"><span class="dot" style="left:'+Math.max(2,Math.min(98,p))+'%"></span></span>'+
      '<span class="s">'+s+(n<c.n?' ('+n+' sales had this figure.)':'')+'</span></li>'}).join('');
  const tr=c.tr?'<div class="cmp-tr">Older sales are at older prices. Within this group, the median price per sq ft was <b>$'+c.tr[0].toLocaleString('en-US')+'</b> for sales in the last 6 months and <b>$'+c.tr[1].toLocaleString('en-US')+'</b> for the older ones. Longer bands help most for size, lot and year built.</div>':'';
  return cmpPrice(h,k)+'<div class="cmp-head"><h4>How it compares</h4>'+seg+'</div><div class="cmp-sub">Against all '+c.n+' '+esc(c.g)+' sold '+esc(c.w)+' in the '+(k==='6'?'last 6 months':k+' months')+' to '+esc(C.asof||'')+(c.n<12?' (a small group, so treat it as rough)':'')+'. Lowest is on the left; the tick is the median.</div>'+tr+'<ul class="cmp">'+rows+'</ul>'}
function cmpBlock(h){if(!h.cmp||!h.cmp.b)return compBlock(h.comp,h);let i=CMPH.indexOf(h);if(i<0){CMPH.push(h);i=CMPH.length-1}return '<div class="cmpw" data-cmpi="'+i+'">'+cmpInner(h)+'</div>'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cmpb]');if(!b)return;const w=b.closest('.cmpw');if(!w)return;
  e.preventDefault();e.stopPropagation();CMPB=b.dataset.cmpb;w.innerHTML=cmpInner(CMPH[+w.dataset.cmpi]);const nb=w.querySelector('[data-cmpb="'+CMPB+'"]');if(nb)nb.focus({preventScroll:true})},true);
function likeSqft(h){const c=h.comp;if(!c||!c.cv||!h.sq)return '';const v=Math.round(parseFloat(String(c.cv).replace(/[^\d.]/g,''))/parseFloat(String(h.sq).replace(/[^\d.]/g,'')));return v?' They\'re all close to its size, and their median is $'+v.toLocaleString('en-US')+'/sq ft.':''}
function ppsfzTxt(z){return String(z).replace(/ZIP (\d{5}) median (\$[\d,]+)/,'the $2 median for all home types in ZIP $1')}
/*cmp:js:end*/"""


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
MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def load_sales():
    d = json.load(open(os.path.join(HERE, "sold-sales.json")))
    keys = d["cols"]
    rows = [dict(zip(keys, r)) for r in d["rows"]]
    for r in rows:
        r["d"] = date.fromisoformat(r["sold"])
    return rows, date.fromisoformat(d["asof"]), date.fromisoformat(d.get("from") or min(r["sold"] for r in d["rows"]))


def months_back(d, m):
    y, mo = d.year, d.month - m
    while mo <= 0:
        mo += 12; y -= 1
    return date(y, mo, min(d.day, 28))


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


def price_comps(h, sales, zipc):
    """The sheet's Price vs Comparables method, run on one band's sales: same group, within 25%
    of the home's size (40% if fewer than 5), same ZIP, then 1.5 and 3 miles; detached homes
    finally pool detached with and without an HOA. Comp value = median $/sq ft x its sq ft."""
    price, sq = num(h.get("price")), num(h.get("sq"))
    if not price or not sq:
        return None
    lat, lng = num(h.get("lat")), num(h.get("lng"))
    gs = GMAP.get(h.get("kind"), ["det"])
    sets = [gs] + ([["det", "dethoa"]] if h.get("kind") in ("det", "dethoa") and len(gs) == 1 else [])
    steps = [("zip", .25), ("zip", .40)] + ([(1.5, .40), (3.0, .40)] if lat is not None else [])
    best = None
    for groups in sets:
        for where, tol in steps:
            pool = [x for x in sales if x["group"] in groups and x["sqft"] and abs(x["sqft"] - sq) <= tol * sq
                    and (x["zip"] == zipc if where == "zip" else
                         (x["lat"] is not None and miles(lat, lng, x["lat"], x["lng"]) <= where))]
            w = "in ZIP " + zipc if where == "zip" else "within %s miles" % ("1.5" if where == 1.5 else "3")
            got = (pool, groups, w, tol)
            if len(pool) >= 5:
                best = got
                break
            if best is None or len(pool) > len(best[0]):
                best = got
        if best and len(best[0]) >= 5:
            break
    if not best or len(best[0]) < 3:
        return None
    pool, groups, w, tol = best
    m = med([x["price"] / x["sqft"] for x in pool])
    cv = m * sq
    return {"d": round((price / cv - 1) * 100, 1), "cv": "${:,.0f}".format(round(cv, -3)), "n": len(pool),
            "w": w, "s": int(tol * 100), "m": round(m),
            "g": GNAME["alldet"] if len(groups) == 2 else GNAME[groups[0]]}


def compare_band(h, sales, recent_cut):
    m = re.search(r"(\d{5})\s*$", h.get("a", ""))
    if not m:
        return None
    price, sq = num(h.get("price")), num(h.get("sq"))
    lot = num(re.sub(r"[^\d.]", "", h.get("lot") or "") or None)
    yb = num(h.get("yb"))
    got = pick(sales, h, m.group(1))
    if not got or not got[0]:
        return None
    pool, name, where = got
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
    out = {"g": name, "w": where, "n": len(pool), "r": rows}
    pc = price_comps(h, sales, m.group(1))
    if pc:
        out["pc"] = pc
    new = [x["price"] / x["sqft"] for x in pool if x["d"] >= recent_cut]
    old = [x["price"] / x["sqft"] for x in pool if x["d"] < recent_cut]
    if len(new) >= 5 and len(old) >= 5:
        out["tr"] = [round(med(new)), round(med(old))]
    return out


def compare(h, sales, asof, start):
    bands = {}
    recent_cut = months_back(asof, 6)
    for b in BANDS:
        cut = months_back(asof, b)
        if start > cut + timedelta(days=10):
            continue  # the table doesn't reach back this far
        c = compare_band(h, [x for x in sales if x["d"] >= cut], recent_cut)
        if c:
            if b == 6:
                c.pop("tr", None)
            bands[str(b)] = c
    return bands


def strip_old(t):
    t = re.sub(r"/\*cmp:js:start\*/.*?/\*cmp:js:end\*/\n?", "", t, flags=re.S)
    t = re.sub(r"/\*cmp:css:start\*/.*?/\*cmp:css:end\*/\n?", "", t, flags=re.S)
    # first version (before markers)
    t = re.sub(r"\n/\* how it compares \(cmp\) \*/.*?function ppsfzTxt\(z\)\{[^\n]*\n", "\n", t, flags=re.S)
    t = re.sub(r"\n?/\* how it compares \*/.*?\.pp \.cmp \.s b\{[^\n]*\n", "\n", t, flags=re.S)
    return t


def apply(t):
    sales, asof, start = load_sales()
    i = re.search(r"MAPDATA\s*=\s*", t).end()
    d, e = json.JSONDecoder().raw_decode(t[i:])
    when = "%s %d, %d" % (MON[asof.month - 1], asof.day, asof.year)
    n = 0
    for h in d["homes"]:
        b = compare(h, sales, asof, start)
        if b:
            h["cmp"] = {"asof": when, "b": b}; n += 1
        else:
            h.pop("cmp", None)
    t = t[:i] + json.dumps(d, separators=(",", ":"), ensure_ascii=False) + t[i + e:]
    t = strip_old(t)

    def rep(old, new):
        if t.count(new) >= 1 and t.count(old) == 0:
            return t  # already done
        if t.count(old) != 1:
            raise SystemExit("compare.py: expected 1 of %r, found %d" % (old[:60], t.count(old)))
        return t.replace(old, new)
    t = rep("(h.ppsfz?' ('+esc(h.ppsfz)+')':'')", "(h.ppsfz?' ('+esc(ppsfzTxt(h.ppsfz))+')':'')")
    t = rep("' in the last 6 months.</div>'}", "' in the last 6 months.'+(H?likeSqft(H):'')+'</div>'}")
    t = rep("function compBlock(c){if(!c)return '';", "function compBlock(c,H){if(!c)return '';")
    if "compBlock(h.comp,h)+cmpBlock(h)+" in t:
        t = t.replace("compBlock(h.comp,h)+cmpBlock(h)+", "cmpBlock(h)+", 1)
    elif not re.search(r"\bcmpBlock\(h\)\+", t):
        t = t.replace("compBlock(h.comp,h)+", "compBlock(h.comp)+", 1)
        t = rep("compBlock(h.comp)+", "cmpBlock(h)+")
    if t.count("function popupHtml(h){") != 1:
        raise SystemExit("compare.py: popupHtml not found once")
    # styles go in through script, so the page's own <style> blocks stay byte-for-byte as they were
    css = CSS.replace("/*cmp:css:start*/", "").replace("/*cmp:css:end*/", "").strip()
    inject = ("(function(){if(document.getElementById('cmp-css'))return;const s=document.createElement('style');"
              "s.id='cmp-css';s.textContent=" + json.dumps(css) + ";(document.head||document.documentElement).appendChild(s)})();\n")
    js = JS.replace("/*cmp:js:start*/", "/*cmp:js:start*/\n" + inject, 1)
    t = t.replace("function popupHtml(h){", js + "\nfunction popupHtml(h){", 1)
    print("compare.py: %d of %d homes compared; bands %s; sales %s to %s" % (
        n, len(d["homes"]), ",".join(str(b) for b in BANDS if start <= months_back(asof, b) + timedelta(days=10)),
        start.isoformat(), asof.isoformat()), file=sys.stderr)
    return t


if __name__ == "__main__":
    for p in sys.argv[1:]:
        s = open(p, encoding="utf-8").read()
        if "window.HHCFG" in s:
            print("compare.py: %s was built by build_map.py, which already includes How it compares; nothing to do" % p, file=sys.stderr)
            continue
        open(p, "w", encoding="utf-8").write(apply(s))
        print("patched", p, file=sys.stderr)
