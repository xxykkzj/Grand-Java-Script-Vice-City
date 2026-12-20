# T-085 Slalom handoff

Branch `agent/codex/T-085-slalom`

## Changes

- `src/game/park.js` keeps an active run ticking and checks each movement segment while the helm camera or album is open. Leaving or switching boats cancels the run and clears the previous position.
- `tests/parktest.py` samples the course at 30 Hz with movement capped at 15 m/s. It checks a clean first run through an open album, the $500 prize, both records after Continue, and an equal replay with no prize.
- `tests/r004fixes.py` raises the helm camera using touch and keyboard in separate runs. Each test checks two seconds of real boat simulation, one gate counted before the camera closes, no catch-up crossing, and a fresh position sample after leaving the helm.

## Verification

- Main at `6d235f2` passed 37 of 43 checks in `tests/r004fixes.py`. The six failures were the timer, crossing on close, and departure assertions for both control modes. In each camera run the boat moved 19.70 m, with the timer at 0.03 s and ring 1 until the camera closed. The later main commit `1a76f3e` only changed the board.
- A focused main replay at the old fixture cadence paid $500 for a 0.53 s run. Continue restored neither record, and the same replay paid $500 again. The loader still requires a time greater than one second.
- The bounded fixture on main measured 11.13 s with the album leg and 11.53 s on the same route with the album closed. The equal-run check therefore fails on main.
- On the fix, `python tests/parktest.py` passed all 51 checks. Both clean runs took 11.53 s. Continue restored best and last, and the rewards were $500 and $0. The five placement checks returned empty failure lists.
- On the fix, `python tests/r004fixes.py` passed all 43 checks. With each input mode the camera leg moved 19.70 m, advanced the timer from 0.03 s to 2.03 s, and advanced the next ring from 1 to 2 before closing. Both browser suites reported zero page errors and used the installed Chrome with SwiftShader.
- `npm.cmd run build` passed on main and on the fix. The rebuilt HTML grew from 3,280,830 to 3,280,858 bytes (+28 bytes).
- JavaScript and Python syntax checks, the i18n catalogue check, and the diff whitespace check passed.

## Performance

`python tests/viewperf.py --views marsh --seed 85 --frames 20 --warmup 10` passed all four rendering budget comparisons between main and the fix. The SwiftShader run used a 960 × 540 viewport.

| Setting | Draw calls | Triangles | JS ms | Frame p50 / p95 ms |
| --- | --- | --- | --- | --- |
| Low | 76 → 76 (0%) | 662,418 → 662,418 (0%) | 5.25 → 5.30 | 336.35 / 387.90 → 290.95 / 387.90 |
| High | 80 → 81 (+1.25%) | 748,590 → 748,590 (0%) | 4.75 → 5.55 | 230.30 / 248.70 → 348.45 / 393.80 |

## Open questions

- None.

## For the dispatcher

- The build regenerated `dist/index.html` and `README.md`. Both were restored to their original bytes.
- No changes outside the three claimed files and this handoff are needed.
- Frame and JS times are advisory under SwiftShader. Physical devices and the full regression matrix were outside this run. The checks used existing local dependencies and required no network access.
