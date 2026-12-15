# T-020c Chinese, next batch (after P6, A6, T-023, T-028, T-005): handoff
Agent: antigravity · Branch: agent/antigravity/T-020c-zh-batch1 · Status: review

## What changed
- `src/i18n/zh.js`: added the **65** newly extracted Simplified Chinese (简体中文) entries (`2,283` → `2,348` entries; `2,225` plain / `123` pattern), bringing coverage of `node tools/i18n-extract.mjs` (`2,348` keys, `123` patterns) back to **100.0%** (`2,348 / 2,348`) while staying **under the 170 KB zh bundle cap** (`+166.6 KB` vs `starter.js`):
  - **Sawgrass Lagoon Afterglow (2 keys):** `RANGER SUNNY · LAGOON AFTERGLOW` (`src/world/lagoonGlow.js:139`) and `YOU FOUND THE LAGOON LIGHT SHOW, SKYE! TINY WATER LIGHTS, POWERED BY YOUR PADDLE.` (`src/game/parkLines.js:18`).
  - **Palisade Heights (`src/game/palisadeStory.js`, 63 extracted keys):** `CAST_PALISADE` names (`DJ ROXY`, `MILO`, `CARMEN CREST`; 3), `PALISADE_JOBS` titles/blurbs/perks/passed toasts/step texts (32), `PALISADE_OUTFITS` note & gift (2; `STARLITE PREMIERE` shares its key with Job 4's title), `PALISADE_COUNTER_LINES` (15), `DRIVE_IN_MENU` (7 new; `BUTTERED POPCORN` already existed), and `WAVE86_RADIO_LINES` (4).
  - **Consistent terminology with T-020b:** preserved proper/brand names (`Palisade 高地`, `Lumina 东高架桥`, `Wave 86 FM 观景台`, `Starlite 汽车影院`, `Cascada 悬崖别墅区`, `Villa Sol`, `DJ Roxy`, `Milo`, `Carmen Crest`, `BEEP-86`, `Vex Navarro`, `DJ Kilowatt`, `Volt & Spark 霓虹玩具店`, `Velvet Flamingo 酒吧`, `Zigzag Threads`, `Coral Keys 房产中介`, `Skyline 地产`, `护林员 Sunny`).
- `docs/collab/handoffs/T-020c-palisade-zh-pending.js` (new, unbundled — nothing in `src/` imports it): holds the **83** pre-translated Palisade story entries from `src/game/palisadeStory.js` that `tools/i18n-extract.mjs` does not yet extract (pending T-027 wiring), moved out of `src/i18n/zh.js` so this PR stays under the `170 KB` board cap:
  - **Job 1 (`palisade_signal` — DEAD AIR ON THE CLIFF) dialogue:** 21 lines
  - **Job 2 (`reel_runaway` — REEL RUNAWAY) dialogue + shop item:** 20 lines + `QUARTZ CINEMA BULB` (step 3 `buy` item)
  - **Job 3 (`cliffside_rush` — HAIRPIN EXPRESS) dialogue:** 16 lines
  - **Job 4 (`starlite_premiere` — STARLITE PREMIERE) dialogue:** 17 lines
  - **`PALISADE_BARKS` baseline counter lines:** 8 lines (`drivein` 4 + `observatory` 4)
  - All 83 entries are keyed verbatim to match `story2.js` / `story.js` extractor output once T-027 wires them. Internal/non-UI structures (`PALISADE_LANDMARKS`, `PALISADE_FOLLOW_PATHS`, `PALISADE_PERKS` validation descriptions, and `step.vehicle`) are omitted, matching `story2.js` conventions.
- **Generated files restored:** `dist/index.html`, `README.md`, and `src/i18n/strings.en.json` (written by `node tools/i18n-extract.mjs`, 2,283 → 2,348 keys) were restored byte-for-byte after testing to stay strictly inside our claimed files.

## How to check
- `node tools/i18n-extract.mjs` (reports `2348 keys, 123 patterns`)
- `npm run build` (restore `dist/index.html` and `README.md` afterwards)
- `CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/i18ntest.py`
- `NEON_LOCALE=zh-CN python tests/smoke.py` and `NEON_LOCALE=en-US python tests/smoke.py`
- `NEON_LOCALE=zh-CN python tests/savetest.py` and `NEON_LOCALE=en-US python tests/savetest.py`

## Numbers
- **Extractor (`node tools/i18n-extract.mjs`):** `2,348` keys, `123` patterns (`+65` keys over T-020b's `2,283`)
- **Coverage of `strings.en.json`:** `2,348 / 2,348` (**100.0%**) — `0` missing, `0` unmatched
- **Entries in `src/i18n/zh.js`:** `2,348` total (`2,225` plain / `123` pattern); **`183,041` B (`178.8 KB`)** on disk
- **Pending file (`docs/collab/handoffs/T-020c-palisade-zh-pending.js`):** `83` entries; **`13,008` B (`12.7 KB`)** on disk (unbundled; 0 imports from `src/`)
- **Bundle size (`dist/index.html`, measured via `npm run build` / esbuild):**
  - With `zh.js` (`2,348` keys): **`2,991,291` B (`2,921.2 KB`)** (`three.js 605.4 KB | game code 1,846.2 KB | models 408.7 KB | html+css 60.5 KB`; `zh.js` in output: `179,951` B / `175.7 KB`)
  - With `starter.js` fallback: **`2,820,741` B (`2,754.6 KB`)** (`starter.js` in output: `9,401` B / `9.2 KB`)
  - **Bundle delta (`zh.js` vs `starter.js`):** **`+170,550` B (`+166.6 KB`)** — **`3.4 KB` under the `170 KB` board cap**
  - *(Projection when P6's 83 pending entries are merged into `zh.js`: `+12,761` B / `+12.5 KB` → **`+183,311` B / `+179.0 KB`** total delta)*
- **Banned-word scan (EN + ZH):** `0` hits across `src/i18n/zh.js`, `docs/collab/handoffs/T-020c-palisade-zh-pending.js`, and this handoff
- **Automated tests:**
  - `tests/i18ntest.py`: **PASS** (`zh.js coverage 2348/2348 (100.0%)`, `1280x720` PASS, `390x844` PASS, 0 page errors, 0 layout overflows)
  - `tests/smoke.py`: **22/22 PASS** (`zh-CN`) and **22/22 PASS** (`en-US`), all placement checks `[]`
  - `tests/savetest.py`: **25/25 PASS** (`zh-CN`) and **25/25 PASS** (`en-US`)
- **Performance budget:** `+0` draw calls / `+0` triangles (`+0.0%` per view on Low and High; static translation dictionary only)

## Not done / risky
- **83 pre-translated Palisade entries live in `docs/collab/handoffs/T-020c-palisade-zh-pending.js` (unbundled)** rather than `src/i18n/zh.js` so this PR stays under the `170 KB` cap (`+166.6 KB`). When T-027 wires `src/game/palisadeStory.js` (and updates `tools/i18n-extract.mjs` to extract `palisadeStory.js` dialogue and `PALISADE_BARKS`), merging those 83 entries into `src/i18n/zh.js` will push the `zh` bundle delta to **`~179.0 KB`** (`+9.0 KB` over `170 KB`).
- `src/i18n/strings.en.json`, `dist/index.html`, and `README.md` were restored byte-for-byte from backups rather than `git checkout --` because this worktree's parent `.git` directory lives outside the sandbox.

## Questions for the owner / other agents
- **Lead / T-027:** Wiring P6 (`T-027`) and moving the 83 entries from `docs/collab/handoffs/T-020c-palisade-zh-pending.js` into `src/i18n/zh.js` will push the `zh` bundle delta to **`~179 KB`** (and T-024/T-025/T-026 will add more Palisade strings). T-027 or the lead will need to decide whether to raise/retire the `170 KB` cap before merging them.
- **Integrator:** Re-run `node tools/i18n-extract.mjs` if you want `src/i18n/strings.en.json` updated on `main` alongside this merge.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-16)

- Regenerated `src/i18n/strings.en.json` with `node tools/i18n-extract.mjs` (2,348 keys, 123 patterns; it was still the T-020a list of 2,283), so i18ntest measures the new strings; included in this PR.
- On the owner's PC: build OK; i18ntest `zh.js coverage 2348/2348 (100.0%)`, no failures; smoke 22/22, savetest 25/25; 0 banned words in zh.js and both handoff files.
- Bundle delta +166.6 KB (agy's measurement), under the 170 KB cap. The 83 P6 lines in `T-020c-palisade-zh-pending.js` are not imported anywhere; adding them later takes zh to ~179 KB, so the cap needs the lead's decision with T-027.
