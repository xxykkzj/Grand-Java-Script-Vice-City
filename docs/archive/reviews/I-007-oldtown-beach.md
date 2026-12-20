# I-007 Old Town and Coral Beach

**Summary**

- The highest priority is the west seawall. A sedan leaving it at speed can move 134.6 m sideways in one physics step. Two shorter collision mismatches affect the Driftwood rails and Starlight entrance.
- Covered Old Town (x −300..300, z −150..150), both bridge approaches, Coral Beach, Driftwood to z 250 and Starlight to z 214. Coordinates below are (x, z) in metres unless height is given. [Day and night overview, south at top](I-007-img/08-overview.jpg).
- Local build of `c5af4df` with output redirected and the credits writer skipped. Muted headless Chrome, Playwright, SwiftShader, `?debug&perf`. Twelve fixed views at 12:00, 19:00 and 22:00 on Low and High, then close-ups, 1 m lighting samples, 5 m camera sweeps and 1/30 s driving and walking probes. Screenshots show the game canvas without the HUD.
- Across the 36 views per setting, Low ranged from 72 to 135 calls and 627,798 to 857,762 triangles. High ranged from 78 to 175 calls and 639,798 to 973,220 triangles. These are scene counts. This review changes no runtime files, so the before and after build inputs are identical, with zero added calls, triangles or HTML bytes. No real-GPU timing claim.
- Scale spot check at Zigzag Threads (−220.23, 37.5) with the courier at the door. The opening clears her head and the front row uses 3.2 m per floor (`src/world/layout.js:108`). [Courier and beach](I-007-img/09-courier.jpg). The [I-005 scale audit](../collab/BOARD.md#L57) covers individual models and lot sizes.
- All 83 existing checks passed across beach, jetty and smoke. The three collision cases below need additional coverage.

## Findings (most important first)

1. **Breaking through the west seawall sends the car to the Halcyon approach.**
   - **Where** Drive west from (−290, −90) at 26 m/s. Also reproduced from z −68, 16 and 112. [West wall and bridge mouth](I-007-img/01-west-wall.jpg).
   - **What happened** With no steering or throttle, step 11 ended at (−298.81, −90) and step 12 at (−299.54, 44.60), still doing 22.12 m/s. The car then bounced back on land. With throttle held, all four starts landed on z 44.6 or 61.4 and continued down the bridge. At 12 m/s the wall held. At 26 m/s the east and north controls went into the water as expected.
   - **Cause** `src/vehicles/vehicles.js:411-420` tests each body circle and allows a wall break above 22 m/s. Once a circle passes x −300.5, `src/world/layout.js:461-466` projects it onto the causeway regardless of its distance from the deck. The east viaduct already limits that correction at `src/world/layout.js:478-482`.
   - **Suggested fix** Restrict the correction to the approach and its guardrails. Let a car already beyond the wall and well clear of the deck continue into the water. Test both directions of approach to the bridge mouth, the four west exits and the slow wall hold. Assert continuity of z as well as sinking.
   - **Size** S. **Suggested owner** Codex, world collision.

2. **The first 12 m of Driftwood's side rails let a slow sedan and a walking courier through.**
   - **Where** Start at (40, 156) facing west or (40, 159) facing east. Both are under continuous rails, away from ladder openings. [Slow crossing at z 156](I-007-img/02-driftwood.jpg).
   - **What happened** With the jetty test's 5 m/s cruise, the sedan reached (23, 156) and (57, 159) after 3.5 s, still at deck height. Walking west without jumping reached x 31.18 and 31.16 in the water. At z 170 the same slow car stopped at x 44.1 going east and the walker stopped at x 34.2 going west. The water at (29, 156) is only 0.08 m deep, so the sink threshold does not explain the rail crossing.
   - **Cause** The model starts the rails at z 150 (`src/world/city.js:342-355`). The side clamp starts beyond z 162 (`src/world/layout.js:489-495`). The walker also uses the beach allowance (`src/player/player.js:278`). The sink test requires more than 0.7 m of water (`src/vehicles/sinking.js:83-84`).
   - **Suggested fix** Check crossings from the deck against the visible rail segments from z 150 onward. Preserve ladder gaps, the fast exit and the open surf beside the pier. A blanket clamp across the beach could bring back the sideways pull T-046 removed.
   - **Size** M. **Suggested owner** Codex, movement and pier collision.

3. **Starlight's entrance has two invisible stops beside the striped posts.**
   - **Where** Walk straight from z 101 to 111 along x 268.1 or 275.9, between a post and the nearest bollard. [Both gaps from the sand](I-007-img/03-starlight.jpg).
   - **What happened** Both walks stopped at z 105.45. In reverse from z 112 both stopped at 106.79. The central path at x 272 worked both ways. The visible rails end at x 267.2 and 276.8, but the collision boxes extend 1.2 m farther in on each side. See `src/world/pier.js:17,56-58,110` and the separate exit check in `src/player/player.js:279-285`.
   - **Suggested fix** Extend the visible short rail returns to the existing collision limits, leaving the central bollard lanes and the sealed perimeter intact. Use the same endpoints when drawing and registering each return.
   - **Size** S. **Suggested owner** Codex, pier geometry.

4. **The Old Town skyline loses its lit windows in one step on approach by sea.**
   - **Where** Move toward town from (225, −585) at camera height 8 m. Compare z −530 and −525. Also visible from the south at (225, 640) to (225, 635). [Noon and night pairs](I-007-img/04-skyline.jpg).
   - **What happened** At noon the pastel blocks change to a blue detailed skyline. At 22:00 the bright window pattern vanishes and the shore becomes much darker. The north High capture went from 76 calls and 375,569 triangles to 99 and 686,550. The south night pair went from 78 and 369,406 to 99 and 678,662. Both cameras looked toward (235, 0).
   - **Cause** `src/world/districts.js:17-18,33-38` exchanges the slab and building boxes for the full group inside 380 m at default range. The 420 m outward threshold prevents oscillation but leaves a visible jump. The southern distance includes the pier allowance through z 260.
   - **Suggested fix** First bring the silhouette's night windows and daytime tint closer to the fogged buildings. Fade the distant windows as the camera approaches the threshold. Check both approaches before increasing any draw distance.
   - **Size** M. **Suggested owner** Codex, district rendering.

5. **Three crossings on Back Avenue 1 sit in long gaps between lamp pools.**
   - **Where** On z −4 the longest Low gaps run from x −232 to −173, −32 to 27 and 168 to 227. [Central crossing from the west](I-007-img/05-crossing.jpg).
   - **What happened** At 22:00, 345 of 581 centreline samples on Low and 306 on High had zero local contribution in `debug.nightLight().mapValue`. The centre and east gaps are 60 consecutive samples on both settings. The west gap shrinks to 44 on High. Windows and signals remain visible. The foreground lane markings and approaches are much dimmer. This measures the ground light map only, excluding headlights and ambient light.
   - **Suggested fix** Stagger the two avenue rows near these three junctions. The current spacing and junction exclusions skip both sides together (`src/world/layout.js:155,160-166`, `src/world/city.js:60-72`). Try moving a lamp toward each crossing before adding any. Recheck both kerbs, the centreline and the road exclusions.
   - **Size** S. **Suggested owner** Codex, street lighting.

6. **The north edge looks unfinished behind the back row, especially after dark.**
   - **Where** The continuous strip behind the lots between z −123 and the wall at −150, particularly x −265..−215 and −190..−110. [Aerial, billboard lot and path](I-007-img/06-north.jpg).
   - **What happened** The six deliberately open parcels are a park (x −278), garden (−178), billboard lot (−49), car parks (80 and 219) and court (143). The longer empty space is behind them. On the path at z −136 all 591 samples from x −295 to 295 read zero on both settings. The repeated palms and blank rear walls give little indication of where to turn back into town. The strip is traversable.
   - **Suggested fix** Keep the open parcels and the clear through route. Mark the ends of the side streets with a small warm pool and a path to the seawall. Try a bench or lookout at two of the wider setbacks after I-005. See `src/world/backRow.js:25-30,42-49` and `src/world/layout.js:161-166,175`.
   - **Size** M. **Suggested owner** Antigravity, streetscape, with Codex for lamp placement.

7. **The three beach walks away from Starlight have no light at their ends.**
   - **Where** From z 78 along x −172 to z 108, x −15 to 114 and x 182 to 110. [Four approaches at 22:00](I-007-img/07-boardwalks.jpg).
   - **What happened** All 101 one-metre samples across the three plank paths had zero local pool contribution on both settings. The planks are visible, but their ends merge into the open sand. The Starlight approach at x 272 has a lit arch and 14 of 29 samples with spill on High. Low loses that spill. Open sand also accommodates the rental clusters, court, landing area and wet strip.
   - **Suggested fix** Give each of the first three walks one low marker just outside its end clearance, with a small warm pool on both settings. Preserve the dark beach between paths and the exclusions in `src/world/beach.js:22,41-49,135-140`. Use the existing ground map in `src/world/city.js:69-72`.
   - **Size** S. **Suggested owner** Codex, beach placement and lighting.

## Checked and fine

- **T-044 slopes and kerbs.** With a 27 m/s start and throttle held, four sedan passes over Halcyon and Lumina East in both directions peaked at y 9.50 and 7.38 respectively. All four kept 100 hp with zero airborne steps. Coasting from 15 m/s for one second on Halcyon gave 4.69 m/s uphill from (−341, 49), 15.21 downhill from (−365, 49) and 8.96 on the flat from (−290, 49). Crossing the median at x −384 from z 49 and 57 at 12 m/s gave y 9.50 → 9.84 → 9.50 without a launch. Both boulevard kerb crossings at x ±50 reached z 72.68 from 56 with full hp. The Dune Run and Promenade Leap sedans started at 24 m/s, reached y 4.91 and 3.34 and returned to the ground. [Slope handoff](../archive/handoffs/T-044-slope-gravity.md).
- **T-046 deep water.** At 10 m/s the ends of both piers, Driftwood's west side at z 200 and Starlight's east and west sides at z 186 and 182 all gave sink, bail and swim. All five held at 5 m/s. The east exit continued past x 300 without a jump. At Driftwood the kiosk blocks the centre at z 239 by design (`src/world/layout.js:271`). The courier passed it on both sides at x 36.5 and 43.5, and a sedan from (35.9, 213) cleared the west lane and sank past the end. [Jetty handoff](../archive/handoffs/T-046-off-the-jetties.md).
- **Edges and paths.** Six eastbound drives along z −135, the two side strips x ±293 from z −125 toward −4, and the west wet strip from (−270, 145) to (6.92, 145) kept full hp. Driving east from (65, 145) stopped at x 247.57 against the visible Starlight side rail. The courier passed along all four boardwalk centrelines from z 79 to at least 107, crossed the Dune Run landing area and went from dry sand into the water at x −25.
- **Pop-in within town.** Six 117-position sweeps facing east from x −290 to 290, every 5 m along z −68, 53 and 142, at Low sunset and High night. Old Town stayed detailed in all 702 samples. The largest step was a drop of 195,892 triangles at x −65 → −60 on the Low beach sweep as Solano Key switched off behind the camera. A change in counts alone does not establish a visible pop.
- **Regression checks.** `beach.py` 35/35, `jettytest.py` 25/25 and `smoke.py` 23/23 against the redirected build. No page errors. All five placement results were empty (`footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad`).

## For the dispatcher

The I-007 claim and file scope match. The checkout was at `c5af4df`. The local `origin/main` reference advanced to `cd21cfd` during inspection. Only the collaboration board and log differed. No source update was needed. I-005 was still in progress, so the scale link points to its board entry.

## Lead's decisions

*Decided 2026-12-20 by the lead.*
- **T-061** (codex sol): #1 first, the seawall break-through that teleports the car 134.6 m; then #2 Driftwood's first 12 m of rail, #3 Starlight's invisible stops, #5 the crossing lamps on Back Avenue 1, #7 light at the beach walk ends.
- **#4 (and I-008 #4), the silhouette swap:** one fix for every district inside T-054's registry; T-054's line says so.
- **#6, the north edge behind the back row:** A12 (antigravity), when it has quota.
