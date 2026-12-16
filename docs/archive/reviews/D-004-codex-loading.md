# D-004 · Loading and memory

## Summary

- Build the start district and global simulation first. On High the other three builders took **2.86 s of 6.99 s**. The Sawgrass and Palisade ground passes alone took 2.10 s.
- Give the map cheap independent ground layers. Defer full terrain painting, meshes and shader warm-up together. Keep the single offline HTML.
- Target navigation to usable title within **4.5 s Low / 5.5 s High** on this runner. This review measures the current eager boot.
- The tour added just 28,080 geometry bytes per tier. Hiding districts saves draws but retains their buffers. GPS grids were cold throughout.
- Next, pack static vertices, release eligible CPU copies, then evict distant detail. Keep the working set measurable at each step.

## Where the time goes

One fresh page per tier, Chromium 158.0.8127.0 headless, SwiftShader, 960×540, seed 42 as in `tests/viewperf.py`, `?debug&perf`, precise memory enabled. Set `neon-coast-gfx` before navigation. Read `__neon.debug.bootTimes()` after Go appeared. Each entry gives its navigation-relative start and elapsed ms. Sum top-level spans only. The slash-labelled phases sit inside their parents.

| Wall time (ms) | Low | High |
| --- | ---: | ---: |
| Navigation to boot entry | 209.1 | 130.5 |
| District geometry builders including terrain, maps and registrations¹ | 2,302.4 (44.7%) | 3,408.2 (48.7%) |
| GPS grid construction | 0 | 0 |
| Shader compile | 263.1 (5.1%) | 439.8 (6.3%) |
| First draw including post setup | 397.1 (7.7%) | 1,123.1 (16.1%) |
| Progress yields | 1,612.6 (31.3%) | 1,437.3 (20.6%) |
| Other builders, wiring and gaps | 573.6 (11.1%) | 583.4 (8.3%) |
| **Boot entry to titleReady** | **5,148.8** | **6,991.8** |
| **Navigation to usable title** | **5,357.9** | **7,122.3** |
| Go click handler to input enabled | 76.1 | 36.1 |

¹ `buildGround + buildCity + buildKey + buildPark + buildPalisade`. Inclusive wall time overstates pure mesh work. Other systems also build geometry. The remaining share after district work, nav and compile is 50.2% / 45.0%. Both tiers used synchronous `compile` on this driver. `compileAsync` measures through resolution when supported. Draw time ends on submission. Progress at 56% requested 20 ms and resumed after 1,362 / 1,160 ms. Trace scheduler and GC before promising that time back. The earlier ~15 s reference measured test boot on a different setup. `tests/common.py` adds page polling and six half-second waits plus skip calls. Neither that delay nor time spent on the title is in `titleReady`.

<details>
<summary>Builder timeline in execution order · Low / High ms</summary>

Names omit the create prefix. Each progress row starts with the yield at that loading percentage. Durations round to the nearest 0.1 ms.

| Stage | Timings |
| --- | --- |
| Entry | Renderer 17.3/17.3 · THREE.Scene 0.0/0.1 · THREE.PerspectiveCamera 0.1/0.0 · Cockpit 5.0/5.8 |
| 6% | progress6 20.1/23.2 · Sky 1.0/0.8 · Ocean 3.4/3.5 · makeLayout 12.3/9.8 |
| 20% | progress20 20.1/20.2 · buildGround 76.6/24.6 |
| 38% | progress38 20.1/20.2 · buildCity 541.5/521.5 · barberPole 0.0/0.1 |
| 50% | progress50 69.7/92.3 · buildKey 536.3/516.8 · buildAds 28.2/13.8 |
| 56% | progress56 1361.7/1159.7 · buildPark 736.6/1217.7 · buildPalisade 411.4/1127.6 · Horizon 5.0/5.0 · Districts 2.0/2.6 |
| 62% | progress62 20.2/20.2 · Audio 0.3/0.4 · Music 0.0/0.0 · Fx 1.0/0.9 · Vehicles 87.1/82.7 |
| 76% | progress76 20.3/20.9 · Player 29.8/26.1 · FollowCamera 0.1/0.1 · Environment 1.3/1.3 · Input 0.3/0.2 · Hud 44.8/53.3 |
| ↳ | Motes 0.5/0.4 · gpu.lighting 2.0/3.2 · makeRoads 0.7/0.8 · buildSignals 0.8/0.9 · L.props.build 0.9/1.0 · Grid 0.1/0.2 |
| 84% | progress84 20.2/20.2 · Traffic 3.1/4.1 · Peds 11.5/17.4 · Animals 2.2/1.9 · Loose 16.8/21.8 · Saves 0.4/0.3 |
| ↳ | Director 0.1/0.3 · Rules 0.5/0.5 · Damage 0.0/0.1 · Places 3.6/3.2 · Venues 0.4/0.4 · Homes 0.2/0.7 |
| ↳ | buildHomeFronts 13.3/11.3 · Story 0.9/0.8 · Activity 0.4/0.2 · Eat 1.0/0.9 · Combat 0.9/0.9 · Events 0.5/0.5 |
| ↳ | Pursuit 2.1/2.3 · Parking 48.3/51.0 · HeatHint 0.2/0.1 · Rooftops 0.0/0.0 · Stunts 0.2/0.1 · Cinematic 0.0/0.1 |
| ↳ | Spire 8.4/7.0 · Pier 18.2/28.5 · Fireworks 0.5/0.6 · Cat 4.1/3.9 · CherryTree 0.1/0.2 · vehicles.spawnHeli 1.2/0.9 |
| ↳ | Underwater 85.1/59.2 · Swim 7.1/6.5 · Marine 4.1/3.8 · Sinking 0.0/0.0 · Boats 18.1/13.8 · ParkFauna 14.2/9.6 |
| ↳ | Park 11.1/4.2 · story.init 3.8/2.1 · Gps 0.9/0.6 · BigMap 0.9/0.8 · Cheats 0.4/0.3 · Touch 3.2/2.1 |
| ↳ | bindSaveUI 0.2/0.0 |
| 92% | progress92 20.0/20.2 · PlayerState 0.1/0.1 · Hints 0.0/0.0 · AudioMixer 0.0/0.0 · gpu.world 0.0/0.1 · Loop 0.4/0.4 · installDebug 2.1/0.8 · gpu.tagScene 0.5/51.6 |
| 96% | progress96 20.1/20.2 · compile 263.1/439.8 · gpu.draw 397.1/1123.1 |
| 100% | progress100 20.1/20.0 · loop.start 0.1/0.0 |

- buildGround → paint 17.1/12.3 · lampsMeshes 58.6/11.4
- buildCity → buildings 96.5/140.8 · details 165.9/154.1 · streetscape 102.4/84.9 · edges 74.7/81.1 · pierBeach 6.3/5.9 · merge 37.4/26.0 · windowsSigns 49.5/20.8 · streetLife 8.0/7.1
- buildKey → buildings 87.5/99.0 · doorsStadium 13.4/21.3 · suburbsDocks 131.8/93.6 · street 247.8/260.7 · merge 34.3/19.6 · ground 16.7/15.7 · lights 2.7/4.4
- buildPark → ground 573.2/1052.8 · structures 21.8/27.9 · treesSigns 30.9/19.9 · merge 48.5/39.2 · lagoon 15.8/13.9 · plantsMist 43.5/59.7
- buildPalisade → viaductWalls 39.0/29.7 · landmarks 70.2/43.1 · palmsSigns 4.6/3.3 · ground 287.7/1046.2 · merge 7.4/4.1
- createVehicles → base 1.5/1.4 · batchHeroes 83.2/79.2 · lights 0.6/0.5 · fleet 1.2/1.0

</details>

## What stays resident

Read `__neon.debug.mem()` at title, then click Go, skip the opening as in `common.py`, and sample after six animation frames per stop with a fixed camera at (x, y+3, z+4) facing (x, y+1, z−8). Call the helpers on `__neon.debug`. Visit spawn, `debug.warp('mall')` then step 6 m out to avoid entering, `debug.foot(-905,0,336)`, `debug.foot(542,0.05,137)`, and `debug.warp('mart')` then back to spawn (−10,0,67). `game/places.js` resolves only named doors. Sawgrass and Palisade need coordinate warps. Each target group drew and each zone matched. No page errors.

| Snapshot | Geometry MB | Textures MB | Heap used / total MB | Inventory tris | Frame calls / tris |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low title | 80.756 | 25.976 | 223.1 / 283.0 | 1,264,449 | 75 / 637,052 |
| Low returned | 80.784 | 25.976 | 218.0 / 270.9 | 1,266,465 | 76 / 613,456 |
| High title | 87.476 | 60.486 | 232.5 / 271.9 | 1,757,588 | 113 / 746,303 |
| High returned | 87.504 | 60.486 | 209.1 / 276.9 | 1,767,376 | 111 / 717,297 |

| Group | Geometry MB Low / High | Textures MB Low / High | Title tris Low / High | Group calls and total drawn tris on visit, Low / High |
| --- | ---: | ---: | ---: | --- |
| Old town | 24.003 / 26.365 | 4.194 / 13.631 | 305,924 / 508,754 | 20 → 304,340 / 20 → 304,340 |
| Solano Key | 22.700 / 24.861 | 4.325 / 14.156 | 193,084 / 354,260 | 15 → 245,916 / 15 → 249,000 |
| Sawgrass Key | 9.208 / 9.827 | 5.485 / 7.916 | 151,170 / 206,314 | 19 → 131,186 / 20 → 154,166 |
| Palisade Heights | 5.859 / 6.385 | 2.250 / 4.051 | 79,064 / 127,168 | 6 → 79,064 / 6 → 83,816 |
| Global at title | 18.965 / 20.016 | 5.622 / 11.127 | 535,207 / 561,092 | Includes silhouettes and the separate causeway |
| Shared | 0.021 / 0.021 | 4.100 / 9.605 | — | Cross-group storage charged once |

MB = 10⁶ bytes. All four groups kept the same bytes through return. Global geometry grew by 28,080 B before the first stop. Inventory includes hidden meshes, current instance counts, visible batch entries and High shadow proxies. Each backing buffer counts once, including indices and instance data. Textures estimate base-level canvas RGBA and typed data reachable via materials, compiled uniforms and batch textures. Excludes mipmaps, targets, driver storage and detached caches. Heap fluctuates with GC and overlaps other figures. It is null where unsupported. Group calls and drawn triangles come from the last scene pass (three.js r187 render lists and batch internals). Frame totals include shadows and post. On Low the two matched at every stop.

**GPS.** Both snapshots and all stops had zero grids and zero scratch bytes. Only afterwards, `__neon.gps.gridMs()` built drive, walk, boat, air in 38.4/43.7, 104.0/87.2, 90.6/64.9, 76.3/82.6 ms (Low/High). Retained bytes respectively 355,488, 1,022,706, 712,500, 712,500. Four successful `gps.test` routes left 2,803,194 grid bytes plus one 6,818,040 B search workspace. Keep these lazy. Budget first-route work separately.

## What the whole coast needs before Go

Paths start in `src/`. Bare filenames share the preceding directory. Extract seeded placement once. Replaying today’s builders in arrival order would change shared lists and duplicate registrations.

| System | Keep global | Defer with detail |
| --- | --- | --- |
| Collision and floors | `world/layout.js`, `key.js`, `props.js`, `surfaces.js`, `causewaySpan.js`, `park.js`, `palisade.js`, `sea.js` own solids, land, water, decks and heights. Move rails, bins, decks and model colliders/anchors out of `parkWorld.js` and `palisadeWorld.js` before indexing props. Keep the park bed grid available to sea queries. Its first fill can fall inside park ground time, so only part of that span can move. | Full terrain paint, mesh merges, foliage, glow and signs. Export silhouette boxes independently. |
| Streets and traffic | `world/roads.js` lanes, signals and signal posts, `actors/traffic.js`, `actors/peds.js`, `vehicles/boats.js` routes and `game/parking.js` bays. Collect seats, bus stops, loose props and doors from `world/details.js`, `streetscape.js`, `backRow.js`, `keyscape.js` before `L.props.build()` and `world/loose.js`. | Recycle distant ordinary actors. Keep route progress and mission vehicles logical across hidden edges. Attach models when local. |
| Missions, hints, wildlife | `game/story.js`, `story2.js`, `missions.js`, `jobs2.js`, `places.js`, `homes.js` need named doors, pads, targets and trigger coordinates. `app/hints.js` queries active interactions. Keep spawns, album and challenge state in `world/park.js`, `game/park.js`, `actors/parkfauna.js`, `animals.js`, `marine.js`. | Gate prompts, local cast, rings, bin lids and interactions on ready. Preload the next objective and any cut camera before starting its timer. |
| Map and GPS | `ui/hud.js` bakes four canvases into `mapBase` for `ui/bigmap.js`. Paint cheap independent coastline, road, landmark and bridge layers. `game/gps.js` and `game/nav.js` route across all regions using complete solids and depths. | Replace map layers when ready. Keep pins and routes valid even for unbuilt destinations. Draw nearby chevrons only. |
| Resume | Split validated slot reading in `game/saves.js` from binding to live systems. Follow `resume()` order for owned home, venue exit, boat, vehicle, safe foot and default spawn. Reuse the slot, migrations and fallback checks. | Build the selected exterior and required room/view before restoring pose and waypoint. Keep save format unchanged. |

## Progressive boot

1. **Before Go.** Resolve the default choice from the slot. For open water use the nearest shore and shared ocean. For a crossing include the deck and approaches. Build global data, sky, ocean, horizon and all silhouettes (`world/horizon.js`, `districts.js`). Create stable group handles with safe empty update methods. Build, tag, compile and draw only essentials plus the start detail. Gate all three start paths in `main.js`, including title clicks and confirmed New Game from a remote save.
2. **Remove ordering assumptions.** `world/city.js` currently supplies causeway pools, blinkers and material for signals. `keyCity.js` consumes those pools and both islands’ tree instances. Put the crossing and shared inputs in the global pass. Use `world/lamplight.js` placeholders until lights arrive. Guard `app/renderer.js` lamp repaints and `app/loop.js` updates. Bind ads, home fronts, shadow proxies and lights once per attachment.
3. **While playing.** Queue every remaining district by distance to its bounds, including the trestle. Promote the route ahead and anything within show radius + 200 m. Existing show/hide pairs are 380/420 m for town and Solano, 300/330 m for park and headland, scaled by `VIEW.far`. Spend at most 2 ms Low or 3 ms High from spare frame time after draw. Split canvas rows, lots, merge copies and uploads into resumable chunks under 1 ms. Yield on deadline or pending input. A whole 1 s paint in an idle callback still stalls play. Use a bounded fallback tick when idle callbacks starve. Compile staged groups with the live lighting context, warm uploads in batches, then swap silhouette and group on one frame. Track longest slice and first visible frame on hardware.
4. **If arrival wins.** One promise per district coalesces requests. Near an unfinished edge, hold before crossing and fade. For a warp, import/reload or changed title choice, hold the move until ready. Freeze input, clocks, missions and autosaves during the hold. Prioritise that build, validate floor/vehicle, snap camera, restore GPS and fade in. A superseded request cannot move the player. Failure keeps the previous safe position or title with retry.
5. **Tests.** Expose `__neon.worldFullyBuilt` as a latched boolean after every district’s first attach, warm-up and registration. Record failures separately. Keep pumping on title and in test mode. Default `tests/common.py::boot()` should wait after Go and skips, with a timeout and failed district name. Give timing runs an explicit opt-out. `tests/viewperf.py` has its own init and must also wait before sampling. Pin all groups for deterministic full-world checks after eviction lands.

## Memory steps and trade-offs

1. **Pack static meshes.** Keep float positions, use normalized Int8×4 normals and Uint8×4 colours with opaque alpha. 36 → 20 B saves 44.4% of eligible streams. Five large shadow-casting batches (town, causeway, park, tunnels, headland) with only these attributes total 922,314 measured vertices, saving **14.76 MB** per copy. At 150 MB, the theoretical maximum is 66.7 MB. Indices, UVs and dynamic data reduce that. Preserve Solano’s extra `aWin`, check colour range and night lighting. Exclude `vehicles/vehicles.js` dent attributes, batch flags, body/wheel layouts and dynamic instances.
2. **Release after upload.** Those packed streams have **18.45 MB** left on CPU. Releasing normals and colours first saves 7.38 MB of that while keeping positions for bounds and Low → High shadow tiles. Precompute bounds and tile indices before releasing positions. Route any mesh raycasts through retained collision data, preserve dynamic buffers and provide deterministic regeneration on context restore. `world/shadows.js` shares positions. Dropping arrays early breaks culling, later uploads and mesh inspection.
3. **Evict distant detail.** After 120 s beyond twice the show radius, unpin only if no player, cut, warp, home view or mission needs it. Remove listeners, shadow lists, update closures and group references. Dispose exclusively owned resources, reference-count shared ones. High Sawgrass plus Palisade holds **16.21 MB geometry + 11.97 MB texture sources** today, an upper bound before earlier savings. Avoid double-counting. Keep silhouettes and simulation. Check repeated tours for a plateau and revisit stalls.
4. **Tile nav when needed.** Share boundary portals and keep cross-region connectivity. Halving the largest active search window alone saves ~3.41 MB today. Test disconnected islands and both water modes.

### Owner device check

Time a normal fresh load with `?debug&perf` on the oldest supported phone (Low) and desktop (High). For a controlled geometry pressure check use **`?debug&perf&memCopies=1`** on a disposable phone tab with remote DevTools. The following owner-only console snippet reads the flag. One desktop Low trial copied 85 buffers (24,024,256 B each side) without GL errors. The shipped game never allocates copies from a URL alone. Run once per reload, increasing by one and recording the last stable count before context loss or tab eviction. Each step duplicates the old town’s unique buffers on CPU and GPU without drawing. This approximates geometry pressure and omits duplicate textures and construction peaks. Leave headroom below that ceiling.

<details>
<summary>Remote console step</summary>

```js
{
  const n = Number(new URLSearchParams(location.search).get('memCopies'))
  const gl = __neon.renderer.getContext(), buffers = new Set()
  __neon.city.group.traverse(o => {
    if (!o.geometry) return
    for (const a of [o.geometry.index, ...Object.values(o.geometry.attributes), o.instanceMatrix, o.instanceColor])
      if (a?.array) buffers.add(a.array.buffer)
  })
  const old = gl.getParameter(gl.COPY_WRITE_BUFFER_BINDING)
  window.memCopies = []
  try {
    for (let i = 0; i < n; i++) for (const src of buffers) {
      const cpu = src.slice(0), gpu = gl.createBuffer()
      gl.bindBuffer(gl.COPY_WRITE_BUFFER, gpu)
      gl.bufferData(gl.COPY_WRITE_BUFFER, cpu, gl.STATIC_DRAW)
      if (gl.isContextLost() || gl.getError()) throw Error('stop at copy ' + (i + 1))
      window.memCopies.push({cpu, gpu})
    }
  } finally { gl.bindBuffer(gl.COPY_WRITE_BUFFER, old) }
}
```

</details>

## Ordered slices

1. **Progressive boot — codex.** Start-area gate, global registration split, nearest-first queue, arrival hold and test readiness. Target median navigation to Go ≤4.5 s Low / ≤5.5 s High over five cold runs here. Check new game, remote saves, fast crossings and early warps. No eviction or format changes.
2. **Terrain painting — antigravity.** Move costly park/headland pixels off the main thread where available, keep the chunked fallback and compare map seams and silhouettes.
3. **Static packing — antigravity.** Convert the five batches, compare daylight and night colours, shadow coverage and bytes.
4. **CPU release — codex.** Allowlist immutable streams, exercise context restore and quality switches.
5. **District disposal — codex.** Add pinning, ownership and delayed eviction. Repeat two full tours and check retained bytes.
6. **Regional routing — codex.** Tile search and validate boundary routes before expanding the grid.

## Lead's decisions

*Decided 2026-12-16 by the lead.* Accepted: a clear, measured review. `debug.mem()` and `debug.bootTimes()` are the numbers every handoff reports from now on.

1. **The 15 s figure was the test harness, not the game.** Here it is 5.4 s (Low) / 7.1 s (High) from load to the title, and 9.7 s on the lead's 2-core runner.
2. **Cheap wins first (T-038, codex), then progressive boot (T-039, codex).** About 4.4 s of High's 7 s is not in the remote districts:
   - the 1.2–1.4 s stall at the 56 % `pause(20)`;
   - 2.1 s of Sawgrass and Palisade ground painting;
   - a 1.1 s first draw on High.
   Fixing those has no save, warp or mission risk and may get close to the target on its own. Progressive boot (slice 1 as written, with the arrival hold and `worldFullyBuilt`) follows straight after. It is still the owner's direction and is needed before phase 3 regardless. Its target is re-measured after T-038.
3. **Terrain painting (slice 2) goes to codex, inside T-038, not antigravity.** It's systems work.
4. **Memory isn't urgent:** 87 MB of geometry and a 233 MB heap on High.
   - Static packing and CPU release (slices 3 and 4) become T-040, before phase 3.
   - District disposal (slice 5) is T-041, before phase 4.
   - Regional routing (slice 6) waits until the nav grids grow (phase 3/4).
   - GPS grids stay lazy.
5. **The owner's phone check** (`?debug&perf`, then the `memCopies` step) is the owner's to run whenever convenient. It sets the real ceiling for T-040/T-041.
