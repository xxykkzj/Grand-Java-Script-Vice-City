# T-020c Chinese for the newest lines (Otis's Neon Yard): handoff
Agent: antigravity · Worktree: gjsvc-T-020c2 · Status: review

## What changed

- Regenerated `src/i18n/strings.en.json` with `node tools/i18n-extract.mjs` (`2,855` keys, `167` patterns).
- Updated `src/i18n/zh.js` with **86 new Simplified Chinese entries** (`3,175` unique keys total, `0` duplicates), bringing extracted catalogue coverage from **2,823/2,855 (98.9%)** to **2,855/2,855 (100.0%)**:
  - **Otis's Neon Yard — extracted keys (A10, 32 keys):** Otis Vane's 4 ambient lines, row breaker prompts/toasts (`flip breaker {0}`, `switch off breaker {0}`, `{0} · ON`, `{0} · OFF`, `{0}/3 BREAKER ROWS LIT`, `{0}/3 BREAKER ROWS LIT{1}`, `THE ARROW SIGN IS SPUTTERING (E OR ZAP)`, `YARD TEST-FIRED · ALL 3 ROWS LIT!`, `OTIS: “THAT IS 1986 RIGHT THERE! STEP UP FOR A FREE CUSTOM HOME SIGN”`), sputtering `OPEN 25 HRS` repair (`OPEN 25 HRS · COIL JUMP-STARTED!`, `STEADY NEON HUM · OTIS GIVES YOU A NOD`, `tap sputtering neon coil`), and custom home-sign workshop UI (`OTIS'S NEON YARD · CUSTOM HOME SIGNS`, `PICK A SHAPE · {0}`, `PICK TUBE COLOUR · {0}`, `BEND SIGN`, `FREE CUSTOM BEND`, `MOUNTED`, `REMOVE SIGN`, `Take down the custom sign from this home.`, `Choose another home.`, `Choose another shape.`, `CUSTOM NEON MOUNTED · {0}`, `{0} IN {1} · LOOK UP OUTSIDE YOUR HOME`, `CUSTOM SIGN REMOVED`, `{0} · TRANSFORMER CAPPED`, `{0} · Buy at {1} first.`, `talk to Otis (custom home signs)`).
  - **Otis's Neon Yard — runtime-only UI keys not scanned by `i18n-extract.mjs` (54 keys):**
    - Composite pattern `{0}/3 BREAKER ROWS LIT · THE ARROW SIGN IS SPUTTERING (E OR ZAP)` so the appended sputter notice translates cleanly instead of leaving a leading ` · ` unmatched in `{1}`.
    - Speaker, touch buttons, menu tags, split-district token, and lowercase footer verbs (`OTIS`, `BREAKER`, `TAP COIL`, `FOR SALE`, `NO SIGN`, `choose`, `bend sign`, `GLASSWATER, FLOOR 27`, `${0} (FREE ONCE ALL 3 BREAKERS ARE LIT)`).
    - Otis's 9 runtime shop/workshop dialogue & validation lines (unowned-home decline, sign-removed reply, insufficient-cash toast, mounted confirmation, all-3-rows-lit greeting, lit-count/price greeting, home-not-owned prompt, roofline shape prompt, colour prompt).
    - All 3 breaker row names (`ROW 1 · OLD TOWN CLASSICS`, `ROW 2 · HARBOUR & HIGHWAY`, `ROW 3 · STARLIGHT ALLEY`), all 7 sign shapes (uppercase names, lowercase names used in `Mounted that ${sName.toLowerCase()}`, and descriptions), and all 6 tube-colour descriptions plus 5 new colour names (`HOT MAGENTA`, `ELECTRIC CYAN`, `TANGERINE`, `SUNSET GOLD`, `LIME MINT`; `ULTRAVIOLET` already exists in `zh.js`).
- Preserved T-068 place names (`Old Town` -> 老城区, `Lumina Boulevard` -> 流光大道, `Solano Key` -> 索拉诺岛, `Tidewell` -> 潮井岛), existing agency/home names (`Coral Keys 房产中介`, `Skyline 地产`, `海景单间 2B`, `Driftwood Dory 船屋`, `Paloma 别墅`, `天际顶层复式`, `Sol 别墅`), and character names (`Otis`, `Marty Glitz`, `BEEP-86`).
- Verified zero banned words across `src/i18n/zh.js`, `src/i18n/strings.en.json`, and this handoff, and simulated `src/i18n/i18n.js` `t()` across all 70+ Neon Yard runtime strings with zero untranslated fallbacks.

## Files

- `src/i18n/strings.en.json` — regenerated English key index (`2,855` keys, `167` patterns).
- `src/i18n/zh.js` — added 86 Simplified Chinese entries (`3,175` unique keys, `0` duplicates).
- `docs/collab/handoffs/T-020c-neon-yard-zh.md` — this handoff.

## Checks and numbers

Ran once each in sequence using `CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"` with SwiftShader:

- `node tools/i18n-extract.mjs --check`: passed (`2,855` keys, `167` patterns, exit `0`).
- `npm.cmd run build`: passed. Rebuilt `dist/index.html` was `3,638,917` bytes (`3,553.6 KB`) vs `3,638,886` bytes tracked on disk (`+31` bytes net on disk after line-ending normalization; `src/i18n/zh.js` added 86 entries). Both `dist/index.html` and `README.md` were restored byte-for-byte afterward and verified by SHA-256 (`dist/index.html`: `E2E3E5165E13B92DD850A3FB143FF7A595F64D139E130721A519F0271703432E`; `README.md`: `D55252A09709233E8A4430DF4303D47EB23D038747D2CB3592223C66D4B3CF6A`).
- `python -B -u tests/i18ntest.py`: passed **72/72** checks (`0` failed), `zh.js` coverage **2,855/2,855 (100.0%)**, desktop (`1280×720`) and mobile (`390×844`) flows, `0` page errors.
- `python -B -u tests/smoke.py`: passed **23/23** checks (`0` failed), all five placement checks (`footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad`) clean, `0` page errors.
- **Performance budget:** `0` draw calls and `0` triangles added on Low and High (translation data only; no geometry or render changes, so `viewperf.py` was not run per AGENTS.md).

## Open questions

- Three single-word English keys reused by A10 already exist in `src/i18n/zh.js` with context-specific translations from earlier features and were left untouched to avoid regressing existing UI:
  1. `ULTRAVIOLET` (`src/game/story.js:403` rooftop cocktail -> `"紫外线特调"`), also used as a neon tube colour name in `src/world/neonYardModels.js:35`.
  2. `CLEAR` (`src/world/environment.js:50` weather -> `"晴朗"`), also used as the `REMOVE SIGN` row tag in `src/game/neonYard.js:354`.
  3. `SWITCH OFF` (`src/game/homes.js:247` home radio -> `"关闭播放"`), also used as the breaker touch-button label in `src/game/neonYard.js:447`.
  If the lead wants separate Chinese wording for those three in Otis's Neon Yard, a small follow-up in `neonYard.js`/`neonYardModels.js` can disambiguate the English tokens (e.g. `ULTRAVIOLET TUBE`, `REMOVE`, `BREAKER OFF`).

## For the dispatcher

- **Could not do here:** Git commands (`git status`, `git checkout`, committing, pushing, PR creation) were not run because the worktree's shared `.git` directory sits outside the workspace sandbox and commits/PRs remain with the dispatcher. `dist/index.html` and `README.md` were restored from pre-build byte-for-byte backups and SHA-256 verified instead of `git checkout`.
- **Outside claimed files:** Only this handoff (`docs/collab/handoffs/T-020c-neon-yard-zh.md`). `docs/collab/BOARD.md`, `docs/collab/LOG.md`, `dist/index.html`, and `README.md` remain unchanged.
- **Misses in the brief:** None. Note that besides the 32 extracted keys from `src/game/neonYard.js`, A10 emits 54 additional runtime UI strings from `src/game/neonYard.js` (Otis's menu replies, touch labels, tags) and `src/world/neonYardModels.js` (breaker row names, sign shapes/colours and their descriptions) that `tools/i18n-extract.mjs` skips; all 54 were added to `src/i18n/zh.js` alongside the 32 extracted keys so the Neon Yard UI translates cleanly end-to-end.
- **Dependencies / network:** None needed; all checks ran locally with installed dependencies.
