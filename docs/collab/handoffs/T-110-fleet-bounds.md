# T-110 Fleet bounds

Codex · `agent/codex/T-110-fleet-bounds`

## What changed

- [`src/vehicles/vehicles.js`](../../../src/vehicles/vehicles.js) sets the fallback geometry's box and sphere from the posed bounds of the instances submitted for the current camera. The bounds update before render-list sorting, including frames that reuse the lookup stream. The box conservatively includes shader dents. With zero submitted vertices, both bounds collapse to the origin and the mesh is hidden.
- `docs/collab/handoffs/T-110-fleet-bounds.md` records the reproduction, fix and verification.

## Cause and rendering behavior

The pre-fix forced-fallback page emitted one NaN radius error. The geometry passed to the console had a one-component `position` attribute that was the same object as `aFleetVertex`. Three.js computes a missing sphere for render sorting even when mesh-level frustum culling is disabled. It reads the scalar attribute as XYZ, so the final vertex reads past the end of the array for Y and Z. The resulting NaN reaches the sphere radius and the projected depth used for sorting.

Each camera still selects vehicles with the existing per-instance frustum test. Three.js now gets a finite projected center for the opaque fleet draw. Transparent objects continue to sort in their own render list. The multi-draw and shadow routes still use the original batch.

## Verification

- `npm.cmd run build` passed once. The built HTML was 3,694,430 B, up 286 B from the T-109 build and 5,554 B smaller than the checkout HTML.
- One serial forced-fallback run used Chrome 159.0.8154.110 with SwiftShader, 960 × 540 at DPR 1, seed 19 and adaptive scaling disabled. It reused `tests/viewperf.py`'s initialization, camera definitions, sampling and medians with four warm-up frames and six measured frames per view. The probe masked both extension discovery APIs before context creation and confirmed the extension was unavailable on both tiers.
- All 20 view samples passed. The main scene submitted the fleet in one draw in 120/120 measured frames, traced by the `aFleetVertex` attribute and the renderer's call counter. All 120 frames had finite bounds and projected depth. Bounds changed within the frame window in 15/20 views. Both pages logged zero NaN messages, console errors or page exceptions. All 12 placement results, six per tier, were empty.
- `python -B tests/smoke.py` passed 23/23 in one run on the default renderer, with zero failures and zero page exceptions.

## Performance

Whole-frame medians include live traffic, post-processing and shadows. The before figures are T-109's combined forced-fallback measurements. The largest increases were at High Tower with six calls (+5.66%) and 2,378 triangles (+0.40%). All 40 comparisons against the T-109 +10% per-view budget passed, as did all 40 tight and 40 general TW1 ceiling comparisons. The fix adds no fleet draws or triangles. [T-109 forced fallback baseline](T-109-remeasure.md#forced-fallback)

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| East | 98 → 98 | 575,333 → 575,333 | 106 → 106 | 598,184 → 598,184 |
| Auction | 102 → 102 | 996,170 → 996,170 | 110 → 110 | 1,018,865 → 1,018,889 |
| Lagoon | 104.5 → 104.5 | 1,029,808 → 1,029,616 | 115 → 114.5 | 1,052,817 → 1,051,977 |
| South | 105 → 105 | 1,014,434 → 1,014,302 | 112 → 113 | 1,035,815 → 1,035,839 |
| Tower | 98 → 98 | 575,129 → 575,129 | 106 → 112 | 597,932 → 600,310 |
| Lagoon sunset closed | 108.5 → 108.5 | 1,033,020 → 1,032,732 | 120.5 → 120.5 | 1,060,133 → 1,060,109 |
| Auction sunset open | 107 → 107 | 996,126 → 996,294 | 121 → 117 | 1,025,153 → 1,023,561 |
| South rain open | 112 → 112 | 1,018,754 → 1,018,310 | 116 → 116 | 1,028,933 → 1,028,993 |
| Fade-in | 64 → 65 | 354,108 → 354,108 | 72 → 72 | 375,861 → 375,609 |
| Fade-out | 65 → 64 | 354,108 → 354,108 | 73 → 72 | 375,813 → 375,609 |

## For the dispatcher

- All requested checks ran offline with installed dependencies. The targeted benchmark used SwiftShader. Open questions and missed items are none.
- The build temporarily rewrote `dist/index.html` and `README.md`. Both were restored byte for byte. The ignored generated `src/i18n/strings.en.json` and the temporary probe and caches were removed. The worktree retains one source change and this handoff.
