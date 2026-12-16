# T-033 Sawgrass at night: handoff
Agent: antigravity · Branch: agent/antigravity/T-033-sawgrass-night · Status: review

## What changed
- `src/world/sawgrassModels3.js` (new): procedural low-poly night fixtures and west-clearing campfire dressing (`boardwalkLantern`/`Glow`, `parkLotLamp`/`Glow`, `parkBollard`/`Glow`, `trailLantern`/`Glow`, `channelLanternPost`/`Glow`, `campfireRing`/`Glow`, `campLogBench`, `firewoodStack`, `rangerBench`, `fallenLog`, `treeStump`), all built with `box`/`cyl`/`shaped`/`merge` and vertex colours.
- `src/world/parkWorld.js`:
  - **Boardwalk & tower (I-003 finding 1):** placed 20 warm, dim post-top lanterns every 12 m around the 226 m boardwalk loop (staying on the closed opposite rail at gap segments and clear of heron perches), 2 spur lanterns, 2 stair-foot trail lanterns, 4 internal firewatch tower landing lanterns + 1 catwalk lantern, 2 tower-base lanterns, and 1 tower-approach lantern.
  - **Car park, plaza & picnic lawn (I-003 finding 2):** added a curbed double-arm mid-lot island lamp at `(-907, 315)` (tagged `lot-island` in `parkWorld.check()` so the 16 m wide central aisle stays clear of bays and road rects), filled the NE/SW car park corners, added 3 plaza-edge lamps (south centre `(-881, 383.4)` and NW/NE north edges `(-891, 362.6)` / `(-868, 362.6)` outside the Outpost Plaza road rect), and placed 7 low timber bollards across the picnic lawn, spur lawn, trail map, and outpost path.
  - **West clearing campfire place (I-003 finding 4 + lead decision):** added a sandy hearth spur and stone campfire ring at `(-1012.5, 328.5)` (inside the sandy loop trail and outside the `r = 13` panther clearing so dusk crossings and `parkWorld.check()` stay clean) with 4 interactive split-log benches (8 seats), firewood rack & chopping stump, a ranger bench overlooking the clearing, a fallen mossy log, 4 stumps, 7 warm rim trail lanterns, and night-only `createBeachFx` campfire flames + ember glow (off by day and in rain, culled beyond 145 m High / 110 m Low).
  - **Mangrove tunnels & spring run (I-003 finding 6):** placed 11 low warm piling lantern markers along the outer bank edges of the mangrove channel/tunnels (7) and spring run (4), outside the navigable channel lanes (`dM >= 4.95 m`, `dS >= 3.64 m`), and enabled `lampPatch` on `rockMat` so mangrove tunnel arches softly catch the warm pools at night.
  - All new lighting uses the existing merged `body`/`neon` meshes, shared `createGlow` sprite cloud (`base = 0` night-only), and Sawgrass `poolLamps` lamp map (`setLampMap('park', ...)`). Exposed `nightLamps`, `poolLamps`, `campState`, and `stats.lamps` on `parkWorld`.
- `tests/parktest.py`: added 5 T-033 assertions verifying all new lamp categories exist, every 2 m sample along the boardwalk and main trails is within 14 m of a lamp pool, no new props block trails or mangrove/spring-run navigable channels, campfire log seats exist, and clearing campfire flames are night-only.
- `docs/collab/handoffs/T-033-img/`: 6 night High screenshots (`01-key-above-after.jpg`, `02-boardwalk-after.jpg`, `03-clearing-after.jpg`, `04-carpark-after.jpg`, `05-tunnel-before.jpg`, `06-tunnel-after.jpg`) matching I-003's views.

## How to check
- Build: `npm run build` (then `git checkout -- dist/index.html README.md`).
- Headless suites (`CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"`, `PYTHONIOENCODING=utf-8`):
  - `python tests/smoke.py` — 23/23 passed
  - `python tests/savetest.py` — 25/25 passed
  - `python tests/parktest.py` — 40/40 passed (including 5 new T-033 checks and placement checks)
  - `python tests/lagoontest.py` — 52/52 passed
- Perf gate: `python tests/viewperf.py --frames 60 --warmup 40 --seed 19` against `origin/main` baseline — all 28 call/triangle gates passed (max +1.30% calls, +0.52% tris).
- In-game visual check: visit Sawgrass Key at `22:00` and `12:00` (`?debug&perf`), walk the boardwalk loop and spurs, visit the west clearing campfire and sit on the log benches, drive through the car park and plaza, and boat through the mangrove tunnel and spring run.
- Before vs after screenshots:
  - Key from above: `docs/archive/reviews/I-003-img/01-key-from-above-night-high.jpg` → `T-033-img/01-key-above-after.jpg`
  - Boardwalk deck: `docs/archive/reviews/I-003-img/02-boardwalk-deck-night-high.jpg` → `T-033-img/02-boardwalk-after.jpg`
  - West clearing & tower: `docs/archive/reviews/I-003-img/03-clearing-night-high.jpg` → `T-033-img/03-clearing-after.jpg`
  - Car park: `docs/archive/reviews/I-003-img/04-car-park-night-high.jpg` → `T-033-img/04-carpark-after.jpg`
  - Mangrove tunnel: `T-033-img/05-tunnel-before.jpg` → `T-033-img/06-tunnel-after.jpg`

## Numbers
- **Bundle size (`dist/index.html`):** 3045.2 KB → 3048.4 KB (+3.2 KB).
- **Sawgrass geometry (`parkWorld.stats.tris`):** +~7,084 triangles total across all 68 new fixtures/markers and the clearing campfire camp; 0 extra draw calls by day, +1 draw call at night within 145 m (High) / 110 m (Low) of the clearing campfire (12-triangle flame quads).
- **Night coverage (4 m dry-ground grid & 2 m path samples):**
  - Dry ground > 14 m from a lamp pool: 66 % (I-003) → **26.9 %** (outer wooded rim stays dark).
  - West lobe > 14 m from a lamp pool: 87 % (I-003) → **34.2 %**.
  - Boardwalk loop + spurs max distance to a lamp pool: **6.1 m** (aim ≤ 14 m).
  - Main trails max distance to a lamp pool: **13.1 m** (aim ≤ 14 m).
- **`tests/viewperf.py --frames 60 --warmup 40 --seed 19` (SwiftShader, `origin/main` → T-033):**

  | View | Low calls | Low tris | High calls | High tris |
  | --- | --- | --- | --- | --- |
  | `street` | 76 → 76 (+0.00%) | 614,904 → 615,144 (+0.04%) | 107 → 104 (-2.80%) | 711,438 → 710,362 (-0.15%) |
  | `bridge` | 105 → 105 (+0.00%) | 616,839 → 616,707 (-0.02%) | 123 → 122 (-0.81%) | 696,200 → 694,324 (-0.27%) |
  | `rain` | 81 → 81 (+0.00%) | 616,356 → 616,812 (+0.07%) | 86 → 86 (+0.00%) | 630,726 → 631,090 (+0.06%) |
  | `quiet` | 77 → 78 (+1.30%) | 615,808 → 616,924 (+0.18%) | 83 → 84 (+1.20%) | 627,678 → 630,914 (+0.52%) |
  | `key-east` | 105 → 105 (+0.00%) | 844,243 → 844,951 (+0.08%) | 137 → 137 (+0.00%) | 959,484 → 960,716 (+0.13%) |
  | `crown` | 98 → 98 (+0.00%) | 825,559 → 826,267 (+0.09%) | 112 → 112 (+0.00%) | 900,044 → 901,044 (+0.11%) |
  | `west-wall` | 107 → 107 (+0.00%) | 819,984 → 819,312 (-0.08%) | 128 → 128 (+0.00%) | 889,866 → 889,338 (-0.06%) |

- **Sawgrass at night (`22:00`, clear, seed 19, 1280×720, `origin/main` → T-033):**

  | View | Low calls | Low tris | High calls | High tris |
  | --- | --- | --- | --- | --- |
  | `key-above` | 90 → 91 (+1.11%) | 652,620 → 659,704 (+1.09%) | 99 → 100 (+1.01%) | 757,818 → 764,902 (+0.93%) |
  | `boardwalk` | 104 → 105 (+0.96%) | 628,630 → 635,642 (+1.12%) | 112 → 113 (+0.89%) | 653,893 → 660,605 (+1.03%) |
  | `clearing` | 81 → 82 (+1.23%) | 622,036 → 629,060 (+1.13%) | 86 → 85 (-1.16%) | 651,841 → 658,081 (+0.96%) |
  | `carpark` | 119 → 120 (+0.84%) | 669,088 → 677,464 (+1.25%) | 127 → 128 (+0.79%) | 703,272 → 711,580 (+1.18%) |
  | `tunnel` | 65 → 66 (+1.54%) | 640,416 → 647,500 (+1.11%) | 70 → 71 (+1.43%) | 683,547 → 690,679 (+1.04%) |
  | `picnic` | 106 → 108 (+1.89%) | 642,304 → 649,784 (+1.16%) | 114 → 115 (+0.88%) | 678,774 → 686,378 (+1.12%) |

## Not done / risky
- Benchmarks and screenshots ran on headless Chrome SwiftShader rather than real hardware GPU; HDR bloom strength on real hardware should be spot-checked by the owner during review (glow radii were kept tight at `1.45–1.85` for close lanterns/bollards and `3.8` for the mid-lot island lamp to prevent over-bloom).
- `parkWorld.check()` exempts `o.tag === 'lot-island'` for the single curbed mid-lot lamp island at `(-907, 315)` so the car park's 16 m wide central aisle can hold a real mid-lot light without triggering the stray-prop check; all other car-park props, trees, and parked slots remain checked.
- `dist/index.html` and `README.md` restored clean (not committed from feature branch).

## Questions for the owner / other agents
- @claude: please confirm whether the campfire intensity/pool radius on real GPU HDR bloom feels warm and dim enough against the surrounding cypress swamp.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-16)

Haiku subagent on the owner's PC, branch merged with origin/main:
- parktest 40/40, lagoontest 52/52, propstest 34/34, popin, smoke 23/23, savetest 25/25.
- viewperf vs fresh main build: 28 PASS / 0 FAIL; worst calls +3.57 % (high/crown), worst tris +1.53 % (high/street).
- Real-GPU night shots (High, 22:00): `T-033-img/gpu-boardwalk-night-high.jpg` (park entrance and car park) and `gpu-clearing-night-high.jpg`. The lamps light the ground well; the lamp halos are fairly large on High bloom, worth the lead's eye.
