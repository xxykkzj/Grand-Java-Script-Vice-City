# T-026 Palisade wildlife and photography: handoff
Agent: codex · Branch: agent/codex/T-026-palisade-wildlife · Status: review

## What changed
- `src/actors/palisadeFauna.js`: P2 pivot rigs, seven species batches (including the reused dolphin rig), static mast nest, proximity escape, tortoise retraction, dusk swallows, compact nearby instance uploads and district culling. No damage targets, health or collision registration.
- `src/game/palisadeAlbum.js`: 12 chapter pages, six photo locations, four position-gated vista subjects and a chapter completion prize.
- `src/game/park.js`: combines chapter pages in the existing camera/album, exposes Palisade touch controls and hints, separates chapter matching and rewards. Sawgrass completion still requires only its original pages. Existing extensible park.album and badges store progress; no schema edit.
- `src/main.js`: imports and creates game.palisadeFauna immediately before createPark.
- `src/app/loop.js`: updates game.palisadeFauna after Sawgrass fauna.
- `src/app/debug.js`: debug.palisadeFauna() state hook; __neon.palisadeFauna also exposes seek(species, cycleSeconds), animals and meshes.
- `src/ui/bigmap.js`: six selectable photo spots in the sights category, with a small drawn camera glyph and camera/album instructions.
- `tests/palisadefauna.py`: browser checks for spawn/escape, real beam fire without forced targeting, all twelve snaps through park.debug, repeat rewards, chapter badge and reload persistence.
- `docs/guide/districts.md`: shortened chapter description alongside the district guide; README remains unchanged.
- `src/i18n/strings.en.json`: regenerated translator index.
- `src/i18n/zh.js`: chapter UI, photo spots, page titles/hints/notes and rendered subject/action/place names.
- Round 2 file scope explicitly authorized by the owner; BOARD.md is dispatcher-owned and was not edited in this round.

## How to check
- `npm run build`, then `python tests/palisadefauna.py` using the browser setup in tests/common.py.
- Run smoke, savetest, parktest, palisadetest and viewperf on Low and High; run all five placement checks.
- Open the map and inspect all six camera icons; walk into the north, Sunset Bluff and South Summit decks. Use B / touch CAMERA, zoom, Space / SNAP, L / ALBUM.
- Inspect the observatory balcony, terrace wall escape and garden cloud visually. The balcony photo anchor follows the model anchor at (701.8, 33.2, -40).
- Local verification: seven node --check commands passed; Python AST parse passed; direct Node module import passed; 16 deterministic behaviour/catalog checks passed (seven proximity escapes, district culling, seven natural actions, catalog uniqueness/counts). git diff --check passed.
- Build attempted, but esbuild could not read the parent directory under the sandbox. Request to run the same offline build outside the sandbox failed approval. No dependency installation or network access attempted. Browser tests were not run against the stale dist file.

## Numbers
- Per-instance triangles: osprey 552, falcon 480, iguana 636, tortoise 476, monarch 252, swallow 216, dolphin 308. Nest 384.
- Maximum geometry submitted if every instance is visible: 12,444 triangles across eight calls including the nest. Small species have a 65 m range, others 220 m, nest 180 m; dusk gates swallows; hidden district submits none. These are structural ceilings, not measured per-view deltas.
- Dispatcher viewperf versus main after round 2: 28/28 passed, calls +0.00%, triangles <= +0.01%. Round 3 changes only tests/documentation, so it adds no rendering cost.
- Dispatcher round 1 build: 3107.3 KB (successful). Round 2 bundle size/growth is unmeasured because the local build cannot read the parent directory in this sandbox.

## Not done / risky
- Dispatcher verified the round 2 build, regression suites, Chinese UI, pop-in and performance (see round 3 record below). The corrected round 3 browser test still needs a host rerun; visual on-foot checks below remain separate.
- Observatory balcony is a model anchor at y=33.2; its stairs/walkable deck reachability needs an on-foot check. If the existing model steps do not support it, the world/surface owner must add the walking surface; palisadeWorld.js is explicitly excluded from this task.
- The iguana escape lowers it beside the existing terrace wall. Bush cover at those exact spots needs visual confirmation; no new vegetation was added in the world owner's files.
- Browser fauna safety checks cover normal beam targeting and proximity response, not every vehicle or explosive scenario. No fauna enter any damage target collection.
- Vistas use the existing camera framing and solid occlusion heuristic; check terrain and skyline composition in the real renderer.
- No commits, pushes, pull requests, publication or delegation performed. Excluded world, vehicle and stunt files untouched.

## Questions for the owner / other agents
- Owner: run the offline build and listed browser/performance checks on the host; report any placement or balcony access issue before accepting.

## Round 2: camera matrices, Chinese copy and guide placement
- Dispatcher baseline (owner PC): build OK, 3107.3 KB; smoke 23/23, savetest 25/25, parktest 40/40, palisadetest 33/33; all 21 species spawn/escape/safety assertions passed. Palisade suite: 23/44 passed, 21/44 failed; i18ntest failed on the English album header.
- `frame()` now calls `camera.updateMatrixWorld()` before projection. An aim followed by a snap no longer depends on the renderer having run. Existing paused-loop browser fixtures remain the regression test and were not changed to update matrices themselves.
- All four vista fixtures are at their photo spot's x/z, and the camera eye is spot.y + 1.58 (0.02 m from the required centre); no fixture edits needed.
- Extraction: 2372 keys / 125 patterns. All 2372 keys have Chinese entries. The helper-based page definitions are not extracted, so all 12 titles (including upper-case toast variants), hints and notes were translated explicitly too. The existing Chinese catalog retains the Palisade name; its terminology is preserved consistently.
- Local checks: 16/16 production frame projection and vista-location checks passed using Three.js and actual fauna states with a paused-render equivalent; 48/48 chapter text checks passed; 2372/2372 catalog keys covered; node --check passed for both changed JS files. Projection checks used empty solids and do not replace browser occlusion/reward/save tests.
- Local build attempt still fails on esbuild parent-directory access. The same offline build escalation request failed approval. No browser suite was run against an old bundle, no packages installed and no network accessed.
- Pending host validation: rebuild, rerun palisadefauna.py (44 checks) and i18ntest.py (desktop/touch), then viewperf as already required. No BOARD.md or README edits, commits, pushes, publication, or delegation in round 2.

## Round 3: the falcon needs time for the lens to zoom
- Dispatcher baseline after merging main: palisadefauna 40/44 (only stoop page/reward and dependent chapter completion/reload failed); i18ntest passes with 2372/2372 coverage; smoke 23/23, savetest 25/25, parktest 40/40, palisadetest 33/33, popin passed; viewperf 28/28 with calls +0.00% and triangles <= +0.01% versus main.
- Root cause is the apparent-size gate, not projection or solid occlusion. `debug.zoom(8)` sets only the scope target. `camUpdate` clamps handheld zoom to 12 degrees, then damps camera.fov from the default 62 degrees. `debug.aim` advances only 1/30 second, and the test pauses subsequent rendering/camera updates.
- Reproduced from the unchanged north deck fixture at (522, 14, -108), with real production camUpdate/frame functions, makeLayout solids and the Palisade solid:true model colliders transformed as in buildPalisade: projected x/y approximately (0, 0), distance 52.9399 m, actual FOV 47.8266 degrees, apparent size 0.031950 (< 0.045), segBlocked false. The north approach barrier and deck rails are props, not entries in the frame function's L.solids query.
- `tests/palisadefauna.py`: requests the real handheld minimum (12 degrees, equivalent to the previous clamped 8) and advances 30 production camUpdate steps of 1/30 second before the stoop snap. The fauna clock stays paused; no fabricated tags, page grants, camera-matrix overrides or direct FOV writes are used in the browser test. Added a check that zoom has settled and the actual frame recognizes pal_stoop. Suite now has 45 checks.
- After those steps: FOV 12.001627 degrees, apparent size 0.134772, frame page pal_stoop. This models waiting one second for the zoom in normal play. No animal model/path, game camera behaviour, photo gate, map, world, translations or other page fixture changed.
- Local validation: 14/14 offline checks passed (failure diagnosis, settled zoom, and all 12 production frame page recognitions with layout/Palisade solids); Python AST syntax passed; git diff --check passed. This harness uses real Three.js camera math and behaviour, not a browser renderer; browser rewards/badge/reload remain for the host suite.
- No build needed for this test/documentation-only round. No fresh browser run, dependency installation, network access, BOARD.md edits, commits, pushes, publication or delegation. Current bundle growth: zero; rendering calls and triangles: unchanged.

## Review (filled by the reviewer)
- Pending round 3 palisadefauna.py host rerun (45 checks).

## Dispatcher verification (claude, 2026-12-19)

Codex's sandbox can't build or run a browser, so every round was tested on the owner's PC:
- Round 1: species checks 21/21, album pages 1/12. Diagnosed by capturing `hud.toast` in the test's setup: `frame()` projected with stale camera matrices while the loop was paused.
- Round 2 (codex): `camera.updateMatrixWorld()` in `frame()`, Chinese for the new strings, the README note moved to `docs/guide/districts.md`. Result: 40/44, only the falcon stoop left. viewperf vs main 28/28 (calls +0.00 %, tris ≤ +0.01 %).
- Round 3 (codex): the test now lets the camera zoom settle before the falcon shot (the zoom eases in, and it never converged while paused).
- Final, merged with main (T-045 and A9 in; `strings.en.json` regenerated, 2373 keys): **palisadefauna 45/45**, i18ntest pass, smoke 23/23, savetest 25/25, parktest 40/40, palisadetest 34/34, lanterntest 33/33, propstest 34/34.
