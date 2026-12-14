# D-001 — A New District: Three Concepts for the Owner

## Summary
- **Goal:** Propose three clearly different new districts for Neon Coast so the owner can pick one before any code or models are built. Docs only; no code changed.
- **1. Palisade Heights (East · Road Bridge):** A 32 m terraced limestone headland off Lumina Point with pastel switchbacks, the Starlite Drive-In, and Wave 86 FM's cliffside observatory — brings verticality and winding driving/downhill skating to a currently flat map.
- **2. Lantern Atoll (South-East · Boat + Ferry):** A car-free coral archipelago wrapping the existing horizon lighthouse at `(470, 330)` into a stilt-dock floating night market, twin sea arches, and a sunken 1960s freighter for snorkel salvage diving.
- **3. Astra Cay (North-East Bay · Air + Boat):** A sleek 1986 retro-futurist aerospace cay in the empty northern bay with a 340 m drag/speedway runway, glowing geodesic biodome, and 44 m weather-rocket launch gantry — built for top speed, choppers, and air-taxi hops.
- **Map & Sightlines:** Every concept sits ≥ 467 m from the closest benchmark camera (`street` at `(-10, 67)`), clears all AI boat routes (`ferry`, `sailA`, `sailB`, `fisher`), and keeps the north sightline from Solstice Terrace/Penthouse to the bay fireworks (`-440, -760`) wide open.
- **Performance:** With `districts.js` culling (`300 / 330 m`) and a 1-draw-call `horizon.silhouette()`, all three add **+1 call (< +1.4 % Low, < +1.0 % High)** and **≤ 0.2k tris (< +0.05 %)** to existing views, and stay inside the **≤ +10 %** per-view budget inside and on approach.
- **Rules & Scope:** 100 % original IP, nobody gets hurt, `EVENTS_ON` stays `false`, each adds at most **one** new gameplay system, and each bumps `saves.js` cleanly from schema 6 → 7.

---

## Side-by-Side Comparison

| Dimension | 1. Palisade Heights | 2. Lantern Atoll | 3. Astra Cay |
| --- | --- | --- | --- |
| **Core Fantasy** | Glitzy 80s terraced cliffside resort, switchback canyon cruise & hilltop drive-in | Car-free tropical coral ring, climbable lighthouse, floating night bazaar & wreck dive | Retro-futurist 1986 space-coast test island, 340 m runway speedway & weather rockets |
| **Map Position** | East of Old Town (`x: +460..+820`, `z: -150..+170`) | South-East sea around existing lighthouse (`x: +430..+780`, `z: +260..+540`) | North-East Bay (`x: +180..+560`, `z: -620..-360`) |
| **Size** | 360 m × 320 m (3 tiers, `y = 0..32 m`) | 350 m × 280 m (4 cays + 140 m lagoon) | 380 m × 260 m (flat concrete cay, `y = 0 m`) |
| **How You Reach It** | **Road bridge** (Lumina East Viaduct from `x = +300, z = 53`), plus cove jetty & summit helipad | **Boat-only + scheduled Bay Ferry** ($10 shuttle from Driftwood Pier) + outer chopper float | **Air-first + Boat** (chopper, $25 Air-Taxi floatplane from Driftwood Pier, or boat slipway) |
| **Signature New System (≤ 1)** | Switchback Hillclimb & Downhill Skate Time-Trials | Reef Salvage Diving (sonar pings + buoyant 80s relics in `underwater.js`) | Runway 86 Speed-Trap & Bay Aerial Sky-Rings |
| **Existing Systems Used** | Driving, skating, `surfaces.js` curves/ramps, TV canvas (Drive-In), stunts, homes, venues, camera | Boats/jet skis, snorkel vest, `underwater.js`, Sawgrass slalom rings, houseboat fishing, homes, camera/album | Helicopter, cars/bikes, `fireworks.js` GPU pool, stunts, homes, paint/garage |
| **Night Signature** | Tiered neon hairpin walls, Drive-In glow, lit turquoise cliff pools, 56 m red/pink radio mast | Rotating 300 m lighthouse beam, warm string-lantern bazaar, bioluminescent night reef | Pulsing cyan/amber runway chase lights, violet geodesic dome, floodlit 44 m launch gantry |
| **Existing Views Impact** | +1 call / +0.2k tris (silhouette) | +1 call / +0.2k tris (silhouette; reuses horizon beam) | +1 call / +0.15k tris (silhouette) |
| **District Budget (Active)** | ~7–9 calls · ~44k–55k tris (Low / High) | ~7–8 calls · ~38k–46k tris above water (+0 surface calls for wreck) | ~7–8 calls · ~32k–40k tris (lightest terrain) |
| **Build Effort / Risk** | Medium-High (sloped terraced roads on `surfaces.js`) | Medium (multi-islet bed + `underwater.js` wreck + ferry shuttle) | Low-Medium (flat slab + straight runway + reuses `fireworks.js`) |

![Map overview of all three D-001 district concepts in exact Neon Coast world coordinates](D-001-img/map-overview.png)

![Side-by-side nighttime skyline silhouettes of the three concepts viewed across the water](D-001-img/night-silhouettes.png)

---

## Measured Performance Baseline (Current Build)

Quick headless SwiftShader probe of `dist/index.html` (`960 × 540`, `dpr = 1`, `adaptive = false`) to ground the +10 % budgets below:

| View | Low (Calls / Tris) | Low +10 % Allowance | High (Calls / Tris) | High +10 % Allowance | Active Districts (`A, B, C`) |
| --- | --- | --- | --- | --- | --- |
| `street` `(-10, 67)` | 71 / 586.0k | +7 / +58.6k | 101 / 682.3k | +10 / +68.2k | Old Town only (`T, F, F`) |
| `bridge` `(-390, 58)` | 105 / 595.2k | +10 / +59.5k | 119 / 676.6k | +11 / +67.7k | Old Town + Solano (`T, T, F`) |
| `west-wall` `(-298, 67)` | 106 / 767.5k | +10 / +76.7k | 128 / 838.8k | +12 / +83.9k | Old Town + Solano (`T, T, F`) |
| `sawgrass` `(-860, 375)` | 63 / 604.8k | +6 / +60.5k | 78 / 747.2k | +7 / +74.7k | Solano + Sawgrass (`F, T, T`) |

All three candidate footprints sit **≥ 467 m** from `street` `(-10, 67)` and even further from every other `tests/viewperf.py` camera. Adding a fourth district `D` to `src/world/districts.js` with Sawgrass-style culling (`showD = dD < (showD ? 330 : 300) * VIEW.far`) ensures existing benchmark views draw **only a single 1-draw-call `horizon.silhouette()`** (~140–200 tris), while active and overlap views stay comfortably inside +10 %.

---

## Concept 1: Palisade Heights (East — Terraced Cliffside Headland)

### Fantasy
Just east of Old Town across a sunlit turquoise channel, Palisade Heights is Neon Coast's gilded hillside getaway—a chalk-white limestone bluff carved into three sweeping switchback tiers of pastel cliffside villas, terraced palm gardens, and sunset overlooks. Every existing island on the coast is flat at sea level; Palisade Heights gives 1986 Neon Coast its dramatic coastal elevation, where record producers, stunt drivers, and late-night skaters climb 32 metres above the surf to catch a double feature at the **Starlite Drive-In** (already teased on Solano Key's billboards), tune into the cliff-edge **Wave 86 FM** broadcast rotunda, and carve sweeping hairpin bends with Old Town, Coral Beach, and Solano Key's glass towers glittering below.

### Map
- **Coordinates (`src/world/layout.js` space):** `x: +460 to +820`, `z: -150 to +170` (360 m east-west × 320 m north-south; three stepped elevation tiers at `y = 0 m`, `y = 14 m`, and `y = 28–32 m`).
- **Access:** **Road bridge** — the **Lumina East Viaduct** (`x = +300 to +460`, `z = 44..62`, 160 m long, 18 m wide) removes the `Lumina Point · Road Ends` barrier at the east end of Lumina Boulevard and crosses the channel on an arched 6.5 m centre span (40 m clear water underneath so boats pass freely between the bay and Coral Beach). Boats can also land at a **South Cove Jetty** (`x = +540, z = +170`), and helicopters can land on the summit **Observatory Pad** (`x = +735, z = -15`).
- **Full Map (`M` / `bigmap.js`) & Clearance:** Balances Old Town on the east side just as Solano Key balances it on the west. Clears the existing horizon Lighthouse `(470, 330)` by 160 m to the north, clears `sailA` (`x ≤ +120`) and `ferry` (`x ≤ +150`), and sits **470 m** from `street` `(-10, 67)`. Needs `hud.js` `mapBase` extended east by `+520 px`, `bigmap.js` east clamp extended to `x ≤ +950`, a fourth anchor in `seaPull()`, and `nav.js` `drive`/`walk` bounds extended to `x = +840`.

### Landmarks
1. **Lumina East Viaduct (`x = 300..460, z = 44..62`):** A 160 m pastel-concrete twin-arch road bridge built from tileable 20 m deck segments with stepped Art-Deco pylons, palm-motif lamp brackets, and a 6.5 m boat-clearance centre arch.
2. **The Starlite Drive-In (`x = 580, z = 40`, mid-terrace `y = 14 m`):** A 26 m × 14 m curved white outdoor cinema screen framed in teal-and-pink neon sunburst fins over a terraced parking amphitheatre, backed by a retro projection/snack kiosk and rows of clip-on speaker posts.
3. **Wave 86 FM Observatory & Mast (`x = 710, z = -40`, summit `y = 30 m`):** A white-and-coral Art-Deco broadcast rotunda crowned with a ribbed chrome dome, wraparound glass lookout balcony facing west toward the sunset, and a 26 m neon-ringed radio mast with blinking red aviation lights.
4. **Cascada Cliffside Villas & Grand Stair (`x = 560..760, z = 100..150`, `y = 0 → 28 m`):** Three cantilevered pastel stucco villas stepped into the limestone bluff with glowing turquoise infinity pools overhanging the south cliff and a zig-zag coastal staircase connecting the cove jetty to the summit.

### Things to Do
1. **Switchback Hillclimb & Downhill Skate Time-Trials *(1 new system)*:** Trigger timed checkpoint runs up the hairpin cliff road in any car or motorbike, or drop in from the Wave 86 summit on roller skates down a dedicated neon-edged skate chute with speed strips; best times save in schema 7 and unlock the **Sunset Drifter** jacket + cash.
2. **Starlite Drive-In Cinema *(reuses home TV canvas system in `roomPrimitives.js` + `eat.js`)*:** Park any vehicle in a speaker bay and press `E` to tune in and watch looping original 80s painted-canvas shorts (*Neon Drifter*, *Laser Reef*, *Synth Squad 86*) on the 26 m screen, with a kiosk selling Buttered Popcorn and Starlite Slush.
3. **Cliffside Villa Sol *(reuses `homes.js` / `homerooms.js`)*:** A $65,000 top-tier luxury home listed at Coral Keys Realty and Skyline Estates, with a swimmable cliff-edge infinity pool, a private garage bay, and a real-world sunset window view back over Old Town and Solano Key.
4. **3 Cliff-Drop Stunt Jumps *(reuses `stunts.js`)*:** Canyon Leap over the Drive-In apron, Cove Jetty Sea Splash off the lower terrace, and Summit Hairpin Kicker launching across the upper switchback.
5. **Wave 86 FM Booth & Cliff Vista Shots *(reuses `venues.js` + `park.js` camera/album)*:** Walk into the Observatory broadcast deck to chat with **DJ Roxy**, change the coast's radio mood, and snap 4 panoramic sunset/skyline bonus pages for the camera album.

### Night
After dark, Palisade Heights turns into a terraced neon amphitheatre floating above the eastern sea. Continuous hot-pink and cyan neon accent tubes trace the retaining walls up every switchback; warm amber lamp pools step across the Lumina East Viaduct; the 26 m Starlite Drive-In screen flickers cool blue and magenta over rows of glowing tail-lights; cantilevered villa infinity pools shine bright turquoise from underwater strips; and Wave 86 FM's neon-ringed mast pulses 56 m above the water, answering the Solstice Spire on the opposite end of the skyline.

### Cost
- **Existing views (all 7 `viewperf.py` cameras, ≥ 470 m away):** Hidden by `districts.js` (`300 / 330 m * VIEW.far`); drawn as **1 `horizon.silhouette()` mesh** (~16 boxes = **~192 tris**). Net delta: **+1 draw call (< +1.4 % Low, < +1.0 % High)**, **+0.2k tris (< +0.05 %)**.
- **Active district budget (merged + instanced):**
  - Stepped terrain heightfield + painted road/cliff canvas: **1 call, ~12k tris**
  - Merged static structures (viaduct, Drive-In, Observatory, villas, retaining walls, stairs): **1 call, ~24k tris**
  - Merged emissive neon strips & glow points (`glow.js`): **2 calls, ~2.5k tris**
  - Instanced palms/cypresses (thinned on Low): **1–2 calls, ~5k tris (Low) / ~9k tris (High)**
  - Starlite Drive-In canvas screen + optional time-trial gates: **1–2 calls, ~1k tris**
  - **Subtotal:** **~7–8 calls / ~44.5k tris (Low)**, **~8–9 calls / ~49k tris (High)**.
- **Overlap check (on the Viaduct at `x = +380`, where Old Town is also active):** Even paired with Old Town's full scene (`bridge`/`west-wall` baseline 105–106 calls / 595k–767k tris Low; 119–128 calls / 677k–839k tris High), adding ≤ 8 calls and ≤ 49k tris stays **≤ +8 % calls and ≤ +8 % tris** on both Low and High. From the upper terrace (`x > +720`), Old Town culls to its 1-call silhouette so total calls drop well below `street`.

### Split & Order
1. **Models & Content (Antigravity/Gemini):** `src/world/palisadeModels.js` — viaduct segments, Starlite Drive-In screen/kiosk/speaker posts, Wave 86 Observatory & mast, cantilevered cliff villas, terraced stair/wall kit (procedural vertex-coloured, within `MODEL_BRIEF.md` budgets).
2. **Systems & Wiring (Codex):** `src/world/palisade.js` (heightfield, switchback `surfaces.js` ramps/curves, `ROAD_RECTS`, colliders), `src/world/palisadeWorld.js` (merged meshes, Drive-In canvas texture, silhouette), shared hooks in `districts.js`, `layout.js`, `nav.js`, `bigmap.js`, `hud.js`, `src/game/palisade.js` (Hillclimb/Downhill time-trials, Drive-In trigger, Cliffside Villa Sol, `saves.js` schema 7 migration), plus `tests/palisadetest.py`.
3. **Story & Audio (Antigravity/Gemini):** Cast (**DJ Roxy** at Wave 86 FM, **Milo** the Drive-In projectionist), 3–4 lighthearted caper jobs (a sunset pirate-signal chase, a runaway film reel down the switchbacks, a Drive-In premiere stunt), counter lines, and a driving sunset-cruiser radio theme brief.

---

## Concept 2: Lantern Atoll (South-East — Boat-Only Coral Archipelago & Night Market)

### Fantasy
Just south-east of Coral Beach, surrounding the red-and-white lighthouse rock you have always seen turning on the horizon, lies Lantern Atoll—a crescent of four white-sand coral cays, sculpted sea arches, and timber stilt docks sheltering a calm turquoise lagoon. Built by retired sailors, reef divers, and eccentric 1986 cassette bootleggers who voted down every bridge proposal, the atoll is a car-free paradise of tiki-neon market stalls hovering over the shallows, floating lantern barges, a climbable heritage lighthouse, and a crystal-clear outer reef hiding a cartoonish 1960s sunken coastal freighter packed with vintage neon signs and vinyl crates. It gives Neon Coast's entire boat fleet, jet skis, and snorkel vests a true maritime destination out at sea—pure tropical sunset caper, zero cars, and nobody hurt.

### Map
- **Coordinates (`src/world/layout.js` space):** `x: +430 to +780`, `z: +260 to +540` (350 m × 280 m ring of four coral islets enclosing a 140 m lagoon centred at `(605, 400)`), seamlessly promoting the existing horizon `LIGHTHOUSE` at `(470, 330)` into its western gateway islet ("Beacon Cay").
- **Access:** **Boat-only + scheduled Bay Ferry** (no road bridge).
  - Pilot any owned or rented boat, jet ski, or airboat straight across from Driftwood Pier (~380 m SE) or Starboard Marina (~1,250 m E), or fly a helicopter to the eastern **Atoll Helipad Float** (`x = +725, z = +435`).
  - **Bay Ferry Shuttle:** Add boarding rings at **Driftwood Pier** (`x = 46, z = 220`) and **Lantern Atoll Ferry Dock** (`x = 515, z = 365`) tied to the existing `ferry` boat model (`E`, $10) for a breezy 8-second crossing (skippable fade), so players on foot are never stranded.
- **Full Map (`M` / `bigmap.js`) & Clearance:** Mirrors Sawgrass Key's southern position on the Old Town side of the map. Clears Coral Beach reef `MOUNDS` (`x ≤ +252`), `sailA` (`x ≤ +120`), and the distant SE hilly horizon island (`(1110, 740)`, still 450+ m beyond). Closest point `(430, 260)` is **480 m** from `street` `(-10, 67)`. When active, `horizon.js` hands off the static lighthouse at `(470, 330)` to the real climbable Beacon Cay Lighthouse (keeping its beam visible in the silhouette).

### Landmarks
1. **Beacon Cay Lighthouse (`x = 470, z = 330`, height 30 m):** The iconic red-and-white striped tapered tower upgraded with a rocky landing dock, keeper's cottage, fade-climbable lantern gallery (`26 m` up with a coin telescope facing Coral Beach), and its sweeping golden beam.
2. **Lantern Lagoon Floating Market (`x = 590, z = 385`):** A U-shaped timber boardwalk and moored barge cluster on pilings over waist-deep turquoise water, dressed with striped cloth awnings, zig-zag string-lantern arches, and open-air stalls (Cassette Swap, Reef Gear, Conch & Mango Grill).
3. **The Twin Coral Sea Arches (`x = 670, z = 305` and `x = 540, z = 485`):** Two 18 m-wide sculpted limestone arches framing the north-east and south-west lagoon entrances, with 10 m clearance so yachts, jet skis, and choppers can thread straight through.
4. **The Sunken *SS Neon Star* Freighter (`x = 635, z = 445`, bed `y = -7.5 m`):** A tilted, coral-encrusted low-poly 1960s coastal cargo hull resting on the clear lagoon floor with an open swim-through hold and wheelhouse (built inside `underwater.js` so it costs **0 surface draw calls**).
5. **Lagoon Stilt Bungalow ("Bungalow No. 4", `x = 695, z = 395`):** A pastel mint-and-coral thatched stilt home perched over the eastern reef with a wraparound hammock deck, dive ladder, and private boat slip underneath.

### Things to Do
1. **Reef Salvage Diving *(1 new system)*:** Equip the Buoy-O or Gold Fin snorkel vest (`bait` shop) and follow gentle acoustic/HUD sonar pings underwater around the *SS Neon Star* and coral shelves (`underwater.js`) to tag 12 buoyant 80s salvage crates (vintage boomboxes, neon flamingos, gold LP cases) that float up in a bubble burst for cash, badges, and a **Deep Neon Diver** wetsuit (saved in schema 7).
2. **Atoll Arch-Sprint Boat & Jet Ski Slalom *(reuses Sawgrass slalom rings + `ramps`)*:** A 10-gate aquatic circuit threading both Coral Sea Arches, whipping past Beacon Cay Lighthouse, and hitting two floating wooden wave-ramps back into the lagoon.
3. **Floating Night Market Stalls *(reuses `eat.js`, `places.js`, `venues.js`)*:** Open-air boardwalk stalls selling Mango Shave Ice, Coconut Skewers, and Lime Fizz, a 4-outfit **Island Shirts & Shades** clothing rack, and a cassette counter unlocking a dub/steel-pan synth track.
4. **Buyable Over-Water Home: Bungalow No. 4 *(reuses `homes.js` / houseboat fishing)*:** A $22,000 character home over the lagoon with a real-world balcony view of the lantern bazaar, direct porch swimming, railing fishing, and a private boat mooring ring.
5. **Lighthouse Gallery & Marine Reef Album Pages *(reuses `park.js` camera & album)*:** Climb Beacon Cay Lighthouse (`E` at the cottage door, same mechanic as Firewatch Tower) and expand the wildlife album with 6 coastal-reef pages (sea turtles under the arch, glowing moon-jellyfish at night, lighthouse beam in fog, reef fish in the wreck).

### Night
After sunset, Lantern Atoll becomes the warmest, cosiest glow on the ocean. Zig-zagging strings of amber, coral, magenta, and cyan lanterns reflect across the glassy lagoon (using Starlight Pier's 1-draw-call `bulbGeo` shader), the floating market's neon stall signs cast shimmering colour pools onto the shallow water, Beacon Cay Lighthouse sweeps its 300 m golden beam slowly across the arches and cays, and underwater bioluminescent coral and pulsing moon-jellyfish turn night dives around the *SS Neon Star* into a neon aquarium.

### Cost
- **Existing views (all 7 `viewperf.py` cameras, ≥ 480 m away):** Culled by `districts.js` (`300 / 330 m * VIEW.far`) to **1 `horizon.silhouette()` mesh** (~14 boxes: 4 low sand cays, lighthouse, twin arches, market roofs = **~168 tris**; lighthouse beam replaces the existing `horizon.js` beam for **0 net beam calls**). Net delta: **+1 call (< +1.4 % Low, < +1.0 % High)**, **+0.2k tris (< +0.05 %)**.
- **Active district budget (above water):**
  - Atoll seabed + 4 sand-cay heightfield & shallow water mask: **1 call, ~9k tris**
  - Merged static structures (lighthouse, boardwalks, market stalls, twin arches, bungalow, ramps): **1 call, ~19k tris**
  - Merged emissive neon & glow points: **2 calls, ~2k tris**
  - Animated string-lantern bulbs (`bulbGeo` shader): **1 call, ~3k tris**
  - Instanced tropical palms + optional slalom rings: **2 calls, ~4.5k tris (Low) / ~7.5k tris (High)**
  - **Subtotal above water:** **~7 calls / ~37.5k tris (Low)**, **~7–8 calls / ~43k tris (High)**.
- **Underwater budget:** The *SS Neon Star*, reef coral clusters, and salvage crates (**~3 calls / ~14k tris**) live inside `underwater.js`'s submerged-only group → **0 draw calls and 0 triangles from every surface view**!
- **Overlap check:** At Beacon Cay (`x = 470, z = 330`), Old Town is still within 380 m, so total stays **≤ +8 % calls / ≤ +7 % tris**; once inside the central/eastern lagoon (`x > 610`), Old Town culls to its silhouette and total frame cost drops far below `street`.

### Split & Order
1. **Models & Content (Antigravity/Gemini):** `src/world/atollModels.js` — Beacon Cay Lighthouse & cottage, modular stilt boardwalk & market stalls, Twin Coral Sea Arches, *SS Neon Star* sunken freighter, salvage crates, Lagoon Stilt Bungalow, floating wave-ramps.
2. **Systems & Wiring (Codex):** `src/world/atoll.js` (atoll heightfield, lagoon depths, shallow reef colliders, ferry dock coords), `src/world/atollWorld.js` (merged geometry, lantern bulbs, silhouette, `underwater.js` wreck hook), `horizon.js` (hand off static lighthouse), shared hooks in `districts.js`, `sea.js`, `layout.js`, `nav.js`, `bigmap.js`, `hud.js`, `src/game/atoll.js` (Reef Salvage Diving sonar/crates, Bay Ferry shuttle, Arch-Sprint slalom, Bungalow No. 4 home, `saves.js` schema 7), plus `tests/atolltest.py`.
3. **Story & Audio (Antigravity/Gemini):** Cast (**Captain Tala** the ferry skipper & market boss, **Barnaby** the retired lighthouse keeper, **Echo** at the cassette booth), 3–4 warm smuggler-caper jobs (diving the *SS Neon Star* for Dee's lost 1979 master tape, polishing the lighthouse Fresnel lens before a storm, running a lantern-barge delivery past Officer Duarte's polite patrol boat), and a dub/steel-pan coastal synth theme brief.

---

## Concept 3: Astra Cay (North-East Bay — Retro-Futurist Aero-Strip & Rocket Pad)

### Fantasy
Out in the wide-open North-East Bay between Back Bay and the distant mainland skyline sits Astra Cay—a reclaimed 1986 pastel-concrete aerospace park and coastal test strip where optimistic neon-era engineers test wedge-shaped concept cars, weather rockets, and synth-tuned seaplanes. Neon Coast currently has nothing playable north of Back Bay and no long straightaway where fast cars, motorbikes, or helicopters can truly open up; Astra Cay answers both with a 340-metre oceanfront runway and banked test loop flanked by a glowing geodesic **Chroma Biodome**, a sweeping parabolic listening dish, an Art-Deco air-traffic control tower, and a 44-metre launch gantry firing harmless rainbow-chaff weather rockets into the night sky.

### Map
- **Coordinates (`src/world/layout.js` space):** `x: +180 to +560`, `z: -620 to -360` (380 m east-west × 260 m north-south flat reclaimed concrete cay with seawall, a 340 m east-west **Runway 86** along `z = -460`, and a south-west seaplane slipway at `(205, -355)`).
- **Access:** **Air-first + Boat** (no road bridge).
  - **Helicopter:** Fly across the bay from Glasswater Tower Helipad (~900 m NE) or Coral Beach pad (~500 m N) and land directly on Runway 86 or the Control Tower pad (`x = 310, z = -535`).
  - **Air-Taxi Floatplane Shuttle:** Step into the ring beside a parked pastel floatplane at **Driftwood Pier** (`x = 56, z = 210`) or **Astra Cay Slipway** (`x = 205, z = -355`) (`E`, $25) for a 6-second scenic bay hop (skippable fade).
  - **Boat / Jet Ski:** Moor at the **Telemetry Slipway & Dock** (`x = 220, z = -355`), ~220 m north of Old Town's Back Bay seawall.
- **Full Map (`M` / `bigmap.js`) & Clearance:** Fills the vast empty northern bay without interfering with anything: sits **100+ m north** of the Bay Ferry loop (`z = -278..-214`, `x ≤ +150`), **620+ m east** of the bay fireworks axis (`FW = (-440, -760)`) so Solstice Terrace and Skyline Penthouse keep an unobstructed fireworks view (while Astra Cay gets a brand-new front-row view to the WNW!), and **467 m** from `street` `(-10, 67)`.

### Landmarks
1. **Control Tower & Air-Taxi Terminal (`x = 310, z = -535`, height 24 m):** A slanted white-and-teal retro-futurist flight tower with wraparound cyan observation glass, a slowly rotating rooftop radar bar, a cantilevered terminal awning, and an adjacent marked helipad.
2. **The Chroma Geodesic Biodome (`x = 460, z = -530`, radius 22 m, height 18 m):** A faceted low-poly translucent dome with chrome geodesic struts housing glowing pastel palms and a suspended neon starlight sculpture, ringed by a public viewing walkway.
3. **Starshot Launch Gantry (`x = 515, z = -405`, height 44 m):** A bright coral-and-white lattice steel launch tower beside a concrete flame-trench apron, cradling a chunky silver-and-teal 1986 weather rocket that fires harmless neon rainbow flares.
4. **Runway 86 & Hangar Row (`x = 200..540, z = -475..-445`):** A 340 m painted concrete strip lined with animated chase-lights, two curved corrugated pastel hangars (`x = 230, z = -530`) displaying borrowable high-speed test vehicles, and a perimeter oval test track.
5. **Deep-Space Listening Dish (`x = 235, z = -400`, diameter 18 m):** A tilted white parabolic dish on a stepped concrete plinth that slowly pans across the sky with a glowing cyan feed-horn beacon.

### Things to Do
1. **Runway 86 Speed-Trap & Bay Sky-Rings *(1 new system)*:** Two paired test-track challenges: (a) blast any hangar car or bike through Runway 86's radar speed-trap and perimeter oval lap timer; (b) launch a helicopter off Astra Cay through a 10-ring **Bay Sky-Rings** aerial loop over the water and stick the landing back on the Control Tower pad (best speeds/times saved in schema 7, unlocking the **Starshot Flight Suit** outfit).
2. **Weather-Rocket Launch Show *(reuses `fireworks.js` GPU particle pool)*:** Press the launch button (`E`) at the Control Tower or Gantry apron for a 15-second countdown, harmless smoke puffs, and a high-altitude rainbow-chaff sky burst driven by the existing `fireworks.js` shader (**0 extra idle draw calls**).
3. **Hangar Showcase & Metallic Paint Booth *(reuses existing vehicle/hero-car spawner)*:** Hangar 1 stocks 4 fast test vehicles (wedge coupe, Comet sport bike, convertible, buggy) free to drive on the cay's loop, plus a **Chroma Respray Booth** (`E`) offering 6 exclusive 80s metallic finishes for your current ride.
4. **3 Mega Stunt Jumps *(reuses `stunts.js`)*:** Jet-Blast Deflector Ramp at the east runway threshold launching over the gantry apron, Slipway Sea Ski-Jump into the bay, and Hangar Roof Kicker.
5. **Buyable Home: The Telemetry Loft *(reuses `homes.js` / `homerooms.js`)*:** A $52,000 circular glass-walled apartment tucked into the Control Tower's upper wing with a real-world 270° window view of the pulsing runway, the mainland skyline, and the bay fireworks, plus a private pad/bay outside.

### Night
Astra Cay reads like a 1986 synthwave album cover across the northern bay. Twin rows of sequenced cyan-and-amber runway lights pulse down the 340 m tarmac in a single vertex-shader pass; the Chroma Biodome glows electric violet through its faceted ribs; the 44 m Starshot Launch Gantry stands floodlit in crisp white and coral against the dark sea; the Listening Dish sweeps a soft cyan focal beacon upward; and whenever a weather rocket launches—or every third night when the bay fireworks erupt off the west seawall—the whole concrete island mirrors in neon stripes across the calm bay.

### Cost
- **Existing views (all 7 `viewperf.py` cameras, ≥ 467 m away):** Culled by `districts.js` (`300 / 330 m * VIEW.far`) to **1 `horizon.silhouette()` mesh** (~12 boxes: slab, two hangars, control tower, dome, 44 m gantry, dish = **~144 tris**). Net delta: **+1 call (< +1.4 % Low, < +1.0 % High)**, **+0.15k tris (< +0.03 %)**.
- **Active district budget (lightest of all three concepts — flat concrete slab, minimal foliage):**
  - Flat concrete cay slab + painted runway canvas: **1 call, ~200 tris**
  - Merged static structures (hangars, control tower, biodome frame, 44 m gantry, rocket, dish plinth, seawall): **1 call, ~22k tris**
  - Merged emissive neon + translucent biodome shell + glow points: **2–3 calls, ~3k tris**
  - Animated runway chase-lights + rotating radar bar / panning dish: **2 calls, ~3.5k tris**
  - Instanced perimeter palms/bollards + optional active Sky-Rings (hidden when idle): **1–2 calls, ~3.5k tris**
  - **Subtotal:** **~7 calls / ~32k tris (Low)**, **~8 calls / ~38k tris (High)**.
- **Overlap check:** At the south slipway (`z = -360`), Old Town is ~210 m south and still active, keeping total delta **≤ +7 % calls / ≤ +6 % tris** on both Low and High; along the runway and north hangars (`z < -570`), Old Town culls to its silhouette for ultra-clean frame headroom.

### Split & Order
1. **Models & Content (Antigravity/Gemini):** `src/world/astraModels.js` — Control Tower + rotating radar bar, Chroma Geodesic Biodome, 44 m Starshot Launch Gantry + weather rocket, Hangars 1 & 2, Deep-Space Dish (animated head), blast-deflector ramp, Air-Taxi floatplane.
2. **Systems & Wiring (Codex):** `src/world/astra.js` (flat cay extents, runway/oval `ROAD_RECTS`, slipway, colliders), `src/world/astraWorld.js` (merged meshes, painted runway markings, chase-light shader, silhouette), shared hooks in `districts.js`, `sea.js`, `layout.js`, `nav.js`, `bigmap.js`, `hud.js`, `src/game/astra.js` (Speed-Trap & Sky-Rings course, Air-Taxi shuttle, weather-rocket trigger via `fireworks.js`, Telemetry Loft home, `saves.js` schema 7), plus `tests/astratest.py`.
3. **Story & Audio (Antigravity/Gemini):** Cast (**Dr. Nova Vance** the enthusiastic telemetry chief, **Ace Callahan** the Air-Taxi pilot, plus a **BEEP-86** cameo visiting the lab), 3–4 lighthearted caper jobs (testing Zizi Sparks's rainbow-chaff payload, catching a runaway remote-control test car on the runway, flying a live aerial relay through the Sky-Rings during bay fireworks), and a driving arpeggiated space-synth theme brief.

---

## Shared Guardrails (Whichever Concept Is Chosen)
- **Original IP & tone:** All place names, characters, vehicles, films, and brands above are invented; zero real-world replicas and zero banned words; nobody gets hurt (harmless confetti/rainbow rockets, non-violent capers).
- **Engine invariants:** `EVENTS_ON = false` in `src/game/events.js` stays `false`; `src/game/saves.js` bumps `VERSION` from `6 → 7` with default-filled sub-objects so schema 2–6 saves migrate cleanly; all placement checks (`footprints`, `propsOnRoad`, `doorCheck`, `beachCheck`, `parkedCheck`, plus a new district check) stay `[]`.
- **Recommended build sequence:** Lock the owner's pick → (1) Gemini/Antigravity delivers standalone `*Models.js` + model-lab check → (2) Codex wires terrain, district culling, silhouette, navigation, save migration, and headless regression test → (3) Gemini/Antigravity delivers Act III/side-job script & theme brief → (4) Codex wires jobs + runs `tests/viewperf.py` gate (≤ +10 % calls & tris on Low and High).

---

## Lead's decisions

- 2026-12-15 · **The owner picks Concept 1, Palisade Heights**, and adds **wildlife and photo opportunities**: osprey, peregrine falcon, green iguana, gopher tortoise, monarchs, cliff swallows, cove dolphins, and a Palisade chapter in the album with about 12 pages and photo spots.
- Split into P1 (models), P2 (wildlife models), P6 (story), T-024 (terrain and access), T-025 (activities, schema 7), T-026 (wildlife and photo spots), T-027 (jobs wiring). Brief: `docs/collab/briefs/PALISADE.md`.
- District culling uses today's distances (380/420 m since T-018), not the 300/330 m quoted above; recheck the silhouette budget against them.
