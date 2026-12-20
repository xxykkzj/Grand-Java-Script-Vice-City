# TW5 Tidewell boat routes

Agent Codex · Branch `agent/codex/TW5-tidewell-boats`

## What changed

- `src/vehicles/boatmodels.js` takes the sailB waypoints from `TIDEWELL.water.sailB`. Round 2 moved the ferry's two west waypoints from z −218 and −252 to z −258 and −288 so its wide turn clears Solano's north shore. All seven x coordinates, the other five ferry waypoints, its speed and the dolphin turn are preserved.
- `tests/tidewellboats.py` uses the built game's boat and bascule updates at fixed 20, 30 and 60 Hz. Each case starts at the boat's home and targets five complete laps. A second run at each rate holds a player helm target ahead for six seconds on each closing leg. The test checks completion, slowdown, a conservative swept hull bound against TW1, current depth across the hull at up to 2 m sample spacing with a 0.20 m draft margin, and bridge warnings and horn requests.

## Verification

- `npm run build` passed before and after the ferry edit. The generated HTML was 3,305,917 bytes on both builds (+0 bytes for the ferry edit, +3,250 bytes for TW5 overall).
- `python tests/tidewellboats.py` on local Chrome with SwiftShader passed 26 of 26 checks. All 24 route scenarios completed five laps and cleared the TW1 shore by at least 10 m. There were zero bridge warnings and horn requests and no page errors.
- `python tests/smoke.py` passed 23 of 23 checks, including all five placement probes and no page errors. Both requested scripts ran once in Round 2.
- The Round 1 `node --test tests/tidewellframe.mjs` passed 3 of 3.

| Route | Minimum swept shore clearance | Minimum sampled depth | Required depth | Scenarios passed |
| --- | ---: | ---: | ---: | ---: |
| ferry | 523.11 m | 1.83 m | 1.60 m | 6/6 |
| sailA | 61.30 m | 2.39 m | 0.70 m | 6/6 |
| sailB | 25.67 m | 79.40 m | 0.70 m | 6/6 |
| fisher | 574.04 m | 2.03 m | 1.10 m | 6/6 |

The original ferry reached 0.00 m depth in every scenario. A 30 Hz replay first sampled zero at about (−779.36, −149.97) during the turn onto the first leg. At 20 Hz with a clear run it completed two closing legs within the replay limit. The same six ferry scenarios reproduced these results in the baseline build.

In a local run of the game's steering code, five clear laps at 30 Hz took 1,499.1 s before the ferry correction and 1,498.3 s after it. In the full browser replay, the ferry's lowest depth with a player ahead was 2.18 m.

At 30 Hz with a clear run, sailB's minimum swept clearance improved from 5.07 m to 25.67 m, and bridge warnings fell from four to zero.

### Rendering budget

`python tests/viewperf.py --tidewell --seed 19 --warmup 4 --frames 6` ran at 960 × 540 in Chrome with SwiftShader. In Round 1 all 176 baseline comparisons and 128 frozen TW1 checks passed. The table shows that round's largest percentage increase per tier for each metric across the 44 views.

| Tier | Metric | View | Before | After | Increase |
| --- | --- | --- | ---: | ---: | ---: |
| Low | Draw calls | Lagoon | 74 | 76 | 2.70% |
| Low | Triangles | Tidewell east, rain, open | 627,042 | 632,162 | 0.82% |
| High | Draw calls | Tidewell Lagoon, sunset, closed | 124 | 128 | 3.23% |
| High | Triangles | Tidewell east, rain, open | 640,823 | 643,251 | 0.38% |

The Round 2 tour completed before the requested checks were narrowed to the two suites above. All 176 paired comparisons and 128 frozen TW1 checks passed.

| Tier | Metric | View | Before | After | Increase |
| --- | --- | --- | ---: | ---: | ---: |
| Low | Draw calls | Driftwood | 61 | 62 | 1.64% |
| Low | Triangles | Tidewell east, noon, open | 624,090 | 629,394 | 0.85% |
| High | Draw calls | Tidewell Lagoon, sunset, closed | 124 | 127 | 2.42% |
| High | Triangles | Lagoon | 774,402 | 785,202 | 1.39% |

## For the dispatcher

- The ferry correction uses the existing waypoints and steering. It needs no data changes outside `src/vehicles/boatmodels.js`.
- TW8 owns the recheck against built solids and the activated bed. The test carries that TODO. Floor-device measurements were outside this desktop verification.
- Files outside the claim touched temporarily during verification were `dist/index.html` and `README.md`. Both were restored byte for byte, and the temporary `.tw5-local/` directory was removed. No dependency installation or network access was needed.
- Before the check list was narrowed, a `marigold.py` run passed 11 of the 13 reported checks, including all seven ketch crossing checks. The keeper's log touch and open interactions failed. The retry was discontinued when the verification scope changed.
