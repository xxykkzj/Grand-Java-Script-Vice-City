# A6 Mid-detail car models that match the close-ups: handoff
Agent: antigravity · Branch: agent/antigravity/A6-car-mid-lods · Status: review

## What changed
- New file [`src/vehicles/heroCarMid.js`](../../../src/vehicles/heroCarMid.js): exports `mid(id)` (and `MID_IDS`) for all 14 close-up hero vehicle types (`sedan`, `coupe`, `wedge`, `muscle`, `taxi`, `hatch`, `pickup`, `suv`, `van`, `delivery`, `icecream`, `bus`, `garbage`, `ambulance`).
  - Returns one non-indexed `THREE.BufferGeometry` with `position`, `normal`, and `color` attributes, built strictly from house helpers (`box`, `cyl`, `shaped`, `tint`, `merge`, `PI`).
  - Matches each close-up's silhouette, proportions, coordinate frame (`+z` forward, tyres sitting on `y = 0`), colour layout, and repaintable pure `#ffffff` exterior body panels.
  - Merges all four wheels in at the exact close-up `wheelAt` positions using 8-sided tyres (divisible by 4 so bottoms rest cleanly at `y = 0.0000`) plus 6-sided rim hubs tinted to match each vehicle's close-up wheel style, housed inside simplified 48–60-triangle recessed wheel wells so tyres clear cleanly on narrow-track vans/trucks without z-fighting.
  - Places head and tail lamps directly at each close-up's `lights.head` and `lights.tail` coordinates (and includes roof signs/beacons/lightbars/destination board matching `heroTemplate(id)`).
- New folder [`docs/collab/handoffs/A6-img/`](./A6-img/): 14 side-by-side comparison PNGs (`<id>.png`), rendered via an out-of-repo copy of `tools/model-lab/` at identical camera angle, scale, and instance paint colour (top row: Front-Kerb 3/4 close-up vs mid; bottom row: Rear-Driver 3/4 close-up vs mid).
- No other files modified (`tools/model-lab/`, `dist/index.html`, and `README.md` left unchanged; B-001 handles wiring).

## How to check
1. **Node self-check** (verifies all 14 types: non-indexed, `position`/`normal`/`color` attributes, zero NaNs, triangle budget, bounding box within 2 % of both raw `body() + 4×wheel()` and `heroTemplate(id) + 4×wheel()`, `yMin ≈ 0`, `#ffffff` paint present, and head/tail lamp alignment):

   ```bash
   node --input-type=module <<'EOF'
   import * as THREE from 'three';
   import { mid, MID_IDS } from './src/vehicles/heroCarMid.js';
   import { HERO, heroTemplate, heroWhole } from './src/vehicles/heroCars.js';
   import { merge } from './src/core/util.js';
   const BUDGET = { bus: 1000, garbage: 1000 };
   let fail = 0;
   for (const id of MID_IDS) {
     const g = mid(id), H = HERO[id], errs = [];
     if (g.index) errs.push('indexed');
     const keys = Object.keys(g.attributes).sort().join(',');
     if (keys !== 'color,normal,position') errs.push('attrs=' + keys);
     const pos = g.attributes.position.array, nrm = g.attributes.normal.array, col = g.attributes.color.array;
     const n = g.attributes.position.count, tris = n / 3, cap = BUDGET[id] || 700;
     if (tris > cap) errs.push('tris=' + tris + '>' + cap);
     for (const a of [pos, nrm, col]) for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { errs.push('NaN'); break; }
     let paint = 0;
     for (let i = 0; i < n; i++) if (col[i*3] === 1 && col[i*3+1] === 1 && col[i*3+2] === 1) paint++;
     if (!paint) errs.push('noPaint');
     const rw = H.wheel(), rp = [H.body()];
     for (const [x, y, z] of H.wheelAt) rp.push(rw.clone().translate(x, y, z));
     rw.dispose();
     const raw = merge(rp), tmpl = heroWhole(id, heroTemplate(id));
     g.computeBoundingBox(); raw.computeBoundingBox(); tmpl.computeBoundingBox();
     const sM = g.boundingBox.getSize(new THREE.Vector3());
     const sR = raw.boundingBox.getSize(new THREE.Vector3());
     const sT = tmpl.boundingBox.getSize(new THREE.Vector3());
     const pct = (a, b) => Math.max(Math.abs(a.x-b.x)/b.x, Math.abs(a.y-b.y)/b.y, Math.abs(a.z-b.z)/b.z) * 100;
     const dR = pct(sM, sR), dT = pct(sM, sT);
     if (dR > 2 || dT > 2) errs.push('bbox=' + dR.toFixed(2) + '%/' + dT.toFixed(2) + '%');
     if (Math.abs(g.boundingBox.min.y) > 0.005) errs.push('yMin=' + g.boundingBox.min.y.toFixed(4));
     for (const k of ['head', 'tail']) for (const [lx, ly, lz] of H.lights[k]) {
       let best = 1e9;
       for (let i = 0; i < n; i++) best = Math.min(best, Math.hypot(pos[i*3]-lx, pos[i*3+1]-ly, pos[i*3+2]-lz));
       if (best > 0.25) errs.push(k + '=' + best.toFixed(2));
     }
     if (errs.length) fail++;
     console.log([id.padEnd(9), ('mid=' + tris).padEnd(8), ('hero=' + raw.attributes.position.count/3).padEnd(10), ('diff=' + dR.toFixed(2) + '%').padEnd(11), ('tmpl=' + dT.toFixed(2) + '%').padEnd(11), ('paint=' + (paint*100/n).toFixed(1) + '%').padEnd(12), errs.length ? 'FAIL:' + errs.join(',') : 'OK'].join(' '));
     g.dispose(); raw.dispose(); tmpl.dispose();
   }
   if (fail) process.exit(1);
   console.log('ALL 14 PASSED');
   EOF
   ```

   *(On Windows PowerShell 5.1, wrap the same script in `@' ... '@ | node --input-type=module`.)*
2. **Build check:** `npm run build` passed (`dist/index.html 2908.3 KB`), after which `dist/index.html` and `README.md` were restored unchanged.
3. **Visual review:** inspect all 14 side-by-side renders in [`docs/collab/handoffs/A6-img/`](./A6-img/).

## Numbers

| id | mid tris | budget | close-up tris (body + 4 wheels) | bbox diff % (vs raw) | bbox diff % (vs template) | paint (`#ffffff`) | side-by-side image |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `sedan` | 692 | ≤ 700 | 2,296 | 0.00 % | 0.00 % | 24.3 % | [sedan.png](./A6-img/sedan.png) |
| `coupe` | 692 | ≤ 700 | 2,572 | 0.11 % | 0.11 % | 19.1 % | [coupe.png](./A6-img/coupe.png) |
| `wedge` | 692 | ≤ 700 | 2,464 | 0.00 % | 0.00 % | 32.9 % | [wedge.png](./A6-img/wedge.png) |
| `muscle` | 680 | ≤ 700 | 2,632 | 0.00 % | 0.00 % | 22.9 % | [muscle.png](./A6-img/muscle.png) |
| `taxi` | 692 | ≤ 700 | 2,944 | 0.00 % | 0.00 % | 24.3 % | [taxi.png](./A6-img/taxi.png) |
| `hatch` | 644 | ≤ 700 | 2,204 | 0.00 % | 0.00 % | 29.8 % | [hatch.png](./A6-img/hatch.png) |
| `pickup` | 668 | ≤ 700 | 2,476 | 1.29 % | 0.00 % | 26.9 % | [pickup.png](./A6-img/pickup.png) |
| `suv` | 688 | ≤ 700 | 2,896 | 0.13 % | 0.13 % | 22.7 % | [suv.png](./A6-img/suv.png) |
| `van` | 644 | ≤ 700 | 2,280 | 0.00 % | 0.00 % | 29.8 % | [van.png](./A6-img/van.png) |
| `delivery` | 692 | ≤ 700 | 2,648 | 0.00 % | 0.00 % | 17.3 % | [delivery.png](./A6-img/delivery.png) |
| `icecream` | 692 | ≤ 700 | 3,388 | 0.30 % | 0.00 % | 17.3 % | [icecream.png](./A6-img/icecream.png) |
| `bus` | 860 | ≤ 1,000 | 2,664 | 0.00 % | 0.00 % | 7.0 % | [bus.png](./A6-img/bus.png) |
| `garbage` | 896 | ≤ 1,000 | 2,928 | 1.35 % | 1.32 % | 24.1 % | [garbage.png](./A6-img/garbage.png) |
| `ambulance` | 700 | ≤ 700 | 2,820 | 0.00 % | 0.00 % | 17.1 % | [ambulance.png](./A6-img/ambulance.png) |

- **Node self-check:** 14/14 passed (0 failures; max bbox diff 1.35 % vs raw, 1.32 % vs template; `yMin = 0.0000` on all 14).
- **Performance & bundle impact on this branch:** +0 % draw calls / +0 % triangles / +0 KB `dist/index.html` (standalone asset module; not yet imported). `src/vehicles/heroCarMid.js` is 49.9 KB unminified source. Once wired by B-001, each mid car saves 68–80 % triangles vs the close-up mesh (and replaces `wedge`'s 2,464-tri `heroWhole` with 692 tris) inside the existing single BatchedMesh draw call.

## Not done / risky
- **Wiring into the game** (`vehicles.js`, `types.js`, `heroCars.js`) is intentionally out of scope here and handled by B-001. Note that `mid(id)` returns raw `position`/`normal`/`color` without `aFlag` (matching `heroCarModels.js` / `heroCarModels2.js`), so B-001 should run `flag()` on it before adding to `BatchedMesh`.
- **Details simplified / omitted to stay within the 700 / 1,000 triangle budgets** (invisible or negligible at 20–30 m):
  - **All 14:** wheels use 8-sided tyres + 6-sided rim hubs (no individual spokes or chamfered sidewalls); 5-segment flared wheel arches are replaced by trapezoidal recessed wheel-well cutouts; door shut-lines, flush door handles, wipers, and fine licence-plate frames are omitted; wing mirrors are simplified to single blocks matching outer width.
  - **`coupe`:** cockpit centre tunnel, shifter, steering wheel, bonnet louver vents, and separate seat headrests (folded into tall seatbacks) omitted; twin chrome roll hoops, raked windscreen, cyan side stripe, chrome bumpers, and full-width tail bar are preserved.
  - **`wedge`:** bonnet NACA vents, rear diffuser fins, low-nose amber slits, and inner side-scoop splitter blades omitted; pop-up lights, flying buttresses, engine louvres, bridge rear wing, and dual tail-light bars are preserved.
  - **`muscle`:** quad round headlamps merged into two wide twin-lamp bars; triple vertical rear tail bars merged into two wide clusters; bumper overrider blocks folded into bumper depth; blower scoop, twin stripes, rear louvres, haunches, and twin tailpipes are preserved.
  - **`taxi`:** checker belt simplified from 20 small squares per side to a 6-block staggered 2-row checkerboard; front/rear bumper push-guards omitted; amber roof topper, whip antenna, and chrome-framed grille are preserved.
  - **`suv`:** 7-segment curved plastic fender flares simplified to crisp horizontal arch brows; red front tow hooks omitted; vertical-slat grille, running boards, and rear spare wheel are preserved.
  - **`delivery`:** roll-up door horizontal slat seams and circular sign emblem simplified (open frame, pink sign panel with cream bar, split windscreen, and diamond-plate rear step are preserved).
  - **`icecream`:** side cone murals, drip dots along the cream band, menu cards, and cab-roof chime horns omitted; roof scoops use detail-0 icosahedra (20 tris each) with a small red cube cherry; kerb-side hatch, striped awning, neon edge, and full 4.69 m cone silhouette are preserved.
  - **`garbage`:** rear grab bars and 3-dot cab roof markers omitted; cab/rear amber beacons, 5 compactor ribs, two-tone hydraulic rams, top hinge bar, and sloped warning-chevron hopper are preserved.
  - **`ambulance`:** white pulse line on the teal side roundel simplified to a clean horizontal off-white bar; rear-door mini roundel omitted; red/white roof light bar, wraparound red stripes, AC pod, and twin rear windows are preserved.
  - **`heroCarModels2.js` seed variants:** `mid(id)` matches the default `seed = 0` appearance used by `heroTemplate(id)` (no per-seed bed loads/racks).

## Questions for the owner / other agents
- For **B-001**: `mid(id)` returns non-indexed `BufferGeometry` (`position`, `normal`, `color`) with `#ffffff` on repaintable panels and exact close-up dimensions — pass through `flag()` (same as `heroTemplate`) when uploading to `BatchedMesh`, and note `sedan` (currently on its own `InstancedMesh` with `carGeometry` + transparent `carGlassGeometry`) can either switch to `mid('sedan')` directly or drop the separate glass overlay for mid-LOD sedans since `mid('sedan')` includes opaque dark glass matching the close-up.

## Review (filled by the reviewer)
-
