# T-086 Driftwood jump score

Branch `agent/codex/T-086-jump-score`

## What changed

- `src/game/stunts.js` estimates the moving leaf's lip crossing from the approach samples, reconstructs the peak and landing from the continuous flight arc, and measures Driftwood distance and height to the nearest half metre. It keeps the existing clean-landing check, payout formula, and discovery award.
- `tests/r004fixes.py` replays the same approach at 20, 30, 60, and 120 Hz in live clock order. It checks live cash and the persisted first award at each rate, then checks the repeat deduction and map discovery.

## Verification

- `npm run build` passed using `npm.cmd run build` in PowerShell. The built HTML was 3,354,879 bytes, 4,261 bytes smaller than the checked-in HTML (3,359,140 bytes).
- `python tests/r004fixes.py` passed all 51 checks. At 20, 30, 60, and 120 Hz, the sedan measured 28 m of distance and 7.5 m of height, earned $780 on discovery, and saved a balance of $10,780 from $10,000. The 30 Hz repeat earned $530.
- `python tests/smoke.py` passed all 23 checks, including the five placement probes. Both browser suites used the specified local Chrome and reported zero page errors.
- Geometry accounting for Low and High is +0 draw calls and +0 triangles per view. The changes run on the CPU and add no geometry or models. The task excludes a view benchmark for this change.

## For the dispatcher

- There are no open questions. The replay covers the reported sedan approach and four frame rates.
- The build rewrote `dist/index.html` and refreshed the music credits in `README.md`. Both files were restored and verified against their original hashes.
- The environment declined the cleanup command for the ignored `node_modules/.t086-checks` directory, which holds the build backups and local cache.
