# T-022 Hero cars part 2: handoff
Agent: codex · Branch: agent/codex/T-022-hero-cars-2 · Status: review

## What changed

- `src/vehicles/heroCars.js`: registers all nine A1 types explicitly alongside the original five; keeps `HERO_N = 10` and `HERO_R = 34`. Extends `signParts()` to A1 roof signs, beacons, canopy neon and clearance lights above y = 1.5, disposes the temporary glow geometries, and records A1 template widths. Uses one default `seed = 0` body/wheel template per type.
- `src/vehicles/vehicles.js`: fits A1 everyday geometry to the close-up X/Z bounds before generating proxies or dent dimensions. Head/tail sprites use the active hero's lamp coordinates, including the higher lamps on trucks. Reuses the existing batch, pool, paint/char path and dent texture; the patrol exclusion remains in `heroOk`.
- `src/vehicles/types.js`: updates the nine A1 lengths and widths to the integrated template measurements, rounded to 1 mm, so collisions, parking fit and shadow sizing follow the new footprints.
- `tests/herotest.py`: replaces timing-dependent spare spawning with deterministic per-type geometry and fleet checks. Covers all 14 types, paint masks and repainting, wheel hubs/rolling/front steering/reverse, everyday swap and dimensions, damage/repair, cockpit visibility, mixed full-pool replacement, stale damage on slot reuse and patrol exclusion. Adds `--node-only` and a nonzero exit on failed assertions.
- `tests/heroalloc.py`: derives expected factory keys from the actual `HERO` types and the body/wheel factory names. Retains the original full-pool/cockpit checks and additionally renders each registered hero alone, checking exact triangle counts and draw calls with multi-draw and the forced fallback.
- `docs/collab/handoffs/T-022-hero-cars-2.md`: this handoff, measured geometry and pending dispatcher validation.

No changes to the A1 source models, save schema, event setting or `dist/`. No dependencies installed, network access, commits, pushes or publication.

## How to check

Local checks completed:

- `node --check src/vehicles/heroCars.js`, `node --check src/vehicles/vehicles.js`, `node --check src/vehicles/types.js`: 3/3 passed.
- Python AST parsing of `tests/herotest.py` and `tests/heroalloc.py`: 2/2 passed. Their four embedded JavaScript programs also passed `node --check` via stdin: 4/4 passed.
- `python tests/herotest.py --node-only`: 30/30 passed, 0 failed. Uses real Three.js geometry and a real BatchedMesh, without a renderer.
- Additional inline Node import harness: 15/15 passed, 0 failed. Loaded `createVehicles` with the actual locally baked kit bytes through a Node module hook; checked all 14 types' assignment, swap and dent texture, all nine A1 everyday X/Z bounds, patrol exclusion, and exactly one body/wheel factory call per type during fleet creation. This was CPU-only; no esbuild or browser was used.
- `git diff --check`: passed.

Dispatcher checks (not run here, per the known sandbox build restriction):

| Command / check | Result |
| --- | --- |
| `npm run build` | passes (dispatcher, main merged) |
| `python tests/herotest.py` (full browser integration) | **118/118** |
| `python tests/heroalloc.py` (GPU draw counts, both multi-draw paths) | passes: 28 factories built once each; 10 bodies max; 1 call with multi-draw, 5 per occupied slot without |
| `python tests/smoke.py` | **22/22** |
| `python tests/savetest.py` | **25/25** |
| `debug.footprints().bad`, `debug.propsOnRoad()`, `debug.doorCheck()`, `debug.beachCheck()`, `debug.parkedCheck().bad` | all `[]` (smoke's placement checks) |

For viewperf, compare the unmodified base build with the dispatcher-built result on the same machine, using the same seed and options. Example on each revision: `python tests/viewperf.py --seed 42 --frames 24 --warmup 10 --width 480 --height 270 --out <project-local-results.json>`; use `--baseline <project-local-before.json>` for the after run. Both tiers are required. Rendering tests require the dispatcher's existing Playwright/browser environment.

## Numbers

These are Node geometry measurements, not full-scene performance measurements. Body counts include the selected solid glow inserts; the wheel column is one wheel, and the whole count includes all four.

| A1 type | Old spec L × W (m) | New L × W (m) | Body triangles | Wheel triangles | Whole triangles |
| --- | --- | --- | ---: | ---: | ---: |
| hatch | 4.130 × 1.900 | 4.234 × 1.940 | 1212 | 248 | 2204 |
| pickup | 4.430 × 2.250 | 4.593 × 2.220 | 1344 | 292 | 2512 |
| suv | 4.320 × 2.400 | 4.475 × 2.340 | 1728 | 292 | 2896 |
| van | 4.260 × 2.330 | 4.394 × 2.340 | 1188 | 276 | 2292 |
| delivery | 4.710 × 2.180 | 4.764 × 2.260 | 1640 | 276 | 2744 |
| icecream | 5.400 × 2.060 | 5.514 × 2.160 | 2308 | 276 | 3412 |
| bus | 10.600 × 2.520 | 11.074 × 2.570 | 1620 | 276 | 2724 |
| garbage | 5.000 × 2.320 | 5.164 × 2.400 | 1964 | 276 | 3068 |
| ambulance | 4.710 × 2.180 | 4.834 × 2.140 | 1836 | 276 | 2940 |

- Types: 5 → 14. Body/wheel factory calls per fleet: 10 → 28, exactly one of each per type.
- Pool: 10 → 10 bodies, 40 → 40 wheels, 50 → 50 reserved batch instances. Node checks confirm that admission/replacement does not allocate more instances.
- New template storage: +51,984 vertices (nine bodies plus one wheel template each). Everyday fitting adds no vertices. New visible close-ups replace their everyday model rather than drawing both.
- No new mesh or material draw pass is introduced. With multi-draw the vehicle batch remains one submission when visible; without it, an occupied hero slot still has five instance draws. Actual GPU counts remain pending below, especially because more traffic types can now occupy slots.

Full-scene viewperf gate: **at most +10% draw calls and triangles per view on both Low and High**. **Passes** (dispatcher, main `bff7911` → this branch, same machine, `--frames 60 --warmup 40 --seed 19`): calls at most +3.2 %, triangles at most +0.8 %. viewperf's built-in Low gate still flags any triangle growth (the T-021 fix is pending); COLLAB §5 allows +10 %. JS/frame times are advisory under software rendering.

| View | Low calls before → after | Low triangles before → after | High calls before → after | High triangles before → after |
| --- | --- | --- | --- | --- |
| street | 72 → 72 (+0.0 %) | 589,842 → 593,114 (+0.6 %) | 105 → 104 (-1.0 %) | 694,674 → 700,042 (+0.8 %) |
| rain | 77 → 77 (+0.0 %) | 592,346 → 594,694 (+0.4 %) | 82 → 82 (+0.0 %) | 607,540 → 610,440 (+0.5 %) |
| bridge | 103 → 103 (+0.0 %) | 595,191 → 595,143 (-0.0 %) | 117 → 117 (+0.0 %) | 676,608 → 676,476 (-0.0 %) |
| quiet | 74 → 73 (-1.4 %) | 588,610 → 590,110 (+0.3 %) | 80 → 79 (-1.2 %) | 605,324 → 602,692 (-0.4 %) |
| key-east | 100 → 100 (+0.0 %) | 790,697 → 791,345 (+0.1 %) | 132 → 132 (+0.0 %) | 905,484 → 905,368 (-0.0 %) |
| crown | 93 → 93 (+0.0 %) | 771,553 → 773,081 (+0.2 %) | 107 → 107 (+0.0 %) | 850,942 → 851,122 (+0.0 %) |
| west-wall | 105 → 105 (+0.0 %) | 767,812 → 772,416 (+0.6 %) | 126 → 130 (+3.2 %) | 839,226 → 843,666 (+0.5 %) |

## Not done / risky

- Build, full browser regressions, placement checks and before/after viewperf: done by the dispatcher, all pass (above).
- No visual review or GPU dent deformation check in this sandbox. CPU checks validate the real dent texture values, dimensions, wheel exclusion and swap state; browser tests additionally inspect the shader hook and render every model through `heroalloc`.
- The everyday models retain their original vertical detail and wheel design; X/Z extents are aligned. A1's seed variants remain available in its source but are intentionally not registered as additional templates. Roof inserts use the existing solid taxi-sign approach, without a separate emissive pass or flashing-beacon system.
- Longer/wider collision specs can affect which parking slots fit; rerun placement checks and save loading before accepting. The save schema itself is unchanged.

## Questions for the owner / other agents

- Dispatcher: fill the pending results and viewperf table, confirm every view is within +10%, and return failures for correction. No further file access is requested.

## Review (filled by the reviewer)

- Pending dispatcher validation and reviewer findings.
