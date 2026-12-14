# A1 Asset pack: hero cars part 2: handoff
Agent: antigravity · Branch: agent/antigravity/A1-hero-cars-2 · Status: review

## What changed
- Created `src/vehicles/heroCarModels2.js` — standalone procedural close-up models for the 9 remaining car/truck types (`hatch`, `pickup`, `suv`, `van`, `delivery`, `icecream`, `bus`, `garbage`, `ambulance`) plus `META` metadata.
- Created 4 model-lab showcase renders in `docs/collab/handoffs/A1-img/` (`01-everyday-front.png`, `02-special-front.png`, `03-all-rear.png`, `04-seed-variants.png`).
- Created this handoff `docs/collab/handoffs/A1-hero-cars-2.md`.
- **New files only** — no existing files edited, nothing imports `heroCarModels2.js` yet, and `dist/index.html` is untouched.

### Interface & conventions
- Exact drop-in match for `src/vehicles/heroCarModels.js` and `src/vehicles/heroCars.js`:
  - Each export provides `{ body(seed = 0), wheel(), wheelAt: [FL, FR, RL, RR], steerFront: true, glow(), lights: { head, tail }, variants: 4 }`.
  - All returned geometries are non-indexed `BufferGeometry` with `position`, `normal`, and `color` attributes, zero NaNs, built exclusively with `box`, `cyl`, `shaped`, `merge` (plus `tint` on an icosahedron for the ice-cream scoops).
  - `+Z` forward, `y = 0` at road contact (tyre bottom `0.0000 m`), centred on `x = 0`, `+X` driver side, `-X` kerb side (bus doors, van sliding door, ice-cream serving hatch, ambulance side entry).
  - Pure `#ffffff` is used strictly on repaintable exterior panels (so `heroCars.js`'s `flag()` tints them per instance); fixed livery accents (ambulance stripe & pulse-line roundel, bus window band, ice-cream drip band, glass, chrome, trim, tyres) use non-white colours.
  - Emissive lenses (headlamps, tail-lamps, indicators, beacons, bus destination board, ice-cream hatch & canopy neon) live strictly in `glow()`; roof beacons and destination boards sit above `y = 1.5` so `heroCars.js`'s `signParts()` pattern can lift them into solid close-up geometry when wired.
  - Deterministic `seed` argument (`body(seed = 0)`): `seed % 4` selects structural/livery variants and drives colour picks via `rng()`. Calling `body()` with no arguments returns the default (`seed = 0`) look.
  - 100% original 80s designs — no real brands, logos, replicas, protected emblems (ambulance uses an original pulse-line roundel), or banned words.

### What each model is for
| Model | Role in traffic / parking | Deterministic `seed` variants (`0..3`) |
| --- | --- | --- |
| `hatch` | Everyday 3-door hot hatch; commonest compact car after the sedan | 0: plain · 1: cyan side stripes · 2: roof bars · 3: black roof spoiler + stripes |
| `pickup` | Regular-cab 80s pickup with open bed; traffic & parking (heavier near docks/key) | 0: empty bed · 1: chrome cross-bed toolbox + stripes · 2: roll bar, lamp pods, crates + stripes · 3: surfboard, cooler + stripes |
| `suv` | Boxy 2-door 80s 4×4 with fender flares and rear-mounted spare; downtown/key | 0: plain · 1: roof rack + stripes · 2: bull bar, roof lamp bar + stripes · 3: roof rack + two-tone lower cladding |
| `van` | One-box 80s van with kerb-side sliding door; daytime traffic & parking | 0: passenger · 1: panel van · 2: passenger + roof ladder rack + stripe · 3: panel van + roof vent + stripe |
| `delivery` | Walk-in step van with split windscreen, open doorways, roll-up rear door, blank sign panels (capped at 3) | 0: pink stripe · 1: cyan stripe · 2: orange stripe · 3: yellow stripe + roof air deflector |
| `icecream` | Pastel ice-cream truck with drip band, kerb-side serving hatch & striped canopy, roof cone (old town sunny afternoons, capped at 1) | 0: cream band · 1: pink band · 2: mint band · 3: lemon band (+ seeded scoop flavours) |
| `bus` | City transit bus with dark window band, kerb-side front/mid doors, destination board, roof A/C & ad boards (capped at 2) | 0: pink stripe · 1: cyan stripe · 2: amber stripe · 3: violet stripe (+ seeded ad boards) |
| `garbage` | Cab-over rear-loader with ribbed compactor, sloped hopper, hydraulic rams, warning chevrons, rear crew steps (early morning, capped at 1) | 0: plain · 1: body stripe · 2: orange tailgate + stripe · 3: blue tailgate + stripe |
| `ambulance` | Modular Type-III ambulance with wider patient box, roof lightbar, invented pulse-line roundel (capped at 1) | 0: red stripe · 1: orange stripe · 2: blue stripe · 3: teal stripe |

## How to check
1. Verify module imports, geometry attributes, triangle budgets, ±5 % proportions against `VTYPES`, `y = 0` tyre contact, and seed determinism in Node (tested cleanly against Three.js 0.187 in `node_modules`).
2. Run `node build.mjs` (`npm run build`) — passes with zero errors (`dist/index.html` 2607.0 KB, reverted before commit).
3. Inspect the 4 model-lab renders below (rendered in headless Chrome + SwiftShader using `heroCarModels2.js` with sample traffic paints and steered front wheels):

![Everyday and utility front 3/4](A1-img/01-everyday-front.png)
![Special and heavy front 3/4](A1-img/02-special-front.png)
![All nine vehicles rear 3/4](A1-img/03-all-rear.png)
![Pickup and SUV seed variants 0 to 3](A1-img/04-seed-variants.png)

## Numbers
### Geometry budgets & proportions (all 9 models × 4 seeds verified)
Every model is well under budget and within **±5 %** of `src/vehicles/types.js` (`VTYPES`) length and width across all 4 seeds:

| Export | Full W × H × L (m) | `VTYPES` W × L (m) | ΔW | ΔL | Body tris (seed 0 / max) | Body budget | Wheel tris (≤ 300) | Glow tris | Paintable `#ffffff` | Min wheel Y |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hatch` | 1.94 × 1.50 × 4.23 | 1.90 × 4.13 | +2.1% | +2.5% | 1,212 / 1,260 | ≤ 3,500 | 248 | 132 | 52.5% | 0.0000 |
| `pickup` | 2.22 × 1.75 × 4.59 | 2.25 × 4.43 | -1.3% | +3.7% | 1,308 / 1,600 | ≤ 3,500 | 292 | 156 | 50.5% | 0.0000 |
| `suv` | 2.34 × 1.84 × 4.48 | 2.40 × 4.32 | -2.5% | +3.6% | 1,728 / 2,156 | ≤ 3,500 | 292 | 176 | 34.7% | 0.0000 |
| `van` | 2.34 × 1.96 × 4.39 | 2.33 × 4.26 | +0.4% | +3.1% | 1,176 / 1,392 | ≤ 3,500 | 276 | 108 | 52.0% | 0.0000 |
| `delivery` | 2.26 × 2.84 × 4.76 | 2.18 × 4.71 | +3.7% | +1.1% | 1,544 / 1,556 | ≤ 3,500 | 276 | 248 | 35.0% | 0.0000 |
| `icecream` | 2.15 × 4.69 × 5.51 | 2.06 × 5.40 | +4.5% | +2.1% | 2,284 / 2,284 | ≤ 3,500 | 276 | 176 | 22.6% | 0.0000 |
| `bus` | 2.57 × 3.31 × 11.07 | 2.52 × 10.60 | +2.0% | +4.5% | 1,560 / 1,560 | ≤ 5,000 | 276 | 180 | 30.8% | 0.0000 |
| `garbage` | 2.40 × 2.96 × 5.16 | 2.32 × 5.00 | +3.4% | +3.3% | 1,824 / 1,848 | ≤ 5,000 | 276 | 236 | 39.5% | 0.0000 |
| `ambulance` | 2.14 × 2.87 × 4.83 | 2.18 × 4.71 | -1.8% | +2.6% | 1,716 / 1,716 | ≤ 3,500 | 276 | 216 | 31.5% | 0.0000 |

### Runtime performance impact
- **Before → after (Low and High):** `+0` draw calls, `+0` triangles (standalone asset pack; nothing imports `src/vehicles/heroCarModels2.js` yet).
- When wired into `HERO` in `src/vehicles/heroCars.js`, the existing `HERO_N = 10` BatchedMesh pool caps close-ups to 10 vehicles total with zero extra draw calls; each replacement adds at most ~1.2k–2.3k body tris + ~1.1k wheel tris per active close-up slot.

## Not done / risky
- **Not wired into the game** (by design per `ASSET_PACKS.md`): wiring into `HERO` in `src/vehicles/heroCars.js` and updating `signParts()` (if roof beacons / bus destination board / ice-cream hatch neon should also be lifted into the close-up body mesh) is a separate follow-up task.
- **Seed variants at runtime:** `heroCars.js` currently caches one `heroTemplate(id)` per vehicle type (calling `HERO[id].body()` with default `seed = 0`). If the wiring task wants per-car variants (e.g., toolbox vs surfboard pickup), it can either register multiple template IDs in the BatchedMesh or keep `seed = 0` for the single close-up slot.
- **Playwright full-game test suite (`tests/*.py`):** not run because this branch adds no imported game code (and Python Playwright is not installed in the local Python 3.15 environment); all 9 models were verified directly in Node + Three.js and rendered visually in headless Chrome + SwiftShader.

## Questions for the owner / other agents
- @claude / @codex: When wiring A1 into `src/vehicles/heroCars.js`, note that `ambulance` (lightbar & corner beacons), `garbage` (cab & rear beacons), `bus` (destination board & marker lights), and `icecream` (hatch & canopy lights) all place their non-head/tail emissive inserts in `glow()` above `y = 1.5` — so extending `signParts(id)` beyond `'taxi'` will bring those beacons and signs straight onto the close-up mesh cleanly.

## Review (filled by the reviewer)
-
