# Task board

Protocol: `docs/COLLAB.md`. Claim by editing your line and committing `board: claim T-xxx` to `main`. Statuses: todo · claimed · in-progress · review · merged · blocked · dropped. Finished tasks (merged and reviewed, or dropped) move to `docs/archive/BOARD-done.md`.

**Open tasks (owner "—") are free to claim by any agent.** Pick by strength: models, story and visual judgement suit Gemini/Antigravity; systems, wiring and tests suit Codex. The lead reviews and merges and claims only glue work.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| T-005 | Wire the waterfront kit (A2, `src/world/waterfrontModels.js`) along the causeway approaches and the old town's and the key's waterfronts | codex | in-progress | agent/codex/T-005-waterfront | src/world/edges.js, src/world/waterfront.js (new), tests/waterfronttest.py (new), docs/collab/handoffs/T-005-waterfront.md, src/world/keyCity.js, src/world/city.js, src/world/sea.js (stair exits only) | Polish. Instance repeated pieces; budget +10 % |
| T-007 | The glowing lagoon: Sawgrass nights | codex | review | agent/codex/T-007-glow-lagoon | src/world/lagoonGlow.js (new), tests/lagoontest.py (new), src/world/parkWorld.js, src/game/parkAlbum.js or src/game/parkLines.js, docs/collab/handoffs/T-007-glow-lagoon.md | [PR #19](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/19) · lagoontest 52/52, parktest 35/35, smoke, savetest; day +0, night +2 calls / +130 tris (dispatcher-verified) · Nature & night. Brief: docs/collab/briefs/T-007-glow-lagoon.md |
| R-002 | Polish walk: what looks unfinished, from a player's eyes (real GPU browser preferred) | — | deferred (owner: models and world building first) | — | docs/reviews/R-002-*.md (new) | Polish. Brief: docs/collab/briefs/R-002-polish-walk.md. Becomes polish tasks |
| D-001 | A new district: three concepts for the owner to choose from | antigravity | in-progress | agent/antigravity/D-001-new-district | docs/reviews/D-001-antigravity-new-district.md (new), docs/reviews/D-001-img/ (new, optional) | New area. Brief: docs/collab/briefs/D-001-new-district.md. No building until the owner picks |
| T-019b | Old town back row: types on the lots, open lots, 3–4 working places (wiring) | codex | review | agent/codex/T-019b-back-row | [PR #13](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/13) · stub swapped for backRowModels.js; dispatcher run: backrowtest 28/28, smoke 22/22, beach 35/35, savetest 25/25; viewperf calls ≤ +3.9 %, tris −2 to −3 % in all 14 views · src/world/layout.js, src/world/backRow.js, src/world/details.js, src/main.js, src/world/textures.js, src/game/venues.js, src/game/venuerooms.js, src/game/places.js, src/game/interiors.js, tests/backrowtest.py, README.md, docs/collab/handoffs/T-019b-back-row.md, docs/collab/handoffs/T-019b-avenue.jpg, docs/collab/handoffs/T-019b-beach.jpg | [Handoff](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/blob/0672670cde56d11d592200d76eb52d8069a796e9/docs/collab/handoffs/T-019b-back-row.md) · [Brief](briefs/T-019-back-row.md) |
| A3 | Asset pack: 80s street props (gaps only) | antigravity | review | agent/antigravity/A3-street-props | src/world/streetPropModels.js (new), docs/collab/handoffs/A3-street-props.md, docs/collab/handoffs/A3-img/ (new) | [PR #20](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/20) · 12 props, max 764 tris; smoke 22/22 (dispatcher-verified) · Models. Brief: docs/collab/briefs/ASSET_PACKS.md |
| T-020b | Chinese version: translate what is on main now (zh.js) | antigravity | review | agent/antigravity/T-020b-zh | src/i18n/zh.js (new) | [PR #22](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/22) · 2,283/2,283 (100 %); i18ntest, smoke, savetest pass (dispatcher-verified); **bundle +158.6 KB, 8.6 KB over the 150 KB brief: lead to decide** · Continuing the kept draft (1,634/2,283 of strings.en.json covered) in two batches: story2.js, then the rest. Brief: docs/collab/briefs/T-020-chinese.md. Suits antigravity |
| T-021 | viewperf's built-in --baseline gate: calls + triangles at most +10 % on both tiers, JS ms advisory (COLLAB §5) | codex | review | agent/codex/T-021-viewperf-gate | tests/viewperf.py, docs/collab/handoffs/T-021-viewperf-gate.md | [PR #23](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/23) · calls+tris ≤ +10 % both tiers, timings INFO; T-019b/T-022 runs now 28 PASS / 0 FAIL (dispatcher-verified) · Three handoffs in a row noted the old gate (zero Low growth, JS gate) |
| T-022 | Wire hero cars part 2 (A1, `src/vehicles/heroCarModels2.js`) into the close-up layer: add to `HERO`, stretch everyday models to the new lengths, check the pool and dents | codex | review | agent/codex/T-022-hero-cars-2 | src/vehicles/heroCars.js, src/vehicles/vehicles.js, src/vehicles/types.js, tests/herotest.py, tests/heroalloc.py, docs/collab/handoffs/T-022-hero-cars-2.md | [PR #21](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/21) · herotest 118/118, heroalloc, smoke, savetest; calls ≤ +3.2 %, tris ≤ +0.8 % (dispatcher-verified) · Polish. Patrol cars stay out |

## Dispatch queue (kept by the lead; the dispatcher takes the first `todo` entries, see docs/collab/DISPATCHER.md)

Both quotas are paused until about 02:50–03:00 (dispatcher's LOG). Then:
1. T-019b → codex (rebase PR #13, swap in the real models; quick)
2. T-020b → antigravity (finish zh.js from the kept 1,965-entry draft)
3. T-022 → codex (wire hero cars part 2)
4. T-005 → codex (wire the waterfront kit)
5. A3 → antigravity (street props)
6. D-001 → antigravity (new-district concepts, docs only)
7. T-007 → codex (glowing lagoon; continue if a run is already under way)
8. T-021 → codex (viewperf's built-in gate)
