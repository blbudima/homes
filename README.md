# Home Hunt Map

A private, password-protected map of the homes we looked at in the South Bay, with a page of notes for the house we bought.
Every page is encrypted (StatiCrypt, AES-256), so this repo only holds scrambled data.

## Pages

| Page | Who it's for | Password |
| --- | --- | --- |
| `index.html` | The map, share view: no personal money, no budget, no family names | share password |
| `owner.html` | The map, owner view: adds the monthly cost at our down payment, the budget and stretch range, offers and names | owner password |
| `briarberry.html` | 1255 Briarberry Ct: inspection report, visit videos, noise study, insurance and ground map (share view) | share password |
| `briarberry-owner.html` | The same page with everything | owner password |
| `rates.html` | Refinance watch: posted lender rates against the Briarberry loan, with costs and pay-back months | owner password |
| `bed.html` | Mattress and bed frame shortlist: the store visit, test scores, prices, sales and codes | owner password |

The two passwords use separate "remember me" slots, so a phone can stay signed in to both.
`briarberry-photos.html` and `briarberry-visit.html` are tiny redirects for old links.

## Updating (after each sheet refresh)

```
HH_PASSWORD=<share password> HH_OWNER_PASSWORD=<owner password> HH_SATELLITE_OUT=<where to save the satellite edition> \
  tools/deploy.sh <Home-Hunt-Map-Satellite.html> "<sheet data as of>"
```

`deploy.sh` builds both map views with `tools/build_map.py`, rebuilds a home page only when its source or the design
changed (`tools/build_home.py`), locks everything, checks nothing unlocked slipped through, and pushes to main.
The input can be the old satellite edition or a page `build_map.py` made (both carry `MAPDATA`).
`HH_SATELLITE_OUT` gets the owner page as one file to keep on a computer (it opens on satellite imagery).

Keep the salt in `.staticrypt.json` as it is: changing it logs everyone out and breaks the share link.

## Rates page (daily)

```
HH_OWNER_PASSWORD=<owner password> python3 tools/rates.py add /tmp/day.json   # merge the day's rates (format in tools/rates.py)
HH_OWNER_PASSWORD=<owner password> python3 tools/rates.py summary            # the verdict, for the day's message
HH_OWNER_PASSWORD=<owner password> tools/deploy_rates.sh                     # build, lock as rates.html, push to main
```

The data (loan terms, every quote, the Mortgage News Daily index, SOFR and the check log) lives in `tools/rates.enc`,
locked with the owner password. The page (`src/rates/`) does the math in the browser, so its inputs can be changed there.

## Mattress and bed page (daily)

```
HH_OWNER_PASSWORD=<owner password> python3 tools/bed.py day /tmp/day.json    # merge the day's prices and sales (format in tools/bed.py)
HH_OWNER_PASSWORD=<owner password> python3 tools/bed.py summary              # what changed and which sales end soon
HH_OWNER_PASSWORD=<owner password> tools/deploy_bed.sh                       # build, lock as bed.html, push to main
```

The data lives in `tools/bed.enc` and the store photos in `tools/bed-photos.enc`, both locked with the owner password.
The page is in `src/bed/`. Some of the sale codes belong to one person, so keep them out of commits and the share view.

## Where things live

- `src/map/` the map app (HTML template, CSS, JS); `src/shared/base.css` the shared colors and type (light and dark);
  `src/home/` the home page shell (header, tabs, overview, sharp zoom); `src/vendor/` Leaflet 1.9.4.
- `tools/owner.enc` the owner-only settings, encrypted with the owner password (AES-256-GCM, PBKDF2 1,000,000 rounds):
  down payment, budget, the names and phrases to hide in the share view, and words the share build must never contain.
  The share build stops if any of them is left.
- `tools/pages/<name>.src.enc` the full source of each home page, encrypted the same way. To change one:
  `node tools/private.js decrypt tools/pages/briarberry.src.enc > /tmp/b.html`, edit, then
  `node tools/private.js encrypt /tmp/b.html tools/pages/briarberry.src.enc` (both need `HH_OWNER_PASSWORD`).
- `media/<name>/part*.bin` visit videos, encrypted with AES-GCM; the key is only inside the locked page.
- `tools/sold-sales.json` public Redfin sold-home data (no addresses) behind "How it compares" and "Price vs similar sales".
  Refresh about monthly with `python3 tools/sold_update.py <folder of Redfin CSVs>`.

## How it compares

Each home's details compare it with same-type homes sold nearby (6, 12, 18 or 24 months): price per sq ft, price per
sq ft of lot, living space, lot size and year built, each with the median and where the home falls. "Price vs similar
sales" uses only sales close to the home's size. The numbers are worked out at build time by `tools/compare.py`.
