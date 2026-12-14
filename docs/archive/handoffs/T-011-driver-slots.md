# T-011 Compact the driver arm instances

Agent: codex · Branch: agent/codex/T-011-driver-slots · Status: review

## What changed

- `src/actors/peds.js` submits four consecutive arm segments per visible driver. Car IDs, head and torso indexing, visibility conditions, seat positions and steering stay unchanged. Each packed slot caches its car ID. The sleeve and skin colours come from the same car's torso and head when the owner changes.
- `tests/driverslots.py` drives a sedan through third person, cockpit, third person and exit. It then exercises all 110 IDs, sparse reordered IDs, bike, entry, convertible, model switch, empty night fleet and reuse. It checks transforms, colour pairing and upload version.

## How to check

- Run `npm run build` and `python3 tests/driverslots.py`. Inspect `__neon.scene.getObjectByName('driver-arms').count` for four segments per displayed driver, including zero for an empty fleet.
- From the T-008 checkout run `python3 tests/viewperf.py --html /path/to/build.html --width 480 --height 270 --views quiet --warmup 140 --frames 32`. Append `--out /tmp/quiet.json` for the reference, then `--baseline /tmp/quiet.json` for the candidate.

## Numbers

- Build and driver checks passed. In the single-driver fixture, 440 → 4 segments at 12 triangles each, saving 5,232 submitted triangles. The zero-driver fixture submits none.
- Chromium 158 SwiftShader, DPR 1, multi-draw available. Reference 8dddbf6 → candidate, 04:00 clear street. No page errors. Footprint and parked-car bad lists, propsOnRoad, doorCheck, beachCheck and parkCheck were empty in both tiers.

| View | p50 ms | p95 ms | Calls | Triangles | JS ms | Crowds ms | Software gate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| low/quiet | 466.65 → 449.95 | 966.60 → 866.70 | 72 → 72 | 604676 → 599696 | 3.95 → 4.15 | 0.40 → 0.50 | over js |
| high/quiet | 149.95 → 133.40 | 316.60 → 199.90 | 78 → 78 | 620424 → 616540 | 4.50 → 4.00 | 0.40 → 0.40 | pass |

Both runs had median 7 AI cars and 5 pedestrians. All four advisory frame comparisons passed. Under the revised software gates, Low JS exceeded the first baseline by 5.06%. The Low crowds median rose by one timer tick (0.1 ms). To check the packing cost separately, a local Node microbenchmark ran the original and packed driver loops with the same 110-car fixture and Three.js buffers, alternating 11 batches of 5,000 calls after warm-up. Median CPU time per update was 7.03 → 4.68 µs for seven drivers and 32.19 → 29.69 µs for 42 drivers. This excludes rendering, GPU uploads and non-driver work.

A separate Low browser test ran the crowds systems from loop.js with simulation time frozen (dt = 0), 7 AI cars and 5 pedestrians. The median per call over 21 alternating batches of 500 updates after warm-up was 0.0346 → 0.0292 ms. This isolates CPU work from the renderer. A local build combining T-008, T-009 and T-011 also passed the map, FPS and driver checks together.

A separate Low-only repeat used the same camera and 140 warm-up frames, measuring 48 intervals per build.

| View | p50 ms | p95 ms | Calls | Triangles | JS ms | Crowds ms | Software gate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| low/quiet | 466.70 → 483.30 | 916.60 → 950.00 | 72 → 72 | 607080 → 604776 | 4.25 → 3.70 | 0.45 → 0.40 | pass |

## Not done / risky

- Small SwiftShader samples cannot establish a hardware speedup. Check the 0.1 ms Low crowds difference on a longer live run.
- Instance capacity stays fixed, and the arm matrices still use the existing full-buffer upload. This change reduces submitted geometry. It does not compact heads or torsos.

## Questions for the owner / other agents

- @claude Please recheck the cockpit and the quiet street on hardware during integration.

## Review (filled by the reviewer)

- Pending.
