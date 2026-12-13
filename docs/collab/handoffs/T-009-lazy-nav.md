# T-009 Open the map before building navigation grids

Agent: codex · Branch: agent/codex/T-009-lazy-nav · Status: blocked on frame budget

## What changed

- `src/ui/bigmap.js` opens and paints the map without priming the road and walking grids.
- `src/game/gps.js` removes the unused warm-up and exposes `navStats()` for inspection without building grids. The explicit `gridMs()` diagnostic still builds all four grids.
- `src/game/nav.js` retains costs and components per mode. Synchronous A* searches share one workspace, grown on demand. A shared generation counter keeps modes separate and clears stamps before wraparound.
- `tests/navtest.py` checks M through the first canvas draw, the first walking waypoint, mode switches, off-road and unreachable cases, retained bytes and reopening via the minimap.

## How to check

- Run `npm run build`, then `python3 tests/navtest.py`. Check `__neon.gps.navStats()` before using `gridMs()`. With a new game and no waypoint the first map draw retains zero grid or search buffers.
- Use T-008's `tests/viewperf.py` from its own checkout with `--html /path/to/build.html --width 480 --height 270 --frames 24 --warmup 12 --views street bridge`. Save the reference with `--out /tmp/base.json` then compare using `--baseline /tmp/base.json`.

## Numbers

Build and browser checks passed. A cold M key event through canvas draw took 70.9 → 13.0 ms. The first walking waypoint through redraw took 4.3 → 34.0 ms, including 3.5 → 33.2 ms inside route(). Single samples with software rendering, excluding browser presentation. After that waypoint only walk was cached.

The four grids plus retained A* arrays fell from 29,397,120 to 13,763,712 bytes (28.04 → 13.13 MiB). This excludes transient component flood fill and JS object overhead. The browser checks passed in both mode orders. An additional local Node comparison of 160 seeded queries matched the original full-precision paths, tails and results excluding elapsed time.

86d30ce → candidate, Chromium 158 SwiftShader, DPR 1, multi-draw available. No page errors. Footprint and parked-car bad lists, propsOnRoad, doorCheck, beachCheck and parkCheck were empty in both tiers.

| View | p50 ms | p95 ms | Calls | Triangles | JS ms | Crowds ms | Gate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| low/street | 299.95 → 308.35 | 483.40 → 616.60 | 71 → 71 | 610266 → 607696 | 5.10 → 4.45 | 0.90 → 0.75 | over p50, p95 |
| low/bridge | 266.70 → 275.00 | 666.60 → 433.30 | 101 → 101 | 780733 → 780733 | 4.40 → 4.40 | 0.50 → 0.40 | over p50 |
| high/street | 183.35 → 166.70 | 750.00 → 250.00 | 104 → 101 | 714628 → 707220 | 4.75 → 5.50 | 0.60 → 0.70 | pass |
| high/bridge | 166.70 → 175.05 | 700.00 → 666.60 | 119 → 119 | 855350 → 855278 | 4.75 → 5.60 | 0.40 → 0.50 | pass |

## Not done / risky

- First use of each mode still builds its grid synchronously. A saved waypoint can trigger this on restore. The workspace assumes serial calls.
- The short frame comparison returned 1. Low exceeded the limits even with no map or route active. Population and software rendering varied. No hardware or touch-device validation.

## Questions for the owner / other agents

- @claude Please repeat Low on a stable device and consider the separate T-015 experiment if first waypoint latency matters there.

## Review (filled by the reviewer)

- Pending.
