# T-029 Vault and climb: handoff (round 3)
Agent: codex · Branch: agent/codex/T-029-vault-climb · Status: review

## Round 3: probe cost after merging main

Dispatcher-provided history: before the merge, Node 43/43, browser 61/61, all existing suites and viewperf 28/28 passed. After merging T-028 and the span median curb, only the unchanged 0.1 ms probe check failed: 0.2509 ms and 0.2125 ms in two browser runs; propstest 34/34 and smoke 22/22 still passed. These are reported results, not runs performed in this sandbox.

Changes in this round (the sections below retain the original round-1 record):
- `src/player/vault.js`: `createQuery` supports incremental insertion; new `createWorldQuery` indexes appended props/solids/surfaces once and maintains a separate grid for moving furniture. Nearby queries no longer scan all loose bodies or concatenate all post-startup colliders. Live off flags remain effective. Removing/replacing a fixture's tail collider rebuilds the index so no ghost wall survives restoration. Pure `probe()` and its geometric acceptance rules are unchanged.
- `src/player/swim.js`: use the complete spatial adapter and refresh it at the existing movement/sleep entry points. The public props grid only supports collision with mutation, not a read-only candidate query, so it cannot be reused directly. With no awake furniture on consecutive updates, maintenance checks array lengths/tail references and skips the body scan. While furniture is awake, its index maintenance still scans bodies outside `probe()`; this cost must be included in the dispatcher’s frame-performance review.
- `src/player/vault.js`: keep the ten-frame hint cadence, but reuse the last result at an unchanged position/facing unless Space is down. Initial/reset hints still probe, including a stationary swimmer; movement/turning and actual jump attempts obtain fresh results. Static hints can remain cached when a hazard moves nearby; the actual jump and landing checks remain fresh.
- `tests/vaulttest.py`: preserve all existing cases and the browser **0.1 ms** assertion verbatim. Four added Node checks cover 5,000 distant props plus 5,000 distant bodies (zero reads during 100 repeated probes and idle refreshes), late additions/live off flags/tail replacement/removal, moving furniture relocation/reset, and idle/moving/Space hint scheduling.
- `docs/collab/handoffs/T-029-vault-climb.md`: this update. No other files changed in this round. No commit, push, merge request, publication, build, browser launch, dependency installation or delegation.

Local round-3 validation: **47/47 Node checks passed; 2/2 changed JS files passed `node --check`; 1/1 Python compilation passed; diff whitespace check passed**. Latest single-obstacle synthetic probe mean: **0.0106 ms**; this is not the merged-world browser measurement.

Commands run:

```powershell
node --check src/player/vault.js
node --check src/player/swim.js
python -m py_compile tests/vaulttest.py
python tests/vaulttest.py --node
git -c safe.directory=C:/Users/biand/Documents/gjsvc-T-029 diff --check
```

Dispatcher rerun: `npm run build`, `python tests/vaulttest.py`, `python tests/propstest.py`, `python tests/smoke.py`, then the existing regression/viewperf commands below against the merged-main baseline. Do not relax the 0.1 ms test. New real-world timing, browser totals and regression results: **see "Dispatcher verification" below**. New Low/High calls/triangles before → after: **see "Dispatcher verification" below**; expected delta **0** (no geometry changes), each view must remain within +10%. Bundle byte growth: **see "Dispatcher verification" below**; `dist/` was not touched here. The remaining uncertainty is the real-browser budget and behaviour after this optimisation, not the previously reported pre-merge results.

## What changed
- `src/player/vault.js:122`: pure `probe(P, L)`, exact box/circle facing rays, height/depth/drop limits, standable tops, body/head clearance, bounds and sealed-area checks, traffic/pedestrian landing rejection. `positionAt` at line 81 supplies a raised transfer path; `landingClear` rechecks moving hazards during the move. No renderer or dependency installation is needed to import this module in Node.
- `src/player/vault.js:180`: static spatial query plus live off flags; `looseObstacles` at line 200 includes the boulevard's actual loose benches, which are not in `props.cols`. Moving furniture blocks landing but cannot be climbed. `createTraversal` at line 212 owns 0.45 s vaults / 0.7 s mantles, transient support, busy state, hold/release handling, quiet landing footsteps and cancellation. Slow, upright accessible boat decks can be mantled, then handed to the existing boat deck driver.
- `src/player/player.js:230`: try traversal before the ordinary jump / pier-leap branch. Retain landed prop/coping support without changing surfaces or saves. The **courier pose file touched is `src/player/player.js:323`**, using existing arm/leg pivots for hand plant and reach/pull; `actors/blocky.js` is untouched. The existing damped follow camera follows the eased position path.
- `src/player/swim.js:27`: read-only adapter for legacy old-town/key walls and actual T-005 placed bay bounds, pier decks, boardwalk footprints, land/water/roads and live vehicles/furniture. `createSwim` wires the controller. `sleep` at line 252 advances traversal while the existing loop suspends ordinary movement under `BUSY.CLIMB`; the swim jump hook is at line 291. Existing ladder interaction remains separate.
- `src/game/playerState.js:21`: add `BUSY.CLIMB`; no save fields or schema change.
- `src/app/hints.js:9`: refresh probe hint every tenth eligible hint frame; show `SPACE · VAULT` / `SPACE · CLIMB UP`, including near a vehicle.
- `src/ui/touch.js:151`: use the same context label on the Space button; swim touch/hints are labelled in `swim.js`.
- `tests/vaulttest.py:13`: dependency-free Node checks of the production probe/controller, synthetic solids/props, loose bench dimensions and boat deck coordinates. Browser suite at line 175 uses `smoke.run` / `common.boot`, real world furniture/walls and production movement branches; Space keyboard and pointer input are exercised separately.
- `docs/collab/handoffs/T-029-vault-climb.md`: this round-1 report and round-2 commands.

The board already claims these files. The explicit task restrictions override the usual board/README edits and commit workflow: no additional files, commits, pushes, review requests or publishing were made; `dist/` was not touched. No assistants were delegated work. `EVENTS_ON` and save code are unchanged.

## How to check

### Done-when coverage

| Requirement | Coverage in `tests/vaulttest.py` |
| --- | --- |
| Boulevard bench, hairpin-style barrier, return vault | Node box/circle and actual loose-bench dimensions; browser locates a real boulevard bench and runs a hairpin fixture through player input. Node also reverses the same bench vault. |
| Old-town seawall rail into sea and back | Node legacy and kit four-stage round trips; browser swim-to-coping, rail-vault inland, inner-coping mantle and rail-vault seaward at every shore listed below. |
| Swim-out at I-002 locations | Old-town north `(-3,-151.3)`, key north `(-773,-151.3)`, old-town east `(301.3,-60)`, key west `(-1081.3,0)`, old-town kit `(301.3,19)`, key kit `(-478.7,79)`. Each checks dry stable landing, collision clearance, return to water and unchanged health. |
| Container and low roof mantle | Node surface/solid fixtures; browser fixtures use real player movement, temporary solids and support persistence after animation. |
| Reject 1.6 m thin wall, 2.6 m ledge, 5 m ground drop, busy road | Node plus browser movement fixtures; rejected probes leave the normal jump path available. A 1.6 m **broad** wall is a valid mantle, so the refusal test uses a thin wall with no standable top. |
| Never end in a collider | Every browser landing checks props, solids, loose furniture and vehicle circles. Node tests blocked destination, overhead/side obstruction, late traffic arrival, minimum surface depth and bounds. |
| Arched span barriers / sealed areas | Browser checks both crown barriers, Starlight Pier, busy values and indoors; Node checks sealed-area gate. The trestle and Solstice Terrace stay sealed as well. |
| Feel and controls | Production rig pose plus existing camera damping and `audio.step(0.45)`; browser asserts busy ownership, physical Space and touch pointer starts, hint/label, stable completion and no health loss. Visual/audio review remains required. |
| Determinism / scheduling / CPU | Node input snapshot equality and repeat result equality; browser checks `surf.last` is unchanged and measures production world probe mean against 0.1 ms. Hint evaluation is every tenth frame; input evaluation happens only for jump attempts. |
| Placement / regressions / render budget | Browser suite includes all five placement checks. Existing suites and Low/High viewperf are round-2 work below. |

### Round 1: commands run locally

```powershell
node --check src/player/vault.js
node --check src/player/player.js
node --check src/player/swim.js
node --check src/game/playerState.js
node --check src/app/hints.js
node --check src/ui/touch.js
python -m py_compile tests/vaulttest.py
python tests/vaulttest.py --node
git -c safe.directory=C:/Users/biand/Documents/gjsvc-T-029 diff --check
```

The per-command `safe.directory` override is read-only and does not edit global Git configuration. No npm install, build, network access or browser launch was attempted in round 1.

### Round 2: exact commands for the dispatcher

Run from this project directory with the existing local dependencies and browser available. If dependencies are missing, report/install them in the separately authorised validation environment; round 1 did not install anything.

```powershell
npm run build
python tests/vaulttest.py --node
python tests/vaulttest.py
python tests/smoke.py
python tests/beach.py
python tests/bridgetest.py
python tests/parktest.py
python tests/cheat.py
python tests/savetest.py
python tests/waterfronttest.py
```

Set `CHROME` to the installed browser executable when needed; `common.py` supplies SwiftShader arguments. Run the remaining executable checks in `tests/` as required by AGENTS.md, without treating any failure as expected. This checkout has no separate boat regression script; review boat mantling in the browser as well as the Node fixture.

For viewperf, provide a build of the same base revision at `tests/t029-before.html` **before** building this feature (or use an already saved equivalent base HTML). This round did not produce a baseline. Keep both runs on the same machine:

```powershell
python tests/viewperf.py --html tests/t029-before.html --out tests/t029-perf-before.json
python tests/viewperf.py --baseline tests/t029-perf-before.json --out tests/t029-perf-after.json
```

Measure and record `dist/index.html` bytes before/after the feature build. The integrator alone decides whether to commit a rebuilt bundle; this handoff does not request a commit or publish.

## Numbers
- Round-1 Node checks: **43 passed, 0 failed**.
- JavaScript syntax: **6 passed, 0 failed**. Python compilation: **1 passed, 0 failed**. Diff whitespace check: passed.
- Synthetic indexed single-obstacle probe: **0.0047 ms mean** in the latest local 10,000-query run after warmup. Earlier runs ranged 0.0082–0.0187 ms. This is not the real-world CPU measurement; the browser suite records that separately.
- New render geometry/materials/meshes: **none**. Expected calls/triangles delta: **0**. Measured per-view Low/High calls and triangles before → after: **see "Dispatcher verification" below**; gate each at +10% or less, with no increase expected.
- Build, browser test totals, existing regression results, production probe timing, placement results and page errors: **see "Dispatcher verification" below**.
- `dist/index.html` byte growth: **see "Dispatcher verification" below**. Bundle was not built or modified here.

## Not done / risky
- Round 1 is implementation and static validation only. No claim that the game build, browser suite, full regression set or viewperf passes yet. No dependencies were installed and no online verification was performed.
- Seawalls are deliberately two steps: mantle onto the outer/inner coping, release Space, then vault the central rail. Legacy coping is 0.99 m, so the shore-only mantle minimum is 0.98 m to absorb that model dimension. Ordinary ledges keep 1.0–2.3 m and ordinary vaults keep 0.5–1.3 m / 1.2 m depth.
- The treading model origin is `FLOAT_Y = -1.74`, while the waterline is -0.6. Swim reach adds the existing 1.14 m posture offset for the upper reach test, animating from the real model position. Without this, the existing 0.99/1.0 m coping is unreachable. This interpretation needs visual acceptance; it does not extend dry-land reach. The key kit's 6 cm overhang past the existing swimmer exclusion margin is permitted only during the initial vertical lift, with all other obstruction checks active.
- The ordinary facing ray goes to 1.2 m; very close existing contacts are allowed for coping/loose benches, whose physical collision circles differ from their model box. The final pose/hand contact and camera feel still need browser review.
- The legacy wall dimensions are mirrored in the adapter because those walls have no prop colliders or surfaces. T-005 bay positions/top bounds come from `L.waterfront`. Future wall geometry changes must update this adapter too. Kit joints, corners and nearby lamps/rocks deserve a visual pass; those visible details are not all physical colliders today.
- Boat mantles currently allow accessible stationary/slightly drifting decks only (speed ≤0.4 m/s, small roll/pitch/yaw rate); AI craft and unclaimed rentals are excluded. Moving/tilted craft keep their existing ladder interaction. Only Node boat fixtures were run; production boat geometry and the handoff to deck coordinates need browser verification.
- The primary pose file is `src/player/player.js`; there is no `actors/blocky.js` edit. Animation adds no fall-damage call and does not move/hurt pedestrians or animals. Existing unrelated damage rules were not changed.
- New upper-case labels have not been added to Chinese strings/README because those files are outside this task's allowed set. Translation/docs follow-up belongs to the lead's normal integration work.

### Newly reachable places the lead may want to seal
- Both sides of the old-town and Solano Key seawall copings, including north walls, key west/south wall runs, T-005 bays and the quay either side of its existing openings. Copings can be walked along until a wall segment ends; geometry-only lamps and riprap need review.
- Any existing box/circle prop with a sufficiently broad 1.0–2.3 m top: dumpsters, containers, planters and low walls; low roofs or a sequence of successive low ledges may give access beyond the original street route.
- The far side of ordinary low fences, benches, hairpin-style barriers and low overpass rails where the landing/drop limits allow it. Check fenced yards, roof service areas and stunt approaches for unintended shortcuts.
- Unsealed pier deck edges, reachable boardwalk edges where rails leave a clear route, and accessible low boat decks/platforms. Existing ladders remain available.
- Kept sealed: Starlight Pier, the arched causeway span, the Sawgrass trestle, Solstice Terrace, venue interiors, cutscenes/other busy states and seated/dancing states. No intentional opening was added to these.

## Questions for the owner / other agents
- No approval is blocking this delivery. Round 2 needs the dispatcher to run the commands above, fill measured results, and return failures for the planned resume.
- Lead visual/design review: accept the two-step coping/rail interaction and the swim posture reach interpretation, and decide whether any newly reachable areas above should be explicitly sealed.

## Review (filled by the reviewer)
- Reviewer: claude (dispatcher), with a Haiku subagent for round 2.
- Findings and round-2 results: **see "Dispatcher verification" below**.

## Dispatcher verification (claude, 2026-12-16)

- Round 2 (Haiku subagent, branch before merging main, baseline = merge-base c30d35c): build OK, dist +10.6 KB; vaulttest 43/43 node + 61/61 browser; smoke 22/22, beach 35/35, parktest 35/35, cheat 24/24, savetest 25/25, waterfronttest 59/59, propstest 17/17, backrowtest 28/28; viewperf 28 PASS / 0 FAIL, worst calls +1.23 % (high/quiet), worst tris +0.25 % (high/rain). bridgetest fails identically on the baseline (main issue, logged).
- After merging origin/main (T-028 props): the old probe measured 0.21–0.25 ms (budget 0.1 ms). Round 3 (spatial index) fixed it.
- Round 3 on the merged branch: smoke 22/22, beach 35/35, waterfronttest 59/59, propstest 34/34, savetest 25/25, backrowtest 28/28, parktest 34/35 (only the known-flaky airboat sound check). vaulttest 61/61 three times in a row with the PC idle (CPU 6–28 %): probe mean 0.0251, 0.0226, 0.0224 ms. Under 90–100 % CPU from other agents' builds it read 0.13–0.20 ms, so the timing check is load-sensitive on SwiftShader.
- No geometry added in round 3, so the round-2 viewperf stands. No banned words.
