# T-108 Far detail streams and terrain buffers

Codex · `agent/codex/T-108-far-streams` · base `7819b6b`

## Changes

- `src/world/detail.js` keeps attribute layouts and counts on queued batches and allocates final typed arrays when each merge starts. Both urban builders use the existing shared plan. Nearby saves still select and complete their preload jobs before the title draw. The renderer still compiles staged layouts and warms completed buffers before attachment.
- `src/world/park.js` passes the four existing hummock coordinates and radii directly to the signed-distance function in the terrain grid loop.
- `src/world/parkWorld.js` reuses one 32-row pixel buffer for Sawgrass and defers allocation for its queued structure and emissive meshes.
- `src/world/palisadeWorld.js` reuses one 32-row pixel buffer and a rolling row buffer for the padded height samples. High still rounds those samples to Float32 before computing slopes. Its queued structure and emissive meshes also allocate at merge start.
- `docs/collab/handoffs/T-108-img/contact.png` shows High Sawgrass and Palisade from fixed daylight cameras on the local RTX 3060 with ANGLE D3D11. Before is on the left.
- At the default title the detached Key, Sawgrass and Palisade layouts account for 22,802,304 B, 7,306,848 B and 7,993,728 B of unallocated Float32 streams. This totals 36.34 MiB of stream capacity. T-107 already released most of that capacity after the initial allocation.
- On High, the two `ImageData` scratch buffers shrink from 3,242,400 B to 123,520 B for Sawgrass and from 2,402,304 B to 104,448 B for Palisade. Palisade's padded heights shrink from 2,439,696 B to 23,016 B. These are buffer sizes. The T-105 cumulative allocation profile measures a different quantity.

## Visuals and build

- Both High diffuse textures matched SHA-256 over decoded RGBA pixels. Sawgrass is 965 × 840 and Palisade is 816 × 736. The Sawgrass frame was pixel-identical. The Palisade frame differed at one of 518,400 pixels by one green-channel level. [Four-tile GPU comparison](T-108-img/contact.png)
- Offline `npm.cmd run build` passed for the base and the change using installed dependencies. Matched builds grew from 3,695,861 B to 3,696,390 B (+529 B). The worktree HTML and README were restored from their pre-build snapshots.

## TW19 memory checkpoints

High reached **519.34 MiB** during the first return circuit. That is 7.34 MiB over the 512 MiB budget and 22.34 MiB above the 497 MiB target. The High title measured 489.23 MiB, leaving 22.77 MiB. T-107 reported 499.71 MiB at the High title and 511.19 MiB through the second return. These runs were taken separately and working sets vary with collection, process scheduling and system load. [T-107 measurements](T-107-canvas-lifetimes.md)

Renderer working set in MiB, measured / remaining to 512. Peaks are cumulative from renderer process creation. Working set includes shared resident pages and excludes the separate GPU process. Lap samples follow the collections already in memtest.

| Checkpoint | Low current / left | High current / left | Low peak / left | High peak / left |
|---|---:|---:|---:|---:|
| Title | 443.72 / +68.28 | 469.52 / +42.48 | 446.32 / +65.68 | 489.23 / +22.77 |
| After 14 camera views | 351.55 / +160.45 | 454.43 / +57.57 | 472.02 / +39.98 | 503.68 / +8.32 |
| First return | 308.68 / +203.32 | 335.86 / +176.14 | 482.39 / +29.61 | 519.34 / −7.34 |
| Second return | 308.66 / +203.34 | 339.53 / +172.47 | 482.39 / +29.61 | 519.34 / −7.34 |

Six of eight cumulative checkpoints stayed within 512 MiB. One of four High checkpoints left at least 15 MiB. Low / High peak private commit through the second return was 404.03 / 431.58 MiB. Title / full-world times were 3,558 / 7,282 ms Low and 3,619 / 8,661 ms High.

| Retention after collection, B | Full world | First return | Second return | Growth | Backing growth |
|---|---:|---:|---:|---:|---:|
| Low | 127,264,805 | 103,258,679 | 103,623,950 | +365,271 | +51 |
| High | 136,326,185 | 108,019,057 | 108,341,321 | +322,264 | +56 |

## Tests and render cost

- `memtest.py` passed 2/2 tiers including first-frame completeness, return geometry, rebind, quality switches and context restore. Ran the stock test with in-memory TW19 instrumentation and no added GC. Used local Chrome 159.0.8154.110, SwiftShader, precise memory, 960 × 540, seed 42, and fresh Low and High pages in one browser. Queried the active renderer process with browser CDP and Windows process counters at the four checkpoints.
- All 28 camera/tier pairs matched the calls and triangles recorded in T-107, a 0% change for both metrics in every sampled view. The changes preserve topology and the submitted batches. No geometry or models were added. [T-107 camera counts](T-107-canvas-lifetimes.md)
- `popin.py` passed 14/14 turns and both tier checks for the causeway mesh (14,764 solid, 1,076 emissive and 2 sign triangles per tier). There were zero unexpected toggles or page errors.
- `smoke.py` passed 23/23, with all five placement checks empty and no page errors. The three suites ran once each, in sequence. The TW19 table came from the memtest run.

## For the dispatcher

- The desktop High peak still misses the margin target. The increase past 512 MiB occurred between the camera tour and the first return checkpoint. This run samples the renderer working set and leaves the floor phone's tab footprint and arrival times unverified.
- A separate nearby-save run and a new allocation profile were outside this verification. The nearby-save selector and shader warm-up path are unchanged. The boot allocation traffic reported in T-105 was sampled cumulatively, so it cannot be subtracted from the TW19 working set.
- Persistent changes are the four claimed source files, this handoff, and the requested contact sheet. The build temporarily wrote the HTML, README and ignored English index. The HTML and README hashes matched their pre-build snapshots after restoration. The generated index and local capture files were removed. No dependencies or network tests were needed.
