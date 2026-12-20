# T-070 Map search and reachable cards

Codex · `agent/codex/T-070-map-search` · Ready for review

## Changes

- `src/ui/bigmap.js` searches released addresses, streets and map pins by English and Chinese names and aliases. Exact matches come first. Shared aliases keep their distinct destinations. Keyboard focus previews the card, and Enter or a tap opens its waypoint action. Tab navigates the dialog and Escape closes it.
- `src/ui/bigmap.js` pins the signed walk at the Back Bay rear walk (−50, −136) and at the sand end of the central Coral Beach boardwalk (−15, 116). The cards give directions in both directions. Upstairs places use the street door for the waypoint. Blocked land area anchors use a nearby open walking navigation cell when one is available.
- `src/i18n/zh.js` supplies the Simplified Chinese search controls, names and directions. `src/i18n/strings.en.json` was regenerated with `node tools/i18n-extract.mjs`.
- `tests/bigmaptest.py` adds keyboard and touch coverage, including alias ranking, shared aliases, active districts, live translations and routes to both walk endpoints.

## Verification

- `npm.cmd run build` passed. The final bundle was 3,514,497 bytes, 1,736 bytes above the starting Windows working copy and 8,155 bytes above the indexed HTML.
- `python -B -u tests/bigmaptest.py` passed 64/64 on the first build. After fixing the missing Tidewell street lookup and blocked area waypoints, the confirmation run passed 66/66 on the final build.
- `python -B -u tests/i18ntest.py` passed 45 checks on the first build, with 2,773/2,781 catalogue entries translated (99.7%). The area and street update added no translation keys. The extractor regenerated the same 2,781 keys for the final build.
- `python -B -u tests/smoke.py` passed 23/23 on the final build. All five placement probes were clean. Browser checks used local Chrome with SwiftShader and reported no page errors.
- The changes add 0 WebGL draw calls and 0 triangles per Low and High view. The map draws the new markers on the existing 2D canvas. The geometry-only performance benchmark was skipped.

## Open questions

None.

## For the dispatcher

- The build temporarily rewrote `dist/index.html` and `README.md`. Both were restored from the index with `git checkout-index` because ordinary checkout required an index lock outside the worktree. The handoff is the only extra delivery file.
- Phone checks used Chrome touch emulation. Physical phones and the full noon and 22:00 signed walk remain unverified. T-074 covers the walk.
- No dependencies or network access were needed. No other misses in the brief.
