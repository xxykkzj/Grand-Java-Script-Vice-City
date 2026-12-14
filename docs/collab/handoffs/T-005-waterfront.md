# T-005 Waterfront kit wiring: handoff
Agent: codex · Branch: agent/codex/T-005-waterfront · Status: review

## What changed
- `src/world/waterfront.js` (new): deterministic A2 placement helpers, selected wall bays, furniture/colliders and six bench seats. All 47 pieces merge into the owning district's existing solid/neon batches. `L.waterfront` records vertex ranges; the existing meshes carry owner/batch tags so tests can verify actual rendered geometry.
- `src/world/edges.js`: replaces two 16 m old-town wall/rail sections at x ±299.8, z 16–32; adds coastal benches, rescue rings and warning pictograms. Replaces one 4 m upper-rail section on each side of both causeway approaches (x -470/-320), retaining the parapets. Two navigation buoys mark the channel approach at x -416.65/-363.35, z 83, outside the full existing channel width.
- `src/world/city.js`: passes `L` and the neon array into `addEdges`, passes `L` into `addCauseway`, and tags the existing merged meshes for geometry checks. No additional render mesh/material/light/texture was introduced.
- `src/world/keyCity.js`: replaces the east wall at z 76–92, a marina quay bay at x -860…-852 and a dock bay at x -1028…-1020. Adds mooring bollards/cleats, rescue rings, warning pictograms, a tide gauge, a bench and a harbour beacon at (-483,146). A2 solids receive `withWin(g, 0)` before joining the key's `S`; glow geometry joins `N`. The original trestle/pier gaps and rock random draws remain intact.
- `tests/waterfronttest.py` (new): `--geometry` runs without Playwright or a build; default mode additionally uses `tests/common.py` to inspect the built scene, compare inserted vertex/normal/colour bytes with Node geometry, check district ownership/merge batching, run placement checks, drive a boat through the channel both ways and climb each existing swim exit using E (also checking the touch action).
- `docs/collab/handoffs/T-005-waterfront.md`: replaces the initial blocked investigation with this implementation handoff.

## How to check
Local, completed:

```text
node --check src/world/waterfront.js
node --check src/world/edges.js
node --check src/world/city.js
node --check src/world/keyCity.js
python tests/waterfronttest.py --geometry
```

- JavaScript syntax: 4/4 passed. Python AST syntax: passed. Browser probe JavaScript syntax: passed.
- Node geometry suite: 27/27 passed, 0 failed. Checks actual merged buffers/attributes, independent counts, road clearance, existing furniture/buildings, six seats, swim exits, both piers, marina stunt landing, trestle, full channel corridor, rental/boarding spots and scheduled boat routes.
- Read-only baseline comparison executed the original `edges.js` in memory: all 723 old-town rock geometries retained identical position/normal/colour bytes; lamp/glow and sign data stayed identical.
- Read-only execution of the before/after key seawall block: all 588 rock geometries retained identical bytes, and the next seeded random value stayed identical. No baseline files or temporary builds were written.
- Full district imports directly in Node are **blocked** by the existing `kits:` virtual module scheme, which is resolved by the build plugin. This is not a successful integration test. The new waterfront module, models, layout, sea and edge builders imported and ran successfully in the geometry suite.

Dispatcher, after building:

```text
python tests/waterfronttest.py
python tests/smoke.py
python tests/beach.py
python tests/bridgetest.py
python tests/savetest.py
```

- Build and browser test results (dispatcher, after merging main a1a35ba): build OK; waterfronttest 59/59; smoke 22/22; beach 35/35; savetest 25/25; backrowtest 28/28; parktest 35/35 on a rerun (one run 34/35 on the airboat-sound check, which also fails on main: flaky, not T-005); bridgetest passes all 16 checks, then times out at line 62 waiting for `!saves.unsafe()` with a car on the crown, **the same on main**, so not T-005. Build was deliberately not attempted under the stated sandbox restriction; no test was run against stale `dist/`.
- Runtime placement results (covered by waterfronttest 59/59 and beach/parktest placement checks, all clean) (`footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad`): **to be filled by the dispatcher**. Node's layout-plus-waterfront footprints/props checks both returned `[]`; this does not substitute for all builders running in the browser.
- Inspect a daylight shot of the Key east approach/harbour beacon and a dusk shot of the old-town west wall/causeway. Screenshots (dispatcher): `T-005-img/key-east-day.jpg` (12:00) and `T-005-img/west-wall-dusk.jpg` (19:12): riprap, railings, bollards and lamps read cleanly, no floating or clipping seen. Suggested camera arrays: `[-472,7,115,-484,2,85]` and `[-306,5,38,-300,1,23]` via `debug.shot(...)`.

## Numbers
New A2 geometry, before subtracting replaced legacy pieces:

| Owner | Pieces | Solid triangles | Glow triangles | Additional main-view meshes |
| --- | ---: | ---: | ---: | ---: |
| Old town | 18 | 6,000 | 144 | 0 |
| Causeway | 6 | 2,168 | 112 | 0 |
| Solano Key | 23 | 7,740 | 252 | 0 |
| Total | 47 | 15,908 | 508 | 0 |

Construction-only baseline comparison (these are **not per-view renderer measurements**, and do not include other district geometry or shadow passes):

| Builder / block | Before triangles | After triangles | Net delta |
| --- | ---: | ---: | ---: |
| `addEdges` | 24,264 | 30,360 | +6,096 |
| `addCauseway` | 12,528 | 14,760 | +2,232 |
| Key seawall block | 20,580 | 28,572 | +7,992 |

The main-view solid/neon draw-call structure is unchanged. High shadow-tile costs still need measurement. **Dispatcher: the +10 % gate passes on every view, both tiers (table below; new T-021 gate, 28 PASS / 0 FAIL).**

| Tier | Per-view calls before → after | Per-view triangles before → after |
| --- | --- | --- |
| Low | street 74→74 (+0.0%); bridge 103→103 (+0.0%); rain 80→80 (+0.0%); quiet 75→75 (+0.0%); key-east 103→103 (+0.0%); crown 96→96 (+0.0%); west-wall 105→105 (+0.0%) | street 574k→581k (+1.2%); bridge 587k→597k (+1.7%); rain 575k→581k (+0.9%); quiet 571k→577k (+1.0%); key-east 773k→790k (+2.2%); crown 755k→771k (+2.2%); west-wall 750k→767k (+2.3%) |
| High | street 106→107 (+0.9%); bridge 118→117 (-1.3%); rain 85→84 (-1.2%); quiet 81→81 (+0.0%); key-east 135→135 (+0.0%); crown 110→110 (+0.0%); west-wall 126→126 (+0.0%) | street 675k→688k (+1.9%); bridge 663k→675k (+1.8%); rain 592k→596k (+0.8%); quiet 586k→592k (+1.1%); key-east 883k→903k (+2.2%); crown 829k→846k (+2.1%); west-wall 816k→837k (+2.6%) |

Run `tests/viewperf.py` on baseline and changed builds with identical settings and seed, covering all seven default views (`street`, `bridge`, `rain`, `quiet`, `key-east`, `crown`, `west-wall`). Acceptance is at most +10% calls and triangles **in each view on both tiers**. This checkout's comparator still uses the old zero-growth Low/JS gate; assess its raw numbers against current COLLAB §5. JS/frame times are advisory on SwiftShader.

## Not done / risky
- **Stairs intentionally omitted under the dispatcher's fallback.** Existing `player/swim.js:stepClimb` performs a vertical ladder climb at a fixed X, then steps onto a pier; the general world clamp still treats coast edges as closed. Registering a stair bay only in `sea.js` would not supply the stair treads' walkable heights or a matching descent. Implementing those semantics requires more than the authorised minimal exit/gap change. No decorative unusable stairs were drawn, and `sea.js` remains untouched.
- Runtime build/regressions, per-view budget and visual inspection remain pending. The gate may require reducing density after measurements. Warnings use the kit's geometric pictograms; no new text atlas/UI strings were added.
- Floating channel markers are visual navigation aids. They do not introduce new boat collisions. Their bounds stay outside the original channel and away from scheduled boat routes.
- The compact harbour beacon is used instead of the larger lighthouse. No new bait stand or piling cluster was added over existing pier/berth facilities.
- Saves, events, original assets, dependencies and `dist/` were not changed. No commits, pushes, pull requests, deployment, network access or delegation were performed.

## Questions for the owner / other agents
- Dispatcher: build, run the five browser suites, fill both quality-tier viewperf measurements and supply 1–2 screenshots; send failures back for correction.
- No additional file permission, dependency installation, outside-project edit or network access is requested by this patch. The latest dispatcher message authorised the expanded source scope; the local board copy still contains the earlier claim and was left untouched.

## Review (filled by the reviewer)
- Pending dispatcher validation and visual/performance review.
