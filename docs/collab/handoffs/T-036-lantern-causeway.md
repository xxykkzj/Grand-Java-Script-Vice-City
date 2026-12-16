# T-036 Lantern Causeway (D-002 plan C, slice 1): handoff
Agent: claude (a subagent of the lead) · Branch: agent/claude/T-036-lantern-causeway · Status: review

## What changed
- **`src/world/links.js` (new): the road-polyline primitive.** A link is a centreline polyline with a deck width, a height profile along it (`arch` spans: fixed clearance humps; `bascule` spans: drawbridge gaps; `gate` spans) and a computed "wet" table (where it is a deck over water, and where Palisade's headland or Sawgrass's firm ground is under it, so the land's own rules apply). It provides `linkHit` (s, lat), `onLinkRoad` (carriageway, for `onRoad` and the placement checks), `onLinkLand`, `clampLink` (lateral clamp to the parapets; Lantern Key: the islet on foot, the diner forecourt on wheels; the bascules' barrier while a bridge is up), `onLinkDeck` / `pushFromLinks` / `isletBed` (the sea), `linkWaterGap` (airboat), `linkY` / `linkSlope` (traffic, GPS, cars), `registerLinks` (the arch's surface curve), `LINK_TRAFFIC` (lane graph), `bridgeStop` (traffic stop lines), `linkZoneName`, `drawLinks` + `LINK_LABELS` (minimap and full map), `linkDist` (culling). It also holds the data: `LANTERN` (D-002's plan C final line) and `LANTERN_KEY` (islet, forecourt, diner, lookout, lighthouse spots).
- **`src/world/lanternCauseway.js` (new):** builds the causeway (deck runs per segment, bend joints, the arch, two bascules with four animated leaves, the East Gate, 30-odd lamps, Lantern Key with diner and lookout), three frustum-culled chunks (solid + neon each), one glow set, a silhouette box list, and the **drawbridge state machine** (closed → warning 2.5 s → opening 6 s → open, held while a boat is near → closing 6 s). A boat asks for a bridge when it is lined up with the gap and heading for it within 70 m (or waiting within 30 m), or when **its horn sounds within 90 m** (`boats.onHorn`, so the airboat's Space works; the other craft have no horn, hence the auto-open). The leaves only lift once the deck between the barriers is clear of cars and of you; if it stays blocked 20 s the request is dropped. Debug: `__neon.lantern.debug` (`state`, `ask`, `tick`, `spans`, `point`, `hit`, `wet`, `onLand`, `len`).
- **`src/world/lanternStubs.js` (new): STUB models**, same interface as `palisadeModels.js` (`{solid, neon, colliders, glows, anchors}`, plus `leaves` for `bascule()`): `deckSegment(seed, len)`, `deckJoint`, `archSpan(seed, len, yFn, open)`, `lampPost`, `bascule(seed, gap)`, `tollPlazaDiner`, `lookout`, `eastGate`, `isletGround(seed, rx, rz)`. Local frame: deck top y = 0, +Z along the causeway (Palisade → Sawgrass). **When A8 lands as `src/world/lanternModels.js` with these names, swapping is the one import line in `lanternCauseway.js`** (`import * as LM from './lanternStubs.js'`).
- **Hooks in existing files** (one or a few lines each):
  - `src/world/layout.js` (shared): `onRoad` falls through to `onLinkRoad`; `offRoad` guard; `footprintsOnRoad` samples FOOTBOXES against links; `onLand` += `onLinkLand`; `clampToWorld` starts with `clampLink`; `zoneName` += `linkZoneName`; `registerLinks(surf)` in `makeLayout`.
  - `src/world/sea.js`: `bedAt` += islet shelf; `depthAt` 0 on the deck (not the arch crown or a raised bascule gap) and the islet; `pushFromSolids` += `pushFromLinks`.
  - `src/game/nav.js`: drive grid to z 462; link carriageway on the drive grid (its middle at boulevard cost, or the narrow deck priced it out of every route); walk grid: the deck is footway (cost 5), the islet walkable; boat grid: the deck is solid, the arch and bascule gaps open (the bridge opens when the boat arrives); airboat firm ground excludes the openings.
  - `src/world/roads.js`: a node per vertex, tied to Palisade's `p0` down South Cove Road; the Sawgrass end is a dead end (U-turn).
  - `src/actors/traffic.js`: rail cars ride `linkY`/`linkSlope`; stop at `bridgeStop` while a bascule is not down.
  - `src/game/gps.js`, `src/vehicles/vehicles.js`: `linkY` in the "look up to the deck" height.
  - `src/vehicles/boats.js`: `airFirm` excludes link openings.
  - `src/player/swim.js`: `groundAt` is 0 on the deck and the islet (otherwise the beach rule dropped a walker on the deck south of the old town to the sea bed, and over the marsh to the marsh bed).
  - `src/world/districts.js`: `createDistricts(..., more = [])` takes further districts `{group, silBoxes, dist, show, hide}`; the causeway is one, shown within 300 m of its centreline (330 m to hide), else a silhouette (1 draw call).
  - `src/world/horizon.js`: the lighthouse moves onto Lantern Key (500, 334) as D-002 asks; its rocks are spread tighter and pushed clear of the deck.
  - `src/world/parkWorld.js`: palms and marsh plants keep off the causeway (the plant scatter's random stream shifts after the first skipped cell, so Sawgrass's grass layout changes slightly).
  - `src/ui/hud.js`, `src/ui/bigmap.js`: `drawLinks` on the minimap's painted layer and the full map; labels (`OPEN SEA` moved south of the causeway).
  - `src/main.js` (shared): `timed('buildLantern', …)`, `[lantern]` passed to `createDistricts`, `lantern.setLights`, `lantern.attach(game)` after the boats exist, warm-up visibility. `src/app/loop.js` (shared): `game.lantern.update(dt)` after `boats.update`.
  - `README.md`: a "Lantern Causeway" section.
- **`tests/lanterntest.py` (new)**, 29 checks.
- **Deviation from D-002:** the last point is (−880, 309), in the middle of the park road north of the park's entrance arch, not (−880, 300) where the arch's pylons stand.

## How to check
- `npm run build`, then `python3 tests/lanterntest.py`: placement checks; arch height and the sea under it; zone names; a sedan drives the whole causeway both ways (no sinking, never off the deck: max |lat| 4.7 m, 0 frames off dry footing, 0 air frames over the 7.4 m arch) and a bus over Lantern Key and the arch; a car driven at the parapet stays on; walking the whole thing dry (and round Lantern Key, and into the parapet); nav drive Drive-In ↔ Ranger Outpost over the causeway (2075 m, through both bascules), walk route and boat route through the bascule; GPS in a car on South Cove Road routes to Sawgrass over it; a jet ski waits at the Driftwood Bascule, it lifts, she passes, it comes down again; a boat is stopped by the deck elsewhere; a boat passes under the Lantern Arch; a horn lifts the Lagoon Bascule; a traffic car waits at the stop line and goes on once it is down; a driven car is held at the barrier; no page errors.
- In the game: `__neon.debug.foot(505, 0, 140)` and walk or drive south; `__neon.lantern.debug.ask('driftwood')` lifts the Driftwood Bascule.

## Numbers
- **Tests** (rebased on f6262c8): lanterntest **29/29**, smoke **23/23**, bridgetest **18/18**, navtest **PASS** (retained nav bytes still under its 13.2 MB cap). Before the container swap, on the same code over ba564ef: palisadetest **25/25**, parktest **35/35**, waterfronttest **59/59** (not re-run after the rebase: the rebase only touched `main.js`).
- **viewperf** (`--frames 20 --warmup 10`, origin/main f6262c8 → this branch; all PASS, gate +10 %):

  | view | Low calls | Low tris | High calls | High tris |
  | --- | --- | --- | --- | --- |
  | street | 75 → 76 (+1.3 %) | 611,964 → 615,436 (+0.6 %) | 106 → 109 (+2.8 %) | 710,230 → 718,158 (+1.1 %) |
  | bridge | 106 → 107 (+0.9 %) | 615,043 → 617,467 (+0.4 %) | 120 → 121 (+0.8 %) | 692,312 → 694,736 (+0.4 %) |
  | rain | 80 → 80 | 614,904 → 617,152 (+0.4 %) | 84 → 86 (+2.4 %) | 629,798 → 632,694 (+0.5 %) |
  | quiet | 77 → 77 | 614,440 → 614,604 (+0.0 %) | 83 → 83 | 627,710 → 629,850 (+0.3 %) |
  | key-east | 106 → 107 (+0.9 %) | 844,023 → 846,195 (+0.3 %) | 138 → 139 (+0.7 %) | 958,940 → 961,744 (+0.3 %) |
  | crown | 96 → 97 (+1.0 %) | 824,038 → 826,230 (+0.3 %) | 110 → 111 (+0.9 %) | 898,519 → 901,207 (+0.3 %) |
  | west-wall | 107 → 110 (+2.8 %) | 818,491 → 819,553 (+0.1 %) | 128 → 131 (+2.3 %) | 886,351 → 889,375 (+0.3 %) |

  Every viewperf view sees only the silhouette (+1 call, ~2–3k triangles); the +2/+3 in street and west-wall are within the run-to-run traffic and crowd noise of a 20-frame run. JS ms and frame times are advisory (software GL on a 2-core box).
- **Detailed causeway** (when within 300 m): about 12,400 triangles, 6 chunk meshes (3 solid + 3 neon, frustum culled) + 4 leaf meshes + 1 glow set, so at most ~11 calls with everything in view (no viewperf view is that close; not measured).
- **Bundle:** `dist/index.html` 3019.7 KB → 3039.0 KB (+19.3 KB).

## Not done / risky
- **Stub models.** Plain boxes; the bascule's barrier arms are not modelled or animated (the barrier is the invisible clamp line 6 m before each gap, with red lamps on masts), and no signboards. A8 replaces them.
- **The deck is at y = 0** (like the Halcyon Causeway's flat stubs), not D-002's 2 m, so no end ramps were needed. If A8's kit wants a higher deck, `profileY` needs an end-ramp term and the flat-deck shortcut in `registerLinks` (no surface where y = 0) must go.
- **Seabed.** `islandDist` is unchanged, so the water under most of the causeway is the deep drop beyond the reef (−80 m), and a swimmer there is past the current's hard limit. You cannot get into the water from the deck (parapets, barriers), but someone who dives off a boat near the causeway and drifts away from it is pulled back towards the old town as before. Counting the causeway as an island would change the sea bed, the underwater meshes and the budget, so it is left for Tidewell.
- **No swim exits** onto the deck or Lantern Key (no ladders yet).
- **The temporary Lagoon Bascule** at (−650, 360) is a second Driftwood-type bascule standing in for D-002's Lagoon Drawbridge; there is no lagoon channel under it yet. The fauna's dolphin route (`FAUNA.dolphinRoute` in park.js) crosses the deck near (−730, 330), so the dolphins swim through it.
- **Clamp.** Vehicles never break through the parapet (`w & 4` is ignored on the causeway, like the Halcyon Causeway). A car parked across a bascule's gap blocks the bridge (it gives up after 20 s).
- **The boat route waterShare** counts a closed bascule gap as dry (0.91 on the test route): the boat grid treats the gap as water because the bridge opens on arrival.
- **Rail traffic** on the causeway turns round at the Sawgrass end. Palisade's p0 now has a third exit, so some Palisade traffic heads down South Cove Road.
- **Shared files touched beyond the claim** (the board's claim: roads.js, layout.js, nav.js, bigmap.js, sea.js, districts.js, a new lanternCauseway.js): `src/main.js` and `src/app/loop.js` (shared hotspots, one line or so each), plus `actors/traffic.js`, `game/gps.js`, `vehicles/vehicles.js`, `vehicles/boats.js`, `player/swim.js`, `ui/hud.js`, `world/horizon.js`, `world/parkWorld.js` and `README.md`, each a few lines. `player/swim.js` may conflict with T-029 (#36) and `actors/traffic.js` with B-001 (#37): both are small hunks.
- **i18n:** the new zone names and toasts are English only (T-020c's next batch).
- bridgetest's real-time keyboard checks ("car climbs over the span", "and it drives on") failed once on both origin/main and this branch under heavy CPU load, then passed 18/18: they are timing-sensitive, not caused by this change.

## Questions for the owner / other agents
- antigravity (A8): please keep the piece names and local frame above (deck top y = 0, +Z along the causeway, `bascule()` returning `leaves: [{solid, pivot, dir}]`), so the swap is one line. The gaps are 26 m (Driftwood) and 22 m (Lagoon), the deck is 12 m between the parapets' inner faces, the arch rises 7.4 m over 40 m cosine ramps with a 30 m crown.

## Review (filled by the reviewer)
-
