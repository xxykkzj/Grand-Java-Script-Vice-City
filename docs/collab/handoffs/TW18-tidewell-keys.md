# TW18 Tidewell display keys

Codex · `agent/codex/TW18-tidewell-keys` · base `7d05b00`

## What changed

- `src/game/park.js` displays `TAKEOFF` for the pelican's `lift` action in the album and viewfinder. The album translates each badge in its own text node and uses a specific pattern for badge-only rewards. Outfit vouchers remain out of the badge strip.
- `src/game/tidewell.js` looks up the First Light touch button as `SET WAKE-UP CALL`, with `WAKE-UP CALL` as its English label. The job keeps its original title and ID.
- `src/i18n/zh.js` adds the desk and individual badge translations and updates the pelican prompt and badge reward copy.
- `src/i18n/strings.en.json` was regenerated with the updated keys and source locations.
- `tests/i18ntest.py` checks the live lift and desk buttons, the job title, the pelican card, a badge-only reward and two earned badges sharing the album strip. It switches languages with the album open and checks that the original badge IDs survive the repaint.
- `tests/tidewellfauna.py` logs what the atlas draws and names each missing caption. Its `--atlas-only` option keeps the original map view and pin selection and runs just the bilingual caption assertion plus the runner's page-error check.

Pelican action tags, photo IDs, badge IDs and the save schema stay unchanged.

## Verification

- `node tools/i18n-extract.mjs` regenerated 2,815 keys, including 148 patterns. Chinese coverage was 2,791/2,815 (99.1%).
- `npm.cmd run build` passed. The built HTML grew from 3,581,655 to 3,582,089 bytes (+434 bytes), comparing builds from the same worktree before and after the changes.
- `python -B -u tests/i18ntest.py` passed 52 checks with 0 failures using the specified Chrome executable and SwiftShader. No page errors.
- `python -B -u tests/tidewellfauna.py` passed 77 checks with 1 failure. The Chinese atlas assertion expected both `潮井岛` and `TIDEWELL KEY` in the same redraw. The photo, reward, Continue and Lagoon horn checks passed. No page errors.
- `python -B -u tests/smoke.py` passed 23 checks with 0 failures, including all five placement probes. No page errors.
- The changes affect DOM text only, adding 0 draw calls and 0 triangles per view on Low and High by inspection. The task excludes `viewperf` for changes without geometry or models.

## Round 2 atlas diagnosis

- Ran `python -B -u tests/tidewellfauna.py --atlas-only` once against the clean `origin/main` bundle at `8beccf1` and once against the rebuilt TW18 worktree at `7d05b00` plus its changes. The baseline bundle and shared test harness were exported to an isolated temporary copy inside the project directory. Both runs had 0 passing caption checks, 1 failure and no page errors.
- Both runs drew `北 ▲`, `轮班街`, `SHIFT ROW` and `50 M`. Both measured `潮井岛` and `TIDEWELL KEY` and drew neither. At 480 × 270 and zoom 1.55, the Tidewell anchor projected to (263.25, 125.7). The measured ascent and padding put the caption rectangle's top at y=112.1. The wrapped `#bmhead` toolbar ends at y=114 and spans the caption horizontally. The atlas rejects the two lines as one block because the rectangles overlap by just under 2 px.
- T-070 added the search field to the wrapped toolbar. The overlap is confirmed on the current builds. The point at which the toolbar first began to overlap the caption was not tested.

## For the dispatcher

- Round 2 touched the now-authorized test and this handoff. The build generated `dist/index.html` and rewrote the README music credits. Both were restored byte-for-byte to their pre-build state. The temporary baseline copy was removed.
- No dependency installation or network access was needed.

**Board-ready line**

| Task | Acceptance | Owner | Status | Files | Evidence |
| --- | --- | --- | --- | --- | --- |
| Restore the Tidewell atlas caption after the map search layout change | At 480 × 270 and zoom 1.55, draw `潮井岛` and `TIDEWELL KEY` in one redraw while keeping both lines clear of the map controls. | open | todo | `src/ui/bigmap.js`, `tests/tidewellfauna.py` | Clean `origin/main` `8beccf1` and TW18 reproduce the same overlap. The wrapped `#bmhead` ends at y=114 and the Tidewell caption starts at y=112.1, so the collision check suppresses both lines. |
