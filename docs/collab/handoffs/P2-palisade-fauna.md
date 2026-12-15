# P2 Palisade Heights wildlife models: handoff
Agent: antigravity · Branch: agent/antigravity/P2-palisade-fauna · Status: review

## What changed
- Added `src/world/palisadeFaunaModels.js` with six original Palisade Heights wildlife species plus two companion pieces, built in the same procedural low-poly vertex-colour style and part/pivot layout as `src/world/sawgrassModels.js` and `src/world/sawgrassModels2.js`, and directly compatible with `src/actors/parkfauna.js`'s vertex shader unchanged:
  - **`osprey`** (`body`, `head`, `wingLeft`, `wingRight`, `legs` + `*At` offsets): ~1.65 m wingspan M-crooked gull-angled wings with splayed primary fingers, dark carpal spot, bandit eye-stripe, hooked beak, and seeded mantle/necklace colour variation; plus **`ospreyNest(seed)`** (woven driftwood stick platform nest with inner grass cup at `y ≈ 0.27` for the radio mast top).
  - **`falcon`** (peregrine falcon — `body`, `head`, `wingLeft`, `wingRight`, `legs` + `*At` offsets): ~1.03 m wingspan swept pointed scythe wings, dark charcoal helmet & malar stripes, yellow cere/eye-ring/legs, barred cream breast; supports spread flight (`aAct.w = 0`), high-speed stoop (`aAct.w ≈ 0.72, aAct.z ≈ -0.25, aAct.y ≈ 1.35`), and cliff-perched fold (`aAct.w = 1`) through the unchanged `parkfauna.js` shader.
  - **`iguana`** (green iguana — `body`, `head`, `tail`, `legFL`, `legFR`, `legBL`, `legBR` + `*At` offsets): ~1.47 m length with 7-segment banded whip tail (`TAIL` → `aAct.x` yaw), spiky dorsal crest, hanging throat dewlap, cheek shield (`JAW` → `aAct.y` head nod independent of tail), and 4 scurry legs (`LFL..LBR` → `aAct.z/w`); seeded variation includes emerald/lime and sunlit orange-crest morphs.
  - **`tortoise`** (gopher tortoise — `body`, `head`, `legFL`, `legFR`, `legBL`, `legBR` + `*At` offsets) + **`tortoiseTucked(seed)`**: ~0.30 m domed scute carapace, shovel-shaped digging forelegs (`LFL..LBR` → `aAct.z/w`), extendable head (`NECK` → `aAct.x` pitch), plus a dedicated `tortoiseTucked(seed)` pose resting flat on `y = 0` with armored forelegs folded across the front shell opening.
  - **`monarch`** (monarch butterfly — `body`, `wingLeft`, `wingRight` + `*At` offsets): ~11 cm wingspan orange wings with bold black borders and off-white apical spots, lean geometry for a single instanced swarm cloud (`aAct.w = 0`, `aAct.z` flaps `-0.35..1.25` or holds wings folded upright at `1.32`).
  - **`swallow`** (cliff swallow — `body`, `wingLeft`, `wingRight` + `*At` offsets): ~32 cm wingspan swept sickle wings, cream forehead patch, chestnut throat, glossy steel-blue back, peach-ochre rump, square tail; `wingLeftAt[1] = 0.068` keeps folded wings safely above `y = 0`.
  - Exported `PART` (exact `parkfauna.js` part tag table), `SPECIES`, `rigged(parts)`, and `palisadeRigs(seed = 0)` so T-026 can either call `palisadeRigs(seed)` directly or assemble parts manually with `parkfauna.js`'s `rigged()`.
- Added visual inspection screenshots in `docs/collab/handoffs/P2-img/`:
  - `01-scale-lineup.png`: all six species + nest + tucked tortoise beside a 1.80 m scale figure.
  - `02-raptors-poses.png`: osprey (soaring, perched on nest, dive) and peregrine falcon (spread, stoop, perched) animated via the `parkfauna.js` shader.
  - `03-reptiles-poses.png`: green iguana (sunbathing seed 0 vs alert/tail-whip orange-crest seed 3) and gopher tortoise (plodding, grazing, tucked).
  - `04-small-fliers-poses.png`: macro view of monarch butterfly (spread, flap up, perched wings-up) and cliff swallow (glide, downstroke, perched).

## How to check
1. Run the Node self-check across seeds 0–15 (verifies Sawgrass part attributes `position,normal,color`, `parkfauna.js` rigged attributes `position,normal,color,aPart,aPivot`, no NaN/Inf, unit normals, no `#ffffff`, byte-exact determinism, seeded colour variety, and triangle budgets):
```bash
node --input-type=module -e "
import * as M from './src/world/palisadeFaunaModels.js';
import * as SM from './src/world/sawgrassModels.js';
const sawAttrs = Object.keys(SM.heron.body().attributes).sort().join(',');
const rigAttrs = ['aPart', 'aPivot', 'color', 'normal', 'position'].join(',');
const BUDGET = { osprey: 1200, ospreyNest: 1200, falcon: 1200, iguana: 1200, tortoise: 1200, tortoiseTucked: 1200, monarch: 300, swallow: 300 };
let checks = 0;
const summary = {}, colorHashes = {};
for (let seed = 0; seed <= 15; seed++) {
  const rigsA = M.palisadeRigs(seed), rigsB = M.palisadeRigs(seed);
  for (const [name, gA] of Object.entries(rigsA)) {
    const gB = rigsB[name];
    if (gA.index !== null) throw new Error(name + ' is indexed');
    if (Object.keys(gA.attributes).sort().join(',') !== rigAttrs) throw new Error(name + ' bad rig attrs');
    for (const [k, sz] of [['position',3],['normal',3],['color',3],['aPart',1],['aPivot',3]]) {
      const a = gA.attributes[k], b = gB.attributes[k];
      if (a.itemSize !== sz || a.array.length !== b.array.length) throw new Error(name + '.' + k + ' mismatch');
      for (let i = 0; i < a.array.length; i++) {
        if (!Number.isFinite(a.array[i]) || a.array[i] !== b.array[i]) throw new Error(name + '.' + k + ' invalid at ' + i);
      }
    }
    const nrm = gA.attributes.normal.array, col = gA.attributes.color.array;
    for (let i = 0; i < nrm.length; i += 3) {
      if (Math.abs(Math.hypot(nrm[i], nrm[i+1], nrm[i+2]) - 1) > 0.02) throw new Error(name + ' bad normal');
      if (col[i] > 0.995 && col[i+1] > 0.995 && col[i+2] > 0.995) throw new Error(name + ' pure #ffffff');
    }
    const tris = gA.attributes.position.count / 3;
    if (tris > BUDGET[name]) throw new Error(name + ' over budget: ' + tris);
    if (seed === 0) {
      gA.computeBoundingBox(); const bb = gA.boundingBox;
      summary[name] = { tris, size: [bb.max.x-bb.min.x, bb.max.y-bb.min.y, bb.max.z-bb.min.z].map(v=>v.toFixed(2)).join('x'), minY: bb.min.y.toFixed(3), parts: [...new Set(gA.attributes.aPart.array)].sort((a,b)=>a-b).join(',') };
    }
    let h = 0; for (let i = 0; i < col.length; i += 17) h = (h * 31 + Math.round(col[i] * 1000)) | 0;
    (colorHashes[name] ||= new Set()).add(h);
    gA.dispose(); gB.dispose(); checks++;
  }
  for (const name of M.SPECIES) {
    const sp = M[name];
    for (const [k, fn] of Object.entries(sp)) {
      if (typeof fn !== 'function') continue;
      const g = fn(seed);
      if (Object.keys(g.attributes).sort().join(',') !== sawAttrs) throw new Error(name + '.' + k + ' bad part attrs');
      if (k !== 'body' && (!Array.isArray(sp[k + 'At']) || sp[k + 'At'].length !== 3)) throw new Error(name + '.' + k + ' missing *At');
      g.dispose(); checks++;
    }
  }
}
console.log('ALL CHECKS PASSED:', checks, 'geometries across seeds 0..15');
console.table(Object.fromEntries(Object.entries(summary).map(([k, v]) => [k, { ...v, seedVariants: colorHashes[k].size }])));
"
```
2. Run `npm run build` (passes with 0 errors), then restore `dist/index.html` and `README.md`.
3. Inspect the 4 screenshots in `docs/collab/handoffs/P2-img/`.

## Numbers
- **Self-check result:** 592/592 geometry checks passed across seeds 0–15 (0 NaN, 0 `#ffffff`, 0 inverted/non-unit normals, 100% deterministic).
- **Per-species geometry counts and dimensions (seed 0):**

| Export | Tris | Budget | Size (W × H × D m) | `minY` (m) | `aPart` tags | Seed variants (0–15) |
| --- | ---: | ---: | --- | ---: | --- | ---: |
| `osprey` | 552 (540–552 across seeds) | ≤ 1,200 | 1.65 × 0.61 × 0.73 | 0.000 | `0,3,4,5,6` | 16 |
| `ospreyNest` | 384 | ≤ 1,200 | 1.38 × 0.41 × 1.39 | 0.000 | `0` | 12 |
| `falcon` | 480 | ≤ 1,200 | 1.03 × 0.42 × 0.52 | 0.000 | `0,3,4,5,6` | 16 |
| `iguana` | 636 | ≤ 1,200 | 0.44 × 0.29 × 1.47 | 0.000 | `0,1,2,7,8,9,10` | 16 |
| `tortoise` | 476 | ≤ 1,200 | 0.27 × 0.20 × 0.43 | 0.000 | `0,6,7,8,9,10` | 16 |
| `tortoiseTucked` | 308 | ≤ 1,200 | 0.25 × 0.15 × 0.34 | 0.000 | `0` | 16 |
| `monarch` | 252 | ≪ 1,200 | 0.11 × 0.01 × 0.06 | 0.011 | `0,3,4` | 16 |
| `swallow` | 216 | ≪ 1,200 | 0.32 × 0.10 × 0.20 | 0.000 | `0,3,4` | 16 |

- **Build & perf:** `npm run build` passed (`dist/index.html` 2908.3 KB, restored unchanged). Models are not yet wired into the game (T-026 owns integration), so live frame draw-call / triangle delta on this PR is **0 / 0 (+0 % on Low and High)**. Minified module size of `src/world/palisadeFaunaModels.js` alone is **17.60 KB**.

## Not done / risky
- Not wired into the game scene or behaviour loop (intentionally left for T-026 per brief).
- For `monarch`, T-026 must keep `aAct.w = 0` (the `parkfauna.js` bird wing-fold shader subtracts `0.04 * aAct.w` in Y, which is sized for birds rather than a 10 cm butterfly); butterfly wing-clapping and perched wings-up both use `aAct.z` (`-0.35..1.32`) with `aAct.w = 0`.
- For `tortoise` tucking, `tortoiseTucked(seed)` is provided as a clean companion static pose (`y = 0` plastron on the lawn, forelegs folded across the front aperture) so T-026 can swap an instance between `tortoise` and `tortoiseTucked` without altering `parkfauna.js`'s shader.

## Questions for the owner / other agents
- For T-026: `iguana.head` uses `PART.JAW` (`aAct.y`) rather than `PART.NECK` (`aAct.x`) specifically so head nodding (`aAct.y`) stays independent of lateral tail whipping (`PART.TAIL` on `aAct.x`) in `parkfauna.js`'s existing shader. Confirm this matches your planned state machine.

## Review (filled by the reviewer)
-
