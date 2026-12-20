# T-062 Solano and Sawgrass fixes

Branch `agent/codex/T-062-solano-sawgrass`. The baseline is `53a7409`, shared by the task branch and local main at the start of the task. The I-008 review and images are in [the archived review](../../archive/reviews/I-008-solano-sawgrass.md).

## Changes

- `src/world/waterfront.js` registers all Solano lamp shafts from their rendered dimensions and assigns fog reach to the Halcyon channel markers and Solano harbour beacon.
- `src/player/vault.js` checks the path past the rail before offering a mantle aligned with a lamp. It also uses the shaft colliders during the vault itself.
- `src/world/keyCity.js` lights Sunbowl from the perimeter, the west stadium masts and the booth. It registers Fernwood's decagonal stage floor and paints a dry plaza with a continuous east?west path across the former pond footprint.
- `src/world/glow.js` gives the five navigation sprites a dim distance falloff within their existing batches.
- `src/world/parkWorld.js` puts the west clearing flame out at ordinary rain strength. The existing ember bed gives a dim glow until heavier rain douses it.
- `tests/solanofix.py` checks the five findings with fixed traversal and lighting probes, six placement checks and the browser error log.

## Verification

Local Chrome with SwiftShader. The Low Sunbowl view at driver eye height showed the bay lines, arrows and parked cars. The Low full-fog channel view showed the red and green pair at 150 m. The seven checks used the debug API and captured page errors.

| Check | Passed | Failed |
| --- | ---: | ---: |
| Final local build | 1 | 0 |
| solanofix.py on the final build | 7 | 0 |
| solanofix.py on the baseline | 2 | 5 |
| vaulttest.py on the final build | 61 | 0 |
| waterfronttest.py on the earlier build with the same seawall and navigation code | 75 | 0 |
| navtest.py on the earlier build with the same navigation code | 1 aggregate | 0 |
| smoke.py on the earlier build | 23 | 0 |
| parktest.py first final-build run | 48 | 1 |
| parktest.py final-build repeat | 48 | 1 |
| parktest.py baseline | 49 | 0 |

The baseline failed all five new finding checks. The final build passed all six placement probes and emitted no page errors in solanofix. On each quality tier, the Sunbowl light map went from 10 to 2,680 samples above 0.035 on the same 2,680-point grid.

An intermediate build passed bundling but failed startup because the wet ember placement had to pass through the park batcher before becoming a mesh. The final startup and solanofix checks ran after that correction. The final vault probe averaged 0.0292 ms after an earlier timing failure.

The generated HTML grew from 3,302,639 to 3,304,526 bytes, an increase of 1,887 bytes. The generated HTML and README were restored after verification.

## Rendering counts

Full views used the viewperf harness at 960 × 540 with seed 19, three completed warmup frames and three sampled frames per view. Traffic, parked-car updates and moving crowds were held fixed. The isolated repeat rendered only Solano, Halcyon and Sawgrass at the same camera positions. That repeat measures their batches without the other passes and actors in the full scene.

| Quality and view | Full calls / triangles before → after | Full calls Δ | Full triangles Δ | Isolated calls / triangles before → after |
| --- | --- | ---: | ---: | --- |
| low/sunbowl | 67 / 670,618 → 66 / 670,498 | -1.49% | -0.02% | 107 / 866,253 → 107 / 866,649 |
| low/fernwood | 100 / 726,301 → 99 / 726,181 | -1.00% | -0.02% | 142 / 894,880 → 142 / 895,276 |
| low/camp | 64 / 628,548 → 62 / 628,884 | -3.12% | +0.05% | 121 / 1,004,427 → 120 / 1,004,763 |
| low/seawall | 99 / 632,388 → 98 / 632,784 | -1.01% | +0.06% | 147 / 888,393 → 147 / 888,789 |
| low/nav-fog | 90 / 837,552 → 89 / 837,924 | -1.11% | +0.04% | 144 / 1,151,475 → 144 / 1,152,015 |
| low/key-east | 107 / 883,381 → 107 / 884,973 | +0.00% | +0.18% | 188 / 1,177,984 → 188 / 1,175,812 |
| low/bridge | 106 / 634,124 → 106 / 634,520 | +0.00% | +0.06% | 160 / 920,957 → 160 / 921,353 |
| low/marsh | 67 / 648,498 → 67 / 648,846 | +0.00% | +0.05% | 123 / 1,021,293 → 123 / 1,021,641 |
| high/sunbowl | 70 / 704,650 → 70 / 704,998 | +0.00% | +0.05% | 108 / 883,771 → 108 / 884,215 |
| high/fernwood | 126 / 836,681 → 126 / 837,029 | +0.00% | +0.04% | 143 / 912,398 → 143 / 912,842 |
| high/camp | 70 / 675,112 → 69 / 675,448 | -1.43% | +0.05% | 122 / 1,061,185 → 121 / 1,061,569 |
| high/seawall | 102 / 663,858 → 103 / 664,638 | +0.98% | +0.12% | 148 / 907,081 → 148 / 907,525 |
| high/nav-fog | 95 / 861,537 → 96 / 862,137 | +1.05% | +0.07% | 145 / 1,168,705 → 145 / 1,169,521 |
| high/key-east | 138 / 1,001,376 → 142 / 1,003,058 | +2.90% | +0.17% | 189 / 1,199,378 → 189 / 1,198,646 |
| high/bridge | 120 / 711,741 → 120 / 712,137 | +0.00% | +0.06% | 161 / 939,645 → 161 / 940,089 |
| high/marsh | 71 / 730,062 → 71 / 730,410 | +0.00% | +0.05% | 124 / 1,114,231 → 124 / 1,114,627 |

Full views met both ±1% limits in 9/16 comparisons. All full-view triangle counts fell within ±0.18%. High key-east had the largest call increase at 2.90%.

Isolated world views met both limits in 16/16 comparisons.

## Open questions

- The full-scene call-count differences beyond ±1% remain open.
- The spoonbill takeoff assertion failed in the final-build run. Final repeat 48/49, baseline 49/49.

## For the dispatcher

- The shared traversal planner in src/player/vault.js owns the mantle approach and vault path checks. Its approach guard is the change outside the world-file list.
- The review and its images are under docs/archive/reviews on this branch.
- All five findings have fixes. Full-scene draw counts did not meet the strict ±1% gate in seven comparisons.
- parktest still needs resolution for the spoonbill takeoff assertion.
- The approval request for deleting the local verification artifacts failed. The untracked t062-verify directory, t062-before.json and node-compile-cache are disposable outputs from this run.
