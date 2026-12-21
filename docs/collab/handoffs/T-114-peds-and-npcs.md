# T-114 · Ordinary pedestrian separation and Otis / Ranger Sunny idle motion

Agent: Antigravity (Gemini) · Status: review

## What changed

- **`src/actors/peds.js`**
  - Added light, camera-LOD'd (`< 45 m` from `game.camera.position`) pedestrian-to-pedestrian separation for ordinary walkers (`pedAvoid` + a light minimum-separation safety net at `0.88 m`).
  - Walkers look up to `4.0 m` ahead along their path for oncoming, slower, waiting, or placed (`routine` / `serviceWalk` / `hang.still`) pedestrians on the same elevation (`|Δy| < 1.2 m`), pick a valid lateral side-step clearing `PED_GAP = 1.05 m` (preferring local keep-right symmetry breaking when head-on so opposite walkers part cleanly), and check `onLand`, `!onRoad` (except on crossings), `!segBlocked(..., solids)`, and `!carPush` before stepping.
  - Walkers slow down when another pedestrian crosses nearly perpendicularly ahead, while finishing a tight side-step, or when a narrow pinch leaves no clear lateral candidate.
  - Exposed `idlePose` on the `game.peds` API so named cast NPCs reuse LC16's shared weight-shift, glance, nod, and gesture curves with zero added geometry or draw calls.
- **`src/game/neonYard.js`**
  - Replaced Otis Vane's static idle / near-frozen talking loop with LC16-style close-up (`< 35 m`) idle and talking animation via `game.peds.idlePose`: weight shift (`g.rotation.z`, subtle `g.rotation.y` and vertical breath), head glances and nods blended with player tracking, and periodic idle + alternating talking hand gestures. Respects `game.paused` and `game.arrivalHold`.
- **`src/game/park.js`** (Ranger Sunny's file)
  - Replaced Ranger Sunny's static idle / subtle-bob loop with LC16-style close-up (`< 35 m`) idle and talking animation via `game.peds.idlePose`: weight shift, head glances and nods blended with visitor tracking, and lifted left-hand gestures visible above the outpost counter without counter clipping. Keeps her megaphone raise (`mega`) intact and respects `game.paused` and `game.arrivalHold`.
- **`docs/collab/handoffs/T-114-img/contact.png`**
  - 4-tile real-GPU contact sheet using the LC17 cameras (High graphics, 62° FOV, 1× pixel ratio, hidden HUD): Halcyon Strait west reclaimed quay walkers at `+0.0 s` and `+1.02 s`, Otis at his sign-yard shelter, and Ranger Sunny at the Sawgrass Key Ranger Outpost.

## Files touched

- `src/actors/peds.js`
- `src/game/neonYard.js`
- `src/game/park.js`
- `docs/collab/handoffs/T-114-img/contact.png`
- `docs/collab/handoffs/T-114-peds-and-npcs.md`

## How to check

- Open `docs/collab/handoffs/T-114-img/contact.png` and compare against LC17's `LC17-img/halcyon-strait.png` (tiles 5–6), `LC17-img/tradewind-docks.png` (tiles 5–6), and `LC17-img/sawgrass-key.png` (tiles 5–6).
- In-game: walk along the Halcyon Strait west reclaimed quay (`-421, 10..39`) and watch ordinary walkers part smoothly around each other; visit Otis at Tradewind Docks Neon Yard (`debug.neonYardGo('otis')`) and Ranger Sunny at the Sawgrass Key Outpost (`debug.park.sunny()`), both idling and talking.

## Numbers

### Bundle size

- Build via `node build.mjs` passed with 0 errors.
- `dist/index.html` on disk: `3,702,230 → 3,700,716` bytes (`−1,514` bytes).
- LF-normalized: `3,695,722 → 3,700,048` bytes (`+4,326` bytes).
- `dist/index.html` and `README.md` were restored to their exact original bytes (SHA-256 verified) and the build-generated `src/i18n/strings.en.json` was removed.

### Sequential headless checks (Chrome + SwiftShader)

- `python -B -u tests/routines.py`: **30/30 passed**, 0 page errors. Dawn draw counts: Low `86 → 85` calls / `672,186 → 670,314` tris, High `89 → 88` calls / `674,403 → 672,531` tris; peak 4 borrowed actors, 2 sites, 3 assignments.
- `python -B -u tests/services.py`: **27/27 passed**, 0 page errors.
- `python -B -u tests/neonyard.py`: **32/32 passed**, 0 page errors (including all 5 placement probes empty).
- `python -B -u tests/smoke.py`: **23/23 passed**, 0 page errors (including all 5 placement probes empty).

### Geometry & performance (`tests/viewperf.py`, Low and High)

Paired run (baseline checkout HTML vs new build), SwiftShader, `960 × 540`, `--seed 19 --warmup 4 --frames 6`, standard 12-view tour on both Low and High (**48/48 call & triangle comparisons passed**, placement OK on both tiers, 0 added meshes/draw calls/triangles):

- Largest call delta: `low/rain` `84.5 → 85` (`+0.5`, `+0.59%`, live crowd variance). All other views `+0`.
- Largest triangle delta: `high/key-east`, `high/crown`, `high/west-wall` `675,447 → 675,627` (`+180`, `+0.027%`, live crowd variance).

| View | Low Calls | Low Tris | High Calls | High Tris |
| --- | ---: | ---: | ---: | ---: |
| lagoon | 82 → 82 | 671,774 → 671,774 | 116 → 116 | 765,242 → 765,242 |
| driftwood | 58 → 58 | 362,364 → 362,364 | 66 → 66 | 384,045 → 384,045 |
| cove | 59 → 59 | 362,364 → 362,364 | 67 → 67 | 384,045 → 384,045 |
| marsh | 59 → 59 | 362,364 → 362,364 | 67 → 67 | 384,045 → 384,045 |
| hill | 59 → 59 | 362,364 → 362,364 | 67 → 67 | 384,045 → 384,045 |
| street | 80 → 80 | 662,436 → 662,436 | 111 → 111 | 748,393 → 748,525 |
| bridge | 80 → 80 | 662,436 → 662,436 | 111 → 111 | 748,393 → 748,525 |
| rain | 84.5 → 85 | 664,224 → 664,248 | 89 → 89 | 677,271 → 677,403 |
| quiet | 81 → 81 | 662,364 → 662,316 | 86 → 86 | 675,411 → 675,543 |
| key-east | 81 → 81 | 662,448 → 662,316 | 86 → 86 | 675,447 → 675,627 |
| crown | 81 → 81 | 662,448 → 662,316 | 86 → 86 | 675,447 → 675,627 |
| west-wall | 81 → 81 | 662,448 → 662,316 | 86 → 86 | 675,447 → 675,627 |

### Hardware GPU capture & live measurements

- Renderer: `ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002544) Direct3D11 vs_5_0 ps_5_0, D3D11)` via Playwright Chrome with `--use-angle=d3d11 --disable-software-rasterizer`. 0 page errors.
- **Halcyon walkers** (two ordinary walkers staged head-on on the shared west quay lane `x = -420.36`, matching LC17):
  - At `+0.0 s`: `(-419.508, 13.370)` and `(-420.544, 11.757)`, separation `1.92 m`.
  - Across `1.02 s` (`148` live frames): minimum center-to-center separation `1.036 m` (never overlapped or merged).
  - At `+1.02 s`: `(-420.048, 11.548)` and `(-420.360, 13.580)`, separation `2.06 m`, both relaxing back to their lane.
- **Otis** (over `1.0 s`):
  - Talking: body lean `g.rotation.z -0.004 → -0.053`, yaw `0.617 → 0.552`, head yaw `0.001 → 0.138`, left arm `-1.096 → -1.194`, right arm `-0.858 → -0.735`.
  - Idle (shop closed, `talking: false`): body lean `0.048 → -0.003`, head pitch `-0.047 → 0.064`, left arm `-0.130 → -0.536`, right arm `-0.124 → -0.305`.
- **Ranger Sunny** (over `1.01 s`):
  - Talking: body lean `0.005 → -0.051`, yaw `0.009 → -0.064`, head pitch `0.032 → 0.078`, head yaw `-0.574 → -0.790`, left arm `-0.904 → -0.816`, right arm `-0.215 → -0.408`.
  - Idle (`talking: false`): body lean `0.016 → -0.048`, head pitch `-0.098 → 0.014`, left arm `-1.318 → -1.009`, right arm `-0.189 → -0.392`.

## Open questions

None.

## For the dispatcher

- Ranger Sunny's file is `src/game/park.js` (confirmed as expected).
- All changes stayed strictly within the three claimed source files (`src/actors/peds.js`, `src/game/neonYard.js`, `src/game/park.js`) plus the contact sheet (`docs/collab/handoffs/T-114-img/contact.png`) and this handoff.
- `npm.ps1` is blocked by the local PowerShell execution policy, so the build ran via `node build.mjs` directly (exact script behind `npm run build`).
- `git` could not access the parent worktree metadata outside the worktree directory, so `dist/index.html` and `README.md` were restored from exact byte copies (verified identical by SHA-256) and the build-generated `src/i18n/strings.en.json` was removed. No commit, push, PR, or board/log edit was made.
- `tests/parktest.py` was not run because the task brief specified `routines`, `services`, `neonyard`, `smoke`, and `viewperf` (and AGENTS.md instructs running only the listed suites without extra suites); Sunny's runtime behaviour, talking trigger, and motion were verified directly during the real-GPU capture with zero page errors.
