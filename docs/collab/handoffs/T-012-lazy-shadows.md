# T-012 Build shadow proxies only when High is first used: handoff
Agent: antigravity · Branch: agent/antigravity/T-012-lazy-shadows · Status: review

## What changed
- `src/world/shadows.js`:
  - Separated material shadow tagging (`tagScene`) from shadow proxy creation (`buildProxies`). On Low, `tagScene()` flags `castShadow`/`receiveShadow` from `mat.userData.shadow` while leaving the `statics` queue untouched so zero tile or instanced stand-ins are created or allocated.
  - `set(true)` invokes `buildProxies()` on the first High activation (and resets `instX/instY/instZ` so static instances refresh immediately). Meshes not yet parented or not yet tagged (e.g. High cold start calling `gpu.lighting()` -> `shadows.set(true)` before `gpu.tagScene()`) stay queued in `statics` until `tagScene()` runs and calls `buildProxies()`. Already-proxied meshes are guarded by `userData.shadowProxied`, so repeated Low/High switches or late `tagScene()` calls never duplicate proxies or re-enable casting on proxied originals. Added `stats.instProxies` alongside `stats.tiles`.
  - Fixed the elevation culling bug flagged in R-001: `refreshInstances(cx, cy, cz, hs, moving)` now subtracts `cy` (`dy = a[o + 13] - cy`) instead of assuming `cy = 0`, and the static refresh condition includes vertical movement (`Math.hypot(c.x - instX, c.y - instY, c.z - instZ) > 5`) and large sun-direction jumps (`dir.dot(instDir) < 0.995`, e.g. time skips).
- `tests/shadowviews.py` (new): headless Playwright verification covering Low cold start (0 proxies, 0 CPU TypedArray bytes, 0 shadow maps), first Low→High switch (1 complete proxy set, daytime shadow map updates, stop after fade-out at night and indoors), 5 consecutive High↔Low switches (zero proxy/geometry/byte growth), High cold start (`set(true)` before `tagScene` builds the exact same set), elevated shadow coverage audit on ground, bridge crown (08:00 & 17:00), Glasswater Tower roof (112.6 m, 08:00) and The Solstice Spire roof (113.68 m, 17:00) including an elevated patrol car in `carMesh`, plus immediate static refresh on a vertical-only elevation jump.

## How to check
- `npm run build`
- `python3 tests/shadowviews.py` (passes `14/14` on this branch; fails `9/14` on unmodified `main` before this change; supports `--html <path>` and `--json <path>`).
- Fixed-view performance comparison:
  `python3 tests/viewperf.py --seed 42 --frames 24 --warmup 12 --width 480 --height 270 --views street bridge rain quiet --out before.json` on `main`, then with `--baseline before.json` on this branch.
- Regression suite run on this branch:
  - `tests/shadowviews.py`: **14/14 PASS**
  - `tests/herotest.py`: **6/6 PASS**
  - `tests/parktest.py`: **35/35 PASS**
  - `tests/smoke.py`: **22/22 PASS**
  - `tests/beach.py`: **35/35 PASS**
  - `tests/cheat.py`: **24/24 PASS**
  - `tests/savetest.py`: **25/25 PASS**
  - `tests/navtest.py`, `tests/driverslots.py`, `tests/heroalloc.py`: **all PASS**

## Numbers

### 1. Low cold start & quality switching (before `main@deae496` → after T-012)
Measured on Windows Chrome SwiftShader (`480×270`, 5 alternating fresh-page trials after 1 warm-up page for timings; scene traversal + TypedArray byte audit from `tests/shadowviews.py`).

| Metric | Before (`main`) | After (T-012) | Delta |
| --- | ---: | ---: | ---: |
| Low cold start: boot to ready (median, 5 trials) | 5,185.6 ms | 5,098.7 ms | **-86.9 ms** |
| Low cold start: static tile proxies | 271 (368,740 tris) | **0** (0 tris) | **-271** |
| Low cold start: instanced shadow proxies | 19 (1,844 cap) | **0** (0 cap) | **-19** |
| Low cold start: proxy CPU TypedArray bytes | 4,497,968 B (4.29 MiB) | **0 B** | **-4.29 MiB** |
| Low cold start: proxied source meshes | 23 | **0** | **-23** |
| Low daytime `debug.gfx().shadowMaps` delta | 0 | 0 | 0 |
| 1st Low → High: `debug.gfx('high')` sync JS (median, 5 trials) | 2.7 ms | 64.6 ms | +61.9 ms (one-time build) |
| 1st Low → High: longest frame gap (median, 5 trials) | 2,164.1 ms | 2,167.7 ms | +3.6 ms (shader compile dominates) |
| 1st Low → High: built proxies / bytes | 271 tiles, 19 inst / 4,497,968 B | 271 tiles, 19 inst / 4,497,968 B | exact match |
| After 5× High↔Low switches: proxies / bytes | 271 tiles, 19 inst / 4,497,968 B | 271 tiles, 19 inst / 4,497,968 B | **0 added** (`geos 141→141`) |
| Repeat Low → High `debug.gfx('high')` sync JS (median, 5 trials) | 1.7 ms | 1.4 ms | -0.3 ms |
| High cold start: built proxies / bytes | 271 tiles, 19 inst / 4,497,968 B | 271 tiles, 19 inst / 4,497,968 B | exact match |

Note on `renderer.info.memory.geometries`: Three.js counts only GPU-uploaded geometries, so Low stays `94` pre-click / `101` post-click in both builds even though `main` allocated 4.29 MiB of un-uploaded CPU TypedArrays (`4,379,952 B` tile indices + `118,016 B` instance matrices) and 290 extra scene meshes on Low.

### 2. Bridge & high rooftop shadow audit (`tests/shadowviews.py`, High, clear)
Compared actual `SHADOW_LAYER` instanced proxy contents against exact 3D light-space box bounds (`(P - c)·X`, `(P - c)·Y`) with a patrol car (`carMesh`, `shadowMoving`) placed next to the player on each surface:

| View (y) | Before (`main`) | After (T-012) | Tiles in box | Lighting ms / Tris (after) |
| --- | --- | --- | ---: | --- |
| `ground_street_8h` (0.0 m) | PASS (`copHits=1`, mov `-0/+0`, sta `-0/+0`) | **PASS** (`copHits=1`, mov `38/38 -0/+0`, sta `42/42 -0/+0`) | 11 | 0.1 ms / 707,824 |
| `bridge_crown_8h` (9.5 m) | **FAIL** (`copHits=1`, sta `1/0 -0/+1`) | **PASS** (`copHits=1`, mov `1/1 -0/+0`, sta `0/0 -0/+0`) | 25 | 0.0 ms / 874,733 |
| `bridge_crown_17h` (9.5 m) | PASS (`copHits=1`, mov `-0/+0`, sta `-0/+0`) | **PASS** (`copHits=1`, mov `1/1 -0/+0`, sta `0/0 -0/+0`) | 14 | 0.1 ms / 848,679 |
| `glasswater_roof_8h` (112.6 m) | **FAIL** (`copHits=0`, mov `0/1 -1/+0`, sta `10/0 -0/+10`) | **PASS** (`copHits=1`, mov `1/1 -0/+0`, sta `0/0 -0/+0`) | 19 | 0.0 ms / 662,817 |
| `spire_roof_17h` (113.68 m) | **FAIL** (`copHits=0`, mov `1/1 -1/+1`, sta `13/13 -10/+10`) | **PASS** (`copHits=1`, mov `1/1 -0/+0`, sta `13/13 -0/+0`) | 19 | 0.0 ms / 1,158,938 |
| Vertical jump `0 → 112.6 m` (same x, z) | **FAIL** (static refreshes delta `0`) | **PASS** (static refreshes delta `1`: `38 → 39`) | — | — |

### 3. Fixed-view performance (`tests/viewperf.py`)
Chrome SwiftShader, `480×270`, DPR 1, `WEBGL_multi_draw: true`, `--seed 42 --frames 24 --warmup 12`. Zero page errors; all 6 placement checks (`footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad`, `parkCheck()`) returned `[]` on both Low and High.

| View | Calls (before → after) | Triangles (before → after) | JS ms (advisory) | Gap p50 / p95 ms (advisory) | COLLAB §5.4 gate |
| --- | ---: | ---: | ---: | ---: | --- |
| `low/street` | 71 → 71 (+0.00%) | 605,172 → 605,172 (+0.00%) | 6.45 → 7.40 | 327.2 / 357.7 → 333.3 / 381.8 | PASS |
| `low/bridge` | 101 → 101 (+0.00%) | 777,469 → 777,469 (+0.00%) | 6.05 → 6.85 | 230.3 / 321.2 → 236.3 / 260.6 | PASS |
| `low/rain` | 76 → 76 (+0.00%) | 604,443 → 604,100 (-0.06%) | 6.25 → 5.20 | 406.1 / 436.4 → 400.0 / 412.2 | PASS |
| `low/quiet` | 73 → 73 (+0.00%) | 601,442 → 601,556 (+0.02%) | 4.10 → 4.35 | 430.4 / 442.4 → 424.3 / 448.4 | PASS |
| `high/street` | 104 → 104 (+0.00%) | 716,396 → 717,646 (+0.17%) | 6.30 → 6.40 | 163.6 / 187.9 → 163.7 / 199.9 | PASS |
| `high/bridge` | 119 → 119 (+0.00%) | 852,050 → 852,264 (+0.03%) | 4.90 → 4.95 | 169.7 / 212.2 → 163.6 / 175.8 | PASS |
| `high/rain` | 81 → 81 (+0.00%) | 622,388 → 622,736 (+0.06%) | 5.10 → 6.45 | 157.6 / 169.8 → 163.6 / 218.1 | PASS |
| `high/quiet` | 79 → 79 (+0.00%) | 618,884 → 619,448 (+0.09%) | 3.75 → 4.10 | 151.5 / 163.7 → 151.6 / 175.7 | PASS |

All 8 views are `+0.00%` on draw calls and `-0.06%..+0.17%` on triangles (minor triangle variance comes from median traffic/ped counts, e.g. `low/quiet` peds `22.0 → 22.5`, `high/rain` cars `36 → 39`). Note `tests/viewperf.py` still enforces the older 0% Low triangle + JS-ms gate internally; under the current COLLAB §5.4 rule (calls + triangles, up to +10% on Low and High), every view passes with margin.

## Not done / risky
- Hardware GPU frame times (including real-device first Low→High switch spike and visual shadow check on bridge/rooftops) were not measured; all runs used Chrome SwiftShader.
- Proxies built on the first Low→High switch stay attached when switching back to Low (dormant on `SHADOW_LAYER = 7` with `renderer.shadowMap.enabled = false`), matching the brief ("first High builds one set; five switches add none") rather than disposing and rebuilding on every toggle.
- Pre-existing issue observed on unmodified `main` during regression testing (untouched because outside claimed files):
  - `tests/bridgetest.py` passes its first 16 assertions (`footprints`, `propsOnRoad`, span heights, driving, traffic, boats, stepping out, airboat, GPS arrows, 0 page errors) and then times out at line 62 (`wait_for_function('!__neon.saves.unsafe()')`) because line 50 calls `boats.debug.rent(2)` without exiting the boat before line 62 (`saves.unsafe()` stays `'water'`, `boats.aboard === true`). Confirmed identically on unmodified `main@deae496`.
  - `tests/solidpairs.py` fails on Windows (`corner no reduction`) — unrelated to `shadows.js`.

## Questions for the owner / other agents
- @claude: please verify bridge crown and high-rise rooftop shadows visually on real hardware during integration, and check the pre-existing `tests/bridgetest.py` line 50/62 `boats.aboard` issue on `main`. Also note `tests/README.md` (unclaimed) can list `shadowviews.py` during integration.

## Review (filled by the reviewer)
- Pending.
