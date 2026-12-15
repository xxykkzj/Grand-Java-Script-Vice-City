# I-001 Back row and street props (old town + Solano Key)

**Summary**
- Area: Back Avenue 2 lots, open spaces and three venues (T-019b); the 102 street props of T-023 (51 old town, 51 key); where they meet the T-005 waterfront kit. Build of `origin/main` at e9851b6.
- GPU: **NVIDIA GeForce RTX 3060** (ANGLE / Direct3D11, real GPU, Chrome headed, 1280x720). The monitor is 165 Hz, so FPS sits at the 165 cap nearly everywhere. Other agents were building at the same time: FPS is noisy (one run showed adaptive resolution at 0.85x, 89 FPS); calls and triangles are the numbers to trust.
- Visited at 12:00, 19:00 and 22:00 on Low and High: 14 fixed back-row cameras x 6 combinations, a close-up of every old-town prop (noon, High) and every key prop (noon, High), a close-up of every glowing old-town prop at night, a car drive along Back Avenue 2 and Lumina Boulevard (noon Low, night High), a jet-ski run round the old town (south, east, west, north shores).
- Scripted checks (all pass): no prop on a carriageway, none in a parking slot, none within 3 m of a door or 2.5 m of a venue ring, none overlapping lamps, trees, palms, planters, seats, bus stops, booths, loose props, umbrellas, huts, bikes, cafe tables, ad signs or another street prop; none within 3 m of any T-005 waterfront piece; all 102 sit on ground height 0; every back-row and promenade prop can be reached on foot (walked to 1.4 m of each).
- Overall: placement is clean and the props read well, day and night (glows present for all 7 glowing types, none too bright). The real problems are **coverage**: the east third of the old town and the Back Avenue 2 frontage are nearly bare, the open lots go black at night, and the utility poles look unfinished.
- Top findings: (1) east end x 190..300 has 1 prop; (2) Back Ave 2 north pavement has a 253 m gap; (3) open lots dark and bare at night; (4) pole wires end in mid-air; (5) four props touch walls.

## Findings (most important first)

1. **East end of the old town is almost empty of props.**
   - Where: x 190..300, all z. Props per 100 m of x (old town): 6, 13, 8, 12, 11, **1** (west to east; the one is the cabinet at 207.8, -96). Lamps are not the cause (34 lamps east of x=190, 21 west of x=-190).
   - What: T-023 stopped placing at about x 186. Boulevard, Back Avenue 1 and Back Avenue 2 all go bare for the last 110 m; Back Ave 1 north side is bare from x 87 to 300 (213 m).
   - Fix: extend the `tryProp` loops in `details.js` / `streetscape.js` to x 285: two parking meters per kerb on the boulevard, a mailbox and hydrant near the east corner, a payphone and vhsDropBox on Deco Row, a food cart on the promenade (z 66.8, x about 230), one more cabinet on Back Ave 1. Re-run `propstest.py`.
   - Size: M.

2. **Back Avenue 2 north pavement (the back-row frontage) has no props for 253 m.**
   - Where: x -136 .. 117, z about -79..-74. Only 5 props stand on the whole frontage (-278, -143, -136, 117, 161); the stretch in front of the bodega, Spin Cycle Diner, both car washes, the hall, the apartments and the vacant lot has nothing but lamps. The diner, one of the three venues, has none (nearest: mailbox at 117, 95 m away). Screenshot 01.
   - Fix: parking meters or a hydrant between lamps along the north kerb (about every 40 m, keeping clear of the venue rings at x -151.5, 22.4 and 172.9, z -76.7), a coastalMailbox and payphone pair beside the diner, an outdoorArcade or vhsDropBox next to the bodega. Keep 3 m from doors.
   - Size: M (S if only the diner and bodega).

3. **The open lots turn into black voids at night, and are bare by day.**
   - Where: park lot (-277.7, -100), vacant (-48.6, -100), court (142.7, -100); also garden (-177.9, -100). Nearest lamp 43, 29, 34 and 16 m; props within 40 m: 1, 2 (poles and rail), 4 (all on the road side) and 1. Screenshot 02 (night, High; Low looks the same).
   - What: lots read as dark gaps in a lit street. The court shows nothing but its fence at night. No prop sits inside the court or the two parking lots.
   - Fix: a lamp (or a neon pool from `neonPools`) at each lot's street edge; a glowing prop in each: outdoorArcade or iceMerchandiser at the court, pedestalPayphone at the vacant lot, streetFoodCart at a parking lot.
   - Size: M.

4. **Utility pole wires end in mid-air; poles repeat.**
   - Where: old town x -235, -140, -45, 50, 145 at z -60.2, all yaw 0, exactly 95 m apart; key x -1008.2 at z -22, 4, 24 and x -887.4 z 12. Screenshot 04.
   - What: each pole carries only 2.2 m wire stubs each side (`streetPropModels.js` wireRuns), so the wires never join the next pole (95 m away). The five old-town poles are identical, evenly spaced and in line.
   - Fix: add one long thin sagging span between consecutive poles in `streetscape.js` (same material, a handful of boxes, merged, so no extra draw calls), or drop the stubs and add a transformer variant on alternate poles. Vary spacing by 10..20 m.
   - Size: M.

5. **Four props touch or overlap walls, and one stands at a fence line.**
   - Where: iceMerchandiser (-148.8, 36.6) sits 0.20 m into the Tidewater Records base plinth (screenshot 03); key iceMerchandiser (-662.0, 36.7) 0.16 m into Pelican Point Lofts and (-748.0, 75.3) 0.16 m into the building at z 76; skateboardRail (-48.6, -82.2) is 0.6 m behind the vacant-lot fence line and overlaps the fence collider by 0.9 m.
   - Fix: raise `wallGap` for iceMerchandiser, vhsDropBox and utilityCabinet from 0.08 to 0.25, or shift these four by 0.25 m. Add a "prop shape does not overlap a solid" check to `propstest.py` (the current checks use the prop centre only).
   - Size: S.

6. **Skate rails are placed where nobody can skate.**
   - Where: (-177.9, -82.2) on the community garden's main path, (-48.6, -82.2) in the fenced vacant lot beside the billboard. The two promenade rails (-114, 66.8) and (22, 66.8) are fine. Screenshot 06 (bottom right two tiles of the montage).
   - What: both lot rails are reachable on foot, but the garden one sits between two raised beds and reads as clutter.
   - Fix: move the lot rails to the court (142.7, -90) and the plaza by the diner; keep the promenade ones.
   - Size: S.

7. **Repetition in meters and poles.**
   - Where: 12 old-town parking meters in 6 mirrored pairs (x -162, -62, 58, 162 on both Back Ave 1 and the boulevard kerbs; 38, 138 and -242 on the boulevard) at identical z and yaw; same pattern on the key.
   - Fix: jitter x by up to 6 m and drop a few; swap some for hydrantVariant or a mailbox.
   - Size: S.

8. **Crosswalk post glow is the strongest night glow.** The blue orb (size 2.0) on `crosswalkPost` is more saturated than the sodium lamps next to it (screenshot 05, top row). Not wrong, but the first thing the eye finds at a corner. Fix: reduce `PROP_GLOW_SIZE.crosswalkPost` to about 1.4. Size: S.

## Notes (no action needed)
- Waterfront kit (T-005): the four old-town seawall bays (east and west wall, z 16..32) and the key pieces have no street prop within 3 m, so the two sets never touch or clash. From the water, props are not visible at all (all shore shots show only buildings, beach and the wall), so the jet-ski run found nothing to fix. The back seawall (z -150) has no kit and no props behind the back row.
- Pop-in: props are merged into the district mesh, so none pop on their own. The whole old town swaps to its silhouette at 380..420 m from the town edge (unchanged by T-023). Glow sprites fade out inside 1.2..4 m of the camera and with fog.
- Doors and crossings: nothing blocks a door, a venue ring or a crossing. The mailbox plus payphone pair at the key (-520..-516, -53) stands 1.5 m from a revolving door, tight but passable.
- The three venue rings (shops -151.5, diner 22.4, rink 172.9, all z -76.7) are clear and visible at night in both quality tiers.
- Car and jet-ski runs: no collision stops along Back Avenue 2 or the boulevard (the car held 18 m/s from x -285 to 285 in all four runs); no page errors in any run.
- Harness notes: the high-sunset view costs 20..40 more draw calls than noon or night on High (107..149 against 87..131 and 68..108); this is not from props (their glows add no calls) but it is the most expensive time of day.

## Perf numbers
Real GPU (RTX 3060), 1280x720, `?debug&perf`. Fixed views: 14 cameras along Back Avenue 2 and the lots, min / median / max. FPS pegged at the 165 Hz cap (min 157, one sunset view on High).

| Case | Draw calls | Triangles (k) | FPS |
| --- | --- | --- | --- |
| Low, noon (14 views) | 59 / 65 / 101 | 600 / 657 / 791 | 165 |
| Low, sunset | 62 / 67 / 102 | 602 / 658 / 794 | 165 |
| Low, night | 61 / 66 / 101 | 600 / 657 / 790 | 165 |
| High, noon | 87 / 92 / 131 | 667 / 778 / 861 | 165 |
| High, sunset | 107 / 114 / 149 | 711 / 803 / 898 | 157..165 |
| High, night | 68 / 71 / 108 | 609 / 665 / 799 | 165 |
| Drive Back Ave 2, noon, Low | 60..88 | 601..798 | median 165 (one 29 FPS sample at the start while streaming in) |
| Drive Lumina Blvd, noon, Low | 65..90 | 608..806 | median 165, min 125 |
| Drive Back Ave 2, night, High | 68..99 | 608..809 | median 165, min 153 |
| Drive Lumina Blvd, night, High | 72..98 | 616..821 | median 165, min 165 |
| Jet ski, six shore points, noon, High | 74..118 | 651..891 | 165 |

## Lead's decisions
- 2026-12-15 · claude (lead): **all 8 accepted** and grouped into one task, **T-028** (codex), because they all touch the same placement code (`details.js`, `streetscape.js`, `propstest.py`):
  - findings 1, 2: extend the props to the east third and the Back Avenue 2 frontage, venues included;
  - finding 3: light and dress the open lots;
  - finding 4: wire spans between poles, with varied spacing and a transformer variant;
  - finding 5: the wall gap at 0.25 m, plus the prop-shape overlap check in `propstest.py`;
  - findings 6–8: skate rails where you can skate, less repetition, crosswalk orb toned down.
- Budget +10 % per view; merge into the existing meshes (no new draw calls).
