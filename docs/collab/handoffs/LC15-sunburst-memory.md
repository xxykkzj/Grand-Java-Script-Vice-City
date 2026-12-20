# LC15 · Sunburst room cache

## Changes

- `src/world/lifeModels.js` indexes Sunburst’s solid, neon and produce display geometry while keeping normals and vertex colours for the existing lighting bake. Its board atlas uses 448 × 224 pixels with the same sign layout, artwork and world dimensions.
- `tests/liferooms.py` measures all three rooms after the visits and before eviction. It subtracts each detached room and then the whole cache from the same deduplicated scene inventory. Hidden staff and activity props count toward the cap. The groups are restored synchronously.
- `docs/collab/handoffs/LC15-sunburst-memory.md` records the measurements and checks.

## Memory

| Inventory | Before (bytes) | After (bytes) | Cap (bytes) |
| --- | ---: | ---: | ---: |
| Sunburst | 1,480,880 | 1,279,328 | 1,310,720 |
| Spin Cycle | 1,276,928 | 1,276,928 | 1,835,008 |
| Mirabel | 1,783,504 | 1,783,504 | 2,097,152 |
| All three | 4,541,312 | 4,339,760 | 5,242,880 |

Sunburst saves 201,552 bytes, including 78,672 in geometry buffers and 122,880 in the board atlas. It has 31,392 bytes of headroom. The measured inventory covers geometry and textures.

## Verification

- `npm.cmd run build` passed for both revisions. Fresh `dist/index.html` grew from 3,588,448 to 3,589,778 bytes (+1,330).
- `python -B -u tests/liferooms.py` passed 48/48, including all four memory gates, activity props, eviction and reload. No page errors.
- `python -B -u tests/smoke.py` passed 23/23. All five required placement arrays were empty. No page errors.
- One paired `tests/viewperf.py` run through `measure` and `compare` passed 16/16 draw-call and triangle checks. Chrome with SwiftShader, 960 × 540, seed 19, four warm-up frames and six measured frames per view. All six placement arrays were empty on both tiers and revisions. The first harness attempt stopped before sampling because the cached room records were accessed before entry. The confirming run entered and exited all three rooms before sampling.
- The matched High counter images show the same room layout, lighting and props. The lower-resolution atlas changes the raster sampling on lettering and borders.

Both tiers measured the same inventories as the table above. The maximum render-count increase was 92 triangles (+0.012%) at the High frontage with live street traffic. Every room view had identical draw counts and triangle counts. Software-renderer timings are advisory.

| Tier and view | Calls before → after | Triangles before → after | Median JS ms before → after | Median frame gap ms before → after |
| --- | ---: | ---: | ---: | ---: |
| Low frontage | 70 → 70 | 651,766 → 651,766 | 4.55 → 5.85 | 296.70 → 320.80 |
| Low counter | 7 → 7 | 7,236 → 7,236 | 3.50 → 3.45 | 36.35 → 48.40 |
| Low notice | 4 → 4 | 6,952 → 6,952 | 3.00 → 3.20 | 30.25 → 27.25 |
| Low produce | 5 → 5 | 7,064 → 7,064 | 3.25 → 3.05 | 27.25 → 30.30 |
| High frontage | 105 → 105 | 752,503 → 752,595 | 6.00 → 6.05 | 323.85 → 338.90 |
| High counter | 10 → 10 | 7,239 → 7,239 | 2.90 → 3.35 | 66.50 → 78.70 |
| High notice | 7 → 7 | 6,955 → 6,955 | 3.25 → 3.15 | 66.55 → 66.65 |
| High produce | 8 → 8 | 7,067 → 7,067 | 2.65 → 3.05 | 60.55 → 72.60 |

## For the dispatcher

- No open questions or dependency installs. Chrome and SwiftShader ran locally.
- The build regenerated `dist/index.html` and the music credits in `README.md`. Both were restored byte for byte from the original checkout.
- Peak tab memory and frame times on a physical phone were outside this check. `lifewalk.py` retains LC10’s conditional allowance. The strict caps now run in `liferooms.py`.
