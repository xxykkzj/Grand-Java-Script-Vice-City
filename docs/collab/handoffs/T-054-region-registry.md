# T-054 · District registry

## Design note (before implementation)

All choices below are provisional. Keep the address book independent of the renderer.
Join each REGION entry to addresses.js by its stable district key. Keep the atlas
id, English name, parent, search bounds, map anchor and filtered neighbourhoods.
Search boxes overlap. They never decide ground, camera range or routing.

- Keep the existing boot names (including old → town). A synchronous registration
  supplies a group, map data, lights, silhouette boxes and collision before Go.
  A generator yields that handle first and leaves the remaining detail steps
  to prepareAreas. Eager builders such as Lantern never enter the pending queue.
  Preserve title priority, the arrival curtain, detail timing and worldFullyBuilt.
- Use one distance function per entry for culling, boot and arrival. Keep the
  trestle union, pier allowances, headland rectangle and link centreline.
  Use one ordered fade with per-entry distances, independent live uniforms and
  full silhouettes for detached groups. Keep the existing one-call meshes
  and hysteresis to preserve the fixed-view counts.
- Feed the existing HUD ground slots and offer a paint callback on the common
  minimap and full-map canvas. Keep the current zone predicates pending T-066.
  Reference the shared lazy drive, walk, boat and air grids. Never allocate
  grids for diagnostics. Use D-003 S/M/L targets for calls, triangles, unique
  geometry and desktop build time. Existing districts serve as baselines.
- Report memory by entry with stable keys and preserve shared-resource accounting.
  Models stay in XModels. XWorld's buildX registers the district and yields
  small units of geometry work. Pure district data remains available without meshes.
- Tidewell adds its address data and one registration for its own builder,
  zone, ground painter, lights and far boxes. Start at class L, 240/270 m,
  with a 30 m fade. TW owns its land and road data and exact surface masks.

## Implementation

- `src/world/region.js` joins the five district keys to the atlas, exposes class
  targets, grid modes, culling bands and boot hooks. It imports only address data.
- `src/world/districts.js` binds builders, zone predicates, lazy grids, lights,
  minimap layers, boot jobs and horizon meshes. Each distance feeds the same
  visibility loop. Old Town and Solano fade at 360–380 m, Sawgrass at 270–300 m,
  Palisade at 290–350 m and Lantern at 260–300 m, scaled by VIEW.far.
- `src/main.js` wires registration into the existing progress screens, prepareAreas,
  lighting, HUD, post-boat attach and debug setup.
- `tests/regiontest.py` checks the built page against the source atlas, registration,
  world completion, memory, approach distances, fade state, shader and retreat thresholds.
- `docs/collab/handoffs/T-054-region-registry.md` records the design and results.

The existing headland builder supplies the terrain hull and ordered shader.
The material is shared across draws. The mesh selects its own uniform just before
drawing, including the causeway's overlap mesh. This preserves its complementary
deck dissolve. For the three original shorelines, the public far mesh stays
hidden while detail is on. Their first overlap creates a second mesh handle
sharing the geometry and material. Only one handle draws at any distance.
Separate copies of the material consume extra random numbers
during creation. The shared version avoids that change to seeded scenes.
Only the detail queue owns unfinished generators after prepareAreas.

Use `__neon.districts.entries` to iterate the live handles. Each has a
`region` descriptor, `zone(x,z)`, `grid(kind)`, `map`, `lighting`, `dist(x,z)`,
`group`, `sil` and `fade`. The four legacy terrain canvases keep their HUD slots.
Additional painters receive a saved 2D context translated to the world origin
on the common HUD and full-map base. Grids are shared and created on demand.
Exact surface resolution and a new HUD naming order stay with T-066.

### Tidewell example (provisional)

Once its address rows and modules exist, add one row inside REGION.

```js
district('tidewell', 'L', { show: 240, hide: 270, start: 210, end: 240 }, async ctx => {
  const { buildTidewell } = await import('./tidewellWorld.js');
  return ctx.sliced(buildTidewell(ctx));
}),
```

The bundled generator registers collision and yields a world handle with
`{ group, rect, zone, silBoxes, paintMap, setLights }`, optionally `attach(game)`.
Return a custom `dist` alongside the sliced result for a non-rectangular approach.
Subsequent yields do bounded geometry work using tidewellModels. The queue
owns shadow tagging, buffer warming and attachment. Use a 210–240 m overlap
so the silhouette reaches full opacity by the inbound threshold. Recheck the
270 m retreat against the west-wall view. Road connections, masks, authored
land and place content belong to TW.

`debug.mem().regions` uses the atlas district keys. Read it after
`worldFullyBuilt` for complete attached inventories. The legacy `groups` and
`total` stay additive. Do not add the diagnostic rows to them. The existing
inventory accepts four named roots. For Lantern and future additions the
debug wrapper measures the extra root in the first slot on a separate pass.
This costs an extra traversal per additional root only when inspecting memory.
Horizon meshes outside district groups remain global.

## Measurements

The local npm build grew from 3,290,960 to 3,298,483 bytes (+7,523).
Chrome with SwiftShader, 960 × 540, 10 warmup and 20 sampled frames
per view. All six placement arrays were empty on both tiers for both builds.

### Matched simulation

**48/48 passed at ±1%.** All calls and triangles matched exactly.
The table gives the common before and after medians.

| View | Low calls | Low triangles | High calls | High triangles |
|---|---:|---:|---:|---:|
| lagoon | 76 | 729,896 | 88 | 784,469 |
| driftwood | 61 | 649,098 | 69 | 696,891 |
| cove | 61 | 516,172 | 74 | 576,083 |
| marsh | 76 | 663,890 | 94 | 799,092 |
| hill | 66 | 554,480 | 84 | 670,770 |
| street | 76 | 621,386 | 108 | 718,928 |
| bridge | 106 | 633,836 | 120 | 712,169 |
| rain | 81 | 623,858 | 125 | 750,614 |
| quiet | 77.5 | 621,224 | 83.5 | 636,510 |
| key-east | 107 | 867,413 | 136 | 984,488 |
| crown | 97 | 847,764 | 111 | 923,697 |
| west-wall | 107 | 840,916 | 131 | 912,344 |

I ran the same viewperf INIT, VIEWS, SAMPLE and summarize on the two local
HTML builds. A temporary harness started the tour when Go appeared, paused
after the opening skips until worldFullyBuilt, and ran the views sequentially
inside the page. It advanced the animation timestamp by 50 ms per distinct
browser frame. It used viewperf's random generator with seed 19 at load and
reset its state to `19 + (++tick) * 1664525` on each distinct started,
unpaused frame (tick starts at zero). This keeps asynchronous activity from
shifting the subsequent random stream. Crowds and simulation stayed enabled.
Use these samples for geometry only. The clock is synthetic.

### Normal browser timing

`python tests/bootprog.py --viewperf` ran tests/viewperf.py after worldFullyBuilt
with the stock seed 19. All 48 standard +10% gates passed. With the task's
tighter ±1% limit, 24/24 triangle comparisons and 19/24 call comparisons
passed. High west-wall had the largest difference (+4 calls, +3.15%).
The live runs differed in car and pedestrian counts. The matched run above
isolates the effect of the registry. The stock run alone does not establish ±1%.

| Tier / camera | Calls | Triangles |
|---|---:|---:|
| low/lagoon | 76 → 76 | 729,896 → 729,896 |
| low/driftwood | 61 → 61 | 649,098 → 649,098 |
| low/cove | 61 → 61 | 516,172 → 516,172 |
| low/marsh | 76 → 76 | 663,890 → 663,890 |
| low/hill | 65 → 66 | 554,120 → 554,588 |
| low/street | 76 → 76 | 621,074 → 621,074 |
| low/bridge | 106 → 106 | 633,836 → 633,836 |
| low/rain | 81 → 81 | 623,978 → 625,790 |
| low/quiet | 77 → 77 | 621,934 → 625,554 |
| low/key-east | 107 → 107 | 867,621 → 867,601 |
| low/crown | 97 → 97 | 847,972 → 847,820 |
| low/west-wall | 107 → 107 | 838,846 → 838,954 |
| high/lagoon | 88 → 88 | 784,469 → 784,469 |
| high/driftwood | 69 → 69 | 696,891 → 696,891 |
| high/cove | 75 → 75 | 576,281 → 576,281 |
| high/marsh | 80 → 80.5 | 750,062 → 750,062 |
| high/hill | 85 → 84 | 671,442 → 671,202 |
| high/street | 109 → 109 | 718,312 → 718,974 |
| high/bridge | 120 → 120 | 712,169 → 712,169 |
| high/rain | 85 → 86 | 637,664 → 639,576 |
| high/quiet | 83 → 84 | 637,938 → 637,068 |
| high/key-east | 139 → 139 | 985,276 → 985,916 |
| high/crown | 111 → 111 | 923,585 → 924,401 |
| high/west-wall | 127 → 131 | 907,538 → 913,506 |

### Inventory after boot

The region test measured the following attached detail groups. The triangles
include hidden geometry. Class targets describe new work, and several existing
groups exceed them.

| District | Geometry bytes | Texture bytes | Triangles |
|---|---:|---:|---:|
| key | 26,502,280 | 14,155,776 | 378,948 |
| lantern | 4,734,880 | 592,277 | 47,316 |
| old | 26,834,048 | 13,631,488 | 516,450 |
| palisade | 9,960,496 | 4,051,456 | 178,372 |
| park | 10,705,036 | 7,916,036 | 220,230 |

## Checks

Used the existing local dependencies, npm run build and Python Playwright
with Chrome and SwiftShader. Tests that use common.boot wait for worldFullyBuilt.
The regression sweep spanned the migration. I reran the startup, fade, district,
pop-in and geometry checks after the final shore overlap adjustment.

- Final build, addressdata.mjs (8/8), regiontest (34/34), smoke (23/23),
  lanterntest (54/54), palisadetest (34/34) and popin (two tiers, seven turns
  each) passed. The first popin run caught the shore far-pass visibility
  conflict at 379 m. The separate overlap handle fixed it.
- bootprog passed both warp and deck checks. --resume passed Continue and
  New Game. Low title/full 6,788/22,186 ms, 177 slices, p95 1.4 ms, 4 over
  3 ms. High 24,549/37,641 ms, 262 slices, p95 0.9 ms, 1 over 2 ms.
  These software runs shared the host with other checks. No phone budget
  or arrival duration is certified.
- r004fixes 35/35, shadowviews 14/14 and postviews --frames 2 --warmup 2
  65/65 passed. The short post run covers function only.
- Passed backrowtest, beach, camfollow, cheat, driverslots, herotest, jettytest,
  lagoontest, marigold, midspan, navtest, palisadefauna, palisadejobs,
  palisadeplay, propstest, savetest, unstuck, vaulttest and waterfronttest.
  parktest passed 49/49 on retry after missing a spoonbill takeoff.
- bridgetest did not pass. Both the unmodified branch build and the new build
  timed out at line 62 waiting 60 s for a safe save. A separate run completed
  17/18. It restored the old car at 9.5 m and measured exactly 1.0 m travel
  after three seconds of throttle, where the check requires more than 1 m.
  The script returns exit code zero on that assertion failure. I counted it
  as a failure. I did not modify saves, vehicle physics or the test.
- Counting each Python command once, including the two boot modes separately
  and excluding the performance comparison, 30 passed and one failed.

## For the dispatcher

- The three source files stayed inside the board claim. The requested region
  test and this handoff are the only additional files. The supplied D-008 path
  had moved to docs/archive/reviews. I left the board and log untouched.
- Five stock viewperf call comparisons missed ±1%, even though the matched
  comparison passed all 48 checks. Consider a reproducible frame and random
  schedule for this narrow gate. Device timings and visual approval remain open.
- Existing builders still contain their legacy fade methods. The live distance
  loop bypasses them and reuses the Palisade shader and Lantern transition.
  A single-pass memory inventory would require extending the claim to
  src/app/memory.js. No new assignment is needed for the current report.
- No open design question blocks TW. The kit handles registration and runtime
  hooks. Existing roads, sea, collision predicates, HUD names and navigation
  masks remain with their owners.
