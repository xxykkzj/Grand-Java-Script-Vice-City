# T-020c Chinese, batch 2: handoff
Agent: antigravity · Branch: agent/antigravity/T-020c-zh-batch2 · Status: review

## What changed
- `src/i18n/strings.en.json`: regenerated cleanly via `node tools/i18n-extract.mjs` (`2,348` → `2,365` keys; `123` → `124` patterns; `+17` newly extracted keys) and kept for commit so `tests/i18ntest.py` checks against the current source tree.
- `src/i18n/zh.js`: added **32** Simplified Chinese (简体中文) entries (`2,348` → `2,380` entries; `2,256` plain / `124` pattern), bringing `strings.en.json` coverage to **100.0%** (`2,365 / 2,365`) while staying **under the 170 KB zh bundle cap** (`+167.9 KB` vs `starter.js`):
  - **17 newly extracted keys:**
    - **Lantern Causeway drawbridge toasts & district key (T-036, A8):** `{0} · BRIDGE UP` (`{0} · 桥面升起`), `A BOAT IS COMING THROUGH · WAIT AT THE BARRIER` (`船只即将通行 · 请在栏杆前等候`), and internal district identifier `lantern` (`lantern`, matching `seat:{0}`).
    - **Camera-follow setting (T-035):** `Camera follow` (`镜头跟随`).
    - **Vault / climb hints (T-029):** `VAULT` (`翻越`), `CLIMB UP` (`爬上去`).
    - **Palisade map POIs & road labels (`src/ui/bigmap.js`, T-024):** `STARLITE DRIVE-IN`, `WAVE 86 FM OBSERVATORY`, `SOUTH COVE JETTY`, `SUMMIT HELIPAD`, `LUMINA EAST VIADUCT`, `PALISADE SWITCHBACKS`, `SUMMIT LOOP`, and their 4 bigmap descriptions.
  - **15 unextracted runtime UI entries** (not scanned by `tools/i18n-extract.mjs` because `src/world/links.js`, `src/world/palisade.js`, `bigmap.js` `AREAS`, and `touch.js` `[['auto', 'Auto'], ['manual', 'Manual']]` sit outside its rules, yet players see them in Chinese mode):
    - **Lantern Causeway zones, map labels & drawbridge names (`src/world/links.js`):** `LANTERN CAUSEWAY` (`Lantern 跨海堤道`), `LANTERN KEY` (`Lantern Key`), `DRIFTWOOD BASCULE` (`浮木开合桥`), `LAGOON BASCULE` (`泻湖开合桥`), `SAWGRASS EAST GATE` (`Sawgrass 东门`), `EAST GATE` (`东门`, pairing with existing `SAWGRASS KEY · {0}` for `SAWGRASS KEY · EAST GATE`).
    - **Camera-follow buttons (`src/ui/touch.js`):** `Auto` (`自动`), `Manual` (`手动`).
    - **Palisade zone names & bigmap areas (`src/world/palisade.js`, `src/ui/bigmap.js`):** `PALISADE HEIGHTS` (`Palisade 高地`), `WAVE 86 SUMMIT` (`Wave 86 山顶`), `CASCADA VILLAS` (`Cascada 别墅区`), `SOUTH COVE` (`南湾`), `SWITCHBACKS` (`盘山发卡弯`), `THE BAY` (`海湾`), `OPEN SEA` (`外海`).
  - **Sawgrass night additions (T-033):** audited `src/world/park*.js` and `src/game/parkLines.js`; T-033 added lighting and models only, with no new UI text.
  - **Parked P6 lines untouched:** `docs/collab/handoffs/T-020c-palisade-zh-pending.js` (83 pre-translated Palisade dialogue/bark lines) remains unbundled and unchanged pending T-027 and the lead's cap decision.
- **Build outputs restored:** `dist/index.html` and `README.md` were restored byte-for-byte after `npm run build` and headless testing.

## How to check
- `node tools/i18n-extract.mjs` (reports `2365 keys, 124 patterns`, leaving `src/i18n/strings.en.json` unchanged)
- `npm run build` (restore `dist/index.html` and `README.md` afterwards)
- `CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/i18ntest.py`
- `NEON_LOCALE=zh-CN python tests/smoke.py` and `NEON_LOCALE=en-US python tests/smoke.py`
- `NEON_LOCALE=zh-CN python tests/savetest.py` and `NEON_LOCALE=en-US python tests/savetest.py`

## Numbers
- **Extractor (`node tools/i18n-extract.mjs`):** `2,365` keys, `124` patterns (`+17` keys over batch 1's `2,348`)
- **Coverage of `src/i18n/strings.en.json`:** `2,365 / 2,365` (**100.0%**) — `0` missing
- **Entries in `src/i18n/zh.js`:** `2,380` total (`2,256` plain / `124` pattern; `15` unextracted runtime UI entries beyond `strings.en.json`); **`186,889` B (`182.5 KB`)** on disk
- **Pending file (`docs/collab/handoffs/T-020c-palisade-zh-pending.js`):** untouched (`83` entries, unbundled)
- **Bundle size (`dist/index.html`, measured via `npm run build` / esbuild):**
  - With `zh.js` (`2,380` entries): **`3,143,261` B (`3,069.6 KB`)** (`three.js 605.6 KB | game code 1,994.4 KB | models 408.7 KB | html+css 60.5 KB`; `zh.js` in output: `181,373` B / `177.1 KB`)
  - With `starter.js` fallback: **`2,971,287` B (`2,901.6 KB`)** (`starter.js` in output: `9,401` B / `9.2 KB`)
  - **Bundle delta (`zh.js` vs `starter.js`):** **`+171,974` B (`+167.9 KB`)** — **`2.1 KB` under the `170 KB` cap** (`+1.3 KB` over batch 1's `+166.6 KB`)
- **Banned-word scan (EN + ZH):** `0` hits across `src/i18n/zh.js`, `src/i18n/strings.en.json`, `docs/collab/handoffs/T-020c-palisade-zh-pending.js`, and this handoff
- **Automated tests:**
  - `tests/i18ntest.py`: **PASS** (`zh.js coverage 2365/2365 (100.0%)`, `1280x720` PASS, `390x844` PASS, 0 page errors, 0 layout overflows)
  - `tests/smoke.py`: **23/23 PASS** (`zh-CN`) and **23/23 PASS** (`en-US`), all placement checks `[]`
  - `tests/savetest.py`: **25/25 PASS** (`zh-CN`, standalone re-run; an earlier run concurrent with `smoke.py` saw 1 transient `24/25` on `cancel keeps progress`) and **25/25 PASS** (`en-US`)
- **Performance budget:** `+0` draw calls / `+0` triangles (`+0.0%` per view on Low and High; static translation dictionary only)

## Not done / risky
- **2.1 KB headroom left under the 170 KB zh cap** (`+167.9 KB / 170.0 KB`). Merging the 83 parked P6 lines (`~+12.5 KB` in `docs/collab/handoffs/T-020c-palisade-zh-pending.js`) or future Palisade/Lantern content (T-025, T-026, T-027, T-045, T-047) will exceed `170 KB`.
- `tools/i18n-extract.mjs` was not claimed or modified, so the 15 runtime keys from `src/world/links.js`, `src/world/palisade.js`, `bigmap.js` `AREAS`, and `touch.js` `[['auto', 'Auto'], ['manual', 'Manual']]` live in `src/i18n/zh.js` without appearing in `src/i18n/strings.en.json`.
- `dist/index.html` and `README.md` were restored byte-for-byte from backups rather than `git checkout --` because this worktree's parent `.git` directory lives outside the sandbox.

## Questions for the owner / other agents
- **Lead / T-027 / T-043:** Only `2.1 KB` remains under the `170 KB` zh bundle cap; please decide whether to raise or retire the cap before T-027 merges the 83 parked P6 lines (~`180.4 KB` projected). Also consider extending `tools/i18n-extract.mjs` (alongside T-043) to scan `src/world/links.js`, `src/world/palisade.js`, and `bigmap.js` `AREAS` so future zone/bridge names are extracted automatically.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-17)

- Reran `node tools/i18n-extract.mjs` (2,365 keys, 124 patterns); build OK; i18ntest `zh.js coverage 2365/2365 (100.0%)`; smoke 23/23, savetest 25/25; 0 banned words.
- zh delta +167.9 KB (antigravity's measurement): 2.1 KB under the 170 KB cap. **The lead needs to decide the cap** before the 83 parked P6 lines (~12.5 KB) or any new district text can go in.
