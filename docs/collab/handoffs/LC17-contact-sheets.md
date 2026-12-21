# LC17 contact sheets

Eight PNGs cover all six runtime registrations, with separate sheets for Tradewind Docks and the Neon Yard on Solano Key, and for the Halcyon Strait across Solano Key and Old Town. Each PNG is 3310 × 1154 and contains eight 800 × 450 Playwright screenshots.

Captured from branch `agent/codex/LC17-contact-sheets` at `90ece7c`. The game's WebGL renderer reported **NVIDIA GeForce RTX 3060** through ANGLE Direct3D 11 in Chrome `159.0.8154.110`. Headless Playwright Chrome used `--use-angle=d3d11 --disable-software-rasterizer`. All tiles use High graphics, a fixed 1× pixel ratio, a 62° vertical field of view and a hidden HUD.

## Sheets and camera positions

Read each sheet left to right across the top row, then the bottom row. All coordinates are world metres in `(x, y, z)` order. Pass the eye and target triples as one six-value array to `__neon.debug.shot()`. The courier start column is the position passed to `__neon.debug.foot()` before settling the frame.

Use a fresh game with the opening scene skipped and `__neon.worldFullyBuilt` true. Set `debug.day(4)`, `debug.gfx('high')`, the hour with `debug.time(hour)` and clear weather through `env.setWeather('clear', 99)`. Set `env.speed = 0` to hold the clock while the city runs. The clock input is hours as a decimal. For example, Glasswater uses `17.4`, which displayed as 17:23. The motion pairs use one fixed camera with about one second of live play between frames. Ambient walkers, traffic and lighthouse beams can vary between takes.

### [Old Town](LC17-img/old-town.png)

| Tile | Spot | Clock | Eye | Look at | Courier start |
| --- | --- | --- | --- | --- | --- |
| 1 Day near | Lumina Boulevard / Deco Row | 12:00 | `(-11, 3, 68)` | `(-27, 5, 40)` | `(-9, 0, 67)` |
| 2 Day far | Coral Beach to Deco Row | 12:00 | `(93, 104, 289)` | `(-39, 10, 46)` | `(40, 0, 215)` |
| 3 Night near | Lumina Boulevard / Deco Row | 22:00 | `(-11, 3, 68)` | `(-27, 5, 40)` | `(-9, 0, 67)` |
| 4 Night far | Coral Beach to Deco Row | 22:00 | `(93, 104, 289)` | `(-39, 10, 46)` | `(40, 0, 215)` |
| 5 Motion 1 | Midtown sidewalk / walkers | 10:30 | `(3.218, 2.3, -44.143)` | `(8.518, 1.05, -46.673)` | `(-23, 0, -87)` |
| 6 Motion 2  (+1 s) | Midtown sidewalk / walkers | 10:30 | `(3.218, 2.3, -44.143)` | `(8.518, 1.05, -46.673)` | `(-23, 0, -87)` |
| 7 Signature at night | Club Prism frontage | 22:00 | `(-64.978, 3.4, 61)` | `(-76.978, 4.5, 36)` | `(-86.978, 0, 63)` |
| 8 Road / water approach | From the bay toward Starlight Pier | 12:00 | `(301, 3.6, 259)` | `(255, 12, 152)` | `(272, 2, 143)` |

For tiles 5–6, let ambient walkers populate around Midtown. The sampled walker moved from `(8.518, 0, -46.99)` to `(8.236, 0, -45.398)`.

### [Solano Key](LC17-img/solano-key.png)

| Tile | Spot | Clock | Eye | Look at | Courier start |
| --- | --- | --- | --- | --- | --- |
| 1 Day near | Hotel Row / Hotel Mirabel | 12:00 | `(-491, 4, 64)` | `(-526, 11, 90)` | `(-519, 0, 64)` |
| 2 Day far | Solano skyline from Starboard Bay | 12:00 | `(-662, 133, 303)` | `(-779, 15, 0)` | `(-790, 0, 128)` |
| 3 Night near | Hotel Row / Hotel Mirabel | 22:00 | `(-491, 4, 64)` | `(-526, 11, 90)` | `(-519, 0, 64)` |
| 4 Night far | Solano skyline from Starboard Bay | 22:00 | `(-662, 133, 303)` | `(-779, 15, 0)` | `(-790, 0, 128)` |
| 5 Motion 1 | Glasswater sidewalk / walkers | 17:23 | `(-546.381, 2.3, 47.147)` | `(-548.911, 1.05, 41.847)` | `(-531, 0, 60)` |
| 6 Motion 2  (+1 s) | Glasswater sidewalk / walkers | 17:23 | `(-546.381, 2.3, 47.147)` | `(-548.911, 1.05, 41.847)` | `(-531, 0, 60)` |
| 7 Signature at night | Hotel Mirabel and Halcyon Avenue | 22:00 | `(-535, 3.1, 55)` | `(-519, 10, 85)` | `(-519, 0, 64)` |
| 8 Road / water approach | From Starboard Bay toward the marina | 12:00 | `(-824, 3, 246)` | `(-782, 4, 156)` | `(-790, 0, 139)` |

For tiles 5–6, let ambient walkers populate near the Halcyon Avenue junction. The sampled walker emerged from behind the pole and moved from `(-549.35, 0, 41.847)` to `(-547.986, 0, 41.847)`.

### [Tradewind Docks / Neon Yard](LC17-img/tradewind-docks.png)

| Tile | Spot | Clock | Eye | Look at | Courier start |
| --- | --- | --- | --- | --- | --- |
| 1 Day near | Dockside Road and the yard entrance | 12:00 | `(-883, 4.2, 112)` | `(-903, 2.8, 118)` | `(-886, 0, 112)` |
| 2 Day far | Warehouse roofs, sign yard and cranes | 12:00 | `(-966, 61, 211)` | `(-987, 5, 109)` | `(-902, 0, 116)` |
| 3 Night near | Dockside Road and the yard entrance | 22:00 | `(-883, 4.2, 112)` | `(-903, 2.8, 118)` | `(-886, 0, 112)` |
| 4 Night far | Warehouse roofs, sign yard and cranes | 22:00 | `(-966, 61, 211)` | `(-987, 5, 109)` | `(-902, 0, 116)` |
| 5 Motion 1 | Otis at his sign-yard shelter / talking | 08:30 | `(-904, 1.95, 109.9)` | `(-906, 1.2, 106.2)` | `(-905.2, 0, 107.5)` |
| 6 Motion 2  (+1 s) | Otis at his sign-yard shelter / talking | 08:30 | `(-904, 1.95, 109.9)` | `(-906, 1.2, 106.2)` | `(-905.2, 0, 107.5)` |
| 7 Signature at night | Neon Yard sign rows, all breakers on | 22:00 | `(-888, 5.3, 139)` | `(-902, 2.1, 114)` | `(-886, 0, 114)` |
| 8 Road / water approach | From the harbour toward the dock cranes | 12:00 | `(-1010, 2.8, 189)` | `(-990, 8, 126)` | `(-1027, 0, 141)` |

Turn on all three breakers through the yard interaction before taking the lit-sign tile. For tiles 5–6, use `debug.neonYardGo('otis')` and interact with Otis before applying the fixed camera. The pair records his talking animation with the shop overlay hidden.

### [Halcyon Strait](LC17-img/halcyon-strait.png)

| Tile | Spot | Clock | Eye | Look at | Courier start |
| --- | --- | --- | --- | --- | --- |
| 1 Day near | West quay from the waterfront path | 12:00 | `(-424, 3.1, 41.5)` | `(-456, 8, 25)` | `(-424, 0, 39)` |
| 2 Day far | Both quays and the causeway | 12:00 | `(-390, 70, 194)` | `(-389, 6, 35)` | `(-421, 0, 67)` |
| 3 Night near | West quay from the waterfront path | 22:00 | `(-424, 3.1, 41.5)` | `(-456, 8, 25)` | `(-424, 0, 39)` |
| 4 Night far | Both quays and the causeway | 22:00 | `(-390, 70, 194)` | `(-389, 6, 35)` | `(-421, 0, 67)` |
| 5 Motion 1 | West reclaimed quay / walkers | 08:30 | `(-425.66, 2.3, 15.015)` | `(-420.36, 1.05, 12.485)` | `(-421, 0, 38)` |
| 6 Motion 2  (+1 s) | West reclaimed quay / walkers | 08:30 | `(-425.66, 2.3, 15.015)` | `(-420.36, 1.05, 12.485)` | `(-421, 0, 38)` |
| 7 Signature at night | Lit quays and span from the north | 22:00 | `(-390, 4, -19)` | `(-390, 9, 51)` | `(-421, 0, 67)` |
| 8 Road / water approach | From the south channel into the strait | 12:00 | `(-390, 2.4, 115)` | `(-390, 4.8, 53)` | `(-358, 0, 67)` |

For tiles 5–6, let walkers reach the west quay loop. The sampled walker moved from `(-420.36, 0, 12.131)` to `(-420.36, 0, 13.955)`.

### [Palisade Heights](LC17-img/palisade-heights.png)

| Tile | Spot | Clock | Eye | Look at | Courier start |
| --- | --- | --- | --- | --- | --- |
| 1 Day near | Cascada Terrace | 12:00 | `(604, 17.6, 91)` | `(631, 16.8, 111)` | `(608, 14, 97)` |
| 2 Day far | South Cove below the stepped headland | 12:00 | `(540, 99, 326)` | `(635, 18, 51)` | `(540, 0, 149)` |
| 3 Night near | Cascada Terrace | 22:00 | `(604, 17.6, 91)` | `(631, 16.8, 111)` | `(608, 14, 97)` |
| 4 Night far | South Cove below the stepped headland | 22:00 | `(540, 99, 326)` | `(635, 18, 51)` | `(540, 0, 149)` |
| 5 Motion 1 | Cascada Terrace / courier skating | 08:30 | `(616.5, 16.3, 93)` | `(609, 15.1, 93)` | `(609, 14, 97)` |
| 6 Motion 2  (+1 s) | Cascada Terrace / courier skating | 08:30 | `(616.5, 16.3, 93)` | `(609, 15.1, 93)` | `(609, 14, 97)` |
| 7 Signature at night | Starlite Drive-In screen and bays | 22:00 | `(605, 18.8, 57)` | `(585, 21, 17)` | `(613, 14, 60)` |
| 8 Road / water approach | From the bay toward South Cove Jetty | 12:00 | `(541, 2.7, 200)` | `(540, 4.7, 150)` | `(539, 0, 152)` |

For tiles 5–6, set the follow yaw to `Math.PI` and hold W. The courier skates from `(609, 14, 96.673)` to `(609, 14, 89.837)` across the terrace approach.

### [Sawgrass Key](LC17-img/sawgrass-key.png)

| Tile | Spot | Clock | Eye | Look at | Courier start |
| --- | --- | --- | --- | --- | --- |
| 1 Day near | Ranger Outpost and lagoon landing | 12:00 | `(-875, 4.8, 371)` | `(-852, 2.6, 366)` | `(-876, 0, 370)` |
| 2 Day far | Lagoon and the cypress canopy | 12:00 | `(-727, 95, 461)` | `(-932, 3, 385)` | `(-878, 0, 365)` |
| 3 Night near | Ranger Outpost and lagoon landing | 22:00 | `(-875, 4.8, 371)` | `(-852, 2.6, 366)` | `(-876, 0, 370)` |
| 4 Night far | Lagoon and the cypress canopy | 22:00 | `(-727, 95, 461)` | `(-932, 3, 385)` | `(-878, 0, 365)` |
| 5 Motion 1 | Ranger Outpost / Sunny talking | 08:30 | `(-850.55, 2.65, 367.18)` | `(-851.72, 2.53, 364.78)` | `(-853.25, 1.2, 366.7)` |
| 6 Motion 2  (+1 s) | Ranger Outpost / Sunny talking | 08:30 | `(-850.55, 2.65, 367.18)` | `(-851.72, 2.53, 364.78)` | `(-853.25, 1.2, 366.7)` |
| 7 Signature at night | Ranger Outpost and lit boardwalk | 22:00 | `(-857, 2.9, 373)` | `(-852, 2.7, 365)` | `(-875, 0, 370)` |
| 8 Road / water approach | From the trestle toward the entrance arch | 12:00 | `(-879.5, 3.4, 271)` | `(-880, 3.7, 306)` | `(-880, 0.6, 272)` |

For tiles 5–6, use `debug.park.sunny()` followed by `debug.park.talk()`, then move the courier to the listed start and apply the fixed camera. The motion is Sunny's talking animation behind the counter.

### [Lantern Causeway](LC17-img/lantern-causeway.png)

| Tile | Spot | Clock | Eye | Look at | Courier start |
| --- | --- | --- | --- | --- | --- |
| 1 Day near | Lantern Key Toll Court and diner | 12:00 | `(472, 4.5, 314)` | `(494, 3.5, 306)` | `(467, 0, 317)` |
| 2 Day far | Lantern Key and the arch crossing | 12:00 | `(489, 61, 411)` | `(420, 4, 346)` | `(477, 0, 313)` |
| 3 Night near | Lantern Key Toll Court and diner | 22:00 | `(472, 4.5, 314)` | `(494, 3.5, 306)` | `(467, 0, 317)` |
| 4 Night far | Lantern Key and the arch crossing | 22:00 | `(489, 61, 411)` | `(420, 4, 346)` | `(477, 0, 313)` |
| 5 Motion 1 | Toll Court / courier skating | 08:30 | `(474, 2.4, 309.5)` | `(480, 1.12, 305)` | `(479, 0, 307)` |
| 6 Motion 2  (+1 s) | Toll Court / courier skating | 08:30 | `(474, 2.4, 309.5)` | `(480, 1.12, 305)` | `(479, 0, 307)` |
| 7 Signature at night | Lantern Key diner and lookout | 22:00 | `(469, 3.9, 335)` | `(491, 3.4, 315)` | `(464, 0, 337)` |
| 8 Road / water approach | From the channel toward Lantern Arch | 12:00 | `(392, 2.8, 401)` | `(388.54, 4.8, 366.88)` | `(477, 0, 313)` |

For tiles 5–6, set the follow yaw to `Math.PI` and hold W. The courier skates from `(479, 0, 306.624)` to `(479, 0, 299.7)` by the diner.

### [Tidewell Key](LC17-img/tidewell-key.png)

| Tile | Spot | Clock | Eye | Look at | Courier start |
| --- | --- | --- | --- | --- | --- |
| 1 Day near | Tank Square from the harbour road | 12:00 | `(-321, 4.1, 425)` | `(-348, 7, 392)` | `(-325, 0, 428)` |
| 2 Day far | Inlet, harbour and causeway | 12:00 | `(-332, 103, 540)` | `(-491, 7, 399)` | `(-474, 0, 395)` |
| 3 Night near | Tank Square from the harbour road | 22:00 | `(-321, 4.1, 425)` | `(-348, 7, 392)` | `(-325, 0, 428)` |
| 4 Night far | Inlet, harbour and causeway | 22:00 | `(-332, 103, 540)` | `(-491, 7, 399)` | `(-474, 0, 395)` |
| 5 Motion 1 | Exchange auction steps / Thursday bidders | 06:15 | `(-451.628, 2.3, 346.142)` | `(-456.544, 1.05, 349.356)` | `(-451, 0, 350)` |
| 6 Motion 2  (+1 s) | Exchange auction steps / Thursday bidders | 06:15 | `(-451.628, 2.3, 346.142)` | `(-456.544, 1.05, 349.356)` | `(-451, 0, 350)` |
| 7 Signature at night | Tower Gallery toward the Lagoon crossing | 22:00 | `(-356, 19.6, 396)` | `(-550, 3, 400)` | `(-356, 18, 396)` |
| 8 Road / water approach | From the southern water toward the tower | 12:00 | `(-445, 3.6, 548)` | `(-356, 17, 387)` | `(-449, 0, 440)` |

For tiles 5–6, set Thursday to 06:15 while the game runs, keep the camera facing away from the auction steps until the bidders spawn, then switch to the listed view as they walk in. The sampled bidder moved from `(-456.214, 0, 350)` to `(-454.453, 0, 350)`. On tile 7 the camera sits at eye level on the Tower Gallery.

## Checks

- `npm run build` completed once. The temporary build was 3,696,390 bytes, 5,840 bytes smaller than the checked-out HTML. The tracked HTML and README were restored.
- `python tests/smoke.py` with the repository's standard setup and the installed Windows Chrome passed 23 checks with 0 failures, including all five placement checks.
- The LC17 capture check passed 64 tile checks and 8 PNG checks with 0 failures. The game reported zero page errors during capture. Each tile was checked for a live WebGL context and rendered geometry.
- The PNGs total 12.3 MiB. The game has zero changes to rendering or simulation, so added draw calls and triangles are zero on Low and High. No geometry benchmark was run.

## For the dispatcher

- Check tile 4 in the Halcyon Strait, Tradewind Docks and Lantern Causeway sheets. Near the lower edge of the water, dark oval patches have bright green or cyan rims. Their source was unverified.
- Check Tidewell Key tile 7. A narrow dark maroon strip appears detached above the gallery's view of the road.
- Palisade Heights and Lantern Causeway use the courier for tiles 5–6. Those pairs do not establish ambient pedestrian motion. Sawgrass Key and the Neon Yard use local NPC talking animations.
- The build temporarily rewrote `dist/index.html`, `README.md` and the generated English string index. These build outputs were restored or removed according to their initial state. The temporary capture folder was removed.
- No code fixes were made. The dispatcher owns the formal visual acceptance.
