# T-088 Cheat toast translations

Agent Codex · Branch `agent/codex/T-088-cheat-toasts` · Status review

## What changed

- `src/cheats/cheats.js` routes each outcome through a callback named `toast` so the extractor sees every literal and the HUD receives the English source for language changes. The console log still uses the same English response and cheat tokens.
- `src/i18n/zh.js` translates all 26 outcomes, including both sides of the toggles and the alternate bike, repair, and shark results. TIPJAR displays `豪爽小费：$200,000`.
- `src/i18n/strings.en.json` was regenerated with `node tools/i18n-extract.mjs`. It adds 26 keys and refreshes existing source locations, including 107 for earlier edits to the boat and save modules.
- `tests/cheat.py` checks the catalogue, every executable code and each of its toast outcomes in both languages. It also switches languages on the visible TIPJAR toast in both directions and checks the single $200,000 payment.

## Verification

- `npm run build` passed on the baseline and with the fix. Fresh builds measured 3,280,830 → 3,282,274 bytes, up 1,444 bytes (+0.044%).
- `node tools/i18n-extract.mjs --check` passed with 2,544 keys and 142 patterns.
- `python tests/cheat.py` passed 85/85 checks in local Chrome with SwiftShader, including 52 bilingual toast checks and zero page errors.
- `python tests/i18ntest.py` passed 4/4 groups in the same Chrome installation. Chinese coverage was 2,544/2,544 and the stale catalogue fixture, desktop viewport, and mobile viewport all passed.
- `python tests/viewperf.py --views street --seed 88 --frames 10 --warmup 25` with a fresh baseline and `--baseline` on the changed build passed 4/4 performance gates. Placement checks returned `[]` on both quality tiers in both builds.

| Street view | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Low | 76 → 76 | 622,154 → 622,154 |
| High | 109 → 109 | 720,738 → 720,738 |

An optional repeat measured 76 calls and 622,022 triangles on Low, and 109 calls and 720,738 triangles on High. I stopped the repeat after measurements because it stalled during browser shutdown. SwiftShader median frame gaps varied between the baseline and the two changed runs (Low 267 → 309 / 682 ms, High 276 → 318 / 388 ms). The performance budget gates on draw calls and triangles.

## Open questions

None.

## For the dispatcher

- Outside the three files listed on the board, this task adds the requested regression coverage in `tests/cheat.py` and this handoff. The board row lists the translation files and omits the test file requested in the task.
- The verification build temporarily regenerated `dist/index.html` and rewrote the README line endings. Both files were restored from the index after testing.
- The requested build and browser checks ran locally with installed dependencies and Chrome.
