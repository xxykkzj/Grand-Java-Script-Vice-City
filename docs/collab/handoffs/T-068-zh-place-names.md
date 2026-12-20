# T-068 Chinese place names

Branch `agent/codex/T-068-zh-place-names` · Ready for review

## What changed

- `src/i18n/i18n.js` resolves standalone names and translated slots against T-065's address book. It translates an objective before reattaching its live counter. The existing text refresh applies the same names to open map cards and the HUD when the player switches languages.
- `src/i18n/zh.js` uses the address book's display names in authored text and adds the destination pattern that renders `GO TO Coral Beach` as `前往珊瑚海滩`.
- `tests/i18ntest.py` checks both names for every active address and switches English → Chinese → English with the HUD objective and a map card open. It checks the saved waypoint and the English text used to paint a street sign and shopfront.
- `docs/archive/reviews/D-008-codex-world-plan.md` records the owner's 2026-12-20 rule in §3 and the copied acceptance rows. The existing inbox entry already records the revised rule.

## Checks and numbers

- `npm run build` passed for the confirming run.
- The initial `tests/i18ntest.py` run reported 44 passes and 1 failure. The desktop objective displayed `前往Coral Beach (1/2)` because the direction pattern captured the counter as part of the place name.
- The confirming `tests/i18ntest.py` run passed all 47 reported checks with the requested Chrome executable, including the desktop and mobile flows. Coverage was 2,675/2,675 (100%). The live switch rendered `前往珊瑚海滩 (1/2)` and restored the original English on switching back. The waypoint label, street sign and shopfront checks passed.
- The initial `tests/smoke.py` run passed all 23 checks, including the five placement checks, with zero page errors. Round 2 contained only verification and this handoff update, so a second smoke run was unnecessary.
- Low and High draw calls and triangles have a source-level delta of zero. The change affects strings and contains no geometry or render-pass changes. Per-view counts were unmeasured under the task's test scope.
- The rebuilt HTML was 3,353,326 bytes, 5,814 bytes smaller than the tracked starting artifact. `dist/index.html` and `README.md` were restored after verification.

## For the dispatcher

- The two-line big-map labels and their canvas checks were handed over to T-069, which owns `src/ui/bigmap.js`. T-069 will put the English name in smaller type beneath the Chinese name.
- Verification used installed dependencies and local files.
- Outside the listed source and test files, edits were limited to the requested D-008 lines and this handoff. The board and log remain with the dispatcher.
