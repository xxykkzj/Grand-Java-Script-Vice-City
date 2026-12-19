# T-053 Lantern Causeway play fixes
Agent: codex · Branch: agent/codex/T-053-lantern-play · Status: review

## What changed
- Drivers can press B or tap DRIFT on touch from 40 m before either traffic stop line up to the barrier. The approach toast explains the control. A press sounds the horn and uses the boat horn's 8 s request. With a clear deck and channel, the bridge finishes closing by 20 s. A waiting boat retains priority and can still open and hold the bridge on its own.
- The four gate signals and four tower beacons per bridge change colour together with their halos on ascent and descent. They use the existing 0.14 and 0.44 rad limits. Marine markers keep their navigation colours.
- A single-channel lamp map lights the deck, arch and moving leaves through the existing wet materials. The pools are spaced 20 m apart, including the gaps between posts.
- The detailed meshes and the horizon boxes dissolve through complementary 4×4 masks over 260–300 m at normal view range. The transition shares the horizon geometry and live uniforms. Ending at the old approach cutoff keeps detailed meshes out of farther views.
- Added 11 browser assertions and three translated hints. Ran the extractor and kept only Lantern index changes, excluding unrelated source line shifts.

## How to check
On the host with the project dependencies, Python Playwright and a browser available, run from the project root.

```sh
python tests/viewperf.py --frames 60 --warmup 40 --seed 19 --out T-053-before.json
npm run build
python tests/lanterntest.py
python tests/bridgetest.py
python tests/jettytest.py
python tests/smoke.py
python tests/savetest.py
python tests/i18ntest.py
python tests/herotest.py
python tests/viewperf.py --frames 60 --warmup 40 --seed 19 --baseline T-053-before.json --out T-053-after.json
```

Use the unmodified base build for the first run. Record the rebuilt HTML byte delta. Compare calls and triangles for each view on Low and High against the +10% limit. Check the five placement results in lanterntest. At night, drive the arch and both approaches. Sweep the camera at x = 40 from z = 100 to 190 and back to inspect the tower fade.

## Numbers
- Offline checks passed for both edited JS files and Python syntax. The Node part of herotest passed 30/30. The extracted index has 2,391/2,391 Chinese entries.
- A Node harness using the real bridge, input, model and district modules with a simulated game shell passed all 11 new assertions. Four gate approaches, two occupied decks and two boat horn cycles also passed. Checked the shader hooks for five materials without compiling on a GPU.
- 80 pools. A 1 m grid across the full 12 m deck width gave 20,657 samples, a maximum centre distance of 13.42 m and minimum baked intensity of 23/255.
- Scene counts before frustum culling, comparing e16a6a7 to this work at x = 40. These count drawable objects and triangles, pending rendered measurements.

| Camera z | Objects before → after | Triangles before → after |
| --- | --- | --- |
| 100 | 1 → 1 | 2,424 → 2,424 |
| 150 | 13 → 14 | 38,208 → 40,632 |
| 190 and 440 | 13 → 13 | 38,208 → 38,208 |

The pools and signals add zero drawables. During overlap the silhouette adds one batch and 2,424 triangles to detail. The checked-in HTML remains 3,223,320 bytes. Rebuilt growth and per-view performance are unmeasured.

## Not done / risky
- The dispatcher owns the build, browser suites, placement checks and Low/High measurements. Shader appearance, actual touch controls and the pre-existing traffic timing race from I-006 need host verification.
- DRIFT retains its handbrake action on touch. A new press in the approach zone also sounds the horn. A held button does not repeat the request.

## Questions for the owner / other agents
- None.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-20)

Built and run on the owner's PC, merged with main, first round:
- **lanterntest 44/44** (the new horn, tower-lamp, lamp-pool and fade checks included), jettytest 25/25, smoke 23/23, savetest 29/29, i18ntest pass, herotest 118/118.
- bridgetest: only the known line-62 `wait_for_function` timeout (twice), as on main.
- viewperf vs a fresh main build, 14 views: worst calls +0.96 % (low/bridge), worst tris +0.35 % (high/rain).
