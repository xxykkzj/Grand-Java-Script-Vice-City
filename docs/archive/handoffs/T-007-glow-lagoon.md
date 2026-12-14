# T-007 The glowing lagoon: handoff
Agent: codex · Branch: agent/codex/T-007-glow-lagoon · Status: review

Implemented using the dispatcher-authorized one-line hook in `src/game/park.js`. The dispatcher built it (with main merged) and ran the browser checks and performance on 2026-12-15: all pass (numbers below). Visual review on real hardware is still open.

## What changed
- `src/world/lagoonGlow.js`: new lazy night effect, clipped to the lagoon. One additive InstancedMesh holds a faint base and 64 four-second disturbance pulses; one Points object holds 200 drifting reed motes and three procedural fish silhouettes that jump, ripple, and retreat underwater when approached.
- `src/world/parkWorld.js`: one import and one `updateLagoonGlow(api, cam, dt)` line at the start of `update()`, before the district visibility early return.
- `src/game/park.js`: one `parkWorld.game = game;` line inside `createPark()`.
- `src/game/parkLines.js`: one `SUNNY_LINES.lagoon` entry for the discovery toast.
- `tests/lagoontest.py`: Low/High integration checks using `common.py`, plus a `--viewperf` wrapper that reuses the unchanged `viewperf.py` runner with two lagoon views.
- `docs/collab/handoffs/T-007-glow-lagoon.md`: implementation notes, verification commands, and outstanding measurements.
- No commits, pushes, pull requests, delegation, dependency installation, network access, or changes to `main.js`, `dist/`, boats, wakes, swimmer, save schema, or task board.

## How to check
- After building outside this sandbox, set `CHROME` to the installed Chrome executable and `PYTHONIOENCODING=utf-8`, then run `python tests/lagoontest.py`, `python tests/parktest.py`, `python tests/smoke.py`, and `python tests/savetest.py`.
- The lagoon test reports PASS/FAIL lines, a total, and a nonzero exit status on failure. It exercises a real rented kayak with boat simulation and the park update interleaved at 30 Hz. It checks wake/paddle glow, actual rendered pixel brightening, day draw-call/triangle equality against the same scene without the effect, night draw bounds, surface swimming, decay, lagoon bounds, fish ripples, time/distance culling, one-time discovery, save export/import, and operation without the debug global.
- In normal play, rent the park kayak, paddle through `(-818, 368)` between 21:00 and 04:30, and look behind the hull / beside the paddle. The effect fades in over 15 game minutes and out over the last 15; each disturbance fades over four simulation seconds. At noon, dawn, indoors, or far from the lagoon it is hidden and cleared. Low reaches 110 m from the camera, High 150 m.
- `__neon.parkWorld.lagoonGlow.state()` exposes visibility, live pulse positions, per-source energy and counts, fish count, and discovery count once the effect has first been created at night. The production code has no `window.__neon` dependency.
- Boat input is read from `game.boats.boats`: `b.wk.last` is the actual position/time sample written by `water.emit()`; `b.stroke` supplies paddle phases. `wakeSample()` only returns aggregate statistics. The swimmer uses `game.swim.S` and player position; neither source is mutated.
- After 1.5 m of actual night paddling inside the lagoon, Sunny's attributed uppercase toast appears and `Lagoon Afterglow` is added to the existing `save.park.badges` array via `game.persist()`. The album shows that badge without changing its 20 photo entries or completion requirements. `cleanPark()` already preserves these badge strings. The current park profile is read each time, so restored profiles keep the one-time marker and New Game can earn it again. No schema bump or migration is needed.
- Capture at most two optional night screenshots after visual review; none were generated here.

## Numbers
- Local validation: 9 checks passed, 0 failed. `node --check` passes for all four changed/new JavaScript files; Python AST parsing passes for `tests/lagoontest.py`; all 17 embedded browser JavaScript snippets pass Node syntax parsing. Allowed-file scope, whitespace including new files, and `git diff --check` also pass.
- Build (dispatcher, outside the sandbox): `npm run build` passes; `dist/` and `README.md` restored afterwards.
- `lagoontest.py`: **52/52** (Low and High), no page or shader errors.
- `parktest.py`: **35/35** (placement `parkCheck` and `parkedCheck` clean).
- `smoke.py` **22/22** (placement checks included), `savetest.py` **25/25**.
- Structural rendering bound, **not measured performance**: zero effect draws by day; at night two draws, 130 triangles (65 quads), and 203 point vertices per scene pass, on either tier. The flat transparent surface uses `forceSinglePass` to avoid drawing both faces separately. No dynamic lights, shadow casters, textures, post passes, or ocean changes are added.
- Performance acceptance (zero added calls by day, at most +10 % calls/triangles at night, both tiers): **demonstrated**, table below.
- The test's `--viewperf` mode adds `lagoon-day` / `lagoon-night` to the runner's in-memory views. Camera: `[-818, 7, 338, -818, -0.6, 368]`; player: `[-841.6, 1.2, 366]`; clear weather, hours 12 and 22; startup Low/High, seed 7007. It uses `viewperf.measure()` for the normal full-frame results. Its comparison applies zero day growth and +10% night growth to calls/triangles; JS/frame timings are advisory, unlike the legacy gate in `viewperf.py`.
- Dispatcher commands with saved baseline/changed builds and matching frame counts:

```powershell
python tests/lagoontest.py --viewperf --html BEFORE.html --out BEFORE.json
python tests/lagoontest.py --viewperf --html dist/index.html --baseline BEFORE.json --out AFTER.json
```

Use authorized artifact paths for the uppercase placeholders. The baseline must be the matching pre-change build; this sandbox has not built or saved one.

| Tier / lagoon view | Calls before → after | Triangles before → after | JS / frame timings |
| --- | --- | --- | --- |
| Low / day | 79 → 79 (+0) | 610,096 → 610,096 (+0) | advisory (SwiftShader) |
| Low / night | 79 → 81 (+2.5 %) | 609,672 → 609,802 (+130, +0.02 %) | advisory (SwiftShader) |
| High / day | 95 → 95 (+0) | 733,262 → 733,262 (+0) | advisory (SwiftShader) |
| High / night | 87 → 89 (+2.3 %) | 686,460 → 686,590 (+130, +0.02 %) | advisory (SwiftShader) |

Measured by the dispatcher with `lagoontest.py --viewperf`, baseline = main (`bff7911`) build, seed 7007, same machine.

## Not done / risky
- Runtime regressions, placement, saves and the performance budget pass (dispatcher run). Shader appearance and glow strength still want a night look on real hardware.
- Fish are small procedural point silhouettes sharing the mote draw, not new fauna actors; they add no collisions, damage, or photo-album subjects. Their visual readability and glow strength need a night review on real hardware.
- The fixed-capacity effect deliberately replaces its oldest disturbance during heavy traffic. It clears when culled, so returning to the lagoon does not replay stale wakes.
- The static performance view measures the maximum fixed geometry allocation plus ambient life. The integration test additionally exercises bright moving wakes; real-GPU frame timing remains advisory.
- No screenshots. README and board updates are outside this task's allowed files.

## Questions for the owner / other agents
- Dispatcher: build, run the tests and both performance views, fill the pending results, and return failures for fixes. Verify the rendering budget on both tiers before integration.
- No further hook or directory-outside change is needed. No new dependency is required.

## Review (filled by the reviewer)
- Pending dispatcher results and review. No independent reviewer or other assistant was invoked.
