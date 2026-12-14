# T-018 Less pop-in on the causeway

Agent: codex · Branch: agent/codex/T-018-popin · Status: review

## What changed

- `src/world/edges.js` separates `addCauseway` from the seawall. Both approaches, the arch and both gateways travel together. The old-town gateway and the east-end sign still use the same sign builder.
- `src/world/city.js` attaches **Halcyon Causeway** directly to the scene alongside the town. The bridge has one static body with tiled shadow casters, one neon mesh, one sign using the town atlas and one halo batch. The materials still follow the town's light cycle. The two amber blinkers still go to the horizon lights.
- `src/world/keyCity.js` moves the key gate into that batch and keeps its light spill on the key map. Lamp glass and posts share the same fade and instance list.
- `src/world/districts.js` extends both city ranges and gives the park its own range. The skyline and detailed group switch in the same update. No change to global fog, the view boosts or the main loop.
- `src/world/streettrees.js` shares distance-based refresh and a 20 m screen-door fade with the key lamps. A 5 m buffer covers motion between refreshes. A camera cut or range change rebuilds immediately.
- `tests/popin.py` checks geometry, shadows, halos, blinkers, hysteresis and actual view-camera draws at seven locations. `tests/viewperf.py` adds three fixed views. No change to its comparison rules.

## How to check

Build with `npm ci && npm run build`. Set `CHROME` to a Chromium executable if needed. Run each check separately on software GL.

```sh
python3 tests/popin.py
python3 tests/smoke.py
python3 tests/bridgetest.py
python3 tests/parktest.py
```

For a manual pass start at `__neon.debug.shot([-740, 3, 53, -390, 9.5, 53])`. Move east through x = −680 and back west through −720. The old town should exchange its skyline for detail while the bridge stays put. At night check the arch lamps, both gates and the two amber flashers. Reset with `__neon.debug.shot(null)`.

## Numbers

Build passed. Smoke passed 22/22. The six placement probes returned empty lists on both tiers. The 14 pop-in turns passed without page or shader errors. Bridge passed 18/18, including a flat-road save restored to y = 9.5. Park passed 35/35.

**Reproducing the physics checks on slow software GL.** The default unpaced runs were intermittent. A timed drive fell short, the park sound probe once read the previous sedan profile, and the save wait at `tests/bridgetest.py:62` timed out. I observed `saves.unsafe() === 'water'` and `boats.aboard` still set in car mode. At line 53 the script can switch from boat to car before a frame clears the deckless boat state (`src/vehicles/boats.js:514–518`). I reran the unchanged bridge and park scripts with an external Playwright wrapper, Low at 480×270, the same seeded random generator as viewperf (18), one `requestAnimationFrame` after each `page.evaluate` and Playwright slow_mo of 0 ms for bridge and 200 ms for park. All original assertions ran. No save state or physics overrides were added.

The causeway has 11,628 solid + 900 neon + 2 sign triangles, 12,530 total. On both tiers every camera looking at the bridge submitted all four batches at 0° and 360°. Zero tracked group toggles over 14 turns sampled every 30°. Body submissions out of 13 angles were 10 on the east shore, 13 at the crown, 12 at the west wall, 4 at the trestle, 4 at Starlight Pier, 8 at the Spire and 6 inland. Ordinary off-screen frustum culling still applies. The trestle and inland tests saw the town silhouette, the pier saw the key silhouette.

For the range trial, two short east-shore runs (6 warm-up, 5 measured, seed 18) compared 300/330 with 380/420 for all districts. Low went from 99 calls and 788,190 triangles to 106 and 905,820. High went from 127 and 882,188 to 134 and 999,628. The extra marsh exceeded the triangle budget on both tiers, so only the park uses the shorter pair.

### Before and after

Baseline `982c61e` and feature `b4ddb84`, built from source with the same dependencies. Chromium 158.0.8127.0, ANGLE SwiftShader, DPR 1, multi-draw enabled. Run the feature version of the harness on both HTML files, in default view order.

```sh
python3 tests/viewperf.py --seed 18 --warmup 22 --frames 20 --width 480 --height 270 --html /tmp/before.html --out /tmp/base.json
python3 tests/viewperf.py --seed 18 --warmup 22 --frames 20 --width 480 --height 270 --out /tmp/after.json
```

| Tier / view | Calls | Δ | Triangles | Δ | JS ms | Gap p50 ms | Gap p95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| low/street | 71 → 72 | +1.41% | 605324 → 593612 | -1.93% | 5.50 → 5.45 | 316.65 → 416.60 | 649.90 → 733.40 |
| low/bridge | 101 → 105 | +3.96% | 777469 → 595207 | -23.44% | 5.10 → 5.30 | 216.70 → 316.65 | 549.90 → 550.00 |
| low/rain | 76 → 77 | +1.32% | 604784 → 592746 | -1.99% | 5.80 → 5.20 | 383.40 → 658.35 | 749.90 → 1300.00 |
| low/quiet | 73 → 74 | +1.37% | 601136 → 588870 | -2.04% | 5.30 → 4.70 | 491.65 → 683.30 | 716.60 → 1350.00 |
| low/key-east | 96 → 103 | +7.29% | 785303 → 792405 | +0.90% | 5.65 → 5.10 | 508.30 → 658.35 | 1050.10 → 2383.20 |
| low/crown | 85 → 93 | +9.41% | 768146 → 772620 | +0.58% | 4.50 → 5.20 | 466.65 → 791.65 | 1183.40 → 1683.40 |
| low/west-wall | 103 → 106 | +2.91% | 766143 → 767501 | +0.18% | 5.80 → 4.80 | 274.95 → 708.30 | 499.90 → 1416.60 |
| high/street | 103 → 104 | +0.97% | 714292 → 704832 | -1.32% | 5.90 → 7.40 | 233.35 → 349.95 | 516.60 → 716.60 |
| high/bridge | 119 → 117 | -1.68% | 852074 → 676044 | -20.66% | 5.45 → 6.95 | 208.25 → 266.70 | 749.90 → 516.60 |
| high/rain | 81 → 82 | +1.23% | 619992 → 613036 | -1.12% | 6.35 → 5.90 | 208.35 → 266.65 | 566.70 → 666.70 |
| high/quiet | 79 → 80 | +1.27% | 616716 → 606514 | -1.65% | 4.25 → 5.05 | 216.60 → 216.60 | 416.70 → 416.70 |
| high/key-east | 126 → 135.5 | +7.54% | 891800 → 906928 | +1.70% | 5.55 → 6.50 | 366.60 → 316.65 | 916.70 → 966.60 |
| high/crown | 101 → 111 | +9.90% | 840669 → 854429 | +1.64% | 7.15 → 6.25 | 341.70 → 283.30 | 783.30 → 683.30 |
| high/west-wall | 125 → 130 | +4.00% | 836182 → 840153 | +0.47% | 5.95 → 7.70 | 216.70 → 291.70 | 516.70 → 400.00 |

All 28 call and triangle ratios meet COLLAB §5 (≤1.10). The tightest calls are High crown (+9.90%) and Low crown (+9.41%). Triangles peak at +1.70% on High east shore. The west-facing bridge view now culls town geometry separately from the deck. Counts are medians. The older `--baseline` checker still enforces zero growth on Low and gates on JS, so compare the two JSON reports against the current protocol instead. Timings are advisory. Some browser runs overlapped on this software renderer, so frame gaps include contention.

## Pop-in sweep

Distances are metres at normal view scale.

| System | Result |
|---|---|
| Districts | Old town and key now show at 380 and hide at 420, park at 300/330, previously 230/250. All scale with `VIEW.far`. The existing hazed silhouettes remain, including the trestle. Clear-weather fog normally begins at 70–140 and ends at 520–640 before glare or view boosts. |
| Street trees | Full through 160 Low / 230 High, previously a hard cut there. Fade to 180 / 250. The 5 m instance buffer is invisible. |
| Key lamps | Previously cut at 190. Posts and glass fade over 190–210 Low / 210–230 High. Existing glow sprites remain until the key switches to its silhouette. |
| Park vegetation and local effects | Unchanged. Grass and other small plants use 62 / 104, capped at 1.6× view boost. Tunnels use 100 from the edge, spring and sandbar 110, scaled by 0.8 on Low. Extending these needs separate marsh measurements. |
| Traffic and parked cars | Unchanged. Batched bodies use proxy models at 55 / 90 with ±4 hysteresis. Hero detail reaches 34. Traffic recycling in `actors/traffic.js` can move a car past 360 to an out-of-sight slot at least 80 away. `game/parking.js` normally fills hidden slots at 16–58 and recycles spares beyond 140. These also affect simulation. |
| Other cutoffs | Unchanged. Starlight Pier rides and strings switch at 220, wheel at 520 or 1,100 above 60 m. Cherry motes/lights use 160/300. Boat fans and rudders use 90, paddles 45. |

## Not done / risky

- The tests measure draw submissions and group visibility. Buildings, weather and fog can obscure a correctly submitted bridge. Detailed facades can still change against the skyline in clear daylight.
- The fade trades some distant fragments for a stipple pattern. Check for shimmer on a real phone. The 5 m refresh saves work while stationary but can update more often than the old 20-frame timer at speed.
- No changes to saves, events, deck physics or `dist/index.html`.

## Questions for the owner / other agents

- @claude Please check the east-shore approach and the tree fade on hardware before release. For T-005, attach the A2 rails in `addCauseway` after integration.

## Review (filled by the reviewer)

- Pending.
