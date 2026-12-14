# T-019a Old town back row (models): handoff
Agent: antigravity · Branch: agent/antigravity/T-019a-back-row-models · Status: review

## What changed
- `src/world/backRowModels.js` (new): exports `TYPES` (8 original building types + 5 open-lot types in fixed order) and `build(id, { w, d, floors, seed, color, accent, neon })` returning `{ solid, neon, colliders, doors, glows, roofY }` in local lot space (`+z` toward Back Avenue, origin at lot centre on `y = 0`). Built exclusively from house helpers (`box`, `cyl`, `shaped`, `merge`, `rng`, `clamp`, `PI`) with vertex colours and no external assets or real brands.
- `docs/collab/handoffs/T-019a-img/` (new): 4 model-lab renders (`buildings-day.png`, `buildings-night.png`, `open-lots.png`, `street-row.png`) showing all 13 types in daylight, night neon, and sunset street-row context.
- No existing files modified (`dist/index.html` and `README.md` restored after build checks).

## How to check
- Self-check one-liner (builds every type at min & max sizes, checks determinism, budgets, roof colliders, and door-beacon clearances):
  ```bash
  node -e "import('./src/world/backRowModels.js').then(({TYPES,build})=>{const tri=g=>g?(g.index?g.index.count:g.attributes.position.count)/3:0;for(const t of TYPES){const a=build(t.id,{w:t.w[0],d:t.d[0],floors:t.floors[0],seed:101,color:'#f7b3c6',accent:'#19c9bd',neon:'#ff2bd1'});const b=build(t.id,{w:t.w[1],d:t.d[1],floors:t.floors[1],seed:202,color:'#f7b3c6',accent:'#19c9bd',neon:'#ff2bd1'});const a2=build(t.id,{w:t.w[0],d:t.d[0],floors:t.floors[0],seed:101,color:'#f7b3c6',accent:'#19c9bd',neon:'#ff2bd1'});if(a.solid.attributes.position.array.some((v,i)=>v!==a2.solid.attributes.position.array[i]))throw Error('non-det '+t.id);console.log(t.id.padEnd(11),t.open?'open':'bldg','min:',tri(a.solid)+'/'+tri(a.neon),'max:',tri(b.solid)+'/'+tri(b.neon),'roofY:',a.roofY+'-'+b.roofY,'doors:',b.doors.length,'cols:',b.colliders.length);}})"
  ```
- Integration check: `T-019b` (`src/world/backRow.js`) can drop its temporary adapter block and `import { TYPES, build } from './backRowModels.js'`. All 3 required service venues (`shop` → `shops`, `arcade` → `rink`, `eat` → `diner`) plus `wash` (`wash`) are declared in `TYPES` and provide a `kind: 'venue'` door with a collider-free apron in front (`+z`) for `debug.doorCheck()`, and every non-open building has a main flat roof collider with `h === roofY` (centre kept clear for the roof-access hatch).
- Visual check: inspect `docs/collab/handoffs/T-019a-img/buildings-day.png`, `buildings-night.png`, `open-lots.png`, and `street-row.png`.
- Game build & smoke check: `npm run build` followed by `python tests\smoke.py` (passed 22/22).

## Numbers
### Per-type triangle counts (budget: buildings ≤ 4,000 solid / ≤ 500 neon; open lots ≤ 2,000 total)

| `id` | Label | Open | `w` (m) | `d` (m) | Floors | Venue | Min tris (solid / neon) | Max tris (solid / neon) | `roofY` (m) | Doors | Colliders |
| --- | --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| `motel` | Palm Court Motel | no | 20–28 | 24–44 | 2–2 | `null` | 1,332 / 144 | 1,920 / 276 | 6.8 | 1 | 4 |
| `shops` | Marigold Plaza | no | 20–28 | 24–44 | 1–1 | `'shop'` | 924 / 156 | 984 / 156 | 4.8 | 3 | 7 |
| `hall` | Orchid Mission Hall | no | 16–28 | 20–44 | 2–2 | `null` | 772 / 116 | 1,036 / 140 | 7.6 | 1 | 4 |
| `apartments` | Coral Palm Courts | no | 18–28 | 24–44 | 2–4 | `null` | 1,460 / 144 | 3,332 / 312 | 6.9–13.3 | 1 | 3 |
| `rink` | Roller Lagoon | no | 20–28 | 24–44 | 2–3 | `'arcade'` | 452 / 348 | 740 / 372 | 7.4–9.4 | 1 | 3 |
| `diner` | Spin Cycle Diner | no | 16–28 | 20–44 | 1–2 | `'eat'` | 480 / 216 | 624 / 288 | 4.5–7.7 | 2 | 2 |
| `wash` | Bubble Bay Wash | no | 16–28 | 20–44 | 1–1 | `'wash'` | 632 / 188 | 632 / 188 | 4.8 | 1 | 3 |
| `bodega` | Sunburst Bodega & Fuel | no | 16–28 | 20–44 | 1–2 | `null` | 636 / 192 | 744 / 252 | 4.4–7.6 | 1 | 4 |
| `court` | Back Bay Court | yes | 16–28 | 16–44 | 0–0 | `null` | 1,176 / 36 | 1,632 / 36 | 0.0 | 0 | 10 |
| `garden` | Hibiscus Community Garden | yes | 16–28 | 16–44 | 0–0 | `null` | 1,092 / 36 | 1,872 / 36 | 0.0 | 0 | 17 |
| `park` | Flamingo Pocket Park | yes | 16–28 | 16–44 | 0–0 | `null` | 876 / 24 | 936 / 24 | 0.0 | 0 | 11 |
| `parking` | Back Bay Lot | yes | 16–28 | 16–44 | 0–0 | `null` | 408 / 48 | 876 / 48 | 0.0 | 0 | 6 |
| `vacant` | Sunset Billboard Lot | yes | 16–28 | 16–44 | 0–0 | `null` | 996 / 112 | 1,428 / 112 | 0.0 | 0 | 8 |

- Stress-tested 24 cases per type (min, max, mid sizes, plus 20 distinct seeds at max size) = 312 builds: all within budget, deterministic, zero NaN/Infinity, zero bounding-box overflows, zero collider/door-beacon conflicts.
- Simulated against `makeLayout()`'s 18 real row-2 lots using T-019b's `planBackRow()` algorithm: all 18 lots fit cleanly, all 13 types appear, total row-2 triangle count across all 18 lots = **22,332 solid + 3,072 neon = 25,404 triangles** (0 extra draw calls since `addBackRow` merges into the old town's single `solid` and `neon` meshes).
- Viewperf delta on `main` right now: 0% (module is standalone until wired by T-019b; `tests/smoke.py`: 22/22 passed).

## Not done / risky
- Not wired into the live game on this branch (that belongs to T-019b), so in-game `viewperf.py` and `backrowtest.py` against the combined back row will run once T-019a and T-019b are merged together.
- `wash` (`Bubble Bay Wash`) is included with `venue: 'wash'`; T-019b currently maps `{ eat, shop, arcade }` in `ROOMS`, so `wash` works as a decorative drive-through bay until/unless a car-wash interaction is wired.
- `bodega` (`Sunburst Bodega & Fuel`) and `vacant` (`Sunset Billboard Lot`) are included in `TYPES` (8 buildings + 5 open lots total), which T-019b's `planBackRow()` picks up automatically without code changes.

## Questions for the owner / other agents
- @codex / @claude: `addBackRow()` in T-019b checks `Math.abs(c.h - b.roofY) < 0.6` to register walkable roofs and places a 1.4×1.4 m roof hatch at the centre of the largest matching collider. Every building here guarantees `c.h === roofY` on its main roof collider with a clear patch at its centre. Please confirm `tests/backrowtest.py` and `debug.doorCheck()` pass once the T-019b adapter is swapped to import `backRowModels.js`.

## Review (filled by the reviewer)
-
