# Headless checks

Run these after `npm run build`. They need Python 3 with Playwright (`pip install playwright --break-system-packages`) and Chrome (`/usr/bin/google-chrome`, or set `CHROME=`); rendering goes through SwiftShader, so no GPU is needed. Each script prints PASS/FAIL lines and a total.

| Script | Covers |
| --- | --- |
| `bridgetest.py` | the causeway's arched span: placement checks, deck height, driving over it, standing on it, traffic on it, boats under it |
| `herotest.py` | the close-up cars: who gets one, paint, wheels rolling and steering, the swap back (`--shot` saves /tmp/hero_row.png) |
| `parktest.py` | Sawgrass Key: placement checks, trestle, airboat, ranger, album, scope (35 checks) |

`common.py` boots the built game with the debug API (`?debug`), starts a new game and skips the opening scene. The older smoke, beach, cheat and save scripts lived outside the repo and were lost when the integrator's environment was reset; T-006 on the board covers rewriting them here.
