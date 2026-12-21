# T-100 Browser test consolidation

`agent/codex/T-100-test-consolidation` · Codex

## Changes

- Consolidated 66 browser regression files into 32. The separate fixed-camera profiler makes 33 browser-capable files. The nine Node files still run individually under Node.
- Moved scenarios into named area cases. The default entry point runs every case in sequence, and `--case` selects one fixture with its original options. Each case retains its own browser state.
- Moved the Lantern lift, Palisade hillclimb and wildlife, Sawgrass album and water, and tank checks out of the R-004 bag. Moved the Solano and Sawgrass probes into their waterfront and park suites.
- Updated `tests/README.md` with the surviving entry points, case names and milestone sequence. Added purpose headers to the combined suites and Node checks.

## Assertion inventory

Counts are static sites. An explicit Python assertion, Python or embedded JavaScript result check, or Node assertion call counts once. Loops and fixture tables can produce many runtime checks from one site. Checks passed through a reporting helper count at their source. The memory and fixed-view limit predicates are included in their original files.

The inventory contains **2,029 → 2,025** sites. Three duplicate call sites were removed and one page-error site moved to the shared runner. The mapping lists each original file.

| Original file | Resulting file and case | Before | Sites carried |
| --- | --- | ---: | ---: |
| `addressbounds.mjs` | `addressbounds.mjs` | 6 | 6 |
| `addressdata.mjs` | `addressdata.mjs` | 44 | 44 |
| `addresswalk.py` | `wheretest.py` `walk` | 11 | 11 |
| `backrowtest.py` | `backrowtest.py` `back-row` | 16 | 16 |
| `beach.py` | `beach.py` | 10 | 10 |
| `bigmaptest.py` | `bigmaptest.py` `atlas` | 43 | 43 |
| `boardtool.mjs` | `boardtool.mjs` | 54 | 54 |
| `boatlights.py` | `waterfronttest.py` `boat-lights` | 8 | 8 |
| `bootprog.py` | `bootprog.py` `progressive` | 14 | 14 |
| `boottimes.py` | `bootprog.py` `timings` | 0 | 0 |
| `bridgetest.py` | `halcyontest.py` span. The two initial placement checks are duplicates of `halcyontest.py` waterfront. | 19 | 17 |
| `caketest.py` | `caketest.py` | 26 | 26 |
| `camfollow.py` | `vaulttest.py` `camera` | 19 | 19 |
| `carflicker.py` | `herotest.py` `visibility` | 8 | 8 |
| `cheat.py` | `cheat.py` `console` | 26 | 26 |
| `cityweek.mjs` | `cityweek.mjs` | 54 | 54 |
| `common.py` | `common.py` | 1 | 1 |
| `couriertest.py` | `vaulttest.py` `courier` | 14 | 14 |
| `cruisetest.py` | `jettytest.py` `cruise` | 16 | 16 |
| `driverslots.py` | `routines.py` `drivers` | 16 | 16 |
| `halcyonmodels.mjs` | `halcyonmodels.mjs` | 61 | 61 |
| `halcyonplan.mjs` | `halcyonplan.mjs` | 68 | 68 |
| `halcyontest.py` | `halcyontest.py` `waterfront` | 41 | 41 |
| `heroalloc.py` | `herotest.py` `allocation` | 17 | 17 |
| `herotest.py` | `herotest.py` `hero-models` | 66 | 66 |
| `i18ntest.py` | `i18ntest.py` | 66 | 66 |
| `jettytest.py` | `jettytest.py` `water-entry` | 25 | 25 |
| `lagoontest.py` | `parktest.py` `lagoon` | 27 | 27 |
| `lanternmodels.py` | `lanternmodels.py` | 9 | 9 |
| `lanterntest.py` | `lanterntest.py` `crossings` | 41 | 41 |
| `lifeboats.py` | `lifeclock.py` `boats` | 17 | 17 |
| `lifeclock.py` | `lifeclock.py` `clock` | 17 | 17 |
| `lifelines.mjs` | `lifelines.mjs` | 31 | 31 |
| `liferooms.py` | `liferooms.py` `visits` | 30 | 30 |
| `lifewalk.py` | `liferooms.py` `thursday` | 39 | 39 |
| `lifeweek.py` | `lifeclock.py` `week` | 25 | 25 |
| `marigold.py` | `lanterntest.py` `keeper-log` | 20 | 20 |
| `memtest.py` | `memtest.py` | 23 | 23 |
| `midspan.py` | `halcyontest.py` `act-two` | 6 | 6 |
| `navtest.py` | `bigmaptest.py` `gps` | 13 | 13 |
| `neonyard.py` | `neonyard.py` | 28 | 28 |
| `oldtownfix.py` | `backrowtest.py` `streets` | 15 | 15 |
| `palisadefauna.py` | `palisadeplay.py` `fauna` | 11 | 11 |
| `palisadejobs.py` | `palisadeplay.py` `jobs` | 31 | 31 |
| `palisadeplay.py` | `palisadeplay.py` `activities` | 19 | 19 |
| `palisadetest.py` | `palisadetest.py` `terrain` | 30 | 30 |
| `parktest.py` | `parktest.py` `park` | 51 | 51 |
| `popin.py` | `halcyontest.py` `transitions` | 3 | 3 |
| `postviews.py` | `shadowviews.py` `bloom` | 12 | 12 |
| `propstest.py` | `propstest.py` `props` | 29 | 29 |
| `r004fixes.py` | `lanterntest.py` crossing-regressions (5), `parktest.py` slalom-camera, lagoon-weather and album-and-leap (14), `palisadetest.py` dressing-exclusions (1), `palisadeplay.py` trial-approach and wildlife-lens (4), `cheat.py` tank-collision (2) | 26 | 26 |
| `README.md` | `README.md` | 0 | 0 |
| `regiontest.py` | `wheretest.py` `regions` | 11 | 11 |
| `routines.py` | `routines.py` `crowds` | 30 | 30 |
| `savetest.py` | `savetest.py` | 51 | 51 |
| `scaletest.py` | `propstest.py` `dimensions` | 11 | 11 |
| `services.py` | `routines.py` `services` | 11 | 11 |
| `shadowviews.py` | `shadowviews.py` `shadows` | 10 | 10 |
| `shopsigns.py` | `shopsigns.py` `shops` | 17 | 17 |
| `signstest.py` | `shopsigns.py` `placement` | 16 | 16 |
| `smoke.py` | `smoke.py` | 19 | 19 |
| `solanofix.py` | `waterfronttest.py` solano-waterfront (2) and `parktest.py` sawgrass-fixtures (3). Placement is a duplicate of `parktest.py` park. Page errors use `smoke.run` in both cases. | 7 | 5 |
| `solidpairs.py` | `herotest.py` `collision` | 1 | 1 |
| `tidewellboats.py` | `tidewelltest.py` `boat-loops` | 2 | 2 |
| `tidewellfauna.mjs` | `tidewellfauna.mjs` | 73 | 73 |
| `tidewellfauna.py` | `tidewellfauna.py` | 41 | 41 |
| `tidewellframe.mjs` | `tidewellframe.mjs` | 31 | 31 |
| `tidewellmodels.py` | `tidewellmodels.py` | 39 | 39 |
| `tidewellplay.py` | `tidewellplay.py` `town` | 22 | 22 |
| `tidewellstory.py` | `tidewellplay.py` `story` | 37 | 37 |
| `tidewelltest.py` | `tidewelltest.py` `landings` | 23 | 23 |
| `unstuck.py` | `palisadetest.py` `recovery` | 11 | 11 |
| `vaulttest.py` | `vaulttest.py` `vaults` | 145 | 145 |
| `viewperf.py` | `viewperf.py` | 7 | 7 |
| `waterfronttest.py` | `waterfronttest.py` `shoreline` | 63 | 63 |
| `wayfindingmodels.py` | `shopsigns.py` `models` | 17 | 17 |
| `wheretest.py` | `wheretest.py` `resolver` | 17 | 17 |
| `zonehud.py` | `wheretest.py` `hud` | 15 | 15 |

The bridge duplicates queried `footprints().bad` and `propsOnRoad()` after the full build. The waterfront case queries those same layout inventories at its start. The old Solano placement array compared the same five inventories plus `parkCheck()` that the park case checks individually. The park case covers all six conditions. The Solano and Sawgrass cases still check their own browser errors through the runner.

## Verification

Built once with `npm run build` in an isolated copy inside the worktree. The build generated the English index and refreshed music credits in that copy. The working distribution was 3,702,230 bytes before and after, a patch delta of 0 bytes. Building the current sources in the copy produced 3,696,390 bytes.

The default browser commands ran sequentially with the specified Chrome and SwiftShader, except the existing hardware timing case. Node commands used one process per `.mjs` file, as the Build workflow does. The table counts exported PASS and FAIL lines for browser cases and reported Node test results. Some checks signal failures with exceptions or print a summary only. File outcomes come from exit status.

| Resulting file | Static sites | File outcome | Reported checks passed / failed |
| --- | ---: | --- | ---: |
| `addressbounds.mjs` | 6 | Pass | 8 / 0 |
| `addressdata.mjs` | 44 | Pass | 8 / 0 |
| `backrowtest.py` | 31 | Pass on confirming run | 62 / 1 → 35 / 0 on confirmation |
| `beach.py` | 10 | Pass | 35 / 0 |
| `bigmaptest.py` | 56 | Pass | 71 / 0 |
| `boardtool.mjs` | 54 | Pass on confirming run | 15 / 1 → 16 / 0 on confirmation |
| `bootprog.py` | 14 | Pass | — |
| `caketest.py` | 26 | Pass on confirming run | 38 / 0 → 48 / 0 on confirmation |
| `cheat.py` | 28 | Pass | 88 / 0 |
| `cityweek.mjs` | 54 | Pass | 7 / 0 |
| `common.py` | 1 | Support file | — |
| `halcyonmodels.mjs` | 61 | Pass | 3 / 0 |
| `halcyonplan.mjs` | 68 | Pass | 7 / 0 |
| `halcyontest.py` | 67 | Pass | 129 / 0 |
| `herotest.py` | 92 | Pass on confirming run | 174 / 0 → — on confirmation |
| `i18ntest.py` | 66 | Pass | 72 / 0 |
| `jettytest.py` | 41 | Pass | 46 / 0 |
| `lanternmodels.py` | 9 | Pass | 12 / 0 |
| `lanterntest.py` | 66 | Pass | 102 / 0 |
| `lifeclock.py` | 59 | Pass | 105 / 0 |
| `lifelines.mjs` | 31 | Pass | 5 / 0 |
| `liferooms.py` | 69 | Pass on confirming run | 411 / 5 → 416 / 0 on confirmation |
| `memtest.py` | 23 | Pass | 1 / 0 |
| `neonyard.py` | 28 | Pass | 32 / 0 |
| `palisadeplay.py` | 65 | Pass | 148 / 0 |
| `palisadetest.py` | 42 | Pass | 48 / 0 |
| `parktest.py` | 95 | Pass | 136 / 0 |
| `propstest.py` | 40 | Pass | 55 / 0 |
| `README.md` | 0 | Support file | — |
| `routines.py` | 57 | Pass on confirming run | 57 / 1 → 27 / 0 on confirmation |
| `savetest.py` | 51 | Pass | 69 / 0 |
| `shadowviews.py` | 22 | Fail | 78 / 1 |
| `shopsigns.py` | 50 | Pass | 80 / 0 |
| `smoke.py` | 19 | Pass | — |
| `tidewellfauna.mjs` | 73 | Pass | 14 / 0 |
| `tidewellfauna.py` | 41 | Pass | 78 / 0 |
| `tidewellframe.mjs` | 31 | Pass | 3 / 0 |
| `tidewellmodels.py` | 39 | Pass | 74 / 0 |
| `tidewellplay.py` | 59 | Pass | 114 / 0 |
| `tidewelltest.py` | 25 | Pass | 65 / 0 |
| `vaulttest.py` | 178 | Pass | 122 / 0 |
| `viewperf.py` | 7 | Profiling only | — |
| `waterfronttest.py` | 73 | Pass on confirming run | 140 / 1 → 3 / 0 on confirmation |
| `wheretest.py` | 54 | Pass | 379 / 0 |

Browser files: **31 passed, 1 failed, 0 unverified**.

Node files: **9 passed, 0 failed, 0 unverified**.

The first browser sweep returned 25 passes and seven failures at file level, including the separate smoke run. Six corrected files passed confirmation. The confirming commands selected `backrowtest --case streets`, `herotest --case allocation`, `routines --case services` and `waterfronttest --case solano-waterfront`, and ran `caketest` and `liferooms` in full because their fixes affect the default scenarios.

The initial Node sweep returned eight passes and one failure. The isolated run was missing the current board snapshots for the last `boardtool.mjs` case. The confirming run used copies of those three inputs and passed all 16 cases. The board tool’s test code changed only in its header.

Fixture repairs kept the original gameplay checks.

- The Old Town seawall sample at z=16 now falls inside the Halcyon fill. The replacement at z=4 samples the exposed wall with the original speed, sink, bail and drift limits. Halcyon also shortened Solano’s exposed wall, moving its surveyed lamp from z=-53.15 to z=-51.25. The Solano halo check uses the northern channel marker pair at z=-5 on the rebuilt shore.
- The cake delivery fixture stops the car, taps the localized exit button and advances the delivery check in a single browser task. It still checks the cutscene, rendered postcard, localized grade, cash and saved state.
- The hero allocation fixture renders the fleet in its own scene with the production fallback callback. Both render paths must submit one fleet draw when cars are visible, zero when none are visible, and match the per-model triangle and cockpit checks.
- The daytime bus fixture stages the passenger to the side of the exit path. The taxi service fixture selects an eligible pedestrian near the rear door. The original boarding and rider identity checks remain in use.

The High cold-start comparison in `shadowviews.py --case shadows` failed. The High cold start used 6,553,564 bytes for proxies, while the Low-to-High build used 6,550,372 bytes. The observed increase was 3,192 bytes. The existing condition expects 1,536 bytes for the 24 extra palm matrices. The same run passed 13 other shadow checks and all 65 bloom checks.

Static validation compiled every Python test, checked purpose headers, compared embedded fixture scripts and check sites to the originals, and passed `git diff --check`.

No runtime geometry or rendering changed. Low and High draw calls and triangles have a 0% change from this patch. No separate view benchmark was run.

## For the dispatcher

- The High cold-start proxy byte comparison is open. The consolidated suite retains that assertion and its original threshold.
- The root `README.md`, `docs/guide/building-and-testing.md` and `docs/collab/DISPATCHER.md` still refer to retired filenames. The maintained command list is in `tests/README.md`. The old camera command now runs as `python tests/vaulttest.py --case camera --logic`, and the span case runs as `python tests/halcyontest.py --case span`.
- The handoff is the only delivered file outside `tests/`. Verification used locally installed dependencies and Chrome.
