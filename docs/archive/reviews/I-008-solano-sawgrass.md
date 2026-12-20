# I-008 Solano Key and Sawgrass

**Summary**

- Reviewed `633ba31` on `agent/codex/I-008-solano-sawgrass`. Solano Key spans x −1080..−480, z −150..150. The marina pier and trestle lead south to the bay, Sawgrass (x −1055..−765, z 270..512), the outpost lagoon, flats, mangroves and spring run. Coordinates below are (x, z) in metres.
- Local single-file build, muted headless Chrome with SwiftShader, Playwright, seed 19, separate Low and High starts, adaptive resolution off. Fixed views at 1280×720 at noon, 19:00 and 22:00, plus rain, storm and fog checks. The ten linked JPGs group related frames in reading order.
- First priorities are the dark Sunbowl lot, the new wall lamps that the courier can vault through, and Fernwood's missing walking surfaces. No permanent vehicle trap reproduced. Sawgrass has a legible night route through the park and both tunnels.
- On 27 matched view/time combinations per tier the renderer reported Low 67–115 calls and 635,488–974,705 triangles, High 73–132 and 667,717–1,024,100. Single-frame observations after camera placement. The largest triangle count on both tiers was looking north at the harbour beacon at noon.
- Review only. The scratch build was 3,266,774 bytes. No change to the game or shipped HTML, so no before/after rendering cost to attribute. The jumps below compare camera positions. Recheck proposed fixes against the +10% per-view ceiling on both tiers.
- Scale spot check at (−1015, 2). The courier fits the Mango Grove doorway closely and the front fence comes to about waist height. See [I-005](../collab/BOARD.md#L58) (`I-005-scale-audit.md`, review #81) for dimensions and lot planning.

## Findings (most important first)

1. **The Sunbowl car park loses its markings and jump approach at night.**
   - Where — West of the stands, x −985..−852, z −140..−60. Look north from (−930, −74) at 22:00. [01 · Noon and night above, High and Low at ground level below](I-008-img/01-sunbowl.jpg).
   - Evidence — The floodlights pick out the pitch and the wall lights pick out the sea edge. Between them the yellow arrows, parked cars and kicker sit in shadow. On a 1 m grid starting at the northwest corner, 10,564 of 10,640 samples (99.3%) returned zero from `K.lampMap.sample` on **each** tier. This measures local light contribution only. `src/world/keyCity.js:431–434` mentions lot lamps, but `src/world/key.js:164–173` places street and pier lamps. The stadium pool at `src/world/keyCity.js:146–149` is centred on the pitch.
   - Fix — Start with inward-facing lamps at the lot edges and light on the booth. Paint spill from the existing masts onto the eastern bays. Keep the centre arrows, take-off at (−965, −100), show cars and landing rectangle in `src/world/key.js:216–224` clear. Retest from the driver's seat on Low.
   - Size M · Suggested owner Codex.

2. **The courier can vault through the T-030 seawall posts.**
   - Where — Face west from the water at (−477.95, −53.15), climb onto the coping and vault inland. Repeat at z −60 for a clear rail. [02 · Approach and clear coping above, post and vault below](I-008-img/02-seawall.jpg).
   - Evidence — On Low, aligning with each lamp from 2.05 m outside the key gave 47 mantle-and-vault paths out of 48. On all 47 the courier's centre passed within 0.018 m of the pole axis in 1/60 s steps. The pole radius is 0.07–0.10 m. At (−1041, 150) there was no second move. `src/world/waterfront.js:65–73` adds the pole to the mesh and lamp list. `src/player/swim.js:30–35,70–71` builds the traversal query from rails, coping and world obstacles. The lamp shaft is missing from that query. The courier lands safely on the street side at x −481.4 in the east-wall example.
   - Fix — Add the shafts to the traversal query as narrow obstacles with no standing surface, using the existing lamp positions and occupied heights. Reject the approach before the first climb if it leaves no way past the pole. Check that a short sidestep restores both moves and the clear stretch at z −60 still works.
   - Size S · Suggested owner Codex.

3. **The Fernwood bandstand swallows the courier's skates. The pond carries a sedan.**
   - Where — Bandstand (−742, 22), pond (−742, 0), hill clearing (−790, 2). [03 · Bandstand, pond, ramp and a Mango Grove fence for comparison](I-008-img/03-fernwood.jpg).
   - Evidence — Walking from z 15 to 29 along x −742 stayed at y 0 through the 0.5 m platform. `src/world/keyCity.js:442–443` registers the posts only. The pond is two painted ellipses at `src/world/keyCity.js:86–87`. Walking x −765..−720 at z 0 produced 185 dry frames. The sedan crossed x −764..−718 at y 0 with 100 hp. The east–west path runs into the blue paint.
   - Fix — Register the bandstand's ten-sided top with a height function using `src/world/surfaces.js:30–36`. Give the path a visible crossing over the pond and define the remaining shoreline for walkers and wheels, or make the whole feature a painted plaza with a clear dry surface. Keep the jump landing west of the pond clear.
   - Size M · Suggested owner Codex for surfaces, Antigravity for the pond edge.

4. **Both districts change silhouette in a single step on approach.**
   - Where — Noon, looking south towards Glasswater from x −630, z −531 then −529, and west towards Sawgrass from z 350, x −464 then −466. Start farther out to reset the visibility flag. [04 · High, before and after each switch, cropped to the horizon](I-008-img/04-approaches.jpg).
   - Evidence — The two plain tower blocks gain windows and a new skyline at 380 m. At 300 m the park gains a tree line behind the causeway. The latter change is subtler but still draws the whole marsh. `src/world/districts.js:33–44` swaps both groups outright. The retreat thresholds are 420 and 330 m. Fixed camera probes used the normal view distance, independent of swimmer limits.

   | Approach over 2 m | Low calls / triangles | High calls / triangles |
   | --- | --- | --- |
   | Key north | 88 / 328,995 → 101 / 533,257 | 95 / 376,416 → 108 / 581,848 |
   | Park east | 98 / 614,770 → 108 / 746,308 | 106 / 657,973 → 116 / 795,271 |

   - Fix — Match the tower colours and window contrast first. Use the existing headland fade pattern at `src/world/districts.js:46–48` for the silhouette near the transition. Preserve the retreat margin. For the park, match the tree line in `src/world/parkWorld.js:1015–1017` before extending any draw distance.
   - Size M · Suggested owner Codex.

5. **The west clearing still has a flame in steady rain.**
   - Where — Sawgrass camp ring (−1012.5, 328.5). [05 · Noon, clear night, rain and storm](I-008-img/05-campfire.jpg).
   - Evidence — The [T-033 handoff](../archive/handoffs/T-033-sawgrass-night.md) says rain puts the fire out. At 22:00 the ordinary rain preset sets rain to 0.6 (`src/world/environment.js:52`). The multiplier in `src/world/parkWorld.js:1028–1036` leaves the flame at 0.10, above the 0.02 visibility threshold. The mesh and its lit flag stayed on. A storm and noon both turned it off. The warm pool and embers are separate at `src/world/parkWorld.js:502–505`.
   - Fix — Fade the flame to zero by the ordinary rain preset. Keep a dim ember bed if desired. Add rain to the day/night check at `tests/parktest.py:218–223`.
   - Size S · Suggested owner Codex.

6. **Two Mango Grove blocks have long stretches of unused back lawn.**
   - Where — West x −1070..−1031, z −33..35 and east x −967..−892, z −32..12. [06 · Both lawns, doorway and west lawn at night](I-008-img/06-mango.jpg).
   - Evidence — `src/world/key.js:125–140` puts the houses in street-facing rows. The lawn paint in `src/world/keyCity.js:88–94` continues right across the blocks. From (−1065, −6) the west block is a single field facing blank rear walls. Of 2,652 west-lawn samples, 2,613 receive zero local lamp contribution on each tier. On the street side, a walk at z 6.2 passes straight through the fence at x −1013.4. The panels at `src/world/keyCity.js:459–462` straddle the painted driveway.
   - Fix — Reserve the space for [I-005 and D-005](../collab/BOARD.md#L58-L59) before placing more props. Use the remaining depth for connected rear gardens or a lit footpath to Stadium Way. Align driveway openings and fence panels before giving the solid sections collision.
   - Size M · Suggested owner Antigravity, with Codex for collision.

7. **Navigation lights lose their colour cues in dense fog.**
   - Where — Halcyon markers at x −416.65 and −363.35, z 23 and 83, harbour light at (−483, 146). [07 · North and south at 150 m clear, 150 m fog, 50 m fog, then the beacon at 250 m clear and fog](I-008-img/07-markers.jpg).
   - Evidence — In clear weather the red and green pairs are distinct at 150 m along the channel. The green beacon is small against the skyline at 250 m. In full fog the bridge silhouette persists but the colour pair disappears at 150 m and returns by 50 m. `src/world/waterfront.js:206–219` uses ordinary halos. `src/world/environment.js:244` sets far fog to 95 m and `src/world/glow.js:29–32` fades halos to zero by 1.4 times that distance, about 133 m.
   - Fix — Treat this as a visibility decision. If the [T-030 reference distances](../archive/handoffs/T-030-waterfront-polish.md) should hold in fog, give only the five navigation lights a longer, dim falloff. Keep the street lights on the normal fog curve.
   - Size S · Suggested owner Codex.

## Checked and fine

- **Sawgrass at night.** [08 · Park by day and night, lot, picnic lawn, boardwalk and clearing](I-008-img/08-sawgrass.jpg). The T-033 counts total 68 across six groups. Repeating the path probe in `tests/parktest.py:179–211` at intervals of at most 2 m gave maximum distances of 6.1 m to a pool centre on the boardwalk and 13.1 m on main trails. No blocked trail samples or tunnel markers inside the lanes. Eight log seats. All nine walking legs around the loop and out and back on the two spurs stayed dry, with a maximum step down of 0.10 m.
- **Sedan.** Fixed 1/30 s vehicle updates, straight legs started separately at about 12 m/s, 23 m/s for the two jumps. Of 23 probes, 19 reached the target plane within 0.4 m or crossed it. The other four reversed free. The mid-lot island stopped the car at (−903.96, 315), with clear passes at z 310 and 321. The marsh margin at (−879.47, 389.61), house approach at (−1014.2, 5.77) and seawall at (−483.1, −60) also allowed over 20 m of reverse travel in 2 s. No permanent wedge found.
- **Roads and hills.** Both trestle directions and x −882 beside the rail held 100 hp, peak y 0.6. The causeway crown reached y 9.5. All four key edges, marina pier, plaza, pitch and kerb crossings at x −735 and −750 passed. The north–south line through Fernwood stayed flat. The hill data reserves the clearing (`src/world/key.js:113–116`), while the actual rise is the eastbound ramp (`src/world/key.js:217`, `src/world/surfaces.js:98–102`). The jump peaked at y 5.4 and finished at 93.4 hp. The dock overpass peaked at 5.74 and finished at 100 hp. These are controlled runs without a full traffic or damage tick.
- **Lagoon and marsh.** [09 · Dock approaches, flats, mangroves, spring run and arch](I-008-img/09-lagoon.jpg). Eleven open airboat legs finished at 80/80 hp, including both directions through the mouth, main and west channels, both mangrove segments, spring run, south flats and Halcyon span. Separate contact probes at the north causeway face (−816, 318), dock traffic (−839, 364) and firm bank (−900, 395) reversed 6.95, 6.12 and 5.50 m respectively along the main axis in 2 s. The first two cost 46 and 27 hp. The firm bank cost zero. The tunnel lanterns mark the sides without closing the channel.
- **Waterfront.** [10 · Submerged footing, north and east walls, dock yard](I-008-img/10-quay.jpg). No daylight under the rocks in the east-wall dive at z −60. Six sampled climbs per tier reached dry, clear land, including the kit bay at z 79 and the pole in finding 2. The 48 wall lights form separate pools. At z −147 the longest run with no local light was 24 m in 600 one-metre samples. The working yard and stunt run-ups need open space.
- **Placement and limits.** Both tiers returned empty lists for footprints, props on roads, doors, beach, parked cars and the park check. No page errors logged in the completed captures. These were targeted browser probes on software rendering. Real-GPU bloom, frame time and the full regression suite were outside this pass.

## Lead's decisions

*Decided 2026-12-20 by the lead.*
- **T-062** (codex sol): #2 vaulting through the seawall posts (and the lamp clips), #3 the bandstand eating the skates and the pond carrying a sedan, #1 the Sunbowl car park at night, #5 the campfire in rain, #7 the nav light colours in fog.
- **#4:** goes with I-007 #4 into T-054.
- **#6, the empty back lawns:** feeds the I-005 plot tables.
