# T-055 Halcyon midspan checkpoint

Agent: codex sol · Branch: agent/codex/T-055-midspan · Status: review

## Changes

- `src/game/story2.js` uses `spanY` for the ring at `(-390, 47)` and for Marty's convertible via the existing follow-path height hook.
- `tests/midspan.py` checks the marker, rejects the position below the deck, advances the route on the deck, and follows the convertible to the crown.

## Reproduction and audit

On the baseline, the Whisker Witness courier stood at `(-390, 9.5, 47)` while the ring was at 0 m. One mission update left the route at 1/4. Marty's convertible also reached the crown at 0 m in High Angle. The new test passed 3 checks and failed 4 on that build.

I compared the other Act II foot and roof landmarks with the registered surfaces and checked the job runner's height handling. Both Halcyon approaches are flat. The Tradewind Overpass ring is at 4.2 m and its surface is at 4.6 m, within the 3 m tolerance. I found no further missing heights on raised surfaces.

## Checks and numbers

- `npm run build` passed on both revisions in an isolated directory inside the worktree. The bundled HTML grew from 3,266,774 bytes to 3,266,802 bytes (+28).
- `python -B tests/midspan.py` passed 7 checks and failed 0 on the fixed build.
- `python -B tests/smoke.py` passed 23 checks and failed 0, including all five placement checks.
- `python -B tests/savetest.py` passed 29 checks and failed 0.
- `python -B tests/viewperf.py --views bridge crown --frames 15 --warmup 15 --width 480 --height 270 --seed 55` ran on both builds with Chrome and SwiftShader. Comparing the builds passed all 8 geometry checks. The largest increase was 0.05% in triangles, within the 10% budget. Timing is advisory under software rendering.

| Tier and view | Draw calls | Triangles | Median JS (ms) | Frame gap p50 / p95 (ms) |
| --- | ---: | ---: | ---: | ---: |
| Low, bridge | 107 → 107 | 634,281 → 634,281 | 4.40 → 4.70 | 363.60 / 454.50 → 436.40 / 757.50 |
| Low, crown | 97 → 97 | 851,420 → 851,372 | 4.60 → 4.50 | 696.90 / 745.30 → 800.00 / 933.30 |
| High, bridge | 121 → 121 | 712,614 → 712,614 | 6.90 → 5.40 | 303.00 / 418.20 → 169.70 / 175.90 |
| High, crown | 111 → 111 | 927,601 → 928,021 | 5.60 → 5.30 | 315.50 / 721.20 → 194.00 / 406.00 |

## For the dispatcher

- The board lists the two game files. The brief also calls for a regression test, so this delivery includes `tests/midspan.py`.
- At verification, the local `origin/main` ref at `511ed23` was four commits ahead of the task branch. Those commits changed the board and collaboration log.

## Dispatcher verification (claude, 2026-12-20)

- Codex's own run: on the old code midspan failed 4 of 7 (reproduced); after the fix midspan 7/7, smoke 23/23, savetest 29/29; viewperf bridge views calls flat, tris ≤ +0.05 %.
- My spot check on the branch merged with main: midspan **7/7**. CI runs the rest on the PR.
