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
| T-025 | Palisade: time trials, Drive-In, Villa Sol, stunts, save schema 7 | — | todo | — | src/game/palisade.js (new), saves.js, homes.js, stunts.js (claim) | Brief: PALISADE.md |
| T-026 | Palisade: wildlife behaviour and photo spots, the album's Palisade chapter | — | todo | — | src/actors/palisadeFauna.js (new), game/parkAlbum.js or palisadeAlbum.js | Brief: PALISADE.md |
| T-027 | Palisade: wire P6's jobs and cast | — | todo | — | src/game/missions.js, src/game/palisadeStory.js | Brief: PALISADE.md |
| B-001 | Bug: cars keep changing in front of you (recycling/retyping in view, LOD or close-up swaps): reproduce, prove the cause, fix, test | codex | review ([#37](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/37)) | agent/codex/B-001-car-flicker | src/actors/traffic.js, src/core/util.js, src/vehicles/vehicles.js, src/vehicles/heroCars.js, src/app/debug.js, tests/carflicker.py (new), docs/collab/handoffs/B-001-car-flicker.md (new) | Owner's report; long-standing. Brief: docs/collab/briefs/B-001-car-flicker.md. Fresh eyes: codex, with an Opus subagent if stuck |
| T-029 | Vault and climb: over low rails and fences (and back), mantle onto ledges, out of the water onto the seawall | codex | review ([#36](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/36)) | agent/codex/T-029-vault-climb | src/player/vault.js (new), tests/vaulttest.py (new), src/player/player.js, src/player/swim.js, src/game/playerState.js, src/app/hints.js, src/ui/touch.js, the courier pose file, docs/collab/handoffs/T-029-vault-climb.md (new) | Owner's request. Brief: docs/collab/briefs/T-029-vault-climb.md · also I-002 finding 1: prove the climb-out along every seawall listed there |
| T-030 | Waterfront polish from I-002: solid riprap on the seabed, key seawall lamps, beacon and buoy halos with bobbing and a second marker, the kit spread with variety, the airboat fender fix | — | todo | — | src/world/waterfront.js, src/world/sea.js, src/world/edges.js, src/world/keyCity.js, src/vehicles/boats.js, tests/waterfronttest.py | Brief: docs/archive/reviews/I-002-waterfronts.md (findings 2–8) |
| A7 | Boat light strips for every boat type + an original two-deck harbour cruise boat | — | todo | — | src/vehicles/boatLightModels.js (new) | Owner: boats are black at night. Brief: docs/collab/briefs/T-031-boats-at-night.md |
| T-031 | Every boat glows at night (strips, cabins, halos), player/rental/moored/marine traffic | — | todo (start with A7 stubs) | — | src/vehicles/boats.js, src/actors/marine.js, tests/boatlights.py (new) | Brief: T-031-boats-at-night.md |
| T-032 | The fireworks cruise: two lit cruise boats off the old town's sea side, a $20 ride from Driftwood Pier, holding for the fireworks | — | blocked (after A7, T-031) | — | src/actors/cruise.js (new), boats.js, world/fireworks.js (hook), tests/cruisetest.py (new) | Brief: T-031-boats-at-night.md |
| T-020c | Chinese, later batches: translate new strings after each content merge (next: Palisade T-024 strings; P6 lines wait in docs/collab/handoffs/T-020c-palisade-zh-pending.js for T-027) | — | todo (recurring) | — | src/i18n/zh.js | Run `node tools/i18n-extract.mjs` |
| I-004 | Inspection: Palisade Heights (terrain, switchbacks, viaduct, night lighting, sparse spots) | — | todo | — | docs/reviews/I-004-*.md (new) | Sonnet subagent on the real GPU, per DISPATCHER.md |

## Dispatch queue (kept by the lead; the dispatcher takes the first `todo` entries, see docs/collab/DISPATCHER.md)

0. **B-001 → codex and A6 → antigravity, in parallel (the owner's photos show the close-up and everyday models are different cars)**
4. P6 → antigravity (Palisade story)
5. T-025, T-026, T-027 → codex (unblocked: T-024 merged)
5d. I-004 → Sonnet subagent (inspect Palisade)
5a. T-029 → codex (vault and climb: the owner's request)
5c. T-030 → codex (I-002 waterfront polish)
6. Inspection passes (Sonnet subagents) whenever the queue waits: start with **I-003 Sawgrass at night (the lagoon)**
7. T-020c → antigravity (translations) when there's slack
9. A7 → antigravity, then T-031 → codex, then T-032 → codex (boats at night: low priority, per the owner; only when nothing above is waiting)
