# CI-002 CI green

Agent: codex astra · Status: review · Branch: agent/codex/CI-002-ci-green

## What changed

- `.github/workflows/tests.yml` installs project dependencies for i18ntest. The build emits the full matrix or one exact manual selection, with the same flags in either case.
- `tests/README.md` documents the optional test input and per-job dependencies.
- `tests/parktest.py` samples the three trestle drives during real keyboard input, with distance targets and a bounded simulation window. The slalom now waits for an animation frame on each side of every ring.
- `tests/shadowviews.py` checks the patrol body in its batch, moving driver proxies and the precise proxy cost of each boot's planting.
- `tests/lanterntest.py` follows the approach, a continuous stop and the crossing after closure.

## Diagnosis

**Language check.** A fresh test job gets the HTML only. The index check in `tests/i18ntest.py:12` imports acorn through the extractor. The other package users (heroalloc, herotest, lanternmodels, solidpairs and waterfronttest) already installed dependencies. The optional Node paths in camfollow and vaulttest use no npm packages.

**Trestle.** `src/app/loop.js:33` caps a simulation step at 50 ms. At 4× CPU throttling alone the original drive reached z=164.9. Adding a 650 ms delay between animation frames reproduced the failure at z=137.5, y=0, speed=12.6. Fourteen samples at 50 ms gave only 0.7 s of game time. The new samples cover the ascent, at least five metres on the deck and the descent. A stalled or sinking vehicle still fails.

**Slalom.** One intermediate park run passed 48/49. A 700 ms sleep can let two placements occur before the crossing detector in `src/game/park.js:462–484` has sampled both sides. The final check still requires a positive recorded finish time.

**Shadows.** The original test failed 6 of 14 checks locally even without throttling. All five placements used a batched sedan (`src/vehicles/vehicles.js:157–161,999–1009`). Its legacy instance is deliberately zeroed. Removing AI also removed the driver (`src/actors/peds.js:854`). The test now holds the AI in place, checks the actual visible body matrix against the shadow camera, requires moving proxies there and retains the full instance multiset comparison. The cold-start difference was exactly 24 matrices. Palisade plants 34 palms at Low boot and 58 at High (`src/world/palisadeWorld.js:770`). Switching tiers retains the original planting. Each palm proxy must match its source count, with identical other capacities, tile bytes, counts and exactly 64 bytes per extra palm. No timing budget was involved.

**Bascule.** Both traffic and bridge updates already run synchronously at 1/30 s. `src/actors/traffic.js:42` draws a fresh cruise speed scaled by vehicle type. At 4× CPU throttling, forcing 7 m/s reproduced a failed 14 s snapshot at s=617.5, speed=3.48, still approaching the stop at 619.13 before the gate at 627.1. Speeds 8, 8.5, 9, 10, 12 and 14 m/s passed. The revised check observes at least the original 14 s, allows a slower approach within a bounded opening and requires two continuous seconds stopped within one metre of the line. It fails on gate intrusion or early restart and requires passage after closure.

## How to check

With dependencies installed, build and run `python tests/<name>.py` for i18ntest, parktest, shadowviews and lanterntest. For slow runs attach a Playwright CDP session to each new page before navigation and send `Emulation.setCPUThrottlingRate` with rate 4. In Actions select **Headless tests → Run workflow** and enter the test name or leave it blank for all 28.

## Numbers

Local Windows Chrome with SwiftShader, base `868beb1`. Used existing packages and a temporary in-worktree copy for `node build.mjs`, leaving the tracked build and root README untouched. Parsed workflow YAML and exercised the actual selector against the previous matrix, all 28 individual names and an invalid name. All passed.

| Check | Normal | CDP 4× |
| --- | --- | --- |
| i18ntest | 2/2 viewports | 2/2 viewports |
| parktest | 49/49 | 49/49 |
| shadowviews | 14/14 | 14/14 |
| lanterntest | 54/54 | 54/54 |

Both language runs verified the index and 2,395/2,395 translations. Both park runs reached y=0.6 on the flat deck and y=0 after z=292. All five shadow views had six nearby driver instances. Both runs measured 334 tiles, 20 instance proxies and 6,166,776 → 6,168,312 bytes from switched High to cold High. The bridge car stopped at s=618.6 for 117 ticks and s=618.7 for 65 ticks respectively, then crossed with the span closed.

Additional CDP 4× probes passed 13/13. Five fixed cruise speeds (5.95, 7, 8.5, 12 and 14.4 m/s) each passed the stop and release checks. With the same extra 650 ms frame delay that reproduced the old failure, the three trestle samples reached (z, y) of (152, 0.6), (220, 0.6) and (294.5, 0).

No game or asset changes. Low and High draw calls and triangles have no code delta. No paired performance benchmark run. Temporary HTML was 3,266,774 bytes, with zero growth attributable to the tests and workflow.

## For the dispatcher

- No frame-dependent game failure confirmed for T-058. All three checks remain blocking. Only the pre-existing bridgetest exception remains. The reported one-off roll-through has no position trace in the brief. The reproduced snapshot failure was before the line. Check the original log if it shows a car actually beyond the gate.
- Run the PR on the hosted runner. No hosted run, fresh dependency installation, commit or push here. Local origin/main advanced during the task. Its diff at review time touched the board and log only.
- The board row omits lanterntest and the test README, both allowed by the brief. The existing matrix omits `palisadejobs.py` and `unstuck.py`. Kept its original membership for this fix.

## Dispatcher verification (claude, 2026-12-20)

- Read every test change for loosening. lanterntest (stopped ≥ 2 s, then crosses only once closed) and parktest (game-time driving, deck height ±0.05) are **stricter**. shadowviews follows the batched patrol car. One relaxation needs the lead's eye: the High cold start proxy set may differ by the extra palms Palisade plants at High boot.
- Round 2: the matrix discovers `tests/*.py` (30 tests now, including palisadejobs and unstuck, which were missing).
- Codex's own numbers: round 1 238/238 at normal speed and at 4× CPU throttle; round 2 palisadejobs 61/61 and unstuck 12/12 in both. The real check is this PR's own Actions run.
