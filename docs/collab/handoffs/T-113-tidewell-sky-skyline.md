# T-113 Tidewell and distant skylines

## What changed

- `src/app/loop.js` hides the courier model when a fixed debug camera is close to the courier's head. The Gallery shot clips through the standing courier, leaving the backwards cap's brim in view. A ray hit the courier's coloured mesh, and hiding the courier removed the bar in the original build.
- `src/world/parkWorld.js` replaces three raised terrain boxes in the Sawgrass silhouette with a coarse mesh sampled from the park's heightfield. Submerged edges and channels meet the sea at their terrain heights. A ray through the green patch in the original day shot hit the top of the widest of these boxes at y = 0.35 m.
- `src/world/districts.js` passes the park's distant terrain to the shared silhouette builder.
- `src/world/horizon.js` batches that terrain with the existing park landmarks. The night shader blends the far base into the water haze, gives building walls a cool tint and attenuates the farthest windows.
- `src/world/post.js` matches Three's built-in fog colour to the pipeline's sRGB intermediate on High. The black silhouettes in both LC17 night shots included detailed Solano Key and Old Town geometry. With the original HDR pipeline, their Lambert materials mixed linear fog into already encoded pixels while the ocean correctly encoded the same fog colour.
- `src/world/environment.js` gives detailed land a subtle night haze tint so the skyline remains visible against the fogged sea.

## Before and after

[Contact sheet](T-113-img/contact.png) shows four matched views from [LC17](LC17-contact-sheets.md). Both rows were captured on the RTX 3060 in Chrome 159.0.8154.110 with ANGLE Direct3D 11 and software rasterization disabled. Each tile uses the listed LC17 eye, target, courier start and hour, day 4, clear weather, High graphics, 62° FOV and a fixed 1× pixel ratio at 800 × 450. Traffic and the animated lighthouse beam vary between frames.

## Checks

- `npm run build` passed for both the baseline and the final source. The generated HTML grew from 3,696,390 to 3,697,921 bytes (+1,531 bytes). The tracked HTML and README were restored byte for byte after testing.
- Real-GPU capture checked 8 rendered tiles and 1 PNG with 0 failures and 0 page errors.
- `python tests/smoke.py` passed 23 checks with 0 failures, including all five placement checks.
- `python tests/tidewellplay.py` passed 41 checks with 0 failures, including the tower lift and guard checks and the ten wildlife budget checks. The live wildlife added 2 calls and 1,968 triangles in each of the sampled Low and High views.
- `tests/viewperf.py` passed 16 before/after comparisons with 0 failures. A local driver used its `measure` and `compare` functions with the four LC17 cameras. It sampled each build on Low and High in the same Chrome session on the RTX 3060, at 800 × 450 with seed 19, 12 warmup frames and 20 measured frames per view. All placement probes stayed clear. No view gained calls. Triangle increases were at most 0.17% on Low and 0.11% on High, within the +10% budget on both tiers.

| Tier and view | Calls before → after | Triangles before → after | p50 gap, ms | p95 gap, ms | JS median, ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low · Gallery | 100 → 99 | 575,898 → 573,440 | 12.10 → 6.05 | 18.20 → 6.20 | 6.70 → 3.70 |
| Low · Tidewell day far | 123 → 123 | 910,428 → 911,360 | 6.10 → 6.10 | 12.10 → 6.10 | 5.40 → 3.70 |
| Low · Tidewell night far | 126 → 126 | 915,988 → 916,920 | 6.15 → 6.10 | 24.10 → 6.10 | 7.40 → 3.90 |
| Low · Lantern night far | 124 → 124 | 815,457 → 816,797 | 6.10 → 6.10 | 12.10 → 6.10 | 5.70 → 3.50 |
| High · Gallery | 110 → 108 | 603,357 → 597,509 | 6.10 → 6.10 | 6.10 → 6.10 | 4.60 → 4.70 |
| High · Tidewell day far | 135 → 135 | 954,053 → 954,985 | 6.10 → 6.10 | 6.20 → 18.20 | 4.95 → 7.20 |
| High · Tidewell night far | 140 → 140 | 964,221 → 965,153 | 6.10 → 12.10 | 6.20 → 12.20 | 4.65 → 8.60 |
| High · Lantern night far | 134 → 134 | 846,786 → 847,658 | 6.10 → 6.10 | 12.20 → 12.20 | 4.80 → 5.65 |

## For the dispatcher

- The contact sheet is ready for the visual look-check. The Lantern night frame still shows the water glow artifacts tracked separately in the LC17 review.
- High's short sample recorded slower frame gaps in both Tidewell far views. The draw-call and triangle gates passed. The timing figures are from one pass, so repeatability is unknown.
- The real source files outside the board's initial list are `src/app/loop.js`, `src/world/parkWorld.js`, `src/world/districts.js`, `src/world/horizon.js` and `src/world/post.js`. `src/world/environment.js` is on the initial list. The listed `tidewellWorld.js` and `region.js` were investigation leads.
- All requested checks used the dependencies available in the worktree or already installed on this PC. No setup or network validation is pending.
