# D-002 A landscape plan for the whole map

**Owner's request (2026-12-16):** the world has grown island by island, each joined by a single bridge, so getting around means chaining through districts. Getting from Palisade to the Sawgrass park, for example, means crossing the old town, the causeway and Solano Key, then taking the trestle. Real coastal cities like the one that inspired the mood use **causeways with islands along them, and satellite towns**, so places link in more than one way and the trip itself is scenic. Design the map as one landscape.

## Today (world coordinates; +x east, +z south, sea level y ≈ −0.6)
| Place | Extent | Linked by |
| --- | --- | --- |
| Old town (with its beach) | x −300…300, z −150…150; Driftwood Pier x 34…46, z 150…250 | the hub |
| Halcyon Causeway + arched span | x −480…−300, z 44…62 | old town ↔ Solano Key |
| Solano Key | x −1080…−480, z −150…150; Marina Pier x −796…−784, z 150…236 | the causeway |
| Sawgrass Key (park) | x −1055…−765, z 270…512 | the trestle from the key (x −880, z 150…280) only |
| Palisade Heights | x 460…820, z −150…170 | the Lumina East Viaduct from the old town (x 300…460) |
| Starlight Pier, the lighthouse (470, 330), the sea and the horizon silhouettes | see `world/horizon.js`, `world/sea.js` | boat only |

The full map (M) and `src/world/layout.js`, `key.js`, `park.js`, `palisade.js`, `districts.js` and `horizon.js` have the rest.

## Do (design only; nobody builds until the owner picks)
1. **Read the map as a player.** List the trips that feel long or forced, with today's road distance and drive time at cruising speed, e.g. Palisade → Sawgrass, Sawgrass → Starlight Pier, Palisade → Solano Key.
2. **Propose 2–3 whole-map plans**, clearly different. Each one includes:
   - **New links:**
     - island-hopping causeways with small islands on them, such as a south bay causeway from the old town's south shore toward Sawgrass and a north link from Palisade around to Solano Key;
     - a ring road;
     - a ferry or water-taxi network with stops;
     - any fast travel you'd allow (for example, a taxi you can hail to known places) and its price.
   - **Satellite places along the links:** a residential island, a marina village, a fishing settlement, a toll plaza with a diner, a drawbridge, a lookout. One sentence each: what it is and why you'd stop there.
   - **A map image:** top-down, today's places plus the plan, drawn to scale with the coordinates above. Draw it in code or with the full-map renderer; save it in `docs/reviews/D-002-img/`.
   - **Travel table:** the same trips as in step 1, before and after.
   - **Cost:**
     - every new area as a district (`districts.js` culling and a horizon silhouette), with rough triangles and calls inside **+10 % per view**;
     - what it means for traffic, nav grids, GPS, boats and the sea;
     - the work split: models (antigravity), systems and wiring (codex), story hooks (antigravity), in an order.
   - **What stays:** existing places keep their coordinates unless a move is clearly worth it; say so if you propose one.
3. **Recommend one plan, or a mix,** and a first slice that can ship in about two tasks.

## Output
`docs/reviews/D-002-<agent>-map-plan.md`. Start with a summary of at most 15 lines and the plans side by side in a table; end with an empty "Lead's decisions" section. Open a PR. Don't change any code.

**Suits antigravity** (landscape and visual judgement). Any agent may claim it.
