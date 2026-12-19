# T-034 Airboat at night: handoff
Agent: codex · Branch: agent/codex/T-034-airboat-night · Status: review

## What changed
- `src/vehicles/boats.js`: firm-ground airboat contacts retain 12% of velocity, cause zero condition damage, and give a small hull bump and quiet thud (1.2 s feedback cooldown; camera shake respects reduced motion). A touching bow allows reverse escape. Structural and boat-to-boat collisions retain their normal damage. Both outpost rental marker colors are scaled to 0.5; airboat navigation halos shrink smoothly to half size at night; night wake emission strength is capped at 0.5 and its local lamp strength falls to 0.4. Added read-only `boats.debug.lighting()` readings for regression checks.
- `src/world/park.js`: names the two existing firm tree islands as `HUMMOCKS`, shared by terrain generation and warning placement. Terrain heights and kinds are unchanged.
- `src/world/parkWorld.js`: adds 16 amber stakes: one on each of eight mudbanks and four around each of the two firm islands. Posts/caps merge into the existing solid/emissive meshes; their dim halos use the existing glow batch. No new light objects or colliders. Adds stake data and batch names for geometry checks; placement checks include the stakes.
- `tests/parktest.py`: checks all banks have rooted, rendered stakes and dim halos; both dock rings and day/night halo sizes; eight real simulation grounding cases (two islands, 10/31 m/s, noon/night), sound, zero damage while holding throttle and reverse escape; night wake limits. Page errors and failed assertions now cause a failing test exit.
- `docs/collab/handoffs/T-034-airboat-night.md`: this handoff. No changes to the board, README, save schema, event setting or other claimed systems. No commits, pushes, publication or delegation.

## How to check
- Passed locally: `node --check src/vehicles/boats.js`, `node --check src/world/park.js`, `node --check src/world/parkWorld.js`.
- Passed locally: Python AST parsing of `tests/parktest.py` without writing bytecode; Node syntax checks of its two new multiline JavaScript probes; `git diff --check`; added-text vocabulary check.
- Passed locally: an in-memory Node probe ran the actual stake-construction block with real terrain and geometry helpers: 16 stakes on dry terrain, firm stakes inside the noisy firm contour, no slalom/ramp-run-up encroachment, 384 triangles.
- Passed locally: an isolated Node harness ran the actual `physics`/ground-sampling functions with real terrain and airboat handling data at both islands, at 10 and 31 m/s. All four cases slowed to below 15% of entry speed, retained 80 hp, triggered the sound callback, and reversed clear after two seconds of held forward throttle. Waves were flat and sound/feedback services were stubbed; this is not a browser integration test. An initial harness setup error (missing handling constant) was corrected before these runs.
- Passed locally: all 119,833 terrain height samples and kind samples match the pre-change version exactly.
- Local result: 14 checks passed; one in-memory production bundle attempt was blocked by sandbox directory-read permissions. The bundler reported access denied while scanning a parent directory and could not resolve the entry point. No dependencies installed, no network access, no generated files written. `npm run build` was not run because it writes outside the task's allowed file list, including generated output and potentially README.
- Pending on the owner's PC: build, then `python tests/parktest.py`, `python tests/smoke.py`, `python tests/savetest.py`, `python tests/lagoontest.py`, and baseline/changed `python tests/viewperf.py` on Low and High. Run the placement checks, including `debug.footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()` and `parkedCheck().bad`; all must be empty.
- Visual check at 22:00 on both tiers: approach the firm islands around (-880,472) and (-960,486) from several directions; amber caps should outline the hazard without lighting the marsh. At the outpost dock, rings and moored airboat halos should stay readable without covering the deck. Drive fast on open water and compare the wake. Browser tests, screenshots and GPU measurements were not run in this sandbox.

## Numbers
- Added geometry: 16 × (12 post + 12 cap) = **384 triangles**, plus **16 point sprites** in an existing batch. No new render meshes or light objects; static shadow batching and per-view draw calls still need measurement.
- Firm-ground contact: **0 hp damage**, velocity multiplier **0.12**. Offline reverse clearance after the hold: **5.34 / 5.27 m** at 10 m/s and **4.55 / 4.86 m** at 31 m/s, respectively, for the two islands.
- Dock ring: peak shader color **1.0 → 0.5** (peak ring contribution **0.9 → 0.45**). The original **0.85 is a radius**, not intensity; radius/height remain unchanged.
- Airboat halo sizes: port/starboard **1.90 → 0.95 m**, stern **2.20 → 1.10 m** at full night. Day values remain unchanged. Wake emission cap **1.1 → 0.5**, local wake lamp **0.9 → 0.4** at night.
- Low/High per-view calls and triangles before → after: **not measured**. The **≤ +10% per-view budget is not yet verified**; no performance pass is claimed from geometry counts alone.
- `dist/index.html` growth: **not measured** because the in-memory bundle was blocked. Existing `dist/index.html` was not modified; this does not imply zero eventual bundle growth.

## Not done / risky
- Full build, browser integration/placement checks, visual review and per-view performance remain pending on the owner's PC as specified in the task.
- The zero-damage response applies to all airboat firm-terrain groundings, day and night, while walls, docks, rocks and other craft retain collision damage. Mudbanks still allow skimming; they receive warning stakes but were not made into new solid obstacles.
- Stake caps and halved halos need real High-bloom review. No asset downloads or external assets were introduced.

## Questions for the owner / other agents
- No design decisions pending. Owner-side validation above is needed; no directory-external source changes are required.

## Review (filled by the reviewer)
- Pending.

## Dispatcher verification (claude, 2026-12-19)

Built and run on the owner's PC (RTX 3060), branch merged with main:
- parktest **49/49, twice**. One dispatcher change to Codex's new check "day airboat halos retain their original size": a clear noon still has `nightU` 0.038 (clear weather keeps 0.12 cloud), so the check now expects the halos at `size × (1 − 0.5 × night)` instead of `night < 0.01`. The game code is unchanged.
- New checks pass: 16 stakes (8 on mud, 4 + 4 on firm ground) rooted, with caps and halos; dock ring peak 0.5; night halos 0.95/0.95/1.10 m; 8 groundings with 0 damage and a sound; reversing clears the bank (5.3 m).
- lagoontest 52/52, waterfronttest 59/59, jettytest 25/25, smoke, savetest, beach and cheat pass. bridgetest: only the known line-62 timeout.
- viewperf vs main: all pass; worst calls +1.87 %, tris +0.86 % (high/street).
- Night screenshots (22:00, same framing before/after): the amber caps read as small points on the hummocks; the dock ring and airboat halos are smaller and dimmer with no bloom. The caps are small at distance, so a later tweak could make them larger.
