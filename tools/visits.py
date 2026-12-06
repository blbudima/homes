"""Links to each toured home's locked page (its Visit tab), added to the map's pop-ups.
The home's header button comes from GALLERIES in mkweb.py; both open the same page,
which has a tab for the inspection report photos and one for each visit (video and notes).
Only addresses, file names and labels live here; the notes and video stay inside the locked page
and its encrypted video files (media/<name>/part*.bin)."""

VISITS = [('1255 Briarberry Ct', 'briarberry.html#dec4')]  # opens the newest visit; the page has a tab for each

VIS_CSS = ('.pp-links a.pp-vis{background:var(--ink);color:var(--bg)!important;border-color:var(--ink);padding:4px 10px;border-radius:999px}'
           '.pp-visbig{display:flex;align-items:center;justify-content:center;min-height:44px;margin:12px 0 2px;padding:6px 14px;border-radius:12px;background:var(--ink);color:var(--bg)!important;font-weight:700;font-size:14px;text-align:center;text-decoration:none}\n')


def apply(t):
    """Add the visit links to an already-built web page (the output of mkweb.py)."""
    def rep(old, new):
        if t.count(old) != 1:
            raise SystemExit('visits.py: expected 1 of %r, found %d' % (old[:60], t.count(old)))
        return t.replace(old, new)
    js = ('const VIS={' + ','.join('"%s":"%s"' % (a, p) for a, p in VISITS) + '}'
          ';function visFor(h){const a=String(h.a||"");for(const k in VIS)if(a.startsWith(k))return VIS[k];return null}\n')
    t = rep('function popupHtml(h){', js + 'function popupHtml(h){')
    t = rep("""'<div class="pp-links">'+""",
            """'<div class="pp-links">'+(visFor(h)?'<a class="pp-vis" href="'+visFor(h)+'">▶ Visit videos</a>':'')+""")
    t = rep("prosCons(h)+", "(visFor(h)?'<a class=\"pp-visbig\" href=\"'+visFor(h)+'\">▶ Watch your visit videos: the Dec 4 night check, the Dec 3 BART test and the Dec 2 walk-through</a>':'')+prosCons(h)+")
    i = t.find('</style>')
    t = t[:i] + VIS_CSS + t[i:]
    return t
