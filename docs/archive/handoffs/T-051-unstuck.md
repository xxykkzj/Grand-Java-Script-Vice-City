# T-051 Get unstuck: handoff
Agent: codex · Branch: agent/codex/T-051-unstuck · Status: review

## What changed
- `src/ui/touch.js` adds GET UNSTUCK above RESUME, keeps physics paused through the 350 ms fade and lets Tab and Space reach the buttons. The gear and Pause key open the panel.
- `src/game/saves.js` samples safe positions from `tick` every second. `unstuck` moves the player and their current vehicle together for free. Snapshot and restore use the full surface height, vehicle collision circles, static solids and props. Schema 7 is unchanged.
- `src/i18n/strings.en.json` regenerates the English index, including existing source line shifts.
- `src/i18n/zh.js` adds 脱困.
- `tests/unstuck.py` covers the real button, two 5 m drops in Palisade, cost, a jet ski, a building, the stored coordinates, Continue and recovery before the first sample.
- `docs/collab/handoffs/T-051-unstuck.md` records validation and remaining host checks.

## How to check
Run on the host with the usual Chrome and Playwright setup, from the project root.

```powershell
npm run build
python tests/unstuck.py
python tests/savetest.py
python tests/smoke.py
python tests/i18ntest.py
python tests/cheat.py
python tests/herotest.py
python tests/palisadetest.py
python tests/palisadeplay.py
```

- Smoke includes the five placement checks. For a manual check, pause on a slope, switch languages, then activate GET UNSTUCK by touch or keyboard. Check that motion stops and cash stays unchanged.
- For the Low and High comparison, run `python tests/viewperf.py --out before.json` on the base build and `python tests/viewperf.py --baseline before.json --out after.json` on the new build.

## Numbers
- Offline Node checks passed 32/32 using the actual layout, roads, surfaces, collision and save code with stand-ins for browser and game services. These include 19 recovery and persistence checks, 8 extra terrain and fallback checks and 5 pause-panel checks.
- `node tools/i18n-extract.mjs` found 2,389 keys and 129 patterns. The coverage function in `tests/i18ntest.py` reported 2,389/2,389 (100%). Three JS syntax checks, the Python test import, parsing all nine embedded JS functions and `git diff --check` passed.
- In-memory esbuild comparison against `e16a6a7` with project-local module resolution and normalized JS line endings estimated 3,217,621 → 3,220,394 bytes (+2,773). The tracked HTML was left untouched. Confirm actual growth with the host build.
- No scene geometry or draw passes added. Expected change on Low and High is zero calls and triangles. The +10% per-view limit remains unmeasured.

## Not done / risky
- Standard esbuild resolution encountered access denied reading a parent directory in the sandbox. The normal build, browser checks, placement results and view benchmarks need the host.
- Land recovery rechecks the last sample for the current vehicle and uses the nearest clear road node if necessary. Boats use the same craft's last safe water position or its berth. Indoor recovery uses the room spawn. Active scenes and other busy interactions must finish first, except climbing.
- The local tracking ref advanced two commits beyond the worktree base during the task. No overlap with the changed paths was visible at review time. No branch updates or commits made.

## Questions for the owner / other agents
- None.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-20)

Built and run on the owner's PC, merged with main, first round:
- **unstuck 12/12**, savetest 29/29, smoke 23/23, i18ntest pass, cheat 25/25, herotest 118/118, palisadetest 34/34, palisadeplay 14/14.
- viewperf vs main, 14 views: worst calls +3.57 % (high/crown), tris +0.47 %.
