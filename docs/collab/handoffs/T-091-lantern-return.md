# T-091 · Lantern Causeway return traffic

## What changed

- `src/world/palisade.js` moves Cove Splash 12 m east onto the South Cove Plaza approach. Its 2.2 m back face previously crossed the causeway centreline at z 150.5 and stopped northbound cars. The ramp keeps its heading, length, height and landing zone.
- `src/vehicles/vehicles.js` reflects only the velocity into a boundary. The previous response multiplied both horizontal components by −0.3 on a diagonal parapet. At Lantern Key this repeatedly reversed the bus's speed along the deck and left it crawling at roughly 0.25 m/s. The correction still resolves every body circle against the same boundaries.
- `tests/lanterntest.py` uses a bus for the Driftwood stop check and compares its nose with the expected nose position. LC6 uses the 4.4 m sedan's centre as the stop station, so the target nose is 2.2 m beyond that station on this straight approach. The check keeps the 1 m tolerance and two-second wait, checks the gate clearance at the nose, and verifies that the bus crosses once the bridge closes.

## Round 2 verification

Built and ran each suite once, in order, on `agent/codex/T-091-causeway-return` at `ed45609` with the worktree changes. The suites used the installed Chrome with SwiftShader.

| Check | Passed | Failed |
|---|---:|---:|
| `npm run build` | 1 | 0 |
| `python tests/lanterntest.py` | 54 | 0 |
| `python tests/tidewelltest.py` | 19 | 0 |
| `python tests/smoke.py` | 23 | 0 |

The bus stopped at 0 m/s for 78 frames (2.6 s) with its centre at s 615.3 m. Its nose reached s 620.847 m, 0.48 m short of the s 621.329 m target and 6.25 m before the gate. It reached s 792 m after the bridge closed. Both sedans completed all 34 waypoints, and the bus completed all 12 waypoints over Lantern Key and the arch. All three recorded zero wet frames. All five placement checks passed, and the suites reported zero page errors.

The branch build emitted 3,472,766 bytes, 5,671 B smaller than the 3,478,437-byte tracked HTML on this branch. The round 2 Python assertion is outside the game bundle and adds zero draw calls and triangles on Low and High.

## Round 1 verification

The first round used a temporary source copy of local `origin/main` at `012408c` with the two game fixes. That revision included A11, TW13 and LC6. Before editing, a focused run reproduced the return-car and bus stalls on that revision.

| Check | Passed | Failed |
|---|---:|---:|
| `npm run build` on the main snapshot, baseline and patched | 2 | 0 |
| `python tests/lanterntest.py` | 53 | 1 |
| `python tests/tidewelltest.py` | 19 | 0 |
| `python tests/smoke.py` | 23 | 0 |

The return sedan went from 33 reached waypoints and a stop at (504, 150.5) to
all 34 waypoints and a finish at (505, 104.8). The bus went from stopping
at waypoint 6 near (461.8, 320.5) to all 12 waypoints, finishing at
(188.4, 428.5) after reaching the 7.4 m arch crown. The forward sedan passed
all 34 waypoints. All three had zero wet frames with the fix. The separate
Cove Splash probe registered a clean 17.7 m jump and saved the stunt.

The assigned branch also built successfully in round 1. The main snapshot HTML grew from 3,477,567 to 3,477,621 bytes (+54 B).
The fix adds no geometry or materials, and the physics change adds no rendering
work. The existing ramp moves within its Palisade batch. Per-view counts were
not benchmarked under the task's geometry-only viewperf rule.

The original centre-based assertion accounted for the single failure. A separate
bus probe on the tracked main HTML and the patched build stopped at the same
s 615.3 m at zero speed and resumed after the bridge closed.

## For the dispatcher

- The build temporarily regenerated `dist/index.html` and `README.md`. Both were restored byte for byte, and the temporary Node compile cache was removed.
- Open questions, unfinished checks, and brief misses: none. The checks used installed dependencies and required no network access.
