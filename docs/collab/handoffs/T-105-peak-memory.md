# T-105 Peak renderer memory

Codex · `agent/codex/T-105-peak-memory` · `d6dde17` · 2026-12-21

**Keep the release on hold.** Both tiers crossed 512 MiB on the second circuit, on the return from (−905, 336) to (−443, 410). High added 90.07 MiB of working set in that leg while JS heap usage fell by 0.57 MiB. Backing storage grew by 76.26 MiB. The largest returning batch is the town. Tidewell accounts for only 2.19 MiB of the 23.00 MiB decoded on this leg.

The High boot peak reached 497.25 MiB under sampling, below [TW19](TW19-release-headroom.md)'s 551.24. The largest JS allocation stacks occur early in terrain construction. The process reaches its maximum much later, during the first draw, with distant geometry already allocated and textures submitted. The two problems span construction, streaming and rendering. Step 1 only, as specified for a distributed fix. No runtime changes or claimed savings.

## One instrumented run

- Offline `npm.cmd run build` passed. The checkout was 3,691,096 B and the measured build 3,685,279 B (−5,817 B from checkout). Restored HTML and README matched their initial SHA-256 hashes. Only this handoff changes. Game content delta 0 B, draw and triangle deltas 0 on every Low and High view by construction. No new geometry or separate viewperf run.
- Ran `tests/memtest.py` once via Python `runpy` with in-memory Playwright hooks. Both tiers passed, including return geometry, registration, quality switches and context restore. Then `python tests/smoke.py` passed 23/23, all five placement checks empty and no page errors. No new test files.
- Chrome 159.0.8154.110 at `C:\Program Files\Google\Chrome\Application\chrome.exe`, SwiftShader, precise memory, 960 × 540, seed 42, local `?debug&perf`. One browser, separate Low then High pages. Used the existing `memtest.tour(..., packed=True)` for both the profile and checkpoint table. This revision iterates all 14 entries in `VIEWS`, including the two Halcyon views. TW19 labels the corresponding row “12 views”.
- Started CDP `HeapProfiler.startSampling` before navigation (64 KiB interval) and again before the second lap (32 KiB). Included allocations collected by minor and major GC. Stopped at title and after the second retention read. Mapped minified positions with an in-memory esbuild source map after matching the bundle text. JS estimates below are individual stack paths, including allocations that have already died. They exclude most external buffer payloads.
- Read `Runtime.getHeapUsage` at visits and Windows process counters for the active renderer (PID 14208 Low, 12844 High). Polled process peaks during boot and recorded `performance.memory` at boot marks. Counted decoded response bytes, ArrayBuffer slices, bitmap draws, canvas uploads and buffer submissions in page hooks. Checked sizes against cold batch layouts. These are overlapping measures. Submitted bytes, sampled allocation traffic and working set must not be summed.

## TW19 checkpoints

Renderer working set in MiB, measured / remaining to 512. Peaks are cumulative since process creation. Lap rows follow the test's own forced collection. No extra collections were requested. Shared pages count here, the separate GPU process does not.

| Checkpoint | Low current / left | High current / left | Low peak / left | High peak / left |
|---|---:|---:|---:|---:|
| Title | 482.16 / +29.84 | 484.50 / +27.50 | 483.05 / +28.95 | 497.25 / +14.75 |
| After camera tour | 356.34 / +155.66 | 420.70 / +91.30 | 483.05 / +28.95 | 497.25 / +14.75 |
| First return | 305.33 / +206.67 | 345.79 / +166.21 | 483.05 / +28.95 | 502.09 / +9.91 |
| Second return | 304.41 / +207.59 | 335.64 / +176.36 | **526.85 / −14.85** | **527.59 / −15.59** |

Peak private commit at title, tour, lap one and lap two was 434.89 / 434.89 / 434.89 / 448.31 MiB Low and 461.18 at all four High checkpoints. TW19's private commit overrun did not reproduce. GC timing, profiling overhead and machine load affect the comparison. Title / full world took 34,629 / 114,176 ms Low and 39,214 / 89,265 ms High at 100% system CPU through both waits. Both instrumented titles exceeded 8 s. The full-world clock includes the pause to retrieve the boot profile. These timings and desktop process counters cannot certify the phone budget.

| Retained after GC, bytes | Full | First return | Second return | Growth | Backing growth |
|---|---:|---:|---:|---:|---:|
| Low | 127,305,560 | 101,626,244 | 101,781,752 | +155,508 | +48 |
| High | 136,409,786 | 106,360,701 | 106,634,146 | +273,445 | +117 |

Both meet the 450,000 B combined and 32,768 B backing growth limits. The retention tests pass even when the transient peak fails.

## High boot

18,542 samples, estimated 1,182.73 MiB allocated over time. Largest individual paths in the sampled JS tree, with source locations relative to `src/` unless noted.

| MiB | Allocation path |
|---:|---|
| 113.26 | `world/districts.js:69–70` → `world/parkWorld.js:53–58 paintGround` → grid getter → `world/park.js:246 ensure`. The three persistent 371 × 323 grids at line 248 total only 1.03 MiB. Inspect the per-cell loop at 270–283, including spread arguments. |
| 41.13 | `world/districts.js:73–74` → `world/palisadeWorld.js:32 paintGround`, direct allocation. This function also builds an image and a padded height grid at 39–54. |
| 39.32 | `world/parkWorld.js:53 paintGround`, direct allocation outside the grid getter. |
| 20.05 and 14.56 | Two traversal depths under `main.js:454–468` → renderer compile → shader generation → `three.module.js:6191 replaceLightNums` → string replacement. |
| 18.50 | `main.js:238` → `game/parking.js:60,31,27` → candidate filter and obstacle scan. |
| 15.75 | Palisade ground painting → `world/palisade.js:241,186` terrain evaluation. |

**What overlaps the peak.** At the High city and Key merge marks the reported heap rose 55.0 → 82.8 and 130.8 → 151.6 MiB. `world/detail.js:69–80,143–148` reserves final float streams when queuing jobs (`city.js:388–392`, `keyCity.js:660–665`). At title the detached Key, park and Palisade groups still had 24.98, 8.90 and 8.83 MiB of attribute/index storage respectively, plus mapped images estimated at 13.25, 7.09 and 3.60 MiB RGBA. Counts deduplicate within each group. The scene-only `debug.mem()` at title reported 47.72 geometry and 43.67 texture MiB on High, 44.10 and 23.24 on Low.

High boot heap readings went from 232.1 MiB before `gpu.tagScene` to 174.4 after it, 182.0 after `reserveGroups`, 188.0 after compile and 193.4 after draw. The last large increase in the boot peak was observed at ~38.2 s, between compile completion at 37.59 s and draw completion at 38.87 s (`main.js:471`). The progressive pump requires `game.started` (`app/progressive.js:134`). Its later slices cannot cause this title peak.

`app/renderer.js:220–235` initializes maps and reserves buffers for staged groups before compile. Through title, canvas uploads were 59.40 MiB High versus 25.93 Low, while GL bufferData submissions were 56.34 versus 55.53 MiB. The staged static normal/color reservation is about 7.05 MiB at eight bytes per tagged vertex. The packer already drops the empty arrays after reservation. At the title checkpoint CDP showed 53.40 MiB used JS and 140.26 MiB backing on High versus 33.95 and 115.82 Low. The upload difference makes canvas lifetime a stronger High-specific lead than reducing the packing chunk. CDP heap sampling cannot establish how many driver or shared pages remained resident.

## Second return

| High visit | Working set MiB | CDP used MiB | Backing MiB |
|---|---:|---:|---:|
| West before retirement | 379.63 | 35.43 | 104.46 |
| West after retirement | 403.59 | 35.38 | 144.19 |
| (−905, 336) | 437.38 | 37.49 | 161.28 |
| (−443, 410) | 527.45 | 36.92 | 237.54 |
| (540, 170) | 388.09 | 36.99 | 111.75 |

Low rose from 447.53 MiB at (−905, 336) to a cumulative peak of 526.85 during the same leg, already down to 347.88 by the destination read. High stayed above the cap through (40, 405). The peak precedes the final quality change and context loss.

- **Geometry.** `world/districts.js:193,229–232` archives and restores batches. `world/staticPack.js:180–189` materializes a full response and slices each stream. Lap two produced **67.51 MiB decoded and 67.51 MiB sliced** per tier. One town return is 20.80 MiB across two batches (largest 18.17). Key is 17.96 (largest 16.00), Palisade 5.16, park 4.94, Lantern 4.54 and Tidewell 2.19 per return. At the critical leg, town and Tidewell together account for 23.00 MiB decoded plus 23.00 copied. District handles stay registered and Tidewell's single batch is restored without rerunning its detail generator.
- **Repacking.** The town layout alone contains 2,721,240 B packed color. Line 193 expands it to 8,163,720 B of floats. `districts.js:272` then calls `staticPack.js:92–124` to allocate and encode the packed streams again, including the normal backed by the frontage probe. Across lap two the layouts imply 9.20 MiB of packed inputs and 27.61 MiB of intermediate floats. At retirement lines 159–160 also restore a packed probe even though its array getter returns the original floats.
- **Textures.** `districts.js:204–211,234–244,273–280` encodes canvases, decodes bitmaps, draws them to new canvases and uploads them. The critical leg drew and submitted 14.25 MiB RGBA on High versus 4.31 Low. Across lap two bitmap draws alone totaled 45.34 MiB High and 23.31 Low. The bitmap is closed after drawing. Native canvas and upload residency is uncertain.
- **JS.** Lap two sampled 46.69 MiB High and 44.50 Low in total. Top High paths were shader light-count replacement under `app/renderer.js:128 draw` (6.34 MiB), `staticPack.js:170 waitFor` from texture and batch waits (4.28 and 2.88), then `vehicles/vehicles.js:797` (1.69). These allocations alone cannot explain the backing growth.

## For the dispatcher

1. Claim `src/world/staticPack.js` first for return buffers. Decode directly into independent final streams, preserve packed bytes through reconstruction and recreate recovery runs without float expansion. Skip the redundant probe restore on archive. Keep exact frontage normals, typed alignment, disposal, picking and context recovery. A shared view into the full response would pin unrelated streams. Measure peak savings independently of cumulative traffic.
2. After T-104, claim `src/world/districts.js` with `src/app/renderer.js` for canvas lifetimes. Bound in-flight archive/bitmap work and try deferring distant map initialization to the existing warm pass. Verify first-frame completeness and the 1 s arrival budget. Deferring an upload alone leaves the source canvas alive.
3. Claim `src/world/detail.js`, `src/app/renderer.js` and the affected city builders for delayed allocation of distant float streams. Preserve preload for nearby saves and shader warmup. Profile terrain loop temporaries separately in `src/world/park.js`, `src/world/parkWorld.js` and `src/world/palisadeWorld.js`. Their allocation volume does not establish title residency.
4. After fixes, verify how much native canvas, shader and buffer memory overlaps first draw on the floor device. No device trace here. Neither the original High boot overrun nor the original private commit peaks reproduced under sampling. Both lap-two working-set failures remain. No files outside the handoff retained changes. No dependency installation or network access needed.
