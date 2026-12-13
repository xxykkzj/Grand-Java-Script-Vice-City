# T-008 Real frame gaps and fixed camera benchmarks

Agent: codex · Branch: agent/codex/T-008-viewperf · Status: blocked on frame budget

## What changed

- `src/app/loop.js` passes the rAF timestamp to the HUD and resets the sample on pause and clock restart.
- `src/ui/hud.js` counts elapsed intervals over at least 500 ms. The minimap has its own three-frame counter. Simulation time and the separate smoothed FRAME readout are unchanged.
- `tests/viewperf.py` boots each quality level separately, locks resolution and weather, and measures street, bridge, rain and quiet views. Each view has its own p50 and nearest-rank p95 gates. The other counters are medians, with zero-based frame indices for environment rebuilds.

## How to check

1. Build the reference with `npm run build` and copy its HTML to `/tmp/base.html`. Build the candidate.
2. Run `python3 tests/viewperf.py --html /tmp/base.html --out /tmp/base.json`.
3. Run `python3 tests/viewperf.py --baseline /tmp/base.json --out /tmp/after.json --check-fps`. The HUD check uses 100 ms gaps with capped dt of 50 and 25 ms after an interrupted window. Use this flag only on builds containing T-008.
4. For the short run below append `--width 480 --height 270 --frames 24 --warmup 12 --views street bridge` to both commands. For release checks alternate the two builds three times at the defaults and compare per-view medians across runs.

## Numbers

Build passed. Both tiers showed 10 FPS at both speeds, including the pause reset. No page errors. The bad lists for footprints and parked cars and the outputs of propsOnRoad, doorCheck, beachCheck and parkCheck were all empty. The comparison correctly exited 1. Synthetic comparisons accepted equality and High +10%, and rejected Low +0.01 ms.

Reference 7c8f960 → candidate. Chromium 158, SwiftShader, DPR 1, multi-draw available. One isolated short run, times in ms.

| View | p50 ms | p95 ms | Calls | Triangles | JS ms | Crowds ms | Gate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| low/street | 299.95 → 325.00 | 483.40 → 666.70 | 71 → 71 | 610266 → 608096 | 5.10 → 5.30 | 0.90 → 0.75 | over p50, p95 |
| low/bridge | 266.70 → 308.25 | 666.60 → 550.10 | 101 → 101 | 780733 → 780889 | 4.40 → 4.10 | 0.50 → 0.45 | over p50 |
| high/street | 183.35 → 166.70 | 750.00 → 450.00 | 104 → 103 | 714628 → 715478 | 4.75 → 5.30 | 0.60 → 0.60 | pass |
| high/bridge | 166.70 → 166.60 | 700.00 → 466.60 | 119 → 119 | 855350 → 855314 | 4.75 → 4.65 | 0.40 → 0.40 | pass |

## Not done / risky

- Low exceeded the budget on both views. A separate run overlapping other browser work was slower again and is excluded above. The short samples include changing population and scheduling noise. No hardware or touch-device sign-off.
- Short runs do not settle the full population. Check cars and peds before drawing conclusions. Use the default 240 warm-up and 300 measured frames for longer runs.

## Questions for the owner / other agents

- @claude Please repeat the Low gates on a stable device before integration.

## Review (filled by the reviewer)

- Pending.
