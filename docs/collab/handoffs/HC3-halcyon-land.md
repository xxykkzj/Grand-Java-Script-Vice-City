# HC3 Halcyon land, water and traversal

T-037 slice 3 · Codex · `agent/codex/HC3-halcyon-land`

The two quays add 6,016 m² of dry ground beside the existing roadway. The opening is 52 m between quay faces and 47.30 m between fenders, with 3.14 m of water under the crown. The dry ground uses the frozen HC1 plan and the existing layout and coastal-geometry build. The six lot bodies and roof landing surfaces register before the grids. HC5 supplies their visible envelopes.

## Changes

- `src/world/layout.js` registers quay and roof surfaces, the reserved lot solids, and coping and rail bounds. The deck retains height priority. The two flat openings on each bank pass walkers and drivers. Closed rails and the rising deck are handled independently of the outer seawall and its water-entry flags.
- `src/world/sea.js` builds paving, retaining faces down to y −4, and the cheeks below the old road. The coastal geometry joins the existing static city body and the T-040 pack. Dry fill, nearest shore and the exterior marine boundary use the new land. The seabed uses the surveyed shelf, and the span keeps its fender opening.
- `src/world/waves.js` and `src/world/sky.js` derive swell attenuation, dry-water discard and ocean foam from the frozen shoreline on CPU and GPU.
- `src/player/swim.js` clips the traversal runs at z 8…76 and reuses the coping mantle and rail vault at (−440, 8) and (−340, 8). The west bay and the sealed span keep their original traversal.
- `src/vehicles/boats.js` tests later hull circles at the position corrected by earlier contacts. The existing full-hull save recovery now sees the reclaimed shoreline. The save schema stays at its existing version.
- `tests/waterfronttest.py` moves the legacy east riprap probe from z 19, now inland, to z −60 on the same wall. The four existing buoy positions remain fixture anchors for HC5. Their new calm-water expectation covers the pair inside the fill and the south pair within the 14 m swell cutoff. The geometry comparisons account for T-040's packed attributes and keep the same vertex and colour checks. New checks cover the two exits, the revised shore and the packed land, the bridge grid cells and whole-hull save recovery.

## Water, land and save checks

- Boat and air grids retained 55 throat centres each, with 2,871 and 2,877 cells respectively in the survey before HC4's routing margins. Both modes route 60 m straight through x −390 in each direction. The surveyed drive graph has 65 nodes, 154 directed edges, unchanged 258 m edges 64/65, and 360 drive cells across the strip.
- Each throat centre cleared a 2.352 m hull circle. The new faces and both south turns rejected overlapping circles, with a clear sample after push-out. The water scooter crossed both ways, and the airboat passed both fenders at x −411 and x −369 in both directions with full condition. The approach at (−430, 80) stopped. The five placement probes returned empty arrays.
- Both swim exits mantled and vaulted inland to z 10.24 at ground level. The two old shoreline motor-yacht scenarios used the live resume entry point. The buried position (−439, 26) recovered to approximately (−413.648, 26). The bow-only contact at (−430, 75), with the centre over 2.66 m of water, recovered to approximately (−430, 77.530). Both kept their heading and held position on the first physics tick. The older flat-road car save also loaded onto the 9.5 m deck and drove on.
- The browser found the new retaining vertex in the old-town body with normalized, interleaved colour and normal attributes. This confirms that the fill went through T-040.

## Verification

- `npm.cmd run build` passed offline. Windows PowerShell blocked `npm.ps1`, so the build used the installed Windows command wrapper.
- `bridgetest.py` passed 20/20. It ran before the final Low foam refinement. `savetest.py` passed 69/69 and `smoke.py` passed 23/23.
- `waterfronttest.py` passed 86/88 on the first run. Its new ground-height assertion read the highest roof where the samples fell inside reserved lots, and its bridge batch comparison needed the packed normal and colour representation. The one confirmation passed 90/90, including two additional route and drive-graph assertions.
- All browser checks used the specified local Chrome with SwiftShader. No dependencies were installed and no network tests were run.

## Performance

`viewperf.py --seed 19 --frames 6 --warmup 4` sampled the checked-out baseline and the HC3 build at 960×540, one run per build with both tiers. All 48 draw-call and triangle checks passed. Low peaked at +0.10% triangles with no extra calls. High peaked at +0.21% triangles with no extra calls. The geometry adds 636 static triangles and uses the existing city batch.

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| lagoon | 84 → 84 | 666,966 → 666,578 | 119 → 118 | 771,974 → 770,452 |
| driftwood | 58 → 58 | 606,222 → 606,858 | 66 → 66 | 654,303 → 654,939 |
| cove | 59 → 59 | 606,222 → 606,858 | 67 → 67 | 654,303 → 654,939 |
| marsh | 59 → 59 | 606,222 → 606,858 | 67 → 67 | 654,303 → 654,939 |
| hill | 59 → 59 | 606,222 → 606,858 | 67 → 67 | 654,303 → 654,939 |
| street | 81 → 81 | 658,152 → 658,748 | 114 → 111 | 756,041 → 755,791 |
| bridge | 81 → 81 | 658,152 → 658,748 | 115 → 112 | 756,095 → 755,845 |
| rain | 86 → 86 | 659,970 → 660,584 | 90 → 90 | 672,855 → 674,299 |
| quiet | 82 → 82 | 657,924 → 658,520 | 87 → 87 | 670,815 → 672,103 |
| key-east | 82 → 82 | 657,876 → 658,316 | 87 → 87 | 670,767 → 672,055 |
| crown | 82 → 82 | 657,876 → 658,316 | 87 → 87 | 670,767 → 672,055 |
| west-wall | 82 → 82 | 657,876 → 658,316 | 87 → 87 | 670,767 → 672,055 |

Frame gaps and JavaScript times are advisory on SwiftShader. The bridge median frame gap held at 6.10 ms in both tiers. The wide rain frame-gap ranges and the change in JavaScript medians are recorded below. Hardware timings and visual inspection of underwater seams remain unverified.

| View | Low JS ms | Low frame gap p50 / p95 ms | High JS ms | High frame gap p50 / p95 ms |
| --- | ---: | ---: | ---: | ---: |
| bridge | 4.9 → 5 | 6.1 → 6.1 / 12.1 → 6.1 | 5.1 → 6.4 | 6.1 → 6.1 / 6.1 → 6.1 |
| rain | 5.8 → 5.3 | 309.95 → 439.35 / 381.8 → 1,181.7 | 4.95 → 5.75 | 290.95 → 345.5 / 1,012.1 → 860.6 |

The built HTML grew from 3,599,487 to 3,607,119 bytes with LF line endings, an increase of 7,632 bytes. The original checkout used 3,605,915 bytes on disk and the test build used 3,607,787 bytes. The original `dist/index.html` and `README.md` were restored byte for byte after verification.

## For the dispatcher

- Integrate HC5 before enabling the full frontage in play. This slice contributes the plain structure and live lot and roof collision. HC5 owns the visible lot envelopes, old wall and prop removal, the visible stub parapet cutouts, the east bay kit and north marker move, and parenting each bank's final geometry to its district's detail and silhouette batches. The interim structure uses the existing coastal batch in Old Town. Reuse or replace the matching base geometry when fitting HC5's kit to avoid coincident surfaces.
- HC4 owns navigation edge padding, smoothing barriers, the new walk links and map edits. The throat counts and direct crossing are measured using the current grids. Full fleet laps, the marina–park trip, race-ring turns, far silhouettes and the dedicated water-approach cameras remain integrated acceptance checks.
- The only file outside the six source claims is the explicitly requested `tests/waterfronttest.py` update, plus this handoff. The board and log were left to the dispatcher. No setup outside the worktree was needed.
