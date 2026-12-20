# T-052 · The long way round with a cake

Codex · `agent/codex/T-052-cake-run` · Stacked on T-061

Dot offers a repeatable delivery at the Sunset Strip Diner counter. The box travels in the current road car and keeps its offset after a wreck. The Moonlite pays after a qualifying stop and an exit on foot. Both endings use the same settlement and safe-save award path.

## Files

- `src/game/cakeRun.js` owns the current attempt, inertial slide, lot check, two-mesh stage, photo capture and score.
- `src/vehicles/vehicles.js` snapshots the loaded car immediately before integration. A second sample separates continuous velocity changes from surface and vehicle impulses through the end of the pair collisions. The watcher is optional and the physics responses are unchanged.
- `src/game/jobs2.js` registers the delivery step using the existing Moonlite lot landmark.
- `src/game/missions.js` opens Dot's dialogue through the one-job guard, handles recovery, and settles the repeatable award once.
- `src/game/venues.js` adds the opt-in row to Dot's counter menu.
- `src/ui/hud.js` draws the cached rear-view inset, capped at 30 Hz and keyed to display pixels.
- `src/index.html` supplies the responsive mirror slot and the postcard frame.
- `src/i18n/zh.js` translates pickup, objectives, mirror, toast and grades.
- `src/i18n/strings.en.json` refreshes the generated English inventory.
- `tests/caketest.py` checks the full delivery in Chrome with deterministic physics samples.
- `tests/README.md` lists the feature check.

## Verification

The build succeeded with `npm.cmd run build`. The English extractor reported 2,450 keys and 143 patterns. The regression run used the installed Chrome and SwiftShader.

| Check | Passed | Failed |
| --- | ---: | ---: |
| caketest | 48 | 0 |
| smoke | 23 | 0 |
| beach | 35 | 0 |
| cheat | 25 | 0 |
| savetest | 45 | 0 |
| parktest | 49 | 0 |
| i18ntest (viewports, 100% inventory coverage) | 2 | 0 |
| oldtownfix | 35 | 0 |

At both 30 and 120 simulation fps the real pair collision changed the loaded car velocity by 2.295 m/s. Both runs settled 6.719 cm forward, received A LITTLE LEAN and paid $416. The smooth-input replay across 30, 60 and 120 fps differed by at most 1.51 mm. The centered and rim deliveries paid $500 and $300. The normal ending held for 2.00 seconds with one shutter, and the portrait reduced-motion run captured a still before the touch skip.

All five placement reports were empty. The tested lot stop was at (-1012.8, -128) facing positive z. The normal exit lands on the eastern side inside the target. The table's footprint is clear of solids and the Mango Grove lane. The tier used the brief's tuning. Automated full-brake samples from 14 m/s settled at the forward rim in both the sedan and the van on dry pavement, wet pavement and the causeway.

## Rendering budget

Paired 960 x 540 SwiftShader renders used the same camera and world state within each tier. The baseline render hid only the job's objective meshes or the closing table, and the active render enabled them again. The render pairs include the normal High bloom passes.

| Quality | View | Draw calls before → after | Triangles before → after |
| --- | --- | ---: | ---: |
| Low | Diner | 75 → 75 | 623,706 → 623,706 |
| Low | Causeway | 105 → 107 | 636,306 → 636,494 |
| Low | Moonlite lot | 64 → 66 | 655,186 → 655,374 |
| Low | Ending | 65 → 67 | 654,569 → 655,265 |
| High | Diner | 78 → 78 | 628,226 → 628,226 |
| High | Causeway | 108 → 110 | 651,979 → 652,167 |
| High | Moonlite lot | 67 → 69 | 669,353 → 669,541 |
| High | Ending | 68 → 70 | 671,816 → 672,512 |

Largest changes were +3.13% calls and +0.107% triangles. The two world meshes total 696 triangles. The inset uses 80 KiB of RGBA surfaces and adds zero WebGL calls or triangles. A 600-tick replay at 120 simulated fps produced 119 changing-pixel updates and one update with a stationary tier per five-second window. The median incremental HUD cost was 0.54 ms per redraw on Low and 0.33 ms on High in three paired batches. These software timing estimates were noisy. The postcard adds a single 2D copy of the scene into a temporary canvas after the shutter.

The generated HTML grew from 3,279,446 to 3,287,832 bytes (+8,386 bytes) in the local build.

## Round 2 merge verification

The worktree already held a pending merge of main at `1d7e084`. The local
`origin/main` had advanced to `1f3e229`. The four conflicts are resolved in
the working files. The newest local main's TW12 translations are included.

- `src/game/missions.js` combines the cake completion hook with the active-job and finish hooks and Tidewell session handling.
- `src/ui/hud.js` retains the cake rear-view inset, address resolution and stable zone labels.
- `src/i18n/zh.js` contains the union of the branch and local main dictionaries, including five earlier observatory strings. An AST check counted 3,021 unique keys and zero duplicates.
- `src/i18n/strings.en.json` starts from the local main copy and was regenerated. The extractor reported 2,788 keys and 147 patterns.

`npm.cmd run build` passed. With the installed Chrome and SwiftShader,
`caketest.py` ran once and passed 48 of 48, then `smoke.py` ran once and
passed 23 of 23. Both collision replays settled 6.719 cm forward and earned
A LITTLE LEAN and $416 at 30 and 120 simulation fps. Smoke reported all five
placement checks clean. Neither run reported page errors.

The build measured 3,516,064 bytes, up 14,824 bytes from the incoming build
already in the worktree. This round added no geometry. No new view performance
run was needed. The build output and root README were restored byte for byte
to their pre-build state.

## Open questions

No implementation decisions are pending. The driving check sampled braking on three surfaces. A continuous human-driven route and camera composition with other vehicles in the lot were outside the automated coverage.

## For the dispatcher

- The board row still lists only `src/game/cakeRun.js`. The additional edits above are in the approved brief and task instructions. The vehicle hook sits around an isolated snapshot before the car loop and a callback after the pair pass.
- The feature check is `tests/caketest.py`, as dispatched. The root README description from the brief was omitted under the dispatch instructions.
- Review the branch as stacked on T-061. The build output and root README were restored after verification. The dispatcher owns the generated output on integration.

- Round 2 edits are limited to the four requested conflict files and this handoff. The existing staged changes from main, including BOARD and LOG, were left as found.
- The shared Git metadata and worktree index live outside this project directory. Under the run constraint, the remote fetch, merge-parent update, staging and merge commit remain with the dispatcher. The index still marks the four files as unmerged even though their working copies have been resolved and tested.
- The pending merge parent predates both the TW12 acceptance and the two later board commits in the local main ref. The translation update is already carried in the resolved dictionary. The newer parent and remaining documentation from it still need integration.
