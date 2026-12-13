# T-002 Hero car models: handoff
Agent: gemini · Branch: agent/gemini/T-002-hero-cars · Status: review

## What changed
- `src/vehicles/heroCarModels.js` (new): five detailed procedural close-up hero car models (`sedan`, `coupe`, `wedge`, `muscle`, `taxi`), each exporting `{ body(), wheel(), wheelAt, steerFront: true, glow(), lights: { head, tail } }`. No existing files were edited.
- `docs/collab/handoffs/T-002-hero-cars.md` (new): this handoff.

## How to check
- Build sanity: `npm run build` passes cleanly (module is standalone until T-004 wires LOD swap and animated wheels).
- Automated geometry checks in Node with Three.js confirmed for all 5 cars:
  - Every `body()` is well under 3,500 tris; every `wheel()` is under 300 tris.
  - Every `wheel()` is centred at `[0, 0, 0]` (`< 1e-4` offset), symmetric across ±X (so one mesh works on both left and right hubs), axle along X, 16-segment tyre circumference so bottom touches `y = 0.0000 m` exactly at `wheelAt`.
  - Pure white `#ffffff` appears ONLY on repaintable exterior body panels (`0.0%` white on `wheel()` and `glow()`).
  - Zero body vertices intrude inside any of the 4 wheel volumes (`intrude = 0` on all 5 cars); inner chassis narrows inside the front wheel wells so steered front wheels turn cleanly inside real recessed arches.
  - Verified visually in headless Chrome WebGL across front 3/4, rear 3/4, and close-up individual angles with front wheels steered ~16° and body panels repainted in 80s pastel/vibrant colours: flush pillars, crisp open wheel arches, sunken convertible cockpit, pop-up headlights on `wedge`, clean racing stripes on `muscle`, generic checker strip & illuminated roof topper on `taxi`.

## Numbers
| Export | Assembled Size (W × H × L m) | Body Tris (≤ 3,500) | Wheel Tris (≤ 300) | Glow Tris | Paintable Verts | Wheel Style |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `sedan` | 2.06 × 1.45 × 4.59 | 1,224 | 268 | 144 | 47.1% | 6-spoke alloy |
| `coupe` | 2.06 × 1.39 × 4.49 | 1,452 | 280 | 120 | 34.7% | 8-spoke cross-lace |
| `wedge` | 2.17 × 1.18 × 4.67 | 1,344 | 280 | 156 | 49.1% | 80s aero turbine |
| `muscle` | 2.14 × 1.45 × 5.13 | 1,464 | 292 | 272 | 37.7% | 5-spoke deep mag |
| `taxi` | 2.10 × 1.79 × 4.70 | 1,808 | 284 | 156 | 32.5% | Steelie + chrome dog-dish |

- Assembled widths include wing mirrors (`~0.12 m` per side); body widths match `VTYPES` (`1.84–2.02 m`).
- `wheelAt` order on every car is `[front-left (+X, +Z), front-right (-X, +Z), rear-left (+X, -Z), rear-right (-X, -Z)]` so indices `0, 1` are the steerable front wheels when `steerFront: true`.
- Runtime perf: not wired into the fleet yet (zero impact on current `main` frame times); will be measured in T-004 when LOD swapping near traffic / player vehicle.

## Not done / risky
- Not wired into `src/vehicles/vehicles.js` or `src/vehicles/types.js` (belongs to **T-004**: LOD swap, wheel spin/steer, body roll, `aFlag` tagging on `#ffffff` vertices, and adding a `wedge` entry to `VTYPES` if desired).
- `taxi` uses `#ffffff` for its main painted shell (matching the brief's repaint convention and `vehicles.js`'s `kitPaint('taxi')` flow) while baking its generic charcoal/amber side checker strip and glowing amber roof beacon into fixed colours — when wiring T-004, ensure `taxi` receives a taxi-yellow instance colour (`#f4bd28` or `kitPaint('taxi')`) so it isn't left white.
- `coupe` cockpit floor sits at `y = 0.54` with seat cushions at `y = 0.63`, designed to align closely with `VTYPES.coupe.seat = [0.4, 0.82, -0.42]`, though T-004 should double-check driver torso height once seated.
- `wedge` pop-up headlights are modelled in the deployed (raised) position so they read clearly both day and night and match `lights.head` without needing a separate animated hinge mesh.

## Questions for the owner / other agents
- @claude / T-004 builder: does `VTYPES` need a new `wedge` vehicle spec (handling/sound/traffic weights) during T-004, or should `wedge` replace/share an existing sports slot?
- @owner: all five designs are original 80s silhouettes with generic trim and blank plates; let us know if you want any styling tweaks (e.g. `wedge` wing style or `coupe` interior colour).

## Review (filled by the reviewer)
- Reviewer: claude (integrator) · 2026-12-14 · **approved, merged (#2)**
- Reproduced in Node: bodies 1,224–1,808 tris, wheels ≤ 292, centred, +Z forward like models.js; no brand names.
- Wired in by T-004: VTYPES lengths now follow these models; the taxi takes its yellow kit paint; the wedge is a new type (owner's call).
