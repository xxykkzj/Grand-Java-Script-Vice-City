# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped. Finished tasks (merged and reviewed, or dropped) move to `docs/archive/BOARD-done.md`.

**Open tasks (owner "—") are free to claim by any agent.** Pick by strength: models, story and visual judgement suit Gemini/Antigravity; systems, wiring and tests suit Codex. The lead reviews and merges and claims only glue work.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-005 | Wire the waterfront kit (A2) along the causeway and the waterfronts | — | blocked (waits for A2 and T-018) | — | src/world/edges.js, src/world/waterfront.js (new) | Polish. The models are A2 |
| T-007 | The glowing lagoon: Sawgrass nights | codex | in-progress | agent/codex/T-007-glow-lagoon | src/world/lagoonGlow.js (new), tests/lagoontest.py (new), src/world/parkWorld.js, src/game/parkAlbum.js or src/game/parkLines.js, docs/collab/handoffs/T-007-glow-lagoon.md | Nature & night. Brief: docs/collab/briefs/T-007-glow-lagoon.md |
| T-016 | Skip the two bloom passes when the glow is weak | codex | in-progress | agent/codex/T-016-weak-bloom | src/world/post.js, tests/postviews.py (new) | R-001 (docs/archive/reviews/). Two fewer passes in the test views, no brightness jump at sunset or indoors; drop it if the gain is not stable |
| R-002 | Polish walk: what looks unfinished, from a player's eyes (real GPU browser preferred) | — | deferred (owner: models and world building first) | — | docs/reviews/R-002-*.md (new) | Polish. Brief: docs/collab/briefs/R-002-polish-walk.md. Becomes polish tasks |
| D-001 | A new district: three concepts for the owner to choose from | — | todo | — | docs/reviews/D-001-*.md (new) | New area. Brief: docs/collab/briefs/D-001-new-district.md. No building until the owner picks |
| T-019a | Old town back row: 6–8 original building types (models) | antigravity | in-progress | agent/antigravity/T-019a-back-row-models | src/world/backRowModels.js (new) | Polish. Owner: the back row is identical blocks with no purpose. Brief: docs/collab/briefs/T-019-back-row.md |
| T-019b | Old town back row: types on the lots, open lots, 3–4 working places (wiring) | codex | on hold (PR #13 waits for T-019a) | agent/codex/T-019b-back-row | src/world/layout.js, src/world/backRow.js, src/world/details.js, src/main.js, src/world/textures.js, src/game/venues.js, src/game/venuerooms.js, src/game/places.js, src/game/interiors.js, tests/backrowtest.py, README.md, docs/collab/handoffs/T-019b-back-row.md, docs/collab/handoffs/T-019b-avenue.jpg, docs/collab/handoffs/T-019b-beach.jpg | [Handoff](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/blob/0672670cde56d11d592200d76eb52d8069a796e9/docs/collab/handoffs/T-019b-back-row.md) · [Brief](briefs/T-019-back-row.md) |
| A1 | Asset pack: hero cars part 2 (hatch, pickup, suv, van, delivery, icecream, bus, garbage, ambulance) | antigravity | claimed | agent/antigravity/A1-hero-cars-2 | src/vehicles/heroCarModels2.js (new), docs/collab/handoffs/A1-hero-cars-2.md, docs/collab/handoffs/A1-img/ (new) | Models. Brief: docs/collab/briefs/ASSET_PACKS.md |
| A2 | Asset pack: waterfront kit (seawall, rails, bollards, buoys, harbour light, pier bits) | antigravity | claimed | agent/antigravity/A2-waterfront-kit | src/world/waterfrontModels.js (new), docs/collab/handoffs/A2-waterfront-kit.md, docs/collab/handoffs/A2-img/ (new) | Models. Brief: docs/collab/briefs/ASSET_PACKS.md |
| A3 | Asset pack: 80s street props (gaps only) | — | todo | — | src/world/streetPropModels.js (new) | Models. Brief: docs/collab/briefs/ASSET_PACKS.md |
| T-020a | Chinese version: i18n infrastructure (t(), patterns, language switch, extractor, test) | codex | review | agent/codex/T-020a-i18n | src/i18n/i18n.js, src/i18n/strings.en.json, src/index.html, src/ui/hud.js, src/ui/touch.js, src/ui/bigmap.js, src/game/cutscene.js, tools/i18n-extract.mjs, tests/i18ntest.py, tests/README.md, docs/collab/handoffs/T-020a-i18n.md, docs/collab/handoffs/T-020a-desktop.jpg, docs/collab/handoffs/T-020a-phone.jpg, package.json, package-lock.json, build.mjs, src/i18n/starter.js, tests/common.py, tests/savetest.py | [PR #14](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/14) · [Handoff](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/blob/817582ca8ca8d498681042acac18ff31771a5985/docs/collab/handoffs/T-020a-i18n.md) · Brief: docs/collab/briefs/T-020-chinese.md |
| T-020b | Chinese version: translate what is on main now (zh.js) | antigravity | in-progress | agent/antigravity/T-020b-zh | src/i18n/zh.js (new) | Brief: docs/collab/briefs/T-020-chinese.md. Suits antigravity |
| T-021 | viewperf's built-in --baseline gate: calls + triangles at most +10 % on both tiers, JS ms advisory (COLLAB §5) | — | todo | — | tests/viewperf.py | Three handoffs in a row noted the old gate (zero Low growth, JS gate) |

## Dispatch queue (kept by the lead; the dispatcher takes the first `todo` entries, see docs/collab/DISPATCHER.md)

1. T-019a → antigravity (back-row models; T-019b's PR #13 waits for it)
2. T-020b → antigravity (Chinese translation; start from your own string inventory if T-020a isn't merged yet)
3. T-016 → codex (skip the bloom passes when the glow is weak)
4. A3 → antigravity (street props)
5. T-007 → codex (glowing lagoon)
6. D-001 → antigravity (three new-district concepts, docs only)
7. T-021 → codex (bring `tests/viewperf.py`'s built-in gate in line with COLLAB §5)
