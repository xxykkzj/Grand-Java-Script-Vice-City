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
| T-020c | Chinese, later batches: translate new strings after each content merge (latest batch: A10 Neon Yard, PR #174, coverage 100 %) | antigravity | todo (recurring) | — | src/i18n/zh.js, src/i18n/strings.en.json | Recurring row; the board bot archives it on each merge, restored by the dispatcher |
| T-090 | The last known flaky checks, fixed at the root (owner 12-20: "if you know there are flaky tests why leave them"): parktest "photograph it for real" (empty thumbs), parktest "spoonbills take off when approached" (0 takeoffs), carflicker "low/causeway/follow stable cars type changes=1" | codex (astra) | on hold (owner, 12-20: browser tests no longer run in CI, so flakes cost little) | agent/codex/T-090-last-flakes | tests/parktest.py, tests/carflicker.py, src/app/debug.js (hooks only) | Seen on #99, #101, #103 |
| R-008 | Review of the tests and the CI process (owner 12-20): every test file's purpose, overlap and cost; bag files from fix rounds; flaky history; what CI gates on; a consolidation plan and a slimmer CI, building on R-007's proposals | codex (astra) | in progress | agent/codex/R-008-tests-ci-review | docs/reviews/R-008-codex-tests-ci.md (new) | R-007 (#113) |
| TW | **Tidewell Key build**: 12 slices in 7 waves as `archive/reviews/D-006-codex-tidewell-key.md` §6 (TW1–TW12), with disjoint files inside each wave. Starts after T-054 and T-042; production models (TW2) after D-005. The dispatcher opens one board line per slice as each wave starts | — | high (owner 12-20). TW2 models can start now (D-005 is decided); TW1 frame and the rest after T-054 | — | per slice |
| TW7 | Tidewell wave 2: wildlife behaviour, sightings, album pin and page data, chapter rewards; no shared hooks yet | codex (sol) | built, not merged yet: dispatcher check and PR next | agent/codex/TW7-tidewell-fauna | src/actors/tidewellFauna.js (new), src/game/tidewellAlbum.js (new), tests/tidewellfauna.mjs (new) | D-006 §6 |
| T-100 | Consolidate the browser tests to ~30 files (R-007 #3): merge overlapping files, delete duplicates, keep every behaviour that's really covered; one PR | — | todo (codex sol, low) | — | tests/ | ID was T-095 (renamed 12-22: the dispatcher reused T-095 for the Tidewell fill fix, #167) |
| T-098 | Halcyon leftovers from HC6: D-007's separate render baselines (one bank close-up, both banks far view), boat docking at the new quays, and a lead decision on Tidewell's provisional spur line, which crosses Halcyon's SE ice lot (see HC1's handoff) | — | todo (lead decides the spur first) | — | tests/halcyontest.py, tests/viewperf.py | From HC6's handoff (docs/collab/handoffs/HC6-halcyon-accept.md) |
| T-099 | After T-097: find the remaining ~0.25–0.31 MB of JS heap growth per lap, and stop the far view showing on the first frame after a warp during the mask fade-in (two draw conditions in src/app/loop.js, approved by the dispatcher) | — | todo (before phase 4; low priority) | — | src/app/loop.js, src/world/districts.js, tests/memtest.py | From T-097's handoff |
| T-108 | Memory (T-105 #3): delay allocation of distant float streams (detail.js reserves them when queuing); profile and trim the terrain-loop temporaries in park and Palisade ground painting; keep preload for nearby saves and shader warm-up | — | todo (codex sol; after T-107) | — | src/world/detail.js, src/app/renderer.js, src/world/park.js, src/world/parkWorld.js, src/world/palisadeWorld.js | From T-105 (#183) |
| T-110 | Fallback fleet NaN bounds (found by T-109): the merged fleet from T-103 assigns a scalar lookup stream to `position`, so Three.js computes a NaN bounding sphere and sort depth; give it real bounds (or a separate attribute) so culling and transparent ordering are defined | codex (sol) | in progress (critical path) | agent/codex/T-110-fleet-bounds | src/vehicles/vehicles.js | From T-109 (#188) |
| LC17 | **Visual acceptance of the living city and Tidewell**: a contact sheet per district (day and night, near and far) after the Tidewell fill fix and LC16; the Sonnet look-check; the owner skims it; also Halcyon (HC2/HC5) and the Neon Yard (A10), which shipped 12-21/22 without the step-5 contact sheet | — | todo (dispatcher, after LC16) | — | (screenshots only) |
| T-062 | Solano and Sawgrass fixes (I-008): vaulting through the seawall posts and lamp clips, the bandstand and the pond, the Sunbowl car park at night, the campfire in rain, nav lights in fog | codex (sol) | built, not merged yet: dispatcher check and PR next | agent/codex/T-062-solano-sawgrass | per finding |
| A12 | The north edge behind the old town back row (I-007 #6): dressing, lit at night | antigravity | built, not merged yet: dispatcher check and PR next | agent/antigravity/A12-north-edge | src/world/*Models*.js |
| LC14 | Profile the integrated living-city day on the target mid-range phone: High median paired JS grew 0.575 ms on software rendering (provisional allowance 0.50 ms). Check frame p95 and routine memory separately | owner | needs a phone | accepted provisionally (lead 12-21): 0.575 ms on software rendering is only indicative; the owner profiles on his OnePlus 13 when convenient, and the iPhone 13 floor check waits for a device; not blocking | (measurement only) | From LC10; software timings are only indicative |
| AR00 | **Archipelago build** (umbrella) (D-010 P6, provisional, #108): 18 slices AR01–AR18 in phases 3–4, after phase 2's phone pass, LC10 and T-040. The dispatcher opens one board line per slice as each wave starts | — | blocked (phase 3) | — | per slice | D-010 §P6 |
## Dispatch queue (priorities are the lead's; the dispatcher takes the first `todo` entries and merges as integrator, see docs/collab/DISPATCHER.md)

Cleaned up 12-20 by the dispatcher (owner's request): finished entries removed, the open ones kept in the lead's order. New rows T-059…T-064 and T-079 slotted in by the dispatcher; the lead may reorder.

   - **T-054 (astra) starts the moment T-039 merges** (it reworks the same boot and district code; TW waits on T-054).
   - Then: T-060 (sol) → T-062 (sol, after T-061: shared world files) → T-040 (astra, before phase 3). Running besides: T-052, T-065, CI-003, T-063 fix round (with T-080).
1. **Antigravity** (Gemini quota back 12-20 16:38): T-025b (Drive-In visuals) → A12 (north edge) → T-072 (wayfinding sign models) → A11 → A10 → T-020c batches.
2. Inspection passes (Sonnet subagents) whenever the queue waits.
4. Blocked: TW (after T-054), T-037 (phase 2), T-041 (after T-039; before phase 4). Deferred: R-002.
