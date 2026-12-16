# D-003 A regional growth plan

Agent: claude (a subagent of the lead) · Branch: agent/claude/D-003-growth-plan · Builds on D-002 plan C (`docs/archive/reviews/D-002-claude-map-plan.md`, the owner's pick) · Design only, no code changed.

## Summary
- **The idea:** grow the coast as a *city region*, not more boxes. Solano Key becomes the **CBD** and the region's one peak (towers, nightlife, the stadium, and from phase 3 the transit hub). Everything else steps down from it: the old town is the historic beach district (≤ 32 m), Palisade the resort headland, Sawgrass the nature reserve (no new roads), Tidewell Key the working waterfront, with suburbs and a mainland town at the edges.
- **Backbone:** plan C stays (the Lantern Causeway, queued as T-036 + A8; Tidewell; the Pylon Spur; the Lagoon Drawbridge). Growth hangs off one east–west **Grand Axis** (Halcyon Ave – causeway – Lumina Blvd – viaduct) and, later, one north gateway.
- **Phases 1–2:** the Lantern Causeway and Lantern Key, then Tidewell Key, Seashell Row, and the North Quay with the night liner.
- **Phase 3:** Glasswater Landing (reclaimed CBD waterfront with the Solano Central hub), the Glideway people mover, the Lantana Shores garden suburb west of the key, and Ember Isle (the SE horizon island, a boat-only resort).
- **Phase 4:** the decorative mainland bridge made real (Farshore Bridge), with Farshore town and Farshore Airfield on the mainland edge; the horizon skyline moves back.
- **Kept open on purpose:** the north bay (the stage for the fireworks and the night liner); a view corridor from the Spire to the fireworks (nothing over 20 m in it); the Spire as the region's tallest building; Sawgrass without through roads.
- **District kit:** each new area is three files (data with a `REGION` entry, models, builder) and joins one registry instead of hand-editing eight shared files. It has a budget by size (S/M/L), a gateway, a landmark, night lighting, wildlife, photo spots, story anchors, zh strings and its own test.
- **Measured today (headless, whole world built at boot):** 1.78 M triangles, **82 MB** of unique vertex data (36 B per vertex, held on the CPU *and* the GPU), a 198 MB JS heap, 15 s from load to play under SwiftShader. Estimate at full growth: about 3.2 M triangles and 150 MB of geometry.
- **Scaling point:** the single HTML file is fine; building and keeping everything in memory is not. At phase 3 (slice 3.0): build districts on approach and dispose them far away, use compact vertex formats, and tile nav per district.
- **Measure first:** `debug.mem()` (geometry, texture, heap and nav bytes per district), build time per district, and the memory ceiling on the owner's oldest phone. Slice 1.2 adds the first two.

## Places, roles and rules at a glance

| Place | Role | Land use | Height rule | Density | Status / phase |
| --- | --- | --- | --- | --- | --- |
| **Solano Key** (x −1080…−480) | **CBD**: the region's centre | offices, hotels, nightlife on Halcyon Ave, Sunbowl, mall; Mango Grove stays as an inner suburb | core (x > −700) 90–113 m; Fernwood/Sunbowl ≤ 40 m; Mango Grove/motels ≤ 20 m | high | exists; grows north (3.1) |
| **Glasswater Landing** (x −1060…−640, z −290…−150) | CBD waterfront: civic and transit | Solano Central hub, convention hall, fireworks lawn, two towers | ≤ 95 m, stepping down to the water; x > −620 kept clear (view corridor) | high | phase 3 |
| **Old town** (x −300…300) | historic beach district | deco hotels, retail, beach, piers | ≤ 32 m (today's front row), back rows ≤ 26 m | medium | exists; conserve |
| **Palisade Heights** | resort headland | villas, drive-in, observatory | terrain + ≤ 12 m | low | exists |
| **Sawgrass Key** | nature reserve | marsh, park, outpost | ≤ 17 m (ranger tower) | none | exists; no through roads |
| **Lantern Key** (470, 330) | gateway landmark | toll-plaza diner, lighthouse lookout | lighthouse 30 m; rest ≤ 8 m | low | phase 1 (T-036, A8) |
| **Tidewell Key** (x −585…−305, z 338…492) | working waterfront | fish market, boatyard, net sheds, motel strip, workers' housing | ≤ 12 m; water tower 30 m (landmark) | low–medium | phase 2 |
| **Seashell Row** (−110, 482) | residential islet | stilted bungalows, slips | ≤ 8 m | low | phase 2 |
| **North Quay** (old town north shore) | promenade + night-liner landing | quay, benches, kiosks; Night Market barge offshore | ≤ 6 m | — | phase 2 |
| **Lantana Shores** (x −1440…−1170, z −170…170) | satellite garden suburb | houses with pools, strip mall, school field, golf | ≤ 12 m (bridgehead strip ≤ 16 m) | low | phase 3 |
| **Ember Isle** (1110, 740) | boat-only resort | beach club, cabanas, a wild lagoon | ≤ 12 m | low | phase 3 |
| **Farshore** (x −1300…−900, z −1290…−1060) | mainland bridgehead town | main street, warehouses, a market, the bridge plaza | 10–40 m | medium | phase 4 |
| **Farshore Airfield** (x −1820…−1340, z −1330…−1170) | the mainland edge | runway, hangars, flight school | hangars ≤ 18 m, tower 24 m | low | phase 4 |

![City structure](D-003-img/D-003-structure.png)

## 1. City structure

**Why Solano Key is the CBD.** It already has the glass towers, the Spire, the stadium, the mall, the marina and the docks. It sits in the middle of the Grand Axis, and it is the end of the only mainland link we can imagine (the decorative bridge from its north shore). A CBD needs three things the key lacks:
- **More intensity at its core.** The core is the key's east third (x −700…−480).
- **A transit hub.** Solano Central, on reclaimed land just north of the core.
- **A clear edge between downtown and its neighbourhoods.** Marina Street (x −700) becomes the line: towers east of it, mid-rise and parks west of it, low houses at Mango Grove.

**Gradients (the rules that follow from the roles):**
- **Height:** one peak. The Solstice Spire (113 m, mast to about 165 m) stays the tallest building in the region and Glasswater Tower (112 m) second. New CBD towers on Glasswater Landing stay ≤ 95 m and step down towards the water, so the skyline reads as one cluster with one crown from every approach. Outside the CBD:
  - old town ≤ 32 m;
  - Palisade terrain + ≤ 12 m;
  - Tidewell, Lantana and Ember Isle ≤ 12 m (one landmark each may go higher: the water tower, the lighthouse);
  - Farshore 10–40 m;
  - the mainland skyline beyond is the "big city" on the horizon.
- **Protected view corridor:** the wedge from the Spire's terrace and the penthouse to the fireworks (x −620…−420 at the shore, narrowing to the show at (−440, −760)). Nothing over 20 m goes in it, and nothing solid goes in the north bay except the night liner's barge.
- **Land use:**
  - CBD: offices, hotels, nightlife, stadium, mall;
  - old town: hospitality, retail, beach, heritage;
  - Palisade: leisure;
  - Sawgrass: conservation;
  - Tidewell: maritime work and workers' homes;
  - suburbs: homes with local shops;
  - Farshore: logistics and the airfield.
  Each new area has **one** dominant use and **one** character, so the districts stay as readable as the four we have.
- **Density:** high in the CBD, medium in the old town and Farshore, low everywhere else, none in the reserve. In game terms that is building count per hectare, traffic and pedestrian density, and how lit it is at night.
- **The CBD's night:** the brightest place on the map (lit windows on the towers, neon on Halcyon Avenue's clubs, the Solano Central canopy, the Glideway's lit cars). Brightness falls off outwards, so at night you can read where the centre is from anywhere.

![Height transect](D-003-img/D-003-height-transect.png)

## 2. Growth areas and satellite suburbs

**Where the map can grow, and where it shouldn't:**
- **South bay: yes, plan C.** The causeway corridor gets small, corridor-shaped places (Lantern Key, Seashell Row, Tidewell). Beyond the causeway (z > 520) the open sea stays open for the horizon ship and the sunset.
- **North of the key: yes, a little.** Reclaimed land 140 m deep (Glasswater Landing), only west of the view corridor.
- **North bay in front of the old town: no.** It's the stage: the fireworks, the mainland skyline, the night liner. Only the North Quay on the old-town seawall and a moored barge.
- **West of the key: yes, a suburb.** Open sea to x ≈ −1460 today. The fishing boat's route (x −1150…−1180) moves west.
- **Sawgrass: no.** No through roads. The East Gate (phase 1) is the only new road, along its north shore.
- **East beyond Palisade: no road.** Ember Isle (the SE horizon island, 230 m radius) becomes a boat-only resort. It sits in the sunset direction from the beach.
- **The mainland edge (z ≈ −1120): yes, in phase 4.** It is the region's real frontier (unlimited land), reached by making the decorative mainland bridge real. The horizon skyline moves back to z ≈ −1700 so the shore can be built.

**The areas, one by one:**

- **Lantern Key and the Lantern Causeway (phase 1, queued).** As specified in D-002 plan C: the toll-plaza diner, the lighthouse lookout and the Driftwood Bascule. It connects South Cove (Palisade) to Sawgrass East Gate.
- **Tidewell Key (phase 2).**
  - **What it is:** the working waterfront: weathered clapboard and tin roofs, a fish market, a boatyard with a hull on the slip, net sheds, a motel strip, and a 30 m water tower as its landmark.
  - **Where:** x −585…−305, z 338…492.
  - **Connections:** the Lantern Causeway is its Main Street; the Pylon Spur runs north to the old town and the Lagoon Drawbridge west to Sawgrass.
- **Seashell Row (phase 2).** A stilted residential islet at (−110, 482) with a buyable home and a boat slip, reached by a short spur off the causeway.
- **North Quay, the Night Market barge and the night liner (phase 2).**
  - **The quay:** 120 m of timber on the old town's north seawall (x −60…60). It faces the mainland skyline and the fireworks.
  - **The barge:** moored at (−200, −330).
  - **The liner:** the bay ferry with light strips, running Glasswater – barge – North Quay – the Palisade bluffs (D-002 plan B).
- **Glasswater Landing (phase 3).** The CBD's waterfront extension on 140 m of reclaimed land north of the key, x −1060…−640, z −290…−150. It holds:
  - **Solano Central:** the hub at (−700, −215), with a Glideway station, the liner and water-taxi pier, a bus loop and the cab rank;
  - a convention hall;
  - two towers ≤ 95 m;
  - a fireworks lawn on the water.
  Dockside Road extends north across the Sunbowl car park to it; the Farshore Bridge lands on it in phase 4.
- **The Glideway (phase 3).** An elevated 80s people mover, rideable as a passenger. It runs:
  - from Lantana Shores along the north side of Halcyon Avenue (Mango Grove, Fernwood, Glasswater stations);
  - with a branch north on Marina Street to Solano Central;
  - over the Halcyon Causeway to **Pylon Station** at the old town's west gateway.
  It **stops at the gateway** and never runs down the historic boulevard. It is about 1.2 km of guideway on instanced piers.
- **Lantana Shores (phase 3).**
  - **What it is:** the first satellite suburb: a garden suburb of curving streets and cul-de-sacs, houses with pools, a strip mall with a diner at the bridgehead, a school football field and a small golf course on the water.
  - **Where:** x −1440…−1170, z −170…170.
  - **Connections:** the **Halcyon West Bridge** carries the Grand Axis on from Halcyon Avenue's west end (−1066, 53) to (−1170, 53), about 100 m. That makes Solano Key a through-centre instead of an end, plus the Glideway.
  - **Why stop:** the next home tier (a family house with a pool and a garage), a strip-mall venue, quiet streets for skating.
- **Ember Isle (phase 3).** A boat-only resort island at (1110, 740), now horizon scenery: a beach club, cabanas, a wild lagoon and a cliff path. It's reached by a ferry line from the South Cove jetty and by your own boat. A deliberate "far place" the cab cannot reach.
- **Farshore Bridge and the Midbay Light (phase 4).** The decorative mainland bridge (`horizon.js` CW_A → CW_B) is rebuilt as a real 4-lane bridge from Glasswater Landing (−880, −290) to the mainland (−985, −1060), about 780 m. A small lookout islet, the Midbay Light, sits at (−925, −660), 500 m from the fireworks.
- **Farshore (phase 4).** The mainland bridgehead town: a main street, warehouses, a farmers' market and the bridge plaza. x −1300…−900, z −1290…−1060.
- **Farshore Airfield (phase 4).** A 480 m runway, hangars, a control tower and a flight school (an activity for the helicopter and stunts). x −1820…−1340, z −1330…−1170.

![Growth phases](D-003-img/D-003-growth-phases.png)

## 3. Movement: the transit and road hierarchy

![Movement hierarchy](D-003-img/D-003-movement-hierarchy.png)

| Tier | What | Character | Speed (avg used in D-002) | Rules |
| --- | --- | --- | --- | --- |
| 1 · regional arterial | **Grand Axis**: Halcyon West Bridge – Halcyon Ave – Halcyon Causeway – Lumina Blvd – Lumina East Viaduct; **Farshore Bridge** (phase 4) with the Dockside Road extension | 4 lanes, signals only in towns, wide sidewalks in the CBD | 22 m/s in town, 28 on bridges | the spine every district hangs off; no driveways on bridges |
| 2 · causeway / collector | Lantern Causeway, Pylon Spur, Lagoon Drawbridge spoke, Sawgrass Trestle, Palisade switchbacks, Lantana loop | 2 lanes, scenic, few junctions | 28 on causeways, 14 on the trestle and switchbacks | each satellite joins tier 1 or 2 at a **gateway node** |
| 3 · local | town grids (old town, Solano, Tidewell, Lantana, Farshore) | 2 lanes + parking, signals at main crossings | 16 | through traffic discouraged by layout (T-junctions, loops) |
| 4 · park / leisure | park roads, boardwalks, quays, the airfield apron | slow, shared with pedestrians | ≤ 14 | no AI through traffic |
| water | **night liner** (north bay, 19:00–23:30), **water taxi** (south bay stops), **Ember Isle ferry** | scheduled or on call | 18 m/s taxi | stops at piers that already exist where possible |
| rail | **Glideway** (phase 3) | elevated people mover, 6 stations | ≈ 15 m/s | stays out of the historic old town; ends at the Pylon gateway |
| cab | hail a cab to a visited place (phase 3) | fast travel, fade | 15 s | not while wanted; never to boat-only places |

**Nodes (Lynch) to design as places, not just junctions:**
- Pylon Junction (old-town gateway, Glideway terminus);
- Solano Central (hub);
- the Lantana bridgehead;
- South Cove (Palisade's south gate);
- Sawgrass East Gate;
- Tidewell Main Street;
- the Farshore bridge plaza.

Each gets a gateway model from the district kit (pylons or an arch, its name in neon, a landmark in view).

**How traffic, nav and GPS scale:**
- **AI traffic:**
  - **Today:** cars are recycled by sampling random edges from the *whole* lane graph (90 tries) and keeping one near the player. As the graph grows (about ×3 edges by phase 4), the share of edges near the player shrinks and the roads near you empty out.
  - **Fix (slice 1.2):** a spatial index of lane edges (a grid of buckets) and a car budget per active region (the CBD gets the most).
  - The lane graph itself stays global: a few hundred nodes is cheap.
  - Pedestrians: the same, per region.
- **Nav grids:** today they are single rectangles over the whole world: drive 3 m cells (118k), walk 2 m (341k), boat 4 m (238k), plus 17 B/cell of search arrays. At phase-4 bounds (x −1850…1400, z −1330…1000) they'd be 842k / 1.89M / 473k cells, about 32 MB of search state for walking alone. Tile them instead:
  - **One grid per region** (its rect + 30 m), built lazily on first use (the T-009 lazy-nav pattern).
  - **Long routes on the road go over the lane graph** (macro A*), using grids only for the first and last tile.
  - **Boats** get a coarse waypoint graph between channels and gates (drawbridges, arches) with tiles at the ends.
- **GPS, map and minimap:**
  - bounds, labels and road drawing come from the region registry (rects + polylines);
  - `bigmap.js` `clampView` comes from the union of regions;
  - the GPS chip names the next gateway ("VIA PYLON JUNCTION") on long routes, a cheap wayfinding win.
- **Sea and boats:**
  - `islandDist` / `nearestLand` / `onDeck` iterate the regions' `land.sd` terms.
  - AI boat routes are validated against them in a test.
  - The boat bounds grow per phase:
    - phase 3: x −1700…1400 (Lantana, Ember Isle);
    - phase 4: z to −1330 (mainland shore).

## 4. Phasing (each slice about 2 tasks: models → antigravity, systems/wiring → codex)

Each phase ends with an **optimisation checkpoint**: `viewperf.py` for all views, plus `debug.mem()` against the table in §6. Then the next phase starts.

| Phase | Slice | Models (antigravity) | Systems / wiring (codex) | Gate / notes |
| --- | --- | --- | --- | --- |
| **1 · close the loop** | 1.1 Lantern Causeway | **A8** (queued): causeway kit, Driftwood Bascule, Lantern Key | **T-036** (queued): road polylines, nav, GPS, map, traffic, sea, culling, silhouette | — |
| | 1.2 District kit + measurement | gateway and wayfinding kit: district pylons/arch, sign family, lamp families per district, shared silhouette conventions | `world/regions.js` registry; Palisade and Sawgrass moved onto it (zero visual change); `debug.mem()`; per-district build-time marks; lane-edge spatial index; viewperf views for Sawgrass, Palisade and the causeway | must cost nothing in any view |
| **2 · working waterfront + north shore** | 2.1 Tidewell Key | the town (Main Street, boatyard, fish market, water tower, motel strip) | region wiring, its traffic signal, venues and doors, `sailB` reroute, Tidewell test | first L-size district on the kit |
| | 2.2 Pylon Spur, Lagoon Drawbridge, Seashell Row | spur trestle, lift span, islet with a home | junction on the causeway approach (`causewaySpan.js`), drawbridge leaf (boat gate), the home + **save schema bump** | AGENTS rule 4 |
| | 2.3 North Quay + night liner | quay, Night Market barge, liner light strips (builds on T-031) | liner passenger mode on `vehicles/boats.js`, stops, the fireworks-night hold | the owner's "boats are dark at night" |
| **3 · the CBD grows** | **3.0 Scale gate** | far-LOD review of every district's silhouette | **lazy build on approach + dispose far away**, compact vertex formats, CPU copies dropped for render-only meshes, nav tiles per region | required before 3.1; target: geometry ≤ the phase-2 figure |
| | 3.1 Glasswater Landing | Solano Central hub, convention hall, 2 towers ≤ 95 m, fireworks lawn | landfill land and sea terms, Dockside Road extension north, hub wiring (liner, taxi, cab rank) | view corridor enforced by a test |
| | 3.2 Glideway | guideway kit (instanced piers), 6 stations, the train | ride system (board, sit, camera, stops), collisions with the roads below | stops at Pylon Junction |
| | 3.3 Lantana Shores | suburb kit: houses, strip mall, school field, golf | Halcyon West Bridge, region wiring, boat bounds west, fisher route, a home tier (save bump) | first satellite suburb |
| | 3.4 Ember Isle + cab | the island resort | the ferry line from South Cove, hail-a-cab | the cab can't reach Ember Isle |
| **4 · the mainland edge** | 4.0 New horizon | mainland skyline rebuilt at z ≈ −1700 with LODs | `horizon.js` and fog distances, boat and air bounds north | the fireworks stay at (−440, −760) |
| | 4.1 Farshore Bridge + Midbay Light | the real bridge (replaces the decorative span), lookout islet | tier-1 wiring, bridgehead node, horizon span removed | — |
| | 4.2 Farshore | the town | region wiring, traffic budget, venues | — |
| | 4.3 Farshore Airfield | runway, hangars, tower, flight school | helicopter landing zones, flight-school activity, stunts | — |

**Story hooks (antigravity, per phase, using the existing cast):**
- **Phase 1:** Opening Day on the Lantern Causeway (Dee leads on skates; Marty Glitz wants his name on the toll booths).
- **Phase 2:** Cap'n Rudy's old friend at the Tidewell boatyard; a Night Market side job; BEEP-86 filming the fireworks from the liner.
- **Phase 3:** Marty Glitz's "Glitz Tower" bid for Glasswater Landing, which would break the height rule and block the view corridor. You stop it, so the rule becomes a story beat. The Glideway's opening-night test ride.
- **Phase 4:** a convoy over the new bridge; the flight school's first solo.

## 5. The district kit (the spec every new area follows)

**Files** (following `palisade.js` / `palisadeModels.js` / `palisadeWorld.js`):
- `src/world/<id>.js` is **pure data** and exports `REGION`. No three.js imports, so collision, nav, the map and tests can read it without building anything.
- `src/world/<id>Models.js` holds the **procedural models**: functions `(seed, …) → { solid, neon, colliders, glows, anchors }`, with vertex colours and no textures (`docs/MODEL_BRIEF.md`). Model-lab ready.
- `src/world/<id>World.js` is the **builder**: `build(ctx) → { group, update(dt), dispose() }`. It merges statics (1 solid + 1 neon call), instances repeats, uses 1 glow-sprite call and 1 sign call, and fills `L` lists (doors, footprints, parking).
- Optional:
  - `src/actors/<id>Fauna.js` (wildlife);
  - `src/game/<id>Story.js` (jobs);
  - `tests/<id>test.py`;
  - zh entries via `tools/i18n-extract.mjs`.
- **Registration is one line** in `src/world/regions.js` (`REGIONS = [...]`). Every shared system iterates that list:
  - `districts.js` (culling and the shared silhouette);
  - `sea.js` (land terms);
  - `nav.js` (tiles and bounds);
  - `roads.js` (lane graph);
  - `layout.js` (road rects and polylines, footprint checks);
  - `bigmap.js` and the minimap;
  - zone names;
  - the debug placement checks.
  Today each district hand-edits about eight shared files. After 1.2, a new district edits none of them.

```js
// src/world/tidewell.js (illustrative)
export const REGION = {
  id: 'tidewell', name: 'TIDEWELL KEY', size: 'L',            // S | M | L (budget class below)
  rect: { x0: -585, x1: -305, z0: 338, z1: 492 },             // culling, sea, nav tile, map bounds
  cull: { show: 240, hide: 270 },                             // metres (× VIEW.far)
  land: { sd: (x, z) => 0, bed: (x, z) => null },             // signed distance to shore; sea-bed height or null
  roads: { rects: [], links: [], traffic: { nodes: [], links: [], joins: [] } },
  zone: (x, z) => null,                                       // HUD name of the spot, or null
  docks: [], ladders: [], parking: [], pedZones: [], spawns: [],
  anchors: {
    landmark: { x, z, h },                                    // seen from ≥ 600 m, also in the silhouette
    gateway: { x, z, yaw },                                   // where you arrive: pylons/arch from the kit
    photo: [], sunset: { x, z, yaw },                         // album spots + one "wait for sunset" seat
    wildlife: [], stunts: [], story: {},                      // fauna zones, ramps, job givers' doors
  },
  silBoxes: [],                                               // far silhouette boxes (merged into the shared one)
  build: (ctx) => import('./tidewellWorld.js').then((m) => m.build(ctx)),   // lazy from slice 3.0 (same bundle)
};
```

**Budget per district (active, on Low and High; far away it costs only its share of the shared silhouette and its points in the horizon's night lights):**

| Class | Examples | Draw calls | Triangles | Unique geometry | Build time (desktop) | Culling |
| --- | --- | --- | --- | --- | --- | --- |
| S | islet, causeway chunk, quay | ≤ 4 | ≤ 30k | ≤ 2 MB | ≤ 40 ms | 300/330 m |
| M | Lantern Key, Ember Isle, Glasswater Landing | ≤ 7 | ≤ 80k | ≤ 5 MB | ≤ 100 ms | 300/330 m |
| L | Tidewell, Lantana Shores, Farshore | ≤ 10 | ≤ 160k | ≤ 9 MB | ≤ 200 ms | set so every benchmark view outside the district sees only the silhouette |

For scale, Palisade today has about 127k triangles in its scene group (painted terrain about 24.5k, merged solids and neon about 47.8k, the rest instanced palms, signs and fauna) and about 7 calls. Every existing `viewperf.py` view keeps the AGENTS rule of **+10 % per change**. A phase also keeps its *total* within +10 % per view, or it schedules an optimisation pass.

**What every district must include:**
- **Lynch checklist:**
  - one **landmark** visible from 600 m and present in the silhouette;
  - one **gateway** node where you arrive;
  - a named main **path**;
  - a visible **edge**: seawall, beach, rocks or bluffs;
  - one dominant **use and character** (§1).
- **Night:**
  - a district night colour (Tidewell: sodium amber and green fishing lights; Lantana: warm porch lamps and pool blue; Glasswater Landing: cyan and white);
  - lamps every 30–40 m on roads;
  - `aWin` windows;
  - neon only on the landmark, the gateway and venues;
  - `lampPatch` light maps on the ground;
  - glow sprites in 1 call;
  - far lights in the horizon point set (0 calls).
  No dark districts: every boat, quay and bridge is lit (the T-031 lesson).
- **Wildlife:** one niche species with zones off the roads (Tidewell: pelicans on pilings; Lantana: ibis on the lawns; Ember Isle: sea turtles at night; Farshore: gulls at the market). Animals flee (AGENTS rule 2).
- **Photo spots:** at least 2 album anchors (`game/parkAlbum.js`) and one seat with "wait for the sunset / night".
- **Story:** anchors for one main beat and two side jobs (givers' doors, a minimap star), using the existing cast where it fits.
- **zh:**
  - every new UI string goes through the extractor;
  - proper names stay in English with a zh descriptor, as today ("Lumina 大道"): "Tidewell 岛", "Glasswater 码头区", "Lantana 海岸", "Farshore 镇", "Farshore 机场", "Ember 岛", "Glideway 轻轨", "Solano 中央站", "Lantern 岛";
  - the final wording is for the T-020 translators.
- **Saves:** a district only touches `saves.js` if it adds something owned (a home, a boat berth), with a version bump and migration.

**Tests every district needs (`tests/<id>test.py`, added to the regression set):**
1. Boots with no page errors; `debug.warp('<id>')` lands on dry land at the gateway.
2. The placement checks all return `[]`: `debug.footprints()`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad`.
3. Zone names at sample points; `REGION.land.sd` has the right sign at sample points on land and at sea.
4. **Roads:** the lane graph is connected (no dead lane ends except marked cul-de-sacs). The GPS drive route from the spawn reaches the gateway; the walk and boat routes reach the dock.
5. **Culling:** detailed near (`group.visible`), silhouette far, with no frame where both are hidden.
6. **Boats:** the AI boat routes stay at least 10 m from the district's solids, and drawbridges and arches pass boats when open.
7. **Perf:** a district view in `viewperf.py` plus before/after for every existing view (calls and triangles within the budget), and `debug.mem()` before/after (geometry bytes within the class budget).
8. **i18n:** the `i18ntest.py` coverage for the new strings; `smoke.py` and `savetest.py` in both locales.
9. Interiors: `tools/zfight-scan.py`. Owned things: `savetest.py` round trip and an old-save migration.

## 6. Scaling performance: when the single file needs lazy building

**Measured now** (headless Chrome + SwiftShader, `dist/index.html` of 2026-12-16, new game, spawn view):

| What | Value | How |
| --- | --- | --- |
| Triangles in the scene (all districts built, visible or not; instances counted) | **1.78 M** | sum over `scene` meshes |
| by district group | old town 509k · Solano Key 354k · Sawgrass 206k · Palisade 127k | top-level scene groups |
| Unique vertex data (CPU copy; the GPU holds about the same again) | **82 MB** | attribute `ArrayBuffer`s, each counted once |
| Vertex layout of the big merged meshes | position + normal + colour as Float32 = **36 B per vertex**, non-indexed | attribute inspection |
| JS heap | 198 MB used / 262 MB total | `performance.memory` |
| Renderer | 129 geometries, 30 textures; spawn view 112 calls / 710k triangles | `renderer.info` |
| Load → playable | about 15 s (SwiftShader; real GPUs are faster) | test boot timer |
| `dist/index.html` | 3.05 MB (file size is not a constraint, AGENTS §5) | — |

**Estimate per phase** (triangles from the budget classes above; geometry at the measured average of about 46 B per triangle; current formats):

| After | New areas | Triangles built | Unique geometry (CPU; GPU ≈ same) | Nav (all grids, today's design) |
| --- | --- | --- | --- | --- |
| today | — | 1.78 M | 82 MB | 0.7 M cells |
| phase 1 | Lantern Causeway, Lantern Key | ≈ 1.85 M | ≈ 86 MB | ≈ 0.8 M |
| phase 2 | Tidewell, spur and drawbridge, Seashell Row, North Quay, liner | ≈ 2.1 M | ≈ 98 MB | ≈ 0.9 M |
| phase 3 | Glasswater Landing, Glideway, Lantana Shores, Ember Isle | ≈ 2.75 M | ≈ 128 MB | ≈ 1.6 M |
| phase 4 | Farshore Bridge, Farshore, airfield, new horizon | ≈ 3.2 M | ≈ 150 MB | ≈ 3.2 M (≈ 55 MB with search arrays) |

**Where it breaks, and what to do (in order of cost):**
1. **Nothing breaks in phases 1–2.** They add about 18 % geometry and stay inside today's design.
2. **Phase 3 is the gate (slice 3.0).** Past about 2.5 M triangles or 120 MB of geometry, three things grow together:
   - boot time (everything is built before you can play);
   - memory (CPU and GPU copies);
   - the global nav grids.
   Do, in this order:
   - **Compact vertex formats** for merged statics: normals as normalised Int8×4 and colours as Uint8×4. That is 36 → 20 B per vertex, about −45 % geometry, with no visual change.
   - **Drop CPU copies** of render-only meshes after upload (colliders, surfaces and footprints are separate data already). That halves the CPU side.
   - **Lazy build:** build a district's detailed group when you come within its culling radius + 200 m, time-sliced over idle frames behind the silhouette that already stands in for it. Dispose it after 2 minutes beyond 2× that radius. Boot builds only the district you start in plus the silhouettes.
   - **Nav tiles per region** (§3).
   This is still the single HTML file (code is small; building is the cost), so no network streaming or asset loading is needed.
3. **Phase 4** needs the lazy build already working. Then resident memory scales with *where you are* (2–3 districts), not with the size of the map.

**What to measure first** (slice 1.2):
1. **`debug.mem()`** returns:
   - per region: unique geometry bytes (each buffer counted once, as in this review), texture bytes and draw calls;
   - JS heap;
   - nav grid bytes;
   - measured after boot and after visiting every district.
   It is the number every handoff reports from then on.
2. **Build time per district:** `performance.mark` around each builder, plus boot-to-play on the owner's phone (Low) and a desktop (High).
3. **The real ceiling:** load the game on the owner's oldest supported phone, with a debug flag that builds a district several times over, until the tab is killed. That gives the true memory budget to replace the estimates above.
4. **View costs:** district views in `viewperf.py` (Sawgrass, Palisade, the causeway; then each new district).
5. **Nav:** grid build time and bytes per kind (drive, walk, boat), to confirm when tiling becomes necessary.

How these numbers were measured: a Playwright script booted the game with `tests/common.py` and summed the scene's meshes. Triangles are index count ÷ 3, times instances. Geometry bytes count each attribute's `ArrayBuffer` once. It is not committed (this PR is the review and its images only). Slice 1.2 turns it into `debug.mem()`.

## Lead's decisions

*Decided 2026-12-16 by the lead with the owner.*

1. **Accepted:** Solano Key as the CBD and the region's peak, the Grand Axis, and the four phases in this order. The height rules, the open north bay, the view corridor from the Spire to the fireworks, and no through roads in Sawgrass all stand.
2. **New (owner): the old town and Solano Key read as one city.** The districts don't move: saves, missions, nav and tests all use today's coordinates. Instead, the 180 m strait between them (x −480…−300, the Halcyon Causeway span) gets **knitted**. Reclaimed waterfront on both shores runs up to a ~50 m boat channel under the span (`CHANNEL_X0…X1`, kept for boats and the airboat). The span ends in built frontage, so crossing it feels like a city street over a canal, not a causeway between islands. Heights step down from the CBD core (east Solano, 90–113 m) to the old town's 32 m. This is **T-037**, in phase 2, design first.
3. **Changed (owner): loading comes first, not at slice 3.0.** Build the start area, let the player in, build the rest while they play. Slice 1.2 (`debug.mem()`) folds into **D-004**, a system review of loading and memory (brief: `docs/collab/briefs/D-004-loading-memory.md`). Its first build slice, progressive boot, goes ahead as soon as the review is decided. The memory steps (compact vertex formats, dropping CPU copies, disposing far districts) still have to land before phase 3.
4. Every new district follows the district kit (§5). The kit and the `REGION` registry go in with the first new district after T-036, which is Tidewell Key.
