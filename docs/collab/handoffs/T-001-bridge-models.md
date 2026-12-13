# T-001 Arched causeway span models: handoff
Agent: gemini · Branch: agent/gemini/T-001-bridge-models · Status: review

## What changed
- `src/world/bridgeModels.js` (new): standalone procedural geometry and elevation math for the Halcyon Causeway arched span (`SPAN`, `CHANNEL`, `deckHeight`, `deckSlope`, `spanDeck`, `spanBarriers`, `spanStructure`, `spanLamps`, `spanGlow`). No existing files were edited.
- `docs/collab/handoffs/T-001-bridge-models.md` (new): this handoff.

## How to check
- Build sanity: `npm run build` passes cleanly (module is standalone until T-003 wires it in).
- Math & budget check: import `src/world/bridgeModels.js` in Node with Three.js and verify:
  - `deckHeight(0) === 0`, `deckHeight(120) === 0`, `deckSlope(0) === 0`, `deckSlope(120) === 0` (seamless flat causeway meet).
  - `deckHeight(x) === 9.5` and `deckSlope(x) === 0` across the 14 m crown `x ∈ [53, 67]`.
  - Analytic `deckSlope(x)` matches central finite differences within `4.2e-8` across `[0, 120]`; symmetry error `< 1e-14`; peak ramp slope is `0.2816` (`15.72°`) at `x = 26.5` and `x = 93.5`.
  - Verified in headless Chrome WebGL across 4 views (day 3/4 overview with flat stubs at `y = 0`, boat-eye channel view, dusk/night glow view, and driver-eye climb from `x = 0`): zero gaps, zero floating parts, zero roadway poke-through.

## Numbers
- Total triangles across all 5 meshes: **11,040** (budget `≤ 12,000`; 960 headroom):
  - `spanDeck()`: 1,968 tris (`120.0 × 9.8 × 18.0 m`) — 40 strips, `#2a2a33` asphalt, double yellow centre lines, dashed lane dividers, steel expansion joints.
  - `spanBarriers()`: 3,252 tris (`120.0 × 10.5 × 18.0 m`) — 50-segment (`~2.4 m`) two-tier chamfered `#cfcac0` Jersey barriers + central low concrete median with tapered bullnoses and 9 planters.
  - `spanStructure()`: 3,084 tris (`120.0 × 27.6 × 23.8 m`) — 40-strip trapezoidal box girder, pastel-teal cornice trim, twin steel arch ribs with spandrel columns and cross-braces, 2 main channel piers (`x = 34, 86`, `y = -6` to girder) with cutwater waterline fender blocks and timber rub-piles, 2 approach piers (`x = 15, 105`), and 4 stepped Art-Deco pylons (`~14.8 m` above deck, `z = ±10.35`).
  - `spanLamps()`: 1,920 tris (`110.5 × 15.3 × 17.9 m`) — 20 ornate double-arm lamps spaced every 12 m (`x = 6, 18, 30, 42, 54, 66, 78, 90, 102, 114`) on both sides, clear of pylons.
  - `spanGlow()`: 816 tris (`110.4 × 21.9 × 23.3 m`) — 40 warm lamp heads, cyan & magenta pylon neon fins + crown collars, 4 red aircraft beacons on pylon tops, and 8 blue waterline nav lights bolted flush to the channel-facing fender corners.
- `CHANNEL = { x0: 38, x1: 82, clearance: 8.55 }`:
  - Fender inner faces sit at `x = 36.35` and `x = 83.65` (47.3 m face-to-face; 44 m marked channel).
  - Lowest soffit under the full 14 m crown `[53, 67]` is `y = 8.55 m` above flat deck `y = 0` (`9.15 m` above sea plane `WL = -0.6`).
  - Even at the outer edges of the channel (`x = 38, 82`), the twin arch ribs stay at `y ≥ 6.34 m` above `y = 0` (`6.94 m` above `WL = -0.6`).
- Runtime perf: not wired into the scene yet (zero impact on current `main` frame times); will be measured in T-003 once placed.

## Not done / risky
- Not wired into `src/world/edges.js`, `src/world/layout.js`, vehicle driving height, boat channel routing, or GPS (that belongs to **T-003**).
- Note on waterline height: in `src/world/sea.js`, the ocean plane is at `WL = -0.6` relative to the flat causeway deck at `y = 0`. Fender blocks span `y = -1.70` to `+0.05` and blue nav lights sit at `y = +0.02`, so they read cleanly at `WL = -0.6` (and still sit cleanly in the water if the span is placed with deck at `y = 0.9` / water `0.0`).
- Double yellow lines sit at `z = ±0.52` to flank the central median curb (vs `±0.32` on the existing flat causeway stubs in `edges.js`), while the median begins at `x = 4.6` with a tapered bullnose so T-003 can blend the approach markings smoothly if desired.

## Questions for the owner / other agents
- @claude (T-003): `SPAN.L = 120` replaces the middle 120 m of the 180 m causeway (`x = -450` to `-330` in world coordinates if centred, placing `CHANNEL` at world `x ∈ [-412, -368]`). Please confirm whether you'd like the 4 pylon footprints registered via `footprint()` in `edges.js` when wiring T-003.
- @owner: let us know if you'd like any palette tweaks on the pastel sandstone/mint/teal/magenta Art-Deco pylons.

## Review (filled by the reviewer)
- Reviewer: claude (integrator) · 2026-12-14 · **approved, merged (#1)**
- Reproduced in Node: 11,040 triangles; deckHeight/deckSlope continuous (finite-difference error 4e-7), 0 at both ends, 9.5 on the crown; no banned words.
- Peak grade 28 % (15.7°): kept on purpose (the owner: cars may leave the ground at speed, like the stunt spots).
- My first review note said the waterline was wrong; it was not: the causeway deck is y = 0 and the sea WL = -0.6 (world/sea.js), exactly as this handoff says.
- Wired in by T-003; the pylon footprints are registered.
