# LC4 · Notices and room activities

Codex · `agent/codex/LC4-life-lines` · English index refresh pending

## What changed

- `src/game/lifeLines.js` supplies seven notices per week, including both possible Thursday destinations, and three room puzzles. All player text uses fields recognised by the extractor.
- `tests/lifelines.mjs` adds the first check of these lookups. The existing city week test covers the clock and locations only.
- `docs/collab/handoffs/LC4-life-lines.md` records the interface and results.

## Integration

- LC5 can call `lifeNotice(row.id, { wet, closed })` for either `cityWeek` row. Display its `name` and `text` with the start and end from the clock. The Thursday switch selects `spinOpening` or `firstLight`. Use the active weather decision for `wet`. The calendar's `rain` field names a fallback even on a dry day.
- LC7 can call `lifeActivity(siteId, { wet, closed })` with `sunburst`, `spinwash` or `mirabel`. Display `name` and `hint` at the door. An open entry also has `text`, three `choices` with IDs and labels, an `answer` ID, retry copy in `why` and success copy in `passed`. Use `tip` to append today's notice at Sunburst or the next gathering at Mirabel. Spin Cycle has no tip.
- Both lookups default to dry, return null for unknown IDs and share frozen records. Closed takes precedence over rain. Keep the open record and selection in the room until exit so an indoor visitor can finish after close.

## Checks and numbers

- `node tests/lifelines.mjs` passed 5/5, including both weeks, rain cues, Thursday preview, answers, closed states and unknown IDs.
- `npm run build` passed 1/1. On disk the HTML went from 3,359,140 to 3,353,451 bytes. Normalising CRLF gives identical content and zero growth. LC4 has no runtime import or geometry. Expected Low and High change is 0 calls and 0 triangles per view, within 10%. No viewperf run.
- `python tests/smoke.py` passed 23/23 in local Chrome with SwiftShader. All five placement checks returned empty arrays and there were no page errors.
- `node tools/i18n-extract.mjs --check` failed 0/1 passed, exit 2. The extractor found 2,727 keys and 144 patterns. All 52 missing keys are new LC4 strings. The checked-in index has 2,675 keys. No extra keys or pattern mismatches. Each check ran once.

## Open questions

P3 keeps Mirabel open all day. Its closed hint pauses postcard sorting only and explicitly keeps the lobby open. For notices, closed means the gathering has ended. The room door hints separately give the next opening at 07:00 or 06:00.

## For the dispatcher

- The brief requires an up-to-date index check but omits `src/i18n/strings.en.json` from LC4's claim. The board reserves that file for LC10 and the brief prohibits editing the board. I left the index untouched. Run `node tools/i18n-extract.mjs` and include the generated index before integration to clear the build check.
- The build temporarily wrote `dist/index.html` and `README.md`. I restored their original bytes and verified both hashes. Local runtime caches were removed. Only the two claimed files and this requested handoff remain. No dependency install, network access or external edits needed.
- LC5 and LC7 own the runtime hooks. No other brief gaps.
