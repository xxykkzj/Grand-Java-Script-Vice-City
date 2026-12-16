# D-002 A landscape plan for the whole map

Agent: claude (a subagent of the lead) · Branch: agent/claude/D-002-map-plan · Brief: `docs/collab/briefs/D-002-map-plan.md` · Design only, no code changed.

## Summary
- **Finding:** the map is a straight east–west line of four islands joined by three single bridges, so it is a *tree*: Sawgrass and Palisade are dead ends and every end-to-end trip runs the same corridor through all of them. Trips are not very long (Palisade → Sawgrass: 2.1 km, about 1:52 at cruising speed) and roads are only 1.1–1.7× the straight line. What feels long is the **forced chain**: one corridor, three district changes, signals, the slow trestle, no choice and no view.
- **So the fix is loops and destinations, not shortcuts:** no plan can beat the straight line by much (Palisade → Sawgrass is 1.47 km as the gull flies), but a second route turns dead ends into a ring, and a scenic causeway with stops makes the trip worth taking.
- **Plan A · The Bay Ring:** two island-hopping causeways (south 1.6 km, north 1.6 km) close a loop round the bay, with Lantern Key, a drawbridge, a marina village, residential islets, a high arch that frames the fireworks and a lookout islet. The most connected and the most expensive; the north causeway shortens nothing and clutters the fireworks and skyline view.
- **Plan B · The Water City:** no new roads. Water taxis on a south line, a **neon night liner** on the north bay (light strips, a fireworks-night hold point; this answers the owner's note that the boats are dark at night), two boat-only places and a cab you can hail to places you have visited. The cheapest; the taxi is slower than driving, and the cab saves time but skips the trip.
- **Plan C · Tidewell Key, a second hub:** a small satellite town in the south bay with three short spokes: Pylon Spur to the old town, the Lagoon Drawbridge to Sawgrass, and the Lantern Causeway through Lantern Key to Palisade. It gives Sawgrass two new exits, adds a destination with its own identity and keeps the north bay open as the stage for the fireworks and the night liner.
- **Recommendation:** Plan C as the target network, plus B's night liner and hail-a-cab as cheap extras. Drop A's north causeway.
- **First slice (2 tasks):** the Lantern Causeway on C's final line, from Palisade's South Cove through Lantern Key and the Driftwood Bascule to Sawgrass's new East Gate. The road runs through the future Tidewell site as a plain causeway for now. Codex builds a road-polyline primitive and the wiring (nav, GPS, map, traffic, sea, culling); antigravity builds the causeway kit, the bascule and Lantern Key. This already makes the network a loop.
- **Budget:** every new area is a culled district. All the far silhouettes share **one** draw call, and night lights ride the existing horizon point set. Every `tests/viewperf.py` view stays at or under +3 % calls; the closest (bridge, west-wall, crown) take Pylon Spur's 2–3 calls in plan C.
- **Existing places keep their coordinates.** Only two AI routes change: the sailboat `sailB` and, in plan B, the bay ferry, which becomes the night liner.

Maps (drawn to scale in code, grid 100 m): ![today](D-002-img/D-002-today.png)

## The plans side by side

| | Today | A · The Bay Ring | B · The Water City | C · Tidewell Key hub (recommended) |
| --- | --- | --- | --- | --- |
| **Idea** | a chain: Sawgrass – Solano – old town – Palisade | a ring road round the bay plus the old spine | water links and fast travel, no new roads | a second hub town in the south bay with three short spokes |
| **Network shape** | tree, 2 dead ends | loop + spine (every district has 2+ road links) | tree on land; a water mesh over it | loop + spur (Sawgrass gets 2 exits; the south bay becomes a node) |
| **New road** | — | 3.2 km (2 causeways) | 0 | 1.65 km (3 spokes) + 0.25 km of town streets |
| **New places** | — | Lantern Key, Driftwood Bascule, Seashell Row, Gullwing Marina, Mooncrest Isles, Bay Arch, Fireworks Point, Old Toll House Diner | North Quay promenade, Night Market barge, Heronstilt stilt hamlet, Lantern Rock landing, 10 stops | Tidewell Key town, Lantern Key, Driftwood Bascule, Lagoon Drawbridge, Seashell Row, Pylon Junction |
| **Fast travel** | — | cab (optional) | cab ($5 + $1 / 100 m, max $40, visited places only) | cab (optional, late) |
| **Palisade → Sawgrass** | 2.08 km · 1:52 | 2.15 km · 1:38 | road 1:52; taxi 2:28; cab 0:15 | 2.12 km · 1:43 |
| **Reaches the lighthouse** | boat only | road, 0:36 from the spawn | taxi 1:17 | road, 0:36 |
| **Fireworks / skyline view (north bay)** | open | lit causeway + arch in the foreground | open, plus the night liner on it | open |
| **Beach horizon (south)** | open sea | lit causeway ~320 m out | open | lit causeway ~290 m out (one accent: the bascule, due south of Driftwood Pier) |
| **New districts (culled)** | — | 6 (4 causeway chunks, 2 islet groups) | 3 small (stops are props) | 5 (town, 3 causeway chunks, Lantern Key) |
| **Worst view cost** | — | key-east +4 calls (toll-house chunk) | +1 call (the liner) | bridge / west-wall / crown +3 calls (Pylon Spur) |
| **Build effort** | — | high (≈ 8 tasks) | low (≈ 3–4 tasks) | medium-high (≈ 6 tasks, can stop after any slice) |
| **Risk** | — | the north link is long and shortens nothing | fast travel and taxis can make the world feel smaller | the town is the big model job; the spur's junction sits by the causeway pylons |

## 1. Reading today's map as a player

![Today](D-002-img/D-002-today.png)

The world runs west to east along z ≈ 0, with Sawgrass hanging off the west end: Sawgrass (dead end) – trestle – Solano Key – Halcyon Causeway – old town – Lumina East Viaduct – Palisade (dead end). The lighthouse is boat-only, and the old town's north shore faces the fireworks and the mainland skyline but has nothing on it. In Lynch's terms the map has good **districts** (four with strong identities) and one strong **path** (Lumina Boulevard / Halcyon Avenue), but its **edges** are all seawalls with nothing beyond them, it has no **nodes** between districts (each bridge simply arrives), and the one **landmark** off the islands, the lighthouse, can't be reached.

**Method.**
- **Distances:** shortest paths (Dijkstra) over a graph of road centrelines taken from `layout.js`, `key.js`, `park.js` and `palisade.js`: Lumina Boulevard and Halcyon Avenue at z 53, Stadium Way at z −46, the key's four streets, the trestle at x −880, the park road, the viaduct, and the switchbacks as their rectangles' centrelines. They are approximate: no lane offsets, and corners count as right angles.
- **Times:** per-class average speeds, assuming a sedan driven normally (its top speed in `vehicles/types.js` is 44 m/s):
  - causeways and the viaduct: 28 m/s (no lights);
  - city arterials with signals: 22 m/s;
  - local streets and access roads: 16 m/s;
  - switchbacks, the one-lane trestle and the park road: 14 m/s;
  - on foot or skates: 6 m/s;
  - water taxi: 18 m/s (about 35 knots, a fast launch), plus 30 s to call it, wait and board;
  - hail-a-cab: a 15 s fade.
- **The script** (Python + matplotlib) is in the appendix. Re-run it to update both the tables and the images.

| Trip | Straight line | Road today | Time today | Road ÷ straight |
| --- | --- | --- | --- | --- |
| T1 Palisade Drive-In → Sawgrass Ranger Outpost | 1474 m | 2083 m | 1:52 | 1.41 |
| T2 Starlight Pier gate → Sawgrass Ranger Outpost | 1167 m | 1501 m | 1:18 | 1.29 |
| T3 Palisade Drive-In → Glasswater (Stadium Way × Glasswater St) | 1148 m | 1513 m | 1:17 | 1.32 |
| T4 South Cove jetty → Starboard Marina | 1330 m | 1489 m | 1:10 | 1.12 |
| T5 Old-town spawn → Sawgrass Ranger Outpost | 913 m | 1235 m | 1:06 | 1.35 |
| T6 Mango Grove → Palisade Drive-In | 1587 m | 1953 m | 1:37 | 1.23 |
| T7 Old-town spawn → the lighthouse | 540 m | no road | — | ∞ |
| T8 Old-town north shore → Glasswater north shore | 560 m | 942 m | 0:48 | 1.68 |

**What feels long or forced:**
- **T1 and T6**, the end-to-end trips, use every district and every bridge, with 9 signalled junctions on the way (5 in the old town, 4 on Halcyon Avenue), about 300 m of switchbacks and the one-lane trestle.
- **T5:** Sawgrass sits 300 m off the beach's west end, but you drive round through Solano Key.
- **T7:** the lighthouse is unreachable by road.
- **T8:** the two north shores face each other across 560 m of water, but the road goes back round through both towns.
- **No trip offers a choice.** A chase, a race or a delivery between two districts always uses the same bridge.
- **None of these trips takes over 2 minutes.** A plan that saves 20 seconds does not fix the feeling. A plan that gives a second way round and something to see on it does.

## 2. Plan A · The Bay Ring

![Plan A](D-002-img/D-002-plan-A-bay-ring.png)

**Links.**
- **Sea Grape Causeway (south, 1.62 km, 2 lanes, deck 2 m):**
  - **Route:** Palisade's South Cove Road continues south (505, 143) → Lantern Key (470, 318) → a long arc at z ≈ 470–480 → Sawgrass East Gate (−765, 305) → along the park's north shore to the park road at (−880, 300).
  - **The drawbridge, Driftwood Bascule (40, 472):** a 24 m leaf lifted on a timer, standing due south of Driftwood Pier, so the pier ends on the bridge's two neon towers: a terminated vista from the pier.
- **Moonrise Causeway (north, 1.6 km):**
  - **The route, from Palisade:** a new Palisade West Shore Road runs at sea level along the foot of the headland (x ≈ 480, z 45 → −150), then the causeway heads NW, arcs west at z ≈ −410 and lands on Solano Key's north shore, extending Glasswater Street (−560, −136).
  - **Bay Arch (−180, −415):** a high 18 m span. It sits on the line from the old town's north shore to the fireworks, so from the north quay you see the show framed in the arch.
- **The ring:** together with the existing spine, every district has at least two road links. A ring road for chases, races and cruising: Lap of the Bay (south causeway, trestle, Halcyon Avenue, Glasswater Street, north causeway) ≈ 4.1 km, about 2:40.
- **Fast travel:** the cab from plan B, optional.

**Satellite places.**
- **Lantern Key (470, 330), 110 × 70 m around the lighthouse:** the Lamplighter Diner sits in a toll plaza that no longer charges a toll, and the lighthouse gallery is a lookout over the sunset (east) and back at the old-town skyline and the Starlight Wheel. It's the place to stop at dusk.
- **Driftwood Bascule:** a drawbridge that lifts every few minutes for the sailboats; a red light and a barrier, or a stunt jump if you're brave (STUNT: BASCULE LEAP).
- **Seashell Row (−200, 515):** a residential islet of stilted pastel bungalows with private docks. It's the next home to buy (with a boat slip).
- **Gullwing Marina (−450, 505):** a marina village with a fuel dock, boat rentals, a bait shop and a seafood shack. Stop for boats and food, and it's a water-taxi stop if B is added.
- **Mooncrest Isles (180…262, −460):** two round residential islets with mid-century houses facing the mainland skyline. They give the long north causeway something to pass and a home with the best fireworks view.
- **Bay Arch:** a landmark span with neon on its ribs. The night liner passes under it.
- **Fireworks Point (−330, −455):** a lookout islet with a car park, benches and a food truck, 300 m closer to the show than any land today. It's where to watch the fireworks on a show night.
- **Old Toll House Diner (−560, −205):** an old toll booth on the key-side landing, now a 24-hour diner. It is the gateway node at the north causeway's west end.

**The drive (south, eastbound at sunset).**
- **Leaving Sawgrass:** the marsh falls behind, and the Glasswater towers and the Solstice Spire stand on your left across the bay.
- **Past Gullwing Marina and Seashell Row:** low pastel roofs at road level.
- **The bascule's towers:** they rise ahead, and the old-town beach and the Starlight Wheel open up on your left.
- **The curve onto Lantern Key:** the road climbs and turns, and the sun sits over the sea ahead. That's the reveal moment.
- **Arrival:** the road ends under the Palisade bluffs at South Cove.

**Cost.**
- **Districts:** six new ones, each culled like Sawgrass (show < 300 m, hide > 330 m):
  - the causeways as four chunks of about 400 m;
  - Lantern Key with the bascule;
  - the north islets as one group.
- **Each causeway chunk:**
  - one merged deck, rail and pier mesh, about 8–12k triangles;
  - instanced lamp posts (1 call), neon on the bascule and arch (1 call), and the bascule leaf (1 call, it moves);
  - so 3–4 calls when active.
- **Lantern Key:** 4 calls, about 20k triangles. **The islets:** 4 calls, about 25k triangles.
- **Silhouettes:** all of them go in **one** shared silhouette mesh with a per-vertex chunk id, so the shader collapses whichever chunks are shown in detail. That costs +1 call in every far view instead of +6.
- **Night:** the causeway lamps and the moving car lights go into the horizon's existing point set (kind 0 lamps and kind 3 car streaks, as on the mainland bridge), so they cost 0 calls.
- **Views:**
  - street (−10, 67): everything new is more than 380 m away, so +1 call, +0.5k triangles (+1.4 % Low).
  - key-east (−485, 57) is 200 m from the toll-house chunk: +4 calls, +12k triangles (≈ +4 % calls Low). That is inside the budget.
  - The other `viewperf.py` views: +1.
- **The worst view (+4 calls)** is inside +10 % everywhere.

**Impacts.**
- **Traffic:** about 12 new lane-graph nodes. `roads.js link()` already takes diagonal edges. The 36 AI cars spread thinner, so spawn them near the player as now.
- **Nav, GPS, map and minimap:**
  - `ROAD_RECTS` are axis-aligned, so diagonal causeways need a new polyline road primitive (see the systems work below).
  - The drive grid's bounds grow from z −160…392 to −430…520: 3 m cells, about 118k → 204k cells.
  - The boat and air grids (−660…860) already cover it.
  - `bigmap.js` `clampView` (x −1450…950, z −600…800) fits.
- **Sea:**
  - `islandDist` and `nearestLand` gain capsule terms for causeways and ellipses for islets. The 205 m sea limit then follows the new land, which opens the bay to z ≈ −615 in the north and ≈ +685 in the south.
  - Causeways get the non-beach shelf: at least 2 m of depth at the wall, so boats don't run aground.
  - Ladders every 150 m, so swimmers pushed to the nearest land can climb out.
- **Boats:**
  - `sailB` (x −700…−420, z 290…335) crosses the Sea Grape's west end: reroute it inside the bay.
  - The ferry (z −214…−278) stays inside the ring.
  - **The ring encloses the bay:** the Driftwood Bascule (south) and the Bay Arch (north, 18 m clear) are the boat gates, plus the existing Halcyon arch and viaduct channels inside. The bascule opens on a boat's horn; the boat nav grid treats a raised leaf as open water.
  - The fireworks stay at (−440, −760), and the Spire and penthouse sightlines pass high over the low deck.
- **Horizon:** the lighthouse rock and tower move from `horizon.js` into Lantern Key's district. The beam stays in the horizon.
- **Saves:** a buyable home on Seashell Row or Mooncrest means a schema bump and a migration (AGENTS rule 4).

**Work split and order:**
1. codex: the road-polyline primitive and its wiring (see C, task 1).
2. antigravity: the causeway kit, the bascule and Lantern Key.
3. codex: the Sea Grape Causeway's data, traffic and sea.
4. antigravity: Gullwing Marina and Seashell Row.
5. codex + antigravity: Moonrise Causeway with the Bay Arch, the toll house and the West Shore Road.
6. antigravity: Mooncrest Isles and Fireworks Point.
7. antigravity (story): hooks.
8. codex: the cab.

Eight tasks.

**Story hooks (antigravity):**
- Marty Glitz, who wanted to pave Driftwood Pier, tries to bring back the tolls on the ring.
- Zizi stages a fireworks barge show at Fireworks Point.
- A bascule chase: the leaf is rising, so jump it.

**Verdict:** the most connected plan, but the north causeway is 1.6 km of road that saves nothing (T3 and T8 don't change). It also puts a lit causeway in front of the fireworks and the mainland skyline, the very view the owner wants to look at from the old town's north side.

## 3. Plan B · The Water City

![Plan B](D-002-img/D-002-plan-B-water-city.png)

**Links.**
- **Water taxi, south line, all day:** call it at any stop's bell, it comes in about 15 s and runs non-stop to the stop you pick ($8).
  - Starboard Marina (S7) – Sawgrass Outpost Dock (S6, through the lagoon mouth) – Heronstilt (S9) – Driftwood Pier (S2) – Starlight Pier (S3) – Lantern Rock (S5) – South Cove jetty (S4).
- **Neon Night Liner, north line, 19:00–23:30:** the bay ferry gets a new job. It's lit with light strips along the hull and the canopy (vertex-colour emissive strips that bloom on High; see T-031 boats at night) and runs a loop:
  - Glasswater North Quay (S8) → Night Market barge (S10) → Old Town North Landing (S1) → out east past the Palisade bluffs → back along the mainland side.
  - On a fireworks night it holds at (−320, −520) for the show, the closest seat in the game.
  - You can ride it as a passenger ($5) and sit on deck (`F`; `1`/`2` to wait for the sunset or the night, like the terrace).
- **Hail a cab:** whistle at the kerb (`H`; touch **TAXI**).
  - A taxi pulls up; pick a place you have already visited. The screen fades, and you're dropped at that place's parking spot.
  - **Price:** $5 + $1 per 100 m of straight-line distance, at most $40.
  - **Limits:** not while wanted; not to places you haven't been. The world still gets explored by driving.

**Satellite places.**
- **Old Town North Landing and the North Quay promenade (0, −158):** a 120 m timber quay with lamps and benches along the old town's north seawall. It gives the empty north shore a purpose: the place to look at the mainland skyline and the fireworks.
- **Night Market barge (−200, −330):** a moored barge with food stalls under string lights, open at night. Eat and watch the bay.
- **Heronstilt (−430, 430):** a stilt fishing hamlet of six huts on pilings, boat-only. Fishing (the houseboat's minigame), a crab shack and a quiet spot at sunset.
- **Lantern Rock landing (470, 314):** a small landing stage at the lighthouse. You can climb the lighthouse for the lookout.

**Travel.** By road nothing changes. A taxi ride is *slower* than driving on every trip measured (T1 2:28 against 1:52), because the boat is slower than a car and the stops are off the roads. Only the cab saves time (0:15, $10–21), and it skips the very trip that makes the world feel big. The plan's worth is the night liner, the boat-only places and the lighthouse, not travel time.

**Cost.**
- **New districts:** three small ones (the barge, Heronstilt, the North Quay with Lantern Rock), each 2–3 calls and 8–15k triangles when active.
- **Stops:** props (a kiosk, a bell, a sign), instanced, 1 call for all of them.
- **The taxi boat:** a new model in `boatmodels.js`.
- **The liner:** +1 call for its light strips when it's in view.
- **Silhouettes:** one shared, as in A.
- **Views:** at most +2 calls (+3 % Low).
- **Impacts:**
  - The `ferry` AI route becomes the liner's route.
  - The taxi rides an AI boat route with a passenger state; the boats system already does routes, wakes and lights.
  - The North Quay goes on the old town's north seawall: `layout.js` (a shared file) needs one hook.
  - No nav or drive-grid change.
  - The cab uses the parking spots and the fade from saves and spawning.
- **Saves:** none (the cab and taxi keep no state; visited places come from the album, places and the story already saved). If "visited" needs a new flag, that is a schema bump.

**Work split and order:**
1. codex: the water taxi and the liner's passenger mode on `vehicles/boats.js`, plus the stops.
2. antigravity: the taxi launch, the liner's light strips and the stop kit.
3. antigravity: the North Quay, the barge and Heronstilt.
4. codex: the cab.

3–4 tasks.

**Story hooks:** Cap'n Rudy runs the taxi; Marisol sells the liner its strips; a Night Market side job; BEEP-86 films the fireworks from the liner.

**Verdict:** cheap, and the right answer to the owner's "the boats are dark at night" and "look at the fireworks and the city from the other side of the old town". It does not answer the request for causeways with islands, and it leaves both dead ends in place.

## 4. Plan C · Tidewell Key, a second hub (recommended)

![Plan C](D-002-img/D-002-plan-C-tidewell-hub.png)

**Links.**
- **Lantern Causeway (1.0 km):**
  - **Route:** South Cove Road (505, 136) → Lantern Key (470, 318) → west at z ≈ 420–445, where the Driftwood Bascule (40, 440) stands due south of Driftwood Pier → Seashell Row → Tidewell Key's east gate (−320, 430).
  - **Distance from the beach:** about 290 m south of the sand. At 2 m deck height it sits on the horizon line from the beach, so by day it's a thin rail and at night a string of lights. The bascule's twin towers (14 m) are the only tall thing on it.
- **Through Tidewell:** the causeway becomes the town's Main Street, as in a real island town on a highway.
- **Lagoon Drawbridge spoke (0.34 km):** Tidewell's west gate (−560, 400) → a drawbridge over the channel out of the Sawgrass lagoon mouth (−650, 360), so airboats and runabouts pass under → **Sawgrass East Gate** (−765, 310) → a short park-edge road along the north shore → the park road at (−880, 300).
- **Pylon Spur (0.31 km):**
  - **Pylon Junction:** a T junction on the Halcyon Causeway's old-town approach (−318, 53), just west of the neon pylons and before the arched span, on a widened bastion of the deck.
  - **The spur:** runs south along the old town's west rocks, then SW to Tidewell's north gate (−400, 345). A low trestle with lamps every 40 m.
- **The shape:** the south bay becomes a node. The old town, Sawgrass and Palisade each reach Tidewell in one hop, and the old spine still works. The network becomes one loop (Palisade – old town – Tidewell – Palisade) and Sawgrass is no longer a dead end.
- **Fast travel:** the cab, late and optional.

**Satellite places.**
- **Tidewell Key (x −585…−305, z 338…492, about 280 × 150 m):** a small working town with its own look:
  - weathered clapboard and tin roofs in sun-faded colours (not deco pastel, not glass);
  - net sheds, a fish market, a boatyard with a hull on the slip and a water tower;
  - a motel strip and a drive-through burger stand on Main Street.
  It is somewhere to stop on the way: food, a boatyard that repairs and paints boats, fishing, and the water-tower lookout.
- **Lantern Key:** as in A (Lamplighter Diner, the lighthouse lookout). It is the gateway landmark at the causeway's east end and the place to watch the sunset.
- **Driftwood Bascule:** as in A, and the terminated vista from Driftwood Pier.
- **Seashell Row (−110, 482):** as in A: the next home to buy, with a boat slip.
- **Lagoon Drawbridge:** a small lift span. The airboat tours and the slalom come out under it, and a raised leaf blocks a chase (or launches you).
- **Pylon Junction:** the gateway node between the old town, the causeway and the spur, under the neon pylons that already greet you. You'll see it every time you come and go.
- **Sawgrass East Gate:** a ranger booth and a second park entrance arch, so the park has a front door from the south bay too.

**The drive (old town → Sawgrass by the spur).**
- **Turning off at the pylons:** the road drops onto the low trestle along the rocks, with the beach and Driftwood Pier on your left.
- **Tidewell's water tower:** it's the landmark ahead.
- **Main Street:** you slow down for a short stretch: shop fronts, then the boatyard cranes.
- **The Lagoon Drawbridge:** the marsh opens up, with Solano's towers on your right.
- **Through the East Gate:** into the park.

Eastbound on the Lantern Causeway at sunset you drive into the sun, with the bascule ahead and the lighthouse rising.

**Travel.**
- **T5 and T2 (Sawgrass from the old town and Starlight):** about 6 s faster, and a different route: by the spur or the causeway instead of through the key.
- **T1:** 1:43 instead of 1:52, and there are now two ways to go.
- **T7:** the lighthouse goes from no road to 0:36.
- **T3, T4, T6, T8:** unchanged. Those trips run along the spine, which was never the problem.

**Cost.**
- **Districts:** five new ones:
  - Tidewell Key: 8–10 calls, 50–65k triangles when active (Palisade's size class);
  - the Lantern Causeway in two chunks;
  - the Lagoon spoke with the Pylon Spur as one chunk each (3–4 calls, 8–12k triangles each);
  - Lantern Key (4 calls, 20k).
- **Culling:**
  - Tidewell uses **show < 240 m / hide > 270 m**: bridge (−390, 58) is 282 m and west-wall (−298, 67) 277 m from its north edge, so both benchmark views keep its silhouette only.
  - The causeway chunks use 300/330.
- **Silhouettes and night lights:** one shared silhouette (+1 call in far views) and night lights in the horizon points (0 calls), as in A.
- **Views:**
  - street: +1 call.
  - bridge, crown and west-wall: Pylon Spur within 25–75 m, so +3 calls, +6k triangles (≈ +3 % Low, +2.5 % High).
  - key-east: +1.
  - A Sawgrass camera at (−860, 375): the East Gate road +3 (≈ +5 % Low).
  - Everything is inside +10 %.
- **Impacts:**
  - **Traffic:** about 10 lane-graph nodes. Tidewell's Main Street has one signal.
  - **Nav:** the drive grid grows to z 520 (about 146k cells).
  - **GPS, map and minimap:** draw the polylines.
  - **Zone names:** TIDEWELL KEY, LANTERN CAUSEWAY, LANTERN KEY, PYLON SPUR.
  - **Sea:** capsules and islets as in A, and the sea limit grows south to about z 700.
  - **`sailB`:** reroute it to the open sea south of the Lantern Causeway. `sailA` (z 282–345 inside the bay) and the ferry are untouched.
  - **Reefs:** the beach's reef mounds (to z 268) and the snorkel area stay clear.
  - **Enclosed water (important for boats):** the spokes wall off two basins.
    - **The beach basin:** the old-town beach, Driftwood and Starlight piers, between the spur, Tidewell, the causeway and Palisade.
    - **The marina basin:** Starboard Marina, where every owned boat berths, between the key, the trestle, Sawgrass and the Lagoon spoke.
    - **Ways out:** the Halcyon arch channel (x −414…−366) and the viaduct channel (x 363…397) already link the basins to the north bay. Add a way out to the open south sea:
      - the Driftwood Bascule and the Lagoon Drawbridge open when a boat sounds its horn within 60 m (and every 3 minutes for the AI sailboats);
      - a fixed 6.5 m clearance span next to Lantern Key and one in the Pylon Spur let small boats and jet skis through without waiting.
    - **The boat nav grid** must treat a raised leaf as open water and a lowered one as solid.
  - **Horizon:** the lighthouse moves into Lantern Key, as in A.
  - **Saves:** Seashell Row's home is the only save change (a schema bump).

**Work split and order (each step ships on its own):**
1. **codex, systems:**
   - **A new `world/links.js` (the road-polyline primitive):** `LINKS` with a polyline, a width, a deck height and a culling chunk. It provides:
     - `onLink` / `linkRoadAt` for `onRoad`, footprints and `propsOnRoad`;
     - surfaces (the deck height and ramps, like `causewaySpan.registerSpan`);
     - the lane-graph edges for `roads.js`;
     - the nav drive and walk grids;
     - `bigmap.js` and minimap drawing;
     - zone names;
     - `sea.js` `islandDist`, `nearestLand` and `onDeck` terms.
   - **`districts.js`** generalised from four hard-coded districts to a list, with the shared silhouette.
   - **Hooks in shared files:** one line each in `layout.js` (`ROAD_RECTS` / `onRoad`) and `main.js`.
2. **antigravity, models:** the causeway kit (deck segment, curve, pier, rail, lamp post, ladder), the Driftwood Bascule with a moving leaf, and Lantern Key (islet, Lamplighter Diner, toll canopy, lighthouse moved from the horizon) with the Sawgrass East Gate.
   - **Steps 1 + 2 together are the first slice:** the Lantern Causeway on its final line from South Cove to the East Gate, with the Tidewell stretch as plain causeway for now.
3. **antigravity, models:** Tidewell Key: the town, Main Street, the boatyard, the water tower, the fish market, the motel.
4. **codex, systems:** Tidewell wired in (its district, traffic signal, venues and doors, placement checks), the Lagoon Drawbridge leaf, and the `sailB` reroute.
5. **antigravity + codex:** Pylon Spur and Pylon Junction (the junction touches the causeway span in `causewaySpan.js` and the deck checks in `layout.js`), and Seashell Row with the home (save bump).
6. **antigravity, story:** hooks.
7. **The extras from B, any time after step 2:** the night liner and the North Quay (antigravity models, codex boats), and the cab (codex).

**Story hooks (antigravity):**
- **"Opening Day":** the Lantern Causeway's ribbon-cutting, with Dee on skates leading the parade and Marty Glitz trying to put his name on the toll booths.
- **The Tidewell boatyard:** Cap'n Rudy's old friend there repaints boats, which is the paint shop for boats.
- **A bascule chase.**
- **A lighthouse keeper with a logbook of every ship that passed:** a collectible.

## 5. Travel table: before and after (all plans)

Same trips, same method (see §1). "Plan B (one taxi ride)" is the best door-to-door time if you take exactly one water-taxi ride. "Plan B (cab)" is the fast travel: the time, then the price.

| Trip | | Straight line (m) | Today | Plan A | Plan B (roads, unchanged) | Plan B (one taxi ride) | Plan B (cab) | Plan C |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | Palisade Drive-In → Sawgrass Ranger Outpost | 1474 | 2083 m · 1:52 | 2153 m · 1:38 | 2083 m · 1:52 | 2:28 (S4→S6) | 0:15 · $20 | 2122 m · 1:43 |
| T2 | Starlight Pier gate → Sawgrass Ranger Outpost | 1167 | 1501 m · 1:18 | 1501 m · 1:18 | 1501 m · 1:18 | 1:54 (S7→S6) | 0:15 · $17 | 1535 m · 1:12 |
| T3 | Palisade Drive-In → Glasswater (Stadium Way × Glasswater St) | 1148 | 1513 m · 1:17 | 1513 m · 1:17 | 1513 m · 1:17 | 2:19 (S1→S8) | 0:15 · $16 | 1513 m · 1:17 |
| T4 | South Cove jetty → Starboard Marina | 1330 | 1489 m · 1:10 | 1489 m · 1:10 | 1489 m · 1:10 | 2:07 (S4→S7) | 0:15 · $18 | 1489 m · 1:10 |
| T5 | Old-town spawn → Sawgrass Ranger Outpost | 913 | 1235 m · 1:06 | 1235 m · 1:06 | 1235 m · 1:06 | 1:42 (S7→S6) | 0:15 · $14 | 1269 m · 1:00 |
| T6 | Mango Grove → Palisade Drive-In | 1587 | 1953 m · 1:37 | 1953 m · 1:37 | 1953 m · 1:37 | 2:39 (S8→S1) | 0:15 · $21 | 1953 m · 1:37 |
| T7 | Old-town spawn → the lighthouse | 540 | no road | 781 m · 0:36 | 826 m · 1:17 | 1:17 (S4→S5) | 0:15 · $10 | 781 m · 0:36 |
| T8 | Old-town north shore → Glasswater north shore | 560 | 942 m · 0:48 | 942 m · 0:48 | 942 m · 0:48 | 1:14 (S1→S8) | 0:15 · $11 | 942 m · 0:48 |

**How to read it:**
- The numbers only move where a plan adds a road that goes somewhere new (T7) or runs faster than the city streets (the causeways at 28 m/s against signalled arterials at 22 m/s).
- The geometry caps the savings: every district is already roughly on a line.
- That is why this review argues for loops, places and views rather than shortcuts.

## 6. Recommendation and the first slice

**Recommend plan C, with B's night liner, North Quay and cab added later. Drop A's north causeway.** Why:
- **It answers the owner's actual request:** causeways with islands on them, a satellite town, and Sawgrass no longer reached only through Solano Key. It turns the two dead ends into a loop (Palisade – South Cove – Lantern Key – Tidewell – old town) and gives Sawgrass three ways in: the trestle, the Lagoon Drawbridge, and the Lantern Causeway via Tidewell.
- **It builds nodes and landmarks where the map lacks them:**
  - Pylon Junction, Tidewell's Main Street and the East Gate are nodes.
  - The bascule, the water tower and the lighthouse are landmarks that line up with views you already have: Driftwood Pier, the beach, the causeway.
  - A clear edge: the south bay gets a lit far shore instead of empty sea.
- **It keeps the north bay open.** The fireworks and the mainland skyline stay the stage for the night liner and the North Quay, which is where the owner wants to look from.
- **It ships in slices that are each complete.** The first slice (the causeway) already closes the loop. The town, the spur and the extras follow, and each can be the last.

**First slice (about 2 tasks): the Lantern Causeway on C's final line.**
- **T-a · codex, systems:**
  - `world/links.js`, the road-polyline primitive, with `LINKS` data for the Lantern Causeway: (505, 136) → (498, 240) → (470, 318) → (300, 420) → (40, 440) → (−100, 445) → (−320, 430) → (−440, 410) → (−560, 400) → (−650, 360) → (−765, 310) → (−880, 300). A temporary plain drawbridge at (−650, 360) becomes the Lagoon Drawbridge later.
  - Wired into onRoad, footprints, surfaces, the lane graph, nav grids, the bigmap and minimap, zone names, the sea terms and the AI boat routes (`sailB`).
  - A `districts.js` list and the shared silhouette.
  - Hooks: one line each in `layout.js` and `main.js`.
  - Checks: the placement checks stay `[]`, `viewperf.py` before and after, and a new `tests/links.py` that drives the GPS route T1 by the causeway.
- **T-b · antigravity, models:** the causeway kit, the Driftwood Bascule (with the leaf animated on a timer, and the stop line and barrier), and Lantern Key with the Lamplighter Diner, the lookout and the Sawgrass East Gate. One shared silhouette, and night lights in the horizon points.
- **Result:**
  - Palisade → Sawgrass by a second, scenic route in 1:43.
  - The lighthouse is reachable.
  - Sawgrass has a second exit.
  - The beach gains a lit far horizon with the bascule due south of Driftwood Pier.
  - About +1 call in far views, +3 in the Sawgrass view.

**Then:**
- Tidewell Key (C steps 3–4).
- The Pylon Spur and Seashell Row (C step 5).
- The night liner and the North Quay, which can run in parallel at any time because they touch only boats and the north seawall.
- The cab last, if the owner still wants fast travel once the loop exists.

## Appendix: the script that made the tables and images

Python 3 with matplotlib 3.x: `python3 make_maps.py docs/reviews/D-002-img`. It was not committed (only this review and its images are). The lead can ask for it to go into `tools/` if it should be kept.

**What it does:**
- Builds the road graph from the centrelines listed in §1.
- Adds each plan's polylines as edges at the class speeds.
- Plan B adds water-taxi edges between stops along fixed courses (each ride + 30 s), and the cab as 15 s + $5 + $1 per 100 m straight-line.
- Runs Dijkstra by time, and reports the length and time of the fastest path.
- Draws each map at a fixed scale: 1 plot unit = 1 m, north up (plot y = −z), a 100 m grid, a 500 m scale bar.

**The polylines (world x, z):**
- A south: (505, 136) (498, 240) (470, 318) (330, 430) (100, 470) (40, 472) (−200, 480) (−450, 465) (−640, 380) (−765, 305) (−880, 300), 1619 m.
- A north: (480, 53) (480, −150) (440, −300) (300, −410) (−180, −415) (−400, −410) (−560, −300) (−560, −136), 1595 m.
- C Pylon Spur: (−318, 53) (−322, 150) (−360, 250) (−400, 345), 307 m.
- C Lagoon spoke: (−560, 400) (−650, 360) (−765, 310) (−880, 300), 339 m.
- C Lantern Causeway: (−320, 430) (−100, 445) (40, 440) (300, 420) (470, 318) (498, 240) (505, 136), 1007 m.
- Tidewell town streets: N (−400, 345) – centre (−440, 410) – W (−560, 400) / E (−320, 430).

## Lead's decisions
- 2026-12-16 · **The owner picks Plan C (Tidewell Key, a second hub)**: it makes the world feel more dynamic. Plan B's night liner and hail-a-cab are kept as later extras; Plan A's north causeway is dropped.
- **First slice now:**
  - **T-036 (codex):** the road-polyline primitive, plus the Lantern Causeway's wiring (nav, GPS, map, traffic, sea, culling) from Palisade's South Cove through Lantern Key and the Driftwood Bascule to the Sawgrass East Gate. The road runs through the Tidewell site as a plain causeway for now.
  - **A8 (antigravity):** the causeway kit, the bascule (it opens for boats), Lantern Key's toll-plaza diner and lookout.
- **The owner's wider ask:** plan the city's growth, not just links between today's boxes (Solano Key as the CBD, with satellite suburbs). That is **D-003**, a regional growth plan; Plan C's later pieces (Tidewell Key, the Pylon Spur, the Lagoon Drawbridge) get scheduled inside it.
