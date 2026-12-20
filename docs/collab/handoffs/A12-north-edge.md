# A12: the north edge behind the old town's back row (I-007 #6)

Agent: Antigravity (Gemini) · Task: A12 · Status: review

## What changed

- **`src/world/northEdgeModels.js`** (new): procedural low-poly vertex-colour catalogue (`box`, `cyl`, `merge`, `shaped`, no textures, no pure `#ffffff` on repaint-neutral solids, separate emissive `neon` geometry + night-only `glows`) covering:
  - `coastalShed` (168 solid / 12 neon tris; 2.20 m door leaf, 2.40 m surround, 3.02 m eave underside, warm porch lantern)
  - `yardPergola` (156 solid / 36 neon tris; 2.72 m beam underside, warm festoon string-light bulbs)
  - `fenceRun` (48–84 tris; `'slat'` painted timber, `'breeze'` pastel coastal stucco + teal/coral coping, and `'rail'` low open timber post-and-rail for open parcels)
  - `rearDoorCluster` (120–132 solid / 12 neon tris; 2.20 m door leaf, 2.40 m surround, 2.75 m awning underside, warm sconce + AC condenser or meter/bins)
  - `coastalLanternPost` (72 solid / 12 neon tris; 3.45 m tall, 2.85 m lantern underside) and `walkwayBollard` (36 solid / 12 neon tris; 0.92 m tall)
  - `yardBench` (60 tris; 0.50 m seat top), `picnicTable` (84 tris), `laundryLine` (120 tris), `yardPlanter` (36 tris), `utilityCluster` (108 tris; surfboard rack + cooler or potting bench)
  - `seawallLookout` (312 solid / 12 neon tris; flush timber deck, two benches facing the bay, binocular viewer, corner lantern)
  - `sideStreetLanding` (168 tris; stepping-stone paths around the dead-end chevron board to the seawall + corner masonry planters, leaving ground open between pavers so night light pools shine through)
  - `serviceLaneStrip` (84–108 tris; flush teal and stone kerb framing + periodic terrazzo cross-bands along `z = -134.9`, leaving the ground shader exposed between kerbs so `L.lampMap`, headlights, and rain puddles render natively on the lane)
- **`src/world/backRow.js`**:
  - Leaves `planBackRow` unchanged (preserving all 18 back-row parcel assignments and RNG streams).
  - Captures each building's real rear wall collider during `addBackRow` and calls `addNorthEdge(...)` to dress the continuous strip behind Back Avenue 2 (`z = -113..-150`):
    - **Continuous lit service lane / coastal walkway** along `z = -134.9` across all 6 blocks (flush framing, zero colliders in `z = -132.2..-137.8` so the through-route stays 100% open and driveable), lined with alternating coastal lantern posts and path bollards.
    - **All 5 side-street termini** (`SIDE_X = [-200, -100, 0, 100, 200]`): stepping-stone landings north of the bollards (`z = -141..-148.8`) flanked by flowering corner planters and twin wayfinding lantern posts with warm ground pools marking every turn back into town.
    - **5 seawall lookout decks** (`x = -258, -176, -62, 166, 264`, `z = -146.4`) clear of existing palms and waterfront stands, with bay-facing sittable benches (`L.props.seat`), spyglass viewers, and warm corner lanterns.
    - **12 fenced building rear yards**: alternating `'slat'` and `'breeze'` fences with open 3.2 m rear gates and stepping stones, flush rear service door clusters on all 10 buildings with blank north walls, 8 coastal backyard sheds, timber pergolas on the 4 wide building setbacks (`apartments`, `wash`, `rink`, `motel`), plus picnic tables, clotheslines, benches, utility clusters, planters, and 11 added instanced palms (`L.palms`, with matching `L.props.circle` colliders) and 22 instanced plant clumps (`L.planters`).
    - **6 open parcels** kept open and accessible with low timber post-and-rail wings; the two wide open setbacks (`garden` at `x = -178` and `court` at `x = 143`) receive open sunlit pergola overlook pockets with benches and stepping paths.
    - **Night lighting on both Low and High**: wraps `L.lampMap.repaint()` once to paint warm radial light pools (`255,196,128`) onto Old Town's existing ground lamp-map canvas for every north-edge lantern, bollard, pergola, shed porch, rear door sconce, side-street terminus, lookout, and the 15 existing north seawall lamps—costing zero extra draw calls or textures and lighting ground, courier, and vehicles consistently on both quality tiers.
  - All geometry merges into Old Town's existing `solid`, `neon`, `glows`, `L.palms`, and `L.planters` batches (0 added static draw calls). All colliders register with `L.props` and `footBox` and stay strictly clear of `ROAD_RECTS` and `JUNCTIONS`.

## Verification

Built with `node build.mjs` (PowerShell execution policy blocks `npm.ps1`; `npm run build` invokes `node build.mjs`). All headless checks ran with local Python Playwright and `CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"` on SwiftShader.

- **Build size:** `dist/index.html` grew from `3,299,225` to `3,317,433` bytes (`+18,208` bytes, `+17.8 KB`). Restored `dist/index.html` and `README.md` to their pre-build state afterward.
- **`python tests/smoke.py`:** **23/23 passed** (0 page errors; all 5 placement checks `[]`).
- **`python tests/oldtownfix.py`:** **35/35 passed** (0 page errors; crossing and boardwalk night-light checks and all 5 placement checks `[]`).
- **`python tests/backrowtest.py`:** **28/28 passed** (0 page errors).
- **`python tests/scaletest.py`:** **21/21 passed** (0 page errors).
- **`python tests/propstest.py`:** **34/34 passed** (ran prior to the final triangle trim; all north-edge placements stay north of `z = -113`, clear of all street props).
- **North-edge night-light sweep (`z = -136`, `x = -295..295`, 591 1-m samples, 22:00):**
  - Before (I-007): `0 / 591` lit on Low and High.
  - After: **`538 / 591` nonzero (`518 / 591` > 0.02), avg `0.213`, max `0.610`** identically on **both Low and High**.
  - All 5 side-street termini (`s = -200, -100, 0, 100, 200`): `lane (z = -137)` = `0.638–0.714`, `walk (z = -145)` = `0.698–0.767` on both Low and High.
- **Through-route drive check (`z = -135`, 6 eastbound sedan runs across `x = -280..+278.8`):** all 6 segments stayed at `z = -135.0` with `100 hp` and zero obstruction.
- **Banned-word scan** on `src/world/northEdgeModels.js` and `src/world/backRow.js`: 0 matches.
- **Exact added north-edge geometry:** `15,636` solid tris + `900` neon tris + `11` palms (`2,178` tris) + `22` plant clumps (`4,224` tris) = **`22,938` tris** across the full 600 m north edge.

## Performance

### Standard `tests/viewperf.py` (`--frames 20 --warmup 10 --seed 1986`, 960 × 540, SwiftShader)

All **48/48 gates passed** (24 views × calls & triangles, Low & High). Placement checks (`6/6`) clean on both tiers. Each cell shows median `calls / tris` (`before → after`, delta):

| View | Low | High |
| --- | --- | --- |
| lagoon | 79 / 625,490 → 79 / 649,516 (+0 / +24,026, +3.84%) | 111 / 720,750 → 111 / 742,140 (+0 / +21,390, +2.97%) |
| driftwood | 62 / 649,266 → 62 / 673,080 (+0 / +23,814, +3.67%) | 70 / 697,059 → 70 / 720,873 (+0 / +23,814, +3.42%) |
| cove | 61 / 516,172 → 62 / 522,958 (+1 / +6,786, +1.31%) | 69 / 697,059 → 69 / 720,873 (+0 / +23,814, +3.42%) |
| marsh | 62 / 516,556 → 62 / 522,958 (+0 / +6,402, +1.24%) | 69 / 697,059 → 69 / 720,873 (+0 / +23,814, +3.42%) |
| hill | 67 / 555,044 → 67 / 561,890 (+0 / +6,846, +1.23%) | 86 / 671,551 → 86 / 677,953 (+0 / +6,402, +0.95%) |
| street | 75 / 621,522 → 75 / 645,560 (+0 / +24,038, +3.87%) | 106 / 721,025 → 106 / 741,585 (+0 / +20,560, +2.85%) |
| bridge | 107 / 634,281 → 107 / 640,971 (+0 / +6,690, +1.05%) | 121 / 711,898 → 121 / 718,588 (+0 / +6,690, +0.94%) |
| rain | 79 / 623,946 → 80 / 648,236 (+1 / +24,290, +3.89%) | 84 / 638,507 → 83 / 662,223 (−1 / +23,716, +3.71%) |
| quiet | 76 / 621,462 → 77 / 645,860 (+1 / +24,398, +3.93%) | 81 / 636,197 → 82 / 660,779 (+1 / +24,582, +3.86%) |
| key-east | 107 / 867,869 → 107 / 891,451 (+0 / +23,582, +2.72%) | 139 / 985,376 → 139 / 1,009,614 (+0 / +24,238, +2.46%) |
| crown | 97 / 847,942 → 97 / 871,524 (+0 / +23,582, +2.78%) | 111 / 923,185 → 111 / 947,367 (+0 / +24,182, +2.62%) |
| west-wall | 108 / 841,115 → 108 / 864,025 (+0 / +22,910, +2.72%) | 132 / 909,414 → 129 / 932,290 (−3 / +22,876, +2.52%) |

### Dedicated north-edge views (960 × 540, seed 1986, SwiftShader)

| View | Low | High |
| --- | --- | --- |
| north-west-day (`12:00`) | 88 / 810,634 → 88 / 834,964 (+0 / +24,330, +3.00%) | 109 / 868,229 → 110 / 898,160 (+1 / +29,931, +3.45%) |
| north-west-night (`22:00`) | 89 / 810,514 → 89 / 834,868 (+0 / +24,354, +3.00%) | 95 / 817,154 → 95 / 841,328 (+0 / +24,174, +2.96%) |
| north-mid-night (`22:00`) | 82 / 817,946 → 82 / 841,880 (+0 / +23,934, +2.93%) | 88 / 824,626 → 88 / 848,404 (+0 / +23,778, +2.88%) |
| north-east-night (`22:00`) | 71 / 715,400 → 71 / 738,542 (+0 / +23,142, +3.23%) | 76 / 727,076 → 76 / 750,218 (+0 / +23,142, +3.18%) |
| north-aerial-day (`12:00`) | 86 / 624,589 → 86 / 648,711 (+0 / +24,122, +3.86%) | 105 / 676,169 → 107 / 707,694 (+2 / +31,525, +4.66%) |

Worst-case deltas across all 34 measured views: **+2 calls** (budget: +3) and **+31,525 triangles / +4.66%** (budget: +40,000 / +10%). Static shadow-tile count on High stayed unchanged (`354 → 354`).

## Open questions

- `L.lampMap.repaint` is wrapped inside `addBackRow` so north-edge warm light pools render on both Low and High without touching `src/world/city.js`. If a future pass centralises custom ground-pool registration in `city.js` (e.g. an `L.extraPools` array), `backRow.js` can switch to pushing into that list directly.

## For the dispatcher

- **Could not do:** `git` commands inside the sandbox cannot access the parent `.git/worktrees/gjsvc-A12` directory outside the workspace, and PowerShell's script execution policy blocks `npm.ps1`. Worked around both cleanly by running `node build.mjs` directly and backing up/restoring `dist/index.html` and `README.md` byte-for-byte.
- **Files outside claimed scope:** None—only `src/world/northEdgeModels.js`, `src/world/backRow.js`, and this handoff `docs/collab/handoffs/A12-north-edge.md` were created/modified. `dist/index.html` and `README.md` are restored to their original contents; `docs/collab/BOARD.md` and `docs/collab/LOG.md` were not touched.
- **Misses in the brief:** None. Note for future reviewers: `bodyMat` does not sample `L.lampMap`, so keeping the service lane and side-street landings framed with kerbs and stepping stones (rather than solid ground-covering slabs) was essential for night-time ground pools to show cleanly.
