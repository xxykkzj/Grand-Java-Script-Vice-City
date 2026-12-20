# T-089 Toast race handoff

Codex · `agent/codex/T-089-toast-race`

## What changed

- `tests/i18ntest.py` captures the rendered toast in the same browser callback that triggers it, including the GPS arrival toasts. The translation, fallback, formatting, and subtitle assertions check the DOM output.
- `docs/collab/handoffs/T-089-toast-race.md` records the build and test results.

`src/ui/hud.js` writes the toast synchronously. The HUD and debug API expose no toast history. Capturing the text in the action callback prevents a later radio or game toast from replacing it before the test can read it.

## Verification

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

- The build temporarily regenerated `dist/index.html` and the music credits in `README.md`. Both were restored from Git with working-tree filters because checkout requires an index lock outside this worktree.
- The build's npm logs and metadata remain in the ignored `node_modules/.cache/t089-npm` directory. The cleanup command could not obtain approval.
- The requested build and seven test processes completed offline with existing dependencies. No dispatcher action is needed for verification.
