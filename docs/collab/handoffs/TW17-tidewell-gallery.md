# TW17 · Tidewell tower gallery

The 18 m lookout stays open under the 12-21 decision. West Wall, the Tower Gallery map anchor and the `vista_tw_lift` photo ID are preserved.

## Changes

- `src/world/tidewellWorld.js` adds enamel kick rails to the cream ironwork and registers five height-aware guard colliders around the exposed deck. The two north returns meet the existing lift shaft. The world registers the guards with the deck and removes them on disposal. The raised colliders leave the square clear below.
- `src/game/tidewell.js` puts the upper lift stop beside the shaft door. The street stop is at the existing clear landing in Tank Square. E and the contextual touch buttons share the same two stops and fade transition.
- `tests/tidewellplay.py` exercises both directions with both input methods and drives the normal skater movement against the deck edges, a corner and a rail during a hop. It also checks clearance underneath.
- `docs/collab/handoffs/TW17-img/contact.png` shows the tower by day and night, the view from the deck, the rail close up and both lift arrivals. Chrome reported ANGLE D3D11 on the NVIDIA GeForce RTX 3060. The lift uses a fade, so the two tiles show the first visible stop after each trip.

## Verification

- `npm.cmd run build` passed on the starting source and on TW17. The matched bundles were 3,684,711 → 3,685,279 bytes (+568 B). The TW17 bundle was 5,249 bytes smaller than the original tracked HTML. The original `dist/index.html` and `README.md` were restored byte for byte after validation.
- `python -B -u tests/tidewellplay.py` passed 41/41. `python -B -u tests/smoke.py` passed 23/23. Both ran once in order using the specified Chrome and SwiftShader, with zero page errors. All five smoke placement checks returned empty arrays.
- `viewperf.py`'s sampler and comparator ran as one paired benchmark on both builds. It used SwiftShader, 960 × 540, seed 19, four warmup frames and six measured frames per view. Low passed 14/14 metric checks and High passed 14/14. The largest increases in any sampled view were 2.78% in calls and 0.093% in triangles. The five kick rails add 60 triangles to the existing tower batch. Live scene variation is included in the sample medians below.

| Tidewell view | Low calls / triangles, before → after | High calls / triangles, before → after |
| --- | --- | --- |
| East | 101 / 572,667 → 101 / 572,727 | 109 / 621,918 → 109 / 621,978 |
| Auction | 111 / 1,020,457 → 111 / 1,020,589 | 119 / 1,069,552 → 119 / 1,069,684 |
| Lagoon | 117 / 1,074,508 → 117.5 / 1,073,792 | 127.5 / 1,123,305 → 127.5 / 1,123,281 |
| South | 120 / 1,051,192 → 120 / 1,051,096 | 128 / 1,098,961 → 127 / 1,098,997 |
| Tower, noon | 100 / 570,810 → 100 / 570,870 | 108 / 620,013 → 111 / 620,589 |
| Tower, sunset | 103 / 576,174 → 103 / 576,234 | 120 / 635,541 → 119 / 634,765 |
| Tower, rain | 105 / 578,046 → 105 / 578,106 | 110 / 589,971 → 109 / 589,647 |

## Open questions

None for TW17.

## For the dispatcher

- The handoff and contact sheet are the two additional delivery files specified in the brief. The build temporarily rewrote the generated bundle and the README music credits. The board and log required no edits.
- The matched build and capture scripts were staged under the ignored `node_modules/.tw17-tmp/` directory. Automatic approval review blocked scratch cleanup, so the directory remains local.
- The contact sheet was reviewed locally. The dispatcher step 5 independent review and PR attachment were omitted under the run constraints.
- No dependency installation, network verification, commits, pushes or publication were needed.
