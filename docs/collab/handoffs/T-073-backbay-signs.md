# T-073 Back Bay and Coral Beach wayfinding

Codex · `agent/codex/T-073-backbay-signs`

## What changed

- `src/world/wayfinding.js` places 20 T-072 blades across 13 sites. The rear lanterns at the x −100 and x 0 returns carry pink marks. Each west-side zebra crossing gets a destination toward the crossing and a compact continuation mark for the opposite direction. The four boardwalk mouths point to Coral Beach, and the central walk has Back Bay panels at the mouth and sand end.
- `src/world/streetscape.js` adds the installation after Old Town furniture placement. The sign bodies and halos join the town’s solid, neon and glow batches. Both faces of the English panels share one atlas mesh under the existing street mesh.
- `tests/signstest.py` checks the live sites, supports, clearances, arrow directions, lamp pools and the panel atlas. The existing T-072 test covers the individual models, so this placement test exercises the built district.

The route uses two fixed north-edge lanterns, five existing signal masts and six slim fixed posts outside crossing and boardwalk clearances. Existing lamp-map pools light the rear turns and the central boardwalk’s sand end. The promenade mouths sit beyond the lamp-map pools and use the sign models’ emissive faces and small glow sprites.

## Verification

- `npm.cmd run build` passed on the final sources. The fresh bundle grew from 3,353,451 to 3,364,233 bytes, an increase of 10,782 bytes. The tracked HTML at checkout was 3,359,140 bytes.
- `python -B tests/signstest.py` passed **37 of 37 checks** on the corrected build, with zero page errors. It confirmed clearance at both Back Avenue 2 sites, all 13 placements and all 48 atlas face triangles.
- `python -B tests/smoke.py` passed **23 of 23 checks** on the same build, with zero page errors. All five placement checks returned empty lists, including both road-footprint checks.

The initial runs passed 35 of 37 sign checks and 21 of 23 smoke checks. The south blade now points west of the mast to clear the neighbouring lamp, and the north post now stands beyond the junction buffer. The builder also rejects new posts in junction buffers. Both confirming runs used local Chrome with SwiftShader and the same 3,364,233-byte bundle.

## Performance

The performance run uses `tests/viewperf.py`’s measurement and comparison functions in one paired run against a fresh pre-change build. Chrome uses SwiftShader at 480 × 270, seed 19, four warmup frames and six measured frames per view. The camera tour includes the 12 standard views and three route-specific views. Frame times are advisory on this renderer. The final build’s benchmark also checks for all 13 mounted sites and all 48 face triangles at startup.

The final build returned empty lists from the five placement checks and the park check in both tiers. Its 13 placements and 48 face triangles were present.

**60 of 60 budget checks passed.** Low peaked at +1.43% calls and +1.67% triangles. High peaked at +1.32% calls and +2.03% triangles. Both tiers stayed within the +10% budget in every sampled view.

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| lagoon | 81 → 82 | 649,138 → 659,750 | 115 → 116 | 746,970 → 762,110 |
| driftwood | 62 → 62 | 668,446 → 678,766 | 70 → 70 | 710,479 → 720,799 |
| cove | 63 → 63 | 668,446 → 678,766 | 71 → 71 | 710,479 → 720,799 |
| marsh | 63 → 63 | 668,446 → 678,766 | 71 → 71 | 710,479 → 720,799 |
| hill | 63 → 63 | 668,446 → 678,766 | 71 → 71 | 710,479 → 720,799 |
| street | 78 → 79 | 645,782 → 656,570 | 110 → 111 | 744,393 → 759,169 |
| bridge | 78 → 79 | 645,782 → 656,570 | 111 → 112 | 744,447 → 759,223 |
| rain | 82 → 83 | 647,798 → 658,406 | 86 → 87 | 661,001 → 671,453 |
| quiet | 78 → 79 | 645,890 → 656,498 | 83 → 84 | 659,093 → 669,365 |
| key-east | 108 → 109 | 894,584 → 904,916 | 83 → 84 | 659,045 → 669,317 |
| crown | 101 → 102 | 875,538 → 885,818 | 83 → 84 | 659,045 → 669,317 |
| west-wall | 109 → 109 | 863,818 → 874,234 | 83 → 84 | 659,045 → 669,317 |
| rear-walk | 70 → 71 | 642,050 → 652,054 | 76 → 77 | 654,648 → 665,204 |
| back-2-zebra | 93 → 94 | 653,070 → 663,326 | 99 → 100 | 665,915 → 675,691 |
| boardwalk | 82 → 83 | 645,890 → 656,198 | 105 → 106 | 710,975 → 721,221 |

Route timings in milliseconds

| Tier and view | JS median | Frame p50 | Frame p95 |
| --- | ---: | ---: | ---: |
| low/rear-walk | 4.00 → 3.85 | 205.70 → 199.70 | 205.90 → 205.80 |
| low/back-2-zebra | 4.20 → 4.00 | 223.95 → 236.00 | 230.10 → 254.20 |
| low/boardwalk | 4.10 → 3.95 | 226.95 → 242.15 | 230.10 → 405.60 |
| high/rear-walk | 4.40 → 6.70 | 142.25 → 266.25 | 708.20 → 883.60 |
| high/back-2-zebra | 4.80 → 5.35 | 151.35 → 260.20 | 157.50 → 278.50 |
| high/boardwalk | 5.95 → 5.70 | 166.45 → 248.10 | 708.20 → 447.90 |

The High bridge sample also showed a JS-time jump from 7.30 to 495.60 ms. Software-renderer timings fluctuated across the tour. Hardware frame times remain unmeasured.

## Open questions

None for placement. T-074 owns the full two-way walk at noon and 22:00, including map and HUD in both locales.

## For the dispatcher

- The two confirming runs passed. The performance measurements above are from the first round’s benchmark on the corrected build.
- This handoff is the only additional deliverable beyond the three claimed files. The build writes `dist/index.html` and regenerates the README music credits during verification. Both files were restored byte for byte after testing.
- No missing dependencies, network test prerequisites or changes outside this worktree. The brief leaves the exact pole coordinates open. The west zebra line and the x −15 boardwalk provide the continuous signed route.
