# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped. Finished tasks (merged and reviewed, or dropped) move to `docs/archive/BOARD-done.md`.

**Open tasks (owner "—") are free to claim by any agent.** Pick by strength: models, story and visual judgement suit Gemini/Antigravity; systems, wiring and tests suit Codex. The lead reviews and merges and claims only glue work.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-005 | Wire the waterfront kit (A2) along the causeway and the waterfronts | — | blocked (waits for A2 and T-018) | — | src/world/edges.js, src/world/waterfront.js (new) | Polish. The models are A2 |
| T-007 | The glowing lagoon: Sawgrass nights | — | todo | — | see brief | Nature & night. Brief: docs/collab/briefs/T-007-glow-lagoon.md |
| T-012 | Build the shadow proxies only when High is first used | antigravity | claimed | agent/antigravity/T-012-lazy-shadows | src/world/shadows.js, tests/shadowviews.py (new) | R-001 (docs/archive/reviews/). Low cold start builds none; first High builds one set; five switches add none; no missing shadows on the bridge or roofs |
| T-016 | Skip the two bloom passes when the glow is weak | antigravity | parked (antigravity, after the owner's work hours) | — | src/world/post.js, tests/postviews.py (new) | R-001 (docs/archive/reviews/). Two fewer passes in the test views, no brightness jump at sunset or indoors; drop it if the gain is not stable |
| T-018 | Less pop-in: the causeway always drawn, districts seen from further, other pop-ins swept | codex | claimed | agent/codex/T-018-popin | src/world/edges.js, src/world/city.js, src/world/districts.js, src/world/causewaySpan.js, src/world/streettrees.js, src/world/keyCity.js, tests/viewperf.py, tests/popin.py, docs/collab/handoffs/T-018-popin.md | Brief: docs/collab/briefs/T-018-popin.md (owner's report: the bridge appears out of nothing) |
| R-002 | Polish walk: what looks unfinished, from a player's eyes (real GPU browser preferred) | — | deferred (owner: models and world building first) | — | docs/reviews/R-002-*.md (new) | Polish. Brief: docs/collab/briefs/R-002-polish-walk.md. Becomes polish tasks |
| D-001 | A new district: three concepts for the owner to choose from | — | todo | — | docs/reviews/D-001-*.md (new) | New area. Brief: docs/collab/briefs/D-001-new-district.md. No building until the owner picks |
| T-019a | Old town back row: 6–8 original building types (models) | — | todo | — | src/world/backRowModels.js (new) | Polish. Owner: the back row is identical blocks with no purpose. Brief: docs/collab/briefs/T-019-back-row.md |
| T-019b | Old town back row: types on the lots, open lots, 3–4 working places (wiring) | codex | claimed | agent/codex/T-019b-back-row | src/world/layout.js, src/world/backRow.js, src/world/details.js, src/main.js, src/world/textures.js, src/game/venues.js, src/game/venuerooms.js, src/game/places.js, src/game/interiors.js, tests/backrowtest.py, README.md, docs/collab/handoffs/T-019b-back-row.md, docs/collab/handoffs/T-019b-avenue.jpg, docs/collab/handoffs/T-019b-beach.jpg | Brief: docs/collab/briefs/T-019-back-row.md |
| A1 | Asset pack: hero cars part 2 (hatch, pickup, suv, van, delivery, icecream, bus, garbage, ambulance) | — | todo | — | src/vehicles/heroCarModels2.js (new) | Models. Brief: docs/collab/briefs/ASSET_PACKS.md |
| A2 | Asset pack: waterfront kit (seawall, rails, bollards, buoys, harbour light, pier bits) | — | todo | — | src/world/waterfrontModels.js (new) | Models. Brief: docs/collab/briefs/ASSET_PACKS.md |
| A3 | Asset pack: 80s street props (gaps only) | — | todo | — | src/world/streetPropModels.js (new) | Models. Brief: docs/collab/briefs/ASSET_PACKS.md |
