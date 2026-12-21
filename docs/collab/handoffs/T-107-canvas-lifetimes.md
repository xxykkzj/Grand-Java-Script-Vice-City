# T-107 Title and first-tour memory

Codex · `agent/codex/T-107-canvas-lifetimes` · base `92af446` · 2026-12-21

**Keep the release on hold.** The desktop TW19 memory table passed 8/8 checkpoints. Low peaked at 477.94 MiB during the camera tour. High reached 511.19 MiB on the second circuit, with just 0.81 MiB left. Six of 26 timed forced arrivals exceeded 1,000 ms on SwiftShader. The phone limits remain unverified.

## What changed

- `src/world/districts.js` serializes large, write-once district diffuse canvases to PNG once during registration, one at a time. Local image loads complete before the object URLs are revoked and the original canvas stores are cleared. A reusable native image supplies uploads and context recovery. The browser controls its decoded cache. Failed conversions retain the canvas. HUD sources including Palisade ground and live lamp uniforms are excluded. The active Key ground alone gets a readable canvas for the paving survey, released at retirement.
- In the same file, detached urban frontage and park and Palisade structure batches drop the empty float arrays after preload selection. Their detail generators restore the arrays before writing any vertices. This removes references to 22,802,304 + 5,840,208 + 7,346,160 B at the default title. These are logical sizes, not measured resident savings. Initial allocations still occur in the builders. Terrain generators close over their arrays, and registration, actors, bounds and picking need their live data. Kept those and the existing attachment order.
- The return queue compresses one fixed batch at a time and retains one compressed source per immutable mesh. Repeat retirements immediately dispose the rebuilt geometry. The input curtain allows more work on its held destination up to a 6 ms deadline between slices, stopping for asynchronous reads. Background slices keep the normal scheduler. A single operation can exceed either deadline.
- `src/app/renderer.js` records staged maps and geometry handles for shader warm-up. At the existing pre-attach warm step, it packs completed attributes and uploads each large stream once, then initializes maps. This removes the title's empty GPU uploads and subsequent 64 KiB rewrites. Initial driver calls are indivisible. The nearby-save selection and compile path are unchanged.
- `docs/collab/handoffs/T-107-canvas-lifetimes.md` records the measurements and remaining risks.

## TW19 checkpoints

Active renderer Windows working set in MiB, measured / remaining to 512. Peaks are cumulative since process creation. Lap reads follow memtest's collections.

| Checkpoint | Low current / left | High current / left | Low peak / left | High peak / left |
|---|---:|---:|---:|---:|
| Title | 449.67 / +62.33 | 480.88 / +31.12 | 451.37 / +60.63 | 499.71 / +12.29 |
| After camera tour | 346.95 / +165.05 | 397.35 / +114.65 | 477.94 / +34.06 | 499.71 / +12.29 |
| First return | 302.35 / +209.65 | 341.27 / +170.73 | 477.94 / +34.06 | 499.71 / +12.29 |
| Second return | 300.90 / +211.10 | 328.41 / +183.59 | **477.94 / +34.06** | **511.19 / +0.81** |

Compared with [T-106](T-106-return-buffers.md), Low / High title peaks fell 37.88 / 51.48 MiB and cumulative peaks fell 46.68 / 40.00 MiB. Peak private commit through the second return was 442.01 / 459.90 MiB. Working set includes shared resident pages and excludes the separate GPU process. Collection timing and system load vary between runs. This single measurement cannot guarantee repeatable headroom.

| Retained after collection, B | Full | First return | Second return | Growth | Backing growth |
|---|---:|---:|---:|---:|---:|
| Low | 127,256,198 | 103,278,470 | 103,633,433 | +354,963 | +51 |
| High | 136,343,674 | 108,092,569 | 108,442,193 | +349,624 | +56 |

The compressed cache trades steady storage for less repeated work. Second-return retention is about 1.85 / 1.98 MB above T-106. Both pass the 450,000 B growth and 32,768 B backing growth limits. Both tiers released 13,190,496 B of packed streams with 456,416 B of recovery runs after the camera tour.

## Verification

- Offline `npm.cmd run build` passed twice including the fix. Checkout 3,699,984 B → final build 3,695,575 B (−4,409 B). With line endings normalized to LF, 3,693,476 → 3,694,907 B (+1,431 B).
- Ran `tests/memtest.py` via Python runpy, with the table collected inside the same tour. Local Chrome, SwiftShader, Windows process counters for the active renderer from browser CDP process info (final PID 26332 / 15640), 960 × 540, precise memory, seed 42, all 14 current camera views, one browser with separate pages Low then High. No extra collections. The initial run passed Low and failed High with 561.14 MiB peak, +8,464,800 B retained and +8,064,956 B backing growth. Queuing fresh archives every lap left a variable amount of work pending. After source reuse and the held-work change, the single confirmation passed 2/2 including first-frame completeness, registration, rebind, quality switches and context recovery.
- Title / full world took 5,120 / 9,821 ms Low and 5,262 / 11,718 ms High. Both titles passed 8,000 ms. No initial holds were recorded through the camera tour. On forced returns, measured wall time from setting to clearing `game.arrivalHold` via an in-memory observer. This includes scheduling delays and excludes the subsequent curtain fade and presentation. The visit check separately verifies the first complete frame.

| Starting tier | First lap max ms | Second lap max ms | Post-lap switch sequence max ms | ≤1,000 ms |
|---|---:|---:|---:|---:|
| Low | 941 | 1,823 | 2,273 | 11/13 |
| High | 1,760 | 1,803 | 1,049 | 9/13 |

The three over-budget lap holds began at Palisade. The switch sequence also exceeded the limit on Key (2,273 / 1,035 ms) and Palisade (1,049 ms on the High-start page). No comparable forced-hold baseline is reported in [TW19](TW19-release-headroom.md).

- `python tests/popin.py` passed 14/14 turns and both handover checks. No unexpected toggles. Causeway triangles remained 14,764 / 1,076 / 2 on each tier. `python tests/smoke.py` passed 23/23, all five placement checks clean and no page errors. Ran serially, once each.
- No geometry or models added. Expected change from T-106 is +0 calls and +0 triangles per view on Low and High by construction. The two T-107 memtest runs produced identical calls / triangles for every camera below (0% change). These are single frame readings, not matched T-106 medians. No separate viewperf suite.

| Camera | Low calls / triangles | High calls / triangles |
|---|---:|---:|
| Lagoon | 73 / 650571 | 85 / 679032 |
| Driftwood | 59 / 362364 | 67 / 384045 |
| Cove | 58 / 435942 | 72 / 469949 |
| Marsh | 78 / 668022 | 96 / 777112 |
| Hill | 64 / 469084 | 82 / 559091 |
| Street | 79 / 662312 | 110 / 749927 |
| Bridge | 104 / 561444 | 117 / 611668 |
| Rain | 85 / 664856 | 129 / 785960 |
| Quiet | 82 / 662936 | 115 / 758402 |
| Key east | 101 / 913464 | 130 / 1005868 |
| Crown | 95 / 894794 | 109 / 944320 |
| West wall | 107 / 888426 | 126 / 931037 |
| Halcyon north | 86 / 886880 | 113 / 958872 |
| Halcyon south | 92 / 893593 | 118 / 954926 |

## For the dispatcher

- Both desktop memory rows pass at lap two, with very little High margin. The forced-arrival time budget failed on both starting tiers. Check actual tab footprint including graphics, startup and arrival through first presentation on the floor phone. Profile the Palisade and Key holds to separate stream reads, shadow proxy work, uploads and frame scheduling. No physical phone or separate nearby-save run here. Keep the current preload guard.
- A future change in `detail.js` could avoid creating empty arrays at all and give each batch an explicit deferred allocation hook. The current solution relies on the listed builders writing through attribute handles. Recheck these assumptions if adding other static casters or mutable diffuse maps at registration.
- Only the two claimed source files and this handoff remain changed. The build temporarily wrote the HTML, README and ignored English index. Restored HTML and README from local copies and verified both pre-build SHA-256 hashes. Removed the generated index and local scratch files. No test additions, dependency installation, network verification, board or log changes.
