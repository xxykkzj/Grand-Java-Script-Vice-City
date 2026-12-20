# T-020c Chinese for tonight's new lines: handoff
Agent: antigravity · Worktree: gjsvc-T-020c · Status: review

## What changed

- Regenerated `src/i18n/strings.en.json` with `node tools/i18n-extract.mjs` (2,818 keys, 148 patterns).
- Updated `src/i18n/zh.js` with 41 new Simplified Chinese entries (3,080 unique keys total, 0 duplicates), bringing extracted catalogue coverage from 2,791/2,818 (99.0%) to 2,818/2,818 (100.0%):
  - **Fireworks cruise (T-032, 12 extracted keys):** `FIREWORKS CRUISE`, `CRUISE TICKET COSTS $20`, `F TO SIT / E FOR THE NEXT STOP`, `SUNNY`, `LOOK AT THAT. THE WHOLE BAY GOT DRESSED UP.`, `NEXT STOP: DRIFTWOOD PIER`, `THE CRUISE IS OUT ON THE BAY`, `get off at Driftwood Pier`, `board the cruise ($20)`, `check the cruise`, `BOARD $20`, `CRUISE`. Keeps Driftwood Pier as 浮木栈桥 and Sunny's warm tone.
  - **Walk-in interiors and notice boards (LC7, 4 extracted + 14 runtime keys):** extracted `READ`, `TODAY`, `TOMORROW`, `MATCH`, plus runtime-only UI strings not scanned by `i18n-extract.mjs` — lowercase menu footer tokens (`read`, `match`), uppercase room entry toast titles (`HOTEL MIRABEL`, `SPIN CYCLE`, `SUNBURST BODEGA & FUEL`), the 7 indoor use hints from `src/world/lifeModels.js`, and 2 pattern templates (`MANGOES IN THE WINDOW! HERE’S TODAY’S TIP. {0}`, `RIGHT CUBBY! HERE’S THE NEXT GET-TOGETHER. {0}`) so `lifeRooms.js` composite success messages translate both the fixed sentence and the appended venue name.
  - **Scheduled bay traffic (LC8, 3 extracted keys):** `berth`, `waiting`, `sailing`.
  - **Big-map signed walk labels (T-070, 2 extracted keys):** `Back Bay` (`后湾`), `Coral Beach` (`珊瑚海滩`), matching `src/world/addresses.js` (T-068 rule).
  - **Lantern Causeway pullouts & mile markers (A11, 6 extracted keys):** `ARCHWAY BAIT & BREW`, `DRIFTWOOD FISHING BAY`, `BAYVIEW TACKLE & COFFEE`, `MILE 1 · CAUSEWAY`, `MILE 2 · CAUSEWAY`, `MILE 3 · CAUSEWAY`.
- Verified zero banned words in `src/i18n/zh.js` and `src/i18n/strings.en.json`.

## Files

- `src/i18n/strings.en.json` — regenerated English key index (2,818 keys, 148 patterns).
- `src/i18n/zh.js` — added 41 Simplified Chinese entries (0 duplicate keys).
- `docs/collab/handoffs/T-020c-zh-batch.md` — this handoff.

## Checks and numbers

Ran once each in sequence using `CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"` with SwiftShader:

- `node tools/i18n-extract.mjs --check`: passed (2,818 keys, 148 patterns, exit 0).
- `npm.cmd run build`: passed. Rebuilt `dist/index.html` was 3,586,358 bytes (3,502.3 KB), vs 3,589,944 bytes tracked on disk (−3,586 bytes on disk due to line-ending normalization; `src/i18n/zh.js` grew by ~1.7 KB). Both `dist/index.html` and `README.md` were restored byte-for-byte after verification and verified by SHA-256 hash.
- `python -B -u tests/i18ntest.py`: passed 52/52 checks (0 failed), `zh.js` coverage **2,818/2,818 (100.0%)**, desktop (1280×720) and mobile (390×844) flows, zero page errors.
- `python -B -u tests/smoke.py`: passed 23/23 checks (0 failed), all five placement checks (`footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad`) clean, zero page errors.
- **Performance budget:** 0 draw calls and 0 triangles added on Low and High (translation data only; no geometry or render-pass changes, so `viewperf.py` was not run per AGENTS.md).

## Open questions

- None blocking. Note that `src/world/lifeModels.js` indoor use hints (`check the delivery slip`, etc.) are not currently scanned by `tools/i18n-extract.mjs` because `src/world/` files without `.toast(` are skipped, and `src/game/lifeRooms.js` joins `activity.passed` and `tip.name` with a space rather than ` · `. Both are covered in `src/i18n/zh.js` now so the Chinese UI translates them cleanly at runtime.

## For the dispatcher

- **Could not do here:** Git commands (`git status`, `git checkout`, committing, pushing, PR creation) were not run because the worktree's shared `.git` directory sits outside the workspace sandbox and commits/PRs remain with the dispatcher. `dist/index.html` and `README.md` were restored from pre-build byte-for-byte backups and SHA-256 verified instead of `git checkout`.
- **Outside claimed files:** Only this handoff (`docs/collab/handoffs/T-020c-zh-batch.md`). `docs/collab/BOARD.md`, `docs/collab/LOG.md`, `dist/index.html`, and `README.md` remain unchanged.
- **Brief notes:** T-052 (cake run), LC4 (life lines), and most of T-070 (map search) were already translated in `zh.js` prior to this batch; the 27 untranslated extracted keys were T-032 (12), LC7 (4), LC8 (3), T-070 (2), and A11 causeway pullouts/mile markers (6). Fourteen additional LC7 runtime strings were added alongside them so indoor hints, room entry titles, menu footers, and composite tip messages do not fall back to English.
- **Dependencies / network:** None needed; all checks ran locally with installed dependencies.
