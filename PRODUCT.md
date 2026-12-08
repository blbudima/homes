# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **The owner.** Ran a two-month, data-driven search for a home in the South Bay with his partner. He opens the map on his phone while touring or driving between open houses, and on a laptop for research. He sees everything, including his own money.
- **People he shares it with.** Friends, family and interviewers who get the share link. They open it about equally on phones (handed a phone or texted a link) and on laptops (screen-shared in an interview). They need to understand what they are looking at within seconds, without a walkthrough, and must never see who the owner is beyond the home he bought, or how much money he has.

## Product Purpose

A private, password-locked map and list of every home on the owner's comparison sheet (about 250 homes across Santa Clara and southern Alameda counties), each graded with his own tier system (S, A, B, C, D with plus and minus) and explained: why it got its tier, how it compares with similar homes that sold nearby, schools, price history, and where it sits against the area he wanted. A companion page per toured home (today: 1255 Briarberry Ct, the house he is buying) holds the inspection report photos, visit videos and notes, a BART noise and vibration study, and the insurance and earthquake-risk findings.

It now serves three jobs at once: a showcase of how the search was run, a live tracker (a daily job keeps refreshing it from the sheet), and a record of the journey and the house he bought.

## Positioning

Unlike Redfin or Zillow, every home is judged against one buyer's written rules (must-haves, soft items, area ranking, school score from five sources), and every grade comes with its reasons. The comparisons use real nearby sales of the same kind of home, not a ZIP-wide average.

## Operating Context

- Built as static HTML (one self-contained page per screen) by Python scripts in `tools/`, locked with StatiCrypt, and served from GitHub Pages at blbudima.github.io/homes. No server and no live data fetching.
- A scheduled job (another Claude session) refreshes the data from the Google Sheet "Home Comparison Matrix" and redeploys with `tools/deploy.sh`. Any change must keep that job working.
- Two views (decided Dec 7, 2026): a **share view** behind the existing password, with no personal money and no family names; and an **owner view** behind a separate owner password that adds them back. Share-view "Sheet row" links point to an anonymized public copy of the sheet.
- Map tiles come from Esri (satellite) with a drawn "simple map" fallback; Leaflet 1.9.4 from cdnjs. A copy of the map is also published as a Claude artifact, where outside tiles are blocked.

## Capabilities and Constraints

- Map with tier-colored markers, satellite or simple base, ZIP lines, the "red area" (the owner's preferred region), freeways; search by address or ZIP; filters (tab, home type, neighbors, tier, price, area, shortlist); list per tab; "you are here", directions, drive time, nearest-first.
- Per home: tier and the reasons, pros and cons, price vs comparable sales (6/12/18/24 months), home facts, schools (score out of 100 against a bar), price history, location, links (listing, satellite, sheet row, visit page).
- Tabs: Homes (all three schools pass), Any Schools, Elementary Only.
- Private in the share view: monthly cost at the owner's down payment, his budget and "stretch"/"over budget" framing, his offer and lender, family names, and the name of his insurer.
- Video files are stored encrypted; the repo must never hold an unlocked page, a playable video or the passwords.

## Brand Commitments

- Visual direction chosen Dec 7, 2026: the clean category standard, sitting alongside Redfin and Zillow at their best (white, neutral grays, one blue accent, nothing themed). Their craft level is the bar. Light and dark themes with a toggle.
- Plain-language copy.

## Evidence on Hand

- `tools/sold-sales.json`: public Redfin sold-home data (no addresses).
- The Home Comparison Matrix data embedded in each build (homes, schools, history, comps).
- The Briarberry page's inspection photos, visit videos, sound and vibration measurements, and insurance findings.
- No testimonials, press or third-party endorsements exist; none should be invented.

## Product Principles

1. Explain every grade. A tier without its reasons is noise.
2. Private by default when shared: the share view must stand on its own and leak nothing personal.
3. Works in the hand and on a big screen equally; the phone is not a squeezed desktop.
4. The data job must keep running: design changes never break the daily refresh.
5. Plain words over jargon; numbers carry their meaning in a short sentence.

## Accessibility & Inclusion

Plain-language copy (the owner's standing preference). Keyboard and screen-reader access for filters, lists and pop-ups; color is never the only signal for tier or pass/fail.
