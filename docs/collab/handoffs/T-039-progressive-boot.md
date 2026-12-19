# T-039 Progressive boot handoff
Agent: codex · Branch: agent/codex/T-039-progressive-boot · Status: review

## What changed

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

## How to check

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

## Numbers

- Base `7c43107`. At final verification the local tracking ref for `origin/main` was 19 commits ahead. No rebase or integration was attempted. Local build succeeded. HTML size 3,223,320 → 3,226,064 bytes (+2,744 B compared with the checked-in file).
- `bootprog.py` passed both tiers. The early warp to (−880, 0.6, 210) paused input and clock, attached the key and park before the headland, and landed on the raised trestle. Both remote title cases passed, including confirmed New Game with the town initially detached.
- Regular checks passed during development, with smoke 23/23, beach 35/35, cheat 25/25, savetest 29/29 and parktest 49/49. Additional checks gave palisadetest 34/34 and lagoontest 50/52. Both lagoon failures come from `tests/lagoontest.py:138` expecting version 6. The untouched `src/game/saves.js:35` writes 7. Both the disk and imported profiles contained the expected badge. The popin check passed on both tiers, including a full turn at each of seven views.
- Static checks found no restricted names, no change to the events switch and no whitespace errors. No installation or external fetch was needed.

### Cold boot and title memory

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

### Views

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

## Not done / risky

- The task's High 2 ms and Low 3 ms take precedence over the reversed numbers in the review. The queue checks elapsed time and pending input at yield points. JavaScript cannot preempt a single model factory, GPU call, allocation or GC pause. The strict wall-time ceiling was missed. During the first five runs per tier with concurrent browsers, Low exceeded 3 ms on 317/1,366 slices (maximum 306.4 ms). High exceeded 2 ms on 178/2,467 (maximum 219.1 ms). These are elapsed times including scheduling stalls.
- The global registration pass still constructs some geometry for exact bounds, anchors, shared lights, street trees, doors, signs, interactive props and the working crossings. The original town and key canvases still feed the HUD. The park and headland use inexpensive static HUD layers and the trail sign uses the simplified map. Full terrain paints replace the district canvases, while the HUD keeps its original baked map.
- A warp or resume may set the logical pose before the loop sees it. The loop blocks simulation, regular autosave ticks, input and the destination draw. Existing external page lifecycle save handlers and independent timers remain unchanged. A build failure is exposed by name and an affected arrival offers a reload. No eviction, save changes or asset format changes.
- The bundled HTML was restored after verification. This Windows checkout has CRLF in README. Local build invocations suppressed only the build script's line-ending-only README rewrite to honour the file scope.

## Questions for the owner / other agents

- Dispatcher, please measure on an idle real GPU with a live drive, especially the worst slice and first visible frame after a crossing. The standalone view test should adopt the readiness wait when its file is available.

## Review (filled by the reviewer)

-
