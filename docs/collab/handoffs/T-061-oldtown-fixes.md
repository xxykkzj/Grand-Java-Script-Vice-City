# T-061 Old Town fixes

Agent: Codex · Branch: `agent/codex/T-061-oldtown-fixes`

## What changed

- `src/world/layout.js` limits Halcyon’s guardrail correction for movers that can enter water to 2 m outside the deck. It registers Driftwood’s side rail colliders and shifts six existing Back Avenue 1 lamps toward three crossings.
- `src/vehicles/vehicles.js` lets the trailing body circles continue over the west seawall once a leading circle has cleared it, including when coasting drops below the break-through speed.
- `src/world/driftwood.js` defines Driftwood’s deck, ladder openings and visible rail segments in one place.
- `src/world/city.js` draws the shared Driftwood rail segments and paints the crossing and boardwalk pools into the existing ground light map.
- `src/world/sea.js` uses the shared Driftwood ladder positions for swimming.
- `src/world/loose.js` keeps Driftwood side rails passable at the existing break-through speeds for cars and the tank.
- `src/world/pier.js` uses the same endpoints for the drawn Starlight entrance returns and their collision boxes.
- `src/world/beach.js` places three low markers beside the walk ends, clear of the plank paths and beach exclusions.
- `src/world/details.js` batches the marker lenses into the existing neon mesh.
- `tests/oldtownfix.py` checks the four seawall exits, slow wall hold, bridge approaches, Driftwood rails and ladder opening, Starlight geometry and walks, night light levels and placement.

## Verification

- `npm run build` passed. The generated HTML grew from 3,278,687 to 3,279,446 bytes (+759 bytes).
- `python tests/oldtownfix.py` passed 35/35. The same checks against the pre-change build passed 21/35. The four seawall cases originally jumped 134.6, 112.6, 28.6 and 50.6 m along z in one step. All four now showed 0 m of z displacement and sank with the driver leaving the car.
- `python tests/jettytest.py` passed 25/25. `python tests/beach.py` passed 35/35. `python tests/smoke.py` passed 23/23.
- `python tests/bridgetest.py` passed its first 16 assertions. The script timed out after 60 seconds waiting to save, before the final two assertions. A diagnostic rerun reproduced the same timeout on both builds, with `saves.unsafe()` returning `water` in car mode.
- All five placement checks returned empty arrays. The night ground-map samples at the crossings rose from 0 to 0.123–0.159 across both kerbs and the centreline. At the three walk ends they rose from 0 to 0.261–0.263 on both tiers. The three open-sand controls stayed at 0.

## Performance

Chrome and SwiftShader at 640 × 360, using the fixed-camera probe from `tests/viewperf.py` with seed 1986, four warmup frames and four sampled frames per view. Each cell shows median calls and triangles, before → after.

| View | Low | High |
| --- | --- | --- |
| West seawall | 107 / 834,491 → 107 / 834,499 | 131.5 / 906,011 → 132 / 900,468 |
| Driftwood first rails | 85 / 713,246 → 85 / 713,384 | 93 / 727,102 → 91 / 725,601 |
| Starlight entrance | 82 / 802,492 → 80 / 802,396 | 87 / 820,339 → 86 / 818,851 |
| Back Avenue 1, x = −200 | 90 / 820,794 → 90 / 823,402 | 95 / 834,858 → 96 / 833,866 |
| Back Avenue 1, x = 0 | 77 / 627,472 → 76 / 627,018 | 83 / 641,782 → 82 / 640,733 |
| Back Avenue 1, x = 200 | 82 / 784,364 → 80 / 781,742 | 87 / 804,368 → 85 / 800,148 |
| Beach walk, x = −172 | 70 / 811,379 → 70 / 811,563 | 76 / 824,258 → 77 / 823,563 |
| Beach walk, x = −15 | 71 / 617,296 → 71 / 617,408 | 79 / 631,112 → 77 / 629,758 |
| Beach walk, x = 182 | 84 / 783,958 → 82 / 783,610 | 90 / 802,129 → 88 / 801,108 |

All 36 budget comparisons passed. The largest increases were 1.32% for calls and 0.32% for triangles. The three markers and two extra rail posts add 132 triangles to the existing town meshes.

SwiftShader timings are advisory. Across the nine views on Low, median JS ranged from 4.8–6.5 ms before to 4.5–79.3 ms after, with an outlier at Driftwood. Frame gaps ranged from 288–809 to 255–773 ms at p50 and from 315–848 to 279–891 ms at p95. On High, median JS ranged from 4.9–18.7 to 4.6–8.2 ms, p50 from 167–288 to 164–233 ms, and p95 from 170–345 to 200–733 ms. Other browser checks ran during these samples.

## For the dispatcher

- The brief explicitly requested `tests/oldtownfix.py`, which is outside the board’s source-file claim. The handoff is also outside that claim.
- The last two assertions of the existing bridge test remain unverified due to the save-readiness timeout reproduced on the pre-change build.
- Verification used local dependencies and Chrome. All five items in the brief are covered.
