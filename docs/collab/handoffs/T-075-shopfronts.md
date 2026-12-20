# T-075 Shopfront legibility handoff

Agent: Codex · Branch: agent/codex/T-075-shopfronts

## What changed

- `src/world/shopSigns.js` mounts 14 English signs at shop entrances and boat rental points. Two merged meshes carry the lettering and frames. Facade signs return along the street so they can be read on approach. Dock signs have faces toward both the pier and the water.
- `src/world/fireworks.js` builds the sign batches at startup. Both the fireworks and toy-blaster shortcuts lead to Volt & Spark Supply, which sells both.
- `src/ui/bigmap.js` adds shop glyphs, a Shops legend toggle and a nearest-destination GPS picker. Rentable boats use the Boats toggle. Open the map and choose a category in the picker, or press N to focus it with the keyboard. The picker shows the legend glyphs and uses the nearest entrance by straight-line distance. The existing GPS then computes the route for the current mode.
- `src/i18n/zh.js` adds Simplified Chinese map and GPS labels.
- `src/i18n/strings.en.json` refreshes the generated English UI index.
- `tests/shopsigns.py` checks map glyph metadata, the legend, nearest routing and English sign copy in both languages. It tests projected height and visible lettering at 60 m at noon and 23:00, and measures the cost of the two sign batches in the same frozen view.

## Numbers

- In the 23:00 Volt & Spark view, Low went from 86 to 88 draw calls and 682,052 to 682,458 triangles. High went from 88 to 90 calls and 697,097 to 697,503 triangles. The measured increase across the shop views was 2 calls and 406 triangles, within both task limits.
- In a 960 × 540 Chrome viewport with SwiftShader, sign faces measured 20–24 px at 60 m. Each text line produced at least five bright pixel rows against the frozen scene.
- The build grew by 4,225 bytes, from 3,293,539 to 3,297,764 bytes.
- `npm run build` and `node tools/i18n-extract.mjs --check` passed. The catalog covers 2,551 of 2,551 English keys.
- `tests/shopsigns.py` recorded 82 passes and 0 failures. These include 56 day/night render checks, 12 nearest-route checks, 10 placement checks, two map checks and two page-error checks.
- `tests/navtest.py` passed its map and navigation regression suite, including 12 route comparisons.
- `tests/i18ntest.py` passed the stale-index fixture and the 1,280 × 720 and 390 × 844 browser checks. All three checks passed.
- Before changing the code, `tests/viewperf.py` completed five baseline views on each tier with clean placement checks. The shop test supplies the paired before/after figures by switching both batches in the same camera view.

## For the dispatcher

- The current worktree has no spray garage business or interaction. A garage destination needs a confirmed location and service. The fireworks module runs the bay show. It has no independent retail outlet, so the fireworks route uses the existing shop that sells throwable fireworks.
- The homes shortcut leads to the nearer estate agency. Individual properties keep their existing home markers. Rentals cover the five working boat hire points. The beach equipment booth is scenery.
- The board claim covers `src/world/*` and `src/ui/bigmap.js`. The brief also calls for the new test and this handoff. The Chinese catalog and generated English index were updated outside the claim for the new UI strings.
- T-082 can keep its berth-label changes. The shop POIs are built in their own block. When combining the imports, keep the berth symbols T-082 needs. Rental site data now comes from the shared shop destinations.
