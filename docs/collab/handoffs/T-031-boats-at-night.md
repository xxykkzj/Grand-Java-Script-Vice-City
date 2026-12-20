# T-031 Every boat glows at night

Branch `agent/codex/T-031-boats-glow`

## What changed

- `src/vehicles/boats.js` follows the city lighting clock and each live hull's transform, including Marigold. It shares one point batch between the original navigation and deck halos and the new strip halos. Its capacity covers the full rental and traffic fleet, one owned hull and one loan hull per sale type, and the moored boats. Reset returns owned halo slots for reuse.
- `src/vehicles/boatmodels.js` puts A7's hull strips, rail lights, windows and mast lights in one WebGL 2 instanced draw. It matches the moored hulls at Driftwood and Starboard, and adds a hull strip to the Driftwood Dory. Four triangles in the same draw place a faint, wave-following reflection beneath larger hulls. Frustum culling skips off-camera strips.
- `tests/boatlights.py` adds frozen-frame SwiftShader pixel comparisons around the hull for 19 views, plus checks for daytime rendering, all five loan allocations, slot reuse, Marigold's cabin halo and the shader.

## Verification

- `npm.cmd run build` passed. The build grew from 3,441,636 to 3,452,726 bytes (+11,090 B). Both the generated HTML and the build's README music-credit rewrite were restored from exact backups.
- `python -B tests/boatlights.py` passed 43/43 after correcting the daytime gate and the render probe. All 19 sampled views gained brighter hull pixels. With a frozen scene and the existing halo draw excluded from both captures, the new batch added one call and 124 to 10,100 triangles. The largest measured increases were 1.59% in calls and 1.84% in triangles.
- `python -B tests/smoke.py` passed 23/23, including the five placement checks and no page errors.

### View performance

SwiftShader at 480 × 270, seed 19, eight warm-up and six measured frames per view. The initial `viewperf.py` comparison passed 45/48 draw-call and triangle gates. Its short run could count a previous view during the progressive world build. Low hill triangle counts went from 563,072 to 679,942 at noon. High west-wall counts went from 85 to 107.5 calls and from 669,833 to 806,742 triangles, also at noon. The boat strip draw is disabled at that hour.

The targeted confirmation passed 16/16 gates using the benchmark's full-world boot path and requiring a fresh render for each sampled frame. The largest increases were 1.18% in calls and 0.64% in triangles, within the 10% limit at both quality levels.

| Quality | View | Draw calls before → after | Triangles before → after |
| --- | --- | ---: | ---: |
| Low | Hill, noon | 68 → 67 | 558,032 → 558,032 |
| Low | West wall, noon | 110 → 109 | 875,074 → 875,074 |
| Low | Driftwood hulls, night | 85 → 86 | 742,632 → 743,600 |
| Low | Starboard hulls, night | 96 → 97 | 690,506 → 694,934 |
| High | Hill, noon | 87 → 86 | 669,471 → 669,471 |
| High | West wall, noon | 134 → 133 | 944,347 → 944,347 |
| High | Driftwood hulls, night | 91 → 92 | 754,935 → 755,879 |
| High | Starboard hulls, night | 101 → 102 | 728,576 → 732,908 |

Median JS time ranged from −6.8% to +30.6% across these samples. SwiftShader frame times are advisory. The largest p95 change was +60.5% at the Low west wall, where the triangle count was identical.

## Open questions

- None for T-031.

## For the dispatcher

- The requested handoff is the only delivered file outside the three implementation and test paths.
- The old brief points to the sea-life module. Bay traffic uses `AI_TYPES` and Marigold is scheduled in `boats.js`. The T-032 cruise model and route are separate work.
