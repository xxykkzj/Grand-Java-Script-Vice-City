# T-063 · Watercraft recovery and the radio after REWIND

Codex · agent/codex/T-063-unstuck-radio · ready for review

## What changed

- `src/vehicles/boats.js` shares the marine collision response with a read-only hull query. It tests the oriented row of circles against seawalls, boxes, round obstacles, solids and props. Sampling, saved poses, berths and boarding use that query. Old positions keep their heading during a nearby water search.
- `src/game/saves.js` rechecks recovery points, repairs the boat and matching player position when continuing, importing or serializing a slot, and writes the correction back on Continue. Schema 7 stays unchanged. The radio now exposes the selected theme only while the perk is unlocked.
- `tests/savetest.py` covers the two wet Zipfin poses at the east wall, a blocked berth, a deck passenger, the first stationary physics tick, job count preservation and both radio choices across REWIND and re-unlock.

## Checks I ran

Local offline build with `npm run build` and the installed Chrome with SwiftShader. Run each suite with `python tests/<name>.py` after building. Checks include the disk coordinates before any frame can conceal a collision and a zero-throttle step of 1/30 s.

| Suite | Passed | Failed |
| --- | ---: | ---: |
| savetest.py | 54 | 0 |
| unstuck.py | 12 | 0 |
| cheat.py | 25 | 0 |
| waterfronttest.py | 75 | 0 |
| Total | 166 | 0 |

I reran savetest and the performance comparison after moving job count restoration ahead of the repair write. The other three suites ran before that ordering adjustment.

The clean source build measured 3,278,687 bytes and the final build 3,280,134 bytes (+1,447). The original checked-out HTML was 3,284,373 bytes. Both build outputs in the working tree were restored.

## Performance

I ran `python tests/viewperf.py --seed 5 --width 480 --height 270 --frames 5 --warmup 5 --views key-east west-wall bridge street` before and after, comparing with `--baseline`. Each entry is median calls / triangles. The six placement checks returned empty lists on both tiers in each build.

| View | Low before → after | High before → after |
| --- | --- | --- |
| key-east | 106 / 870928 → 106 / 870928 | 141 / 989933 → 141 / 989845 |
| west-wall | 108 / 839639 → 108 / 839735 | 128 / 908343 → 128 / 908331 |
| bridge | 107 / 634389 → 107 / 634485 | 121 / 712806 → 121 / 712794 |
| street | 76 / 622326 → 76 / 622302 | 107 / 716594 → 107 / 716570 |

All 16 comparisons passed the +10% limit. Calls stayed flat and the largest triangle increase rounded to +0.02%. Software timing varied widely, including High west-wall median JS 6.6 → 13.9 ms and frame gap 163.7 → 291 ms. The short run supports only the geometry comparison.

## Limits and questions

- The water search samples 32 directions on expanding rings and bisects clear candidates to 1 mm along the sampled rays. It approximates the nearest point around irregular obstacles. A checked berth is the fallback if no nearby water is found. Moving traffic can still move boats during play.
- The preset preference lasts for the current session. REWIND locks playback immediately, earning the perk again restores the previous on/off choice, and New Game clears it. No persistent preference field was added.
- No open questions.

## For the dispatcher

- The review body labels the radio issue #10. Its #7 concerns cake scoring. The decision, board row and task description all name the radio, so this change covers the radio and #1.
- Unstuck lives in the claimed saves file. The requested regression suite and this handoff are the only additions outside the two source paths on the board.
- Local verification only. No hosted run, hardware timing or full test matrix. No commits, board edits or log updates.
