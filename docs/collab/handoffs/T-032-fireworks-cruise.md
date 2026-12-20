# T-032 Fireworks cruise

Branch `agent/codex/T-032-fireworks-cruise`

## What changed

Two A7 cruise boats sail half a lap apart across the water south of the old town. Each waits at the gangway by the east ladder at Driftwood Pier. A $20 fare boards the boat. The existing deck controls and seat system let the player use both decks, sit and skip to 22:00. Pressing E underway requests an exit at the next Driftwood stop. Touch offers the same actions.

The boats wait at two separate offshore viewpoints and turn toward the bay show. On a show night, a player who skips time aboard gets the show once the cruise reaches its viewing position. The first time the player looks toward the fireworks from the upper deck during the hold, Sunny's line appears once per page session. The fare uses the existing cash persistence path. There is no saved ticket or schema change.

Each boat uses A7's hull and neon with T-031's lighting clock and existing halo batch. Five seated passengers per boat use the shared sitting pose and are baked into the hull geometry. The quiet original synth loop uses the mixer's record bus with distance attenuation and stereo pan from the DJ booth.

## Files

- `src/actors/cruise.js` adds the route, gangway, fare, passengers, positional music and viewing line.
- `src/vehicles/boats.js` wires the ships into the fleet, wakes, lights, existing deck and seat system, keyboard and touch interactions.
- `src/world/fireworks.js` adds the boarding readiness and viewing hooks.
- `tests/cruisetest.py` adds the dedicated cruise regression because the existing browser tests do not exercise a moving public ride.

## Verification

- `npm.cmd run build` passed. The generated HTML grew from 3,494,884 to 3,511,681 bytes (+16,797 B).
- `python -B tests/cruisetest.py` passed 21/21 in Chrome with SwiftShader. The first run passed 15/21 and exposed a stair collision and insufficient clearance by pier fixtures. After those fixes, the second run passed 20/21. The full-loop check then passed with a timeout long enough for the revised route.
- `python -B tests/smoke.py` passed 23/23, including all five placement probes.
- `python -B tests/viewperf.py --width 480 --height 270 --warmup 8 --frames 6 --seed 19` completed all 24 samples, 12 each on Low and High. Each tier passed its placement checks. Several consecutive views reported identical renderer counts during progressive loading, so the fully loaded, paired samples below are the geometry comparison.
- `node tools/i18n-extract.mjs --check` reports 12 new keys missing from the checked-in index. See the dispatcher section.

### Draw calls and triangles

Frozen frames at the viewing stop with both boats in view, sampled with the cruise meshes hidden and visible on the same frame. The Low and High comparisons stayed below the 10% limits. The night captures increased at most 2.80% in draw calls and 1.40% in triangles.

| Quality | View | Draw calls before → after | Triangles before → after |
| --- | --- | ---: | ---: |
| Low | Viewing stop, day | 140 → 142 | 870,552 → 880,726 |
| Low | Viewing stop, night | 143 → 147 | 874,712 → 886,958 |
| High | Viewing stop, day | 140 → 142 | 872,766 → 882,940 |
| High | Viewing stop, night | 143 → 147 | 876,926 → 889,172 |

## Open questions

- None.

## For the dispatcher

- Regenerate `src/i18n/strings.en.json` with `node tools/i18n-extract.mjs` before the branch's Build check. The generated catalog is outside the task's claim. The 12 keys cover the new prompts, fare messages and Sunny line.
- The build temporarily wrote `dist/index.html` and `README.md`. Both were restored and verified against Git. The handoff is the only deliverable outside the four claimed files.
- The shell approval request failed when deleting `.cruise-checks/`. This untracked directory contains the local view performance JSON and Node's temporary compile cache. It can be removed after reviewing the data.
- No dependencies or network access were needed. Hardware frame timing was outside the requested SwiftShader run.
