# D-004 Loading and memory: a system review (plus `debug.mem()`)

**Owner's request (2026-12-16):** "we need a system review of it. but most of the game share the load, render the main and let player in and do the rest?"
**Background:** `docs/reviews/D-003-claude-growth-plan.md` §6 (measured: 1.78 M triangles, 82 MB of geometry, 198 MB heap, about 15 s from load to play under SwiftShader; about 150 MB of geometry at full growth). Read only §6 and the district table in "Places, roles and rules at a glance".

## The direction (decided)
Do what most open-world games do: **build the area the player starts in, let them in, and build the rest while they play**, nearest first, over idle frames, behind the far silhouettes that already stand in for each district. Later, unload what is far away. It stays one HTML file: the code is small and building is the cost, so nothing is streamed over the network.

## This task: measure, then design (no progressive boot yet)
1. **Code, small (D-003 slice 1.2):**
   - `__neon.debug.mem()`: per district group, unique geometry bytes (each `ArrayBuffer` counted once), texture bytes, draw calls and triangles; JS heap; nav grid bytes.
   - `performance.mark`/`measure` around every builder in `src/main.js` boot (and inside the big ones), and `debug.bootTimes()` to read them.
   - No visual change, no extra draw calls.
2. **The review:** `docs/reviews/D-004-<agent>-loading.md`, short, with numbers:
   - **The boot timeline today:** each builder's time, and what share is geometry building, nav grids, shader compile (`compileAsync`), and the rest.
   - **What must exist everywhere from the start, and what is only for looking at:** colliders, surfaces, nav grids, mission anchors and targets, traffic routes, the map and GPS, hints, wildlife, save positions. Name each and its owner file.
   - **Progressive boot design:**
     - what is built before the title screen lets you in: the start district (from the save position), the silhouettes and the global data;
     - the order for the rest and the per-frame time budget, so there are no frame hitches;
     - what happens when the player reaches, warps to, or loads a save into an unbuilt district: build it on demand behind a short fade, or hold the warp until it's ready;
     - what traffic, missions and the GPS do with a district that isn't built yet;
     - a "world fully built" signal for the tests (`tests/common.py` `boot()` must keep working; say whether it should wait for that signal).
   - **The memory steps from D-003 §6:** compact vertex formats (36 → 20 B per vertex), dropping CPU copies of render-only meshes, then disposing far districts. Estimate the saving of each and what it risks (dent shader, BatchedMesh, raycasts on render meshes, culling).
   - **Slices,** each the size of one task, with an owner type (codex/antigravity), in order. The first slice should be "progressive boot" on its own, with a target time to playable.
3. **Measure** with `debug.mem()` after boot and after visiting every district (`debug.warp`), on Low and High. Leave the phone test (D-003 §6 item 3) as a step for the owner, with the exact URL flag to use.

## Done when
- `debug.mem()` and `debug.bootTimes()` are on main, and the smoke and viewperf checks pass.
- The review is in `docs/reviews/` with real numbers and a slice list, ready for the lead's decisions.
- No new tests beyond a single smoke line that calls both debug functions.
