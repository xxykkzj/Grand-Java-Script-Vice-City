# Headless checks

Run these after `npm run build`. They need Python 3 with Playwright (`pip install playwright --break-system-packages`) and Chrome (`/usr/bin/google-chrome`, or set `CHROME=`); rendering goes through SwiftShader, so no GPU is needed. Each script prints PASS/FAIL lines and a total.

| Script | Covers |
| --- | --- |
| `bridgetest.py` | the causeway's arched span: placement checks, deck height, driving over it, standing on it, traffic on it, boats under it |
| `herotest.py` | the close-up cars: who gets one, paint, wheels rolling and steering, the swap back (`--shot` saves /tmp/hero_row.png) |
| `parktest.py` | Sawgrass Key: placement checks, trestle, airboat, ranger, album, scope (35 checks) |
| `smoke.py` · `beach.py` · `cheat.py` · `savetest.py` | the regression set: story opening, beach services, cheats, saves (22 + 35 + 24 + 25 checks) |
| `navtest.py` · `driverslots.py` · `heroalloc.py` · `solidpairs.py` | feature checks for T-009, T-011, T-010, T-013 |
| `viewperf.py` | fixed-view performance: JS ms, draw calls, triangles, frame gaps; `--baseline` compares two runs |

`common.py` boots the built game with the debug API (`?debug`), starts a new game and skips the opening scene. The smoke, beach, cheat and save scripts were rewritten for the current game in T-006 (the originals were lost outside the repo).
