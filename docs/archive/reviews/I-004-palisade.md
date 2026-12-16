# I-004 Palisade Heights (the headland)

**Summary**
- Area: Palisade Heights (x +460..+820, z -150..+170): Lumina East Viaduct (x 300..460, z 44..62), the switchbacks, tier 2 (y 14: Starlite Drive-In, Cascada villas, overlooks), the summit (y 28..30: Wave 86 observatory, radio mast, helipad), the Grand Stair, South Cove and its jetty (540, 170). Build of `origin/main` at `e764f9c`.
- GPU: NVIDIA GeForce RTX 3060 (real GPU, Chrome headed, 1280x720, `?debug&perf`). High frame time 6.1..7.7 ms (capped near 165 fps). Low runs at sunset and night were polluted by another build running on the PC (median 45..60 ms), so only calls and triangles are quoted for Low.
- Visited at 12:00, 19:00 and 22:00 on Low and High: 24 fixed cameras x 6 combinations, 21 close-ups of props and joints, 9 night road shots, a top-down view of the whole headland, a sedan driven up and down the viaduct, switchbacks and summit loop (autopilot, with hp, air and sink logged), 18 walking legs on foot (all tiers, stairs, villas, overlooks, jetty), a jet ski round the whole headland (under the arch both ways, north, east, south, jetty), swims from every coast, a 5 m step scan for pop-in on the roads and the sea approaches, and the big map and GPS.
- Perf overlay (calls / triangles): High 47..117 / 372k..905k (worst: the viaduct end seen from Old Town, 117 / 905k at noon); Low 41..99 / 366k..769k. Inside the headland only: High 47..75 / 380k..740k. The calls include shadow chunks. Largest triangle step per 5 m of road: 235k, always a camera turn toward Old Town at a corner, never geometry. Nothing near a budget problem.
- Clean: no sinking, floating or clipping prop seen in 21 close-ups (villa pads, speaker posts, kiosk, mast and observatory bases, pier footings, jetty pilings and ladders, hairpin barriers all seat on the ground), every road and stair walks and drives end to end, boat and jet ski pass the arch both ways with 1.8 m or more of water, all coasts have a beach or a ladder (west beach, south cove apron, jetty), no sea/terrain seam, no page errors, map and GPS names correct at 14 points.
- The problem is **night coverage and emptiness**: 79 % of the dry ground (2,903 samples, 6 m grid) is more than 14 m from a lamp pool (49 % more than 25 m). The entry road, South Cove Road and the summit south and west drives are black for 100 m or more. By day the headland is four big lawns with three villas, one drive-in and one observatory on 360 x 320 m.
- Top findings: (1) interior roads unlit at night, (2) the headland is empty and repetitive, (3) distant silhouette pops to the real cliffs at 300 m from the sea, (4) the Grand Stair walk surface sits 0.6..1.1 m under the treads, (5) the overlook decks are fenced off from the road by the hairpin barriers.

## Findings (most important first)

1. **Interior roads and most lawns are black at night.**
   - Where: Palisade Entry (460..513, 45..61), South Cove Road and Plaza (498..512, 53..142; 498..546, 129..143), Starlite Drive-In Lane (545..622, 35..45), Summit South Drive (697..773, 71..85), Summit West Drive (697..711, 15..85), Observatory Crossway (697..773, 15..29), and the lawns between. Screenshots 02 and 03.
   - What: `palisadeWorld.js` lamps only run along x 495.5 and 531 (z -70..70), z 79 (x 560..630), x 646.5, z -86 (x 675..755) and x 775.5. Of road samples more than 14 m from any pool: entry and tier 1 42 of 48, South Cove 22 of 22, tier 2 125 of 227, summit 118 of 188. Dry ground more than 25 m from a pool: 67 % on tier 1, 41 % on tier 2, 49 % on the summit. The viaduct lamps (every 20 m) are fine. Cars light a few metres of asphalt; the entry road at 22:00 is a black strip with only the gate arch glowing.
   - Fix: extend the `lamp(x, z, yaw)` loops: entry road every 35 m (x 475..495, z 49), South Cove Road (x 495.5 or 515, z 75..140 every 35 m), plaza corners, Drive-In Lane (z 33 and 47, x 550..620), summit south, west and crossway (every 35..40 m). About 24 lamps, the same pool (radius 12, 0.75) and glow, no new model.
   - Size: S. Member: codex (placement loops and pool wiring).

2. **The headland is empty and repetitive: large flat lawns with almost nothing on them.**
   - Where: the interior of the summit loop (711..759, 29..71), the lawn west of Mid Boulevard (462..533, -80..45), the strip east of the summit (776..820, -90..90), tier 2 north (545..650, -80..30), the south apron (462..540, 60..140). Screenshots 01 and 02 (top-down).
   - What: 360 x 320 m carry 3 villas, the drive-in, the observatory and mast, 3 overlook decks, about 58 palms and 8 planters, in a rectilinear road ladder. Walking from the drive-in to the villas (80 m) or round the summit loop (about 500 m) shows the same lawn, same palm spacing and the same retaining wall. The long retaining walls along the west beach and the bluff roads repeat for 100 m or more. This is also where the T-026 wildlife and T-025 activities will live, so the space is there, but nothing gives it a reason to be visited.
   - Fix: a dressing pass: terrace gardens and low hedges in blocks, a bus shelter and benches at the drive-in and the summit, picnic and viewing spots along the rim, a gazebo or kiosk on the west lawn, rock outcrops and scrub on the east strip, vary the retaining wall with steps and planters, paint paths between the villas and the stair. Keep the helipad and rims clear. Needs a small prop kit in `palisadeModels.js` and a placement list in `palisadeWorld.js`.
   - Size: L. Member: antigravity.

3. **The distant silhouette is a pale block that pops to the real cliffs at 300 m.**
   - Where: seen from the sea north of the headland at (620, -446) (noon), and the same swap east at (1118, 10), south at (600, 464), and from Old Town at (170, 53). Screenshot 05.
   - What: `districts.js` hides the district at 330 m and shows 12 flat boxes (`silBoxes`) pale beige and nearly white; at 300 m the full district appears with brown cliffs, palms and the mast. In one frame the scene gains 5 calls and about 83k triangles. At noon the box is a washed grey and the swap is clearly visible; at 19:00 it is less so.
   - Fix: tint the silhouette boxes toward the strata colours used on the cliffs (tan and brown) and fade by fog, keep the mast pink pole, add a 40 m fade or a second step (a medium silhouette with the cliff faces) at 450 m; or build the district earlier on the sea side with a staggered load.
   - Size: S (tint) to M (fade). Member: codex (`districts.js`, `silBoxes`).

4. **On both Grand Stair flights the walking surface is 0.6..1.1 m below the treads.**
   - Where: lower flight x 546..578, z 137 (probe at x 552: walk 2.62 vs tread 3.26; x 562: 6.98 vs 8.04; x 570: 10.47 vs 11.52); upper flight x 656..688, z 130 (x 664: 17.49 vs 18.55; x 672: 20.98 vs 22.04). Screenshot 04.
   - What: `palisadeTierY` makes a smooth ramp `y0 + rise * (x - x0) / 32.1` and the P1 stair model steps above it, so the courier walks with the lower legs inside the steps (visible in the screenshot) and the rails at head height. Cars and the camera are not affected. T-024 test passes because it only checks the end heights.
   - Fix: raise the ramp by about 0.55 m in the stair weight (`sy + 0.55`), or sample the real tread profile (a 0.35 m step function). Re-check the end blend at x 578 and 688 so there is no 0.5 m bump.
   - Size: S. Member: codex.

5. **The overlook decks are fenced from the road by the hairpin barriers; the summit gate does not line up with its overlook.**
   - Where: North Overlook deck (522, -110) behind a rail along z -96.8 from x 497 to 547; Sunset Bluff Overlook (686, -110) behind a rail at z -102.8 from x 665 to 698 (entry anchors (522, -104.5) and (686, -104.5) cannot be reached; a courier stops at z -96.8 and z -102.8); South Summit Overlook (787.6, 45): the east rim barrier at x 774 is closed for z 38..70 and open only at z 10..34, so the entry anchor (782.5, 45) is behind the rail and the route is a 15 m detour. Screenshot 06.
   - What: the photo spots, telescopes and benches that T-026 wants to use sit on the far side of the barrier. Walking round the ends works (x 495 or 552, then in), but there is no sign or path, and the plan's "photo spots" will fail an "is reachable from the road" check.
   - Fix: leave a 4 m gap in the barrier run at each overlook entry (skip the segment in the `hairpinBarrier` placement, with a pair of bollards), and re-centre the summit rim gap on z 45. The deck entry anchors then stay.
   - Size: S. Member: codex (barrier placement), antigravity only if a gate model is wanted.

6. **Tier 2 and the summit are 1.2 km apart by road; the way up is a long lap.**
   - Where: GPS drive route Old Town (0, 53) to the hill-climb finish (745, -95): 1,190 m for 760 m straight (ratio 1.57); from the drive-in (585, 40) to the summit you go south to z 88, east to x 656, north 180 m to the hairpin, then east.
   - What: the roads are three concentric ladders with one link each, so the drive from the drive-in to the observatory takes about 50 s at 25 m/s through Cascada Terrace Road (no scenery there but lawn). It is by design (hill-climb for T-025) but nothing shortens it for free-roam or the taxi.
   - Fix: none required. If wanted, a one-way service road from the Drive-In Lane (622, 40) to the upper switchback (649, 40) in `PALISADE_ROAD_RECTS`, traffic link p4-p5 intact.
   - Size: S. Member: codex.

7. **Villa pools and the observatory floor flood as flat coloured discs at night.**
   - Where: villas (580, 117), (633, 117), (735, 117) and their lawn pools; observatory pad (701, -40). Screenshots 02 (small) and the night pass.
   - What: the pool lamps (radius 14, 0.85, `40,240,235`) and the observatory pool (radius 18, 0.8, `120,230,255`) cover the lawn in a saturated teal or white-blue disc; the underwater glows in the pool bloom into two big blobs. It is pretty from the road and a bit harsh up close; nothing is broken.
   - Fix: drop the villa pool intensity to about 0.6 and the observatory to 0.55, shrink the pool glow size by a third on High.
   - Size: S. Member: codex.

## Checked and fine

- Drive: sedan Old Town (275, 55) to the summit (766, 22) and back down over the viaduct, switchbacks and the whole summit loop: no sink, no air, y follows 0 / 7.4 / 14 / 21 / 30 smoothly, road y within 0.05 of the surface, no stuck point apart from traffic cars in the hairpin 2 lane. The autopilot loses 2..4 hp per 90 degree hairpin at 7.5 m/s (barrier touch), and in 3 of 4 runs a summit leg (the north hairpin at (656, -95) going up, the east drive at (776, -74) going down) ended against a rim barrier with 20..60 hp lost; T-024's test does not check hp, and a human at a normal speed was not tested, so this is a hint that the 90 degree hairpins are tight, not a proven defect.
- Walk: all 18 legs (viaduct end, ramps, hairpins, tier 2, drive-in, kiosk, villas' lawns, stairs, summit ring, observatory and helipad, overlooks, jetty) complete on foot; the only blocks are solids (villa fronts, observatory, hairpin barriers, the end of the jetty). The villas and the observatory are solid, not enterable.
- Boat: jet ski under the arch north and south (depth 1.8..3.0 m), north coast, east coast, south coast and the jetty at 22 m/s with the expected bump at the jetty end (1 hp); the viaduct approach stops a boat at x 419, z 64, as intended.
- Swim: west beach (wade at x 464..466, then walk up), the south cove apron and the jetty ladders at (534, 168) and (546, 168); the north, east and south bluffs are a wall (the sea pull and the strong current toast push you back toward the island; the jetty and the beaches are the only ways out, 300..450 m round).
- Pop-in: 5 m scan over 249 camera positions on the roads at High night and Low sunset: no geometry jump above 12k triangles; the 235k steps are the camera turning toward Old Town at a corner. The only visible pop is finding 3.
- Lighting that works: the viaduct lamps and the gate arch, the helipad corner lights, the road lamps along the ladders, the drive-in screen and kiosk glow, the observatory windows and the mast beacons, the villa windows and pool, the jetty bollards and ladder glows. No lamp head without a glow or pool; no overbright spot except finding 7.
- HUD zone label: with `env.speed = 0` (as the debug hooks set it) the label keeps its old value (THE PROMENADE or OPEN WATER in the shots); with time running it follows the player at all 14 points tried.
- Map and GPS: the big map shows the viaduct, the three tiers' road ladder, Starlite Drive-In, Wave 86 Summit and South Cove; the GPS drive route follows the roads over the viaduct and through every hairpin.

## Lead's decisions

*Decided 2026-12-16 by the lead.* A thorough pass: 21 close-ups and every route walked, driven, swum and boated.

1. **Findings 1, 3, 4, 5 and 6 become T-048** (one systems task, codex or a Claude subagent: the dispatcher's choice):
   - night lamps on the dark roads (target ≤ 14 m to a pool on the main roads, like T-033);
   - the silhouette swap fades instead of popping;
   - raise the Grand Stair ramps ~0.55 m;
   - open gaps into the north and west overlooks;
   - soften the villa-pool and observatory light discs.

   **The overlook gaps go first, because they block T-026's photo spots.** The 1.2 km lap is a design note, not a fix; it goes into the T-044/D-003 thinking about Palisade.
2. **Finding 2 becomes A9** (antigravity): a dressing pass and a small prop kit for the headland (lawns, villas, the drive-in edges). Brief it like T-033: name the places, the budget (≤ +3 calls and ≤ +40k triangles in any view), and real-GPU night and day shots.
