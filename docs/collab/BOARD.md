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
| T-024 | Palisade: terrain, switchbacks, viaduct, colliders, culling and silhouette, map, nav (stub models until P1) | antigravity | in-progress | agent/antigravity/T-024-palisade-terrain | src/world/palisade.js, src/world/palisadeWorld.js (new); hooks in layout.js, districts.js, nav.js, bigmap.js, hud.js, main.js (claim), tests/palisadetest.py (new), docs/collab/handoffs/T-024-palisade-terrain.md (new) | Brief: PALISADE.md |
| T-025 | Palisade: time trials, Drive-In, Villa Sol, stunts, save schema 7 | — | blocked (after T-024) | — | src/game/palisade.js (new), saves.js, homes.js, stunts.js (claim) | Brief: PALISADE.md |
| T-026 | Palisade: wildlife behaviour and photo spots, the album's Palisade chapter | — | blocked (after T-024; P2 merged) | — | src/actors/palisadeFauna.js (new), game/parkAlbum.js or palisadeAlbum.js | Brief: PALISADE.md |
| T-027 | Palisade: wire P6's jobs and cast | — | blocked (after T-024; P6 merged) | — | src/game/missions.js, src/game/palisadeStory.js | Brief: PALISADE.md |
| B-001 | Bug: cars keep changing in front of you (recycling/retyping in view, LOD or close-up swaps): reproduce, prove the cause, fix, test | codex | in-progress | agent/codex/B-001-car-flicker | src/actors/traffic.js, src/core/util.js, src/vehicles/vehicles.js, src/vehicles/heroCars.js, src/app/debug.js, tests/carflicker.py (new), docs/collab/handoffs/B-001-car-flicker.md (new) | Owner's report; long-standing. Brief: docs/collab/briefs/B-001-car-flicker.md. Fresh eyes: codex, with an Opus subagent if stuck |
| A6 | Mid-detail car models matching the close-ups (14 types, ≤ 700 tris each, wheels merged) | antigravity | review | agent/antigravity/A6-car-mid-lods | src/vehicles/heroCarMid.js (new), docs/collab/handoffs/A6-car-mid-lods.md (new), docs/collab/handoffs/A6-img/ (new) | [PR #32](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/32) · 14 cars, ≤ 700 tris (bus 860, garbage 896), bbox ≤ 1.35 % (dispatcher-verified) · For B-001. Brief: docs/collab/briefs/A6-car-mid-lods.md |
| T-028 | Old town polish from I-001: props in the east third and the Back Ave 2 frontage, lit and dressed open lots, pole wire spans, wall gaps + an overlap check, skate rails, less repetition, a softer crosswalk orb | codex | review | agent/codex/T-028-oldtown-polish | src/world/details.js, src/world/streetscape.js, tests/propstest.py, docs/collab/handoffs/T-028-oldtown-polish.md (new) | [PR #33](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/33) · propstest 34/34, all suites pass; calls ≤ +2.4 %, tris ≤ +2.3 % (dispatcher-verified) · Brief: docs/archive/reviews/I-001-backrow-props.md (all 8 findings accepted) |
| T-029 | Vault and climb: over low rails and fences (and back), mantle onto ledges, out of the water onto the seawall | codex | in-progress | agent/codex/T-029-vault-climb | src/player/vault.js (new), tests/vaulttest.py (new), src/player/player.js, src/player/swim.js, src/game/playerState.js, src/app/hints.js, src/ui/touch.js, the courier pose file, docs/collab/handoffs/T-029-vault-climb.md (new) | Owner's request. Brief: docs/collab/briefs/T-029-vault-climb.md · also I-002 finding 1: prove the climb-out along every seawall listed there |
| T-030 | Waterfront polish from I-002: solid riprap on the seabed, key seawall lamps, beacon and buoy halos with bobbing and a second marker, the kit spread with variety, the airboat fender fix | — | todo | — | src/world/waterfront.js, src/world/sea.js, src/world/edges.js, src/world/keyCity.js, src/vehicles/boats.js, tests/waterfronttest.py | Brief: docs/archive/reviews/I-002-waterfronts.md (findings 2–8) |

## Dispatch queue (kept by the lead; the dispatcher takes the first `todo` entries, see docs/collab/DISPATCHER.md)

0. **B-001 → codex and A6 → antigravity, in parallel (the owner's photos show the close-up and everyday models are different cars)**
1. T-024 → antigravity (Palisade terrain, roads, viaduct and access: heavy lifting; stub models until P1)
4. P6 → antigravity (Palisade story)
5. T-025, T-026, T-027 → codex as soon as their dependencies merge
5a. T-029 → codex (vault and climb: the owner's request)
5b. T-028 → codex (I-001 polish)
5c. T-030 → codex (I-002 waterfront polish)
6. Inspection passes (Sonnet subagents) whenever the queue waits: start with **I-003 Sawgrass at night (the lagoon)**
7. T-020c → antigravity (translations) when there's slack
