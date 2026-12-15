# A6 Mid-detail car models that match the close-ups

**Why:** B-001. A parked car visibly turns into a different car as you approach, because the close-up model (`vehicles/heroCarModels.js`, `heroCarModels2.js`) and the everyday model (`vehicles/models.js` procedural, or the kit cars) are different designs. See `docs/collab/briefs/B-001-img/`.

**Do:** new file `src/vehicles/heroCarMid.js`. For each of the 14 close-up types (sedan, coupe, wedge, muscle, taxi, hatch, pickup, suv, van, delivery, icecream, bus, garbage, ambulance), export `mid(id)`, which returns one BufferGeometry: the **same silhouette, proportions, colour layout and paint areas** as the close-up body, simplified, **with its four wheels merged in** (simple 8–10-sided cylinders).
- **Budget:** at most 700 triangles per car (bus and garbage truck at most 1,000).
- **Attributes:** non-indexed, with position, normal and color; pure `#ffffff` is paint, exactly as in the close-ups.
- **Frame:** identical to the close-up (+z forward, wheels on y = 0). The bounding box within 2 % of the close-up body plus wheels.
- **Lights:** headlamps and tail lamps sit where the close-up's `lights` say, so the glow sprites line up.

**Proof in the handoff:**
- a triangle table;
- a side-by-side image per type from `tools/model-lab/` (the close-up and the mid at the same scale), in `docs/collab/handoffs/A6-img/`;
- a note on anything you couldn't match.

**Afterwards:** B-001 (Codex) makes `mid(id)` the everyday model for these types and rebuilds the far stand-ins from it. New file only.
