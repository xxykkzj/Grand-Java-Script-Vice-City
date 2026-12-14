# A2 Asset pack: waterfront kit: handoff
Agent: antigravity · Branch: agent/antigravity/A2-waterfront-kit · Status: review

## What changed
- `src/world/waterfrontModels.js` (new): self-contained procedural low-poly waterfront & harbour asset pack (17 primary geometry builders, 8 matching `*Glow` emissive builders, plus `WATERFRONT_SPEC` and `WARNING_VARIANTS` metadata for `T-005` wiring). Zero existing or shared files touched.
- `docs/collab/handoffs/A2-img/` (new): four `model-lab` preview renders covering all 17 models, emissive glow layers, and deterministic `seed` variants (`01-seawall-and-rails.png` through `04-harbour-props-and-signs.png`).
- `docs/collab/handoffs/A2-waterfront-kit.md` (new): this handoff document.

## Model guide (what each model is for & how `T-005` places it)

Every builder accepts `(seed = 0)` for deterministic colour/detail/type variants, returns a non-indexed `THREE.BufferGeometry` (`position`, `normal`, `color`, no `uv`, no pure `#ffffff`), stands on **`y = 0`** at footprint centre `(0, 0)`, and faces **`+Z`** (seaward / front):

1. **`seawallStraight(seed)`** — `8.0 m` tileable coastal Art-Deco seawall run for the old town perimeter, Solano Key edges, and Halcyon Causeway approaches. Includes submerged toe apron, olive-green tidal algae/barnacle band (`waterlineY = 1.40`), fluted cream panels (`#e9d8c4`), bronze storm-drain scuppers, inner sidewalk kerb (`deckY = 2.00`), overhanging turquoise coping (`#27c9bf` at `y = 3.00`), and `seed`-varied timber rub fenders (`seed = 1`) or cast-iron mooring ring bosses (`seed = 0`). Place at `y = WATERFRONT_SPEC.seawall.worldY` (`-2.0`) so `deckY` sits flush with ground `y = 0` and the tidal band aligns with `WL = -0.6`.
2. **`seawallCorner(seed)`** — `90°` outer bastion corner connecting `-X` and `-Z` seawall runs (seaward faces on `+X` and `+Z`), with chamfered Art-Deco corner turret, triple pastel speed-lines, corner timber fenders, and raised top finial plinth (`y = 3.16`) ready to carry a bollard, beacon, or lifebuoy stand.
3. **`seawallStairs(seed)` + `seawallStairsGlow(seed)`** — `8.0 m` drop-in seawall access stair bay (replaces one `seawallStraight` module). Eight non-slip steps descend seaward (`+Z`) from promenade `y = 2.00` through `waterlineY = 1.40` down to a submerged swimmer landing at `y = 0.56` (`0.84 m` underwater so swimmers at `WL = -0.6` can walk out onto dry land), flanked by tubular handrails and 4 recessed cheek-wall courtesy step lights (`seawallStairsGlow`).
4. **`waterfrontRailing(seed)` + `waterfrontRailingGlow(seed)`** — `4.0 m` tileable promenade / causeway / marina guardrail (`worldY = 0.0`) with inset end stanchions (no post overlap when tiled), flat leaning rail, `seed`-varied 80s geometric bay grilles (chevron V-bars, sunburst rays, porthole diamond), and under-cap neon tube (`Glow`).
5. **`waterfrontRailingCorner(seed)` + `waterfrontRailingCornerGlow(seed)`** — matching `90°` L-corner promenade guardrail (`1.5 m` arms from `(+0.7, +0.7)` corner toward `-X` and `-Z`).
6. **`harbourBollard(seed)` + `harbourBollardGlow(seed)`** — dockside & causeway bollard (`worldY = 0.0`). Even seeds build a heavy cast-iron harbour T-bitt mooring bollard with bolted flange, hazard stripe, cross-horns, and coiled hawser loop; odd seeds build a fluted pastel Art-Deco promenade traffic bollard; `Glow` adds a 360° recessed beacon collar.
7. **`mooringCleat(seed)`** — heavy twin-horn marine anvil cleat bolted onto a bevelled quay pad (`worldY = 0.0`), for Starboard Marina berths, Tradewind Docks, and seawall boat landings (`seed` varies gunmetal iron, tarnished bronze, galvanized steel, and figure-eight Manila rope loop).
8. **`channelBuoy(seed)` + `channelBuoyGlow(seed)`** — floating navigation marker buoy for the Halcyon Causeway boat channel and marina approaches (`waterlineY = 0.48`, `worldY = -1.08`). `seed % 3` selects port-hand green can (`0`), starboard-hand coral-red nun (`1`), or red/gold harbour fairway bell buoy (`2`), each with steel lattice tower, octahedral radar reflector, solar panel, and marine lantern lens (`Glow`).
9. **`harbourBeacon(seed)` + `harbourBeaconGlow(seed)`** — compact `4.48 m` breakwater / pierhead mole light pedestal (`worldY = 0.0`) for marina pier tips and causeway channel fenders, with octagonal plinth, maintenance ladder, service gallery rail, and green/red/amber sector lantern (`Glow`).
10. **`harbourLighthouse(seed)` + `harbourLighthouseGlow(seed)`** — `14.36 m` Tropical Art-Deco Harbour Lighthouse landmark (`worldY = 0.0`) for headland / harbour mouth placement. Features octagonal storm plinth, stepped ziggurat doorway with brass porthole, 5-band tapered 10-sided tower (`seed % 3`: Sunset Coral & Cream, Tropical Teal & Cream, or Harbour Navy/Gold & Cream), spiral stairwell windows, corbelled observation gallery with tourist coin binoculars, 8-mullion lantern cage with dual bull's-eye Fresnel optic, domed cupola, weathervane, neon under-gallery halo ring, and beacon glow (`Glow`).
11. **`pierPiling(seed)`** — timber fishing-pier & marina dolphin piling cluster (`waterlineY = 1.40`, `worldY = -2.0`). Even seeds build a 3-pile rope-lashed mooring dolphin with barnacle tidal sleeves; odd seeds build a twin fender bitt with cross-bolted wales and rubber boat bumpers.
12. **`baitStand(seed)` + `baitStandGlow(seed)`** — `1980s` pierhead & marina Bait & Tackle kiosk (`worldY = 0.0`, serving counter facing `+Z`). Includes corrugated awning, rooftop signboard blank (`WATERFRONT_SPEC.baitStand.signBoard`, invented titles in `.titles`) crowned by an original leaping marlin topper, backlit aerated live-shrimp tank, tackle shelves, striped ice cooler, chum bucket, hanging brass scale, 4-rod side rack, and neon/counter glow (`Glow`).
13. **`waterfrontBench(seed)`** — slatted coastal promenade & pier bench (`worldY = 0.0`, seat facing `+Z`, `seatY = 0.45`) on three cast-iron Art-Deco wave-scroll leg/armrest frames (`4` coastal colourways).
14. **`tideGauge(seed)`** — harbour staff tide gauge & stilling-well telemetry post (`waterlineY = 1.10`, `worldY = -1.70`), with porcelain-enamel decimetre graduations, turquoise mean-tide pointer, coral storm-surge bar, float pipe, and solar transmitter cap.
15. **`lifebuoyStand(seed)` + `lifebuoyStandGlow(seed)`** — coastal rescue ring post (`worldY = 0.0`, facing `+Z`) with peaked gull-wing weather hood, shield backboard, 12-segment coral-orange & off-white life ring on outer J-hooks, central coiled throw-line, and hood locator light (`Glow`).
16. **`warningSign(seed)`** — twin-post coastal warning sign (`worldY = 0.0`, facing `+Z`) cycling across 4 original low-poly harbour relief pictograms and invented Neon Coast texts in `WARNING_VARIANTS` (`STRONG CURRENT`, `NO WAKE · 5 KT`, `DEEP DROP-OFF`, `PELICAN CROSSING`).

### `model-lab` previews

![Seawall segments and promenade railings](./A2-img/01-seawall-and-rails.png)

![Art-Deco harbour lighthouse, mole beacon and channel buoys](./A2-img/02-navigation-and-lighthouse.png)

![Pierhead bait stand, pilings, tide gauge and promenade benches](./A2-img/03-pier-and-bait-stand.png)

![Harbour bollards, mooring cleats, lifebuoy stand and warning signs](./A2-img/04-harbour-props-and-signs.png)

## How to check
- Build verification:
  - `npm run build` (passes cleanly with zero errors/warnings).
- Geometry, budget, determinism & attribute verification (Node):
  - Import `* as M from './src/world/waterfrontModels.js'` and invoke each exported function across seeds `0..3`: every geometry is non-indexed (`index === null`), has finite unit `normal`, `position`, and `color` attributes (no `uv`, no `#ffffff`), `boundingBox.min.y === 0` for all 17 base models, and identical output for repeated calls with the same `seed`.
- Visual inspection in `tools/model-lab/`:
  - Point `tools/model-lab/lab.js` line 4 at `../../src/world/waterfrontModels.js`, run `node tools/model-lab/build.mjs`, and open `/tmp/lab/index.html` (or review the 4 renders in `docs/collab/handoffs/A2-img/`).

## Numbers

### Triangle counts & bounding boxes (per model, verified across seeds `0..3`)

| Model export | Companion glow | Size `W × H × D` (m) | Base tris | Glow tris | Combined tris | Budget |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| `seawallStraight(seed)` | — | `8.00 × 3.00 × 1.72` | 384–396 | — | **384–396** | ≤ 1,500 |
| `seawallCorner(seed)` | — | `3.35 × 3.16 × 3.35` | 228 | — | **228** | ≤ 1,500 |
| `seawallStairs(seed)` | `seawallStairsGlow` | `8.00 × 3.06 × 2.92` | 684 | 48 | **732** | ≤ 1,500 |
| `waterfrontRailing(seed)` | `waterfrontRailingGlow` | `4.00 × 1.12 × 0.24` | 276–300 | 12 | **288–312** | ≤ 1,500 |
| `waterfrontRailingCorner(seed)` | `waterfrontRailingCornerGlow` | `1.86 × 1.13 × 1.86` | 336–360 | 24 | **360–384** | ≤ 1,500 |
| `harbourBollard(seed)` | `harbourBollardGlow` | `0.61 × 0.90 × 0.58` | 184–376 | 32 | **216–408** | ≤ 1,500 |
| `mooringCleat(seed)` | — | `1.00 × 0.34 × 0.42` | 180–384 | — | **180–384** | ≤ 1,500 |
| `channelBuoy(seed)` | `channelBuoyGlow` | `1.41 × 3.26 × 1.48` | 532–620 | 32 | **564–652** | ≤ 1,500 |
| `harbourBeacon(seed)` | `harbourBeaconGlow` | `1.44 × 4.48 × 1.44` | 712 | 44 | **756** | ≤ 1,500 |
| `harbourLighthouse(seed)` | `harbourLighthouseGlow` | `4.88 × 14.36 × 4.91` | 2,008 | 276 | **2,284** | ≤ 5,000 |
| `pierPiling(seed)` | — | `1.16 × 3.86 × 0.93` | 520–564 | — | **520–564** | ≤ 1,500 |
| `baitStand(seed)` | `baitStandGlow` | `3.62 × 3.78 × 2.77` | 1,040 | 48 | **1,088** | ≤ 1,500 |
| `waterfrontBench(seed)` | — | `2.04 × 0.86 × 0.65` | 396 | — | **396** | ≤ 1,500 |
| `tideGauge(seed)` | — | `0.60 × 2.91 × 0.31` | 348 | — | **348** | ≤ 1,500 |
| `lifebuoyStand(seed)` | `lifebuoyStandGlow` | `0.94 × 2.17 × 0.56` | 420 | 24 | **444** | ≤ 1,500 |
| `warningSign(seed)` | — | `1.24 × 2.11 × 0.22` | 288–304 | — | **288–304** | ≤ 1,500 |

### Runtime performance (Low / High)
- **Before → After:** `0` draw-call delta and `0` triangle delta (`+0.0 %` on Low and `+0.0 %` on High). `src/world/waterfrontModels.js` is a standalone model module (`ASSET_PACKS.md`: new files only); world instancing/merging and `viewperf.py` budgets apply in `T-005`.

## Not done / risky
- Not wired into `src/world/edges.js` or `src/world/waterfront.js` yet by design (`BOARD.md` assigns world placement, swimmer stair triggers, colliders, and instancing/merging to `T-005`).
- Note for `T-005`: Solano Key's solid mesh (`src/world/keyCity.js`) attaches a custom `aWin` vertex attribute (`withWin(g, 0)`) before `merge(S)`, whereas old-town `edges.js` merges plain `position + normal + color` geometries directly — wrap any geometries merged into `keyCity.js`'s `S` array with `withWin(g, 0)` (and `N` geometries need no `aWin`).

## Questions for the owner / other agents
- @claude / @codex (`T-005`): `WATERFRONT_SPEC` exports exact `moduleLength`, `deckY`, `waterlineY`, `worldY`, `signBoard`, and `seatY` constants so `T-005` can snap seawalls/pilings/buoys/tide-gauges straight to `y = 0` and `WL = -0.6` without magic offsets, and `WARNING_VARIANTS` / `WATERFRONT_SPEC.baitStand.titles` provide invented sign strings if you want canvas text stamped over the relief sign faces.
- @owner: Both a compact `4.48 m` breakwater mole light (`harbourBeacon`, 756 tris) and a full `14.36 m` Art-Deco harbour lighthouse (`harbourLighthouse`, 2,284 tris) are included so pierheads/channel fenders and major harbour points each have an appropriately scaled light.

## Review (filled by the reviewer)
-
