# T-082 Map boat labels

Codex · `agent/codex/T-082-map-brand`

## What changed

- `src/vehicles/boatmodels.js` supplies the same berth and rental labels to the map and GPS. Berths use the short showroom model name so each label fits the existing 40-character waypoint limit.
- `src/ui/bigmap.js` uses those labels for icons and cards. The status line translates each destination before adding route details.
- `src/game/gps.js` matches legacy generated labels during Continue and updates the in-memory save through the existing waypoint setter. Coordinates, objective flags, unrelated labels and boat IDs retain their existing format and values.
- `src/i18n/strings.en.json` refreshes source references for the moved labels and other strings in the edited modules.
- `tests/i18ntest.py` loads the old berth and rental labels through Continue in English and Simplified Chinese. It checks new cards, both types of waypoint, map status, arrival toasts and unrelated saved labels.

## Verification

- `npm run build` passed for both builds. The main baseline at `6d235f2` and this worktree gave 3,280,830 → 3,281,117 bytes (+287).
- The new boat-pin tests against the main baseline gave 17 passes and 21 expected failures. Against the corrected build they gave 38 passes and 0 failures.
- `python tests/i18ntest.py` passed all 41 reported checks, including both viewport suites and the stale-index fixture. `python tests/savetest.py` passed all 57 checks, with zero page errors.
- `node tools/i18n-extract.mjs --check` passed. The English index has 2,518 keys, including 142 patterns. All 2,518 have Chinese translations.
- The five berth labels and five rental labels all fit the 40-character save limit.

## Performance

`tests/viewperf.py` ran in Chrome with SwiftShader at Driftwood, using seed 82, five warm-up frames and ten measured frames per tier. All four draw-call and triangle comparisons passed. The six placement probes passed on both builds at both tiers.

| Tier | Draw calls | Triangles | Median JS ms | Frame gap p50 / p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Low | 61 → 60.5 | 628,914 → 626,394 | 6.85 → 5.70 | 293.90 / 848.40 → 293.90 / 890.90 |
| High | 68.5 → 68 | 671,307 → 665,907 | 5.95 → 6.90 | 263.65 / 975.70 → 272.75 / 690.90 |

The first comparison also passed with identical draw calls and triangles. The table uses the repeat run after both browser suites exited. SwiftShader timings are advisory.

## Open questions

None.

## For the dispatcher

- The English index is the only source file outside the board claim. The brief did not list it, and the project requires refreshing its source references after changing English UI strings.
- `dist/index.html` and `README.md` were restored after testing. All requested checks ran with the dependencies already present.
