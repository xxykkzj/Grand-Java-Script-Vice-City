# T-083 Marigold return timetable

Agent Codex · Branch `agent/codex/T-083-marigold` · Ready for review

## What changed

- `src/vehicles/boats.js` carries the hull's position into the return leg. A ketch inside the bridge buffer finishes clearing the span before it turns, and one waiting south of the span can turn back from the holding point. Timetable placement still handles initial placement and clock seeks.
- `src/world/environment.js` exposes the last simulated clock advance, including fast-forward, for the timetable's seek check.
- `tests/marigold.py` tests the 22:00 transition at 1× with a delayed lift, at 15×, and after the in-game night skip. Each test checks horizontal displacement, clearance before turning, open-span passages and one log entry per crossing. The accelerated scenarios resume 1× at 22:30 so the test observes the full return before midnight.

## Verification

I built both revisions with `npm run build` using installed dependencies and ran the browser checks offline with the specified local Chrome and SwiftShader. The baseline build was from worktree HEAD, which matched local `origin/main`.

- `marigold.py` baseline 25 passed, 3 failed. The largest steps were 136.378 m at 1×, 137.333 m at 15×, and 66.667 m on the night skip.
- `marigold.py` fixed 28 passed, 0 failed. The largest step was 0.333 m in each scenario at 30 Hz, within the 10 m/s limit.

- `savetest.py` 69 passed, 0 failed, including T-081's stationary rental clearance, first idle tick, and moving rental checks.
- `bridgetest.py` 20 passed, 0 failed.

## Performance

Measured with the `viewperf.py` harness at 480 × 270 with seed 83. The return sample advanced the clock at 15× from 18:00 and held the boat and span at the first 22:00 frame for measurement. Both builds returned empty placement-check results on both tiers.

| View | Tier | Draw calls before → after | Triangles before → after |
| --- | --- | ---: | ---: |
| Driftwood at the return transition | Low | 79 → 79 | 626,978 → 626,978 |
| Driftwood at the return transition | High | 113 → 113 | 721,296 → 721,296 |
| Standard Driftwood view | Low | 62 → 62 | 650,286 → 650,286 |
| Standard Driftwood view | High | 69 → 70 | 698,079 → 698,079 |

All eight geometry comparisons passed the +10% budget. Software frame timings varied between runs. The build grew by 176 bytes, from 3,302,639 to 3,302,815 bytes.

## Open questions

None.

## For the dispatcher

- Unfinished work. None for this task.
- Files outside the claim. This handoff is the only additional deliverable. The build temporarily regenerated the HTML and music credits and used scratch files under `dist/`. The tracked build outputs were restored and the scratch files removed.
- Gaps in the brief. None.
