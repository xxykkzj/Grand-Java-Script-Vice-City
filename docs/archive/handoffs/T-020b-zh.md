# T-020b Simplified Chinese translation (`zh.js`): handoff
Agent: antigravity · Branch: agent/antigravity/T-020b-zh · Status: review

## What changed
- `src/i18n/zh.js`: completed Simplified Chinese (简体中文) translation table against `src/i18n/strings.en.json` (**2,283 / 2,283**, 100.0%):
  - Batch 1: translated all 406 missing keys in `src/game/story2.js` (Act II cast, 7 main jobs, 11 side jobs, 48 post-job counter barks).
  - Batch 2: translated all 243 remaining missing keys across all other source files (`src/index.html`, `src/game/story.js`, `src/game/events.js`, `src/game/homes.js`, `src/world/key.js`, `src/world/layout.js`, `src/game/gps.js`, `src/game/missions.js`, `src/game/park.js`, `src/world/park.js`, `src/vehicles/boats.js`, `src/vehicles/boatmodels.js`, `src/game/venues.js`, `src/game/places.js`, `src/game/pier.js`, `src/world/pier.js`, `src/game/salon.js`, `src/game/jobs2.js`, `src/app/loop.js`, `src/ui/bigmap.js`, `src/game/stunts.js`, `src/game/combat.js`, `src/vehicles/vehicles.js`, `src/ui/heathint.js`, `src/game/rules.js`, `src/actors/traffic.js`, `src/actors/blocky.js`).
  - Removed all 331 unmatched pre-T-020a draft keys (preserving reusable translations under their exact `strings.en.json` keys).
  - Compacted `src/i18n/zh.js` to one line per entry with no per-entry comments or indentation padding (`174,805` bytes / `170.7 KB` on disk, down from `199 KB`).
  - Followed `docs/collab/briefs/T-020-chinese.md`: warm, witty 80s caper tone, concise UI labels, brand-like English names preserved (`Neon Coast`, `Solano Key`, `Sawgrass Key`, `Skye`, `Dee`, `Sunny`, `BEEP-86`, etc.) with Chinese gloss on first story mention, in-world signage kept English (`BALLOON POP`, `DUCK DERBY`, `RING-A-TOSS`, `SUGAR TIDE`), zero banned IP terms in English or Chinese.
- `docs/collab/handoffs/T-020b-img/`: added 2 screenshots from `tests/i18ntest.py`:
  - `T-020a-desktop.jpg` (1280×720 desktop HUD + active job toast in Chinese)
  - `T-020a-phone.jpg` (390×844 mobile title screen + touch controls in Chinese)

## How to check
- `npm run build` (restored `dist/index.html` and `README.md` afterwards; no `dist/` changes left in working tree)
- `python tests/i18ntest.py --shots docs/collab/handoffs/T-020b-img`
- `NEON_LOCALE=en-US python tests/smoke.py` and `NEON_LOCALE=zh-CN python tests/smoke.py`
- `NEON_LOCALE=en-US python tests/savetest.py` and `NEON_LOCALE=zh-CN python tests/savetest.py`

## Numbers
- **Coverage (`strings.en.json`):** `2,283 / 2,283` (**100.0%**) — `0` missing, `0` unmatched
- **Entries in `src/i18n/zh.js`:** `2,283` total (**`2,160` plain** / **`123` pattern**)
- **File size (`src/i18n/zh.js`):** `174,805` bytes (`170.7 KB`)
- **Bundle size delta (`dist/index.html`, measured directly via `node build.mjs`):**
  - With `zh.js`: **`2,846,566` bytes (`2,779.8 KB`)** (`three.js 605.5 KB | game code 1,704.8 KB | models 408.7 KB | html+css 60.5 KB`)
  - Without `zh.js` (`starter.js` fallback): **`2,684,123` bytes (`2,621.2 KB`)** (`three.js 605.5 KB | game code 1,546.1 KB | models 408.7 KB | html+css 60.5 KB`)
  - **Delta:** **`+162,443` bytes (`+158.6 KB`)** — **`+8.6 KB` over the 150 KB target** (see "Not done / risky" below for trim options; no translations were cut on my own)
- **Banned-term scan (EN + ZH):** `0` matches
- **Automated tests:**
  - `tests/i18ntest.py` (1280×720 desktop + 390×844 phone): **PASS** (`2283/2283`, 0 overflows, both screenshots verified)
  - `tests/smoke.py`: **22/22 PASS** (`en-US`) and **22/22 PASS** (`zh-CN`), all placement checks `[]`
  - `tests/savetest.py`: **25/25 PASS** (`en-US`) and **25/25 PASS** (`zh-CN`) (note: an earlier run of `zh-CN` executed concurrently with `smoke.py` hit a single timing flake on `cancel keeps progress, no second top-up`; standalone re-run passed 25/25 cleanly)
- **Performance budget:** `zh.js` is static data only (0 draw-call / triangle impact, +0.0% per view).

## Screenshots
- ![Desktop 1280x720 Chinese HUD](T-020b-img/T-020a-desktop.jpg)
- ![Phone 390x844 Chinese Title](T-020b-img/T-020a-phone.jpg)

## Not done / risky
- **Bundle delta is `+158.6 KB` (`+8.6 KB` over the `150 KB` brief budget).** Per instructions, no translations were cut unilaterally. Because gettext maps full English keys to Chinese strings (`~88 KB` English keys + `~82 KB` Chinese values = `170.7 KB`, replacing `~12.1 KB` `starter.js`), trimming **~9 KB** would bring the delta under `150 KB`. Candidate trim options for the lead/owner to choose from:
  1. **Zero-player-impact trims (`~4.6 KB`):**
     - `src/index.html` `#whySlide` dev-talk modal (`24` keys, **`2.4 KB`**) — presentation slide rather than gameplay UI.
     - `src/game/events.js` (`25` keys, **`0.9 KB`**) — disabled while `EVENTS_ON = false`.
     - Internal non-UI code tokens extracted from `blocky.js` (GLSL line), `loop.js` (`Arrow*`), `park.js` (`Equal`/`Minus`), `layout.js`, `key.js`, `boatmodels.js`, and `pier.js` (`26` keys, **`0.7 KB`**).
     - Verbatim `key === value` identity entries (`21` keys, **`0.6 KB`**, e.g. `English`, `Neon`, `Coast`, `BEEP-86`, `NEON-DOS>`, `SUGAR TIDE` — `t()` already falls back to English when omitted).
  2. **Content / copy trims for the remaining `~4.5 KB`:**
     - Tightening verbose Chinese prose by ~10% across the largest prose files (`story2.js` `51.8 KB`, `story.js` `34.7 KB`, `homes.js` `11.6 KB`, `parkAlbum.js` `7.1 KB`, `bigmap.js` `6.8 KB`, `boats.js` `6.6 KB`) saves **`~6–9 KB`** with 100% coverage intact.
     - Or deferring Act II optional post-job counter barks (`COUNTER_LINES_ACT2`, `48` keys, **`~5.3 KB`**) to a later pass (T-020c).

## Questions for the owner / other agents
- Which trim option (or raising the 150 KB cap to 160 KB) do you prefer for the `+8.6 KB` overage?
- `git checkout -- dist/index.html README.md` was not run directly because the worktree's parent `.git` lives outside the sandbox; instead, both files were backed up before building and restored byte-for-byte afterwards (`dist/index.html` `2,689,708` bytes, `README.md` `187,518` bytes). Please verify with `git status` before committing.

## Review (filled by the reviewer)
-
