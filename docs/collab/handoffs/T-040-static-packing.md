# T-040 Static vertex streams and CPU release

Codex · agent/codex/T-040-static-packing · review

## What changed

- `src/world/staticPack.js` packs the six non-instanced static shadow batches (town, causeway, Solano, park, tunnels and headland). Positions stay Float32 XYZ. Normals use signed normalized bytes and linear RGB uses unsigned normalized bytes, each with a four-byte stride. RGB stays three components so shared materials keep the same shader. Out-of-range streams stay float. The pass skips moving, skinned, morph, batched and instanced meshes.
- `src/app/renderer.js` runs the pass at scene tagging and at the end of deferred construction. It reserves the smaller GPU streams behind the title and waits for the final 64 KiB update before dropping the CPU upload array. Context restoration reconstructs streams before drawing. No builder hooks.
- `tests/memtest.py` adds the missing per-stream lifetime, recovery and pixel comparison checks. It reuses the standard viewperf cameras, checks exact static draw lists, measures full frames and compares RGB pixels at fixed simulation steps.
- `docs/collab/handoffs/T-040-static-packing.md` records the measurements and limitations.

Positions, indices, bounds and extra attributes including `aWin` remain available. Shadow tiles share the original positions. The frontage survey in `tests/scaletest.py` reads raw XYZ normals, so the two urban batches keep those float arrays. Other released streams have a compact recovery copy with RGB or XYZ plus an eight-bit run length. Picking can decode on demand. A decoded stream stays resident until its next upload. The measured full tour released all 12,963,648 packed normal and colour bytes, retaining 446,772 bytes of runs plus the two survey arrays already counted by `debug.mem()`.

## Measurements

Local Chrome with SwiftShader at 960 × 540, seed 42. Each comparison used a fresh page per tier and build, paused simulation during loading, then the same 12 views. The queue continued to build while simulation was paused. Times are navigation-relative ends of `debug.bootTimes()` spans in ms. One sample per build and tier, including driver and GC noise.

| Tier | Title ready | World fully built | Cold geometry B | After tour geometry B |
| --- | ---: | ---: | ---: | ---: |
| Low | 3,503 → 2,951 | 6,420 → 6,497 | 54,588,764 → 45,851,588 | 100,461,908 → 75,818,180 |
| High | 3,286 → 3,325 | 8,343 → 8,564 | 58,342,340 → 49,605,164 | 108,048,572 → 83,404,844 |

| Tier | Cold heap used B | After tour heap used B | Cold textures B | After tour textures B |
| --- | ---: | ---: | ---: | ---: |
| Low | 236,151,426 → 252,932,738 | 169,056,934 → 127,094,227 | 24,364,213 unchanged | 37,075,877 unchanged |
| High | 246,238,784 → 254,719,125 | 169,945,815 → 135,443,679 | 45,794,485 unchanged | 72,569,237 unchanged |

- `debug.mem()` inventories attached attribute buffers. It excludes detached districts, recovery runs and driver storage. Including the runs (73,780 B cold, 446,772 B after the tour), the attached geometry saving was 8,663,396 B cold and 24,196,956 B after the tour on both tiers. Cold heap samples rose. Heap timing includes temporary allocations and is sensitive to collection.
- The six GPU layouts cover 1,620,456 vertices. The three base streams total 58,336,416 → 32,409,120 B by stride (36 → 20 B, −44.4%). This excludes unchanged extra attributes and indices.
- Fresh local build 3,591,488 → 3,599,729 B (+8,241 B). The tracked HTML differed from a clean baseline build. Both the tracked HTML and README were restored byte for byte.

## Camera comparison

One sampled frame per view after two warmups and one settling frame. Each pair shows calls / triangles. MAE is mean absolute RGB channel difference on a 0–255 scale. The pixel check allows MAE below 1 and less than 0.5% of pixels with any channel changing by more than 8. These are test tolerances chosen for the byte quantization.

All 24 full-frame counts were identical before and after (0% growth in either metric, below the +10% limit). The static draw lists matched. Quantization did change pixel values. The largest fraction over 8 was 0.0044% on High at bridge.

| View | Low before = after | Low MAE | High before = after | High MAE |
| --- | ---: | ---: | ---: | ---: |
| lagoon | 73 / 647567 | 0.0001 | 85 / 702428 | 0.0001 |
| driftwood | 59 / 606222 | 0.0000 | 67 / 654303 | 0.0000 |
| cove | 58 / 435882 | 0.0059 | 72 / 496289 | 0.0055 |
| marsh | 78 / 664958 | 0.0019 | 96 / 800448 | 0.0028 |
| hill | 64 / 469024 | 0.0065 | 82 / 585431 | 0.0159 |
| street | 80 / 657876 | 0.0357 | 109 / 755841 | 0.0352 |
| bridge | 105 / 548276 | 0.1859 | 119 / 626181 | 0.2119 |
| rain | 85 / 659856 | 0.0103 | 128 / 789156 | 0.0241 |
| quiet | 82 / 658272 | 0.0061 | 114 / 766492 | 0.0155 |
| key-east | 113 / 907260 | 0.2685 | 141 / 1022075 | 0.1607 |
| crown | 106 / 888478 | 0.2601 | 120 / 964105 | 0.2825 |
| west-wall | 110 / 873886 | 0.1125 | 134 / 943893 | 0.0719 |

## How to check

- `npm run build` passed. Keep a local copy of a pre-change build to pass to the optional baseline argument.
- `python tests/memtest.py --baseline dist/T040-before.html` with Pillow for the comparison. The first run flagged 12 of 24 views for differences in live scene counts. Buffer UUIDs advance the random sequence. The test now starts the tour with a fresh seed independent of registration, gates the static lists exactly and uses the viewperf budget for live totals. The confirming run passed 24/24 with exact live totals too. Both Low and High passed stream, quality and context restore checks. Each had 336 tiles sharing position buffers after switching up. Following the first restored draw 9,853,632 bytes had been released again. Off-camera meshes await their next upload.
- `python tests/smoke.py` passed 23/23 including all five placement checks.
- `python tests/viewperf.py --warmup 4 --frames 3 --seed 42` completed 12 views per tier, exit 0, placement OK on both. No standalone baseline flag. The standard tour only waits for the full world when extra views are requested. Several short samples repeated the previous view during arrival holds (e.g. driftwood through hill, 58 / 606222 Low and 66 / 654303 High). Use the fully loaded paired samples above for the budget. Across this standalone run, median JS by view ranged from 4.7–5.5 ms Low and 4.8–8.2 ms High. Frame-gap p50 ranged from 6–309.1 ms and 6–775.9 ms respectively. The holds and software renderer make these timings unsuitable for device estimates.

## Open questions

Should the standard benchmark also wait for full attachment by default? The comparison here explicitly does so.

## Round 2 forced collection at the title

Ran `python tests/memtest.py --baseline dist/T040-round2-baseline.html --cold-gc` with local Chrome and SwiftShader. Rebuilt the pre-pack baseline using the branch's original renderer and built the current version with the packing pass. Each of the four fresh pages took one sample immediately before and one immediately after a single `gc()` call. Chrome ran with `--js-flags=--expose-gc` and `--enable-precise-memory-info`. Sampling ended at the title before starting the game or attaching deferred districts.

| Tier | Pre-pack before GC (B) | Packed before GC (B) | Pre-pack after GC (B) | Packed after GC (B) | After-GC change (B) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low | 220,658,422 | 245,961,595 | 161,705,333 | 153,121,235 | −8,584,098 |
| High | 248,368,760 | 244,701,426 | 166,018,150 | 157,443,888 | −8,574,262 |

The retained title heap fell by about 8.58 MB on both tiers. The uncollected Low sample rose by 25.30 MB and the High sample fell by 3.67 MB in this run. That variation and the after-GC drop point to collection timing as the cause of the earlier cold rise. The test does not identify which temporary objects contributed to the pre-GC sample.

Chrome's after-GC `Runtime.getHeapUsage` backing storage fell from 127,137,677 to 118,482,507 B on Low and from 130,644,802 to 121,989,632 B on High. V8's managed heap used about 71–81 KB more, which the backing-storage savings outweigh. These counters cover renderer memory and do not measure peak tab memory or driver allocations.

Both tiers passed the retained heap check. Kept the packing flow as measured. Deferred packing already yields between chunks and releases staging arrays at the existing upload boundaries. The full tour was not repeated for this measurement-only round.

## For the dispatcher

- No builder, board, log or other source changes outside the claim. The two generated files were restored and local comparison copies removed. No commit or publication.
- D-004 counted five batches. Solano is now included as a sixth with its separate window attribute intact. The budget concerns the three base streams. User-visible colour differences are bounded by the tested views only. Pixel identity was not achieved.
- No physical phone, peak tab memory or hardware GPU measurements. No other suites were run. The existing memory inventory omits recovery data, so use the adjusted figures above for retained geometry.
