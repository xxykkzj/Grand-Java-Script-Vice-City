# T-019b Back Avenue 2 wiring

Agent: codex · Branch: `agent/codex/T-019b-back-row` · Status: final models integrated; runtime rerun blocked by test image

## What changed

- `src/world/backRow.js` now imports `TYPES` and `build` from the merged `src/world/backRowModels.js`. The temporary catalogue and coloured-box builder are gone, as is the unused `merge` import. T-019a's model file is unchanged.
- The existing T-019b plan still deals 18 parcels across six blocks, reserves one open lot per block, groups the row with the old-town district, registers model-owned collision and roof rectangles, and creates independent shop, diner and arcade entrances.
- The final deal exercises every catalogue type: eight buildings, five open-lot types, six open parcels total, and three services. The wash remains decorative as specified by its model metadata.
- `README.md` now describes the final motel, shops, hall, apartments, rink, diner, wash, bodega and five public-space types instead of temporary shells.
- The two images below were regenerated directly from the final merged geometry buffers at the avenue and elevated beach cameras. They are deterministic geometry acceptance views, not captures of the unavailable browser process.

## How to check

Run `npm ci`, `npm run build`, then:

```bash
python3 tests/backrowtest.py
python3 tests/smoke.py
python3 tests/beachtest.py
python3 tests/viewperf.py dist/index.html --quality low --out low.json
python3 tests/viewperf.py dist/index.html --quality high --out high.json
```

The three service rings remain at the real model doors:

| Debug warp | Model | Ring x, z | Check |
| --- | --- | --- | --- |
| `__neon.debug.warp('back_shop')` | Marigold Plaza | −151.54, −76.7 | First drink costs $5 and heals 15 |
| `__neon.debug.warp('back_eat')` | Spin Cycle Diner | 22.37, −76.7 | Coffee costs $2 and heals 10 |
| `__neon.debug.warp('back_arcade')` | Roller Lagoon | 172.89, −76.7 | Skate Surge costs $1 and enters arcade mode |

![Back Avenue 2, looking east along the final catalogue](T-019b-avenue.jpg)
![Elevated beach-side view of the final back row and open gaps](T-019b-beach.jpg)

## Verification

- `npm run build`: passed; output 2,658.7 KB. `dist/index.html` is intentionally not committed.
- Deterministic layout check: passed twice; 18 parcels, 12 buildings, six open lots, one open lot in each block, all 13 catalogue types represented, and the original 36 row-0/1 buildings plus existing props and 16 venues unchanged.
- Final model contract check: passed; 102 bounded colliders, 15 model doors, 51 glows and 22 roof rectangles. Every building has a door and roof, every open lot has `roofY === 0` and no roof surface, and `shops`, `diner` and `rink` expose a `kind: 'venue'` door.
- Placement check: passed; zero footprint/road overlaps, zero service rings on the road and zero service rings inside a collider.
- Final merged geometry: 22,476 solid triangles and 3,072 neon triangles. The temporary adapter produced 1,584 solid and 144 neon triangles, so the exact catalogue delta is +20,892 solid and +2,928 neon triangles while keeping the same two merged old-town material batches.
- The browser-backed checks could not start in this automation container: Playwright's browser is absent, the system Chromium target is an empty mount, and the permitted browser download returned HTTP 403. This is an execution-image blocker, not a test assertion. Therefore fresh `backrowtest`, `smoke`, `beach` and Low/High `viewperf` results remain required on a normal dispatcher image before merge.

## Performance evidence

The last browser run on the same T-019b wiring used the temporary adapter. Adding the exact final catalogue delta to that run gives the deterministic triangle-accounting column below; calls do not change because final solids and neon remain merged into the same district batches. These are not a substitute for the blocked fresh viewperf run.

| Tier / view | Baseline calls → candidate calls | Baseline tris → catalogue-adjusted candidate tris | Change |
| --- | ---: | ---: | ---: |
| low/street | 71 → 73 | 603,288 → 586,588 | −2.77% |
| low/bridge | 101 → 101 | 777,661 → 760,197 | −2.25% |
| low/rain | 76 → 77 | 604,728 → 588,192 | −2.73% |
| low/quiet | 73 → 74 | 601,652 → 585,360 | −2.71% |
| low/avenue | 91 → 92 | 606,976 → 590,048 | −2.79% |
| low/beach | 70 → 73 | 600,054 → 583,910 | −2.69% |
| high/street | 104 → 106 | 715,806 → 684,100 | −4.43% |
| high/bridge | 119 → 119 | 852,266 → 829,122 | −2.72% |
| high/rain | 81 → 82 | 623,202 → 604,248 | −3.04% |
| high/quiet | 79 → 81 | 619,562 → 602,196 | −2.80% |
| high/avenue | 119 → 122 | 690,252 → 658,777 | −4.56% |
| high/beach | 94 → 98 | 672,481 → 650,353 | −3.29% |

The accounting remains inside COLLAB §5's +10% calls/triangles budget in every view. A fresh browser run is still the merge gate.

## Not done / risky

- Do not merge until a browser-equipped runner records passing `backrowtest`, `smoke`, `beach`, all five placement probes, and fresh Low/High viewperf JSON. Replace the accounting table with those measurements if they differ.
- The refreshed images are deterministic software projections of the actual geometry. Replace them with in-game captures during the same browser rerun if the review requires post-processing, fog and marker sprites.
- No changes were made to `src/world/backRowModels.js`, event flags, saves, build configuration or `dist/index.html`.

## Dispatcher verification (2026-12-15, Windows, Chrome + SwiftShader)
- Fresh build of this branch (`4b44a78`, main merged): `npm run build` passes; `tests/backrowtest.py` **28/28**, `tests/smoke.py` **22/22** (placement checks included), `tests/beach.py` **35/35**, `tests/savetest.py` **25/25**.
- Fresh viewperf, main (`bff7911`) → this branch, same machine, `--frames 60 --warmup 40 --seed 19`. Gate per COLLAB §5 (SwiftShader): calls and triangles, at most +10 %. **Passes in all 14 views.** JS ms is advisory and was noisy in both directions on a loaded machine (main itself read 118 ms at High bridge, this branch 4.9 ms), so it is left out of the table.

| Tier / view | Calls main → branch | Triangles main → branch |
| --- | ---: | ---: |
| high/bridge | 117 → 117 (+0.0 %) | 676,608 → 662,436 (-2.1 %) |
| high/crown | 107 → 110 (+2.8 %) | 850,942 → 828,086 (-2.7 %) |
| high/key-east | 132 → 135 (+2.3 %) | 905,484 → 882,316 (-2.6 %) |
| high/quiet | 80 → 81 (+1.2 %) | 605,324 → 585,584 (-3.3 %) |
| high/rain | 82 → 84 (+2.4 %) | 607,540 → 591,672 (-2.6 %) |
| high/street | 105 → 106 (+1.0 %) | 694,674 → 678,922 (-2.3 %) |
| high/west-wall | 126 → 126 (+0.0 %) | 839,226 → 816,249 (-2.7 %) |
| low/bridge | 103 → 103 (+0.0 %) | 595,191 → 586,591 (-1.4 %) |
| low/crown | 93 → 96 (+3.2 %) | 771,553 → 755,349 (-2.1 %) |
| low/key-east | 100 → 103 (+3.0 %) | 790,697 → 773,601 (-2.2 %) |
| low/quiet | 74 → 75 (+1.4 %) | 588,610 → 570,478 (-3.1 %) |
| low/rain | 77 → 80 (+3.9 %) | 592,346 → 575,122 (-2.9 %) |
| low/street | 72 → 74 (+2.8 %) | 589,842 → 576,834 (-2.2 %) |
| low/west-wall | 105 → 105 (+0.0 %) | 767,812 → 752,486 (-2.0 %) |

## Review (filled by the reviewer)

- Reviewer pending.

