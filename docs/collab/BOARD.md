# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped. Finished tasks (merged and reviewed, or dropped) move to `docs/archive/BOARD-done.md`.

**Open tasks (owner "—") are free to claim by any agent.** Pick by strength: models, story and visual judgement suit Gemini/Antigravity; systems, wiring and tests suit Codex. The lead reviews and merges and claims only glue work.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-005 | Wire the waterfront kit (A2, `src/world/waterfrontModels.js`) along the causeway approaches and the old town's and the key's waterfronts | codex | in-progress | agent/codex/T-005-waterfront | src/world/edges.js, src/world/waterfront.js (new), tests/waterfronttest.py (new), docs/collab/handoffs/T-005-waterfront.md, src/world/keyCity.js, src/world/city.js, src/world/sea.js (stair exits only) | Polish. Instance repeated pieces; budget +10 % |
| R-002 | Polish walk: what looks unfinished, from a player's eyes (real GPU browser preferred) | — | deferred (owner: models and world building first) | — | docs/reviews/R-002-*.md (new) | Polish. Brief: docs/collab/briefs/R-002-polish-walk.md. Becomes polish tasks |
| D-001 | A new district: three concepts for the owner to choose from | antigravity | review | agent/antigravity/D-001-new-district | docs/reviews/D-001-antigravity-new-district.md (new), docs/reviews/D-001-img/ (new, optional) | [PR #24](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/24) · Palisade Heights (bridge) · Lantern Atoll (boat/ferry) · Astra Cay (air/boat); owner to pick · New area. Brief: docs/collab/briefs/D-001-new-district.md. No building until the owner picks |
| T-023 | Wire the street-prop pack (A3, `src/world/streetPropModels.js`) into the old town and the key: placement, colliders, glows merged into the existing static/neon meshes | — | todo | — | src/world/streetscape.js, src/world/details.js, src/world/keyscape.js, tests/propstest.py (new) | Polish. Hydrants stay static (no shear-off) for now |
| T-020c | Chinese, later batches: translate new strings after each content merge; keep coverage near 100 % | — | todo (recurring) | — | src/i18n/zh.js | Run `node tools/i18n-extract.mjs`; bundle cap for zh raised to 170 KB |

## Dispatch queue (kept by the lead; the dispatcher takes the first `todo` entries, see docs/collab/DISPATCHER.md)

1. T-005 → codex (wire the waterfront kit)
2. T-023 → codex (wire the street props)
3. D-001 → antigravity (three new-district concepts, docs only)
4. T-020c → antigravity (translate whatever T-005/T-023 add, after they merge)
5. R-002 → antigravity (polish walk on the real GPU, now that the back row, lagoon and new cars are in)
