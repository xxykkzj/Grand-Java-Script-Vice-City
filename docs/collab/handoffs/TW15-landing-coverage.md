# TW15 · Tidewell landing coverage

## What changed

- `tests/tidewelltest.py` drives a bus the length of Lantern Causeway in each direction, including the T-091 return. The sedan still crosses both Tidewell joins both ways. The courier traverses both walkways at each seam and both marked crossings at the Market junction.
- The swimming checks start airborne in the water just beyond the edge, at the approach height or the actual raised leaf height. Each case uses live swimming and climbing. It must offer the climb prompt, land dry, stay below the 150 m current onset and 205 m outer limit, and show no abrupt relocation. The suite also rechecks seven quays and four Lagoon exits separately.
- The boat check plans a wet route to the repair berth and helms a runabout there through the raised Lagoon lift. The Continue checks load schema 7 snapshots from before the shoreline changed. The sedan stays on the former deck alignment, and the saved scooter moves into nearby water with the player and rewritten slot aligned. Both hold on the first idle tick.
- `tests/tidewellstory.py` drives from the initial spawn to East Gate, then walks to the four public counters and the tank lift door. A runabout reaches Coral Reef Marker and Prop Barge Stern inside the live story radii. The Reels on Wheels replay starts beside Seaglass Marine and takes all three rings with the actual story timer running through the lift delay. The earlier Continue, retry, photos and payouts stay covered.

## Known failure

The road replay starts the sedan on the marina apron and follows the quay to Dockside Road. The separate GPS assertion logs the following board row for the direct route from Marisol’s outdoor checkpoint.
The first GPS segment ran from (−809, 128) to (−877, 130), through the office.

| ID | Task and acceptance | Owner | Status | Branch | Files to claim | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| TBD | Route drive GPS around the marina office from Marisol’s outdoor road checkpoint to Sawgrass Lantern Turn. The first displayed segment clips the office footprint. | open | todo | — | `src/game/nav.js`, `tests/tidewellstory.py` | TW15 |

## Verification

Local Chrome ran with SwiftShader and installed dependencies. No network access was required. The PowerShell policy blocks the npm script shim, so the build used `npm.cmd run build`.

| Final command | Passed | Failed | Known failures | Exit |
| --- | ---: | ---: | ---: | ---: |
| `npm.cmd run build` | 1 | 0 | 0 | 0 |
| `python -B -u tests/tidewelltest.py` | 39 | 0 | 0 | 0 |
| `python -B -u tests/tidewellstory.py` | 70 | 0 | 1 | 0 |
| `python -B -u tests/smoke.py` | 23 | 0 | 0 | 0 |

All five smoke placement probes returned empty arrays. All three suites reported zero page errors. The retained story render checks passed at both tiers. Inlet was the largest relative increase across their existing feature toggles on both tiers, from 73 to 76 calls and 655,933 to 658,707 triangles.

The timed drive reached the three rings in 18.5 s, 77.4 s and 79.5 s. It waited 4.5 s at the raised lift and crossed with the lift closed and both barriers intact. The final ring triggered with 190.4 s remaining, including the earlier ring bonuses.

Earlier `tidewelltest` runs reported 30/35, 38/39 and 38/39 while correcting the walkway targets, east-approach swim route and berth approach and timeout. Earlier `tidewellstory` runs reported 17/27 and 27/29 before aborting. Corrections kept the player at the completed drive on dismount, used the marina apron approach, and recognized that the last ring advances directly to the photo step and resets the ring index during the radio dialogue.

The rebuilt HTML was 3,516,786 bytes, down 5,704 bytes from the 3,522,490-byte worktree copy. The test changes are outside the game bundle and add zero draw calls and triangles on Low and High. No viewperf run was needed.

## For the dispatcher

- Open work is the GPS case above. The story replay uses the same outdoor checkpoint and an adjacent driveable parking position for the sedan. The offshore checks use the real landmark positions and trigger radii to prove reachability.
- The build regenerated `dist/index.html` and `README.md` temporarily. Both were restored byte for byte. The handoff is the only new file outside the two tests.
