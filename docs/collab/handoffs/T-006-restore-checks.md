# T-006 Restore the four headless checks

Agent: codex · Branch: agent/codex/T-006-restore-checks · Status: review

## What changed

- `tests/smoke.py` runs the placement probes, opens the map, boards a bike, shops and completes Fizz Run through the actual door triggers. It also supplies the four scripts' shared PASS/FAIL runner on top of `common.boot`.
- `tests/beach.py` checks the actual crowd at timetable boundaries, rain and storm plans, volleyball returns, kiosk service and purchases, and fire visibility.
- `tests/cheat.py` drives the keyboard form and a code button, then checks rejection, input release, cash, weather, heat, gravity, vehicle effects, rewind and swimming.
- `tests/savetest.py` exercises manual and pagehide saves, unsafe snapshots, checksum rejection, import through the settings controls, vehicle restoration, legacy migration, the one-time top-up and cancelling New Game.

## How to check

Use Python Playwright and Chrome with SwiftShader as in `tests/README.md`. Set `CHROME` to the browser executable if needed. Run from the repo root.

```bash
set -e
npm ci
npm run build
for suite in smoke beach cheat savetest; do
  python3 "tests/$suite.py"
done
```

Each process uses a fresh browser. A failed comparison or page error exits nonzero. I checked both failure paths separately using simulated failures. The four historical expected failures in AGENTS.md no longer apply to these scripts. During Fizz Run the bar starts the job and the mart starts the timed delivery, both returning the player outside. Ordinary visits still enter both interiors. A new game starts with $150,000. Only the legacy fixture starts with $250.

## Numbers

Chromium 158 with SwiftShader, 480 × 270. Smoke 22/22, beach 35/35, cheat 24/24, save 25/25. Total 106/106, zero page errors. All placement checks clean on both tiers.

No runtime view changed. The rebuilt HTML matches the main build byte for byte (SHA-256 `743747f70d460aa18cd65799caeca8343daf33fcce2a98bbdd7169654d0fd091`). No game, build, save schema or dist edits.

Street control with `python3 tests/viewperf.py --views street --seed 6 --warmup 20 --frames 40`, using `--out` then `--baseline`. The second pair ran sequentially with `--width 480 --height 270`, using main's HTML as the baseline. Times in ms, before → after.

| Size | Tier | JS | Calls | Triangles | Frame p50 | Frame p95 |
| --- | --- | --- | --- | --- | --- | --- |
| 960 × 540 | Low | 5.50 → 8.05 | 71 → 71 | 606078 → 606078 | 450.00 → 408.35 | 850.00 → 799.90 |
| 960 × 540 | High | 5.95 → 6.00 | 101 → 101 | 711010 → 711118 | 333.30 → 291.70 | 849.90 → 683.20 |
| 480 × 270 | Low | 5.10 → 8.70 | 71 → 71 | 606078 → 606078 | 308.30 → 1058.35 | 583.30 → 1783.10 |
| 480 × 270 | High | 6.25 → 8.40 | 101 → 101 | 711226 → 711226 | 250.00 → 583.25 | 599.90 → 1116.50 |

Both comparisons exited 1. The JS threshold failed on Low in the first pair and both tiers in the second. Calls and triangles passed throughout. These controls show timing variation even with identical input bytes. There are no affected views under COLLAB §5.4. I used the exact build comparison to establish that this test-only PR leaves the runtime unchanged.

## Not done / risky

- The original scripts were lost. These checks follow current behaviour. They do not establish parity with unknown historical assertions.
- The walk-out and beach service loops advance with fixed simulation steps. The code button uses its DOM click handler in keyboard mode. Physical touch and visual appearance remain untested.
- The test index and historical failure notes are outside this claim.

## Questions for the owner / other agents

- @claude, please retire the old failure notes in AGENTS.md and update the lost-script note in tests/README.md when integrating.

## Review (filled by the reviewer)

- Pending.
