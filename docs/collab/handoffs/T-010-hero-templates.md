# T-010 Hero car templates
Agent: codex · Branch: agent/codex/T-010-hero-templates · Status: blocked on the Low benchmark

## What changed

- `src/vehicles/heroCars.js` makes one flagged body and wheel per type per fleet. Only clones go into the fixed wedge because merge disposes its inputs. Registration copies the attributes into the batch and disposes the temporary geometries.
- `src/vehicles/types.js` forwards the template to the wedge factory. Calling the factory alone still works.
- `src/vehicles/vehicles.js` shares those templates across scaling, dent dimensions, vertex budgeting and registration. No per-frame logic changed.
- `tests/heroalloc.py` bundles the vehicle module with the real baked kits, counts factory calls and renders only the vehicle batch in a fixed camera. It checks paint, lengths, hubs, all four fixed wheels, the full pool and cockpit visibility.

## How to check

- Run `npm run build`, `python3 tests/herotest.py --shot` (5/5 here) and `python3 tests/heroalloc.py`. For old counts run the new script with `--baseline` against the previous source. Set CHROME to a Chromium executable if needed.
- Run `python3 tests/viewperf.py --seed 42 --frames 24 --warmup 10 --width 480 --height 270 --views street rain bridge --out /tmp/before.json` on main, then repeat on this branch adding `--baseline /tmp/before.json` and changing the output name. Both tiers passed all six placement checks with no page errors.

## Numbers

- Body builds 19 → 5, wheel builds 14 → 5. Median createVehicles time across six fresh pages 125.3 → 110.9 ms (empty fleet, full geometry, no renderer yet). Short timings vary under software rendering.
- The isolated batch gave the same counts on both revisions. For 0 / 5 / 10 heroes and 10 with the driver's wedge hidden, calls were 0 / 1 / 1 / 1 with WEBGL_multi_draw and 0 / 25 / 50 / 45 when getExtension returned null. Both rendered 0 / 12,908 / 25,816 / 23,352 triangles. Returning from the cockpit restored 25,816. A separate buffer comparison matched position, normal, color and aFlag checksums across all 108,562 vertices.
- Full scene, Chromium 158 SwiftShader. Gaps are advisory.

| View | JS ms | Calls | Triangles | Gap p50 / p95 ms |
| --- | ---: | ---: | ---: | ---: |
| low/street | 5.60 → 5.75 | 71 → 71 | 603716 → 605072 | 392 / 850 → 600 / 1750 |
| low/rain | 5.25 → 5.85 | 75 → 76 | 604964 → 606524 | 567 / 1200 → 333 / 667 |
| low/bridge | 5.35 → 5.35 | 101 → 102 | 777181 → 777421 | 442 / 1233 → 442 / 883 |
| high/street | 5.75 → 5.85 | 102 → 103 | 704352 → 709882 | 300 / 583 → 192 / 733 |
| high/rain | 5.85 → 5.40 | 81 → 81 | 620736 → 624180 | 225 / 717 → 167 / 400 |
| high/bridge | 6.70 → 6.30 | 119.5 → 119 | 851726 → 851534 | 358 / 817 → 175 / 750 |

Additional viewperf run at 320×180, same seed and frame counts, time 18.6, shot [-10,4,67,-10,1,54]. In a temporary harness, pause traffic and parking updates, deactivate other cars and put five spares (sedan, coupe, wedge, muscle, taxi) at z=54, x=-10 ± two 3.2 m intervals. Assert five heroes each sampled frame. Other systems including crowds still run.

| View | JS ms | Calls | Triangles | Gap p50 / p95 ms |
| --- | ---: | ---: | ---: | ---: |
| low/row | 4.20 → 4.55 | 69 → 69 | 608424 → 608424 | 367 / 967 → 617 / 1533 |
| high/row | 5.85 → 5.20 | 95 → 99 | 704163 → 708105 | 233 / 900 → 217 / 433 |

## Not done / risky

- Low fails §5.4. The regular rain view gained one call and 0.60 ms JS. Traffic changed from 35.5 to 34 cars despite the seed. Geometry creation consumes random numbers for UUIDs, so an equal seed need not yield equal scenes. The fixed row matched Low calls and triangles but JS rose 0.35 ms. This does not establish the cause. High stayed within budget.
- No physical GPU tested. Keep the current fallback until a device shows a submission bottleneck. The forced fallback only masks the extension.

## Questions for the owner / other agents

- @claude please check the Low gate before marking ready. T-013 can apply independently to the collision section.

## Review (filled by the reviewer)

- Pending.
