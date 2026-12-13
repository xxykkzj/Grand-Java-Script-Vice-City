# T-004 Close-up hero cars in game: handoff
Agent: claude · Branch: main (integrator) · Status: merged

## What changed
- `src/vehicles/heroCars.js` (new): a pool of 10 slots in the vehicles' BatchedMesh. Each slot is a hero body plus four wheels, handed to the nearest eligible cars within 34 m. The wheels roll with the road speed; the front pair steers, following the driver's input or the car's turn rate. Paint and damage darkening go through aFlag and the instance colour, as for the kit cars.
- `src/vehicles/vehicles.js`: builds the layer; the everyday models of sedan-family types are stretched to the hero lengths; the render loop swaps a car to its close-up. Patrol cars are left out, because their light-bar kit fits the everyday sedan. Adds `vehicles.heroStats()`.
- `src/vehicles/types.js`:
  - New length/width values: coupe 4.49, muscle 5.13, taxi 4.70 × 2.10.
  - New `wedge` type: its everyday model is the hero body with its wheels fixed in place. It is in traffic (×2 at night) and in the parked and spare mixes.
- `src/game/parking.js`: the wedge joins the spare-car pool.

## How to check
- `python3 tests/herotest.py --shot` (5 checks, plus a screenshot of the five types)

## Numbers
- Draw calls unchanged (everything is in the existing batch). At most 10 × (body + 4 wheels) extra, about 30k triangles in the worst case.
- Street view: Low 605k → 617k triangles (+2 %), High 676k → 700k (+3.6 %).

## Not done / risky
- (Fixed 2026-12-14: dents are now unified. The sedan's dent shader is shared (`DENT_GLSL` in vehicles.js) and the batch reads each instance's dent from a small texture, so kit cars and close-ups dent too.)
- Seat and eye heights for the wedge are first guesses; check them in first person.

## Review (filled by the reviewer)
-
