# T-039 Progressive boot handoff
Agent: codex · Branch: agent/codex/T-039-progressive-boot · Status: review

## Round 2 · frame budget

The functional gate and the timing report are separate. A slice measures the whole pump, from prioritisation through the last generator step and readiness callback. No overrun is capped or discarded. With `?perf`, `worldBuild.trace` records the area, the phase of the slowest step, total slice time and peak step time. A phase identifies where a delay was observed. It cannot distinguish JS execution from GC, preemption or waiting on the driver.

### Changes in this round

- `src/app/progressive.js` stops starting work at 40% of the 2 ms High / 3 ms Low allowance, leaving the rest for the last non-interruptible step. It checks the deadline after each step and polls pending input at 0.25 ms intervals.
- `src/main.js` and `src/app/renderer.js` compile registered materials with the live lights alongside the title and bloom. The title pass includes the lagoon, mist, glow and instanced plant shader variants. It initialises maps and reserves large vertex buffers. After Go, updates use ranges of at most 64 KiB.
- `src/world/detail.js` sizes each batch during registration. It uses a shared box template, writes directly into the destination, copies at most 8,192 components per block and transforms at most 384 vertices at once. Kit and cylinder counts come from their actual geometry.
- `src/world/palisadeWorld.js` and `src/world/parkWorld.js` use the finished terrain paintings for the maps from the start. This replaces both temporary maps. The park trail sign, lamp maps, Palisade sign atlas and model prototypes are prepared under the title. Heightfield indices use a preallocated array. Lagoon work yields within the props and vegetation yields every 64 candidate cells.
- `src/world/shadows.js` counts triangles per tile before allocation. Both passes yield every 256 triangles and avoid resizing large arrays.
- `tests/bootprog.py` retains the early title, hold, raised deck, completion and page error assertions. It prints nearest-rank p50, p95, maximum, counts and 20 slowest IDs per tier. `--out` saves raw samples. The live run skips the opening, leaves simulation and drawing on and checks the game clock advanced. The paused run uses the shared test wait.
- No changes to save data, the lagoon test, shared crossing files or game rules. Built HTML grew from 3,228,537 to 3,232,028 bytes (+3,491). The checked-in HTML is restored after tests. As in round 1, the build wrapper suppressed the line-ending-only README rewrite.

### How to check

Use the same workstation and graphics driver for both builds. The before build used the merged round 1 sources with phase and trace instrumentation only. An uninstrumented build supplies aggregate totals but has no per-slice distribution. For each build run the following from the worktree with the browser path set as below. Keep separate output files for each build.

```powershell
$env:TEMP = $env:TMP = $PWD.Path
$env:CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm.cmd run build
python -B tests/bootprog.py
foreach ($test in 'smoke','savetest','palisadetest','parktest','lanterntest') {
  python -B "tests/$test.py"
}
python -B tests/bootprog.py --times --hardware --out dist/live.json
python -B tests/bootprog.py --times --hardware --paused --out dist/paused.json
```

### Checks

- Build passed on the merged worktree at `2ce2e7e`. No installation, remote fetch, commit or publication.
- Final functional run, software graphics, passed 181/181 checks counting the two boot tiers separately. Boot 2/2, smoke 23/23, save 29/29, Palisade 34/34, park 49/49 and Lantern 44/44. An earlier Lantern run passed 43/44. The boat test observed the Driftwood bridge in warning, then passed on rerun with the bridge open. The cause of that first failure is unconfirmed. Neither the test nor the bridge implementation changed.
- On the warp workload, Low recorded 4/210 over 3 ms (p50 1.2, p95 1.3, max 17.8 ms) and High 24/390 over 2 ms (0.9, 2.9, 139.7 ms). The functional run overlapped other browser work. These samples are separate from the cold runs below.
- Compared the merged baseline and final High world after readiness, seed 19. The six placement checks were empty on each. For layer-0 district meshes with at least 6,000 position vertices, all 46 attribute/index groups matched on byte lengths and rolling checksums. An intermediate discrepancy in 36 normal components was traced to signed box dimensions. Such pieces now use the original builder. Both remote title paths passed separately with `--resume --hardware` (Continue and New Game).

### Cold timing and slice distribution

Fresh headless browser launches at 960×540 with seed 19 and `?debug&perf`, using the system graphics driver. Five launches per row. Go and full are navigation-relative ends of `titleReady` and `worldFullyBuilt` from `debug.bootTimes()`. Fill is full minus Go for each run, including the automated click. Each of those three columns is a separate median. The final four columns pool whole-frame pump samples across each set of five launches. All times are in ms.

| Mode, tier and build | Go | Full | Fill | p50 | p95 | Max | Over / slices |
|---|---:|---:|---:|---:|---:|---:|---:|
| Live low before | 7368 | 17431 | 10063 | 2.4 | 19.1 | 610.0 | 372/1542 |
| Live low after | 5455 | 8567 | 3112 | 1.2 | 3.1 | 270.2 | 52/1014 |
| Live high before | 4726 | 8977 | 4251 | 1.4 | 3.2 | 37.3 | 257/2707 |
| Live high after | 5172 | 7712 | 3156 | 0.9 | 1.3 | 29.7 | 32/1659 |
| Paused low before | 7224 | 11529 | 3818 | 2.4 | 5.4 | 293.0 | 148/1586 |
| Paused low after | 5521 | 7501 | 1571 | 1.2 | 1.4 | 90.2 | 10/971 |
| Paused high before | 6963 | 12168 | 4688 | 1.4 | 2.2 | 277.4 | 163/2873 |
| Paused high after | 5563 | 7893 | 2345 | 0.9 | 1.0 | 36.1 | 16/1588 |

The before launches partly overlapped other browser checks. The final live and paused timing runs were serial with no other local test running. The host was variable even in that sequence. For example, Low live title time ranged from 3,343 to 29,758 ms, and run 2 accounted for 29 of 52 Low misses. Use the differences as observations, not a controlled estimate of speedup. No sample was excluded.

The original round 1 counts (Low 181/1,203 and High 155/2,430) were for an earlier checkout with software rendering and the simulation paused. On this merged base, five fresh software runs per tier before optimisation gave Low 2.4 / 4.2 / 114.0 ms, 93/1,059 over budget and High 1.4 / 2.5 / 127.5 ms, 145/2,253 over. The slowest were Palisade buffer submission (Low run 2, slice 134) and Solano buffer submission (High run 3, slice 137).

<details>
<summary>Live · individual cold launches after the change</summary>

| Tier | Run | Go | Full | Fill | Over / slices | Max |
|---|---:|---:|---:|---:|---:|---:|
| low | 1 | 5455 | 8567 | 3112 | 11/234 | 17.3 |
| low | 2 | 9981 | 28966 | 18985 | 29/255 | 270.2 |
| low | 3 | 29758 | 34404 | 4646 | 12/239 | 36.7 |
| low | 4 | 3874 | 5060 | 1186 | 0/157 | 1.4 |
| low | 5 | 3343 | 4326 | 983 | 0/129 | 1.5 |
| high | 1 | 4446 | 7602 | 3156 | 4/339 | 9.6 |
| high | 2 | 5888 | 10119 | 4231 | 2/354 | 2.5 |
| high | 3 | 5114 | 7317 | 2203 | 0/268 | 1.6 |
| high | 4 | 5172 | 7712 | 2540 | 2/300 | 9.7 |
| high | 5 | 7622 | 13398 | 5776 | 24/398 | 29.7 |

</details>

<details>
<summary>Paused · individual cold launches after the change</summary>

| Tier | Run | Go | Full | Fill | Over / slices | Max |
|---|---:|---:|---:|---:|---:|---:|
| low | 1 | 5521 | 7501 | 1980 | 7/217 | 90.2 |
| low | 2 | 6638 | 8504 | 1866 | 2/213 | 24.9 |
| low | 3 | 9881 | 11318 | 1437 | 0/187 | 1.4 |
| low | 4 | 4243 | 5499 | 1256 | 0/164 | 2.5 |
| low | 5 | 3881 | 5452 | 1571 | 1/190 | 11.0 |
| high | 1 | 4956 | 7301 | 2345 | 4/324 | 9.7 |
| high | 2 | 12684 | 15322 | 2638 | 1/334 | 2.8 |
| high | 3 | 4787 | 6990 | 2203 | 1/288 | 3.0 |
| high | 4 | 5563 | 7893 | 2330 | 2/297 | 2.8 |
| high | 5 | 9508 | 12326 | 2818 | 8/345 | 36.1 |

</details>

<details>
<summary>Live · 20 slowest slices per tier, ms</summary>

IDs give the one-based run and slice, then district and phase. The two columns per tier are independently ranked.

| Rank | Low before | Low after | High before | High after |
|---:|---|---|---|---|
| 1 | 1.226/park/body 610.0 | 2.115/palisade/bounds 270.2 | 1.29/key/parts 37.3 | 5.73/key/bounds 29.7 |
| 2 | 1.38/key/parts 366.6 | 2.111/palisade/bounds 174.6 | 1.167/key/shadows 28.5 | 4.18/key/merge 9.7 |
| 3 | 4.117/palisade/paint 362.5 | 2.85/palisade/body 108.7 | 2.136/key/parts 27.9 | 1.274/park/scatter 9.6 |
| 4 | 1.225/park/body 330.1 | 2.204/park/scatter 96.4 | 2.84/key/parts 22.6 | 5.238/park/body 9.0 |
| 5 | 1.235/park/body 300.0 | 2.244/park/scatter 93.6 | 1.457/palisade/shadows 16.8 | 4.59/key/bounds 8.1 |
| 6 | 1.222/park/body 296.2 | 2.159/park/terrain 87.1 | 1.180/key/texture 16.2 | 5.143/palisade/body 6.3 |
| 7 | 4.180/palisade/body 238.2 | 2.191/park/tunnel 80.3 | 1.168/key/shadows 15.4 | 5.278/park/mask 4.1 |
| 8 | 4.160/palisade/body 238.1 | 2.75/palisade/body 61.4 | 2.135/key/parts 14.3 | 5.347/park/scatter 4.0 |
| 9 | 1.120/palisade/paint 221.1 | 2.247/park/scatter 40.3 | 1.184/key/texture 14.2 | 1.199/park/body 3.8 |
| 10 | 1.33/key/parts 218.1 | 2.170/park/mask 37.8 | 1.159/key/shadows 14.2 | 5.48/key/merge 3.7 |
| 11 | 1.24/key/parts 196.4 | 3.2/key/merge 36.7 | 2.134/key/parts 14.0 | 1.84/key/shadow-buckets 3.6 |
| 12 | 4.220/park/paint 193.7 | 2.148/park/neon 29.2 | 5.111/key/compile 13.1 | 5.2/key/merge 3.5 |
| 13 | 4.172/palisade/body 180.9 | 1.165/park/terrain 17.3 | 1.547/park/paint 12.9 | 5.125/key/buffers 3.3 |
| 14 | 1.106/palisade/paint 175.8 | 1.166/park/terrain 14.5 | 1.297/palisade/paint 11.9 | 5.91/key/shadow-buckets 3.1 |
| 15 | 4.167/palisade/body 163.1 | 1.116/palisade/neon 13.1 | 1.465/palisade/compile 11.9 | 5.66/key/merge 3.0 |
| 16 | 4.203/park/paint 127.8 | 3.172/park/mask 11.4 | 1.154/key/shadows 11.8 | 5.11/key/merge 2.9 |
| 17 | 1.98/palisade/paint 115.4 | 2.211/park/scatter 8.7 | 2.171/key/buffers 11.3 | 5.61/key/merge 2.7 |
| 18 | 1.241/park/body 112.7 | 2.91/palisade/body 8.5 | 1.433/palisade/body 10.8 | 5.111/key/shadow-index 2.7 |
| 19 | 1.204/park/paint 110.7 | 2.246/park/scatter 8.2 | 1.231/palisade/paint 10.6 | 5.47/key/merge 2.6 |
| 20 | 4.175/palisade/body 105.4 | 2.116/palisade/bounds 8.0 | 1.608/park/mask 10.6 | 5.386/park/shadow-index 2.6 |

</details>

<details>
<summary>Paused · 20 slowest slices per tier, ms</summary>

IDs give the one-based run and slice, then district and phase. The two columns per tier are independently ranked.

| Rank | Low before | Low after | High before | High after |
|---:|---|---|---|---|
| 1 | 3.166/palisade/buffers 293.0 | 1.158/park/bounds 90.2 | 5.366/palisade/buffers 277.4 | 5.224/park/terrain 36.1 |
| 2 | 5.148/palisade/buffers 280.8 | 1.204/park/scatter 37.9 | 4.582/park/texture 111.5 | 5.210/park/terrain 22.0 |
| 3 | 2.109/palisade/body 244.9 | 2.179/park/scatter 24.9 | 3.333/palisade/texture 70.7 | 1.133/palisade/body 9.7 |
| 4 | 2.45/key/parts 233.4 | 1.181/park/scatter 14.1 | 5.205/palisade/paint 66.8 | 5.273/park/scatter 7.0 |
| 5 | 2.122/palisade/body 232.0 | 5.30/key/merge 11.0 | 4.458/park/body 60.1 | 5.303/park/scatter 6.7 |
| 6 | 2.34/key/parts 224.6 | 1.195/park/scatter 8.8 | 4.581/park/compile 51.0 | 1.165/palisade/shadow-index 6.6 |
| 7 | 2.41/key/parts 216.6 | 1.192/park/scatter 5.4 | 5.140/key/texture 50.4 | 1.149/palisade/body 6.4 |
| 8 | 2.22/key/parts 211.2 | 2.8/key/merge 4.7 | 2.102/key/buffers 36.3 | 5.242/park/mask 5.6 |
| 9 | 2.68/key/buffers 177.9 | 1.133/park/terrain 4.5 | 3.334/palisade/compile 35.5 | 5.128/palisade/body 4.1 |
| 10 | 4.255/park/body 167.0 | 1.135/park/terrain 3.7 | 3.134/key/buffers 35.0 | 5.116/palisade/body 3.4 |
| 11 | 2.118/palisade/body 163.1 | 1.111/park/body 2.8 | 4.17/key/parts 33.1 | 1.186/park/body 3.2 |
| 12 | 2.3/key/parts 147.4 | 2.36/key/merge 2.7 | 4.15/key/parts 31.5 | 5.246/park/mask 3.1 |
| 13 | 2.4/key/parts 146.8 | 4.141/park/scatter 2.5 | 4.531/park/scatter 26.9 | 3.54/key/bounds 3.0 |
| 14 | 4.112/palisade/paint 143.2 | 2.9/key/merge 2.4 | 5.519/park/plants 26.8 | 4.4/key/merge 2.8 |
| 15 | 2.86/palisade/paint 136.1 | 1.153/park/mask 2.4 | 3.403/park/paint 26.3 | 2.127/palisade/body 2.8 |
| 16 | 2.135/palisade/body 108.9 | 2.15/key/merge 2.1 | 5.115/key/shadows 25.2 | 4.15/key/merge 2.1 |
| 17 | 4.276/park/terrain 102.9 | 5.96/palisade/neon 2.0 | 5.135/key/texture 25.1 | 1.224/park/mask 1.9 |
| 18 | 2.79/palisade/paint 98.3 | 1.165/park/scatter 1.9 | 5.390/park/paint 21.2 | 5.231/park/mask 1.8 |
| 19 | 4.49/key/parts 96.2 | 5.40/key/bounds 1.9 | 4.543/park/scatter 19.9 | 5.132/palisade/body 1.7 |
| 20 | 4.268/park/body 92.3 | 1.159/park/scatter 1.7 | 3.128/key/texture 19.7 | 2.320/park/scatter 1.7 |

</details>

### View budget

The paired hardware view runs used `--viewperf --hardware` with 10 warmup and 20 measured frames per view. Run the wrapper once per HTML with `--html <file> --out <report>`, adding `--baseline <before-report>` to the second invocation. All 28 geometry gates passed. The largest increases were 2.70% for calls and 0.70% for triangles, both on High quiet. Both tiers passed all six placement checks. Frame times are advisory. Low key-east, crown and west-wall slowed in this sample. The short runs and large variations elsewhere on this host do not establish a cause.

| View | Calls before → after | Triangles | JS ms | Frame p50 ms |
|---|---:|---:|---:|---:|
| low/street | 75 → 75 | 613078 → 613254 | 9.2 → 4 | 9.05 → 6.1 |
| low/bridge | 107 → 106 | 620689 → 615649 | 5.95 → 6.6 | 6.1 → 6.1 |
| low/rain | 80 → 80 | 619542 → 619950 | 4.75 → 4.25 | 6.1 → 6.1 |
| low/quiet | 77 → 77 | 617502 → 618006 | 5.65 → 3.4 | 6.1 → 6.1 |
| low/key-east | 106 → 106 | 851528 → 852776 | 3.65 → 7.6 | 6.1 → 12.05 |
| low/crown | 99 → 99 | 832844 → 833888 | 6.1 → 13.45 | 6.2 → 18.15 |
| low/west-wall | 108 → 108 | 821635 → 821959 | 6.9 → 19.9 | 6.15 → 24.2 |
| high/street | 108 → 109 | 710374 → 710238 | 7.15 → 4.6 | 6.1 → 6.1 |
| high/bridge | 121 → 120 | 697958 → 687158 | 6.6 → 4.3 | 9.35 → 6.1 |
| high/rain | 124 → 121 | 746676 → 737222 | 7.2 → 3.6 | 6.2 → 6.1 |
| high/quiet | 111 → 114 | 722015 → 727093 | 5.8 → 3.75 | 6.1 → 6.1 |
| high/key-east | 137 → 134 | 964679 → 964677 | 5.25 → 4.1 | 6.1 → 6.1 |
| high/crown | 113 → 113 | 907521 → 908613 | 5.15 → 3.65 | 6.1 → 6.1 |
| high/west-wall | 132 → 133 | 892671 → 892773 | 5.8 → 3.6 | 6.1 → 6.1 |

### Not done / risky

**The zero-overrun requirement is unmet.** Live misses fell from 372/1,542 to 52/1,014 on Low and from 257/2,707 to 32/1,659 on High. Two Low and one High live runs stayed within budget throughout. The worst live slices now land in bounds work, Low Palisade 270.2 ms (270.1 ms between consecutive checks) and High Solano 29.7 ms (29.1 ms between checks). Bounds processing yields every 1,024 vertices. The paused peaks were park bounds and terrain. A browser cannot preempt a running JS operation at the deadline. This trace does not identify the cause of the long gaps. A browser performance trace with GC and thread scheduling would help separate runtime stalls from the generators themselves.

The extra title preparation has a cost. Live High Go rose by 446 ms in this sample even though full time fell by 1,265 ms. Measured title texture bytes rose by 618,824 on both tiers. Title geometry bytes were unchanged in the scene inventory. That inventory excludes detached groups, their reserved buffers and cached recipes.

For this machine I would aim for median live fill within **4 s after Go** on both tiers. This allows roughly 240 frames at 60 Hz and both live medians met it. Preserve the per-frame ceiling even if a slower machine needs more frames.

## Round 1 · historical results and scope

### What changed

- `src/main.js` reads the validated slot once, registers the coast in seed order, selects start detail, warms the title, and gates the three start paths.
- `src/app/progressive.js` prioritises the player, vehicle approach and camera, tracks the queue, and covers an unfinished arrival until the next safe draw.
- `src/app/loop.js` checks arrival before simulation and before draw, and advances the queue once per frame including pauses.
- `src/app/renderer.js` warms staged materials in the live lighting context and uploads large vertex attributes separately.
- `src/world/post.js` submits bloom and output shaders alongside the scene compile with their respective render targets.
- `src/world/districts.js` shares bounds with the queue, including the trestle, and keeps silhouettes for detached groups.
- `src/world/detail.js` records geometry recipes and yields between parts, attribute copies and bounds calculations.
- `src/world/city.js` stages the two town batches separately from the shared crossing and its lights.
- `src/world/keyCity.js` has a two-line injection point at the builder signature for Solano's deferred parts and merges.
- `src/world/parkWorld.js` registers decks, props, rails, signs, rings, map and silhouette first. Model placement, terrain, normals, lagoon and plant work resume incrementally.
- `src/world/palisadeWorld.js` keeps the terrain hull and anchors available, then finishes models, terrain colour and detail in steps.
- `src/world/palisadeModels.js` records primitive recipes during synchronous placement.
- `src/world/palisadeModelsDressing.js` uses the same path for dressing while preserving standalone model builds.
- `src/world/shadows.js` splits proxy creation by triangles and tiles. A quality switch can still drain the generator synchronously.
- `tests/common.py` waits after the opening skips by default and propagates district errors. Use `wait_for_world=False` to inspect a partial world.
- `tests/bootprog.py` checks early Go, warp, hold, elevated arrival, readiness and page errors. Optional modes cover remote title choices, cold timings and the independent view benchmark.

### How to check

Run from the worktree with the existing dependencies. Preserve an eager HTML from the same base before building. All test slots live in disposable browser contexts.

```powershell
$env:CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
Copy-Item dist/index.html dist/eager.html
npm.cmd run build
python -B tests/bootprog.py
python -B tests/bootprog.py --resume
foreach ($test in 'smoke','beach','cheat','savetest','parktest','palisadetest','lagoontest','popin') {
  python -B "tests/$test.py"
}
python -B tests/bootprog.py --viewperf --html dist/eager.html --out dist/eager.json
python -B tests/bootprog.py --viewperf --baseline dist/eager.json --out dist/progressive.json
python -B tests/bootprog.py --times --html dist/eager.html
python -B tests/bootprog.py --times
```

The benchmark wrapper runs `viewperf.measure` and `viewperf.compare` with 20 samples, 10 warmup frames and seed 19. It inserts a wait after the opening skips because the independent view harness bypasses `common.boot`. Its source file is outside this claim. For slow software timing use `--times --paused` to stop simulation after Go. Real gameplay timings should be collected separately with no concurrent checks. Inspect `__neon.worldBuild` for the attach order, holds and elapsed slice overruns. Watch `__neon.arrivalHold` and `__neon.worldBuildError` during a fast crossing.

### Numbers

- Base `7c43107`. At final verification the local tracking ref for `origin/main` was 19 commits ahead. No rebase or integration was attempted. Local build succeeded. HTML size 3,223,320 → 3,226,064 bytes (+2,744 B compared with the checked-in file).
- `bootprog.py` passed both tiers. The early warp to (−880, 0.6, 210) paused input and clock, attached the key and park before the headland, and landed on the raised trestle. Both remote title cases passed, including confirmed New Game with the town initially detached.
- Regular checks passed during development, with smoke 23/23, beach 35/35, cheat 25/25, savetest 29/29 and parktest 49/49. Additional checks gave palisadetest 34/34 and lagoontest 50/52. Both lagoon failures come from `tests/lagoontest.py:138` expecting version 6. The untouched `src/game/saves.js:35` writes 7. Both the disk and imported profiles contained the expected badge. The popin check passed on both tiers, including a full turn at each of seven views.
- Static checks found no restricted names, no change to the events switch and no whitespace errors. No installation or external fetch was needed.

#### Cold boot and title memory

Fresh browser launches, 960×540, seed 19, software graphics, `?debug&perf`. Times in ms from navigation, computed as startMs + ms in `debug.bootTimes()`. For the eager build everything was available by titleReady. The new worldFullyBuilt span includes the simulated click. Memory is `debug.mem().total` in bytes at the title, excluding detached work in progress and JS recipes.

Five alternating pairs per tier with no other local test running, reversing order on odd pairs. Each cell gives the median (min–max). The new build paused simulation after Go, as in `--times --paused`, so full time measures the frame queue without the cost of continuously rendering gameplay in software. Actual unpaused fill and hardware frame times remain unverified. Neither median reached the original 4.5 s Low / 5.5 s High review target on this host.

| Tier | Go before | Go after | Full before | Full after | Over-budget slices | Worst slice ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 7829 (5804–40062) | 7184 (5327–10831) | 7829 (5804–40062) | 16083 (11294–16860) | 181/1203 | 338.5 |
| High | 8140 (6003–8863) | 6682 (5427–6838) | 8140 (6003–8863) | 15848 (14319–16287) | 155/2430 | 98.3 |

The paired title medians improved by 645 ms on Low and 1,458 ms on High. The wide ranges, especially the 40 s eager Low outlier, make the exact speedup uncertain. In all ten progressive timing runs the attachment order from spawn was key, palisade, park.

The initial runs overlapped other software browser checks. Low took 8,989 → 12,516 ms to Go and 8,989 → 23,722 ms to full. High took 5,507 → 5,312 ms to Go and 5,507 → 15,957 ms to full. Those medians include very different machine loads and individual title times up to 33,577 ms. The new build used the paused timing mode after Go.

| Title memory | Geometry bytes before → after | Texture bytes before → after |
| --- | ---: | ---: |
| Low | 89,582,852 → 47,742,496 | 25,975,984 → 13,068,632 |
| High | 96,668,860 → 51,156,504 | 60,486,304 → 33,515,864 |

#### Views

All 28 geometry gates passed within +10% per view. The largest increases were +1.16% for calls and +0.23% for triangles. Both tiers passed all six placement checks, including footprints, road props, doors, beach, parked vehicles and park. The following medians use the original eager HTML and the final local build. Frame and JS timings are advisory on software graphics.

| View | Calls | Triangles | JS ms | Frame p50 ms |
| --- | ---: | ---: | ---: | ---: |
| low/street | 76 → 76 | 617574 → 618202 | 4.9 → 4.8 | 303 → 290.8 |
| low/bridge | 107 → 107 | 620689 → 620689 | 4.5 → 5 | 457.6 → 439.4 |
| low/rain | 81 → 81 | 622394 → 620624 | 4.8 → 4.9 | 509.1 → 521.2 |
| low/quiet | 78 → 78 | 620484 → 618230 | 4.3 → 5 | 478.8 → 469.7 |
| low/key-east | 107 → 107 | 849625 → 849549 | 4 → 3.9 | 630.4 → 584.8 |
| low/crown | 97 → 97 | 829976 → 829428 | 3.9 → 3.6 | 1063.7 → 594 |
| low/west-wall | 108 → 108 | 822367 → 822331 | 3.9 → 4 | 566.6 → 390.9 |
| high/street | 109 → 109 | 717504 → 719136 | 7.3 → 5.1 | 421.2 → 339.5 |
| high/bridge | 121 → 121 | 697958 → 697958 | 5.3 → 5 | 369.8 → 321.2 |
| high/rain | 86 → 86 | 637072 → 634212 | 4.6 → 4.7 | 466.7 → 342.5 |
| high/quiet | 84 → 84 | 635024 → 631860 | 4.1 → 4.3 | 487.8 → 297.2 |
| high/key-east | 139 → 139 | 965442 → 965190 | 30.4 → 5.7 | 606 → 357.7 |
| high/crown | 111 → 111 | 904917 → 905669 | 5.5 → 5.4 | 651.6 → 393.9 |
| high/west-wall | 129 → 130.5 | 891853 → 893275 | 4.8 → 5.1 | 518.1 → 336.3 |

### Not done / risky

- The task's High 2 ms and Low 3 ms take precedence over the reversed numbers in the review. The queue checks elapsed time and pending input at yield points. JavaScript cannot preempt a single model factory, GPU call, allocation or GC pause. The strict wall-time ceiling was missed. During the first five runs per tier with concurrent browsers, Low exceeded 3 ms on 317/1,366 slices (maximum 306.4 ms). High exceeded 2 ms on 178/2,467 (maximum 219.1 ms). These are elapsed times including scheduling stalls.
- The global registration pass still constructs some geometry for exact bounds, anchors, shared lights, street trees, doors, signs, interactive props and the working crossings. The original town and key canvases still feed the HUD. The park and headland use inexpensive static HUD layers and the trail sign uses the simplified map. Full terrain paints replace the district canvases, while the HUD keeps its original baked map.
- A warp or resume may set the logical pose before the loop sees it. The loop blocks simulation, regular autosave ticks, input and the destination draw. Existing external page lifecycle save handlers and independent timers remain unchanged. A build failure is exposed by name and an affected arrival offers a reload. No eviction, save changes or asset format changes.
- The bundled HTML was restored after verification. This Windows checkout has CRLF in README. Local build invocations suppressed only the build script's line-ending-only README rewrite to honour the file scope.

### Questions for the owner / other agents

- Dispatcher, please measure on an idle real GPU with a live drive, especially the worst slice and first visible frame after a crossing. The standalone view test should adopt the readiness wait when its file is available.

### Review (filled by the reviewer)

-
