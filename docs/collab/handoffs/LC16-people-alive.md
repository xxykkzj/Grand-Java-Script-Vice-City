# LC16 · Street life at stops and counters

Codex · `agent/codex/LC16-people-alive` · local handoff

## Changes

- `src/actors/peds.js` adds weight shifts, glances, alternating conversational arm movements and a handset raised in one hand. Each person's timing varies. The head and hat turn together. These details run within 35 m of the camera. One optional instanced batch draws 36 triangles per visible handset. No additional people or changes to crowd limits.
- `src/actors/routines.js` turns the queue towards the bus while it holds the matching bay. Boarding temporarily takes precedence over routine movement.
- `src/actors/services.js` exposes the bus holding a bay and lets the returning clerk watch its arrival.
- `src/game/jobs2.js` connects both outdoor staff lists to `game.peds.post` after placement. The repair counter in Slipway Reach uses this cast. The bus queues are in the old town. The hook passes elapsed time through `counterCast` and calls the shared handler for each visible post.
- [Contact sheet](LC16-img/contact.png) includes the same Sunburst queue at +0 and +1.01 s, the courier in the line, a conversation and both day and night views of the three other districts.

A contact moves the body and preserves the reserved mark. Moving walkers continue towards their next waypoint. Waiting actors ease back at up to 1.65 m/s. Vehicle clearance uses the street crowd's padded oriented boxes with elevation filtering for the hillside counters. The search checks land, roads, buildings, shelter glass, props and queue neighbours. Counter staff can stay on their authored Tidewell forecourts. The cutscene director keeps control during dialogue.

## Verification

- Local `npm run build` passed. HTML on disk measured 3,690,528 → 3,688,262 bytes (−2,266). With LF line endings it measured 3,684,043 → 3,687,594 bytes (+3,551).
- Local Chrome with SwiftShader, sequential runs. `python -B -u tests/routines.py` passed 30/30. Peak four borrowed slots, two sites and three assignments, within the density limit. The dawn fixture measured Low 88 → 87 calls and 672,778 → 670,906 triangles, High 91 → 90 and 674,995 → 673,123. `python -B -u tests/services.py` passed 27/27.
- `python -B -u tests/smoke.py` passed 23/23. All five placement probes were empty. No page errors across those three suites.

### Hardware capture

Playwright Chrome, no SwiftShader. WebGL reported `ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002544) Direct3D11 vs_5_0 ps_5_0, D3D11)`. The sheet uses the built game, fixed clocks, debug camera positions, accelerated pedestrian staging and PIL for assembly. The queue pair uses elapsed simulation time. The courier was moved through the line with the debug foot control. No capture script is included.

During capture, placing the courier at each of the six staffed posts gave 0.85 m separation and zero remaining displacement after clearance. At Sunburst, moving the courier to the centre of the line gave a minimum of 0.85 m. A 4.4 × 1.9 m test car moved sideways to the line, held and withdrew over 100 updates. Minimum body clearance was 0.30 m. No sampled queue position touched a prop or crossed the road margin. All three offsets returned to zero after each release. The vehicle was a grid fixture. These observations preceded the final extra check along long nudges for thin glass and the cutscene lean reset.

### Geometry budget

One paired run using `tests/viewperf.py` functions `measure` and `compare`, checkout HTML then local build. Low and High, 960 × 540, seed 19, four warm-up and six measured frames. Fixed cameras at the auction, repair yard, queue, Prism, Tradewind, observatory and the standard rain view. Camera samples measure scene cost. They do not force routines to spawn in sight.

All 28 call and triangle comparisons passed the per-view +10% limit. The largest increases were +3.06% calls and +0.14% triangles, both at High/queue. All six placement arrays were empty for both tiers on both builds. No page errors. Software frame and JS times in ms are advisory.

| View | Calls | Triangles | JS | Crowds | Frame p50 | Frame p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| low/tw-auction | 111 → 111 | 1,020,589 → 1,020,589 | 5.9 → 5.9 | 0.6 → 0.65 | 478.75 → 478.7 | 539.3 → 521.3 |
| low/yard | 133 → 133 | 1,051,717 → 1,051,717 | 5.45 → 5.8 | 0.6 → 0.55 | 733.25 → 769.65 | 909 → 818.1 |
| low/queue | 75 → 75 | 856,014 → 856,014 | 4.85 → 5 | 0.6 → 0.7 | 418.15 → 324.2 | 430.4 → 333.4 |
| low/prism | 82 → 82 | 860,894 → 858,794 | 4.55 → 5.25 | 0.65 → 0.85 | 339.4 → 378.8 | 406 → 406.1 |
| low/shift | 85 → 85 | 690,311 → 690,311 | 4.75 → 5.2 | 0.55 → 0.5 | 430.3 → 378.75 | 521.2 → 654.5 |
| low/summit | 122 → 122 | 500,616 → 500,628 | 5.4 → 5.05 | 0.55 → 0.5 | 718.2 → 609.1 | 842.5 → 921.1 |
| low/rain | 85 → 86 | 664,464 → 664,668 | 5.6 → 5.45 | 0.8 → 0.7 | 536.45 → 396.95 | 563.6 → 460.7 |
| high/tw-auction | 119 → 119 | 1,069,684 → 1,069,996 | 6.85 → 6.7 | 0.6 → 0.7 | 290.9 → 387.85 | 345.5 → 527.3 |
| high/yard | 138 → 138 | 1,062,088 → 1,062,088 | 5.65 → 5.8 | 0.5 → 0.55 | 327.3 → 460.6 | 969.7 → 478.8 |
| high/queue | 98 → 101 | 937,353 → 938,669 | 5.7 → 5.9 | 0.6 → 0.5 | 348.5 → 360.6 | 927.2 → 369.7 |
| high/prism | 107 → 105 | 943,755 → 941,027 | 6.2 → 5.5 | 0.6 → 0.65 | 372.7 → 475.7 | 375.7 → 709.1 |
| high/shift | 107 → 107 | 772,207 → 772,207 | 5.7 → 5.35 | 0.3 → 0.4 | 287.85 → 245.4 | 1,181.9 → 254.6 |
| high/summit | 127 → 127 | 515,763 → 515,531 | 5.05 → 4.7 | 0.45 → 0.4 | 309.15 → 312.1 | 927.1 → 842.3 |
| high/rain | 90 → 90 | 678,099 → 678,323 | 5.45 → 5.9 | 0.7 → 0.65 | 333.3 → 333.35 | 927.3 → 884.6 |

## Round 2

- `src/actors/peds.js` checks a 1.05 m gap between placed pedestrians along the full nudge and return step. Queue members try a direction across the line first. The check reads live pedestrian positions after each move.
- `src/actors/routines.js` and `src/actors/services.js` use the same gap for scheduled walking and boarding. A routine waits when another pedestrian crosses its path and keeps its reservation.
- `src/game/jobs2.js` puts Kit at x −549.25, z 388.15 on the 0.14 m yard slab, behind the repair hatch facing the approach. The story's inlet placement remains available.
- In the full three-person Sunburst queue, 128 samples covered the courier entering, stopping in the middle, crossing and clearing the queue. Minimum pedestrian separation was 1.157 m and minimum courier separation was 0.821 m. At the capture, the middle pedestrian was 1.663 m and 1.423 m from the two others. No prop or road contacts were sampled. All three returned exactly to their marks.
- `routines` passed 30/30, `services` passed 27/27 and `smoke` passed 23/23 in one sequential run. There were no page errors, and all smoke placement checks were empty. The run used Kit's first revised post at the counter edge. The final move behind the hatch was checked with a fresh build and a targeted hardware capture. Kit gave 0.850 m on contact and returned exactly to his post.
- Only images 03 and 06 in the [contact sheet](LC16-img/contact.png) were replaced. Both reused the original camera positions and look targets, rendered in Playwright Chrome on the NVIDIA GeForce RTX 3060 with Direct3D11. The other tiles and labels retain their original pixels. Tile 05 still shows the first-round post.
- The final `npm run build` passed. HTML on disk measured 3,690,528 → 3,688,663 bytes. With LF line endings it measured 3,684,043 → 3,687,995 bytes (+3,952, or +401 from round 1). Round 2 adds zero meshes, draw calls or triangles. Its geometry was unchanged, so no additional `viewperf` run was needed. The round 1 benchmark above remains the measured comparison.

## Open questions

None.

## For the dispatcher

- The only implementation outside the three actor files is the small `src/game/jobs2.js` contact hook for the six outdoor staff. Without it the person at the owner's repair counter would still be stationary. No player or loop hook was needed.
- The brief groups the repair counter with the bus shelters. The contact sheet covers both systems. The hardware captures use local debug staging. The separate software measurements cover geometry, not mobile frame rates. The checks do not cover every simultaneous obstruction or a full live bus circuit.
- The build outputs `README.md` and `dist/index.html` were restored from local byte copies, verified against their original SHA-256 values. No board or log edits, installation, network checks, commit or publication.
- The round 1 `.lc16/` directory was already gone at the start of round 2. Round 2 removed its own temporary directories and restored the original HTML and README.
