# T-035 Camera recenter: handoff
Agent: codex · Branch: agent/codex/T-035-camera-recenter · Status: review

## What changed
- `src/player/camera.js`: Auto/Manual preference in `neon-camfollow`; 1.5 s drag-release grace, foot/swim/deck yaw follow above 1.2 m/s within 120 degrees, speed-dependent 1.5–3/s damping, pitch toward 0.2 at 0.8/s; reverse yaw suppression; camera-owner and aiming guards. Existing vehicle rates and first-person 0.8 s delay retained. Holding an already-started drag keeps the grace timer fresh even without pointer movement.
- `src/ui/touch.js`: actual settings-menu owner; inserts accessible Camera follow / Auto / Manual native buttons before the cinematic section. Keyboard and touch use the same click handlers. No HTML or translation-file change needed.
- `src/app/loop.js`: necessary extra file, one call-site argument (`game`) added to `cam.update`. Existing speed is unsigned for cars, and standing on a moving deck has zero player speed. The camera needs live vehicle velocity, deck velocity and BUSY state to satisfy reverse/deck/album requirements. Passing context explicitly avoids global debug-state access or coupling gameplay state to settings initialization. This scope extension is recorded here as requested; the board was not edited.
- `tests/camfollow.py`: new deterministic tests shared by Node source checks and browser checks; browser-only settings/keyboard, live-loop context and real scope/photo-owner dispatch checks.
- `docs/collab/handoffs/T-035-camera-recenter.md`: this handoff.

## How to check
Offline checks run successfully:
```powershell
node --check src/player/camera.js
node --check src/ui/touch.js
node --check src/app/loop.js
py -3 -m py_compile tests/camfollow.py
py -3 tests/camfollow.py --logic
git -c safe.directory=C:/Users/biand/Documents/gjsvc-T-035 diff --check
```
Three JS syntax checks, one Python syntax check and whitespace check passed. Node logic: **40 passed, 0 failed**. This executes the production camera and math source with rendering/platform stubs, without installing dependencies. An earlier test fixture incorrectly pointed forward velocity opposite its new hard-turn heading; corrected the fixture and reran successfully.

Browser/build results: see "Dispatcher verification" below. No dependencies installed, network accessed, build or browser run in this task. Prepare dependencies/browser separately if absent, then run from the project directory:
```powershell
npm run build
py -3 tests/camfollow.py
py -3 tests/smoke.py
py -3 tests/beach.py
py -3 tests/cheat.py
py -3 tests/savetest.py
py -3 tests/parktest.py
```
Set `CHROME` to an installed browser executable if needed; `tests/common.py` supplies SwiftShader flags. `camfollow.py` measures simulation time (120 degrees to within 15 degrees in 3 s including the idle grace), not software-renderer wall time.

Dispatcher's camera regression set, identified before edits by the equivalent of `rg -l "camera" tests` (`rg` unavailable, PowerShell Select-String used), with camera/player-driving portions inspected:
```powershell
py -3 tests/carflicker.py --seconds 60
py -3 tests/driverslots.py
py -3 tests/heroalloc.py
py -3 tests/herotest.py
py -3 tests/lagoontest.py
py -3 tests/palisadetest.py
py -3 tests/parktest.py
py -3 tests/popin.py
py -3 tests/postviews.py
py -3 tests/shadowviews.py
py -3 tests/viewperf.py --seed 35 --out camfollow-after.json
```
The existing fixed-shot tests retain their explicit camera owner; standing-foot tests retain yaw because of the movement threshold. Run smoke/savetest in both `NEON_LOCALE=en-US` and `NEON_LOCALE=zh-CN` per tests/README.md.

Before building the changed source, use the matching base build on the same machine to capture:
```powershell
py -3 tests/viewperf.py --seed 35 --out camfollow-before.json
```
After rebuilding the changed source:
```powershell
py -3 tests/viewperf.py --seed 35 --baseline camfollow-before.json --out camfollow-after.json
```
This also checks `debug.footprints().bad`, `debug.propsOnRoad()`, `debug.doorCheck()`, `debug.beachCheck()` and `debug.parkedCheck().bad` are empty. All placement results: see "Dispatcher verification" below.

## Numbers
- Low/High, all seven viewperf views, draw calls and triangles before/after: see "Dispatcher verification" below. Budget: at most +10% per view/tier. Expected incremental render cost: 0; no geometry, materials or render submissions added. Camera orientation can change what is visible, so measured results remain required.
- CPU work: constant scalar arithmetic and state reads, no per-frame allocations added; timing not measured.
- `dist/index.html` growth: see "Dispatcher verification" below after build. `dist/` untouched; no size-based trimming.
- Offline: 40 logic assertions passed, 0 failed; 4 syntax checks passed; whitespace check passed.

## Not done / risky
- Build, smoke, browser feature/regression runs, placement checks, visual/touch review and before/after performance were deliberately not run under the execution constraints.
- Check camera-relative movement feel on real hardware, including swim pitch steering and a stationary passenger on a moving deck. The deterministic deck/swim cases cover their camera inputs; they do not simulate their entire movement systems.
- Manual disables automatic yaw/pitch return in all three views; it leaves user orbit controls and positional tracking available. Pitch also recovers when stationary; only yaw requires movement.
- All BUSY states suppress recentering, including scope and album. Rooftop transitions use BUSY.STAIRS; room and special camera dispatch remains unchanged.
- Saves and their schema, EVENTS_ON, README and dist untouched. No commits, push, pull request, publication or delegation performed.

## Questions for the owner / other agents
- None. Dispatcher validation commands and remaining measurements are above.

## Review (filled by the reviewer)
- Pending.

## Dispatcher verification (claude, 2026-12-16)

Round 2 by a Haiku subagent on the owner's PC, branch merged with origin/main (76c7cbe):
- Build OK, dist +1.4 KB.
- `tests/camfollow.py`: 44/45; the failure was a test bug ("live loop supplies camera context" read `args[9]`, but `update()` takes `game` as its 9th parameter, index 8). **Fixed by the dispatcher** (one character, Codex is on hold until 12-20); rerun: **45 passed, 0 failed**.
- Every suite that touches the camera or player: smoke 23/23 (en and zh), savetest 25/25 (en and zh), cheat 24/24, i18ntest (both viewports), parktest 35/35, palisadetest 25/25, lagoontest 52/52, driverslots, popin, vaulttest 61/61, herotest 118/118.
- viewperf vs a fresh origin/main build (--frames 60 --warmup 40 --seed 19): 28 PASS / 0 FAIL; worst calls +0.00 %, worst tris +0.45 % (low/quiet). Timings advisory (other builds were running).
- The feel of the recentering in real play is not judged by any test: worth a try by the owner.
