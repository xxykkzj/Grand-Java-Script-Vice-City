# Vehicles, Boats & Sea

← [Back to README](../../README.md)

## Cars, bikes & special vehicles

Traffic, kerbside cars, and the spare-vehicle pool draw from **16 generic, original-IP vehicle types** (`src/vehicles/types.js`), plus the **Coast Patrol** cruiser, the **Disco Tank**, and the **Helicopter**. Press `E` next to any vehicle to enter or get on (taking an occupied vehicle carjacks the driver and adds one star of heat).

| Type | Model | Handling & notes |
| --- | --- | --- |
| **Sedan** | Procedural original | Balanced all-rounder |
| **Hatchback** | Kenney Car Kit (CC0) | Light, nimble, grippy |
| **Convertible** | Procedural original | Open top (Skye visibly steers inside), fast, sharp |
| **Muscle car** | Procedural original | Heavy pull, loose tail that slides easily, deep V8 growl |
| **Wedge sports car** | Procedural original | Fastest road car, pop-up lamps, high grip |
| **Pickup truck** | Kenney Car Kit (CC0) | Heavy with softer grip |
| **SUV** | Kenney Car Kit (CC0) | Heavy and steady |
| **Taxi** | Kenney Car Kit (CC0) | Yellow cab; four times more common downtown at night |
| **Van** | Kenney Car Kit (CC0) | Wide, steady, diesel tone |
| **Delivery van** | Kenney Car Kit (CC0) | Heavy, wide turning circle, common by day |
| **Ice-cream truck** | Procedural original | Pastel box with giant roof cone; cruises Old Town afternoons |
| **Bus** | Procedural original | 11 m heavy cruiser that shoves lighter cars aside; capped at 2 active |
| **Garbage truck** | Kenney Car Kit (CC0) | Heavy early-morning runner; capped at 1 active |
| **Ambulance** | Kenney Car Kit (CC0) | Brisk for its weight; capped at 1 active |
| **Comet** | Procedural sport bike | Fastest on two wheels, leans into turns, wheelies from low speed; hard crashes throw you over the bars |
| **Scooter** | Procedural original | Light, twitchy step-through parked along back avenues |

- **Special vehicles:** A **Helicopter** waits near the starting point and another sits on Glasswater Tower's helipad (`Space` climb, `C`/`Ctrl` descend, land on dry ground or a flat roof before pressing `E`; flying past ~640 m offshore triggers a low-fuel turnback). Summon the **Disco Tank** with `HEAVYMETAL` (turret tracks camera; click or `F` fires explosive shells).
- **Close-up hero cars** (`src/vehicles/heroCars.js`, `heroCarModels.js`, `heroCarModels2.js`): All **14 car types** swap seamlessly to detailed hero models within ~34 m (up to 10 nearest cars) with spinning wheels and steering front wheels. Drivers hold the steering wheel or handlebars with turning arms.
- **Traffic & pedestrians:** Up to 36 AI cars, 4 two-wheelers, and 52 pedestrians follow rush-hour and nightlife curves, obey traffic lights at 15 signalled junctions, and sidestep parked cars and street furniture (`src/actors/pedprops.js`). When you are on foot with no ride nearby, spare cars and bikes park out of view in free kerb slots.

## Damage & headlights

- **Vehicle damage** (`src/game/damage.js`): Hard crashes, blasters, firework bangs, patrol lasers, and tank shells wear down condition (bar shown under health while driving). Damage progresses from white smoke (<72%), to grey smoke and sputtering (<45%), to flames (≤18%) with a flashing **GET OUT!** alert before a cartoon explosion (remaining inside triggers **TOTALLED** and a Seabreeze Clinic trip). AI drivers bail out when burning. Type `PITSTOP` to repair your vehicle.
- **Headlights** (`src/world/headlamps.js`): Turn on automatically at dusk and in rain/fog. The nearest cars (10 on High, 4 on Low) cast real light pools onto the road, pedestrians, and nearby cars, plus stretched glare reflections on wet roads and volumetric headlight beams on High (8 nearest cars). Press `H` in your car to toggle high / low beams.

## Stunt jumps

Eight neon-edged hazard ramps are marked with orange arrows on the map (`src/game/stunts.js`). Hit a ramp fast enough and land cleanly in its zone for slow-motion airtime, an **AIRTIME!** card (distance, height, barrel-roll flips), and cash (bonus on first completion; Pause tracks `stunts found x/8`):

1. **Dune Run** — Old Town: off the promenade across Coral Beach
2. **Promenade Leap** — Old Town: along the promenade
3. **Sunbowl Kicker** — Solano Key: over the show cars in the stadium lot
4. **Fernwood Hill** — Solano Key: up the park hill and off the summit kicker
5. **Container Leap** — Solano Key: over a container across Tradewind Docks
6. **Overpass Gap** — Solano Key: across the unfinished docks overpass (guarded deck rails)
7. **Marina Splash** — Solano Key: off the end of Starboard Marina pier into the sea
8. **Galleria Hop** — Solano Key: over Seafoam Galleria's fountain plaza

---

## Boats & jet skis

Visit **Marisol** at **Seaglass Marine** (teal ring, Starboard Marina boardwalk) to take free 75-second **Test Rides** or buy craft (`src/vehicles/boatmodels.js`, `src/vehicles/boats.js`). Owned craft moor in private named berths along the west pontoon of Starboard Marina pier (marked with an anchor on the map) and are kept with your save.

| Craft | Type & length | Price | Feel & features |
| --- | --- | --- | --- |
| **Zipfin** | Jet ski, 3.2 m | $3,500 | ~56 knots, twitchy, slides through turns; `Space` hops waves |
| **Glintwave 19** | Open-bow runabout, 6 m | $12,000 | ~46 knots, agile outboard, planes early |
| **Gladesrunner** | Airboat, 5 m | $18,000 | ~60 knots, skims open water *and* Sawgrass marsh/mud/grass, hops park dock ramps; `Space` horn |
| **Coralyne 34** | Sport yacht, 10.6 m | $45,000 | ~37 knots, walkable deck, bow sun pads, swim platform, cabin below (sleep & save) |
| **Halcyon Grande 52** | Luxury motor yacht, 16 m | $120,000 | ~27 knots, displacement hull, glass saloon with bar, cabins below (sleep & save), flybridge with loungers & hot tub |

- **Rentals** (`E` at pink/orange dock rings): **Zipfin jet skis** ($25 at Starboard Marina or Driftwood Pier), **Gladesrunner airboats** ($40 at Starboard Marina east side or Sawgrass Ranger Outpost), and silent **Park kayaks** ($10 at Sawgrass Ranger Outpost, ~7 knots, ideal for the Mangrove Tunnels). Return to a stand (`E`) or walk away for crew tow-back.
- **Handling, swell & wakes:** Three moving wave trains (`src/world/waves.js`) lift the ocean and rock each hull according to its size (calmer near shore, heavier in storms). Boats leave foam wakes, ripples, and bow spray (`src/vehicles/wake.js`). Shallow water gently grounds hulls (reverse off with `S`); zero condition sinks a boat rather than exploding it (owned boats salvage back to their berth).
- **On deck:** Leave the helm (`E`) on the runabout or yachts to walk the railed decks, sit (`F`, with `1`/`2` sunset/night wait on view seats), mix a drink at the 52's bar (`E`), sleep/save in the cabin (`E`), dive off the side (`Space`), and climb back up the stern ladder (`E` or `Space` climb-up). Saving while aboard your stationary boat resumes you right on deck.
- **Bay traffic & patrol:** A north-bay ferry, two sailboats, and a west-coast trawler cruise the bay. Coast Patrol cars do not follow onto water, though at 4+ stars the patrol helicopter still tracks you.

---

## Swimming & the sea

Walk past ankle-deep water off Coral Beach or leap from Driftwood Pier or a boat (`src/player/swim.js`, `src/world/underwater.js`, `src/actors/marine.js`):

- **Controls:** `W A S D` swim, `Shift` faster stroke (uses stamina), `C` dive (swim toward where the camera aims), `Space` rise (or **Climb up** onto a reachable seawall, dock, or boat deck), `E` climb out at pier ladders.
- **Breath & current:** You hold your breath for ~24 seconds (extended +75% with Cap'n Rudy's **Buoy-O Snorkel Vest**, or ×2.5 with the Act II Gold Fin vest). Past the reef a **Strong Current** pushes swimmers back toward shore.
- **Underwater world:** Depth fog, sun caustics, light shafts, plankton, coral, seaweed, a sunken wreck, fish schools, rays, turtles, night-glowing jellyfish, and offshore dolphins.
- **Sharks:** Rare in deep water (likelier far out and at night, or summoned via `FINSUP`). A circling fin warns before a lunge—reach the beach, a pier ladder, or fire a blaster to scare it off (sharks are never killed).
- **Sinking vehicles:** Cars, bikes, tanks, and water-landed helicopters sink slowly with bubbles while you bail out (`src/vehicles/sinking.js`).

---

## Vaulting & climbing

On foot—and from the water—Skye can traverse obstacles cleanly with `Space` (`src/player/vault.js`; touch button automatically updates from **Jump** to **Vault** or **Climb up**):

- **Vault (`Space`):** Facing a low, narrow obstacle between **0.5 m and 1.3 m** tall and up to **1.2 m** deep (benches, hairpin barriers, low planters, railings, circular props), Skye vaults cleanly over to the far side if the landing spot is clear.
- **Climb / mantle (`Space`):** Facing a ledge, container, seawall coping, or stationary boat deck between **~1.0 m and 2.3 m** above her reach, Skye pulls herself up onto the top surface—including climbing straight out of the water onto docks, seawalls, and boat decks.
- Sealed edges (Starlight Pier rails, Solstice Terrace glass) and crowded roads with approaching cars safely refuse a vault or climb.

---

## Related guides

- [Districts & landmarks](districts.md)
- [Places, homes & style](places-and-homes.md)
- [Controls, settings, saves & languages](settings-and-languages.md)
