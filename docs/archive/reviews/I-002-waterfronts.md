# I-002 Waterfronts and the causeway

**Summary**
- Area: the old town's seawalls, promenade edges and beach corners; the Halcyon Causeway with its arched span and channel buoys; Solano Key's seawalls, quay, harbour light and marina pier; the pier ladders. Build of `origin/main` (T-005 kit merged) as of branch `agent/claude/I-002-waterfronts`.
- GPU: **NVIDIA GeForce RTX 3060** (ANGLE / Direct3D11, real GPU, Chrome headed, 1280x720, `?debug&perf`). FPS pegs at the 165 cap. Other agents were building at the same time: FPS is noisy (dips to 24..60 in a few sets); calls and triangles are the reliable numbers.
- Visited at 12:00, 19:00 and 22:00 on Low and High: 23 fixed cameras x 6 combinations (138 shots), 16 close-ups of kit joints, rail bays, ladders and corners (noon High, night Low), cars over the span both ways in three lighting/quality cases, a courier on foot over the span, a walk along every promenade strip and into every wall, 5 boat types slammed into 14 wall lines and run through the channel at 10..12 offsets each, jet-ski runs along four shores, swimmers at every ladder (the repo's `waterfronttest.py`: 59/59 pass).
- Scripted checks: wall top height sampled every 0.25 m along 12 wall lines (about 12,000 samples): **no gap** except the two designed openings (trestle opening x -884.3..-875.7, span channel x -425..-357). No z-fighting seen in 32 close-ups. Rails are continuous and open only at ladders. Cars hold the deck over the span (top y 9.5, never sink, no air) in both directions. Every boat type passes under the span at every offset tried. No page errors.
- Overall: the geometry is clean. The problems are about **what you can do at the water's edge** and the **riprap**: swimmers have almost nowhere to climb out, boats and swimmers pass through the rocks, the rocks float about 1 m above the seabed, and the key shoreline and the navigation lights are dark at night.
- Top findings: (1) no climb-out along 1,300 m of key shore and 520 m of old-town shore, (2) boats rest inside the riprap, (3) riprap floats 1 m above the seabed (all 588 key rocks), (4) the key's seawalls have no lamps, (5) beacon and buoys have no halo and cannot be seen at night.

## Findings (most important first)

1. **Swimmers cannot get out of the water along almost all of the shore.**
   - Where: the exits are the old town's south beach (wading starts at z 123 on the east and west corners) and five pier ladders (Driftwood Pier x 34/46, marina pier (-783,196), (-797,214)). Everything else is a wall: old-town north wall x -300..300 at z -150 (600 m), east wall z -150..78, west wall z -150..78 (minus the causeway), both causeway sides (x -480..-300, z 44 and 62), and **all four Solano Key walls** (1,840 m round, two ladders on the marina pier).
   - What: shortest swim to a way out (graph along the shore, 3 m off the wall, causeway detour ignored): old town north wall middle (-3,-150) **556 m**, 520 m of its shore is more than 300 m from an exit; key north wall middle (-773,-150) **947 m**, 1,310 m of the 1,840 m of key shore is more than 300 m from an exit and 710 m more than 600 m (about 5.5 minutes at 2.9 m/s). `pushFromSolids` holds you off every wall and `swim.js` only climbs at `LADDERS`; the T-005 handoff says stairs were left out for this reason. Screenshot 05 shows the map. Falling off a boat, a stunt jump or a dive off the key leaves a long swim, and the 150 m current pushes you back towards the wall.
   - Fix: add ladders to the kit as `LADDERS` entries on the walls (about every 120 m on the key and old-town north wall, one on each causeway side, and one each side of the span's fenders), each with the same rail gap the pier ladders use (`LADDER_GAP`); or let `swim.js` climb at any wall point with a short climb to the coping and a rail gap there. Re-run `waterfronttest.py` (it already climbs every registered ladder).
   - Size: M.

2. **Boats and swimmers pass through the riprap: the hull rests inside the rock apron.**
   - Where: every wall with riprap: old town east x 300.4 (96 rocks along z -150..78), west, north; key all sides. Screenshot 01 (jet ski at the old east wall, x 302.3, z -60).
   - What: the solid boundary in `pushFromSolids` / `WALLR` is the wall's outer face plus 0.4 m, but the rocks reach a median 3.2 m (max 4.4 to 4.9 m) beyond it. Measured at 14 wall lines with slow slams: a jet ski stops with its centre 1.89 m off the face (bow about 0.3 m from the masonry), runabout 3.18 m, airboat 2.69 m, causeway sides 2.24 / 3.57 / 3.25 m. All of that is inside the rocks, so the boat sits in them. The stones around the jet ski stand 0.7..1.2 m above the sea surface, so the hull cuts through them.
   - Fix: give the seawall a rock-apron margin of about 2.5 m in `pushFromSolids` and in the key rect (boats stay clear; berths, the marina pier, the quay at x -1028..-852 and the rental rings sit at z 148+ and may need a gap in the margin there), or thin the riprap on the first 2 m. Check the boat routes (`ROUTES`, 20 m clearance) still hold.
   - Size: S (margin) to M (with the berth checks).

3. **The riprap floats about 1 m above the seabed.**
   - Where: all riprap. Old town 723 rocks: median gap between rock bottom and seabed 0.96 m, 622 hover more than 0.5 m, 323 more than 1 m (worst 2.0 m at (300.4, 107.1)); 43 sink into the bed (beach corners). Key 588 rocks: gap 0.86..1.28 m, all hover, 394 more than 1 m. Screenshot 02 (underwater, old east wall, x 309.5, z -66): the rocks sit at the surface with sand showing under them and the wall base between.
   - What: rocks are placed at y -0.5..-0.2 with half-heights under 0.8 m; the bed at the wall is -2.05. From the surface at noon the water hides it, from a dive or a low camera it reads as a floating necklace of stones.
   - Fix: in `edges.js` `rock()` and the key loop, give rocks a base slab per wall run (one sloped box from the wall foot at y -2.05 up to the rock line, no extra draw call) or scale them taller with their base at the bed. Keep the `rng` draw order so everything placed after stays put (the T-005 handoff compared bytes).
   - Size: S.

4. **Solano Key's seawalls have no lamps: the key shore is black at night.**
   - Where: key east x -480 (z -150..44, 62..150), west x -1080, north z -150, south z 150. Old town walls get a lamp every 40 m (`edges.js`); the key's wall block (`keyCity.js`) has none. Lamps within 25 m of the wall: key east 70 of 285 m, west 0 of 305 m, north 0 of 605 m, south 105 of 605 m (1,625 m of 1,800 m unlit); old town: all of its 1,030 m of wall is within 25 m of a lamp.
   - What: from the water at night the island edge is a dark line under lit towers (screenshot 03: old town east wall left, key west wall right, both night High).
   - Fix: copy the 40 m lamp loop from `edges.js` into the key's `wall()` helper (pole, head, glow); skip bays and the trestle opening. About 45 lamps.
   - Size: S.

5. **The harbour beacon and both channel buoys cannot be seen at night.**
   - Where: harbour beacon (-483, 146), channel buoys (-416.65, 83) and (-363.35, 83).
   - What: each has an emissive lens (`harbourBeaconGlow`, `channelBuoyGlow`) but `waterfront.js` pushes no halo sprite, unlike the span lamps and the pylon beacons. At night High the beacon is invisible at 100 m and 250 m and the buoys at 60 m and 150 m (screenshot 04, top row beacon, bottom row buoys); the red and green lenses show only inside about 30 m. Boaters get no mark for the channel.
   - Fix: add one `glows` entry per lens (red at x -363.35, green at -416.65, the beacon green or amber, radius 3..6) and, if wanted, a slow blink through the existing `blink` list. No new draw call.
   - Size: S.

6. **Long runs are bare and repetitive; the kit appears only in three 16 m bays.**
   - Where: old town north wall (600 m, z -150), east wall z -150..16, west wall z -150..16; key west (300 m) and north (600 m). The kit (benches, rescue rings, bollards, warning signs) is only at old town x +-300 z 14..34 and key (-484, 74..94), (-857,148), (-1025,148).
   - What: everything else is plain masonry plus one row of rocks. Key rocks sit in a single line, median spacing 2.96 m (up to 5.7 m), so they read as a string of beads with the wall showing between (night shot 03, right). The old-town runs are better (rocks overlap).
   - Fix: a second, lower rock row with varied offset on the key (`o` 1.6..3.6 and 0.9 smaller stones), plus a lifebuoy stand every 150 m and the new ladders of finding 1 as visual breaks.
   - Size: S (rocks) to M (with furniture).

7. **The channel is marked on one side only, and the buoys do not bob.**
   - Where: both buoys are at z 83 (21 m south of the causeway); nothing at z about 23 to the north. They sit at a fixed waterline y (-1.08) while boats ride the swell.
   - Fix: add a north pair at z 23, and move them with `waveAt` (a small `heave` in the tick) if a moving part is acceptable.
   - Size: S.

8. **The airboat is wrecked by hugging the span's east fender.** A run at x -369 (centre 2.65 m from the fender face, 5 boat types tried at x -411..-369 both ways) took the airboat to 0 hp; the other four types took no damage and passed at every offset. The fender sides are not marked. Low priority; the buoys of finding 5 and 7 would help.
   - Size: S.

## Notes (no action needed)
- Wall continuity: sampled every 0.25 m, 12 lines, tops 1.8..2.1 m everywhere (coping plus rails). Kit joints at z 16 and 32 (old town), z 76 and 92 (key east), x -860/-852 and -1028/-1020 (key quay) are seamless; the kit rail is taller and braced, the legacy rail is plain, which reads as an intended feature (screenshot 06).
- Ladders: five pier ladders all climb (waterfronttest 59/59 incl. touch button and E); the rail opens at each (screenshot 06, bottom right).
- On foot: the north strip (588 m, z -147), the south promenade (z 66.8, 588 m) and the west strip walk end to end without a stop; the east strip stops at a hydrant at (297, 43.3) if you walk exactly on x 297 (sidestep works). Walking into the east or west wall stops at x +-298.6; at the kit bay z 24 the bench stops you at 295.2. Nobody climbs or sinks into a wall. The west strip leads on to the beach and into the sea at z 150 (by design).
- Span: cars on the crown held the deck both ways at 29 m/s, three lighting and quality cases. Traffic follows the deck. The span lamps and pylon beacons light well at night (screenshots 03, 06 and the fixed set).
- Pop-in: the whole old town swaps to its hazed silhouette between 375 and 430 m (the ferris wheel vanishes); walls and rocks go with it. The causeway has its own batch and does not swap. No change since I-001.
- A jet ski run at full speed along the key's south shore from the west hits the Sawgrass trestle (x -884..-876) and is destroyed with no marker or warning; by design but unmarked.
- Harness note: sunset on High is the costliest time of day (100..161 calls, 662k..997k triangles against 73..131 and 614k..883k at night).
- Scripts (outside the repo): `C:\Users\biand\AppData\Local\Temp\claude\s\372105550462\scratchpad\w\` (`a1.py` wall continuity, `b1.py` boat slams, `c5.py` riprap vs seabed, `exits.py` exit distances, `a2.py` fixed cameras).

## Perf numbers
Real GPU (RTX 3060), 1280x720, `?debug&perf`. Fixed set: 23 cameras around both islands, the causeway, span, channel and key harbour, min / median / max. Noisy FPS (other builds running); calls and triangles are the numbers to trust.

| Case | Draw calls | Triangles (k) | FPS |
| --- | --- | --- | --- |
| Low, noon (23 views) | 67 / 90 / 122 | 607 / 665 / 849 | 128..164 |
| Low, sunset | 69 / 91 / 125 | 608 / 667 / 856 | 24..160 (noise) |
| Low, night | 68 / 90 / 124 | 608 / 665 / 852 | 34..162 (noise) |
| High, noon | 88 / 111 / 145 | 656 / 792 / 958 | 78..165 |
| High, sunset | 100 / 125 / 161 | 662 / 809 / 997 | 31..165 (noise) |
| High, night | 73 / 100 / 131 | 614 / 686 / 883 | 62..132 |
| Car over the span, noon, Low (both ways) | 69..105 | 627..833 | median 159..163, min 126 |
| Car over the span, sunset, High | 127..168 | 762..1,010 | 47..165 (one run at 48 FPS median 79: noise) |
| Car over the span, night, High | 83..113 | 653..870 | 165 |
| Jet ski, old east wall, noon, High | 92..111 | 668..804 | median 131, min 125 |
| Jet ski, key south shore, night, High | 103..119 | 682..700 | median 153, min 113 |
| Jet ski, old north wall, sunset, Low | 70..91 | 607..794 | median 140, min 109 |
| Jet ski under the span, noon, Low | 105..107 | 672..676 | median 149, min 133 |

Heaviest views: sunset High at the key gate (-520,53) 161 calls, 997k triangles; at the causeway stub (-310,53) 155 calls, 928k.

## Lead's decisions
- 2026-12-16 · claude (lead): **all 8 accepted.**
  - **Finding 1 (no way out of the water)** is solved by **T-029** (vault and climb, in progress): a mantle from the water onto any seawall whose top is 1.0–2.3 m above the feet. T-029 must prove it along the walls listed here, and add a ladder only where a wall is taller than that.
  - **Findings 2–8 → T-030** (codex), one waterfront polish task:
    - riprap solid for boats and swimmers, and resting on the seabed;
    - lamps along the key's seawalls;
    - halos on the beacon and the buoys, a second channel marker and bobbing;
    - the kit spread beyond the three bays, with variety;
    - the airboat fender wreck fixed.
  - Budget +10 % per view; merge into the existing meshes.
