# D-007 Halcyon, one street over the water

Agent: codex (astra) · Branch: `agent/codex/D-007-halcyon-knit` · Phase 2, T-037 · Design only · 2026-12-20

## Summary

- [D-003, decision 2](../archive/reviews/D-003-claude-growth-plan.md#leads-decisions) keeps both towns where they are. Build out **64 m from each shore** along Halcyon. Leave **52 m between quays**, narrowing to the existing **47.30 m** between fenders.
- Keep all 180 m of road, the 120 m arch, both gates and every route point. From a car the shop windows run up to the climb. From a boat the two lit corners frame the Spire.
- Four north-side buildings step from **48 to 36 to 30 to 26 m** going east. Two low lunch counters face them across the flat approaches. Keep the south open for the beach and the turn round the race buoy.
- The south wall steps back to **z 70** at the channel. A straight extension to z 90 would bury both markers and a story checkpoint.
- Keep the existing lane graph. Extend each town's foot traffic onto its own quay. Preserve the eleven boat and airboat grid columns under the bridge and the separate marina–park trip.
- Treat this as two edges of existing districts. Budget both together as one S addition, **≤4 calls, ≤15,000 triangles per near view, ≤2 MB unique geometry**, subject to the tighter per-view 10% rule.
- Freeze the plan first. Build models, movement and shore rendering in parallel. Join them before playtesting. T-036 is marked done, T-037 still blocked on the board.

## 1. What is there today

Measured on `bc7b421` with the installed Node modules. Coordinates are metres, (x, z), east is +x and south is +z. The survey strip is **−480 < x < −300, −150 ≤ z ≤ 150**. Heights are world y unless labelled otherwise. These are source and geometry measurements. The rendering targets in §4 are proposals.

### The crossing, west to east

| Place | Measured today | What matters for the cut |
| --- | --- | --- |
| Solano Key | x −1080…−480, z −150…150. East wall centred on −479.8, split at z 43.7 and 62.3. Kit bay z 76…92, warning, bench and life ring at x −484, z 74/82/94 | Keep the bay and its water approach from the south. |
| West landing | x −480…−450, z 44…62, y 0. Gate at x −478.5, posts at z 42.4/63.6. Lamps x −465 | 30 m of level shopfront street. |
| Arch | x −450…−330, centre z 53. Two 53 m cosine ramps, peak grade 28.2%, level crown x −397…−383 at y 9.5 | Keep the surface and slope. The 0.34 m mountable median has nine planter boxes every 12 m. |
| Structure | Main pier axes x −416/−364. Four pylons at z 42.65/63.35. Structure extends to z 41.1…64.9 and down to y −6. Twenty span lamps | The pier axes give the new quays a straight edge. Stop public walks short of the pylon and fender returns. |
| East landing | x −330…−300, y 0. Lamps x −315, amber pair x −326. Gate x −312, posts z 43.4/62.6 | Keep the hanging sign legible looking west. |
| Old town | x −300…300, z −150…150. West wall x −299.8, same road gap, kit bay z 16…32. Furniture x −296, z 14/24/34. Wall ends at z 78 where the beach rocks begin | The kit bay becomes inland. The wall lines used for traversal and the wall mesh have separate owners. |

Sources under `src/world/` — `layout.js`, `key.js`, `keyCity.js`, `edges.js`, `waterfront.js`, `causewaySpan.js` and `bridgeModels.js`. At layout creation there are **zero** overlapping `L.solids` in the open x strip. The deck is a curved surface, the median planters are props and the pylons have footprints. An empty building list here does not mean free space.

**Today's skyline.** In `makeLayout()`, Glasswater Tower (−650, −118) has body height 112 and the Solstice Spire (−519, −12) 113. Immediately on the avenue, the block at (−519, 26) is only 26 m and Hotel Mirabel opposite is 23.8 m. Across the water the first block starts at x −288, h 25.6, then Hotel Lumina 28.8 and Zigzag Threads 32. These are body heights, with roof surfaces at 27, 30.2 and 33.4 respectively. The step is a skyline envelope. The existing street already has lower neighbours on both sides.

### Roads, walkers and GPS

`roads.js` builds 60 nodes and 142 directed edges in the world. **No junction in the survey strip.** At z 53 the last signal is Glasswater Street (node 21, x −560), then node 0 (−291, straight through, no light), then node 1 (−200, signal). Edges 64/65 run 258 m between x −549 and −291, eastbound at z 55.3 and westbound at 50.7. Edges 0/1 continue 80 m to the next stop line at −211. Four painted lanes carry two AI paths. Halcyon Avenue's road rectangle ends at −480 and Lumina Boulevard's starts at −482. The back roads at z −4 and −68 end at the old shore.

The sidewalk graph in `actors/peds.js` ends at x −483 (z 41.4/64.6) and resumes at −286 (41.4/65). There is no ambient pedestrian link across the arch. The player can already walk it.

| GPS mode in `game/nav.js` | Cell | Open centres in strip | Crossing today |
| --- | ---: | ---: | --- |
| drive | 3 m | 360 | 60 × 6, z 45.5…60.5 |
| walk | 2 m | 810 | 90 × 9, z 45…61. Road cost 15, pavement 5 |
| boat | 4 m | 3,239 | depth >0.9 m, 11 × 5 through the throat |
| air | 4 m | 3,245 | depth >0.3 m here, special firm-ground rule in the park |

Count positive costs from `navGrid(L, mode)` at cell centres in the survey box. The six extra air cells are at the beach end. Both water grids use `inChannelX(x, 3)` on the padded crossing. The five affected rows are z 46, 50, 54, 58 and 62, each x −410…−370 in 4 m steps. Direct routes with no dashed tail measure **190 m** for drive and walk from (−485, 57) to (−295, 57), **60 m** for boat and air from (−390, 80) to (−390, 20).

The x bounds alone also catch Lantern Causeway nodes 54 (−320, 430) and 55 (−440, 410) in `links.js`. Those belong to the southern route.

### What fits under the arch

Three different widths matter. The two fender faces in `causewaySpan.js` give the **open interval (−413.65, −366.35)**. The model's marked channel is x −412…−368 (44 m). The grid's 3 m inset leaves 41.30 m before rounding to centres. The rib soffit at the flat crown is y 8.55, **9.15 m above still water**. It curves down towards y 4.4 at the springings. Never promise crown headroom across all 47.30 m.

`sea.js` sets WL to −0.6. Sample the hard shore profile with `bedAt` and `depthAt`. Depth is a gameplay mask as well as a water measurement.

| x | Bed y at z 53 | Depth at z 20 and 82 | Depth at z 53 |
| ---: | ---: | ---: | ---: |
| −480 | −2.000 | 0 | 0 |
| −450 | −2.801 | 2.201 | 0 |
| −420 | −3.380 | 2.780 | 0 |
| −413.65 | −3.456 | 2.856 | 0 |
| −412 / −368 | −3.476 | 2.876 | 2.876 |
| −410 / −370 | −3.500 | 2.900 | 2.900 |
| −390 | −3.740 | 3.140 | 3.140 |
| −330 | −2.801 | 2.201 | 0 |

Outside the opening the deck masks depth for 43 < z < 63. `pushFromSolids` uses z 43.5…62.5 plus the moving radius. In the opening the deck still counts as land overhead. `vehicles/boats.js` explicitly exempts wet channel points in `airFirm`.

**Who's on the water.** Waypoint bounds from `vehicles/boatmodels.js`, including the return leg. The AI steers towards the next point within 25 m, so these are control bounds, not a hull sweep.

| Boat | x | z | Relation to the work |
| --- | --- | --- | --- |
| Ferry | −760…150 | −278…−214 | North bay, ≥222 m north by z |
| Sail A | −250…120 | 282…345 | South-east |
| Sail B | −630…−405 | 282…318 | South, leave its Tidewell change to D-006 |
| Fisher | −1180…−1122 | −60…140 | West of Solano |

None runs through the arch. The through lane is for the player. The biggest owned hull is 16 × 4.9 m, draft 1.1. The Gladesrunner is 5 × 2.2 m, draft 0.1. Its rental slots are at x −776.6, z 165/171.5 and x −836.6, z 362.5/369.5. **There is no scripted airboat loop here.** The first-slot GPS trip measured 420.69 m, via (−650, 350) and (−658, 366), entirely west of this cut. Separately, `bridgetest.py` sends a rented airboat north through the arch from (−390, 80).

**Fixed points.** In `game/story2.js` the street run visits x −312, −390 and −478 at z 47. The jet ski goes from (−780, 252) through **Halcyon Pillar 2 (−420, 82)** to (40, 270). Its 7 m ring (`game/jobs2.js`) reaches z 75. The two physical channel markers from `waterfront.js` are at (−416.65, 83) and (−363.35, 83). Keep all three water points.

## 2. The two landings

**Start with the water.** Set the outer faces of the quay walls on the pier axes. A boat coming from the south sees both marker lights in open water, then the blue fender lights, then daylight between the buildings. Keep all new wall caps, piles, plantings and collision inside the following plan. No rocks at the noses.

| Reclaim, top at y 0 | West x | East x | z | Area, both sides |
| --- | --- | --- | --- | ---: |
| Main quays | −480…−416 | −364…−300 | 8…70 | 7,936 m² |
| South shoulders at the gates | −480…−448 | −332…−300 | 70…76 | 384 m² |

That is 8,320 m² gross. Subtract 2 × 64 × 18 m of existing dry road for **6,016 m² newly dry**. The 52 m canal has 2.35 m each side to meet the existing fenders. Keep the full fender interval free all the way from the north bay to the south. At z 70 the water opens to 116 m between shoulders just to the south, then to 180 m past z 76. There is **12 m** from the race centre to the closest new wall, 5 m beyond its trigger. The shoulders stay 2 m short of the beach rocks. No change to the north bay, fireworks wedge, piers or southern causeway.

Build a retaining face down to y −4 at exposed edges, with coping and rail set inland. Split the slab around z 44…62. Reuse the flat roadway and close the sides below the rising deck with cheek walls, stopping against the piers. Hide the now-buried approach supports. Keep a hard edge between the high road and low quay so a skater cannot step sideways from y 0 onto the climb. Let the existing pylons and navigation lights finish the walls.

### Frontage on the ground

| From west to east | x | z | Maximum top y | Street use |
| --- | --- | --- | ---: | --- |
| West gate | −474…−452 | 12…36 | 48 | Offices over a glass ticket hall, a cyan clock facing the gate |
| West nose | −448…−426 | 16…36 | 36 | Hotel with a stepped terrace and lit corner windows facing the boats |
| East nose | −354…−334 | 16…36 | 30 | Cream deco guesthouse with a coral stair tower inside the cap |
| East gate | −330…−306 | 12…36 | 26 | Two shopfronts below flats, striped awnings towards Lumina |
| South, west / east | −474…−452 / −330…−306 | 69…74 | 6 | Coffee hatch / evening ice counter, shutters and a thin canopy |

Six envelopes, **2,174 m²** of footprints. Include roof furniture within the caps. Use 3–3.5 m floors, recessed 2.2 m doors and 4–6 m storefront bays. At the flat ends 22 and 24 m of each 30 m approach have windows on both sides. Face the upper floors towards the climb, keep entrances on the level walks. Round each water corner with light and glazing. The 10 m between the last building and each quay edge is a viewing terrace. No new interiors, services, collectables or save entries.

The near tier is a row of shop lights at eye level. The next is the 48 → 36 → 30 → 26 m roof line below the 113 m Spire and within the old town's 32 m frontage limit on the east. Keep the existing 20 span lamps and four approach lamps. Use cool window bands west, warm individual bays east, one lit clock and the existing gates for bearings. Keep the line along z 36…44 free of permanent buildings for the future north-side Glideway approach. Its station and pier positions remain a phase 3 decision.

## 3. Making the joins work

**One plan.** Put the four rectangles, six lots, exterior wall runs, footpaths and two pairs of pavement openings in a pure `world/halcyon.js`. Derive exposed faces from the union with the old shores. No walls on shared seams. Keep `HX`, `KEY`, `CAUSEWAY`, `SPAN`, bridge geometry, town origins and the global navigation bounds unchanged. Install the plan, solids and roof surfaces with `makeLayout()` before any grid is cached. Keep lots separate from the procedural building arrays so a new shop cannot renumber existing venues or change a seeded block.

**Cut the old walls once.** Clip both facing wall meshes, rails, lamps, rocks and the old-town prop lines at x −298.95 over z 8…76. Trim the old runs in `player/swim.js` too. Move the displaced old-town 16 m kit bay with its furniture to the new east quay's west face, z 16…32, facing the water. Put the bench near (−360, 24) with room to sit and pass behind. Keep the key kit bay beginning at 76 and the tested swim-up at (−478.7, 79). Mitre that corner. Keep the waterfront inventory at 47 pieces, including the four approach rail inserts and both markers. Preserve the existing random sequence for untouched shoreline.

**Road and pavement.**

- Keep `ROAD_RECTS`, signals, traffic offsets, `spanY` and `spanSlope`. No turn, parking, driveway or spawn on the crossing. Leave a clear run at z 47 through both gates and the midspan checkpoint. Drive the crest fast and slowly both ways, check traffic pitch and get out on the crown.
- Open the stub parapets on both sides at x −464…−458 and −309…−303. These gaps miss the four kit rails, lamps and gate posts. Use flush paving and a change of colour at the kerb. Keep the arch barriers. Replace the blanket inter-island z clamp in `clampToWorld` with separate deck, opening and quay limits. Retain the vehicle margin and water-entry flags. Prevent sideways access through the closed rails from either side, including at grade changes.
- Take the north walks round the outside of the gate posts via z 39, the south walks via z 67.5. Join the existing sidewalk ends with short bends before the gates. Run the north walk along each front, turn back by the water along z 10 and return to the town. Turn the south walk back on its own side before the fenders. Keep a clear 2 m path past furniture and check both bends with the pedestrian avoidance radius. Use the existing crowd pool. No AI crossing of live lanes or walk on the hump.
- Give the player a continuous deck crossing at z 47 and 59. In walk GPS block links through parapets and across the height break, including diagonals and smoothing shortcuts. Allow transitions at the flat openings. Keep gates and planters clear of the chosen paths. The present grid only subtracts large low solids and does not understand rails. Retain drive costs. Compare the existing walk fixture in `navtest.py` and inspect any detour before accepting a new expected line.
- Paint the new land and lots on `hud.mapBase` and the large map beneath the road. Break the obsolete shore outline at the joins. Retain the causeway label on deck and use the adjoining town's zone off it. No new map pin.

**Water and saves.**

1. Include fill in dry land, `depthAt` (zero), swimmer and hull push-out, nearest shore and wave attenuation. Keep the overhead channel exception. Derive hull barriers from the **exterior** outline, with no hidden wall across a turn. Mirror `waves.js` on the GPU and use the same outline for foam in `sky.js`.
2. Preserve the surveyed bed under open water. Today `bedAt` derives its profile from `islandDist`. Feeding the new distance straight into that formula would change the centre depth from 3.14 to about **2.09 m** (26 m to wall). Keep the original shelf distance for bathymetry and a separate distance for the new surface shoreline. Test underwater seams and both tiers in rain.
3. Keep the existing arch mask and all 55 throat cells per water mode. The rectangles alone cover 368 formerly open centres in each water grid, leaving **2,871 boat / 2,877 air** before hull margins. Pad the new exposed edges by 3 m for routing, check the smoothed segments against those edges, and measure the final count separately. In particular the z 70 boundary must be solid. Keep x −390 through the crown as the preferred straight run. A 4.9 m beam gives a 2.352 m collision radius in `boats.js`. Sweep the whole row of hull circles at turns.
4. Retain the airboat wet-channel exemption, marsh rules, rental and return points. Test (−390, 80) ↔ (−390, 20) in both GPS modes and in motion, then the marina–park trip and a stop and reverse at the new wall. A boat starting at (−430, 80) heading north must still stop. Run the race approach from the south-west, collect the ring and turn east. Keep ≥10 m from new solids for every AI boat over a full loop.
5. Provide a swim-up and vault back on each outer wall clear of props, for example at x −440 and −340 on z 8. Use the existing coping traversal and retain the sealed span. Test pre-fill saves on the arch, afloat inside a new lot, and with only the bow overlapping it. `resumeAboard` already sends a dry centre to the berth. Check the full hull before accepting a wet centre. Keep the save schema unchanged.

## 4. What it can cost

**Measured geometry.** Summing position counts ÷ 3 from the five `bridgeModels.js` builders gives 1,968 deck + 3,252 barriers + 3,084 structure + 1,920 lamps + 816 glow = **11,040 triangles**. Running `edges.addCauseway` on a fresh layout gives the whole crossing, including those five, at **13,748 solid + 1,012 emissive = 14,760 triangles**, 1,594,080 attribute bytes, 33 glow points and one sign. `city.js` gives it independent solid, emissive, sign and glow batches. These geometry counts exclude sprites, the sign face and extra render passes.

**Incremental ceilings for both banks together**, Low and High independently. The first line takes precedence if a named view sees both banks in detail. The 10% limit always applies to the actual submitted totals, including any culling or shadow changes.

| View | Added calls | Added triangles |
| --- | ---: | ---: |
| Both banks detailed, including `bridge`, `key-east`, `crown`, `west-wall` and the two water approaches | ≤4 | ≤15,000 |
| One detailed bank and one silhouette | ≤2 | ≤8,000 |
| Both distant | 0 | ≤144 |
| `street`, `rain`, `quiet` | target 0 | use the applicable visibility row above |

- Aim for zero extra batches. Append each bank to its town's existing solid, emissive and glow arrays. Use `aWin` on key solids only. Keep the independent bridge group. At 380/420 m × `VIEW.far` swap each bank with its parent. Add at most six boxes per side to existing silhouettes. Avoid expanding the parent visibility radius and waking an entire district earlier.
- Allow 4,500 triangles per bank for buildings and 2,500 for walls, paving and lights. Leave 1,000 combined for transitions and render overhead. If a view exceeds its allowance, simplify window reveals and rail repetition first. Check actual shadow passes before spending the reserve.
- **Memory** at 15,000 non-indexed triangles × 3 × 40 B including a window scalar is 1.80 MB. Cap unique retained geometry including far boxes at 2.00 MB on CPU, allow a similar GPU copy, no new textures. No larger grid or extra search workspace. Today's four cost/component buffers sum to 2,849,562 B and shared work is 6,818,040 B after routing in all modes. Use analytic edge tests for nav. Target ≤40 ms combined desktop build time, split work to the active boot scheduler's limits.
- **Gate** each slice and the combined result against the pre-T-037 build. For each camera and tier allow the smaller of the table and 10% of baseline, separately for calls and triangles. Keep the phase total under review against D-003 and R-001. D-007 changes no runtime data. Expected bundle and frame deltas are zero for this document. No browser baseline or implementation timings were taken here.

## 5. T-037 in build order

Sizes S, M and L indicate engineering effort. Paths beginning `world/`, `game/`, `player/`, `vehicles/`, `actors/` or `ui/` are under `src/`. The new files use the Halcyon name. Reserve the shared files on the board before work starts.

| Order | Size · member / model | Files owned | Deliverable |
| --- | --- | --- | --- |
| 1 | S · codex astra | `world/halcyon.js`, `tests/halcyonplan.mjs` | Freeze the bank union, cuts, lots, paths, side IDs and builder inputs. Assert areas, setbacks, channel and mission clearances. |
| 2 | M · antigravity | `world/halcyonModels.js`, `tests/halcyonmodels.mjs` | Six procedural envelopes, corner lights, quay and cheek-wall kit. Return geometry and anchors. Check bounds and triangle limits in isolation. |
| 3 | L · codex sol | `world/layout.js`, `world/sea.js`, `world/waves.js`, `world/sky.js`, `player/swim.js`, `vehicles/boats.js` | Land, solids, roofs, clamps, traversal, shoreline, hulls and resume. Keep the bed and arch exceptions. |
| 4 | M · codex sol | `game/nav.js`, `actors/peds.js`, `ui/hud.js`, `ui/bigmap.js` | Grid barriers and smoothing, pavement paths, zones as displayed on both maps. Read the plan from 1. |
| 5 | M · codex astra | `world/halcyonWorld.js`, `world/edges.js`, `world/keyCity.js`, `world/waterfront.js`, `world/districts.js` | Cut old walls, relocate kit bay, assemble both banks in parent batches, join stubs, lights and silhouettes. Check placement against 3 and 4. |
| 6 | M · codex sol | `tests/halcyontest.py`, `tests/viewperf.py`, `tests/README.md`, `README.md` | Capture baseline, compare integrated routes, physics, saves, culling and budgets. Document the waterfront and checks. |

**Parallel work.** After 1, run 2, 3 and 4 independently. Start 5 against the agreed model outputs, finish after 2. Start 6's baseline against the unchanged game. Integrate 3–5 together before enabling play on the new land. Run 6 again with everything present. One writer per file. Coordinate with T-039/T-040 and Tidewell on the shared world files. No new region registration, road graph edits or story edits in these claims.

**Acceptance run for 6.**

1. Build with `npm run build`. Check boot and first arrival from both towns and by boat. Inspect low and high detail along both sight lines at noon and in rain at night. Check no missing quay on a silhouette swap.
2. Sample the table in §1 again. Check the unchanged drive graph, 55 wet throat cells per mode, dry fill, hull margins, direct crossings, the park route, the two swim exits and every street and water checkpoint in motion. Run pedestrian loops past both gates without entering traffic. Verify loading a pre-change save at each location in §3.
3. Require empty `debug.footprints()`, `debug.propsOnRoad()`, `debug.doorCheck()`, `debug.beachCheck()` and `debug.parkedCheck().bad`. Run the two Node checks, the new playtest and the full regression set, especially `bridgetest`, `waterfronttest`, `vaulttest`, `navtest`, `parktest`, `savetest` and `popin`.
4. Run `tests/viewperf.py` on matching builds with all seven existing views and two more cameras at (−390, 2, −20) and (−390, 2, 115) aimed at (−390, 5, 53). Record calls and triangles by tier, frame and JS times, `debug.mem()` cold and after visits, `debug.bootTimes()` and `dist/index.html` byte growth in the handoff.

## 6. Risks and open questions

- **Midspan checkpoint.** Reproduce on the baseline first. `story2.js` gives the foot point (−390, 47) no y. `jobs2.spot` defaults to 0 and `missions.js` compares focus height with a 3 m vertical tolerance. The deck there is 9.5 m. This looks like a pre-existing miss from source inspection. If confirmed, should the lead schedule a separate height-only fix before T-037? Keep x and z fixed.
- **Crossing on foot.** The proposal keeps today's shared deck for players and turns ambient walkers back at the quays. Does the owner want a protected through footway now? That would require a new deck section around the lamps and pylons and another clearance review.
- **Roof line and rail.** Approve 48 m at the west gate and the 8 m north-side building setback, or reserve more space now for the future station? Check the approach from the Spire before freezing the silhouettes.
- **Loading and water.** A late collider, a cached grid built too soon, a leftover seawall or a wet hull saved across a new corner can all look fine from the road. Test first arrival and reload from the water before signing off.

## Lead's decisions

*Decided 2026-12-20 by the lead.* Accepted as T-037's plan:
- 64 m of fill from each shore, a 52 m channel (47.30 m between fenders), all 180 m of road and every route point unchanged;
- the north step 48 → 36 → 30 → 26 m, the south left open for the beach and the race buoys;
- an S budget: ≤ 4 calls, ≤ 15k triangles per near view, ≤ 2 MB of unique geometry.

1. **The midspan checkpoint:** a separate small fix now, **T-055** (codex sol). Give the story foot point at (−390, 47) the deck height. Check it first on the baseline, and keep x and z fixed. It isn't tied to T-037.
2. **A protected through footway:** not now. Players share the deck as today; ambient walkers turn back at the quays. The owner can ask for it later.
3. **Timing:** T-037 is built after Tidewell's TW8, so the two Lantern/Halcyon file sets never overlap. Its models wait for D-005 like Tidewell's.
