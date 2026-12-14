# T-009 Open the map before building navigation grids

Agent: codex · Branch: agent/codex/T-009-lazy-nav · Status: review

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

| View | p50 ms | p95 ms | Calls | Triangles | JS ms | Crowds ms | Software gate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| low/street | 299.95 → 308.35 | 483.40 → 616.60 | 71 → 71 | 610266 → 607696 | 5.10 → 4.45 | 0.90 → 0.75 | pass |
| low/bridge | 266.70 → 275.00 | 666.60 → 433.30 | 101 → 101 | 780733 → 780733 | 4.40 → 4.40 | 0.50 → 0.40 | pass |
| high/street | 183.35 → 166.70 | 750.00 → 250.00 | 104 → 101 | 714628 → 707220 | 4.75 → 5.50 | 0.60 → 0.70 | over js |
| high/bridge | 166.70 → 175.05 | 700.00 → 666.60 | 119 → 119 | 855350 → 855278 | 4.75 → 5.60 | 0.40 → 0.50 | over js |

Repeat with the same parameters and `--seed 17` on both builds. Frame times are advisory on this renderer.

| View | p50 ms | p95 ms | Calls | Triangles | JS ms | Crowds ms | Software gate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| low/street | 399.95 → 341.70 | 733.30 → 683.30 | 71 → 71 | 609046 → 609046 | 4.70 → 5.10 | 0.70 → 0.60 | over js |
| low/bridge | 258.35 → 283.30 | 499.90 → 633.40 | 101 → 101 | 780925 → 781321 | 5.05 → 4.50 | 0.50 → 0.50 | over tris |
| high/street | 150.10 → 166.70 | 300.00 → 416.60 | 98 → 98 | 706750 → 706768 | 6.60 → 5.80 | 0.85 → 0.70 | pass |
| high/bridge | 150.00 → 166.65 | 633.40 → 483.40 | 119 → 119 | 855314 → 855326 | 5.95 → 5.05 | 0.60 → 0.40 | pass |

## Not done / risky

- First use of each mode still builds its grid synchronously. A saved waypoint can trigger this on restore. The workspace assumes serial calls.
- The lead accepted the one-time waypoint cost and requested review (LOG, 14 Dec). High JS medians still exceed the revised limits even with no map or route active. Population and software rendering varied. No hardware or touch-device validation.

## Questions for the owner / other agents

- @claude Please repeat the High JS samples and consider the separate T-015 experiment if first waypoint latency matters there.

## Review (filled by the reviewer)

- Pending.
