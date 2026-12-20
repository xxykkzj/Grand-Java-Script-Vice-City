# T-081 · Continue without a world and restore clear of moored boats

Codex · `agent/codex/T-081-continue-no-world` · stacked on T-039 at `c93b20c`

## What changed

- `src/game/saves.js` restores jobs before branching on the world. With no snapshot, Continue keeps the normal start and records the cash already supplied by the rules. The profile write leaves the world empty. Schema 7 is unchanged.
- `src/vehicles/boats.js` uses the existing hull circles for stationary craft in the save sample, fallback, nearby search and boarding paths. Each search excludes the boat being restored and reuses the same circles through refinement. The player moves to the helm immediately. Deck placement and moving encounters still use their original handlers.
- `tests/savetest.py` migrates seven jobs without a motel, checks the profile before autosave, spends down to $12,617 and continues again. It saves at an empty Driftwood stand, verifies separation, player and slot coordinates and both hulls on tick one after the rental returns, and checks that a moving rental leaves the saved spot available. The award fixtures stay paused between photo locations to avoid a fall before the next save.

## How to check

Use the local Chrome executable with SwiftShader. Run `npm run build`, then `python tests/savetest.py` three times and once alongside `python tests/smoke.py`. Compare builds using `python tests/viewperf.py --views street driftwood --frames 20 --warmup 10 --seed 81 --width 480 --height 270` with `--out` and `--baseline`.

## My measurements

The T-039 base built to 3,290,960 bytes. The fix built to 3,291,355 bytes (+395 bytes).

The final save suite passed 69/69 three times, then 69/69 alongside smoke at 23/23. All five processes exited cleanly with no page errors. An earlier trial before the pause adjustment also passed 69/69. A separate browser probe of a v6 profile without a world kept 11 jobs and $12,000 on the second Continue. The same probe verified that another moored owned boat blocks recovery while a moving one and the restored boat itself do not.

I built a temporary copy of local `main` (`1a76f3e`) inside this worktree using its own browser harness and the updated save suite. The first attempt stopped during the photo fixture with an airborne player. After keeping those fixtures paused, the complete baseline passed 63/69. The six failures were the three job/grant assertions and the three rental separation, alignment and idle tick assertions. The second Continue on that build returned zero jobs and $150,000.

All eight geometry comparisons passed the +10% limit. Each tier passed all six placement probes on both builds. Times in ms are advisory on SwiftShader. The High street sample had 51.5 → 52 median pedestrians.

| Tier and view | Draw calls | Triangles | JS | Frame p50 | Frame p95 |
| --- | --- | --- | --- | --- | --- |
| Low street | 76 → 76 | 621830 → 621830 | 4.70 → 4.70 | 684.85 → 627.15 | 848.40 → 890.90 |
| Low driftwood | 62 → 62 | 649098 → 649098 | 4.60 → 4.10 | 248.45 → 260.60 | 478.70 → 315.20 |
| High street | 109 → 109 | 722552 → 722564 | 5.65 → 5.65 | 254.50 → 263.65 | 406 → 509 |
| High driftwood | 70 → 70 | 696891 → 696891 | 5.20 → 4.85 | 236.40 → 209.05 | 466.50 → 399.90 |

## Open questions

None.

## For the dispatcher

Exclude the untracked `.t081/` scratch directory from the change. It contains the local baseline copy, build backups, caches and measurement files. The environment rejected cleanup with an approval request failure even after checking the 905 files against the archive manifests and generated outputs. The directory can be removed in full.

The board in this checkout still lists T-081 as todo. I left the board and log untouched. No hooks in `src/main.js` or changes in `src/game/rules.js` were needed. All requested local checks ran. Hosted CI and physical device performance were outside this offline run. The build writes `dist/index.html` and `README.md`. Both were restored from project-local copies and checked against their original SHA-256 hashes. No other files outside the claim need integration.
