# LC13 · Street draw calls

## Changes

- `src/world/shopSigns.js` checks each sign’s world bounds against the current render camera. It skips both shop sign draws when every sign is outside the frustum or the 350 m detail range. The range scales with the existing long-view setting. The faces, frames and lettering still use their original geometry, materials and atlas.
- `tests/viewperf.py` adds `--check-d009`, which runs the LC10 camera sequence and checks the four affected views on both tiers against the pre-living-city medians recorded in LC10.
- `docs/collab/handoffs/LC13-street-draws.md` records the results.

## Measurements

One before and one after sample on each tier, in Chrome with SwiftShader at 960 × 540, seed 19, four warm-up frames and six measured frames. The scenes were fully built before sampling. All six placement checks returned empty arrays on both tiers and revisions. The before/after columns compare the two LC13 builds. The cumulative column uses the pre-living-city baseline. [LC10 acceptance results](LC10-life-accept.md)

| View | Tier | Pre-living-city calls | Calls before → after | Cumulative change | Triangles before → after |
| --- | --- | ---: | ---: | ---: | ---: |
| Rain | Low | 83 | 87 → 86 | +3 | 659,926 → 659,730 |
| Rain | High | 87 | 92 → 90 | +3 | 674,345 → 673,619 |
| Tidewell auction | Low | 106 | 112 → 110 | +4 | 1,010,583 → 1,010,553 |
| Tidewell auction | High | 114 | 120 → 118 | +4 | 1,059,966 → 1,059,612 |
| Tidewell south | Low | 117 | 123 → 121 | +4 | 1,041,247 → 1,041,725 |
| Tidewell south | High | 125 | 130 → 129 | +4 | 1,088,903 → 1,089,422 |
| Sunburst | Low | 67 | 70 → 68 | +1 | 651,094 → 650,736 |
| Sunburst | High | 99 | 105 → 103 | +4 | 752,967 → 752,689 |

The frozen before-build probe confirmed that both shop sign batches drew in all four affected views. Toggling the batches changed zero pixels in Rain, Tidewell auction and Sunburst on both tiers. The range cut omits seven far-off shop-sign pixels per tier in Tidewell south at this resolution. Live traffic and crowd medians vary with frame timing even with the same seed. Across the full 20-camera run, the largest measured increases were +4.58% calls and +0.26% triangles, both at High west-wall.

## Verification

- `npm.cmd run build` passed before and after. Fresh output grew from 3,591,006 to 3,591,488 bytes (+482 bytes).
- `python -B -u tests/viewperf.py --check-d009 --baseline <before-report>` passed all 8 cumulative call gates and all 80 general call and triangle checks, with zero failures. The before report came from `viewperf.measure` with the same camera sequence. No page errors.
- `python -B -u tests/liferooms.py` passed 48/48, including service arrivals, the taxi roof light, the reversible sign and all room inventory checks. No page errors.
- `python -B -u tests/lifewalk.py` passed 368/368 across English and Chinese, each with keyboard and touch. Delivery parcels, taxi light changes and the scheduled visits passed. No page errors.
- `python -B -u tests/smoke.py` passed 23/23. All five required placement checks returned empty arrays. No page errors.

## For the dispatcher

- The build rewrote `dist/index.html` and normalized part of `README.md`. Both files were restored byte for byte. The board and log were left to the dispatcher.
- The brief’s visual target was verified for Rain, Tidewell auction and Sunburst with the shop batches isolated. The seven distant pixels in Tidewell south are the measured visual difference at 960 × 540. No higher-resolution image comparison was run.
- No open questions.
