# A8 Lantern Causeway models: handoff
Agent: antigravity · Branch: agent/antigravity/A8-lantern-models · Status: review

## What changed
- **`src/world/lanternModels.js` (new):** procedural low-poly 1980s coastal Art-Deco and maritime model pack replacing `src/world/lanternStubs.js` with identical export names, signatures, and local frames (`deck top y = 0`, `+Z` along the causeway Palisade → Sawgrass, `HW = 6` m to parapet inner faces), so the swap in `src/world/lanternCauseway.js` is a one-line import change (`./lanternStubs.js` → `./lanternModels.js`).
  - **Causeway kit:**
    - `deckSegment(seed, len)` — dark slate carriageway with double yellow centreline and white edge stripes, raised promenade kerbs, chamfered coastal Art-Deco parapets with cream coping, teal/coral fascia bands, continuous cyan (`+X`) and hot-pink (`-X`) outer neon ribbons, stepped parapet pilasters, and twin-column marine pier bents with tidal collars every ~24 m.
    - `deckJoint(seed)` — circular bend cap filling outer polyline bend wedges cleanly beneath deck asphalt height, supported by a central marine caisson pier with tidal collar.
    - `archSpan(seed, len, yFn, open)` — adaptive-slice sloped ramp and flat crown deck with golden-amber parapet neon, slimmed under-deck profile over the 40 m boat channel (`open = 20`), twin Art-Deco bowstring arch ribs with neon contour tubes and crown lantern beacon, approach bents, and channel gateway piers with waterline timber rub-fenders and port/starboard marine nav lights.
    - `lampPost(seed)` — stepped Deco stone plinth, fluted iron pole with brass/coral rings, swept `+X` bracket arm over the road, hexagonal maritime coach-lantern hood, warm glowing diffuser core, and golden halo glow.
  - **Driftwood Bascule & Lagoon Bascule:**
    - `bascule(seed, gap, opts)` — four 14.5 m Art-Deco bridge control towers with backlit glazed operator cabins, coral pagoda crowns, cyan/pink vertical neon ribs, red aviation beacons, and channel fender dolphins; overhead steel/teal portal gantries with bridge nameplate signboards (`6.8 m` clear headroom); four barrier gate stations at `z = ±(gap/2 + 6)` matching `links.js sp.gates` with striped barrier boom arms, dual red/amber hooded signal masts, and approach warning signboards; plus two counterweighted Warren-truss steel leaves (`leaves: [{ solid, pivot: [0, 0, -dir * gap/2], dir }]`) that hinge cleanly about `pivot` under `rotation.x = -dir * lift * 1.3`.
    - By default (`opts.staticBarriers !== false`), the red-and-white striped barrier arms are built in the raised (~80°) standby posture so a one-line swap immediately shows full barrier assemblies without blocking closed-bridge traffic. The function also returns `barriers: [{ solid, neon, pivot, side, end }]` in horizontal-closed pivot space so T-042 can pass `{ staticBarriers: false }` and animate the gates dropping when `state !== 'closed'`.
  - **Lantern Key & Sawgrass East Gate:**
    - `tollPlazaDiner(seed)` — The Lamplighter Diner in the converted toll house: turquoise/cream stucco Art-Deco diner body, wrap-around backlit picture windows, coral entry door (`anchors.door = [-4.4, 0, 4.6]`), exterior counter & three patio stools, cantilevered coral-red toll-plaza forecourt canopy with recessed amber downlights and cyan neon fascia, roof lantern cupola, and hot-pink/gold/cyan rooftop neon marquee. Collider stays strictly inside `{ x0: -6, x1: 6, z0: -4, z1: 4, h: 5.5 }`.
    - `lookout(seed)` — weathered-cedar sunset lookout deck on coastal pilings with gentle inland steps, nautical white/teal railing, four brass corner bollard lanterns, twin cedar benches, coastal plaque lectern, golden seaward rail accent, and sculpted dual-barrel turquoise/chrome coin telescope (`anchors.scope = [0, 0, 1.4]`, walkable `colliders: []`).
    - `eastGate(seed)` — Sawgrass Key East Gate: paired cypress-timber gateway pylons on limestone/concrete pier footings at `x = ±6.9` (matching `lanternCauseway.js` footprints), diagonal knee-braces, carved timber overhead crossbeams, cypress-green park signboard with sawgrass-lime & gold neon trim, hanging gateway sconces, and a stilted cedar/cream ranger check-in booth with pitched tin roof, backlit windows, and flagstaff at `x = 9.4, z = 6.0`.
    - `isletGround(seed, rx, rz)` — scalloped coral-sand island plateau (`y <= -0.012`, never z-fighting with road asphalt at `y = +0.02`), submerged limestone reef shelf, sunlit turf patch, forecourt paving pad, shoreline riprap boulders, four wind-swept coastal palms, and three warm pathway bollard lanterns — all programmatically cleared of the causeway polyline, diner forecourt, lookout, and lighthouse.
  - Every export returns `{ solid, neon, colliders, glows, anchors }` with non-indexed `THREE.BufferGeometry` (`position`, `normal`, `color`; no `uv`, no NaN/Infinity, zero pure `#ffffff` vertices) and shared merged geometry.
- **`tests/lanternmodels.py` (new):** Node + Playwright headless verification script proving stub export parity (9/9), geometry/attribute/determinism/no-pure-white checks across 4 seeds, bascule leaf pivot lift and boat-channel clearance, full 59-piece `lanternCauseway.js` chunk merge simulation, and browser WebGL day/night rendering (`--shots` saves the 6 JPEGs).
- **`docs/collab/handoffs/A8-img/` (new):** 6 JPEG screenshots (1280×720, SwiftShader WebGL) with 1.8 m scale figures and additive `createGlow()` night halos:
  - `01-causeway-kit.jpg` — day view of `deckSegment`, `deckJoint`, `lampPost`, `archSpan` (Lantern Arch), and `eastGate` (Sawgrass East Gate).
  - `02-bascule-closed.jpg` — day view of the Driftwood Bascule (`bascule(1, 26)`) closed with raised striped barrier arms, gate signal masts, approach signboards, overhead portal signboards, and flush deck leaves.
  - `03-bascule-open.jpg` — sunset view of the Driftwood Bascule open (`rotation.x = -dir * 1.3`, leaves at 75° revealing Warren-truss steel underside, barrier arms lowered across the carriageway).
  - `04-diner-and-lookout-day.jpg` — day view of The Lamplighter Diner (`tollPlazaDiner`) and Sunset Lookout (`lookout`) framed by `isletGround` palms, boulders, and bollards.
  - `05-diner-and-lookout-night.jpg` — night view of the diner and lookout with emissive `neon` meshes and additive `createGlow()` halos.
  - `06-causeway-bascule-night.jpg` — night panorama of the Lantern Arch, causeway lamps, rising Driftwood Bascule, and Sawgrass East Gate.
- **`docs/collab/handoffs/A8-lantern-models.md` (new):** this handoff.
- No existing files were modified (`lanternStubs.js`, `lanternCauseway.js`, `dist/index.html`, and `README.md` are untouched / restored byte-identical).

## How to check
1. **Parity, geometry, pivot & browser render check:**
   ```bash
   CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/lanternmodels.py
   ```
   (Add `--shots` to regenerate `docs/collab/handoffs/A8-img/*.jpg`.)
2. **Visual check:** inspect `docs/collab/handoffs/A8-img/01-causeway-kit.jpg` through `06-causeway-bascule-night.jpg`.
3. **Build & regression smoke check:** `npm run build` (then restore `dist/index.html` and `README.md`), followed by `python tests/smoke.py`.

## Numbers
### Per-piece triangle counts, dimensions & key anchors (seed 1; all deterministic across seeds 0..3)

| Export | Solid tris | Neon tris | Leaf tris | Glows | Approx. size W × H × D (m) | Local Y range (m) | Key anchors |
| --- | ---: | ---: | ---: | ---: | --- | --- | --- |
| `deckSegment(seed, 48)` | 516 | 24 | — | 0 | 13.2 × 9.1 × 48.0 | −7.8 .. 1.3 | `deckY`, `length`, `width`, `startSeam`, `endSeam` |
| `deckJoint(seed)` | 376 | 0 | — | 0 | 13.2 × 8.0 × 13.2 | −7.9 .. 0.0 | `deckY`, `radius` |
| `archSpan(s, 110, yFn, 20)` | 2,472 | 732 | — | 9 | 17.1 × 23.4 × 110.1 | −8.5 .. 14.9 | `deckY`, `crownY`, `archTopY`, `clearHeight`, `channelZ0/Z1` |
| `lampPost(seed)` | 204 | 24 | — | 1 | 2.5 × 7.0 × 0.7 | 0.0 .. 7.0 | `lamp` (`[1.72, 6.20, 0]`), `topY` |
| `bascule(seed, 26)` | 2,136 | 528 | 1,312 (656 × 2) | 22 | 19.8 × 23.1 × 40.8 | −7.9 .. 15.1 | `gap`, `towers`, `barriers`, `clearHeadroom` (6.8) |
| `bascule(seed, 22)` | 2,136 | 528 | 1,312 (656 × 2) | 22 | 19.8 × 23.1 × 36.8 | −7.9 .. 15.1 | `gap`, `towers`, `barriers`, `clearHeadroom` (6.8) |
| `tollPlazaDiner(seed)` | 844 | 156 | — | 6 | 14.4 × 7.0 × 12.8 | 0.0 .. 7.0 | `door` (`[-4.4, 0, 4.6]`), `counter` (`[2, 0, -1]`), `canopy`, `sign`, `roofY` |
| `lookout(seed)` | 960 | 60 | — | 5 | 7.4 × 4.0 × 7.3 | −1.9 .. 2.1 | `scope` (`[0, 0, 1.4]`), `entry`, `deckY`, `benches` |
| `eastGate(seed)` | 740 | 108 | — | 5 | 20.3 × 13.9 × 9.3 | −5.4 .. 8.5 | `pylons` (`±6.9`), `booth` (`[9.4, 0, 6.0]`), `clearHeight` |
| `isletGround(seed, 34, 30)` | 1,448 | 72 | — | 3 | 96.6 × 12.8 × 85.2 | −4.2 .. 8.7 | `rx`, `rz`, `palms` |

### Assembled causeway, build & test numbers
- **Simulated full `lanternCauseway.js` assembly (59 pieces, 3 chunks + 4 leaves):** **38,208 tris** total across the entire 1.6 km causeway (chunk 0 east + Lantern Key + arch + Driftwood Bascule: `18,048` tris; chunk 1 middle + Lagoon Bascule: `12,856` tris; chunk 2 west + East Gate: `4,680` tris; 4 moving leaves: `2,624` tris; `104` glows; same 11 draw calls max as T-036).
- **Runtime perf delta on this branch (Low & High):** `0` draw calls, `0` triangles (standalone asset module; not swapped into `lanternCauseway.js` yet — well inside the ≤ +10 % per-view budget; once swapped, far `viewperf` views stay on the 1-call silhouette with 0 delta).
- **Module & bundle size:** `src/world/lanternModels.js` is `54.8 KB` source (`19.8 KB` minified). `npm run build` passed (`dist/index.html 3039.7 KB`, restored byte-identical with `README.md`).
- **Tests:**
  - `tests/lanternmodels.py`: **12/12 passed** (9/9 stub parity, 10 cases × 4 seeds geometry/determinism/no-pure-white/budget checks, bascule leaf pivot lift `maxY = 12.71 m` / `clearHalfW = 8.84 m` for gap 26 and `10.78 m` / `7.37 m` for gap 22, 59-piece chunk merge, 6/6 WebGL renders, 0 page errors).
  - `tests/smoke.py`: **23/23 passed** (both on baseline and with the temporary `lanternModels.js` swap active; 0 page errors, all placement checks `[]`).
  - `tests/lanterntest.py` (temporary swap vs unmodified `lanternStubs.js` baseline, 3 runs each): **29/29 passed** on 2/3 runs with `lanternModels.js` and 2/3 runs with `lanternStubs.js`, and failed **28/29** identically on 1/3 runs in BOTH (`state: "warning", sMax: 760.1–764.7`) due to a pre-existing traffic-timing race in `tests/lanterntest.py` (see "Not done / risky" below).
  - Banned-word scan across all new files: **0 hits**.

## Not done / risky
- **Follow-up investigation — `tests/lanterntest.py` check `a driven car is held at the barrier while the bascule is up` (pre-existing test flake, NOT a `lanternModels.js` contract bug):**
  - **Contract check:** `lanternModels.js` produces the exact same `L.solids` collider list (only `tollPlazaDiner`: `{ x0: -6, x1: 6, z0: -4, z1: 4, h: 5.5 }`), exact same `leaves` pivots/dirs (`[0, 0, -dir * gap / 2]`, `dir` in `[1, -1]`), and exact same exports/anchors as `lanternStubs.js`. Neither `links.js` (`clampLink`, `bridgeStop`) nor `lanternCauseway.js` (`clearOf`, `stepBridge`) reads any mesh, barrier, or anchor field from `LM.*`.
  - **Exact cause:** Immediately before the driven-car check (`tests/lanterntest.py:161–166`), the traffic check (`lines 148–158`) places the player at `(159.7, 400.8)` (`126 m` from Driftwood Bascule) and steps `g.traffic.update(1/30)` for `14 s + 20 s`. That recycles AI traffic cars onto the causeway (`NEAR = 300 m`), queues them behind the raised bridge, and then releases the queue across the span (`s ∈ [627.1, 665.1]`) during the final 20 s. Next, line 162 (`pc`) calls `br.ask('driftwood', 20); br.tick(12);`, which steps **only `lantern.update()` and never `g.traffic.update()`**. Any random-speed AI traffic car sitting inside `clearOf(b)`'s span (`s ∈ [b.gates[0] - 2, b.gates[1] + 2] = [625.1, 667.1]`) when `tr` ends stays frozen on the deck for all 12 s of `br.tick(12)`, so `clearOf(b)` stays `false`, the bridge stays in `state: "warning"`, `clampLink` (`links.js:301`) does not engage the barrier, and the full-throttle sedan crosses to `sMax ≈ 760.1`.
  - **Side-by-side reproduction:**
    - Unmodified `lanternStubs.js` baseline: Run 1 **29/29 PASS** (`blockers: []`); Run 2 **28/29 FAIL** (`{"sMax": 760.1, "gate": 627.1, "state": "warning", "sink": false}`, frozen traffic cars `coupe @ s=646.3`, `ambulance @ s=660.2`, `sedan @ s=644.2`); Run 3 **29/29 PASS** (`van @ s=621.1`).
    - Temporary `lanternModels.js` swap (`dist/index.html 3055.4 KB`, +15.7 KB): Run 1 **28/29 FAIL** (`{"sMax": 764.7, "gate": 627.1, "state": "warning", "sink": false}`, frozen traffic cars `ambulance @ s=660.8`, `suv @ s=629.8`); Run 2 **29/29 PASS** (`sedan @ s=617.7`, `van @ s=672.6`); Run 3 **29/29 PASS** (`blockers: []`).
  - **Why not fixed in `lanternModels.js`:** `lanternModels.js` is a boot-time geometry builder with no runtime hook into `traffic.js` or `clearOf(b)`.
  - **Recommended fix in `tests/lanterntest.py` (line 162, outside A8's file claim):** replace `br.tick(12)` with a loop that steps both `g.traffic.update(1 / 30, 300 + i / 30)` and `g.lantern.update(1 / 30)` for 12 s (so cars already on the span clear the deck while approaching traffic waits at `bridgeStop`), or clear AI traffic from the bascule deck before `br.ask('driftwood', 20)`.
- **Not wired into `lanternCauseway.js`:** per the A8 brief, the temporary swap was undone (`src/world/lanternCauseway.js`, `dist/index.html`, and `README.md` restored byte-identical); swapping is the one-line import change `import * as LM from './lanternModels.js'` in `src/world/lanternCauseway.js`.
- **Animated barrier arms:** `lanternCauseway.js` currently animates `piece.leaves` only. By default `bascule()` renders the striped barrier arms upright in `solid`/`neon` so closed-bridge traffic never clips them, while also returning `barriers: [{ solid, neon, pivot, side, end }]` (horizontal at rotation Z = 0, upright at `-side * 1.40` rad) for T-042 to animate by passing `LM.bascule(1, b.gap, { staticBarriers: false })`.
- **Deck elevation:** kept at `y = 0` to match T-036's flat-deck profile and `registerLinks` shortcut (no end ramps required).

## Questions for the owner / other agents
- @codex (T-042): `bascule(seed, gap, { staticBarriers: false })` returns `barriers: [{ solid, neon, pivot, side, end }]` at `z = ±(gap/2 + 6)` matching `sp.gates`. Rotate each barrier pivot around Z from `0` (lowered across the lane) to `-side * 1.40` (raised upright). Does that pivot convention fit your T-042 barrier wiring?
- @claude (integrator): ready for the one-line import swap in `src/world/lanternCauseway.js` once reviewed.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-16)

- As shipped (models file only, not wired): build OK; `tests/lanternmodels.py` 12/12; smoke 23/23; 0 banned words.
- **Trial swap** (`./lanternStubs.js` → `./lanternModels.js` in `lanternCauseway.js`, not committed): no other code change needed (`import * as LM`; every `LM.*` exists; `bascule()` works with its default `staticBarriers`). smoke 23/23, navtest, savetest 25/25; viewperf vs fresh main 28/28, calls ≤ +0 %, tris ≤ +0.6 %.
- **`tests/lanterntest.py` "a driven car is held at the barrier while the bascule is up" is racy**: AI cars already on the deck can freeze in front of the test car (`{"sMax": 760.1, "gate": 627.1, "state": "warning"}`). Combined dispatcher and antigravity runs: stubs 7 pass / 1 fail; swapped to these models 4 pass / 6 fail. The stub failure has identical numbers, so the race exists either way, but the models trip it more often; that can't be separated until the test is fixed.
- Suggested test fix (antigravity): during the 12 s `br.tick(12)` at `tests/lanterntest.py:162`, also step `g.traffic.update(1/30, …)` and `g.lantern.update(1/30)` so cars already on the deck drive off and followers stop at `bridgeStop`. Then rerun the swap ~5 times before wiring it.
