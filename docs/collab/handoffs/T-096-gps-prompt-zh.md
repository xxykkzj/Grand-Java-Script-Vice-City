# T-096 Chinese GPS prompts

Branch `agent/codex/T-096-gps-prompt-zh`

## What changed

- `src/game/gps.js` builds complete turn, straight-ahead and flight instructions with explicit distance units. Direct flights use the full remaining distance because the route stores its destination in the tail. The banner renders distance, ETA and the fallback notice as individual translated text nodes.
- `src/i18n/zh.js` translates the complete GPS phrases and their units. The specific turn templates take priority over `{0} NOW`. The straight-ahead templates render `继续直行` and the saved-game menu keeps `继续游玩`.
- `src/i18n/strings.en.json` was regenerated with `node tools/i18n-extract.mjs` to include the full GPS templates and units.
- `tests/i18ntest.py` checks the displayed banner for all eight turns, straight-ahead and real flight routes in both units, approaching a destination, both off-path instructions and the no-route notice. It also checks the GPS toasts for arriving, setting a story or side-job waypoint and trying to route without an objective.

## Verification

- `npm run build` succeeded. The round 2 bundle was 3,591,962 bytes, up 396 bytes from the round 1 build and down 5,286 bytes from the original worktree bundle. The pre-build contents of `dist/index.html` and `README.md` were restored byte for byte.
- The first `python -B tests/i18ntest.py` run stopped after 60 reported passes and one fixture error because the test tried to assign to the getter-only `story.J`. The confirming run stubbed `J.sideOpen` and passed all 72 reported checks in Chrome, including 16 GPS banner checks and 4 GPS toast checks, with 0 failures. Chinese catalogue coverage was 2,823/2,823.
- `python -B tests/smoke.py` passed once in Chrome with 23 checks passed and 0 failed, including all five placement checks.
- Low and High have an expected delta of 0 draw calls and 0 triangles per view. The change only affects banner text and was not benchmarked, per the task's geometry-only benchmark rule.

## Open questions

None.

## For the dispatcher

- No unfinished work or missing verification.
- No lasting changes outside the task scope.
- No gaps in the brief.
