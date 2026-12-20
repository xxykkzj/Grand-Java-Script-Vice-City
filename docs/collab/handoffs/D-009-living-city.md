# D-009 · A living city — handoff

Codex · `agent/codex/D-009-living-city` · review · local base `c2bc81a`

## Changes

- `docs/reviews/D-009-codex-living-city.md` proposes an opening shift on Back Avenue 2, three walk-in rooms, five services, a week of gatherings, caps and ten ordered board entries.
- `docs/collab/handoffs/D-009-living-city.md` records my checks and remaining decisions. No runtime changes.

## My checks

Built offline with existing dependencies using `npm run build` (Windows `npm.cmd`). I used the requested Chrome executable, SwiftShader, 960×540, DPR 1 and seed 9. `python tests/viewperf.py --seed 9 --warmup 10 --frames 20` completed 12 views × 2 tiers with no page errors. Both tiers returned six empty placement lists (footprints.bad, propsOnRoad, doorCheck, beachCheck, parkedCheck.bad and parkCheck).

For reproducibility, these are my stock-run medians in calls / triangles. Before and after are the **same build** because only Markdown changes. No independent performance delta is claimed. The short run sampled repeated frames on some jumps. Use the ready-world evidence below for planning.

| Camera | Low | High |
|---|---:|---:|
| lagoon | 79 / 625890 | 111 / 717354 |
| driftwood | 62 / 649266 | 70 / 697059 |
| cove | 61 / 516172 | 69 / 697059 |
| marsh | 61 / 516172 | 69 / 697059 |
| hill | 66 / 554792 | 86 / 671551 |
| street | 75 / 621382 | 103 / 713355 |
| bridge | 107 / 634281 | 121 / 711898 |
| rain | 79 / 623710 | 84 / 636727 |
| quiet | 77 / 621850 | 82 / 634513 |
| key-east | 107 / 867601 | 139 / 985164 |
| crown | 97 / 847662 | 111 / 922697 |
| west-wall | 108 / 839835 | 133 / 914628 |

## Readiness and timing

My first separate probe timed out waiting for full detail before Go. `progressive.pump()` waits for game start. I corrected the order and confirmed the doors and all six bus stops on both tiers. I repeated the measurements separately to avoid overlap with the timed-out probe.

In each fresh page I sampled `debug.mem()` at Go, clicked Go, called `common.wait_world` with simulation paused, then read memory, `debug.bootTimes()` and placement again. I resumed, used `viewperf.INIT` without a second click, and ran `SAMPLE` and `summarize` in the order below, rejecting any frame during arrival hold or before full build. Same seed and frame counts. No test source edits.

All 14 samples completed with zero page errors. Each tier returned six empty lists after full build. My navigation-to-title / full times were 4,312 / 9,070 ms Low and 5,022 / 11,853 ms High. These include a paused build after Go, with no travel involved.

| Camera | Low calls / tris | High calls / tris | JS ms L / H | Crowd ms L / H | Frame gap p50 / p95 ms L | Frame gap p50 / p95 ms H |
|---|---:|---:|---:|---:|---:|---:|
| street | 75 / 622012 | 106 / 717705 | 4.70 / 5.95 | .80 / .90 | 370 / 430 | 335 / 367 |
| rain | 79 / 623446 | 83 / 636825 | 4.60 / 5.20 | .60 / .85 | 379 / 406 | 345 / 436 |
| quiet | 77 / 621274 | 82 / 634629 | 4.10 / 4.45 | .60 / .55 | 297 / 297 | 342 / 358 |
| lagoon | 76 / 730184 | 89 / 784757 | 4.05 / 4.95 | .50 / .45 | 267 / 388 | 242 / 278 |
| cove | 59 / 515220 | 74 / 575713 | 4.25 / 4.80 | .60 / .50 | 206 / 218 | 194 / 230 |
| marsh | 75 / 662666 | 80 / 748838 | 4.70 / 4.85 | .50 / .50 | 270 / 279 | 267 / 303 |
| key-east | 105 / 866993 | 137 / 985416 | 4.35 / 5.20 | .50 / .60 | 357 / 388 | 321 / 333 |

Unique geometry / texture bytes after fill were 92,412,628 / 26,568,261 Low and 99,698,348 / 61,078,581 High. No nav grids warmed. These are snapshots. Boot endpoints use start plus duration, not the sum of nested phases. Software timing cannot establish A15 performance.

Six local document checks passed after correcting the checker's table row count. I checked restricted terms, provisional headings and table limits, links, all seven days, ten complete slices with disjoint files per wave and the closing handoff section.

## Open questions

Lead to confirm P1–P6, especially limiting closing hours to new shops, the three selected rooms and the shared 0.50 ms allowance. No owner decision blocks this design.

## For the dispatcher

- Only the review and this handoff appear in Git status. The build rewrote `README.md` and `dist/index.html` temporarily. Checkout needed a lock outside this tree, so I restored the original line endings locally and verified both pre-build SHA-256 hashes. Tracked HTML 3,299,225 B, local build 3,293,539 B (line endings), design growth **0 B**.
- Automatic approval for deleting generated caches failed. I kept them under the local `node_modules/.cache/` directory as `d009-npm/` and `node-compile-cache/`. No dependency changes.
- T-054 and Tidewell are absent from this checkout. Recheck the landed API, site anchors, road access and availability of shared files before scheduling. Keep the board and log with the dispatcher.
- No physical iPhone run, peak tab measurement or arrival benchmark. Verify on hardware with the implemented slices. No new behaviours, model tests or full gameplay regressions were in this design-only change. No other brief omissions.
