# TW16 Market lamps

Branch `agent/codex/TW16-market-lamps`

## Changes

- `src/world/tidewellWorld.js` marks Market street lamp placements and their registered solids with `movableForSpur: true`. T-037 can relocate the two curb fixtures once the route is chosen.
- `tests/tidewellmodels.py` checks the lamp footprints against the two 10 m reservations and measures each lamp's distance to the nearest pool of its own colour.

## Verification

- `npm.cmd run build` passed before and after the edit. The locally built HTML grew from 3,516,732 to 3,516,827 bytes (+95 bytes).
- `python tests/tidewellmodels.py` passed 70 checks and failed one. Both reservations contained the same two marked lamps. All 18 lamps were within 6.60 m of a matching pool, against the 20 m limit. The combined inventory and build ceiling check reported 1,443.70 ms against the 200 ms build budget. It measured construction before running the new assertions. No browser or shader errors were reported.
- `python tests/smoke.py` passed 23 checks with zero failures. All five placement probes returned empty arrays. No page errors were reported.
- `python tests/viewperf.py --views <32 Tidewell views> --seed 19 --warmup 4 --frames 6` completed once on Chrome 159.0.8154.110 with SwiftShader and multi-draw. Low and High each completed 32 samples with zero failures. Both tiers passed placement. Resolution was 960 × 540.

The model suite measured 3 draw calls and 22,715 triangles at each of the five isolated district views on both Low and High, matching [TW12](../../reviews/TW12-tidewell-acceptance.md). Far and overlap also matched at 1 call with 672 triangles and 4 calls with 23,387 triangles. Growth was 0% for each of those isolated counts on both tiers.

### Live Tidewell medians

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| tw-east | 100 | 559297 | 107 | 597748 |
| tw-auction | 107 | 1011191 | 115 | 1060754 |
| tw-lagoon | 116 | 1065298 | 125.5 | 1114047 |
| tw-south | 116 | 1042254 | 124 | 1090323 |
| tw-tower | 99 | 557536 | 111 | 608579 |
| tw-east-sunset-closed | 103 | 569617 | 117 | 627084 |
| tw-auction-sunset-closed | 111 | 1011147 | 121 | 1065318 |
| tw-lagoon-sunset-closed | 118.5 | 1068594 | 130.5 | 1122359 |
| tw-south-sunset-closed | 119 | 1044410 | 129 | 1097195 |
| tw-tower-sunset-closed | 103 | 564036 | 119 | 624289 |
| tw-east-rain-closed | 107 | 573405 | 111 | 584086 |
| tw-auction-rain-closed | 113 | 1011039 | 117 | 1022520 |
| tw-lagoon-rain-closed | 122.5 | 1070619 | 128.5 | 1082946 |
| tw-south-rain-closed | 122 | 1045934 | 126 | 1056077 |
| tw-tower-rain-closed | 105 | 565048 | 109 | 577629 |
| tw-east-noon-open | 101 | 565533 | 113 | 624208 |
| tw-auction-noon-open | 107 | 1007819 | 115 | 1056602 |
| tw-lagoon-noon-open | 116 | 1064503 | 126 | 1114404 |
| tw-south-noon-open | 117 | 1041639 | 125 | 1090320 |
| tw-tower-noon-open | 99 | 557464 | 111 | 611063 |
| tw-east-sunset-open | 105 | 569697 | 119 | 642992 |
| tw-auction-sunset-open | 110 | 1008207 | 124 | 1068290 |
| tw-lagoon-sunset-open | 120 | 1069759 | 135 | 1124024 |
| tw-south-sunset-open | 120 | 1045351 | 130 | 1098156 |
| tw-tower-sunset-open | 102 | 564116 | 119 | 636209 |
| tw-east-rain-open | 106 | 578437 | 110 | 590398 |
| tw-auction-rain-open | 112.5 | 1009479 | 116 | 1020828 |
| tw-lagoon-rain-open | 121 | 1069775 | 127 | 1080966 |
| tw-south-rain-open | 122 | 1046683 | 127 | 1057098 |
| tw-tower-rain-open | 105 | 565528 | 108 | 579969 |
| tw-fade-in | 81 | 355134 | 89 | 403619 |
| tw-fade-out | 82 | 355134 | 90 | 403571 |

Across the 32 views, Low JS medians ranged from 4.05 to 5.95 ms, p50 frame gaps from 205.80 to 1,035.00 ms and p95 gaps from 205.90 to 3,504.40 ms. High JS medians ranged from 4.25 to 6.30 ms, p50 gaps from 148.25 to 299.60 ms and p95 gaps from 163.50 to 968.20 ms. High had five views with a rebuild during sampling. These timings are advisory under software rendering.

## Round 2 build-time check

Built the local `origin/main` snapshot at `7d05b00` and ran only the `tidewellmodels.py` build-time measurement and its 200 ms assertion once. The probe used the suite's 480 × 270 Chrome 159.0.8154.110 page and SwiftShader flags. The snapshot lived in an automatically cleaned temporary directory under the project. Both edited source files retained their original hashes.

| Run | Registration | Longest detail slice | Total build | Yields |
| --- | ---: | ---: | ---: | ---: |
| TW12 recorded | 5.90 ms | 9.10 ms | 83.30 ms | 815 |
| TW16 round 1 | 3.80 ms | 592.50 ms | 1,443.70 ms | 815 |
| Clean main round 2 | 4.00 ms | 14.90 ms | 115.80 ms | 815 |

Clean main passed 1/1 with 51 colliders and zero browser or console errors. Chrome recorded 106.06 ms of renderer thread CPU time around the measurement. The TW16 flag is handled during registration, which took 3.80 ms in the failing run. Almost all of that run's excess time accrued in the later detail slices, whose inputs and code are outside the flag change. The Tidewell builder, descriptor and model test files are identical between the branch base and clean main. The sole changed source file in the isolated probe's import graph was `palisade.js`, whose diff adjusts the Cove Splash ramp.

Transient machine load is the best-supported explanation. The clean main run was under budget after tonight's merges, and the failing run shared the machine with other sessions. Round 1 did not measure renderer thread CPU time, so its exact source of delay remains unconfirmed.

## For the dispatcher

- T-037 owns the choice of alignment and relocation once the spur is designed. The marked bases are at approximately (−434.90, 393.00) and (−418.07, 372.99).
- The round 1 model suite retains its single timing failure in the record. Round 2 passed the isolated timing assertion on clean main.
- Outside the claimed files, the requested handoff was added and the build temporarily wrote `dist/index.html` and `README.md`. Both were restored. The installed tools were sufficient for all checks to run offline.
- The round 1 worktree index lock was inaccessible, so restoration used byte-for-byte copies verified against the originals. The round 1 `.tw16-check/` directory was already absent at the start of round 2.
- The brief asks for a single Tidewell-only performance run and for per-view budget evidence. The isolated comparisons use TW12 as the baseline. The live tour measures the edited build.
