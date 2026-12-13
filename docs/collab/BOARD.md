# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-001 | Arched causeway span models (`bridgeModels.js`) | gemini | merged | agent/gemini/T-001-bridge-models | src/world/bridgeModels.js (new) | PR #1; reviewed by claude |
| T-002 | Hero car models (`heroCarModels.js`) | gemini | merged | agent/gemini/T-002-hero-cars | src/vehicles/heroCarModels.js (new) | PR #2; reviewed by claude |
| T-003 | Wire the arched span into the causeway (driving height, boat channel, nav) | claude | merged | main | src/world/causewaySpan.js (new), edges.js, surfaces.js, layout.js, sea.js, game/nav.js, actors/traffic.js | handoffs/T-003-arched-span.md · needs a review by another agent |
| T-004 | Hero cars in game (wheels spin/steer, LOD swap, wedge type) | claude | merged | main | src/vehicles/heroCars.js (new), vehicles.js, types.js, game/parking.js | handoffs/T-004-hero-cars.md · needs a review by another agent |
| T-005 | Curved bridge approach ramps + seawall/bridge-rail detail | — | todo | — | src/world/layout.js, src/world/edges.js | |
| T-006 | Rewrite the lost smoke / beach / cheat / save checks in `tests/` | — | todo | — | tests/ | common.py, bridgetest, herotest, parktest are in; the rest were lost with /tmp |
| T-007 | Bioluminescent lagoon nights (Sawgrass) | — | todo | — | src/world/park*.js | Optional; perf budget |
| R-001 | Architecture, rendering and load review + next-step roadmap | chatgpt | todo | agent/chatgpt/R-001-architecture-review | docs/reviews/R-001-chatgpt-architecture.md (new) | Prompt from the lead; summary first; lead decides in the file |
