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
| T-030 | Waterfront polish from I-002: solid riprap on the seabed, key seawall lamps, beacon and buoy halos with bobbing and a second marker, the kit spread with variety, the airboat fender fix | — | todo | — | src/world/waterfront.js, src/world/sea.js, src/world/edges.js, src/world/keyCity.js, src/vehicles/boats.js, tests/waterfronttest.py | Brief: docs/archive/reviews/I-002-waterfronts.md (findings 2–8) |
| A7 | Boat light strips for every boat type + an original two-deck harbour cruise boat | — | todo | — | src/vehicles/boatLightModels.js (new) | Owner: boats are black at night. Brief: docs/collab/briefs/T-031-boats-at-night.md |
| T-031 | Every boat glows at night (strips, cabins, halos), player/rental/moored/marine traffic | — | todo (start with A7 stubs) | — | src/vehicles/boats.js, src/actors/marine.js, tests/boatlights.py (new) | Brief: T-031-boats-at-night.md |
| T-032 | The fireworks cruise: two lit cruise boats off the old town's sea side, a $20 ride from Driftwood Pier, holding for the fireworks | — | blocked (after A7, T-031) | — | src/actors/cruise.js (new), boats.js, world/fireworks.js (hook), tests/cruisetest.py (new) | Brief: T-031-boats-at-night.md |
| T-020c | Chinese, later batches: translate new strings after each content merge (next: Palisade T-024 strings; P6 lines wait in docs/collab/handoffs/T-020c-palisade-zh-pending.js for T-027) | — | todo (recurring) | — | src/i18n/zh.js | Run `node tools/i18n-extract.mjs` |
| I-004 | Inspection: Palisade Heights (terrain, switchbacks, viaduct, night lighting, sparse spots) | — | todo | — | docs/reviews/I-004-*.md (new) | Sonnet subagent on the real GPU, per DISPATCHER.md |
| T-033 | Sawgrass at night: boardwalk lanterns, lit tower and clearing, mid-lot and picnic lights, the clearing as a campfire place, mangrove and spring-run markers (warm, dim) | antigravity | in-progress | agent/antigravity/T-033-sawgrass-night | src/world/parkWorld.js, src/world/sawgrassModels*.js (new pieces), lamplight park map | From I-003 findings 1, 2, 4, 6. Heavy lifting: antigravity |
| T-034 | Airboat at night: visible hummocks (reflector stakes or a rim), gentle grounding instead of 42 hp; softer dock ring and lens halos | — | todo | — | src/vehicles/boats.js, src/world/park*.js, tests/parktest.py | From I-003 findings 3, 5. codex |
| T-035 | Camera eases back behind the courier on foot / swimming / on deck (idle 1.5 s), pitch returns, no swing when reversing, Auto/Manual setting | codex | done (PR #44) | agent/codex/T-035-camera-recenter | src/player/camera.js, settings UI, tests/camfollow.py (new) | Owner's request. Brief: docs/collab/briefs/T-035-camera-recenter.md |
| T-036 | Lantern Causeway (D-002 plan C, slice 1): a road-polyline primitive + wiring (nav, GPS, map, traffic, sea, culling, silhouette) from Palisade South Cove via Lantern Key and the Driftwood Bascule to a Sawgrass East Gate | claude (a subagent of the lead) | done (PR #42) | agent/claude/T-036-lantern-causeway | src/world/roads.js, layout.js, nav.js, bigmap.js, sea.js, districts.js, a new src/world/lanternCauseway.js (claim) | Spec: docs/archive/reviews/D-002-claude-map-plan.md (plan C, first slice) |
| T-042 | Lantern Causeway follow-ups from T-036: swim exits (steps/ladders onto Lantern Key and both bascule piers, so swimmers aren't stranded in deep water), route the park dolphins around the deck, a channel under the temporary Lagoon bascule, animate the barrier arms (A8 exports `barriers`); zh strings go to T-020c. Deck height stays 0 unless A8 asks for ramps | — | todo (after A8) | — | src/world/lanternCauseway.js, src/world/links.js, src/actors/parkfauna.js |
| T-043 | i18ntest fails when the committed `src/i18n/strings.en.json` is stale against `node tools/i18n-extract.mjs` (R-003 proposal 5) | — | todo (codex, after 12-20) | — | tests/i18ntest.py |
| T-044 | Vehicle gravity on slopes: speed lost uphill and gained downhill, take-off from real velocity (no crest launches), smooth height, body pitch and roll on grades. Owner's report from Palisade. Brief `briefs/T-044-046-driving-physics.md` | — | todo (high) | — | src/vehicles/vehicles.js, tests/palisadetest.py |
| T-045 | Jump the Lantern drawbridges: the leaves become ramps up to ~25°, barrier arms break and animate, too slow and you drop in and bail; "DRIFTWOOD LEAP" stunt. Same brief | — | blocked (after T-044) | — | src/world/links.js, src/world/lanternCauseway.js, tests/lanterntest.py |
| T-046 | Off the jetties into the water: every jetty, dock and pier end lets a player car through into `sinking.js` (bail and swim) instead of clamping or resetting it. Same brief | — | todo | — | src/world/layout.js, src/world/palisade.js, src/world/park*.js |
| T-047 | The *Marigold*'s evening crossing (an old ketch lifts the Driftwood Bascule at dusk; traffic waits, horns tap) and the keeper's log at Lantern Key (the game writes real events; `debug.keeperLog()` for agents). Brief `briefs/T-047-marigold-and-the-log.md` | — | todo (low) | — | src/vehicles/boats.js, src/world/lanternCauseway.js, src/ui/ |
| A8 | Lantern Causeway models: causeway kit, the Driftwood Bascule (it opens for boats), Lantern Key (toll-plaza diner, lookout) | antigravity | done (PR #45; wired by the lead) | agent/antigravity/A8-lantern-models | src/world/lanternModels.js (new) | Spec: D-002 plan C, first slice. Interface: like palisadeModels.js ({solid, neon, colliders, glows, anchors}) |
| D-003 | Regional growth plan: Solano Key as the CBD, satellite suburbs, growth phases, land use and density, transit corridors, a district kit for adding areas | claude (a subagent of the lead) | done (PR #40; decided, archived) | — | docs/reviews/D-003-*.md (new) | The owner's ask: plan the city's future growth, not just links between today's boxes |
| D-004 | Loading and memory system review: `debug.mem()` + boot timings, then a progressive-boot design (start area first, the rest while playing) and memory steps — brief `briefs/D-004-loading-memory.md` | codex | done (PR #41; decided, archived) | agent/codex/D-004-loading-memory | src/main.js, src/app/{debug,boot,memory}.js, src/world/{city,keyCity,parkWorld,palisadeWorld}.js, src/vehicles/vehicles.js, tests/smoke.py, docs/reviews/D-004-codex-loading.md, docs/collab/{BOARD.md,LOG.md,handoffs/D-004.md} | [Handoff](handoffs/D-004.md) · [Review](../reviews/D-004-codex-loading.md) |
| T-038 | Boot quick wins (D-004 decision 2): find and remove the ~1.3 s stall at the 56 % progress pause; make Sawgrass/Palisade ground painting cheaper or chunked (2.1 s on High); cut High's 1.1 s first draw. Report `debug.bootTimes()` before/after, 5 cold runs | antigravity | in-progress | agent/antigravity/T-038-boot-quick-wins (stacked on T-033) | src/main.js, src/world/park*.js, src/world/palisade*.js, src/app/renderer.js |
| T-039 | Progressive boot (D-004 slice 1, archive/reviews/D-004-codex-loading.md): start area + global data + silhouettes before Go, the rest nearest-first in ≤ 2/3 ms slices, arrival hold with fade, `__neon.worldFullyBuilt` and `tests/common.py` waiting on it. No eviction or format changes | — | blocked (after T-038) | — | src/main.js, src/world/*, tests/common.py |
| T-040 | Memory: pack static vertex streams (36 → 20 B) and release CPU copies after upload (D-004 slices 3+4) | — | todo (before phase 3) | — | src/world/*, src/app/renderer.js |
| T-041 | Dispose far districts with pinning (D-004 slice 5) | — | blocked (after T-039; before phase 4) | — | src/world/districts.js |
| T-037 | Knit the Halcyon strait (x −480…−300): reclaimed waterfront both sides of the span, ~50 m boat channel kept, built frontage, CBD-to-old-town height step — design first (D-003 decision 2) | — | blocked (after T-036; phase 2) | — | src/world |

## Dispatch queue (kept by the lead; the dispatcher takes the first `todo` entries, see docs/collab/DISPATCHER.md)

**Until 12-20 16:38 codex is on hold (weekly window used up). Antigravity had about 31 % of its week left on 12-16 evening, so spend it on what only antigravity does well.**

1. A8 → antigravity (Lantern Causeway models; in progress), T-033 → antigravity (Sawgrass night lighting; in progress)
2. **T-038 → the dispatcher decides** (owner, 12-16): a Claude subagent on the owner's PC (Opus; it needs a real browser for `debug.bootTimes()`, 5 cold runs), or antigravity if it has room after item 1, or wait for codex on 12-20. Report the before/after `bootTimes()` table in the PR.
2a. T-044 (high), then T-045; T-046 any time → the dispatcher decides who (Claude subagent on your PC, or codex from 12-20). These are the owner's own driving reports, so they come before T-038 if you have to choose
3. T-020c → antigravity (zh for Palisade P6 lines, `handoffs/T-020c-palisade-zh-pending.js`, and the Lantern Causeway zone names and toasts) once A8 is in
4. I-004 → Sonnet subagent (inspect Palisade); after A8 merges, an inspection pass on the Lantern Causeway
5. From 12-20 (codex back): T-035 round 2 if still open → T-039 (progressive boot, after T-038) → T-025, T-026, T-027 → T-034 → T-030 → T-043 → T-042 (after A8)
5a. T-047 (the *Marigold* and the keeper's log, low): the model → antigravity when it has room; the wiring → the dispatcher's choice, after T-044–T-046
6. Inspection passes (Sonnet subagents) whenever the queue waits
7. A7 → antigravity, then T-031 → codex, then T-032 → codex (boats at night: low priority, per the owner; only when nothing above is waiting)
