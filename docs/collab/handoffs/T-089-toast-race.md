# T-089 Toast race handoff

Codex · `agent/codex/T-089-toast-race`

## What changed

- `tests/i18ntest.py` keeps main's GPS banners and toasts, live place names, Tidewell labels, and updated Chinese expectations. It captures the rendered toast in the browser callback that triggers it, including GPS arrivals and story jobs. The translation, fallback, formatting, and subtitle assertions check the DOM output.
- `docs/collab/handoffs/T-089-toast-race.md` records the build and test results.

`src/ui/hud.js` writes the toast synchronously. The HUD and debug API expose no toast history. Capturing the text in the action callback prevents a later radio or game toast from replacing it before the test can read it.

## Verification

### After resolving the merge (December 21)

`python tests/i18ntest.py` ran once with the installed Chrome executable and the existing `dist/index.html`. It exited 0 with 72 PASS lines and zero failures. All 2,855 Chinese strings were covered. Both the desktop and phone scenarios passed, including the GPS, live place name, and Tidewell checks. The run used existing dependencies and required no network access.

### Before merging main (December 20)

`npm.cmd run build` passed offline. The Python tests ran with `CHROME` set to `C:\Program Files\Google\Chrome\Application\chrome.exe`.

| Run | PASS lines | Failed checks | Exit code | Seconds |
| --- | ---: | ---: | ---: | ---: |
| `python tests/i18ntest.py` #1 | 45 | 0 | 0 | 304.0 |
| `python tests/i18ntest.py` #2 | 45 | 0 | 0 | 311.9 |
| `python tests/i18ntest.py` #3 | 45 | 0 | 0 | 254.0 |
| `python tests/i18ntest.py` #4 | 45 | 0 | 0 | 496.1 |
| `python tests/i18ntest.py` #5 | 45 | 0 | 0 | 412.1 |
| `python tests/i18ntest.py` #6 alongside smoke | 45 | 0 | 0 | 253.0 |
| `python tests/smoke.py` alongside #6 | 23 | 0 | 0 | 84.0 |

All six i18n runs covered 2,544 of 2,544 Chinese strings and passed the desktop and phone scenarios. Smoke passed all five placement checks and reported zero page errors.

## Performance and build output

The test runs outside the game bundle, so its draw-call and triangle deltas are zero on Low and High. This follows from the build inputs.

The local build produced a 3,302,639-byte HTML file, 3,414 bytes larger than the checked-in working copy. The patch contains only the Python test and this handoff.

## Open questions

None.

## For the dispatcher

- Stage the resolved `tests/i18ntest.py` and this handoff when finishing the pending merge. The worktree's Git index is outside the permitted project directory.
- The merge follow-up used the existing bundle for the single requested i18n suite. The build and smoke commands in the general rules were skipped per the merge-specific test scope.
- The December 20 build briefly regenerated `dist/index.html` and the music credits in `README.md`. Both were restored before this follow-up. The ignored `node_modules/.cache/t089-npm` directory contains metadata from that build.
