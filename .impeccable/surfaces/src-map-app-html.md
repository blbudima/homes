---
version: 1
slug: "src-map-app-html"
primary_target: "src/map/app.html"
related_targets: ["src/home"]
---

# Home Hunt Map (src/map) and home pages (src/home)

Scope: the map app (index.html share view, owner.html owner view) and the per-home page (briarberry.html), one shared design system. Visitor mode: Operate (the home page's report and visit tabs lean Read inside the same shell).

Audience and job: the owner on phone and laptop, tracking and remembering; friends and interviewers on either device, understanding the search in seconds. Must keep: every current function (filters, search, location, drive time, comps with 6/12/18/24-month switch, schools, history, visit and report links) and the daily refresh job.

Constraints: static single-file pages, StatiCrypt lock, no personal money or family names in the share view, Leaflet from cdnjs, Esri tiles with a drawn fallback.

## Direction contract

THESIS: A house-hunting tool that reads like Redfin and Zillow at their best: split view, list beside the map, filters in one bar. Refuses the old stacked page of explanation paragraphs, seven chip rows and a legend wall.

OWN-WORLD: Clean category standard. White ground (near-black in dark), neutral cool grays, one confident blue for actions and selection; tier colours only as data (A green, B blue-violet, C amber, D gray). Workhorse sans (system UI stack, tabular figures), 8px rhythm, 1px hairlines, small radii, soft offset shadows on floating panels only.

STORY: Visitor sees where the homes are and how they are graded, narrows with filters, opens a home, reads why it got its tier and how it compares, then acts (directions, listing, visit page). Owner unlocks the private layer.

FIRST VIEWPORT: Desktop: slim top bar (name, search, theme toggle, view badge); filter bar below; map on the left ~60%, results panel on the right ~40% with tab segment, sort, card/table switch and paginated results; home detail replaces the results panel. Phone: full-screen map, floating search, bottom sheet with peek list; detail in the sheet.

FORM: Canon (standing exit, chosen by the user over the rolled Eichler direction and the Thomas Guide pick); seed:83c6bdca09162803.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
