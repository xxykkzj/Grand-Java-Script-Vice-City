# T-038 Boot quick wins (D-004 decision 2): handoff
Agent: antigravity · Branch: agent/antigravity/T-038-boot-quick-wins · Status: review

## What changed
All three D-004 decision-2 targets were fixed strictly inside the claimed files (no out-of-scope files needed; T-033's Sawgrass night lamps, campfire, and pieces stay untouched):

1. **50 % / 56 % progress pause stalls (`src/main.js`):**
   - CDP tracing showed two root causes behind the stalls during `progress(0.50)` and `progress(0.56)` (1.16–1.36 s in D-004 SwiftShader; 434 ms + 137 ms on RTX 3060 GPU):
     1. Procedural write-once world textures (`buildGround`, `buildCity`, `buildKey`, `buildAds`, `buildPark`, `buildPalisade`) used default GPU-accelerated OOP-R 2D canvases, queuing tens of thousands of `fillRect` speckles and `shadowBlur` passes that flushed via `RasterImplementation::RasterCHROMIUM` and blocked `LayerTreeHost::~LayerTreeHost` → `RasterImplementation::Finish` during the progress yields. Temporarily defaulting `getContext('2d')` to `{ willReadFrequently: true }` only across the static world-building block (restored in `finally` before `createHud` so live HUD/bigmap canvases remain GPU-backed) eliminates the OOP-R IPC/flush stalls with zero visual change.
     2. `progress()` called `pause(20)` (`setTimeout(r, 20)`), which both added ~200 ms of dead sleep across 10 steps and hit Blink's low-priority timer deferral after long synchronous builders (`buildCity`, `buildKey`). Replaced with a one-frame `requestAnimationFrame` → `MessageChannel` yield (`paintYield()`, with a 40 ms `setTimeout` fallback for hidden/background tabs) so the progress bar still paints cleanly without timer throttling.
2. **Sawgrass & Palisade ground painting (`src/world/park.js`, `src/world/parkWorld.js`, `src/world/palisade.js`, `src/world/palisadeWorld.js`):**
   - Added a separable row-cached exact-FBM evaluator (`createFbmGrid` in `park.js`, `createPalisadeFbmGrid` in `palisade.js`) using the angle-addition identity `sin(a + b) = sin(a)cos(b) + cos(a)sin(b)` and cached horizontal interpolation rows (`max error ~7e-8` vs `fbm()`), eliminating ~50M+ per-pixel `Math.sin` calls across `ensure()` and both `paintGround()` loops.
   - Optimized `park.js` `ensure()` with padded channel/mudbank AABB early-outs, `Math.sqrt` in place of `Math.hypot`, and direct typed-array writes (no per-cell `[bed, kind, f]` allocations); also optimized `waterMask()` in `parkWorld.js`.
   - In `palisadeWorld.js` `paintGround()`, skipped `n2` and `palisadeTierY` for sea pixels (`sd > 1.2`), passed pre-evaluated FBM noise into `headlandSDWithNoise()`, and precomputed `palisadeTierY` once per pixel into a `Float32Array` when `1.5 * s` is an exact pixel step (High: `step = 3`) so central-difference slopes do 5 array reads instead of 5 `palisadeTierY()` calls per pixel.
3. **High's first draw & redundant shader programs (`src/app/renderer.js`, `src/main.js`, `src/world/parkWorld.js`, `src/world/palisadeWorld.js`):**
   - Root cause of High's 3.2 s GPU / 1.1 s SwiftShader `gpu.draw`: `renderer.compileAsync(scene, camera)` ran with `currentRenderTarget === null` (`outputColorSpace = 'srgb'`) and `scene.environment === null`, whereas `gpu.draw()` on High immediately binds the HDR render target `S` (`bloom.begin()`, `outputColorSpace = 'srgb-linear'`), causing a 100 % program cache miss (`needsProgramVariant = true`) and synchronously recompiling ~70+ materials on the main thread (plus another recompile on frame 1 when `envLight.update()` set `scene.environment`).
   - Added `gpu.prepareCompile()` / `gpu.finishCompile()` in `src/app/renderer.js` and wrapped `compileAsync`/`compile` in `src/main.js`: on High, `envLight` populates `scene.environment` and `bloom.begin()` binds `S` before `compileAsync`, then restores `setRenderTarget(null)` afterward. Total compiled programs on High dropped from **193 → 122**, with **0** new programs compiled on frame 1 (`122 → 122`).
   - Unified identical `MeshLambertMaterial({ vertexColors: true })` + `lampPatch` cache keys (`park-body`, `park-rock`, `palisade-body`) to `'lamp-lambert'`, removing 2 redundant program builds on both Low and High.
4. **Measurement script (`tests/boottimes.py`):**
   - Added standalone cold-boot benchmark script running 5 fresh real-GPU Chrome launches per tier (`--ignore-gpu-blocklist --enable-gpu`, `headless=False`) and printing median + min–max range per phase with `--out` and `--baseline` comparison.

## How to check
- Build and run cold-boot timings on real GPU Chrome:
  ```powershell
  npm run build
  $env:PYTHONIOENCODING='utf-8'
  python tests/boottimes.py --runs 5 --out after.json
  ```
- Regression checks (SwiftShader, with `CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"` and `PYTHONIOENCODING=utf-8`):
  - `tests/smoke.py`: **23/23 passed**
  - `tests/savetest.py`: **25/25 passed**
  - `tests/parktest.py`: **39/40 passed** (only the known-flaky `airboat engine sound profile` failed; all T-033 night-lighting and placement checks passed)
  - `tests/palisadetest.py`: **25/25 passed**
  - `tests/lagoontest.py`: **52/52 passed**
  - `tests/popin.py`: **PASS**
- Viewperf against baseline build of this branch's starting point (`--frames 60 --warmup 40 --seed 19`): **28/28 gates passed** (max delta `+1.28%` calls / `+0.09%` tris on `low/quiet`; all other views `<= +0.07%`).
- High ground comparison screenshots (visually identical pairs):
  - Sawgrass: [sawgrass-before.jpg](T-038-img/sawgrass-before.jpg) · [sawgrass-after.jpg](T-038-img/sawgrass-after.jpg)
  - Palisade: [palisade-before.jpg](T-038-img/palisade-before.jpg) · [palisade-after.jpg](T-038-img/palisade-after.jpg)
- Banned-word scan across all touched files: clean. `EVENTS_ON` in `src/game/events.js` remains `false`; save schema unchanged.

## Numbers

### Cold boot (`tests/boottimes.py`, 5 cold runs each, real GPU Chrome)
GPU: `ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002544) Direct3D11 vs_5_0 ps_5_0, D3D11)`, `parallelCompile: True`, viewport `960×540`.

**Target gains summary (median):**
- **Target 1 (progress stalls & OOP-R 2D flush):** `progress50 + progress56` fell **574.4 → 150.3 ms (−424 ms)** on Low and **570.5 → 176.8 ms (−394 ms)** on High, plus ~155 ms across the remaining progress yields and **−547 ms** (High) / **−939 ms** (Low) inside `buildCity`/`buildKey`/`buildAds` from removing OOP-R canvas backpressure (note: Low `buildGround` moved ~208 ms of raster work from deferred GPU flush into synchronous CPU draw while still cutting total boot by 4.45 s). On SwiftShader High (1-run check), `progress50 + progress56` dropped from **792 → 279 ms** and total `titleReady` from **9,427 → 4,045 ms**.
- **Target 2 (Sawgrass + Palisade ground):** `buildPark/ground + buildPalisade/ground` fell **1,609.9 → 193.4 ms (−1,416.5 ms, −88.0%)** on Low and **3,522.9 → 267.8 ms (−3,255.1 ms, −92.4%)** on High.
- **Target 3 (High first draw & programs):** High `gpu.draw` fell **3,209.0 → 368.8 ms (−2,840.2 ms, −88.5%)** and `compileAsync` fell **1,251.0 → 1,090.8 ms (−160.2 ms)** while compiled programs dropped **193 → 122** (0 frame-1 recompiles). Low `compileAsync` fell **915.8 → 608.2 ms** and `gpu.draw` **445.1 → 311.3 ms** (programs **102 → 100**).

| Phase (ms) | Low before med (range) | Low after med (range) | Low Δ | High before med (range) | High after med (range) | High Δ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `navToBootEntry` | 479.1 (327.1–571.8) | 133.5 (113.2–138.6) | −345.6 | 415.5 (166.8–654.0) | 112.4 (107.4–139.0) | −303.1 |
| **`bootToTitle`** | **7,511.2 (6,444.6–8,676.7)** | **3,430.9 (2,951.0–3,942.4)** | **−4,080.3** | **12,241.2 (9,641.5–16,538.3)** | **4,026.8 (3,715.6–4,763.0)** | **−8,214.4** |
| **`navToTitle`** | **7,990.3 (6,781.3–9,248.5)** | **3,544.1 (3,078.0–4,075.9)** | **−4,446.2** | **12,444.1 (10,295.5–17,087.6)** | **4,134.2 (3,827.0–4,902.0)** | **−8,309.9** |
| `progress6` | 24.9 (20.1–40.7) | 5.3 (4.3–6.4) | −19.6 | 24.6 (20.6–31.3) | 4.4 (4.3–23.6) | −20.2 |
| `progress20` | 22.8 (20.2–38.8) | 7.4 (7.1–8.9) | −15.4 | 23.8 (20.4–58.2) | 7.1 (7.0–16.4) | −16.7 |
| `buildGround` | 62.8 (39.0–69.4) | 271.3 (256.1–297.3) | +208.5 | 271.4 (35.3–436.2) | 276.2 (221.8–282.4) | +4.8 |
| `progress38` | 23.8 (21.0–29.7) | 11.7 (10.7–13.2) | −12.1 | 22.1 (21.0–25.1) | 11.7 (10.7–14.6) | −10.4 |
| `buildCity` | 1,004.3 (732.9–1,153.9) | 425.8 (357.2–525.4) | −578.5 | 653.1 (591.7–1,507.0) | 387.5 (360.8–423.7) | −265.6 |
| `progress50` | 434.4 (428.4–494.7) | 79.7 (58.6–97.2) | −354.7 | 433.9 (149.8–543.1) | 87.4 (76.1–94.6) | −346.5 |
| `buildKey` | 742.7 (611.6–1,438.5) | 381.8 (299.4–426.9) | −360.9 | 629.3 (541.6–1,407.3) | 348.4 (306.7–379.7) | −280.9 |
| `buildAds` | 74.6 (57.2–81.2) | 30.0 (25.3–39.5) | −44.6 | 76.2 (34.2–120.4) | 35.2 (27.9–36.4) | −41.0 |
| `progress56` | 140.0 (120.2–244.3) | 70.6 (53.8–76.6) | −69.4 | 136.6 (85.2–191.5) | 89.4 (81.7–99.8) | −47.2 |
| `buildPark` | 1,504.1 (1,184.9–1,557.7) | 279.1 (213.7–702.4) | −1,225.0 | 2,197.6 (1,200.9–3,096.1) | 297.7 (273.3–343.0) | −1,899.9 |
| `buildPark/ground` | 1,099.0 (916.0–1,231.6) | 131.7 (100.4–211.0) | −967.3 | 1,874.2 (1,035.9–2,793.0) | 165.2 (158.6–197.6) | −1,709.0 |
| `buildPalisade` | 650.7 (597.0–736.4) | 132.9 (111.0–145.4) | −517.8 | 1,773.1 (1,443.1–3,289.3) | 170.5 (152.1–187.4) | −1,602.6 |
| `buildPalisade/ground` | 510.9 (476.5–586.9) | 61.7 (55.7–68.2) | −449.2 | 1,648.7 (1,368.6–3,008.4) | 102.6 (91.1–122.5) | −1,546.1 |
| `buildLantern` | 33.5 (21.5–46.5) | 18.0 (13.7–21.9) | −15.5 | 27.3 (21.4–36.3) | 16.7 (14.2–18.5) | −10.6 |
| `progress62` | 20.9 (20.5–29.0) | 7.9 (6.2–9.3) | −13.0 | 22.7 (20.2–35.1) | 8.0 (7.8–9.2) | −14.7 |
| `createVehicles` | 167.9 (124.9–194.8) | 73.6 (57.9–79.1) | −94.3 | 116.8 (88.5–190.6) | 65.6 (61.2–68.2) | −51.2 |
| `progress76` | 20.9 (20.2–25.1) | 0.8 (0.7–1.0) | −20.1 | 21.1 (20.9–24.0) | 0.7 (0.5–0.8) | −20.4 |
| `createHud` | 75.6 (57.3–102.9) | 40.0 (27.9–42.1) | −35.6 | 66.9 (40.3–108.6) | 33.9 (31.1–43.8) | −33.0 |
| `gpu.lighting` | 4.3 (2.9–10.2) | 2.4 (1.5–3.0) | −1.9 | 4.0 (3.3–6.0) | 2.7 (2.2–3.2) | −1.3 |
| `progress84` | 20.8 (20.3–27.2) | 7.3 (5.2–8.4) | −13.5 | 26.0 (20.2–47.6) | 9.2 (8.3–10.9) | −16.8 |
| `progress92` | 22.9 (20.3–26.4) | 7.8 (5.8–9.0) | −15.1 | 22.8 (20.6–26.6) | 6.4 (5.7–7.9) | −16.4 |
| `gpu.tagScene` | 0.5 (0.5–2.2) | 0.3 (0.3–0.5) | −0.2 | 57.0 (49.6–141.7) | 44.2 (40.3–54.0) | −12.8 |
| `progress96` | 21.4 (20.8–24.7) | 0.7 (0.4–0.8) | −20.7 | 20.5 (20.1–24.8) | 0.7 (0.6–0.9) | −19.8 |
| `compileAsync` | 915.8 (835.6–1,212.8) | 608.2 (566.0–635.2) | −307.6 | 1,251.0 (1,031.0–1,731.9) | 1,090.8 (1,045.4–1,168.3) | −160.2 |
| `gpu.draw` | 445.1 (418.2–565.9) | 311.3 (249.1–321.2) | −133.8 | 3,209.0 (3,081.1–3,746.6) | 368.8 (339.9–413.9) | −2,840.2 |
| `progress100` | 21.5 (20.1–26.0) | 0.7 (0.6–0.9) | −20.8 | 20.5 (20.3–24.9) | 0.7 (0.7–0.8) | −19.8 |

### Memory, shader programs & bundle size
- `debug.mem()` at title (decimal MB):
  - Low: geometry **83.163 → 83.163 MB**, textures **25.976 → 25.976 MB**, shader programs **102 → 100**.
  - High: geometry **89.958 → 89.958 MB**, textures **60.486 → 60.486 MB**, shader programs **193 → 122**.
- `dist/index.html` size: **3,125,677 → 3,130,819 bytes (+5,142 B, +0.16%)** (not committed).

### Viewperf (`tests/viewperf.py --frames 60 --warmup 40 --seed 19`, SwiftShader)
All 28/28 geometry gates passed (every view well within +10 % calls and triangles):

| View | Calls (before → after) | Δ Calls | Triangles (before → after) | Δ Tris | p50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| `low/street` | 76 → 76 | +0.00% | 617,596 → 617,596 | +0.00% | 460.6 → 272.7 |
| `low/bridge` | 104 → 104 | +0.00% | 616,310 → 616,310 | +0.00% | 448.4 → 254.5 |
| `low/rain` | 81 → 81 | +0.00% | 616,876 → 616,900 | +0.00% | 472.7 → 272.8 |
| `low/quiet` | 78 → 79 | +1.28% | 614,140 → 614,704 | +0.09% | 278.8 → 260.6 |
| `low/key-east` | 105 → 105 | +0.00% | 844,187 → 844,787 | +0.07% | 554.6 → 302.9 |
| `low/crown` | 98 → 98 | +0.00% | 825,503 → 826,103 | +0.07% | 860.6 → 478.8 |
| `low/west-wall` | 107 → 107 | +0.00% | 820,200 → 819,768 | −0.05% | 354.5 → 290.9 |
| `high/street` | 110 → 110 | +0.00% | 720,336 → 720,648 | +0.04% | 303.0 → 254.6 |
| `high/bridge` | 118 → 118 | +0.00% | 693,579 → 693,579 | +0.00% | 278.8 → 248.5 |
| `high/rain` | 86 → 86 | +0.00% | 631,726 → 631,554 | −0.03% | 321.1 → 266.7 |
| `high/quiet` | 85 → 84 | −1.18% | 629,662 → 628,782 | −0.14% | 303.1 → 242.4 |
| `high/key-east` | 137 → 137 | +0.00% | 960,572 → 959,856 | −0.07% | 278.8 → 230.3 |
| `high/crown` | 116 → 112 | −3.45% | 902,876 → 900,632 | −0.25% | 315.2 → 260.7 |
| `high/west-wall` | 128 → 128 | +0.00% | 889,302 → 889,482 | +0.02% | 269.8 → 221.2 |

## Not done / risky
- `post.js` (outside claimed files) still compiles its three tiny full-screen post shaders (`mBright`, `mH`, `mOut`) on the first `bloom.end()` call (~63 ms out of High's 369 ms `gpu.draw`, with the rest being initial texture/buffer uploads). Warming `post.js` inside `compileAsync` could shave another ~60 ms later if desired.
- Temporarily wrapping `HTMLCanvasElement.prototype.getContext` during world generation in `src/main.js` keeps all procedural canvas builders on CPU 2D contexts without touching `textures.js`, `streetscape.js`, `keyCity.js`, or `ads.js`; if a future task wants per-canvas control (e.g. leaving `paintGround` OOP-R on Low), passing `{ willReadFrequently: true }` directly on each builder canvas is a clean follow-up.
- `tests/parktest.py` still exhibits its known-flaky `airboat engine sound profile` check (39/40 on run 1; 38/40 on run 2 where faster SwiftShader FPS also pushed the timed `sleep(9)` trestle drive slightly past `z = 280` onto the ramp at `z = 282.2`).

## Questions for the owner / other agents
- Lead — Both tiers already clear D-004's 4.5 s Low / 5.5 s High targets on real GPU (3.54 s Low / 4.13 s High) and on Windows SwiftShader (~3.4 s Low / ~4.0 s High); re-baseline T-039's progressive-boot target accordingly.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-17)

Haiku subagent on the owner's RTX 3060, branch merged with origin/main 75c6605 (one conflict: kept T-038's `rockMat` cache key `lamp-lambert` over the old `park-rock`). Boot runs alternated base/T-038 under the same load (CPU 26–90 %, median 62 %, antigravity was building), 5 cold runs each, real GPU:

| | base median (range) | T-038 median (range) |
|---|---|---|
| Low bootToTitle | 4799 ms (3899–5433) | **3820 ms** (3025–4616) |
| High bootToTitle | 7314 ms (6502–9361) | **3891 ms** (3589–5200) |
| park ground Low / High | 581 / 1028 ms | 177 / 190 ms |
| Palisade ground Low / High | 338 / 982 ms | 71 / 108 ms |
| first draw (gpu.draw) Low / High | 348 / 2076 ms | 317 / 406 ms |

- Antigravity's own High baseline (12.4 s) was higher than measured here (7.3 s); the saving holds either way (High −47 %, ranges don't overlap).
- `compileAsync` rose (Low 569 → 689 ms, High 817 → 1020 ms): compile moved into the loading screen; net still far lower. Worth a look in T-039.
- smoke 23/23, savetest 25/25, parktest 40/40, palisadetest 25/25, lagoontest 52/52, popin, propstest 34/34; viewperf 28/28 (calls +0.00 %, tris ≤ +0.21 %).
- Shared rock/lamp shader: Crystal Springs rocks at noon and 22:00 on High look identical on base and T-038 (checked by eye).
