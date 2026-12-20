# T-041 Far district disposal and return

Codex · agent/codex/T-041-district-dispose · partial implementation

## Changes

- `src/world/districts.js` tracks distance from the player and camera or home view, scaled by VIEW.far. A continuous 120 seconds beyond twice the show radius permits eviction. Cuts, holds, busy transitions and active missions conservatively pin all resident areas. The park camera and slalom also pin Sawgrass. A returning player or camera queues work with a speed-dependent margin. The queue reuses T-039's progressive function with a separate work list, preserving the original worldFullyBuilt latch.
- `src/world/staticPack.js` clears the restore set entry, upload callback, survey probe and recovery runs on geometry disposal. For immutable batches the return path decodes a compressed in-memory vertex source and packs fresh streams. Tidewell reruns its detail generator against a scratch solids list. This avoids registering gameplay objects again.
- `tests/memtest.py` adds two laps per tier and checks the timeout, first frame outside the hold, large static batch topology and sampled positions, packed layout, scene bytes and heap after GC. It retains the original packing, graphics switch, context restore and optional baseline comparison.
- This handoff records measurements and integration limits.

## Checks

Local installed dependencies, Chrome and SwiftShader. One run each in sequence. No new models or geometry content. No separate viewperf run.

- `npm run build` passed. Tracked HTML 3,605,915 B → local build 3,605,191 B (−724 B). This compares to the tracked artifact, including any build environment differences. Both HTML and README were restored from local copies and verified by hash.
- `python tests/memtest.py --baseline .t041/baseline.html` passed 2/2 tiers, 24/24 seeded camera comparisons and both context restores. The temporary baseline was the tracked HTML. No pixel differences on these pre-eviction comparisons.
- `python tests/smoke.py` passed 23/23, including all five placement checks.
- `python tests/popin.py` passed 14/14 turns across two tiers, no visibility toggles. The causeway had 14,812 / 1,076 / 2 solid, neon and sign triangles. This suite exercises normal transitions. The two-lap test exercises actual returns.

## Measurements

Each cell under scene inventory shows geometry / texture bytes from debug.mem(). Full is the original 12-view pass. Both laps end at spawn, with the distant crossing detached. The title includes that crossing.

| Tier | Cold title | Full | Lap 1 | Lap 2 |
| --- | ---: | ---: | ---: | ---: |
| Low | 45,851,588 / 24,364,213 | 75,818,180 / 37,075,877 | 40,123,288 / 19,281,692 | 40,123,288 / 19,281,692 |
| High | 49,605,164 / 45,794,485 | 83,404,844 / 72,569,237 | 43,876,864 / 40,711,964 | 43,876,864 / 40,711,964 |

Post-GC CDP usedSize plus backingStorageSize in bytes, including detached JS data. Limits are ≥10 MB released from full and ≤2 MB growth between laps. Browser-native image storage and GPU bytes are outside this measure.

| Tier | Full | Lap 1 | Lap 2 | Lap delta |
| --- | ---: | ---: | ---: | ---: |
| Low | 123,732,345 | 98,816,310 | 99,414,882 | +598,572 |
| High | 132,631,737 | 103,402,146 | 104,039,590 | +637,444 |

Attached recovery runs returned from 446,772 to 73,780 B on both laps and tiers. High shadow tiles went from 336 to 126 on each return. Low had zero. Renderer geometry / texture counts at both lap ends were 212 / 34 Low and 240 / 43 High.

Navigation-relative debug.bootTimes() in ms, baseline → current. Low title 4,407 → 4,409 and full 9,621 → 9,107. High title 5,949 → 5,145 and full 13,002 → 11,223. Single samples on software rendering.

Calls / triangles before and after were identical in each view. Growth was 0% against the +10% budget for both metrics.

| View | Low before = after | High before = after |
| --- | ---: | ---: |
| lagoon | 73 / 647567 | 85 / 702428 |
| driftwood | 59 / 606222 | 67 / 654303 |
| cove | 58 / 435882 | 72 / 496289 |
| marsh | 78 / 664958 | 96 / 800448 |
| hill | 64 / 469024 | 82 / 585431 |
| street | 80 / 657876 | 109 / 755841 |
| bridge | 105 / 548276 | 119 / 626181 |
| rain | 85 / 659856 | 128 / 789156 |
| quiet | 82 / 658272 | 114 / 766492 |
| key-east | 113 / 907260 | 141 / 1022075 |
| crown | 106 / 888478 | 120 / 964105 |
| west-wall | 110 / 873886 | 134 / 943893 |

## For the dispatcher

- No persistent changes outside the three listed files and this handoff. No board, log, branch, commit or remote changes. Build outputs were restored.
- This releases the main static streams, shadow tiles and selected exclusive canvas maps. The ownership scan counts geometry, materials and their map references across attached and detached groups. Shared simulation objects, dynamic meshes, global lighting, group handles and compressed rebuild sources remain resident. Browsers without native compression and decompression streams retain the initial world.
- Full teardown remains open. The original claim omits the private pending and instanced shadow lists in `world/shadows.js`, the subscription list in `core/quality.js`, and the gameplay and builder closures holding stable group handles. A complete teardown needs explicit unregister and rebind hooks there. The current change leaves those registrations in place and avoids duplicating them. Two laps pass the retention bound, which cannot establish zero leaks.
- The T-039 loader currently has a private initial queue and no public requeue method. The return adapter relies on its in-place list consumption. For a direct queue API, pre-simulation guard and reserved GPU uploads, include `app/progressive.js`, `app/loop.js` and `app/renderer.js` in a follow-up. A sudden move can reach culling before the first hold begins. The test checks the first frame after a hold, not every frame during cover fade. Actual device timing, including the 1 s arrival target, remains unverified.
- Open question for integration — can the claim cover those hooks and the relevant builders so that only gameplay data survives an eviction?
