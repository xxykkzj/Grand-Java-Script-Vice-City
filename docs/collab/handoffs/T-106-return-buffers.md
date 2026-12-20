# T-106 District return buffers

Codex · `agent/codex/T-106-return-buffers` · base `2c7530c` · 2026-12-21

**Keep the release on hold.** The second circuit added no new renderer working-set peak on either tier. The cumulative peak already exceeded 512 MiB during the Low camera tour and by the High title checkpoint. Compared with [T-105](T-105-peak-memory.md), the lap-two checkpoint fell 2.23 MiB on Low and rose 23.60 MiB on High. The regression tests passed.

## Changes

- `src/world/staticPack.js` now reads deflate output into one final typed allocation per attribute and index. Byte copies can cross element and stream boundaries. An incomplete or overlong payload fails before geometry is published. No attribute holds the entire decoded batch.
- In the same file, archived signed and unsigned four-byte streams become the interleaved GPU buffers. The existing run encoder scans those bytes directly. Only frontage normals keep their exact float source and receive a new packed GPU copy. Retirement skips restoring that copy. Initial and returning attributes share upload, disposal and context recovery hooks. Picking still uses the same lazy accessors. Positions, indices, extra attributes and bounds keep their original types and layout.
- `docs/collab/handoffs/T-106-return-buffers.md` records this run.

## TW19 checkpoints

Active renderer working set in MiB, measured / remaining to 512. Each peak covers process creation through that row. The lap rows follow the test's existing collections.

| Checkpoint | Low current / left | High current / left | Low peak / left | High peak / left |
|---|---:|---:|---:|---:|
| Title | 488.97 / +23.03 | 539.70 / −27.70 | 489.25 / +22.75 | 551.19 / −39.19 |
| After camera tour | 360.37 / +151.63 | 416.52 / +95.48 | 524.62 / −12.62 | 551.19 / −39.19 |
| First return | 326.30 / +185.70 | 383.67 / +128.33 | 524.62 / −12.62 | 551.19 / −39.19 |
| Second return | 337.27 / +174.73 | 392.93 / +119.07 | **524.62 / −12.62** | **551.19 / −39.19** |

| Lap-two cumulative peak, MiB | Low | High |
|---|---:|---:|
| [TW19](TW19-release-headroom.md) | 601.04 | 641.73 |
| T-105 | 526.85 | 527.59 |
| T-106 | 524.62 | 551.19 |
| Change from TW19 | −76.42 | −90.54 |
| Change from T-105 | −2.23 | +23.60 |

Peak private commit at lap two was 455.16 / 500.72 MiB. The largest **sampled** lap-two working sets at visit boundaries were 466.98 / 498.35 MiB. The early peaks mask any shorter spikes below those high-water marks. Neither the interval maximum nor a phone pass can be inferred from these samples.

On the second west-to-town leg (−905, 336) → (−443, 410), Low read 337.70 → 390.51 MiB. High read 399.87 → 455.78 MiB, a 55.91 MiB rise versus 90.07 in T-105. High backing storage rose 53.25 MiB versus 76.26. Collection timing differed. The comparison spans separate runs and no CPU or heap sampling profiler ran here.

## Cumulative traffic per tier

Lap two returned 70,790,700 B (67.51 MiB) on each tier. Stream reads matched the returning batch layouts exactly, with 1,098 / 1,097 chunks up to 65,536 B. The decoder still copies those bytes into final storage. The following figures describe allocation traffic over the whole circuit and cannot be subtracted from a peak.

| Allocation, MiB | T-105 | T-106 |
|---|---:|---:|
| Full decoded response | 67.51 | 0 |
| Final streams | 67.51 sliced | 67.51 filled directly |
| Float expansion of packed inputs | 27.61 | 0 |
| Extra packed copies of those inputs | 9.20 | 0 |

The page recorded 0 B of ArrayBuffer slices during lap two. Float and repack figures derive from 9,650,208 B of packed payload in the layouts. The 14,455,296 B of exact frontage normals are separate and remain floats. Chunk buffers, compression, textures and GPU submissions are outside this accounting.

## Verification

- Offline `npm.cmd run build` passed. Checkout 3,695,049 B → build 3,689,575 B (−5,474 B). With CRLF normalized to LF the delta is +343 B (3,688,564 → 3,688,907). Restored README and HTML from local pre-build copies with matching SHA-256 hashes.
- Ran `tests/memtest.py` once via Python runpy with in-memory Playwright observations, then `tests/smoke.py` and `tests/popin.py` serially, once each. Chrome 159.0.8154.110, local file, SwiftShader. No test files changed.
- Memtest passed 2/2 tiers including first-frame completeness, eviction, rebind, quality changes and context recovery. Word hashes of all 12 district recovery arrays, including both exact probes, matched the initial inventory after each circuit on both tiers. Tour released 13,190,496 B with 456,416 B of runs on each tier. Title / full world took 3,484 / 7,205 ms Low and 4,158 / 9,670 ms High.
- Used the same memtest run for the table. One browser, Low then High, 960 × 540, seed 42, precise memory, all 14 current camera views. Selected the active renderer from CDP process info (PID 34456 / 14572) and read Windows process counters. Working set includes shared resident pages and excludes the separate GPU process. Recorded stream reads, slices and cold layouts without adding collections.
- Smoke passed 23/23 with five empty placement results and no page errors. Popin passed 14/14 turns, both handover checks and no unexpected toggles. Causeway triangles were 14,764 / 1,076 / 2 on both tiers. Geometry and draw submissions are unchanged by construction (+0 calls, +0 triangles per view on both tiers). No standalone viewperf run.

| Retained after collection, B | Full | Lap one | Lap two | Growth | Backing growth |
|---|---:|---:|---:|---:|---:|
| Low | 127,237,777 | 101,430,196 | 101,785,975 | +355,779 | −1 |
| High | 136,262,429 | 106,178,847 | 106,459,242 | +280,395 | −1 |

## For the dispatcher

- The 512 MiB gate still fails on both tiers before the first return. Next investigate the High title and Low pre-return peak independently of district returns. Can the boot and first-tour renderer allocations be profiled on the floor device? Device headroom and arrival timing remain unverified.
- No edits to `districts.js` or other shared sources. No T-104 call sites to reconcile. The only temporary changes were build outputs and local verification scratch files, all restored or removed. No installation or network access needed.
- Kept the 450,000 B retained and 32,768 B backing limits. One run with varying collection timing does not justify tightening them. No separate picking or scale suite was run under the brief's test limit. No other brief misses.
