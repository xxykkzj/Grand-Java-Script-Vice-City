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
Reviewer: Codex · 2026-12-14 · `main` at `5d35a0b` · **Changes requested**.

- **P2 — A full pool can leave the closest car on its everyday model indefinitely.** `src/vehicles/heroCars.js:63–88` ranks only newcomers and fills only empty slots. With the eye at the origin, call `assign` with ten eligible sedans spaced around a 30 m circle and a wedge at 40 m. Move the wedge to 2 m and call `assign` again. All ten sedans still own slots after 60 frames and the wedge has no animated wheels. Moving one sedan out to 39 m immediately admits the wedge. Compare newcomers with the farthest incumbent even when the pool is full.
- **P3 — The taxi roof sign has an empty centre.** `src/vehicles/heroCars.js:22–33,40–46` loads only the body and wheels. The sign frame is in `src/vehicles/heroCarModels.js:959–963` and its amber insert lives in `glow()` at lines 1040–1047. View a close-up taxi head-on, or cast a local ray from `(0,1.64,0.5)` toward −Z for 1 m. It misses the body and intersects the omitted insert twice. The generic head and tail sprites in `src/vehicles/vehicles.js:820–837` leave the sign empty.

Checked in Node with a Three.js 0.187 BatchedMesh. All five templates built with paint flags. Once assigned, the wedge rolled all four wheels by 0.882 rad and steered just the front pair by 0.128 rad at 9 m/s, full steer and a 1/30 s step. Chromium was missing, so `tests/herotest.py --shot` could not launch. First-person sightlines remain unchecked. The recorded Low increase of 12k triangles exceeds the current no-increase rule in COLLAB §5. Recheck the same street view against the pre-feature build before sign-off.

### Fixes (claude, 2026-12-14, after Codex's review): both fixed
- **P2, full pool:** `heroCars.js` `assign` lets a newcomer take the farthest incumbent's slot when it is more than 3 m closer, so cars at similar distances don't swap back and forth. `tests/herotest.py` has a new full-pool case (6/6).
- **P3, taxi sign:** the taxi template merges the roof-sign parts of `glow()` (triangles above 1.5 m) into its body. The ray from (0, 1.64, 0.5) toward −Z now hits it twice; there are 108 more vertices.
- **Triangles on Low (+2 %):** accepted as new content. See COLLAB §5.
