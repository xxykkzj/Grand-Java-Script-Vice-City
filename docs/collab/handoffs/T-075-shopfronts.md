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

## Round 2 merge

- `src/world/shopSigns.js` uses main's `rentalLabel(s)` and `siteFee(s)` for the five rental destinations. The shared destination supplies both the map marker and the nearest-route toast.
- `src/ui/bigmap.js` uses `BERTHS` display labels for owned berths. The shop block supplies all five rental markers and their fee text. The status line uses main's separate `localText` nodes for the destination and route details, including nearest destinations.
- Main's Continue migration in the GPS and save code carries through the merge. The English index was regenerated and checked at 2,553 keys and 142 patterns. Chinese coverage is 2,553 of 2,553.
- The merged build measured 3,306,918 bytes, up 9,154 bytes from the round 1 build including the other changes from main.
- `tests/shopsigns.py` passed 82 checks with zero failures. At noon in the Volt & Spark view, Low went from 83 calls and 678,732 triangles to 85 calls and 679,138 triangles. High went from 83 calls and 682,161 triangles to 85 calls and 682,567 triangles.
- `tests/smoke.py` passed 23 of 23 checks.
- `tests/i18ntest.py` passed twice with 45 checks and zero failures in each run. Both runs verified waypoint renaming on Continue and translated labels in both languages. The T-089 toast race did not occur.
- A separate Chrome check found exactly one map marker at each of the five rental sites and confirmed its glyph, display name and fee text.

## For the dispatcher

- The current worktree has no spray garage business or interaction. A garage destination needs a confirmed location and service. The fireworks module runs the bay show. It has no independent retail outlet, so the fireworks route uses the existing shop that sells throwable fireworks.
- The homes shortcut leads to the nearer estate agency. Individual properties keep their existing home markers. Rentals cover the five working boat hire points. The beach equipment booth is scenery.
- The board claim covers `src/world/*` and `src/ui/bigmap.js`. The brief also calls for the new test and this handoff. The Chinese catalog and generated English index were updated outside the claim for the new UI strings.
- The T-082 conflict is resolved in the source. The shared Git index is outside this worktree. The sandbox blocked its index lock and the approval request failed. Stage `src/ui/bigmap.js`, `src/world/shopSigns.js`, `src/i18n/strings.en.json` and this handoff before committing the merge.
