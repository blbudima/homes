# Home Hunt Map

A private, password-protected map of homes we're looking at. The page is encrypted
(StatiCrypt), so this repo only holds scrambled data.

- `index.html`: the locked map page (rebuilt after each sheet refresh)
- `tools/`: builds the page from the map's satellite edition and locks it (`tools/deploy.sh`)

## Report photo pages

- `briarberry-photos.html`: every photo from the 1255 Briarberry Ct inspection report and disclosure
  packet, with the inspector's notes. Locked with the same password and salt as the map, so a device
  that remembered the map password opens it straight away. The photos are embedded inside the
  encrypted page; no unlocked images are ever stored in this repo.
- The map links to these pages from its header ("Report photos") and from each matching home's
  pop-up. The list lives in `GALLERIES` in `tools/mkweb.py`.
- To lock a new photo page built outside the repo:
  `HH_PASSWORD=... HH_TITLE='Home Hunt Photos' HH_BUTTON='Open the photos' node tools/encrypt.js <inner.html> <name>.html .staticrypt.json`

## Home pages (report and visit)

- `briarberry.html`: one page for 1255 Briarberry Ct with two tabs: "Inspection report" (every report photo)
  and "Dec 2 visit" (`#visit`: the chaptered highlight video, a site plan showing where you were, and notes).
  Locked with the same password and salt as the map. The video lives in `media/briarberry-visit/part*.bin`,
  encrypted with AES-GCM; the key is only inside the locked page, so the repo never holds a playable copy.
- GitHub Pages gzips the `.bin` files, so the page reads the whole response before decrypting instead of
  trusting Content-Length.
- `briarberry-photos.html` and `briarberry-visit.html` are now tiny redirects to `briarberry.html`, so old links
  still work.
- The map's header button comes from `GALLERIES` in `tools/mkweb.py`; `tools/visits.py` adds the
  "Visit video" links (to `briarberry.html#visit`) to the pop-up on every rebuild.

## How it compares (pop-ups)

`tools/compare.py` runs inside `mkweb.py` on every deploy (and can patch other map pages: `python3 tools/compare.py page.html`). It adds a "How it compares" section to each home's pop-up: price per sq ft, price per sq ft of lot, living space, lot size and year built, each against same-type homes sold nearby, with the median, where the home falls, and a plain sentence. A switch picks the time band: 6 (default), 12, 18 or 24 months. Longer bands also show how prices moved (median price per sq ft in the last 6 months vs older sales).

The sales come from `tools/sold-sales.json`: public Redfin sold-home data (ZIP, home group, price, sq ft, lot, year built, map point, sold date), with no addresses and nothing about the homes on the map. It's a rolling 24-month table. To refresh it (about monthly), download each ZIP's "sold in the last 3 months" CSV from Redfin into one folder and run `python3 tools/sold_update.py <folder>`: it adds the new sales and drops ones older than 24 months.
