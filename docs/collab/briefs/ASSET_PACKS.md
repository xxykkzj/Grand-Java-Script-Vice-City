# Asset packs: 3D models for Antigravity / Gemini

The owner wants Antigravity to focus on **3D models and world building**. Each pack below is **new files only**, so packs never conflict with each other or with wiring work. Codex (or the lead) wires a pack in afterwards as a separate task.

## Common rules (all packs)
- **House style** (`docs/MODEL_BRIEF.md`): procedural low-poly in code (`box`, `cyl`, `shaped`, `merge` from `src/core/util.js` and `src/vehicles/models.js`), vertex colours, no textures. Pure `#ffffff` means "takes the paint/instance colour".
- **One module per pack** exporting plain functions that return `BufferGeometry` (non-indexed, attributes position, normal, color), plus small metadata objects.
- **Frames:**
  - Props stand on y = 0, with their origin at the footprint centre and the front facing +z.
  - Vehicles follow `src/vehicles/heroCarModels.js` exactly (body without wheels, `wheel()`, `wheelAt`, `steerFront`, `glow()`, `lights`), with +z forward.
- **Original IP only:** no real brands, logos, characters, or replicas of real vehicles or buildings.
- **Proof in the handoff:**
  - a triangle count per model;
  - 2–4 screenshots from `tools/model-lab/`, in `docs/collab/handoffs/<task>-img/`;
  - a note on what each model is for.
- **Determinism:** a `seed` argument gives variants (colours, signs, small parts); the same seed gives the same geometry.

## A1: hero cars, part 2 (`src/vehicles/heroCarModels2.js`)
Close-up models for the types that still use kit or stand-in models: **hatch, pickup, suv, van, delivery, icecream, bus, garbage, ambulance**. Same interface as `heroCarModels.js`.
- **Budget:** body ≤ 3.5k triangles (bus/garbage ≤ 5k), wheel ≤ 300.
- **Proportions:** keep each type's current length and width (`src/vehicles/types.js`) within ±5 %, unless the handoff argues otherwise.
- Wiring later: add them to `HERO` in `heroCars.js`.

## A2: waterfront kit (`src/world/waterfrontModels.js`)
Seawall and harbour detail for the causeway and the old town's and the key's edges (this replaces the old T-005 model part):
- seawall segments (straight, corner, stairs down to the water);
- railings and bollards;
- mooring cleats, buoys, a small lighthouse or harbour light;
- fishing-pier pilings, a bait stand, benches, a tide gauge;
- lifebuoy stands, warning signs (invented text).

Budget: at most 1.5k triangles per piece; the lighthouse at most 5k.

## A3: 80s street props (`src/world/streetPropModels.js`)
First check what `src/world/props.js`, `details.js` and `streetscape.js` already draw, and don't duplicate it. Then fill the gaps, for example:
- payphone booths, newspaper boxes, vending machines;
- a neon bus shelter, a street-food cart, a mailbox;
- a fire hydrant variant, a parking meter, a sandwich-board sign;
- an arcade cabinet for outdoor fronts, a phone pole with wires, a skateboard rail.

Budget: at most 800 triangles per prop.

## A4: new-district landmarks
Wait for D-001 and the owner's pick; the lead will write this pack's brief then.
