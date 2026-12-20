# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped. Finished tasks (merged and reviewed, or dropped) move to `docs/archive/BOARD-done.md`.

**Open tasks (owner "—") are free to claim by any agent.** The owner's split (2026-12-15):
- **Antigravity** does the heavy lifting: models, whole districts, big content.
- **Codex** does systems, wiring and tests.
- The dispatcher's **Sonnet subagents** run placement and inspection passes and propose improvements.

The lead decides designs, scope and priorities; the dispatcher merges as the integrator (owner, 12-20).

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| R-002 | Polish walk: what looks unfinished, from a player's eyes (real GPU browser preferred) | — | deferred (owner: models and world building first) | — | docs/reviews/R-002-*.md (new) | Polish. Brief: docs/collab/briefs/R-002-polish-walk.md. Becomes polish tasks |
| T-089 | i18ntest toast race: the radio news toast ("WAVE 86 NEWS…") or another toast replaces the one a check reads, so `#toast` asserts fail at random (seen on #100 line 210 and on T-075). Wait for the expected toast, or read the toast log | codex (sol) | in progress | agent/codex/T-089-toast-race | tests/i18ntest.py | Seen 12-20 by the dispatcher |
| T-090 | The last known flaky checks, fixed at the root (owner 12-20: "if you know there are flaky tests why leave them"): parktest "photograph it for real" (empty thumbs), parktest "spoonbills take off when approached" (0 takeoffs), carflicker "low/causeway/follow stable cars type changes=1" | codex (astra) | on hold (owner, 12-20: browser tests no longer run in CI, so flakes cost little) | agent/codex/T-090-last-flakes | tests/parktest.py, tests/carflicker.py, src/app/debug.js (hooks only) | Seen on #99, #101, #103 |
| R-008 | Review of the tests and the CI process (owner 12-20): every test file's purpose, overlap and cost; bag files from fix rounds; flaky history; what CI gates on; a consolidation plan and a slimmer CI, building on R-007's proposals | codex (astra) | in progress | agent/codex/R-008-tests-ci-review | docs/reviews/R-008-codex-tests-ci.md (new) | R-007 (#113) |
| T-020c | Chinese, later batches: translate new strings after each content merge (next: Palisade T-024 strings; P6 lines wait in docs/collab/handoffs/T-020c-palisade-zh-pending.js for T-027) | antigravity | todo (recurring; batch 2 = PR #51) | agent/antigravity/T-020c-zh-batch2 | src/i18n/zh.js | Run `node tools/i18n-extract.mjs` |
| A10 | Antigravity's wish 1 (WISHES.md): **Otis's Neon Yard**, a retired-neon sign yard on the Tradewind Docks edge or a Back Avenue 2 lot; breaker switches wake rows of signs; Otis bends a custom neon sign for a home you own (optional save field, no schema bump). Antigravity writes its own brief first (place, budget ≤ +3 calls and ≤ +40k tris in any view, files), the lead approves, then builds | antigravity | in progress (plan approved provisionally by the dispatcher, owner 12-20: decide yourself) | agent/antigravity/A10-neon-yard | src/world/neonYard*.js, src/game/neonYard.js |
| TW | **Tidewell Key build**: 12 slices in 7 waves as `archive/reviews/D-006-codex-tidewell-key.md` §6 (TW1–TW12), with disjoint files inside each wave. Starts after T-054 and T-042; production models (TW2) after D-005. The dispatcher opens one board line per slice as each wave starts | — | high (owner 12-20). TW2 models can start now (D-005 is decided); TW1 frame and the rest after T-054 | — | per slice |
| TW7 | Tidewell wave 2: wildlife behaviour, sightings, album pin and page data, chapter rewards; no shared hooks yet | codex (sol) | built, not merged yet: dispatcher check and PR next | agent/codex/TW7-tidewell-fauna | src/actors/tidewellFauna.js (new), src/game/tidewellAlbum.js (new), tests/tidewellfauna.mjs (new) | D-006 §6 |
| TW15 | Landing coverage: a bus both ways, pedestrian crossings, seam and raised-leaf falls before the 150/205 m limits, old car and boat saves on the new fill; spawn to town, each door, the berth, both offshore story markers, the timed road leg with a lift delay | codex (sol) | in progress | agent/codex/TW15-landing-coverage | tests/tidewelltest.py, tests/tidewellstory.py | From TW12; after T-091 |
| TW17 | Decide whether the tower gallery stays open; if it does, rails stop a walk off the 18 m deck, and both lift directions work by touch and keyboard. Keep West Wall and the photo id | lead | decision | — | src/game/tidewell.js, src/world/tidewellWorld.js, tests/tidewellplay.py | From TW12: D-006 decision 1 and the TW9 row disagree |
| TW18 | Separate display keys for pelican takeoff and the desk button; translate badges one by one; cover the computed album copy (起飞, 电梯, 叫早, 叫早还是叫价, 早起鸟) | codex (sol) | in progress | agent/codex/TW18-tidewell-keys | src/game/park.js, src/game/tidewell.js, src/i18n/zh.js, src/i18n/strings.en.json, tests/i18ntest.py | From TW12; keep stored badge and job ids |
| TW19 | Headroom on the combined release candidate against TW1 and R-001: both fade directions, the fallback renderer, near-town Continue, boot and post-tour memory ≤512 MiB, ≤8 s to the title | — | todo | — | performance handoff | From TW12; before a release |
| T-062 | Solano and Sawgrass fixes (I-008): vaulting through the seawall posts and lamp clips, the bandstand and the pond, the Sunbowl car park at night, the campfire in rain, nav lights in fog | codex (sol) | built, not merged yet: dispatcher check and PR next | agent/codex/T-062-solano-sawgrass | per finding |
| A12 | The north edge behind the old town back row (I-007 #6): dressing, lit at night | antigravity | built, not merged yet: dispatcher check and PR next | agent/antigravity/A12-north-edge | src/world/*Models*.js |
| T-074 | After T-067, T-070, T-071 and T-073, walk Back Bay → Coral Beach and back at noon and 22:00. Check O1–O6 order, arrow sightlines, map and HUD in both locales. | codex (sol) | in progress | agent/codex/T-074-address-walk | tests/addresswalk.py | D-008 phase 1 (provisional, #88) |
| LC8 | Wave 3: boats on schedules over two days, blocked departures, evening return | codex (astra) | in progress | agent/codex/LC8-life-boats | src/vehicles/boats.js, tests/lifeboats.py (new) | D-009 (provisional, #106) |
| LC9 | Wave 4: connect Tidewell to the city week; rain fallbacks, job suppression | codex (sol) | in progress | agent/codex/LC9-life-week | src/world/lifeSites.js, src/game/cityWeek.js, tests/lifeweek.py (new) | D-009 (provisional, #106) |
| LC10 | Wave 5: strings, both languages, opening to close on keys and touch, feature map, total cost gate | codex (astra) | blocked (after wave 4) | — | src/i18n/zh.js, src/i18n/strings.en.json, tests/lifewalk.py (new), tests/README.md, README.md | D-009 (provisional, #106) |
| AR00 | **Archipelago build** (umbrella) (D-010 P6, provisional, #108): 18 slices AR01–AR18 in phases 3–4, after phase 2's phone pass, LC10 and T-040. The dispatcher opens one board line per slice as each wave starts | — | blocked (phase 3) | — | per slice | D-010 §P6 |
| T-040 | Memory: pack static vertex streams (36 → 20 B) and release CPU copies after upload (D-004 slices 3+4) | — | todo (before phase 3) | — | src/world/*, src/app/renderer.js |
| T-041 | Dispose far districts with pinning (D-004 slice 5) | — | blocked (after T-039; before phase 4) | — | src/world/districts.js |
| T-037 | Knit the Halcyon strait (x −480…−300): reclaimed waterfront both sides of the span, ~50 m boat channel kept, built frontage, CBD-to-old-town height step — plan: archive/reviews/D-007-codex-halcyon-knit.md (decided); after Tidewell TW8 and D-005 (D-003 decision 2) | — | blocked (after T-036; phase 2) | — | src/world |
## Dispatch queue (priorities are the lead's; the dispatcher takes the first `todo` entries and merges as integrator, see docs/collab/DISPATCHER.md)

Cleaned up 12-20 by the dispatcher (owner's request): finished entries removed, the open ones kept in the lead's order. New rows T-059…T-064 and T-079 slotted in by the dispatcher; the lead may reorder.

   - **T-054 (astra) starts the moment T-039 merges** (it reworks the same boot and district code; TW waits on T-054).
   - Then: T-060 (sol) → T-062 (sol, after T-061: shared world files) → T-040 (astra, before phase 3). Running besides: T-052, T-065, CI-003, T-063 fix round (with T-080).
   - D-008 phase 1 (#88, provisional): T-065 and T-072 can start now; T-066…T-074 follow their dependencies (T-039, T-054, T-061).
1. **Antigravity** (Gemini quota back 12-20 16:38): T-025b (Drive-In visuals) → A12 (north edge) → T-072 (wayfinding sign models) → A11 → A10 → T-020c batches.
2. Inspection passes (Sonnet subagents) whenever the queue waits.
4. Blocked: TW (after T-054), T-037 (phase 2), T-041 (after T-039; before phase 4). Deferred: R-002.
