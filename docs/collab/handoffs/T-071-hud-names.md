# T-071 HUD place names

Codex · `agent/codex/T-071-hud-names` · Ready for review

## What changed

- `src/ui/hud.js` shows the actor's resolved neighbourhood name and applies the existing HUD capitalization in English and the address alias in Chinese. The locale switch also repaints a held name while paused. The terrace keeps its existing venue label.
- The HUD accepts a new neighbourhood after 700 ms of uninterrupted observed membership or when the resolver agrees at eight probes around the actor at a radius of 4 m. The probes follow the actor's supported surface. `debug.where()` still returns the current address immediately.
- `tests/zonehud.py` checks boundary jitter, both thresholds, a paused language switch, a pier edge and the difference between the causeway deck and water at the same coordinates.

## Verification and numbers

- `npm run build` succeeded using the installed dependencies. The build was 3,455,691 bytes versus 3,460,897 bytes for the checked-in HTML, a net decrease of 5,206 bytes against that artifact.
- `python tests/zonehud.py` passed 16 of 16 checks in Chrome with SwiftShader, including the page error check.
- `python tests/smoke.py` passed 23 of 23 checks in the same setup, including all five placement checks and the page error check.
- The HUD writes one DOM label and adds zero draw calls and zero triangles on Low and High. The HUD uses the lightweight membership resolver each frame and calls the full resolver when that membership changes. No geometry or models were added, so the brief's test scope excludes `viewperf`.

## For the dispatcher

- The 4 m check samples the address mask at eight angles. Its geometric precision on curved and oblique seams is limited by that sampling. The time threshold also covers narrow zones and locations that stay close to a seam.
- The build temporarily rewrote `dist/index.html` and `README.md`. Both were restored and verified against their original hashes. The project-local `.t071-local` folder holds temporary copies and build caches. The execution tool could not obtain approval to remove that folder.
- No open questions, dependency installs, online checks or work in another directory.
