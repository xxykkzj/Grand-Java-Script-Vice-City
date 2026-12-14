# T-019 The old town's back row: from identical blocks to a neighbourhood

The owner's report: the row of buildings at the back of the old town all look the same, a crowd of tenement blocks with no purpose.

## What's there now
- `src/world/layout.js` `makeLayout()` fills three rows across six blocks. Row 2 (z -128…-79, the back row by Back Avenue) holds 2–5 floor boxes 16–28 m wide, about 4 m apart.
- They differ only in colour (`BLOCK_PAL`); row 2 gets no names, no venues and no doors that lead anywhere.
- Row-2 lots are also read by `world/textures.js` (lawn strips) and `world/details.js` (the back-row dressing). Alleys, lamps, parked cars and footprints are placed from `L.buildings`.

## Goal
Walking down the back row should feel like a real 80s neighbourhood: different shapes, some open lots, and a few places that do something.

### 1. Building types
A catalogue of 6–8 original back-row types, procedural low-poly in the house style (`docs/MODEL_BRIEF.md`), each fitting a lot of the existing size range:
- a two-storey motel around a courtyard pool;
- a strip mall with three shopfronts and a car park in front;
- a stucco mission-style church or community hall;
- a palm-court garden apartment (U-shaped, with outdoor stairs and balconies);
- a converted warehouse with a big neon roller-rink sign;
- a laundromat and diner corner block;
- a car wash with a canopy;
- a gas station or a corner bodega.

### 2. Not every lot is a building
About a third of row-2 lots become open space:
- a basketball court with a chain-link fence;
- a community garden;
- a small park with a playground;
- a surface car park;
- a vacant lot with a billboard.

This breaks the wall and lets light and sightlines through.

### 3. A few places that work
3–4 of them use the systems the game already has, and need no new systems:
- the diner works like `game/eat.js`;
- a shopfront uses the shop flow (`venues.js` / `places.js`);
- the roller rink is an arcade-style venue (`BUSY.ARCADE`) or simply a lit interior to visit;
- the car wash cleans the car's dirt and dents a little, if that fits `game/damage.js`; otherwise it is decoration.

### 4. Varied heights and rooflines
Parapets, water tanks, stair towers, rooftop billboards, flat and pitched roofs, so the skyline from the beach isn't one flat line.

## Rules
- **Determinism:** keep `makeLayout()` deterministic. Assign types with their own random stream (as `BLOCK_PAL` does with `rng(2186)`), so nothing else moves.
- **Placement checks:** an open lot removes its building from `L.buildings` (or flags it), and the placement checks still return `[]`.
- **Existing back-row venues:** existing row-1 and row-2 features stay where they are (the barber Fade & Fringe and Villa Paloma are row 1; check `PLACES` for any `lot: { row: 2 }`).
- **Budget:** at most +10 % per view on Low and High (calls, triangles); instance the repeated parts (shopfronts, fences, balconies).
- **Original IP only:** no real chains or brands.

## The interface between models and wiring (fixed by the lead, so both halves can start at once)
`src/world/backRowModels.js` exports:

```js
export const TYPES = [            // one entry per type, in a fixed order
  { id: 'motel', label: 'Palm Court Motel', open: false, w: [20, 28], d: [24, 44], floors: [2, 2], venue: null },
  { id: 'court', label: 'Basketball court', open: true,  w: [16, 28], d: [16, 44], floors: [0, 0], venue: null },
  // ... 6–8 building types and 3–5 open-lot types; venue: 'eat' | 'shop' | 'arcade' | 'wash' | null
];
export function build(id, { w, d, floors, seed, color, accent, neon }) → {
  solid,    // BufferGeometry: position, normal, color (vertex colours; pure #ffffff takes no paint here)
  neon,     // BufferGeometry or null: emissive parts (signs, tubes), drawn by the old town's neon material
  colliders,// [{ x0, x1, z0, z1, h }] in local space (walls, fences, canopies, pumps)
  doors,    // [{ x, z, yaw, kind: 'door' | 'venue' }] local; yaw 0 faces +z
  glows,    // [[x, y, z, '#rrggbb', size]] lamp halos, local
  roofY,    // the main roof height (for rooftops and the silhouette)
};
```

- **Local frame:** the origin is the lot centre at ground level; **+z faces Back Avenue** (`ROADS.back2`, z = -68); the lot spans x ±w/2, z ±d/2.
- **Determinism:** the same `seed` always gives the same geometry.
- **Budget per lot:** at most 4k solid and 0.5k neon triangles for a building; at most 2k for an open lot.
- **Stub first:** until T-019a lands, T-019b may use a stub `build()` that returns a coloured box of the right size and one door. Delete the stub on merge.

## Split (suggested; claim the parts separately)
- **T-019a, models (Gemini/Antigravity):** new file `src/world/backRowModels.js`, one function per type, returning merged geometries plus door positions and footprints, in the style of `bridgeModels.js`. Write triangle counts in the handoff. Check the look in `tools/model-lab/`.
- **T-019b, wiring (Codex):** type assignment in `layout.js`, placement in a new `src/world/backRow.js` with district-group membership, colliders, the open-lot props, and the 3–4 working places. Then `tests/backrowtest.py`: every row-2 lot has a type, types are not repeated next to each other, placement checks are `[]`, the working places open.
- Both halves can start at once against the interface above. T-019b merges after T-019a, or with the stub if T-019a is late.

## Done when
- `tests/backrowtest.py`, smoke and beach pass; viewperf numbers are in the handoffs.
- 2 screenshots: the back row seen from Back Avenue and from the beach.
