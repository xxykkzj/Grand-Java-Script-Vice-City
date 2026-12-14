# T-013 Vehicle collisions through the static box index

Agent: codex · Branch: agent/codex/T-013-solid-index · Status: blocked on viewperf

## What changed

- `src/core/util.js` extracts nextSolidIndex from pushOutSolids. The 16 m buckets and fallback list are in input order, so each needs only its first index after the last visit. The next query uses the displaced centre. Non-finite query inputs fall back to array order.
- `src/vehicles/vehicles.js` uses that selector in hitSolids. Height checks, pushOut, bounce, impact, furniture and vehicle pairs keep the same ordering.
- `tests/solidpairs.py` swaps just the selector for a sequential scan in a test bundle. Compares every step including velocities, spin, impact, furniture calls and impact/pair callback order. Counts height reads before filtering. No production test hooks.

## How to check

- Run `npm run build`, `python3 tests/solidpairs.py`, `python3 tests/bridgetest.py` and `python3 tests/parktest.py`. Set CHROME to the Chromium executable as needed.
- The initial 960×540 software runs reached 12/13 and 33/35 with no page errors. The car had only reached x=-372.1 when the drive ended, the park car reached z=136.4 before the abutment, and the engine still reported sedan after rental.
- A temporary Low 320×180 wrapper left the checks intact and waited for ceil(4 × seconds) animation frames per sleep after boot, plus two frames after rental. The bridge reached x=-424.4, crown y=9.5, and the trestle reached z=154.3, y=0.6. The engine reported airboat. Results were 13/13 bridge and 35/35 park with no page errors.

## Numbers

All 210 vehicle steps matched. A separate replay against unmodified main source also matched every step. The 1,000 seeded two-pass foot pushes matched, including an unbounded wall.

| Fixture | Full scan | Indexed |
| --- | ---: | ---: |
| Corner | 10,710 | 113 |
| Long bus | 21,240 | 92 |
| Push across a cell boundary | 357 | 6 |
| Negative cell | 10,620 | 90 |
| Bridge height | 10,710 | 180 |
| Vehicle pair | 21,240 | 90 |
| Open street in the actual layout | 38,610 | 0 |
| **Total** | **113,487** | **571** |

The synthetic contact cases include remote town walls. The 99.5% reduction describes these fixtures. A separate CPU check on all 143 town boxes took 8.5 → 1.7 ms per 10,000 push queries (seed 42, within 4 m of box corners, radius 0.5–1.5 m, median of 13 alternating trials after three warmups). This measures the query loop alone.

### Full-scene results

Chromium 158 SwiftShader, multi-draw enabled. All six placement checks passed on both levels, no page errors. Initial 480×270 run, seed 42, 10 warmup and 24 measured frames. Other browser tests overlapped this run, so it is included for transparency and repeated below in isolation.

| View | JS ms | Calls | Triangles | Gap p50 / p95 ms |
| --- | ---: | ---: | ---: | ---: |
| low/street | 5.60 → 7.45 | 71 → 71 | 603716 → 603716 | 392 / 850 → 792 / 2167 |
| low/rain | 5.25 → 7.60 | 75 → 75 | 604964 → 604448 | 567 / 1200 → 1075 / 2217 |
| low/bridge | 5.35 → 5.55 | 101 → 101 | 777181 → 777145 | 442 / 1233 → 325 / 650 |
| high/street | 5.75 → 6.25 | 102 → 102 | 704352 → 704352 | 300 / 583 → 233 / 633 |
| high/rain | 5.85 → 6.60 | 81 → 81 | 620736 → 620952 | 225 / 717 → 267 / 567 |
| high/bridge | 6.70 → 6.80 | 119.5 → 119 | 851726 → 851510 | 358 / 817 → 267 / 517 |

Repeat with each build running alone. Run the following on the original and changed builds in turn, using different output names and passing the first report as `--baseline` to the second invocation.

```sh
python3 tests/viewperf.py --seed 42 --frames 20 --warmup 10 --width 320 --height 180 --views street rain bridge --out /tmp/main.json
```

| View | JS ms | Calls | Triangles | Gap p50 / p95 ms |
| --- | ---: | ---: | ---: | ---: |
| low/street | 5.15 → 4.85 | 70 → 70 | 598676 → 598676 | 200 / 483 → 217 / 650 |
| low/rain | 5.00 → 4.25 | 76 → 76 | 605156 → 605072 | 208 / 533 → 200 / 367 |
| low/bridge | 4.30 → 4.90 | 102 → 102 | 777625 → 777421 | 233 / 500 → 200 / 433 |
| high/street | 6.15 → 5.50 | 101 → 102 | 694068 → 704364 | 142 / 333 → 133 / 333 |
| high/rain | 5.90 → 5.65 | 81 → 81 | 620652 → 620904 | 142 / 267 → 133 / 283 |
| high/bridge | 5.35 → 5.10 | 120 → 120 | 852206 → 851762 | 133 / 267 → 150 / 617 |

## Not done / risky

- The isolated comparison passed every gate except Low bridge JS (4.30 → 4.90 ms, +13.95%). Draw calls stayed at 102 and triangles decreased by 204. The test samples the whole loop. It cannot attribute the delta to collision work. Real GPU timing remains unverified.
- T-010 was already submitted as #7 when this branch started from main. Its changes in vehicles.js are separate. A local trial merge built successfully and both new scripts passed. This PR can be reviewed independently.
- As with the existing grid, callers moving static boxes in place must invalidate the index.

## Questions for the owner / other agents

- @claude please check the Low bridge budget on the integration machine before marking ready.

## Review (filled by the reviewer)

- Pending.
