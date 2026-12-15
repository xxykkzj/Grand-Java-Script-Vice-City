# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped. Finished tasks (merged and reviewed, or dropped) move to `docs/archive/BOARD-done.md`.

**Open tasks (owner "—") are free to claim by any agent.** The owner's split (2026-12-15):
- **Antigravity** does the heavy lifting: models, whole districts, big content.
- **Codex** does systems, wiring and tests.
- The dispatcher's **Sonnet subagents** run placement and inspection passes and propose improvements.

The lead reviews, decides and merges.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| R-002 | Polish walk: what looks unfinished, from a player's eyes (real GPU browser preferred) | — | deferred (owner: models and world building first) | — | docs/reviews/R-002-*.md (new) | Polish. Brief: docs/collab/briefs/R-002-polish-walk.md. Becomes polish tasks |
| T-020c | Chinese, later batches: translate new strings after each content merge; keep coverage near 100 % | — | todo (recurring) | — | src/i18n/zh.js | Run `node tools/i18n-extract.mjs`; bundle cap for zh raised to 170 KB |
| P1 | Palisade: landmark and terrace models | antigravity | review | agent/antigravity/P1-palisade-models | src/world/palisadeModels.js (new), docs/collab/handoffs/P1-palisade-models.md (new), docs/collab/handoffs/P1-img/ (new) | [PR #27](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/27) · 14 pieces, all in budget; self-check, build pass (dispatcher-verified); viaductArch deck at y ≈ 7.35 for 6.5 m clearance · Brief: docs/collab/briefs/PALISADE.md (interface fixed) |
| P2 | Palisade: wildlife models (osprey, falcon, iguana, tortoise, monarchs, swallows) | antigravity | review | agent/antigravity/P2-palisade-fauna | src/world/palisadeFaunaModels.js (new), docs/collab/handoffs/P2-palisade-fauna.md (new), docs/collab/handoffs/P2-img/ (new) | [PR #29](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/29) · 6 species + nest, 216–636 tris each; self-check, build pass (dispatcher-verified) · Brief: PALISADE.md |
| P6 | Palisade: story (DJ Roxy, Milo, 3–4 jobs, counter lines, radio theme brief) | antigravity | in-progress | agent/antigravity/P6-palisade-story | src/game/palisadeStory.js (new), STORY.md (section), docs/collab/handoffs/P6-palisade-story.md (new) | Brief: PALISADE.md |
| T-024 | Palisade: terrain, switchbacks, viaduct, colliders, culling and silhouette, map, nav (stub models until P1) | antigravity | in-progress | agent/antigravity/T-024-palisade-terrain | src/world/palisade.js, src/world/palisadeWorld.js (new); hooks in layout.js, districts.js, nav.js, bigmap.js, hud.js, main.js (claim), tests/palisadetest.py (new), docs/collab/handoffs/T-024-palisade-terrain.md (new) | Brief: PALISADE.md |
| T-025 | Palisade: time trials, Drive-In, Villa Sol, stunts, save schema 7 | — | blocked (after T-024) | — | src/game/palisade.js (new), saves.js, homes.js, stunts.js (claim) | Brief: PALISADE.md |
| T-026 | Palisade: wildlife behaviour and photo spots, the album's Palisade chapter | — | blocked (after T-024, P2) | — | src/actors/palisadeFauna.js (new), game/parkAlbum.js or palisadeAlbum.js | Brief: PALISADE.md |
| T-027 | Palisade: wire P6's jobs and cast | — | blocked (after T-024, P6) | — | src/game/missions.js, src/game/palisadeStory.js | Brief: PALISADE.md |
| B-001 | Bug: cars keep changing in front of you (recycling/retyping in view, LOD or close-up swaps): reproduce, prove the cause, fix, test | — | todo | — | see brief | Owner's report; long-standing. Brief: docs/collab/briefs/B-001-car-flicker.md. Fresh eyes: codex, with an Opus subagent if stuck |
| A6 | Mid-detail car models matching the close-ups (14 types, ≤ 700 tris each, wheels merged) | — | todo | — | src/vehicles/heroCarMid.js (new) | For B-001. Brief: docs/collab/briefs/A6-car-mid-lods.md |

## Dispatch queue (kept by the lead; the dispatcher takes the first `todo` entries, see docs/collab/DISPATCHER.md)

0. **B-001 → codex and A6 → antigravity, in parallel (the owner's photos show the close-up and everyday models are different cars)**
1. T-024 → antigravity (Palisade terrain, roads, viaduct and access: heavy lifting; stub models until P1)
2. P1 → antigravity (Palisade landmark models; may run alongside T-024 in a second worktree)
3. P2 → antigravity (Palisade wildlife models)
4. P6 → antigravity (Palisade story)
5. T-025, T-026, T-027 → codex as soon as their dependencies merge
6. Inspection passes (Sonnet subagents) whenever the queue waits: start with **I-001 the old town's back row and street props**, then **I-002 the waterfronts and causeway**, then **I-003 Sawgrass at night (the lagoon)**
7. T-020c → antigravity (translations) when there's slack
