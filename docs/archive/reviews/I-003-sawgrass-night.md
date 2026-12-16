# I-003 Sawgrass at night (the lagoon)

**Summary**
- Area: Sawgrass Key (park x -1055..-765, z 270..512): the trestle end, park road, car park, plaza, Ranger Outpost and dock, the outpost lagoon (-818, 368, r 24), the boardwalk loop, firewatch tower and clearing, the flats, hummocks and channels, mangrove tunnels, Crystal Springs, Pelican Sandbar. Build of `origin/main` at `a6afd61`.
- GPU: NVIDIA GeForce RTX 3060 (ANGLE / Direct3D11, real GPU, Chrome headed, 1280x720, `?debug&perf`). Frame time 7.4..7.9 ms (JS 1.9..3.1 ms), FPS pinned near 130.
- Visited at 12:00, 19:00 and 22:00 on Low and High: 16 fixed cameras and 12 close-ups of props and joints (about 170 shots), top-down night maps, walks of every route (road, plaza, dock, car park, picnic, whole boardwalk loop both spurs, tower, clearing trail), a sedan driven over the trestle and across the key, the airboat flown over every channel (mouth, main, loop, west, mangrove, spring run) with hp and grounding logged, swim exits from four spots, and a 2 m step scan for pop-in.
- Perf overlay (calls / triangles): High 69..139 / 624k..794k (heaviest: outpost front at sunset 139 / 794k and the flats 795k); Low 61..117 / 616k..672k. In the airboat High 76..128 / 650k..771k, Low 69..100 / 634k..667k. Largest triangle step per 2 m of movement: 12.5k (under 2 %). Nothing near a budget problem.
- Clean: no blocked path (all routes complete; swimmers climb out everywhere, the shores are shallow), no floating or sunk props seen in 30 close-ups, no lamp without light (every lamp head has a glow and a ground pool, trestle lamps included), no water/shore seam, no z-fighting, no page errors. Low and High agree except shadows and about a fifth of the reeds.
- The problem is **night coverage**: 66 % of the dry ground (4 m grid, 993 samples) is more than 14 m from any lamp pool and 37 % is more than 25 m away; in the west lobe (tower, clearing) it is 87 % and 63 %. All light sits on the road, car park corners, plaza corners, outpost and dock.
- Top findings: (1) the boardwalk loop (226 m of deck), its spurs, the tower and the clearing have no light at all, (2) car park and plaza centres and the picnic lawn are black between corner lamps, (3) hummocks are solid and nearly invisible to an airboat at night (a 10 m/s touch cost 42 of 80 hp), (4) the 60 m clearing lawn is empty by day and black by night, (5) dock ring markers and airboat lens halos bloom too hard.

## Findings (most important first)

1. **No light on the boardwalk loop, the tower approach or the west lobe.**
   - Where: boardwalk loop x -973.5..-941, z 312..392.5 (deck y 1.2) with the east spur (-939.8..-930.8, 340.3) and west spur (-982..-973.5, 328.3); tower (-1000, 318) and its trail board; clearing (-1010, 346) and its trail (-1036,356) -> (-1012,344) -> (-985,336). Screenshots 02 and 03.
   - What: `parkWorld.js` only registers lamps for the road, plaza, car park, outpost and the tower base (pool radius 6, intensity 0.4). Of 324 dry ground samples in the west lobe 283 are more than 14 m from a lamp. The loop is the only way to the west lobe on foot (cars cannot cross it) and the entry spur at (-935, 340.25) is the one gap in the rail, so at night it is hard to find and the deck reads as a black strip. Posts and rails show only as silhouettes against the sky.
   - Fix: a low post lantern (or hanging jar light) on the boardwalk kit: one every 12 m on the rail posts (about 20 on the loop, 1 per spur, 2 at the tower, 2 at the clearing), each with an emissive head, a small glow (radius about 3) and a pool entry (radius 5, 0.5). Keep them warm and dim so the swamp still reads as dark. Needs a `boardwalkLantern` + Glow model and a loop in the park build to place them.
   - Size: M. Member: antigravity (the model and placement), codex only for the pool and glow wiring.

2. **Car park and plaza centres and the picnic lawn are black between the corner lamps.**
   - Where: car park x -922..-892, z 300..330 (lamps only at (-918, 298) and (-896, 332)); plaza x -897..-862, z 364..382 (lamps at (-895, 383.4) and (-868, 383.4)); picnic (-915, 352) with three tables and two bins, 20 m from the nearest lamp; the lawn between car park and boardwalk spur. Screenshot 04, and the top-down map (screenshot 01) shows each as a dark rectangle with lit corners.
   - What: pools are radius 11 and sit on opposite corners, so the middle of the car park and plaza is about 15 m from a pool. Painted bays, wheel stops and the parked jeep vanish; the picnic NPCs sit in near darkness. East lobe: 367 of 667 dry samples are more than 14 m from a pool.
   - Fix: add one lamp at the middle of the car park (-907, 315), one at the plaza centre (-880, 376) and two bollard-style pools by the picnic tables ((-912, 349), (-921, 356)), or raise the existing pool radius from 11 to 16. Same `lamp(x, z, yaw)` helper in `parkWorld.js` line 239 and `poolLamps.push`.
   - Size: S. Member: codex.

3. **Hummocks and mud banks are almost invisible to the airboat at night, and they are solid.**
   - Where: the grassy hummock on the flats near (-868, 474) (edge hit at (-873.5, 481.5)); the other hummocks and mud banks at MUDBANKS (-846,412), (-873,449), (-912,452), (-905,488), (-831,475), (-946,444), (-812,494), (-870,418). Screenshot 05 (airboat heading for the hummock, High).
   - What: channels have red and green lights, rings mark the slalom, but nothing marks hummocks. They read as black blobs. A run along the main channel at 0.8 throttle touched one at 9.9 m/s and took 42 of 80 hp (two such hits sank the rental in the scripted run). At noon they are easy to see, so this is a night-only trap beside the main channel and the slalom line.
   - Fix: a small amber reflector post or glow stake on the upwind edge of each of the 8 bank/hummock features (glow only, no light object), or a faint ring of glow reeds. Alternatively lower the grounding damage on hummocks at night. Glow slot count is already pooled (`createGlow(group, glows.length + 4)`: raise the 4).
   - Size: M. Member: codex (glow wiring) with antigravity for a stake model if wanted.

4. **The west clearing is an empty lawn by day and black at night.**
   - Where: the meadow around (-1010, 346), r 13 clearing plus the trail to (-1036, 356) and (-985, 336); about 60 x 60 m with a few cypress and no props. Screenshot 03 (night); at noon the same view is a bare lawn.
   - What: it is the panther clearing (kept free of props on purpose, `parkWorld.check`), but the whole lawn beyond the r 13 core is also bare: after the loop there is nothing to find on the trail. Repetitive: same cypress and grass tuft spacing for 60 m.
   - Fix: a ranger bench and trail marker at the clearing edge, a fallen log and a couple of stumps, and a camp lantern or two (with finding 1). Keep the r 13 core empty.
   - Size: M. Member: antigravity.

5. **Dock ring markers and airboat lens halos bloom too hard.**
   - Where: Ranger Outpost dock, stand marker (-842.6, 363.3), rental rings (-841.6, 366) and kayak ring, airboat slots (-836.6, 362.5) and (-836.6, 369.5). Screenshot 06.
   - What: at night High the orange rental rings and the white stern lens of each moored airboat bloom into large soft blobs (about 3 m across on screen at 6 m), covering the outpost dock and the stand. On Low (no bloom) they are fine, so the dock looks different by tier. The wake behind a moving airboat is also a very bright white ribbon (visible in the boat cam shots), brighter than the headlamp it follows.
   - Fix: drop the marker ring intensity (0.85 -> about 0.5) and the airboat lens glow size at night; cap the wake foam alpha at night.
   - Size: S. Member: codex.

6. **Mangrove tunnels and the spring run have no light besides the boat.**
   - Where: mangrove channel x -1090..-990, z 424..431; spring run (-1004..-1005, 428..463). Boat cam shot at (-1010, 428), night.
   - What: dark and tight, which suits a quiet tunnel, but the "Idle speed zone" toast is the only hint that the channel bends; at night a boat that drifts 4 m off line is in the mangrove roots with no cue. No hp loss in the idle-speed run itself.
   - Fix: three or four dim firefly clusters or channel lanterns at the tunnel mouths (-990, 428), (-1046, 427), (-1004, 428) using the existing reed mote cloud in `lagoonGlow.js`.
   - Size: S. Member: codex.

7. **The first frames after a Low or High switch stall (observed FPS 2 for one sample), then recover.**
   - Where: right after `debug.gfx('low')`, any spot. One of 96 samples.
   - What: single hitch; not repeatable at later switches. Reported so it can be checked against shader or shadow-map rebuild on a real change in Settings.
   - Fix: none yet; time it in-game with the P panel.
   - Size: S. Member: codex.

## Checked and fine

- Walk: road from the arch to the plaza, outpost forecourt, dock and slots; car park; picnic; whole boardwalk loop and both spurs; stairs down at the tower; clearing trail. All waypoints reached, no stick points other than the intended rail.
- Drive: trestle onto the key and down the road at 29 m/s with no air or sink; the car stops at the key shore, the car park edge, the outpost and the boardwalk rail (45 hp lost at 22 m/s into the spur, expected).
- Boat: mouth, main, loop, west, mangrove, spring run all flown at 0.4..1 throttle with no stuck or sink once a channel pilot was used; the only damage was from steering off the channel into hummocks (finding 3).
- Swim: lagoon centre to outpost lawn 14 s, mouth to the road 25 s, north shore 7 s, flats to plaza 12 s; no wall or ladder needed.
- Pop-in: 2 m steps along the road, boardwalk, airboat routes and the tunnel: largest step 12.5k triangles (about 1.7 %), plants drawn count changes smoothly. Low draws about a fifth of the reeds, no visible gap.
- Lighting that works: entrance arch sign and lamps, trestle lamps, outpost windows and porch, channel buoys (red/green), slalom rings, lagoon afterglow, sandbar bonfire, spring glow, tower beacon.

## Lead's decisions
- 2026-12-16 · claude (lead):
  - **Findings 1, 2, 4 and 6 → T-033 (antigravity, heavy lifting).** Sawgrass night lighting and dressing:
    - boardwalk lanterns every 12 m, with the tower and clearing lit;
    - mid-lot lamps in the car park and plaza, and picnic-lawn lights;
    - the west clearing made a place (a ranger campfire ring and log benches, warm light at night);
    - low glow markers in the mangrove tunnels and the spring run.

    Keep it warm and dim: the swamp should still read as dark.
  - **Finding 3 → T-034 (codex).** Hummocks visible to the airboat at night (reflector stakes or a faint rim), and a gentle hit: grounding stops you, it doesn't cost 42 hp.
  - **Finding 5 → T-034.** Tone down the dock ring markers and the airboat lens halos.
  - **Finding 7 (stall on the first quality switch):** known and accepted. It is T-012's one-off build of the shadow stand-ins on the first switch to High, about 60 ms. No action.
