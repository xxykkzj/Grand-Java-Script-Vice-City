# T-084 No lift under a tank

Branch `agent/codex/T-084-lift-tank`

## Changes

- `src/world/lanternCauseway.js` checks the separately stored tank when the bascule is about to move from warning to opening. A driven or parked tank on the deck keeps the bridge waiting within the existing warning timeout. All lift requests use this clearance decision. The calling car's gate allowance and the swimmer and wreck exemptions still apply.
- `tests/r004fixes.py` checks Driftwood and Lagoon with boat proximity, a boat horn, the player's car horn, and a timed debug request. Each case verifies zero lift during the warning and a full lift after the tank leaves. The timed case puts the tank on the deck after the warning starts and holds it there past the request timer.

## Verification

- `npm run build` passed for the baseline and the fix. The built HTML went from 3,516,786 to 3,516,865 bytes (+79 bytes).
- `python tests/r004fixes.py` passed 59 checks and failed 0, including all 8 tank checks.
- `python tests/lanterntest.py` passed 54 checks and failed 0.
- `python tests/smoke.py` passed 23 checks and failed 0.
- Each suite ran once, sequentially, in local Chrome with SwiftShader. All three reported zero page errors. The five placement checks returned empty failure lists.
- The clearance predicate adds zero draw calls and zero triangles at equivalent bridge states on Low and High. This follows from the code change. No geometry or models were added, so `viewperf` was skipped under the task rule.

## Open questions

None.

## For the dispatcher

- The build regenerated `dist/index.html` and updated `README.md`. Both were restored byte for byte. The handoff is the only final change outside the claimed files. T-091's rail handling required no edit to `src/vehicles/vehicles.js`.
- The tested branch already includes T-091 (`1fee408`). The local `origin/main` reference advanced nine commits during the task. Those commits have no changes to the claimed files. The test results are for this worktree at its current base.
- The command approval service rejected cleanup of the ignored `node_modules/.t084-verification/` directory with `approval request failed`. It holds temporary build backups and browser or runtime files from this run.
- The checks used installed dependencies offline. No brief items remain open.
