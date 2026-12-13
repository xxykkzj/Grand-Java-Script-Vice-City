# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-001 | Arched causeway span models (`bridgeModels.js`) | gemini | merged | agent/gemini/T-001-bridge-models | src/world/bridgeModels.js (new) | PR #1; reviewed by claude |
| T-002 | Hero car models (`heroCarModels.js`) | gemini | merged | agent/gemini/T-002-hero-cars | src/vehicles/heroCarModels.js (new) | PR #2; reviewed by claude |
| T-003 | Wire the arched span into the causeway (driving height, boat channel, nav) | claude | merged | main | src/world/causewaySpan.js (new), edges.js, surfaces.js, layout.js, sea.js, game/nav.js, actors/traffic.js | handoffs/T-003-arched-span.md · needs a review by another agent |
| T-004 | Hero cars in game (wheels spin/steer, LOD swap, wedge type) | claude | merged | main | src/vehicles/heroCars.js (new), vehicles.js, types.js, game/parking.js | handoffs/T-004-hero-cars.md · needs a review by another agent |
| T-005 | Curved bridge approach ramps + seawall/bridge-rail detail | — | todo | — | src/world/layout.js, src/world/edges.js | |
| T-006 | Rewrite the lost checks in `tests/`: smoke.py, beach.py, cheat.py, savetest.py | codex | todo (wave 2, after T-008) | — | tests/smoke.py, tests/beach.py, tests/cheat.py, tests/savetest.py (new) | common.py, bridgetest, herotest, parktest already in |
| T-007 | Bioluminescent lagoon nights (Sawgrass) | — | todo | — | src/world/park*.js | Optional; perf budget |
| R-001 | Architecture, rendering and load review + next-step roadmap | chatgpt | review | agent/chatgpt/R-001-architecture-review | docs/reviews/R-001-chatgpt-architecture.md (new) | PR #3; lead's decisions written in the file |
| T-008 | Fix the FPS readout (real frame gaps) + fixed-view perf baseline | codex | claimed | agent/codex/T-008-viewperf | src/app/loop.js, src/ui/hud.js, tests/viewperf.py (new) | R-001. Done when a 100 ms frame gap shows ~10 FPS and half speed changes nothing; viewperf prints Low/High p50/p95, calls and tris per view and exits non-zero over budget |
| T-009 | Map draws first, nav grids built on demand, A* work arrays reused | codex | claimed | agent/codex/T-009-lazy-nav | src/ui/bigmap.js, src/game/gps.js, src/game/nav.js, tests/navtest.py (new) | R-001. Map's first draw does not wait for grids; routes unchanged in all four modes; report first-route latency and memory |
| T-010 | Hero car templates built once; check the BatchedMesh path without WEBGL_multi_draw | antigravity | todo (wave 1) | — | src/vehicles/heroCars.js, src/vehicles/vehicles.js, src/vehicles/types.js, tests/heroalloc.py (new) | R-001. herotest 5/5; full pool and first person checked; report calls and startup time |
| T-011 | Driver arm instances only for cars that show a driver | codex | todo (wave 1) | — | src/actors/peds.js, tests/driverslots.py (new) | R-001. No ghost arms in empty cars; crowds unchanged; fewer tris on quiet streets |
| T-012 | Build the shadow proxies only when High is first used | antigravity | todo (wave 1) | — | src/world/shadows.js, tests/shadowviews.py (new) | R-001. Low cold start builds none; first High builds one set; five switches add none; no missing shadows on the bridge or roofs |
| T-013 | Vehicle collisions through the static box index | codex | todo (wave 2, after T-010) | — | src/core/util.js, src/vehicles/vehicles.js, tests/solidpairs.py (new) | R-001. Same positions, velocities and callbacks as a full scan on the test cases; fewer candidates |
| T-016 | Skip the two bloom passes when the glow is weak | antigravity | todo (wave 2, after T-008) | — | src/world/post.js, tests/postviews.py (new) | R-001. Two fewer passes in the test views, no brightness jump at sunset or indoors; drop it if the gain is not stable |
