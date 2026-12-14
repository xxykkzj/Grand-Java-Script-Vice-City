# Finished tasks

Moved here from `docs/collab/BOARD.md` once merged and reviewed (or dropped), newest last. Handoffs are in `handoffs/`.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-001 | Arched causeway span models (`bridgeModels.js`) | gemini | merged | agent/gemini/T-001-bridge-models | src/world/bridgeModels.js (new) | PR #1; reviewed by claude · archive/handoffs/T-001-bridge-models.md |
| T-002 | Hero car models (`heroCarModels.js`) | gemini | merged | agent/gemini/T-002-hero-cars | src/vehicles/heroCarModels.js (new) | PR #2; reviewed by claude · archive/handoffs/T-002-hero-cars.md |
| R-001 | Architecture, rendering and load review + next-step roadmap | chatgpt | merged | agent/chatgpt/R-001-architecture-review | docs/reviews/R-001-chatgpt-architecture.md (new) | PR #3 · archive/reviews/R-001-chatgpt-architecture.md |
| T-008 | Fix the FPS readout (real frame gaps) + fixed-view perf baseline | codex | merged | agent/codex/T-008-viewperf | src/app/loop.js, src/ui/hud.js, tests/viewperf.py (new) | docs/archive/reviews/R-001-chatgpt-architecture.md. Done when a 100 ms frame gap shows ~10 FPS and half speed changes nothing; viewperf prints Low/High p50/p95, calls and tris per view and exits non-zero over budget · [handoff](handoffs/T-008-viewperf.md) · PR #4 · see software metrics in handoff |
| T-009 | Map draws first, nav grids built on demand, A* work arrays reused | codex | merged | agent/codex/T-009-lazy-nav | src/ui/bigmap.js, src/game/gps.js, src/game/nav.js, tests/navtest.py (new) | R-001 (docs/archive/reviews/). Map's first draw does not wait for grids; routes unchanged in all four modes; report first-route latency and memory · [handoff](handoffs/T-009-lazy-nav.md) · PR #5 · see software metrics in handoff |
| T-011 | Driver arm instances only for cars that show a driver | codex | merged | agent/codex/T-011-driver-slots | src/actors/peds.js, tests/driverslots.py (new) | R-001 (docs/archive/reviews/). No ghost arms in empty cars; crowds unchanged; fewer tris on quiet streets · [handoff](handoffs/T-011-driver-slots.md) · PR #6 |
