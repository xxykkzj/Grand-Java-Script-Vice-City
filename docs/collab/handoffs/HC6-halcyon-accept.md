# HC6 Halcyon acceptance

Codex · T-037 slice 6 · `agent/codex/HC6-halcyon-accept`

## Changes

- `tests/halcyontest.py` replays driving and skating across the causeway, the street checkpoints, both quay openings, swim exits, both rental craft through the strait and away from the south wall, the regatta turn, and all four ambient boat routes through their closing legs. It checks path connectivity, the wet throat, the legacy bed, packed retaining geometry, district culling, and seven save and continue cases.
- `tests/viewperf.py` keeps the D-007 north and south cameras available by name. The Halcyon comparison measures the supplied reference and the rebuilt game in one Chrome session. Calls and triangles gate independently per tier.
- `tests/README.md` gives the acceptance commands and optional image capture.
- `README.md` introduces the two waterfront quays and navigation under the arch.

## Verification

Windows Chrome with SwiftShader and the installed dependencies. Commands ran serially.

| Check | Passed | Failed |
| --- | ---: | ---: |
| `npm.cmd run build` | 1 | 0 |
| `halcyontest.py --shots <directory>` final | 103 | 0 |
| `smoke.py` | 23 | 0 |
| `viewperf.py --halcyon-before <3641024 HTML>` | 56 | 0 |

The first viewperf launch stopped before measuring because the temporary baseline file was missing. After correcting that setup, the comparison ran once. The first acceptance run passed 33 assertions and failed 3 before trying to read a released mesh buffer. The next run recorded 93 passed and 10 failed. The final confirmation after fixing the silhouette count, park approach pilot, regatta loan timing and save seeding passed all 103 assertions.

The five placement probes were empty. Both water grids retained 55 throat cells and the two-way direct routes. Both skyline fades maintained visible detail or silhouette. Captures showed the north and south water approaches in clear daylight and night rain on both tiers. The submerged west wall and its bed join were visible on both tiers. The packed mesh probe found no gaps in the sampled retaining faces and no surviving faces across the old shore joins. It counted 10,361 solid strip triangles and estimated 1,393,080 bytes including packed buffers, the retained normal probe, a shadow index allowance and the silhouette boxes. The ten far boxes add at most 120 triangles in the existing silhouette batches. Both nav modes and their two land counterparts still use 2,849,562 bytes for the grids and 6,818,040 for shared work.

## Performance

Reference `3641024` (last rebuilt HTML before #175). Chrome and SwiftShader, 960 × 540, seed 19, four warmup frames and six measured frames per view. Both builds finished the deferred world queue. Median calls and triangles passed the +10% limits on all 14 cameras. The maximum relative triangle change was +1.19% on Low and +1.20% on High. The maximum extra calls were 2 on Low and 4 on High, both at the bridge. The six near cameras also passed the tighter D-007 ceilings. Timings below are software-rendered and advisory.

| Tier / view | Calls | Triangles | JS median ms | Frame gap p50 / p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Low bridge | 107 → 109 | 555,368 → 562,004 | 4.25 → 4.85 | 215.15 / 230.30 → 330.40 / 387.70 |
| Low key-east | 115 → 114 | 907,345 → 914,681 | 4.90 → 5.00 | 348.50 / 363.70 → 487.85 / 533.30 |
| Low crown | 107 → 106 | 887,986 → 895,274 | 4.10 → 4.35 | 466.70 / 484.90 → 671.35 / 754.30 |
| Low west-wall | 112 → 112 | 883,098 → 888,654 | 4.60 → 5.80 | 300.05 / 321.30 → 436.30 / 503.00 |
| Low north | 87 → 86 | 878,748 → 886,304 | 4.60 → 4.45 | 254.50 / 260.60 → 360.50 / 388.10 |
| Low south | 92 → 93 | 886,029 → 893,945 | 4.35 → 4.65 | 263.60 / 297.00 → 369.65 / 1,254.50 |
| High bridge | 121 → 125 | 633,273 → 639,878 | 5.65 → 5.80 | 309.05 / 848.40 → 324.20 / 442.40 |
| High key-east | 147 → 147 | 1,025,572 → 1,037,855 | 5.60 → 6.10 | 318.15 / 860.60 → 387.85 / 1,024.20 |
| High crown | 121 → 123 | 963,709 → 972,254 | 4.90 → 5.20 | 345.35 / 375.70 → 487.85 / 587.70 |
| High west-wall | 137 → 138 | 954,623 → 965,593 | 5.30 → 5.85 | 306.00 / 327.20 → 387.80 / 442.40 |
| High north | 92 → 92 | 902,889 → 910,625 | 4.20 → 4.60 | 233.35 / 242.40 → 339.15 / 915.30 |
| High south | 99 → 99 | 905,556 → 913,220 | 4.35 → 4.95 | 263.60 / 284.80 → 345.50 / 666.60 |

Benchmark geometry / texture inventories after the boot queue were 77,184,612 / 37,075,877 B → 77,854,416 / 37,075,877 B on Low and 84,793,596 / 72,569,237 B → 85,524,060 / 72,569,237 B on High. The acceptance run started at 85,524,060 / 72,569,237 B and ended its visits at 85,388,280 / 72,569,237 B. The benchmark's title-ready times were 3.25 → 4.13 s on Low and 3.07 → 6.07 s on High. The last acceptance run recorded 5.94 s to title and 17.39 s for the world queue, with 141.5 ms for all city edges and 265.5 ms for all Key street construction. Those are integrated timings.

Normalized HTML grew by 39,597 bytes across the integrated waterfront (3,643,285 → 3,682,882). HC6 has zero normalized HTML growth against its checkout and adds no runtime content.

## For the dispatcher

- The requested handoff is the only deliverable outside the four claimed paths. The build temporarily rewrote the generated HTML and README. The worktree's Git metadata is read-only, so the generated content was restored from filtered HEAD blobs and checked by SHA-256 before the player-facing README edit.
- The automated marina trip boards at the rental and drives to the Sawgrass approach. GPS covers the rest of the way to the outpost berth. Physically docking at the end of that route remains open.
- The silhouette checks cover visibility and the far triangle allocation. Separate rendered before/after samples at the one-bank and both-distant thresholds remain open, along with isolated waterfront build timing, actual mobile tab memory and first-arrival timing. The four ambient loops were replayed. Scheduled trips have their own existing check.
- No dependencies were installed and no network tests were run. The requested test scope excluded the wider regression set in the design review.
