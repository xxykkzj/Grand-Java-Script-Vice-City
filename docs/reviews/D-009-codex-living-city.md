# D-009 · A living city

**Summary · 20 Dec 2026 · Codex**

Watch the 06:50 bus drop off Sunburst’s clerk on Back Avenue 2. At seven the sign flips. A van pulls in and the first customer learns where the neighbours are meeting. Come back after closing and the clerk is waiting for the bus home.

Give regulars a share of the existing crowd and fleet. Open three rooms on two islands. Give Tidewell a dawn shift at its own counters. Keep the water between islands open.

**P1–P6 are provisional decisions for the lead.** Every row inherits its section's status. Measurements and existing behaviour describe `c2bc81a`.

## P1 · Provisional — one clock and a small cast

`world/environment.js` advances one game minute per second at normal speed. `game/saves.js` already keeps day, time and weather. Derive Monday from day 1, weekday from `(day - 1) % 7` and each regular's clothes and route from stable role and site IDs. Use half-open hours, attributing overnight shifts to their starting day. Freeze on pause or arrival hold. On sleep, fast-forward or reload resolve the current interval once. Never replay missed errands or write new save fields.

`actors/peds.js` instances 52 street slots, drivers and a separate 27-person beach pool. Old Town and Solano walkers follow signals, use seats, gather outside Prism and the Flamingo, hurry or shelter in rain and flinch or flee. `actors/beachgoers.js` already has morning runners and a Coconut Shack line. `world/streetscape.js` supplies real stops. Keep the same role from stop to counter.

Borrow at most 12 **within** the current weather/hour target, nearest two sites within 80 m. Plan at 4 Hz, at most three actors per frame, interpolate with existing poses. Beyond 100 m release unseen slots and retain only timetable data. Reserve a short checked path per site, including signal edges. Never move a visible actor by reassignment. Give service staff first pick, then queues, then pairs. All costs below are proposed incremental CPU caps per frame at peak occupancy. Reuse poses and batches. No new pedestrian meshes.

| Routine | What the player sees | Max borrowed slots · ms |
|---|---|---:|
| Keeper | Arrive ten minutes early by bus or on foot, turn the sign, cross the threshold. Match the indoor clerk's colours. Reverse at close. Hours control access even if the walker is late. | 1 · .03 |
| Shift | Tradewind staff clock in at 06:00, point down the quay at the 14:00 handover and leave at 22:00. | 2 · .04 |
| Dawn | 05:30–07:30, a pair warms up on the promenade, runs to the pier turn and stretches. Leave the sand group alone. | 2 · .02 |
| Night | 20:00–01:00, pairs drift between Prism and the Flamingo and peel off to a cab. | 4 · .03 |
| Queue | Three side marks, one advance per completed service or bus stop. Leave a 1.5 m clear path past the ring. Overflow walks on. | 3 · .03 |
| Conversation | Two idle neighbours alternate a look and a hand gesture, then part after six seconds. | 2 · .02 |
| Player | One regular nods within 3 m, then waits 30 s. Yield to fast approaches. Existing scares release both partners and all reservations. | reuse · .02 |
| Rain | At rain > .30 move the tail under cover, resume below .15. Storm cancels outdoor gatherings. | reuse · .02 |
| Gathering | Turn two locals towards the host, then send them back to their routes in sequence. | reuse · .01 |

Safety overrides everything. Exclude seats in use, beach actors, story cast and event locks. No harm to people or animals. Give a blocked walker five seconds to yield, then abandon the errand at the last safe node.

## P2 · Provisional — services with a visible end

`actors/traffic.js` has 36 road cars, four bikes and six patrol slots, lane following, signals, bridge holds and pursuit. `vehicles/types.js` already weights types by hour and district. Assign one eligible vehicle per row inside those caps. No added fleet or separate passenger pool. Times below are game hours, dwell is in simulation seconds.

| Service | Route and completion | ms/frame |
|---|---|---:|
| Delivery | 07–10, one van pulls into a checked Sunburst forecourt bay. Driver hands over a slip for 6 s, then the van rejoins. Missed drop never blocks service. | .03 |
| Bus | 05–23, loop Back Avenue 2 via `L.busStops` near x −75 and 65. Aim for 06:50 and 21:10. Brake, wait 5 s, exchange one walker out of sight at the door, clear the line. | .05 |
| Taxi | 19–02, accept one wave at Prism or Mirabel. Stop 4 s, extinguish the roof light and leave with the rider. | .03 |
| Coast Patrol | Alternate marina and docks beats at noon. Release the route immediately to existing chase logic, resume at the next junction when clear. | .02 |
| Boats | `vehicles/boats.js` loops four routes and already times Marigold at 18/22. Dispatch the ferry from its western waypoint at 06, 12 and 18. Send the fisher out at 05 and 15 for one circuit. | .03 |

Choose only clear berths or kerbs away from signals, driveways and crossings. Skip occupied stops, cancel on damage or takeover, release every waiting slot. Keep following traffic braking. Never accelerate to recover lost time. Loiter clear of the channel between trips, skip missed departures and leave Marigold and TW5's sailB route intact.

## P3 · Provisional — three doors worth revisiting

`world/layout.js` and `world/backRow.js` already connect dining, shopping, homes, a salon and more. `game/places.js` builds rooms on demand, keeps three in its cache and shares use spots with `game/venues.js`. A Palisade counter can have a ring without a room. Count only spaces the player can walk through.

| Existing frontage · new key · hours | Inside, using the current action and menu controls | Max calls / triangles / unique MiB / ms per frame |
|---|---|---:|
| Sunburst Bodega & Fuel · `sunburst` · 07–21 | Match a delivery slip to one of three crates. The clerk puts the right produce on display and gives today's tip. | 6 / 9k / 1.25 / .06 |
| Spin Cycle's laundry door · `spinwash` · 06–22 | Start a washer and pair two lost socks while it turns. The attendant pins the matching pair above the drum. Leave the diner door alone. | 7 / 12k / 1.75 / .08 |
| Hotel Mirabel, Solano · `mirabel` · lobby all day | Sort a postcard into the right cubby by its view. The night porter gives the next gathering's time and place. | 8 / 15k / 2 / .10 |

Count fixtures, staff and all passes per room. Use one visible clerk per site, swapping street and room representations at the threshold. Merge static parts, share the atlas and dispose on eviction. Use measured door normals, a clear exit and the existing camera. At close flip the sign, show next opening on approach, let anyone inside finish and leave. Keep current story, home, food and save access unchanged. New keys fit the save validator and restore outside. Reset puzzles on exit, with no persistent reward.

## P4 · Provisional — a week worth following

Show today and tomorrow at Sunburst and Mirabel. Use the existing interaction hint on approach, translated place names in Chinese UI and English shop signs. One local scene at a time, within P1's pool. No mission marker, cash or timer. Suppress during jobs, scenes and pursuit. Leave `game/events.js` at `EVENTS_ON = false` and preserve the independent every-third-night fireworks in `world/fireworks.js`.

| Day · hours | What changes | In rain |
|---|---|---|
| Mon 06–08 | Promenade runners finish at Spin Cycle for towel day. | The attendant sorts socks indoors. |
| Tue 14–16 | Tradewind shift trades crate guesses. The last worker gets the delivery right. | Huddle at the warehouse door. |
| Wed 17–19 | Mirabel guests swap cards on the steps. Pick the skyline they recognise. | Move to the lobby. |
| Thu 05–07 | Tidewell's First Light wake-up leads to the exchange. Dockhands bid for breakfast. | Use the covered counter. |
| Fri 20–23 | Prism regulars practise a step, then teach the queue. | Pairs take turns under cover. |
| Sat 18–20 | At Starboard Marina two skippers mime the week’s biggest catch. | Compare stories at the bait shop door. |
| Sun 10–12 | A Sunburst produce tasting draws a line. Sort the featured crate. | One at a time under the canopy. |

Until Tidewell is ready, Thursday follows the 06:00 Spin Cycle opening. Keep First Light public, the yard on repair and story duties and the gallery deferred.

## P5 · Budget — measured here, allocations provisional

My local Chrome/SwiftShader sample, 960×540, seed 9, 10 warm-up + 20 measured frames. The [stock 12-view sweep](../collab/handoffs/D-009-living-city.md) can catch progressive holds. The table uses a second run of `tests/viewperf.py`'s sampler **after** `worldFullyBuilt`, rejecting held frames. Times to title and full are navigation-relative ends from `debug.bootTimes()`, including the title probe and paused fill for full. Resource totals are `debug.mem()` geometry plus textures.

| Tier | 08:00 street median calls / triangles | JS / crowds ms | MiB at title → full | Title / full s |
|---|---:|---:|---:|---:|
| Low | 75 / 622,012 | 4.70 / 0.80 | 60.38 → 113.47 | 4.31 / 9.07 |
| High | 106 / 717,705 | 5.95 / 0.90 | 83.19 → 153.33 | 5.02 / 11.85 |

- **Geometry.** Per view on both tiers, cap each change and the combined street work at the smaller of **+4 calls / +20k triangles** and **+10% of that view** for each metric. Include signs, fleet mix, shadows and effects. Compare identical cameras on the integrated parent, including TW1 views. Gate new interiors against matched existing rooms as well as P3. If over, drop optional props and pairs first.
- **CPU (provisional).** Target 30 fps on A15, ≤10 ms p95 main-thread JS per frame. Allow ≤0.50 ms extra including .22 people, .16 traffic, .02 clock and .10 active room. Count actor updates and stop checks deterministically (≤3 role decisions and ≤5 service checks per frame). Software timing is advisory.
- **Memory (provisional).** ≤6 MiB added inventory across three cached rooms (5 MiB) and shared kit (1 MiB), ≤256 KiB routine state. Measure real peak tab memory through cold start, crossings and repeated room swaps. Resource inventory excludes render targets and other browser costs. Never add heap to it or infer spare capacity. The iPhone 13 limits remain **512 MiB peak, 8 s to title, 1 s arrival hold**. Verify all three on device before rollout.

## P6 · Provisional — dispatcher queue

This checkout uses `world/districts.js` and progressive detail. T-054's `world/region.js` is pending. After it lands, key a small site list by REGION id, resolve doors and stops once from the owning district and activate paths only when detail is ready. Use registry bounds, visibility, boot and memory reporting. No new district tests by coordinate, nav grids or silhouette actors. Keep schedule queries independent of meshes.

Finish each wave before the next. Paths relative to `src/` except `tests/` and root `README.md`. Wait for existing claims on shared files, particularly T-067, T-068–070, T-075, T-081 and TW8–12. Independent work can run alongside Tidewell. Use TW1 anchors and TW8 connectivity only after activation. TW9 owns counters, TW11 owns jobs. LC9 follows TW12 and [D-006](../archive/reviews/D-006-codex-tidewell-key.md) decisions 1–4. Check cumulative costs against the R-001 savings with the lead after each wave.

| Wave · ID | Size · member | Files claimed | Acceptance |
|---|---|---|---|
| 0 · LC1 | M · codex astra | `game/cityWeek.js`, `world/lifeSites.js`, `tests/cityweek.mjs` | After T-054, resolve each site once. Test seven days, midnight, jump and missing detail. |
| 1 · LC2 | L · codex sol | `actors/routines.js`, `actors/peds.js`, `tests/routines.py` | Fixture run completes dawn lap, shift, queue, chat and night pairs. Scare, rain and distance free all marks. |
| 1 · LC3 | M · antigravity | `world/lifeModels.js` | Three room kits and reversible sign in model lab. Check 1.80 m courier, 2.10–2.20 m leaves and P3 caps. |
| 1 · LC4 | S · codex astra | `game/lifeLines.js`, `tests/lifelines.mjs` | Seven notices and three activities resolve by id, with wet and closed variants. |
| 2 · LC5 | M · codex astra | `main.js`, `app/loop.js`, `app/debug.js`, `tests/lifeclock.py` | One tick before traffic. Expose role, stop and work counters. Pause, jump and reload produce no duplicate crew. |
| 2 · LC6 | M · codex sol | `actors/services.js`, `actors/traffic.js`, `tests/services.py` | Simulate all four road services. Verify blocked bay, bridge, chase and vehicle takeover release. |
| 3 · LC7 | L · codex sol | `world/backRow.js`, `world/layout.js`, `game/interiors.js`, `game/lifeRooms.js`, `game/places.js`, `game/venues.js`, `app/hints.js`, `tests/liferooms.py` | Trace bus → clerk → delivery, walk all three doors, finish each activity and exit after close. Test reload outside and eviction. |
| 3 · LC8 | M · codex astra | `vehicles/boats.js`, `tests/lifeboats.py` | After TW5 and TW9, run two days with blocked departures. Check depth, swept hulls, lifts and evening return. |
| 4 · LC9 | M · codex sol | `world/lifeSites.js`, `game/cityWeek.js`, `tests/lifeweek.py` | Connect Tidewell. Witness seven windows, rain fallbacks and job suppression. No duplicate counters or stars. |
| 5 · LC10 | M · codex astra | `i18n/zh.js`, `i18n/strings.en.json`, `tests/lifewalk.py`, `tests/README.md`, `README.md` | Extract strings. Repeat opening through close on keys and touch in both languages. Update feature map. Gate total costs and placement. |

## Lead's decisions

Pending confirmation of P1–P6.
