# TW12 · Tidewell Key acceptance

**Hold milestone sign-off.** The island, both landings, depth, night lighting, town, jobs and all twelve photos work in this build.
The driver horn assertion failed at Lagoon. TW13 passed its own budget tour, but the assigned branch predates that integration.
The [TW1 frame](../../src/world/tidewell.js), [frozen measurements](../collab/handoffs/TW1-tidewell-frame.md) and [D-006 §§2–6 and decisions](../archive/reviews/D-006-codex-tidewell-key.md) are the references.
Reviewed `9a2148d` plus TW12 text changes on `agent/codex/TW12-tidewell-accept`.
The [handoff](../collab/handoffs/TW12-tidewell-acceptance.md) records the run. Proposed board rows are at the end.

## Milestone evidence

One local production build, Chrome with SwiftShader, eight Python scripts in the requested order.
The table counts printed checks. A failed assertion makes its script fail even when later checks pass.

| Script | Passed | Failed | Exit |
| --- | ---: | ---: | ---: |
| tidewelltest | 19 | 0 | 0 |
| tidewellplay | 31 | 0 | 0 |
| tidewellfauna | 70 | 1 | 1 |
| tidewellstory | 54 | 0 | 0 |
| tidewellboats | 26 | 0 | 0 |
| tidewellmodels | 69 | 0 | 0 |
| i18ntest | 47 | 0 | 0 |
| smoke | 23 | 0 | 0 |
| **Total** | **339** | **1** | **7 of 8 scripts passed** |

No page errors were reported. Smoke returned empty arrays for `footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()` and `parkedCheck().bad`. The language checks covered English and Chinese place names, old boat pins, the 1280 × 720 desktop flow and the 390 × 844 touch flow.

## Land, roads and landings

- **Frame matches.** The registered class L district T in Reeds uses the twelve-vertex clockwise outline of 40,266.5 m² within x −585…−305 and z 338…492. Ground is 0 m and water −0.6 m. The north-facing 32 × 28 m inlet remains water. The map paints Main over the fill. T1–T5 resolve to 船台湾, 拍卖码头, 水塔广场, 轮班街 and 晨光里. The Chinese atlas retains the smaller English sign name below 潮井岛.
- **Plots match.** The yard, bow on the ways, exchange, two net sheds, four paired houses, two court wings and burger window use the TW1 plots. The model check found 51 colliders at registration, clear counter approaches, an open x −530…−514 strip and free space at the north pavement warp (−326,422). Yard doors clear a 2.26 × 2.84 × 4.76 m van. House doors are 2.15 m with 2.40 m surrounds under the adopted scale standard. The court keeps the 10 m breezeway and 3.3 m floor pitch. Only the tank exceeds 12 m.
- **Joins match.** In `world/links.js` all three offsets −6/0/+6 must be over 5 m inland. TW1's raw 998…1268 becomes 1004…1262 after 6 m wet dilation. The run saw wet/dry/dry/wet at 1003/1004/1262/1263. The cut between 1003.5 and 1262.5 spans 259 m inside the surveyed shore crossings at 991.69 and 1276.16. The two short deck tails remain. Ray probes confirmed +0.02 asphalt and +0.16 kerbs at both tapers. A sedan crossed both ways.
- **Streets match with a reservation issue.** Main keeps ±2.2 m lanes, 5 m half-width, walks widening from 1 to 3 m and gateway posts at ±9 m. Vertex 7 at (−440,410) has 8 m half-extents, a 30 s cycle, four signal heads, four stop bars and two crossings. The 8 m Market bend ends at (−400,352), 7 m short of the gate. The southern loop returns at (−360,423.33) with yield markings, the bays sit at z 457 and the drive grid still ends at 462. GPS completed Main, the bend to the loop and yard to court without tails.
- **North reserve needs coordination.** `tidewellWorld.js` places Market lamp posts 5.1 m off its centreline. The first at (−434.9,393) falls inside both 10 m reservations. The second at approximately (−418.1,373.0) is near the straight chord. The code checks posts against solids but does not exclude the spur reserve. These are movable fixtures. The final spur is still deferred.
- **Exits match for the tested approaches.** Both sides at s 1080 and 1210 are retired, leaving 29 link exits including both sides at 1325.29 and 1369.29. The seven new wall exits comprise both inlet walls, north, east, two south and west. All seven passed a swim from 7 m out, a touch prompt and a dry climb. This does not cover every fall into the current from a seam or open leaf.

## Lagoon and the bay

The west link still ends at (−880,309). The call range starts at 1282.29, 19.79 m after the join. The first stop at 1322.29 is 59.79 m past it. Gates at 1330.29/1364.29 and hinges at 1336.29/1358.29 leave the original 22 m gap. The 18 m approach narrows to 15 m after two 3.5 m hinge exclusions. Actual passage requires lift >0.92.

**Depth meets the centreline target.** `sea.js:mouthBed` lowers the shallow first leg with a 4–9 m taper. TW1's 1.638 m minimum near (−743.2,363) improved to 1.75 m across 4 × 201 samples, 0.05 m above target. Closed lift and fill measured 0 m. The slip head at (−520,362) measured 1.51 m, outside the approach target. Both boat grids found a fully wet 184 m route from (−666,397) to (−520,354), 152 m straight, ratio 1.21 and five points. The timings were 180.3 and 138.5 ms. Both craft crossed in both directions, 4/4. The GPS endpoint is in the inlet. Repair was exercised separately at (−509,354), by the east ladder at (−504,354).

**Driver call unresolved.** In [tidewellfauna.py lines 197–218](../../tests/tidewellfauna.py#L197), a sedan at s 1306 passed `canHonk()`. Immediately after B the combined predicate “camera off and Lagoon no longer closed” returned false. The later open state follows a separate `ask('lagoon', 120)` and simulation steps. It cannot prove the horn worked. In `lanternCauseway.js`, `carHorn` consumes the key during an update and `stepBridge` handles the warning. A premature read is plausible. The assertion did not isolate the two conditions or log the request, so the cause is open.

**Routes pass the measured bounds.** All four loops at 20/30/60 Hz completed five laps with and without a player ahead on each closing leg. That gives 24 cases, 120 laps, 60 expected slowdowns and zero spurious warnings or horns. Each cell below gives minimum swept shore clearance / minimum sampled depth in metres, clear run → player ahead. Required depth includes a 0.20 m draft margin.

| Route | Required depth | 20 Hz | 30 Hz | 60 Hz |
| --- | ---: | --- | --- | --- |
| ferry | 1.60 | 523.11/1.83 → 529.63/2.18 | 523.17/1.83 → 529.66/2.18 | 523.22/1.83 → 529.70/2.18 |
| sailA | 0.70 | 61.32/2.39 → 61.30/2.39 | 61.42/2.39 → 61.43/2.39 | 61.44/2.39 → 61.45/2.39 |
| sailB | 0.70 | 25.70/2.17 → 33.18/2.37 | 25.67/2.17 → 33.21/2.37 | 25.74/2.17 → 33.24/2.37 |
| fisher | 1.10 | 574.04/2.03 → 574.04/2.03 | 574.14/2.03 → 574.14/2.03 | 574.14/2.03 → 574.14/2.03 |

The southern sailB loop matches TW1. [TW5](../collab/handoffs/TW5-tidewell-boats.md) also shifted two western ferry waypoints to clear Solano. The route replay samples the live bed at ≤2 m hull spacing. Its continuous clearance bound uses the TW1 polygon. TW13 separately observed that all 51 live collision boxes lay inside that outline with all corners at least 1.19 m inland and none crossing the slip. This supports the same lower bound against those solids. The separate dolphin path was outside this run.

## Town, story and photography

- The $75 repair applies once to the stopped active hull. The fish exchange offers a $12 plate and $5 lemonade. The burger window takes foot and stopped-car orders for a $14 meal or $7 shake. The public 06:06 alarm leaves the Solano inn slot alone. The west-facing seat offers 19:30 and 22:00 and releases time control on standing.
- **Gallery decision.** D-006's closing decision deferred access, while its TW9 row requested a return. TW9 shipped a working lift to y 18 and back. Both transitions passed. The model has rails, but the registered tank colliders cover the column, terminal and legs. Edge containment was not exercised. TW10 moved Opening Time to the walkable West Wall (−581,403) facing (−650,12,360), retaining the saved tag. Both bridge poses worked.
- Two pelicans, four skimmers and four hermit crabs supply eight actions. Each species fled and resumed. Five pins, four vistas, all 12 new cards in a 44-page album, bad time, wrong chapter, obstruction, repeat shots, touch, keyboard, export and Continue passed. The chapter pays 12 × $300 + $1,500 = $5,100 and Early Riser once.
- After Solano Regatta, Reels on Wheels, Wake-Up Call and A Fresh Coat paid $900/$500/$700 once each. The 240 s road leg, ring progress on reload, post-dawn retry, two album-independent photos and unchanged main progress passed. The route test samples rings, so it does not establish the full drive time with a bridge delay. Schema 7 and `EVENTS_ON = false` remain in source.
- **Chinese.** The address book supplies Chinese place names, while the catalogue covers the 102 missing extracted keys plus computed captions, directions, menu greetings and hints. Two shared keys still need context. The album action `LIFT` shares the elevator translation 电梯. The complete pelican prompt says 起飞, but the standalone card action in `park.js` cannot distinguish the two. The First Light touch button reuses the TW4 job title 叫早还是叫价. The badge strip joins all badges into one text node, so the single 早起鸟 entry cannot cover every combination.

## Night and performance

**Night passes the measured checks.** Amber pool spacing was 32.97–33.00 m against 30–35 m. The furthest sampled road point was 17.24 m away against a 20 m ceiling. Green pools connect both inlet corners and all three shutters. South Wash sits outside every pool and the far windows stay dark. The tank has a cream band and an amber glow pulsing for 0.34 s per 2.4 s cycle. The distant silhouette retains the two roof ridges, slip and 30 m tank. The Night Shift shot worked at 22:00. Relative skyline brightness, reflections across the seams in rain and legibility from 600 m still need visual review.

**Static district passes in isolation.** Live registration took 4.5 ms, creation 0.1 ms and progressive detail 3,824.3 ms elapsed including other frames. The separate model run measured 5.90 ms registration, 815 yields, 9.10 ms longest detail step and 83.30 ms total work against 200 ms. Live and isolated inventory agreed on 2,297,428 geometry bytes, 86,240 light-map bytes and 22,715 triangles (21,505 solid + 1,210 emissive). This fits the 6,000,000/250,000 byte targets and 9,000,000 byte class ceiling. The isolated district used 37 quay instances and added zero nav cells. GPU geometries/textures returned from 0/0 through 4/1 to 0/0 on both tiers.

| Isolated draws, calls / triangles | Low | High |
| --- | --- | --- |
| Kit sample, merged | 0/0 → 3/12,012 | 0/0 → 3/12,012 |
| East, auction, Lagoon, south and tower separately | 0/0 → 3/22,715 | 0/0 → 3/22,715 |
| Far at 600 m | 1/672 | 1/672 |
| South with silhouette overlap | 4/23,387 | 4/23,387 |

The isolated draws fit class L (10 calls and 160,000 triangles). The registry scales the 210–240 m fade and 240/270 m show/hide distances by `VIEW.far`. On retreat, the local bird reach uses 240 m from the animal or home, so some birds can remain during the fade. Include that overlap in the cumulative check.

**Live feature increments.** Each cell gives calls/triangles with the feature hidden → visible in the same scene. The first five rows measure wildlife and the last four measure story actors and lettering. All 18 comparisons passed the 10% limit. Wildlife added 2 calls and 1,968 triangles per view (at most 1.89% and 0.30%). Story peaked at the inlet with 3 calls and 2,774 triangles (3.75% and 0.36% rounded).

| View | Low | High |
| --- | --- | --- |
| east | 107/658989 → 109/660957 | 107/660159 → 109/662127 |
| auction | 111/1038676 → 113/1040644 | 111/1039846 → 113/1041814 |
| lagoon | 124/1065285 → 126/1067253 | 124/1065285 → 126/1067253 |
| south | 131/1063365 → 133/1065333 | 131/1063365 → 133/1065333 |
| tower | 106/658565 → 108/660533 | 106/659735 → 108/661703 |
| yard | 123/1056948 → 125/1058336 | 123/1056948 → 125/1058336 |
| inlet | 80/761612 → 83/764386 | 80/761612 → 83/764386 |
| exchange | 110/1036196 → 111/1037582 | 110/1037366 → 111/1038752 |
| court | 67/629145 → 68/630531 | 67/629145 → 68/630531 |

**TW13 meets the frozen gate on its measured build.** TW12 adds no geometry or render passes. The requested eight scripts exclude viewperf. The local Git history now includes the TW13 handoff at `fdd0bc8:docs/collab/handoffs/TW13-tidewell-perf.md` (base `b59485d`). The test checkout at `9a2148d` still has TW8's world builder. The following medians compare the [TW8 tour](../collab/handoffs/TW8-tidewell-live.md) to the separate TW13 round 2 tour with multi-draw. These are prior measurements.

| Tier | Former miss | Metric | TW1 → TW8 → TW13 | TW13 delta | Limit |
| --- | --- | --- | ---: | ---: | ---: |
| Low | tw-fade-in | calls | 76 → 83 → 82 | +6 | +6 |
| High | tw-tower | calls | 106 → 114 → 105 | −1 | +6 |
| High | tw-auction-sunset-closed | calls | 115 → 123 → 113 | −2 | +6 |
| High | tw-lagoon-sunset-closed | calls | 122.5 → 132 → 124 | +1.5 | +6 |
| High | tw-fade-out | calls | 84 → 91 → 90 | +6 | +6 |
| High | tw-auction-sunset-open | triangles | 1,034,813 → 1,086,272 → 1,045,326 | +10,513 | +48,000 |

The tighter limit takes the smaller of floor(10% of baseline) and +6 calls or +48,000 triangles per tier and view. TW8 passed 122/128. TW13 passed 64/64 Low and 64/64 High, 88/88 samples overall and 176/176 general 10% comparisons against both TW1 and TW8. Peak growth against TW1 was +7.89% calls and +7.00% triangles on Low, +7.14% and +6.07% on High. The two fade views above have no spare calls. The tour includes 24 standard samples including bridge, crown and west-wall. Neither the TW13 report nor the feature toggles above establish cumulative costs with every subsequent merge, the fallback without multi-draw or a nearby save preloading detail.

**Other integration evidence.** The local T-091 claim at `ed45609` records a Sawgrass → Palisade sedan stopping at s 14 and a bus at s 196 on the far return. The local two-landing sedan pass covers a shorter stretch. Track that existing issue separately from the s 1306 horn observation.

## Proposed board rows

The first row addresses the failed check. Other rows separate integration coverage, design decisions and copy that needs distinct runtime keys.

| ID | Task and acceptance | Owner | Status | Branch | Files to claim | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| TW14 | Trace the Lagoon driver horn at s 1306 after the final photo. Verify B leaves the camera down, increments the horn count and enters warning after an update without a forced request. Verify boat priority and queue release. | open | todo | — | `tests/tidewellfauna.py`, `src/world/lanternCauseway.js` if needed | Log request, camera and state separately. Keep the open-photo check independent. |
| TW19 | Confirm cumulative headroom against TW1 and R-001 on the combined release candidate, including both fade directions, the fallback renderer and near-town Continue. | open | todo | — | performance handoff | Retain TW13 results. Include boot and post-tour memory, temporary peaks, rainy night and floor-device checks of ≤512 MiB, ≤8 s to title and ≤1 s arrival hold. |
| TW15 | Complete landing coverage with a bus both ways, pedestrian crossings, seam and raised-leaf falls before the 150/205 m limits, and old car and boat saves on new fill. Verify spawn to town, each door, the berth, both offshore story markers and the timed road leg with a lift delay. | open | todo | — | `tests/tidewelltest.py`, `tests/tidewellstory.py` | Coordinate return coverage with T-091. Preserve seven wall exits and four Lagoon exits. |
| TW16 | Resolve Market lamp placement with the spur plan. Clear both ±10 m reservations or explicitly designate movable fixtures. Retain ≤20 m to a pool. | open | todo | — | `src/world/tidewellWorld.js`, `tests/tidewellmodels.py` | Coordinate with T-037 before fixing piers. |
| TW17 | Decide whether the gallery stays open. If retained, verify all rails stop a walk off the 18 m deck and both lift directions work by touch and keyboard. Keep West Wall and the photo ID stable. | lead | decision | — | `src/game/tidewell.js`, `src/world/tidewellWorld.js`, `tests/tidewellplay.py` | Reconcile D-006 decision 1 with its TW9 row. |
| TW18 | Give pelican takeoff and the desk button separate display keys, translate badges individually and cover the computed album copy. Verify 起飞, 电梯, 叫早, 叫早还是叫价 and 早起鸟 alongside another badge. | open | todo | — | `src/game/park.js`, `src/game/tidewell.js`, `src/i18n/zh.js`, `src/i18n/strings.en.json`, `tests/i18ntest.py` | Keep the stored badge and job IDs unchanged. |
