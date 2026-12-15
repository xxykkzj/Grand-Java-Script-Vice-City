# Changelog (newest first)

`date · id · what · where`. Details are in the linked handoff or review; the full history is in git.

- 2026-12-15 · T-023 · 102 street props placed (51 old town, 51 key: meters, payphones, food carts, mailboxes, arcade cabinets, utility poles, skate rails…), merged into existing meshes; the key's old mailboxes and carts upgraded to the A3 models (antigravity) · PR #26
- 2026-12-15 · T-005 · the waterfront kit is in: 47 pieces on the old town's west wall, the causeway approaches and the key's quays (riprap bays, rails, bollards, rescue rings, benches you can sit on, buoys, a harbour beacon), merged into existing meshes, no new draw calls (codex) · PR #25
- 2026-12-15 · D-001 · the owner picks Palisade Heights, plus wildlife and photo spots; split into P1, P2, P6, T-024…T-027 · `reviews/D-001-antigravity-new-district.md`, `docs/collab/briefs/PALISADE.md`
- 2026-12-15 · protocol · file size is not a constraint (the owner); report it only · `AGENTS.md` rule 5
- 2026-12-15 · T-019b · the back row is a neighbourhood: 13 model types on the lots, an open lot per block, a mart, a diner and a roller-rink arcade you can enter (codex) · PR #13
- 2026-12-15 · T-022 · hero cars part 2 wired: 9 more types get close-ups with rolling, steering wheels and dents (codex) · PR #21
- 2026-12-15 · T-007 · the glowing lagoon: Sawgrass nights glow where boats, paddles and swimmers move; motes and jumping fish; a Sunny line (codex) · PR #19
- 2026-12-15 · T-020b · Chinese: 2,283/2,283 strings (antigravity); +158.6 KB, the zh cap raised to 170 KB by the lead · PR #22
- 2026-12-15 · A3 · 12 original 80s street props (antigravity) · PR #20
- 2026-12-15 · T-021 · viewperf's built-in gate matches COLLAB §5 (codex) · PR #23
- 2026-12-14 · T-016 · dropped with evidence: the weak-bloom skip changes a sunset highlight by 14/255 and doesn't reliably save time; the experiment stays as `tests/postviews.py` (codex) · PR #18
- 2026-12-14 · A2 · waterfront kit: seawall, rails, bollards, buoys, beacon, lighthouse, pier bits (antigravity) · PR #15
- 2026-12-14 · A1 · hero cars part 2: 9 types, bodies 1.2–2.3k tris, within 5 % of today's lengths (antigravity) · PR #17
- 2026-12-14 · T-019a · back-row models: 8 building types and 5 open-lot types (antigravity) · PR #16
- 2026-12-14 · T-020a · Chinese UI infrastructure: English-keyed `t()` with patterns and fallback, language switch, CJK font stack, extractor (2,283 candidates), starter catalogue 9 % (codex) · PR #14, `handoffs/T-020a-i18n.md`
- 2026-12-14 · T-012 · shadow stand-ins built only when High is first used (Low cold start −4.3 MiB, −290 meshes); fixes shadow culling on the arched span and tall roofs (antigravity) · PR #12, `handoffs/T-012-lazy-shadows.md`
- 2026-12-14 · T-018 · the causeway in its own always-drawn group; districts show at 380/420 m (park 300/330); street trees and key lamps fade instead of cutting (codex) · PR #11, `handoffs/T-018-popin.md`
- 2026-12-14 · protocol · performance budget: each change at most +10 % per view on Low and on High (calls and triangles); fixes and optimisations still cost nothing (owner) · `AGENTS.md` rule 5, `docs/COLLAB.md` §5
- 2026-12-14 · review · Codex reviewed T-003/T-004 (PR #10): stepping out on the deck, old flat-road saves, the airboat channel, uphill GPS arrows, the hero pool when full, the taxi sign; all fixed by claude · `handoffs/T-003-arched-span.md`, `handoffs/T-004-hero-cars.md`
- 2026-12-14 · T-013 · vehicle and foot collisions query only nearby static boxes, in the same order (candidates 113k → 571 on the fixtures; query loop 8.5 → 1.7 ms per 10k) (codex) · PR #9, `handoffs/T-013-solid-index.md`
- 2026-12-14 · T-010 · hero car templates built once (bodies 19 → 5); multi-draw fallback verified (codex) · PR #7, `handoffs/T-010-hero-templates.md`
- 2026-12-14 · T-006 · smoke, beach, cheat and save checks rewritten (106/106) (codex) · PR #8, `handoffs/T-006-restore-checks.md`
- 2026-12-14 · protocol · perf gate under software rendering is draw calls + triangles; JS ms advisory · `docs/COLLAB.md` §5
- 2026-12-14 · T-011 · driver arms only for cars that show a driver (codex) · PR #6, `handoffs/T-011-driver-slots.md`
- 2026-12-14 · T-009 · map opens without building nav grids (71 → 13 ms); grids on first route; one shared A* workspace (28 → 13 MiB) (codex) · PR #5, `handoffs/T-009-lazy-nav.md`
- 2026-12-14 · T-008 · FPS from real frame gaps; `tests/viewperf.py` fixed-view baseline (codex) · PR #4, `handoffs/T-008-viewperf.md`
- 2026-12-14 · protocol · the owner lets the lead decide and merge PRs on its own · `docs/COLLAB.md` §1
- 2026-12-14 · R-001 · ChatGPT's architecture, rendering and load review. Lead accepted 8 tasks (T-006, T-008…T-013, T-016) and deferred 3 · PR #3, `reviews/R-001-chatgpt-architecture.md`
- 2026-12-14 · protocol · lead ("founder") role; written reviews in `docs/reviews/`; this archive folder · `docs/COLLAB.md`
- 2026-12-14 · fix · unified dents: every car dents like the sedan, close-ups and kit cars included · `src/vehicles/vehicles.js`
- 2026-12-14 · T-004 · close-up hero cars with rolling, steering wheels; new wedge sports car · `docs/collab/handoffs/T-004-hero-cars.md`
- 2026-12-14 · T-003 · arched span on the Halcyon Causeway, boat channel under it · `docs/collab/handoffs/T-003-arched-span.md`
- 2026-12-14 · T-002 · hero car models (Gemini) · PR #2, `handoffs/T-002-hero-cars.md`
- 2026-12-14 · T-001 · arched span models (Gemini) · PR #1, `handoffs/T-001-bridge-models.md`
- 2026-12-13 · protocol · multi-agent collaboration protocol: AGENTS.md, COLLAB.md, board, log, handoffs · `docs/COLLAB.md`
- before 2026-12-13 · the game up to the stability, graphics and Sawgrass Key work: see `git log` and `README.md`
