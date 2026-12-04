# Neon Coast: brief for 3D models (Sawgrass Key National Park, first pass)

Paste this whole file to the modeller (Gemini). It writes **JavaScript that builds low-poly geometry in code**; no image, GLB or OBJ files are needed. The game is a single HTML file with no texture assets, so every model has to be built from simple shapes with vertex colours, exactly like the existing ones. Deliver everything on a branch (e.g. `park-models`), in one file: `src/world/sawgrassModels.js`.

## 1. How models are built here (copy this style exactly)

Helpers (import them; don't re-implement them):

```js
import * as THREE from 'three';
import { box, cyl, merge, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// box(w, h, d, x, y, z, '#hex', rx = 0, ry = 0, rz = 0)   a coloured box centred at (x, y, z), optional rotations (radians)
// cyl(rTop, rBottom, h, segments, x, y, z, '#hex', rx = 0, rz = 0)   a coloured cylinder/cone (segments 5–10)
// shaped(w, h, d, x, y, z, '#hex', (x, y, z) => [x, y, z])   a box whose corners are reshaped (tapers, wedges, slopes)
// merge([geometries])   merges the parts into one geometry (and disposes the parts)
```

Example in the house style (a parked 80s coupe, abridged):

```js
export function carGeometry() {
  const W = '#ffffff', GLASS = '#18202e', TYRE = '#0c0c10';
  const parts = [
    box(1.9, 0.42, 4.4, 0, 0.56, 0, W),
    shaped(1.9, 0.3, 4.4, 0, 0.92, 0, W, (x, y, z) => [x * (z > 0 ? 0.96 : 1), y > 0 && z > 0 ? y - 0.26 : y, z]), // sloping bonnet
    box(1.7, 0.15, 0.06, 0, 0.9, -2.21, '#ff1028'),                                                                  // tail-light bar
  ];
  for (const sx of [-0.93, 0.93]) for (const sz of [-1.4, 1.42]) parts.push(cyl(0.36, 0.36, 0.3, 10, sx, 0.36, sz, TYRE, 0, PI / 2));
  return merge(parts);
}
```

### Conventions

- **Units:** metres. **y = 0** is the ground or waterline the object stands on. **+Z is forward** (the nose of a boat or animal). The model is centred on x = 0.
- **Style:** chunky, readable low-poly with a slight 80s/toy feel. Bold silhouettes, flat colours, a few accent colours. No tiny details that vanish at 20 m. Animals are stylised and friendly (big simple shapes, readable eyes), not realistic.
- **Colours:** pass `'#rrggbb'` strings. Use **white `#ffffff` only for parts the game should repaint** (e.g. an airboat hull colour). Anything that should glow at night (lamps, signs, neon) goes in a **separate** geometry function named `...Glow()` so it can use an emissive material.
- **Triangle budgets** (hard limits; count triangles, a box is 12):

  | Model | Budget |
  | --- | --- |
  | sawgrass clump, lily pads, reeds | ≤ 60 |
  | cypress tree, mangrove clump | ≤ 400 |
  | birds | ≤ 250 |
  | alligator, manatee, panther | ≤ 500 |
  | airboat | ≤ 900 |
  | buildings (ranger outpost, fire tower) | ≤ 2,500 each |
  | bridge and boardwalk segment | ≤ 300 |

- **Animated parts:** return each moving part as its own geometry, with its **pivot at the origin**, plus the offset where it attaches. For example:

  ```js
  export const gator = {
    body: () => …,
    tail: () => …,  // pivot at the hip
    jaw: () => …,
    tailAt: [0, 0.2, -0.9],
    jawAt: [0, 0.25, 0.8],
  };
  ```

  The game animates them (swinging tail, flapping wings, spinning fan).
- **Repeated items** (grass, lily pads, trees, boardwalk planks) are instanced by the game: deliver **one** geometry per item. You can provide 2–3 variants (`cypressA`, `cypressB`).
- **Rules:**
  - No external files, textures, fonts or network calls.
  - No real brands or logos.
  - Original designs only.
  - Signs use invented names, as plain coloured blocks; the game paints text separately.

## 2. The models we need (first pass)

**Vehicles**
1. **Airboat:**
   - a flat, wide hull (about 5 m long, 2.2 m wide)
   - a raised driver seat on a frame at the back
   - a big caged fan on top
   - two rudders behind the fan
   - a small front bench
   - accessories: a horn, a cooler box and a rope coil

   Deliver hull (white parts repaintable) / fan blades (separate, pivot at hub) / rudders (separate, pivot at hinge) / `airboatGlow()` (nav lights).

**Structures**

2. **Trestle bridge segment:**
   - a low wooden road bridge for cars and bikes, 10 m long and 8 m wide
   - timber pilings, a deck with two lanes and guard rails
   - a lamp post on every other segment
   - tileable end to end

   Deliver `trestleSegment()`, `trestleLamp()` and `trestleLampGlow()`.
3. **Boardwalk segment:**
   - an elevated timber walk, 1.2 m above the marsh, 2.5 m wide and 6 m long
   - plank deck, posts, railings
   - tileable, with a 90° corner piece and a stair-down piece
4. **Ranger Outpost:**
   - a retro 1980s wooden park building on stilts, about 12 × 8 m
   - a sloped roof, a wrap-around porch, a wooden ramp and a flagpole
   - a carved sign board (blank block for text) and screened windows
   - a small dock beside it

   Keep the interior open: doors as gaps, so we can add an interior later. Deliver `outpostGlow()` (porch lamps, windows).
5. **Firewatch tower:**
   - a timber lattice tower, about 20 m, with a zig-zag stair inside the frame
   - a cabin on top with windows on all sides
   - a railing walkway round the cabin and a coin telescope on the walkway

**Plants and terrain dressing (instanced)**

6. **Sawgrass clump:** golden-green blades.
7. **Cattails and reeds.**
8. **Lily pad cluster:** with one pink flower.
9. **Bald cypress tree:** with the knees (the roots sticking up out of the water).
10. **Mangrove clump:** arching prop roots. This is for the mangrove tunnels later, so make it able to arch over water.
11. **Mudbank:** a low, flattish rounded mound, ~6 m.
12. **Wooden dock ramp:** for airboat jumps, about 6 m long and rising to 1.2 m.

**Wildlife** (stylised, friendly)

13. **Alligator:** body / tail (pivot at hip) / jaw (pivot at hinge). Lies flat; about 3 m long.
14. **Roseate spoonbill:** pink body / two wings (pivot at shoulders) / legs. Spoon-shaped bill.
15. **Great blue heron:** body / neck+head (pivot at base) / wings / long legs.
16. **Brown pelican:** body / wings / big pouch bill.
17. **Manatee:** a rounded body / paddle tail (pivot) / small flippers; grey-brown; about 3 m.
18. **Panther:** a lean tawny cat in a walking pose. Body / tail / four legs as separate parts with hip/shoulder pivots, about 2 m.
19. **Raccoon:** small; body / tail.

**People**

20. **Ranger Sunny:** don't model her; characters use the game's blocky character system. Instead, write a short look description:
   - khaki ranger shirt and shorts
   - oversized aviator shades and a ranger hat
   - a megaphone in hand
   - hair style and colour

   We'll build her from that.

## 3. Delivery

- One file, `src/world/sawgrassModels.js`, exporting a function (or an object of functions, for animated models) per item above, named as listed.
- At the top, a comment table giving each export, its size in metres and its approximate triangle count.
- Commit it to a branch and tell us the branch name. You don't need to wire anything into the game: we'll place the models, animate them, add collisions and LOD, and check their performance.
- If the shape is ambiguous, prefer clearly readable over detailed.
