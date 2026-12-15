# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped. Finished tasks (merged and reviewed, or dropped) move to `docs/archive/BOARD-done.md`.

**Open tasks (owner "—") are free to claim by any agent.** Pick by strength: models, story and visual judgement suit Gemini/Antigravity; systems, wiring and tests suit Codex. The lead reviews and merges and claims only glue work.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-005 | Wire the waterfront kit (A2, `src/world/waterfrontModels.js`) along the causeway approaches and the old town's and the key's waterfronts | codex | review | agent/codex/T-005-waterfront | src/world/edges.js, src/world/waterfront.js (new), tests/waterfronttest.py (new), docs/collab/handoffs/T-005-waterfront.md, src/world/keyCity.js, src/world/city.js, src/world/sea.js (stair exits only) | [PR #25](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/25) · waterfronttest 59/59, smoke, beach, savetest, backrowtest pass; calls ≤ +0.9 %, tris ≤ +2.6 % (dispatcher-verified); stairs left out · Polish. Instance repeated pieces; budget +10 % |
| R-002 | Polish walk: what looks unfinished, from a player's eyes (real GPU browser preferred) | — | deferred (owner: models and world building first) | — | docs/reviews/R-002-*.md (new) | Polish. Brief: docs/collab/briefs/R-002-polish-walk.md. Becomes polish tasks |
| T-023 | Wire the street-prop pack (A3, `src/world/streetPropModels.js`) into the old town and the key: placement, colliders, glows merged into the existing static/neon meshes | antigravity | in-progress | agent/antigravity/T-023-street-props | src/world/streetscape.js, src/world/details.js, src/world/keyscape.js, tests/propstest.py (new), docs/collab/handoffs/T-023-street-props.md (new) | Polish. Hydrants stay static (no shear-off) for now |
| T-020c | Chinese, later batches: translate new strings after each content merge; keep coverage near 100 % | — | todo (recurring) | — | src/i18n/zh.js | Run `node tools/i18n-extract.mjs`; bundle cap for zh raised to 170 KB |
| P1 | Palisade: landmark and terrace models | — | todo | — | src/world/palisadeModels.js (new) | Brief: docs/collab/briefs/PALISADE.md (interface fixed) |
| P2 | Palisade: wildlife models (osprey, falcon, iguana, tortoise, monarchs, swallows) | — | todo | — | src/world/palisadeFaunaModels.js (new) | Brief: PALISADE.md |
| P6 | Palisade: story (DJ Roxy, Milo, 3–4 jobs, counter lines, radio theme brief) | — | todo | — | src/game/palisadeStory.js (new), STORY.md (section) | Brief: PALISADE.md |
| T-024 | Palisade: terrain, switchbacks, viaduct, colliders, culling and silhouette, map, nav (stub models until P1) | — | todo | — | src/world/palisade.js, src/world/palisadeWorld.js (new); hooks in layout.js, districts.js, nav.js, bigmap.js, hud.js, main.js (claim) | Brief: PALISADE.md |
| T-025 | Palisade: time trials, Drive-In, Villa Sol, stunts, save schema 7 | — | blocked (after T-024) | — | src/game/palisade.js (new), saves.js, homes.js, stunts.js (claim) | Brief: PALISADE.md |
| T-026 | Palisade: wildlife behaviour and photo spots, the album's Palisade chapter | — | blocked (after T-024, P2) | — | src/actors/palisadeFauna.js (new), game/parkAlbum.js or palisadeAlbum.js | Brief: PALISADE.md |
| T-027 | Palisade: wire P6's jobs and cast | — | blocked (after T-024, P6) | — | src/game/missions.js, src/game/palisadeStory.js | Brief: PALISADE.md |

## Dispatch queue (kept by the lead; the dispatcher takes the first `todo` entries, see docs/collab/DISPATCHER.md)

1. T-024 → codex (Palisade terrain and access; start now with stub models)
2. P1 → antigravity (Palisade landmark models)
3. P2 → antigravity (Palisade wildlife models)
4. T-005 → codex (waterfront kit; continue if it's under way)
5. P6 → antigravity (Palisade story)
6. T-023 → codex (street props)
7. T-025, T-026, T-027 → codex as soon as their dependencies merge
8. R-002 → antigravity (polish walk), T-020c → antigravity (translations) when there's slack
