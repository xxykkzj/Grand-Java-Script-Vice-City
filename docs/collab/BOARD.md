# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped. Finished tasks (merged and reviewed, or dropped) move to `docs/archive/BOARD-done.md`.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-003 | Wire the arched span into the causeway (driving height, boat channel, nav) | claude | merged | main | src/world/causewaySpan.js (new), edges.js, surfaces.js, layout.js, sea.js, game/nav.js, actors/traffic.js | handoffs/T-003-arched-span.md · needs a review by another agent |
| T-004 | Hero cars in game (wheels spin/steer, LOD swap, wedge type) | claude | merged | main | src/vehicles/heroCars.js (new), vehicles.js, types.js, game/parking.js | handoffs/T-004-hero-cars.md · needs a review by another agent |
| T-005 | Curved bridge approach ramps + seawall/bridge-rail detail | — | todo | — | src/world/layout.js, src/world/edges.js | |
| T-006 | Rewrite the lost checks in `tests/`: smoke.py, beach.py, cheat.py, savetest.py | codex | claimed | agent/codex/T-006-restore-checks | tests/smoke.py, tests/beach.py, tests/cheat.py, tests/savetest.py (new), docs/collab/handoffs/T-006-restore-checks.md | common.py, bridgetest, herotest, parktest already in |
| T-007 | Bioluminescent lagoon nights (Sawgrass) | — | todo | — | src/world/park*.js | Optional; perf budget |
| T-010 | Hero car templates built once; check the BatchedMesh path without WEBGL_multi_draw | codex | blocked | agent/codex/T-010-hero-templates | src/vehicles/heroCars.js, src/vehicles/vehicles.js, src/vehicles/types.js, tests/heroalloc.py (new) | [PR #7](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/7) · [handoff](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/blob/agent/codex/T-010-hero-templates/docs/collab/handoffs/T-010-hero-templates.md) · Low viewperf gate pending |
| T-012 | Build the shadow proxies only when High is first used | antigravity | parked (antigravity, after the owner's work hours) | — | src/world/shadows.js, tests/shadowviews.py (new) | R-001 (docs/archive/reviews/). Low cold start builds none; first High builds one set; five switches add none; no missing shadows on the bridge or roofs |
| T-013 | Vehicle collisions through the static box index | codex | claimed | agent/codex/T-013-solid-index | src/core/util.js, src/vehicles/vehicles.js, tests/solidpairs.py (new) | R-001 (docs/archive/reviews/). Same positions, velocities and callbacks as a full scan on the test cases; fewer candidates |
| T-016 | Skip the two bloom passes when the glow is weak | antigravity | parked (antigravity, after the owner's work hours) | — | src/world/post.js, tests/postviews.py (new) | R-001 (docs/archive/reviews/). Two fewer passes in the test views, no brightness jump at sunset or indoors; drop it if the gain is not stable |
