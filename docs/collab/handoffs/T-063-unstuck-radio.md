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

## Round 1

### CI crash and T-080

The stack in the supplied CI log ends in the test immediately after Continue. The visible title already follows `createBoats` and `ensureOwned`. Continue runs synchronously on click. When the loaded world has no boat, restoring on foot is valid and `game.vehicle` stays null. The game already checks for missing or inactive boats and uses a checked location before boarding.

The two old fixtures used page-wide init scripts guarded by session storage. They stayed registered for every later reload. With the guard missing, the motel script removed the current slot and installed the $250 fixture again. The version 6 script could then set `slot.v` on a missing slot. Only the test performs that assignment.

I replayed the original init scripts in Chrome against the pre-fix build. A successful save stored $12,345 with the grant flag set. A normal reload kept both. Removing just the motel guard before reloading reproduced the $250 migration and the $150,000 balance. Repeating this after seeding the Zipfin also loaded the motel, with no owned boat and a null vehicle. This demonstrates the failure mechanism. The trace does not identify why the guard was absent on the runner.

I found a separate progress-loss path in the game. After continuing the old motel slot, live cash was $150,000. A profile-only save under heat wrote $250 with the grant flag already set. The next load would skip the grant. The old code updated live cash without updating the retained world.

- `src/game/saves.js` now updates the retained cash and flag together and writes them on Continue, combining that write with any boat repair. Schema 7 stays unchanged.
- `tests/savetest.py` stages each fixture once in the outgoing page using the existing import guard against unload writes. The spend and reload path still runs ordinary save handlers. Assertions check the profile-only write, spent balance and grant flag on disk, loaded balance before cancelling New Game, and boat ownership before Continue. The first physics tick stays under test control. No sleeps or retries were added.

### Local verification

I ran the installed Chrome with SwiftShader against a fresh `npm run build` in this worktree. Each suite reported zero page errors.

| Run | Passed | Failed |
| --- | ---: | ---: |
| `python tests/savetest.py` solo 1 | 57 | 0 |
| Solo 2 | 57 | 0 |
| Solo 3 | 57 | 0 |
| Concurrent with `python tests/smoke.py` | 57 | 0 |
| Concurrent smoke suite | 23 | 0 |

The concurrent processes launched together. Smoke exited successfully at 31.7 s while savetest was still running. Savetest exited successfully at 100.2 s.

Round 1 built at 3,280,157 bytes, up 23 bytes from the pre-round build of 3,280,134. I repeated the short `viewperf.py` run above with `--views key-east street`. All eight calls and triangles comparisons passed with 0% change. Each tier returned six empty placement results on both builds.

| View | Low calls / triangles before → after | High calls / triangles before → after |
| --- | --- | --- |
| key-east | 106 / 870928 → 106 / 870928 | 141 / 989933 → 141 / 989933 |
| street | 76 / 621858 → 76 / 621858 | 109 / 717310 → 109 / 717310 |

## For the dispatcher

- Round 1 folds in T-080. Only saves, savetest and this handoff changed this round. The four local runs passed. The hosted Linux runner remains unverified.

- The review body labels the radio issue #10. Its #7 concerns cake scoring. The decision, board row and task description all name the radio, so this change covers the radio and #1.
- Unstuck lives in the claimed saves file. The requested regression suite and this handoff are the only additions outside the two source paths on the board.
- Local verification only. No hosted run, hardware timing or full test matrix. No commits, board edits or log updates.
