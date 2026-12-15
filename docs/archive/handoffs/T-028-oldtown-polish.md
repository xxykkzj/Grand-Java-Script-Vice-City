# T-028 Old town polish: handoff
Agent: codex · Branch: agent/codex/T-028-oldtown-polish · Status: review

## What changed
- `src/world/details.js`: east-third boulevard, shopfront and promenade candidates, independent seed 28001, asymmetric meter positions and marking of final adjusted prop coordinates.
- `src/world/streetscape.js`: frontage and lot dressing, existing lamp instances, connected utility wires, transformer variants, shape clearance and wall offsets shared with the Key, relocated rails, meter variation and smaller crosswalk sprites.
- `tests/propstest.py`: coverage, maximum frontage gap, model-shape clearance, lot lamps/dressing/light-map samples, rail locations, pole-span anchors/sag/spacing and crosswalk sprite size checks.
- `docs/collab/handoffs/T-028-oldtown-polish.md`: this handoff. No files outside the four-file claim changed; no build, dependency installation, commits, pushes or publishing.

### Findings, in I-001 order
1. **East third** — `src/world/details.js:417` adds four meter candidates, mailbox, hydrant, payphone, VHS box and promenade cart through the existing placement helper; `src/world/streetscape.js:727` adds back-avenue coverage. Independent seeds 28001/28002 leave the existing RNG streams alone. Tests require at least nine east-third props and coverage of all four street bands. Actual accepted counts and visual review: filled in under "Dispatcher verification" below.
2. **Back Avenue 2 frontage** — `src/world/streetscape.js:732` adds mixed kerb furniture, diner mailbox/payphone and bodega VHS box. Tests require six props across x -136..117, no gap over 65 m, and diner furniture. Rejected candidates are skipped rather than forced through obstacles; counts remain filled in under "Dispatcher verification" below.
3. **Open lots** — `src/world/streetscape.js:742` appends a registered lamp per open lot, facing inward, using the existing city lamp instances, glow sprites and lamp map on both quality tiers. Glowing dressing is attempted for park, garden, vacant, court and both parking forecourts. Court/vacant candidates sit inside their lots; parking carts stay ahead of painted bays and beside the driving aisle. Tests check each lot's lamp collider/index, glow index, nearby glowing prop and light-map contribution. Night appearance and actual accepted locations: filled in under "Dispatcher verification" below.
4. **Utility poles** — `src/world/streetscape.js:345` joins accepted same-street pole tops with six thin boxes and 0.9 m sag (72 triangles/span), merged into the owning district's solid batch, including the Key wrapper. `src/world/streetscape.js:383` selects alternating existing transformer/bare variants using model-local seeds and removes the model's short wire stubs. Old-town pole candidates have varied spacing. Tests check connected endpoints, sag, minimum height, chain counts and varied spacing. The isolated dock pole is a terminal with no dangling stub; no cross-building span is added.
5. **Wall/fence contact** — `src/world/streetscape.js:327` checks model bounds against solids, colliders, loose furniture, doors, venue rings, ramps, parking and available waterfront metadata. Wall clearance is 0.25 m beyond the plinth allowance (0.25 m old town / 0.30 m Key). Ice/VHS/cabinet candidates may move outward in 0.1 m steps, up to 1.2 m; geometry, collider, glow and record share the adjusted location. This handles the Key ice chests without editing `keyscape.js`. `tests/propstest.py:55` checks every recorded prop against walls/plinths/fences, other colliders, loose objects and prop pairs. Poles use their ground footprint for this test so overhead arms are not treated as ground obstructions. Exact runtime clearances: filled in under "Dispatcher verification" below.
6. **Skate rails** — `src/world/streetscape.js:712` removes garden/vacant-lot candidates and attempts rails at the court and diner frontage. Promenade candidates remain. Tests require the court/diner rails, two promenade rails and no garden/vacant rail. Skating approach and appearance: filled in under "Dispatcher verification" below.
7. **Repetition** — `src/world/details.js:386` and `src/world/streetscape.js:676` use asymmetric old-town meter candidates; the shared placement helper applies bounded, checked tangential offsets to Key meters. New frontage furniture mixes meters, mailboxes and hydrants. Pole spacing/transformer alternation also reduce repetition. Pole-spacing and all placement checks cover validity; meter rhythm needs dispatcher visual inspection.
8. **Crosswalk glow** — `src/world/streetscape.js:318` changes the shared sprite size from 2.0 to 1.4 for both districts. `tests/propstest.py:205` checks actual glow-buffer sizes. The interrupted crosswalk test patch was confirmed complete. Night balance: filled in under "Dispatcher verification" below.

## How to check
Local checks completed (4 passed / 0 failed):
- `node --check src/world/details.js`
- `node --check src/world/streetscape.js`
- `python -m py_compile tests/propstest.py`
- `git diff --check`

Dispatcher checks, not run here under the task's explicit no-build/no-browser constraint:
1. Build with `npm run build` using installed dependencies.
2. Run `python tests/propstest.py`, `smoke.py`, `beach.py`, `cheat.py`, `savetest.py`, `parktest.py`, `backrowtest.py` and `waterfronttest.py`; investigate all failures. Run the five standard placement probes, including `footprints().bad` and `parkedCheck().bad`.
3. Capture `viewperf.py` before/after with identical seed, camera set, warmup and frames, on Low and High. Include the existing key-east/crown/west-wall gates and the affected back-row/lot views. Check noon and night on both tiers and inspect the eight findings at the I-001 coordinates.
4. Record final prop/lamps/span counts, page errors, output size and performance below. Do not treat syntax checks as runtime verification.

## Numbers
- Local validation: 4 passed / 0 failed; no runtime assertions executed.
- Build: **filled in under "Dispatcher verification" below**.
- Feature/regression tests and placement probes: **filled in under "Dispatcher verification" below**.
- Low/High draw calls and triangles before → after, per view: **filled in under "Dispatcher verification" below**. Required gate: at most +10% each; cumulative headroom from T-005/T-023 must also be reviewed.
- JS/frame timing: **filled in under "Dispatcher verification" below**.
- `dist/index.html` byte growth: **filled in under "Dispatcher verification" below**; `dist/` untouched locally.
- Geometry accounting from implementation, not a measured perf result: each wire span adds 72 triangles; stripping preview wires removes 144 triangles/pole. New props use existing merged solid/neon batches; lamps reuse the existing instanced mesh. No new scene mesh or material is introduced. Final prop/lamps counts and total triangles: **filled in under "Dispatcher verification" below**.

## Not done / risky
- All eight findings have implementation and/or regression coverage, but accepted placement counts, night appearance, reachability and performance remain unverified. The stricter shape gate can reject candidates that previously passed centre/metadata-only checks; the dispatcher must check counts and the original twelve-type coverage in both districts.
- The Key's original mailbox/cart kerb walk retains its existing `freeRect` acceptance gate because it interleaves with seeded furniture. It is still included in the new all-prop overlap regression. Rejecting those legacy calls inside the shared helper would change subsequent RNG-dependent furniture.
- Preview-wire stripping relies on the current model ending in three runs of four non-indexed boxes (432 vertices). If `streetPropModels.js` changes that layout, update this adapter. Pole spans are connected to actual accepted coordinates, but tree canopy clearance and terminal appearance need visual review.
- The shared Key helper can adjust meter/wall-prop coordinates while the unchanged caller reserves its original candidate in its local `used` list; the final shared collider/shape checks protect subsequent A3 props. Verify the complete Key placement regression.
- No extra source file is required for the crosswalk sprite, lamps or Key fixes. Saves and event settings were not edited. No new external assets.

## Questions for the owner / other agents
- None. Dispatcher validation is the remaining acceptance step; no other assistant was invoked.

## Dispatcher verification (2026-12-16, Windows, Chrome + SwiftShader, `--frames 60 --warmup 40 --seed 19`, baseline origin/main)
- Only the four claimed paths changed; build OK; no banned words.
- propstest **34/34** (17 new checks: east-third and Back Ave 2 counts, overlap/wall gaps, lot lamps, wire spans, crosswalk glow), smoke 22/22, beach 35/35, backrowtest 28/28, waterfronttest 59/59, savetest 25/25, parktest 35/35.
- viewperf: **28 PASS / 0 FAIL**; worst calls +2.4 % (high/west-wall), worst triangles +2.3 % (high/rain). Timings advisory (high/west-wall p95 +39 % on SwiftShader, noisy).

## Review (filled by the reviewer)
- Reviewer: — · findings: filled in under "Dispatcher verification" below/reviewer.
