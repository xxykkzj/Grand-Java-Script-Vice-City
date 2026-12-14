# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped. Finished tasks (merged and reviewed, or dropped) move to `docs/archive/BOARD-done.md`.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-005 | Curved bridge approach ramps + seawall/bridge-rail detail | — | todo | — | src/world/layout.js, src/world/edges.js | |
| T-007 | Bioluminescent lagoon nights (Sawgrass) | — | todo | — | src/world/park*.js | Optional; perf budget |
| T-012 | Build the shadow proxies only when High is first used | antigravity | parked (antigravity, after the owner's work hours) | — | src/world/shadows.js, tests/shadowviews.py (new) | R-001 (docs/archive/reviews/). Low cold start builds none; first High builds one set; five switches add none; no missing shadows on the bridge or roofs |
| T-016 | Skip the two bloom passes when the glow is weak | antigravity | parked (antigravity, after the owner's work hours) | — | src/world/post.js, tests/postviews.py (new) | R-001 (docs/archive/reviews/). Two fewer passes in the test views, no brightness jump at sunset or indoors; drop it if the gain is not stable |
| T-018 | Less pop-in: the causeway always drawn, districts seen from further, other pop-ins swept | codex | todo | — | see brief | Brief: docs/collab/briefs/T-018-popin.md (owner's report: the bridge appears out of nothing) |
