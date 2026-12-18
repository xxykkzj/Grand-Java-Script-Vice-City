# Districts & Landmarks

← [Back to README](../../README.md)

Neon Coast spans four linked landmasses—**Old Town**, **Solano Key**, **Sawgrass Key National Park**, and **Palisade Heights**—tied together into a coastal loop by the **Halcyon Causeway**, the **Sawgrass Trestle**, the **Lumina East Viaduct**, and the **Lantern Causeway**. Each district swaps to a single-draw-call horizon silhouette when far away (`src/world/districts.js`).

## Old Town

The sun-baked art-deco beachfront where your journey starts on **Lumina Boulevard**.

### Streets, shops & Back Avenue 2

- **Lumina Boulevard & Back Avenue 1:** Pastel hotel towers with stepped crowns, rounded corner turrets, rooftop neon pictograms, porthole windows, and rear-wall murals (`src/world/streetscape.js`). Back-street shopfronts feature 24 invented neon fascias and four awning styles, plus alleys with drains, dumpsters, fire escapes, laundry lines, and string lights.
- **Back Avenue 2** (`src/world/backRow.js`, `src/world/backRowModels.js`): Eighteen lots across six blocks (with one open lot per block), mixing motels, apartments, shops, a diner, a roller rink with a **Skate Surge** cabinet ($1 a go), a basketball court, a community garden, a pocket park, surface parking, and a billboard lot. The west shop, central diner, and east rink have walk-in venue doors.
- **Street trees** (`src/world/streettrees.js`): Seven procedural low-poly species—royal palms, coconut palms, fan palms, fig trees, jacarandas, sea grapes, and cypresses—plus Kenney's suburban tree. Each street has a dominant species and subtle foliage variation.
- **Billboards & city detail:** Rooftop and stilt billboards carry original 1980s ads (Flamingo Fizz, Wave 86 FM, Comet 500, Hyperwave Cassettes, Starlite Drive-In, and friends). Loose street furniture—bins, cones, café tables and chairs, benches, vending machines, newspaper boxes—has physics; hitting a street lamp at speed bends it over and hitting a hydrant sprays a fountain (nothing adds heat).
- **Waterfront & edges** (`src/world/edges.js`, `src/world/waterfront.js`): Seawalls with coping and railings, rocky banks along the beach edges, and coastal accents merged into the district meshes.

### Coral Beach

The coast's main sandy beach runs south of Lumina Boulevard (`src/world/beach.js`, `src/actors/beachgoers.js`):

- **On the sand:** Seven palm groves, four colour-coded rental umbrella clusters, three dune boardwalks, beach showers, sandcastles, kayaks and surfboards at the waterline, a stone **fire pit** with driftwood logs (lit at night), a volleyball court with bleachers, lifeguard huts, and an offshore swim buoy line.
- **Coconut Shack:** Open 7:00–20:00 (`F` at the counter for a Sunset Smoothie, soft-serve cone, or fresh coconut).
- **Beach crowd timetable:**

| Time | Activity on the sand |
| --- | --- |
| Morning (6:00–10:00) | Joggers on the wet sand, dog walkers, a yoga class on mats, surfers paddling past the shallows |
| Day (10:00–17:00) | Sunbathers, shallow swimmers, four-player volleyball, frisbee, bat-and-ball, kids at sandcastles, Coconut Shack queue |
| Sunset (17:00–20:00) | Sunset watchers on the sand, strolling couples, photographers, a last jogger |
| Night (20:00–6:00) | Guests seated on the logs around the lit fire pit and a few late walkers |
| Rain / storm | The beach empties (one walker and one jogger in rain; empty in a storm) |

- **Beach wildlife** (`src/actors/animals.js`): Crabs that scuttle into the sand when approached, sandpipers chasing the surf, pelicans on pier posts, gulls circling overhead, sea turtles surfacing at dusk, and a friendly beach dog you can pat (`F` when close; Skye crouches down and hearts float up).

### Starlight Pier & Driftwood Pier

- **Driftwood Pier** (centre beach): A classic timber pier with a kiosk at the end, jet-ski rentals ($25), swim ladders, and open edges you can leap off into the sea.
- **Starlight Pier** (east end of Coral Beach; `src/world/pier.js`, `src/game/pier.js`): A boardwalk amusement pier entered under a lit arch, playing its own carnival band-organ music as you approach:
  - **The Starlight Wheel:** A 38 m Ferris wheel with sixteen level gondolas and animated dusk/night bulb patterns. Pay **$5** (`E` at the ticket booth or end of the rope queue, 9:00–2:00, closed in storms or with heat) to queue, pass the turnstile, and ride one revolution (~75 s) with a boosted view distance. Drag to look around; press `1` / `2` to wait for sunset (19:30) or night (22:00); `X` skips out early.
  - **Rides & treats:** A turning carousel, a wave-swinger, Ring-a-Toss / Duck Derby / Balloon Pop booths, and **Sugar Tide** (candy floss, buttered popcorn, corn dog, pink lemonade, 10:00–00:30, `E` at the counter).
  - Sealed railings prevent accidental falls; use the entrance arch to walk on and off.

### Marmalade, the alley cat

A ginger tabby lives on a sunny bay windowsill in the central midtown alley (`src/actors/cat.js`). She loafs by day, watches the alley at dusk, curls up at night, and ducks indoors when it rains or when loud cars, sprints, or sirens pass. Walk close and press `E` to pat her—she purrs and rolls over for belly rubs.

---

## Solano Key

Drive, ride, or skate west from Lumina Boulevard across the **Halcyon Causeway**—whose central 120 m arched span (`src/world/causewaySpan.js`) rises 9.5 m so boats pass cleanly beneath it—to reach the high-rise island (`src/world/key.js`, `src/world/keyCity.js`, `src/world/keyscape.js`).

### Neighbourhoods

| Neighbourhood | Highlights |
| --- | --- |
| **Glasswater** | High-rise glass towers up to 112 m with rooftop helipads (a helicopter waits on Glasswater Tower; street door climbs up with `F`), apartment blocks, lobbies with brass canopies and flags, metro stairs, vent steam, and the 113 m **Solstice Spire** |
| **Sunbowl** | Open-air stadium with stepped stands, four floodlight masts, dot-matrix scoreboard (`STINGRAYS 3, PILOTS 1`), and a large car park with a stunt kicker |
| **Moonlite** | The **Moonlite Motor Inn** (room 7 safehouse) with its glowing red `VACANCY` sign |
| **Fernwood Park** | Lawns, paths, a pond, bandstand, benches, a stunt hill, and the **Cherry Dream Tree** |
| **Mango Grove** | Pastel suburban houses (Kenney City Kit Suburban, recoloured) with fenced yards, driveways, and porch lights |
| **Halcyon Avenue** | Art-deco hotels (Hotel Mirabel, The Azure Palms), **Seafoam Galleria** mall with its glass atrium and upstairs boutique, and a fountain plaza |
| **Starboard Marina** | Boardwalk, boat pier with your private berths, jet-ski and airboat rental stands, **Seaglass Marine**, and **Starboard Bait & Tackle** |
| **Tradewind Docks** | Warehouses, stacked containers, three gantry cranes, and an unfinished raised overpass with a stunt gap |

### The Solstice Terrace

Ride the middle lift inside the **Solstice Spire** lobby (`E`, floor 33, 113.7 m up; `src/world/spire.js`, `src/game/spire.js`) to step onto an open-air teak deck ringed by solid glass balustrades with a panoramic view over both islands, the causeway, and the bay (view distance extends 2.4× on High / 1.7× on Low while on the terrace).

- **Seating & time-skip:** Sit (`F`) on the east loungers, south benches, fire-table sofas, or bar stools, then press `1` to fast-forward to sunset (19:30) or `2` for night (22:00). Cinematic mode (`K`) also works here.
- **Afterglow Bar:** June pours five drinks under the string-lit pergola (`E`).
- **Guests & etiquette:** Guests come and go by the clock (busiest in the evening, empty 2:00–6:00 and in rain/storms). Helicopters cannot land on the terrace—use Glasswater Tower's helipad up the street.

### The Cherry Dream Tree

A pastel landmark tree on the west lawn of Fernwood Park (`src/world/cherrytree.js`), surrounded by a gravel ring path, benches, and a plaque. At dusk its clusters glow and fairy lights chase along the trunk and branches. Press `E` near the trunk to pick and eat a pair of cherries (+15 health, or `REFRESHED` at full health); picked pairs regrow over 60 seconds.

### Fireworks over the bay

Every third in-game night (nights 2, 5, 8…) at **21:00** (cancelled in storms), a 75-second fireworks show launches over the north bay (`src/world/fireworks.js`): peonies, gold chrysanthemums, drooping willows, tilted rings, crackle, silver strobe, and a finale, reflected in the sea with distance-delayed booms. Watch from the Skyline Penthouse, the Solstice Terrace, Solano Key's north shore, or aboard a boat in the bay (visiting the penthouse, terrace, or bay by boat after 21:00 on a show night triggers an encore if you missed it).

---

## Sawgrass Key National Park

Cross the 130 m wooden **Sawgrass Trestle** from the south end of Dockside Road—or arrive via the **Lantern Causeway**, by boat, or by helicopter—to explore the coast's wild marshland (`src/world/park.js`, `src/world/parkWorld.js`, `src/game/park.js`, `src/actors/parkfauna.js`).

### Areas & activities

- **Ranger Outpost & Docks:** Stilted timber outpost on the lagoon shore where **Ranger Sunny** reacts to your wildlife photos, warns of storms, and calls out on her megaphone if you spook animals or speed through idle zones. Rent a **Gladesrunner airboat** ($40) or a silent **park kayak** ($10) right off the dock.
- **Sawgrass Flats & Slalom:** Thousands of swaying sawgrass clumps, cattails, and lily pads with dawn mist, mudbanks, channel markers, three airboat dock ramps, and a **9-ring boat slalom** (first completion +$500, new best +$150; best time saved).
- **Cypress Boardwalk & Firewatch Tower:** A raised, skateable boardwalk loop over the cypress swamp with a picnic area and a 21 m firewatch tower. Press `E` at the foot to climb to the 17 m catwalk (boosted view distance) and `E` at the coin telescope ($1; zoom up to 12×, `Space` snaps photos).
- **Mangrove Tunnels:** Twelve leafy mangrove arches roofing the western channel and spring run with dappled daylight on the water. This is an **idle-speed zone**—keep under ~13 knots or Sunny grabs the megaphone.
- **Crystal Springs:** A clear turquoise limestone spring (30 m wide, 6.6 m deep) reached along the spring run under a natural stone arch. Dive into its crystal-clear water to swim through the sunken grotto and open the **relic chest** once (+$350 and the **Spring Diver** badge).
- **Pelican Sandbar:** A white sandbar off the south shore with tide pools, driftwood, a sunset-to-dawn bonfire, fiddler crabs, white ibises, and resting pelicans.
- **Sawgrass at night** (`src/world/sawgrassModels3.js`, `src/world/lagoonGlow.js`): Warm post-top lanterns line the boardwalk, firewatch tower, car park, picnic lawn, and mangrove/spring-run channels, while the west clearing holds a dusk-to-dawn **campfire ring** with four split-log benches. Between **21:00 and 4:30**, the outpost lagoon glows with **bioluminescent water pulses**, reed fireflies, and leaping fish—disturb the water to earn the **Lagoon Afterglow** badge.

### Wildlife & the 20-page album

Twelve species inhabit the park; none can be harmed and all react naturally to distance, noise, and time of day:

| Animal | Where & when | Behaviour |
| --- | --- | --- |
| **Alligators** (6) | Mudbanks | Bask and gape; slide into the water when approached |
| **Roseate spoonbills** (2 flocks of 6) | Sawgrass flats | Sweep bills while feeding; flush together in flight |
| **Great blue herons** (9) | Boardwalk rails, flats, tunnels | Stand guard, wade, and occasionally ride a basking gator ("Swamp Taxi") |
| **Brown pelicans** (8) | Outpost pilings, sandbar, bay | Circle and plunge-dive for fish |
| **Raccoons** (3) | Picnic bins, dusk–dawn | Lift bin lids to raid; at dusk Bandit wears Sunny's missing campaign hat |
| **Panther** (1) | Tower clearing, dusk–dawn (rare) | Slinks across and melts into the trees if approached |
| **Manatees** (5) | Mangrove tunnels, spring run, Crystal Springs | Cruise slowly and barrel-roll in the warm spring |
| **Dolphins** (pod of 4) | Open water south of the park | Surface, leap, and ride a fast boat's bow wave (>20 knots) for **+14% top speed** |
| **Sea turtles** (4) | Crystal Springs & east bay | Glide in slow circles and surface to breathe |
| **Fiddler crabs** (36) | Pelican Sandbar tide pools | Scuttle sideways, wave their big claw, and dart down burrows |
| **White ibises** (6) | Pelican Sandbar | Probe the sand and flush along the bar |
| **Mullet** (3 schools) | Crystal Springs & flats channels | Circle in clear water; leap out of the flats channels |

Press `B` (touch: **Camera**) on foot, wading, swimming at the surface, or at a boat helm to raise the viewfinder (drag to aim, wheel or `W`/`S` to zoom, `Space`/click to snap). When a shot matches one of the **20 album pages** (right subject, action, location, and time/weather), the frame turns green and saves a snapshot (`neon-coast-album`), paying cash, badges, photo filters (`F` cycles filters), and wardrobe outfits (**Ranger Jacket**, **Safari Shorts**, **Campaign Hat**). Press `L` (touch: **Album**) to browse pages and hints. Completing all 20 pages makes you an **Honorary Ranger** (+$2,500, `CHROME_80S` filter, `GUARDIAN_OF_SAWGRASS` badge, and golden ranger voucher).

---

## Palisade Heights

Drive, ride, or skate east from the end of Lumina Boulevard across the **Lumina East Viaduct** (an arched span with 6.5 m boat clearance) to reach Neon Coast's fourth landmass: a three-tier terraced limestone headland climbing to 30 m above the bay (`src/world/palisade.js`, `src/world/palisadeWorld.js`, `src/world/palisadeModels.js`).

- **Tier 1 (Coastal base & South Cove):** Viaduct landing, switchback entry, **South Cove Jetty** (with swim exit ladders and boat mooring access), and the east junction onto the **Lantern Causeway**.
- **Tier 2 (14 m terrace):** Winding switchback roads with retaining walls and hairpin barriers, the **Starlite Drive-In** amphitheatre (giant screen, projection kiosk, and parking bays), **North Hairpin Overlook**, and **Villa Cascada** & **Villa Sol**.
- **Tier 3 (28–30 m summit):** The **Wave 86 FM Observatory** and its 26 m radio mast, **Summit Helipad** (open for helicopter landings), **Villa Horizon**, **Sunset Bluff Overlook**, and **South Summit Overlook**.
- **Grand Stair:** Lower and upper limestone stair flights linking the three tiers on foot, alongside full road, traffic, GPS, and street-map integration.

Six camera icons mark Palisade photo spots. Use `B` / **Camera** and `L` / **Album** for its 12-page chapter: eight wildlife moments and four vistas. Completing the chapter awards $1,500, the **Palisade Naturalist** badge and the **Polaroid** filter, independently of the Sawgrass album.

> **Work in progress:** Palisade Heights' terrain, roads, landmarks, and navigation are playable today. Its dedicated activities (time trials, interactive Drive-In, buyable Villa Sol home, headland stunts, and story jobs) are scheduled in upcoming tasks (`T-025`–`T-027` on `docs/collab/BOARD.md`).

---

## The Lantern Causeway

A sweeping south-bay road polyline (`src/world/links.js`, `src/world/lanternCauseway.js`, `src/world/lanternModels.js`) connecting Palisade Heights' **South Cove Road** to Sawgrass Key's **East Gate**, turning the entire coast into a drivable loop:

- **Lantern Key:** A limestone islet near the east end featuring the Art-Deco **Lamplighter Diner** in the old toll house, a cedar **sunset lookout** facing the horizon and lighthouse, and coastal palms.
- **Lantern Arch:** A fixed bowstring neon arch (~7.4 m crown / 6.5 m boat clearance) that small boats and jet skis pass under.
- **Working Bascule Drawbridges:** The **Driftwood Bascule** (due south of Driftwood Pier) and the **Lagoon Bascule** (west span) both lift their twin leaves (~75°) for passing vessels. Approach aligned with a span's gap—or sound your horn within 90 m (airboat `Space`)—and traffic stops at the lines, barriers hold cars and walkers back, the leaves open once clear, and they lower five seconds after the boat passes.
- **Sawgrass East Gate:** A timber park arch and stilted ranger booth leading directly onto the Sawgrass Key park road.

---

## Related guides

- [Places, homes & style](places-and-homes.md)
- [Vehicles, boats & sea](vehicles-and-boats.md)
- [Story, jobs & patrol](story-and-jobs.md)
- [Controls, settings, saves & languages](settings-and-languages.md)
