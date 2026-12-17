# T-048 Palisade fixes: handoff
Agent: claude (Opus subagent) · Branch: agent/claude/T-048-palisade-fixes · Status: review

Stacked on T-038 (boot quick wins) and T-046 (off the jetties); their changes in `palisade.js` and `palisadeWorld.js` are kept as they were. Fixes I-004 findings 5, 1, 3, 4 and 7 (`docs/archive/reviews/I-004-palisade.md`, lead's decision 1), in the order the task asked for.

## What changed
1. **Overlook gaps (finding 5, blocks T-026)**: `src/world/palisadeWorld.js` (section 3). The hairpin barrier runs are split, leaving a 6 m gap in front of each deck's open side: North Hairpin Overlook (x 519..525 at z -97.6), Sunset Bluff Overlook (x 683..689 at z -103.6), and South Summit Overlook (z 42..48 at x 774.8, so the rim gap is now centred on its deck as the review asked). The split runs keep their original seeds and colours. A pair of amber-capped bollards frames the North and South Summit paths, 1.6 m past the rim. Sunset Bluff's deck starts 1 m behind its rim, so its own globe lamps already frame that gap. The entry and photo-spot anchors are unchanged and can now be reached from the road on foot. The north gap can also be driven through, up to the deck; past the decks, `clampPalisade` still holds a car at the real cliff edge (these rims are 20 m inland of it). T-046's jetty drop-off code is untouched, and jettytest passes.
2. **Night lamps (finding 1)**: `src/world/palisade.js` gets `PALISADE_LAMPS`, a pure-data list of `[x, z, yaw]` for T-024's 24 lamps plus 70 new ones. `palisadeWorld.js` builds them all with the existing `lamp()` helper. Each lamp is a pole and arm merged into the district's one solid mesh, a glow in the existing glow cloud and a 12 m / 0.75 pool in the ground lamp map. That adds **no draw call** and about 40 triangles a lamp. Poles stand 0.7..1.3 m off the kerb, mostly staggered on both kerbs, and none touches another collider (barriers, rails, walls, palms, landmarks). Palms now keep 3 m clear of lamp poles. The world object now exposes `poolLamps`, `roadLamps` and `roads` for the probe.
3. **Silhouette fade (finding 3)**: in `palisadeWorld.js`, `lod(d, sil)` keeps the detailed district drawn out to 360 m (with ±5 m hysteresis). The silhouette dissolves in from 290 to 350 m with an ordered 4×4 dither. It uses its own copy of the horizon material (`fadeSil`), which shares the uniform objects, so haze, sun and night windows still follow `horizon.update`. There is no blending, so nothing has to sort against the sea. The silhouette was 12 pale boxes. It is now an **enclosing hull**: a 9 m heightfield built from the ground mesh's own vertices, where each hull vertex takes the highest ground vertex in the four cells around it, +0.5 m. That keeps the hull over the real terrain and cliff faces, so the dissolve uncovers the real district instead of the real cliffs standing in front of a half-faded box. The hull is coloured with turf on the tops, limestone strata on the slopes and wet rock at the waterline. The viaduct is 10 m steps over its deck and parapets, the gateway pylons are added, and the landmark boxes are enlarged where the real models stuck out (drive-in screen frame, observatory). **Extra file: `src/world/districts.js`, 2 lines** (`fadeSil` on creation, `palisade.lod(...)` in place of the hard 300/330 m swap). The swap lived there, and this was the smallest change that could make it a fade.
4. **Grand Stair (finding 4)**: in `palisade.js`, the new `grandStairRise(u)` is the walk line of P1's `grandStair(14)`: flat on its four 2.6 m landings, and through the middle of each tread on its three 9-step flights. A 0.3 m ease leads onto the first tread of each flight. Flight 1 (x 546..578.1) and flight 2 (x 656..688.1) use it instead of the straight 32.1 m ramp. Compared with the old ramp, the surface is up to **+1.31 m** higher in the upper flights, where the courier sank (+0.36 m on average over the upper two thirds). It is up to 1.0 m lower on the bottom landing, where she used to float 0.9 m above the stone. Both ends join their tiers with no bump (14.00 / 28.00 from x 578 / 688). The I-004 probe read the central chrome handrail as the tread, so I measured against the real tread tops instead (numbers below). `palisadeWalkable` treats the stair lanes as walkable (the flights are 0.65 steep, over the 0.52 lawn limit), so walking nav and GPS still use the stairs.
5. **Light discs (finding 7)**: villa pool lamp-map pool 0.85 → **0.6**, observatory pool 0.8 → **0.55**, and on High the two underwater pool glows of each villa shrink by a third.
- `tests/palisadetest.py`: 6 new checks (25 → 31). The overlook decks are reachable on foot from the road (north, west, summit: road → entry → photo spot), and a car drives through the north gap to its deck. The Grand Stair walk surface is compared with the real tread tops, found by scanning the district's merged mesh, not by formula. The 14 m lamp-pool probe runs every 2 m along every lane centre, plus a full-width figure. The lamps must be clear of colliders, with softened pools. The silhouette fade band is checked at 250 / 320 / 345 / 420 m.

## How to check
- `npm run build`, then `git checkout -- dist/index.html README.md`.
- `$env:CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"; python tests\palisadetest.py`, plus smoke, savetest, jettytest, lanterntest, parktest, popin, propstest and viewperf.
- In game (`?debug`): at 22:00 drive the summit loop and South Cove Road. Walk from the north hairpin (522, -88) through the gap to the North Overlook. Climb the Grand Stair from the cove at noon. Swim or boat north from (620, -470) toward the headland at noon and watch the hull dissolve between 350 and 290 m.

## Numbers
- **Lamp-pool probe** (distance from a sample to the nearest lamp-map pool centre, the way T-033 measured; every 2 m on each road's lane centres, viaduct excluded since it has its own lamps every 20 m). Before: worst **61.7 m** on lanes (58.9 m on the centreline, Summit West Drive). After: worst **13.8 m** on lanes (Summit East Drive, 762.5, -73) and 12.1 m on centrelines. Across the full width (kerb to kerb, 2 m grid): before 63.2 m, after 16.1 m, at the corner where Palisade Entry meets the unlit viaduct end.
- **Grand Stair** (walk surface against the real tread tops, 0.2 m samples, 1.2 m off the centre rail). Before: **1.48 m under** the treads (lower flight, x 574.75; the upper flight has the same profile) and up to 1.1 m over them on the bottom landing. The same check fails on the base build. After: **0.26 m under** and 0.16 m over (test limits 0.35 / 0.45).
- **Overlooks**: on the base build, the same walk check stops at the rail at z -96.78 (north), z -102.78 (west) and x 773.98 (summit, closed rim). After, all three entries and photo spots were reached on foot, and the sedan reached the north deck.
- **viewperf** (`--frames 60 --warmup 40 --seed 19`, SwiftShader, against a build of this branch's starting point 686ac42): all 28 gates pass. Worst calls **+1.23 %** (low/rain, 81 → 82), worst triangles **+1.30 %** (high/street). The triangle rise in every view is the larger silhouette hull, which is drawn in all of these far views.

  | View | Low calls | Low tris | High calls | High tris |
  | --- | --- | --- | --- | --- |
  | street | 76 → 76 (+0.00 %) | 615,340 → 621,086 (+0.93 %) | 109 → 110 (+0.92 %) | 713,596 → 722,904 (+1.30 %) |
  | bridge | 104 → 104 (+0.00 %) | 616,358 → 619,724 (+0.55 %) | 118 → 118 (+0.00 %) | 693,579 → 696,993 (+0.49 %) |
  | rain | 81 → 82 (+1.23 %) | 617,104 → 620,634 (+0.57 %) | 86 → 87 (+1.16 %) | 631,366 → 634,756 (+0.54 %) |
  | quiet | 78 → 77 (-1.28 %) | 616,392 → 617,562 (+0.19 %) | 83 → 83 (+0.00 %) | 629,654 → 631,980 (+0.37 %) |
  | key-east | 105 → 105 (+0.00 %) | 844,643 → 847,993 (+0.40 %) | 137 → 137 (+0.00 %) | 961,192 → 963,550 (+0.25 %) |
  | crown | 98 → 98 (+0.00 %) | 825,959 → 829,309 (+0.41 %) | 112 → 112 (+0.00 %) | 900,852 → 903,858 (+0.33 %) |
  | west-wall | 107 → 107 (+0.00 %) | 819,852 → 822,414 (+0.31 %) | 128 → 128 (+0.00 %) | 889,170 → 892,500 (+0.37 %) |
- **Inside Palisade** (same harness, 7 extra views: the 3 palisadetest views, entry, summit and villas at 22:00, and a sea view at 320 m in the fade band): all 28 gates pass. Worst calls **+3.45 %** (low villas-night, 58 → 60), worst triangles **+1.41 %** (high summit-night). The 320 m view costs +1 call (the silhouette drawn over the still-visible district) and +1 % triangles. Before T-048 that view showed one or the other.
- **Silhouette**: still 1 draw call. The boxes grew from 12 (144 tris) to 3,366 triangles with the hull (about 2,900 of them hull terrain). That draw is in every far view, hence the small triangle increase in the city views.
- **Bundle**: `dist/index.html` 3073.8 KB → 3078.4 KB (+4.6 KB).
- **Checks**: `npm run build` OK. palisadetest **31/31**, smoke 23/23, savetest 25/25, jettytest 25/25, lanterntest 29/29, popin PASS, propstest 34/34. parktest **38/40**, run twice: "airboat engine sound profile" (known flaky) and "car along the trestle deck" (stops at z 283.5). **Both fail the same way, with the same numbers, on the base build (686ac42)**, so they come from the stacked branches, not from T-048. Sawgrass is 1.3 km from the headland, and none of my files touch it.

## Real-GPU screenshots (RTX 3060, Chrome headed, High, 1280×720)
| What | Before | After |
| --- | --- | --- |
| Summit loop roads, 22:00 | [before](T-048-img/before-road-night.jpg) | [after](T-048-img/after-road-night.jpg) |
| Villa Sol pool, 22:00 | [before](T-048-img/before-villa-pool-night.jpg) | [after](T-048-img/after-villa-pool-night.jpg) |
| Wave 86 Observatory, 22:00 | [before](T-048-img/before-observatory-night.jpg) | [after](T-048-img/after-observatory-night.jpg) |
| North Overlook gap, 22:00 | [before](T-048-img/before-overlook-gap-night.jpg) | [after](T-048-img/after-overlook-gap-night.jpg) |
| Grand Stair, courier at x 574.6, 22:00 | [before](T-048-img/before-stair-night.jpg) | [after](T-048-img/after-stair-night.jpg) |
| Grand Stair, same spot, noon | [before](T-048-img/before-stair-day.jpg) | [after](T-048-img/after-stair-day.jpg) |
| Approach from the north sea, noon, 380 → 270 m | [before](T-048-img/before-silhouette-approach.jpg) | [after](T-048-img/after-silhouette-approach.jpg) |

What I saw:
- **Roads**: before, the summit loop is black asphalt between the lamps of the east rim. After, both kerbs have staggered lamps, with warm pools on the road and the lawn edges. The pools overlap only a little, so the loop reads as lit and not floodlit.
- **Villa pool**: the two underwater glows are visibly smaller, and the teal disc on the lawn is fainter. The lamps along Cascada Terrace Road behind the villa are now lit.
- **Observatory**: the white-blue disc on the summit plaza is clearly dimmer, but it is still a disc with a soft edge (radius unchanged, as the review asked).
- **Overlook gap**: before, a continuous rail with the deck behind it. After, an opening with the amber bollards at its sides and a lamp on each side, and the deck behind.
- **Grand Stair**: before, the courier is sunk to the waist in the upper flight. After, she stands on the tread with her skates visible, by day and by night.
- **Approach**: before, a flat pale block until 300 m, then the brown cliffs, palms and mast in one frame. After, the hull is already shaped like the headland at 380 m. It dissolves between 345 and 298 m (the dither shows as a fine dot pattern at the edges, where the hull is up to 9 m wider than the cliffs), and by 270 m only the real district is left.

## Not done / risky
- Small things above the hull (palms, lamp posts, barrier tops, the observatory dome tip; all under 8 m) still appear at 360 m behind a fully opaque hull. That is a few pixels at that range, not a district swap. Fading those too would need the dither in the district's own materials (ground, body, neon, palms), and the palms share `city.js`'s material.
- The hull is up to 9 m wider than the real cliffs, by design (it has to enclose them). At 300..340 m that margin shows as dotted sea-coloured edges while it dissolves.
- Full-width coverage is 16.1 m at the Palisade Entry/viaduct corner. The viaduct's own lamps light its deck with glows only, not lamp-map pools. Lanes meet 14 m everywhere.
- `palisade.js`'s lamp list is hand-placed. If a road rect moves, rerun the palisadetest probe.
- 70 lamps is a lot of poles on a quiet headland. If the owner finds it busy, the probe shows which can go: each kerb line has some slack below 14 m.
- Real-GPU frame times were not measured. Calls and triangles are the gates; the pools are in the existing lamp texture.

## Questions for the owner / other agents
- T-026 (antigravity): all three overlook photo spots can now be reached from the road. `palisadeWorld.anchors.overlooks[id].entry` and `.photoSpot` are unchanged.
- A9 (headland dressing): the new lamp poles stand 0.7..1.3 m off the kerbs (`palisadeWorld.roadLamps`). Keep props 1.5 m clear of them.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-17)

Haiku subagent on the owner's PC, branch merged with origin/main (8c51348; #50–#53 are in, so this is now T-048 alone):
- palisadetest 33/33 (with T-044's slope checks from main): 94 lamps, worst lane distance 13.8 m; soft pools 0.55–0.6; Grand Stair worst 0.26 m under / 0.16 m over.
- smoke 23/23, savetest 25/25, jettytest 25/25, lanterntest 29/29, propstest 34/34, lagoontest 52/52, waterfronttest 59/59, herotest 118/118, vaulttest 61/61, popin PASS, **parktest 40/40 twice**. The "car along the trestle deck" failure the developer saw came from its old stacked base (before #52 merged); it passes on main and on this branch.
- viewperf vs main: 28 PASS / 0 FAIL (calls ≤ +0 %, tris ≤ +1.48 %).
- I looked at the night road pair: black asphalt before, evenly spaced warm pools after; it reads as streetlights, not clutter. The owner can still thin the lamps if they feel busy in play.
