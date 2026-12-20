# T-093 Drive GPS around the marina office

Branch `agent/codex/T-093-gps-marina`

## What changed

- `src/game/nav.js` connects the east apron to Dockside Road along the south quay. The drive grid had omitted both stretches, so the nearest drive cell to Marisol’s checkpoint was at Dockside Road, across the office. The router replaced that grid start with the actual checkpoint and drew straight to the next cell. The new connection keeps the route in the drive grid from the checkpoint. The map, chevrons and turn guidance all consume the resulting path through the existing GPS code.
- `tests/tidewellstory.py` removes the expected-failure mark and the scripted quay detour. The timed replay starts a sedan at the actual outdoor checkpoint and follows live GPS through all three rings. The regression checks the displayed line against the office footprint, the next turn and the presence of chevrons.

## Verification

| Command | Passed | Failed | Exit |
| --- | ---: | ---: | ---: |
| `npm.cmd run build` | 1 | 0 | 0 |
| `python -B -u tests/tidewellstory.py` | 71 | 0 | 0 |
| `python -B -u tests/tidewelltest.py` | 39 | 0 | 0 |
| `python -B -u tests/smoke.py` | 23 | 0 | 0 |

Each suite ran once with local Chrome and SwiftShader and reported zero page errors. All five smoke placement probes were empty.

At the checkpoint, the previous route ran from (−809.4, 128) to (−877.5, 129.5) through the office. The new route goes via (−817.5, 141.5) and (−877.5, 141.5) before reaching Sawgrass Lantern Turn at (−880, 309). Sampled road coverage was 100% and the HUD read “TURN RIGHT IN 20 M”. The replay waited 4.47 s for the Lagoon lift and triggered the final ring at 81.50 s with 188.50 s remaining.

There is no added scene geometry. At departure, the existing GPS mesh submits 1 draw call and 84 triangles before and after on both Low and High, calculated from the 21 visible instances and 4 triangles per chevron. The live story check observed 21 chevrons and passed all eight existing Low and High render checks. The route adds 0% to draw calls and triangles. No viewperf run was needed.

The rebuilt HTML was 3,584,248 bytes versus the original worktree copy’s 3,589,944 bytes. With line endings normalized to LF, the build grew by 64 bytes. Both the HTML and README generated during the build were restored byte for byte.

## For the dispatcher

- Open questions and unfinished checks are none. The build and the requested Chrome checks used local dependencies.
- This handoff is the only persistent change outside the claimed source and test paths.
