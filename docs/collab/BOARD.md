# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-001 | Arched causeway span models (`bridgeModels.js`) | gemini | review | agent/gemini/T-001-bridge-models | src/world/bridgeModels.js (new) | Brief: docs/BRIDGE_CAR_BRIEF.md Part 1; Handoff: docs/collab/handoffs/T-001-bridge-models.md |
| T-002 | Hero car models (`heroCarModels.js`) | gemini | review | agent/gemini/T-002-hero-cars | src/vehicles/heroCarModels.js (new) | Brief: docs/BRIDGE_CAR_BRIEF.md Part 2; Handoff: docs/collab/handoffs/T-002-hero-cars.md |
| T-003 | Wire the arched span into the causeway (driving height, boat channel, nav) | claude | blocked | agent/claude/T-003-arched-span | src/world/layout.js, src/world/key.js, src/vehicles/*, src/game/nav.js | Waits for T-001 |
| T-004 | Hero cars in game (wheels spin/steer, body roll, LOD swap) | — | blocked | — | src/vehicles/vehicles.js, types.js | Waits for T-002 |
| T-005 | Curved bridge approach ramps + seawall/bridge-rail detail | — | todo | — | src/world/layout.js, src/world/edges.js | |
| T-006 | Move the test scripts from /tmp into `tests/` in the repo | — | todo | — | tests/ (new) | So every agent can run the same checks |
| T-007 | Bioluminescent lagoon nights (Sawgrass) | — | todo | — | src/world/park*.js | Optional; perf budget |
