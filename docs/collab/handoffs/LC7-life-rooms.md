# LC7 · Three walk-in interiors

Branch `agent/codex/LC7-life-rooms`.

## Changes

- `src/world/backRow.js` registers the Sunburst storefront and Spin Cycle laundry door from their model coordinates. The diner keeps its own entrance.
- `src/world/layout.js` registers the existing double doors at Hotel Mirabel and adds the threshold to the door check.
- `src/game/interiors.js` builds the life kits through the shared room builder and uses the existing cast atlas for the counter staff and Sunburst guest.
- `src/game/lifeRooms.js` assembles room fixtures, signs and activity props. It supplies the three matching activities and two notice boards through the existing menu provider. The room cache owns and disposes the kit resources.
- `src/game/places.js` gates the new rings by hours, flips the signs and initializes a fresh activity on each visit. Each exit uses the measured door normal and the existing walk-out camera. Saved visits restore at the exterior exit.
- `src/game/venues.js` routes new use spots through the same keyboard and touch menu as the other venues.
- `src/app/hints.js` shows the activity cue or next opening near the front door.
- `src/actors/services.js` stages the bus clerk and customer, boarding, the Sunburst parcel and the taxi roof insert at scheduled stops. A failed hand-off leaves the room available. Missing the van also leaves a slip available at the counter.
- `src/actors/peds.js` lends existing crowd slots to the service walks and keeps those slots out of unrelated reassignment while they are in use.
- `tests/liferooms.py` drives the real lane follower through isolated stops, walks through all three exterior rings, uses the counters, checks close-time exits, and verifies eviction and Continue outside.

## Verification

- `npm run build` passed with the installed dependencies.
- The HTML grew from 3,477,567 to 3,518,157 bytes compared with a fresh build of the starting source, an increase of 40,590 bytes. The increase relative to the checked-in HTML was 34,865 bytes.
- `python -B tests/liferooms.py` passed 44/44 after fixing the stop fixture, then passed 44/44 after moving the Mirabel ring. The first two runs passed 37/41 and 41/42. An earlier bus fixture used the second stop, and spare traffic slots could take over the delivery stop.
- `python -B tests/smoke.py` passed 23/23 with zero page errors. Footprints, roads, doors, beach and parked-vehicle checks returned empty arrays. The first run passed 22/23 and found the Mirabel beacon overlapping the deco canopy footprint. The ring now starts beyond the canopy.

Chrome with SwiftShader, 960×540, seed 9, four warm-up and six measured frames per camera, after district build completion. The before build came from the original source. Room cameras compare Sunburst with the Back Avenue shop, Spin Cycle with the diner, and Mirabel with the motel. The rooms were sampled with their activity props visible and a Sunburst guest at the counter.

| View | Low calls | Low triangles | High calls | High triangles |
|---|---:|---:|---:|---:|
| Sunburst frontage | 67 → 70 | 645,734 → 646,110 | 112 → 115 | 762,737 → 763,449 |
| Spin Cycle frontage | 70 → 72.5 | 646,026 → 646,234 | 74.5 → 77.5 | 653,514 → 653,890 |
| Mirabel frontage | 77 → 80 | 765,159 → 765,511 | 82 → 85 | 798,988 → 799,388 |
| Tidewell east control | 100 → 100 | 558,825 → 558,957 | 108 → 108 | 608,076 → 608,436 |
| Sunburst room | 9 → 9 | 9,118 → 8,594 | 12 → 12 | 9,121 → 8,597 |
| Spin Cycle room | 12 → 10 | 13,276 → 8,580 | 16 → 14 | 13,375 → 8,647 |
| Mirabel room | 10 → 9 | 9,518 → 8,448 | 14 → 13 | 9,585 → 8,483 |

`viewperf` passed 28/28 geometry comparisons. The initial comparison stopped at Mirabel's placement check. With the ring fixed, the next comparison passed 27/28. Sunburst Low exceeded the draw budget by one call. The room now uses its baked lighting and omits the separate ground pools, and the Sunburst confirmation passed on both tiers. The other views retain their measurements. The largest exterior draw-call increases were 4.48% on Low and 4.03% on High. The largest exterior triangle increases were 0.06% and 0.09%.

Visible room meshes and triangles, including staff and all activity props. Low and High are 5/4,964 and 5/4,964 for Sunburst, 6/4,950 and 7/5,014 for Spin Cycle, and 5/4,818 and 6/4,850 for Mirabel. The comparisons include the rest of each scene. SwiftShader frame timing was noisy, with a 696 ms p95 outlier in Sunburst's High confirmation. The geometry gates passed. Resource memory and frame times on phones were outside this run.

## Open questions

- None.

## For the dispatcher

- The fixture covers the last approach and dwell of the three services used by the rooms. Complete routes in unscripted traffic and device-level memory and arrival timing remain unverified. The clerk has a visible morning arrival. The evening bus retains its LC6 schedule with ordinary boarding. Taxi boarding returns the street slot to the crowd, with an occupied light state until the next stop.
- English room labels follow the LC4 records and the existing localization fallback. The string index is in LC10's claim and needs regeneration there.
- The build writes `dist/index.html` and music credits in `README.md`. The worktree copies are restored from their byte-for-byte backups. No other tracked files outside the claim and this handoff were changed.
- The command approval system rejected removal of the project-local `.lc7-runtime/` directory with `approval request failed`. It contains the original-file backups, baseline HTML, performance reports, and local build caches. Keep it out of the change set.
