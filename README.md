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

## Visit video pages

- `briarberry-visit.html`: the Dec 2 second visit to 1255 Briarberry Ct, as a chaptered highlight video with
  notes. Locked with the same password and salt as the map. The video lives in `media/briarberry-visit/part*.bin`,
  encrypted with AES-GCM; the key is only inside the locked page, so the repo never holds a playable copy.
- `tools/visits.py` adds the visit-video links to the map's header and pop-ups on every rebuild.
