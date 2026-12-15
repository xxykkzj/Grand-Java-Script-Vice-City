# T-024 Palisade Heights: the district you can drive into — handoff
Agent: antigravity · Branch: agent/antigravity/T-024-palisade-terrain · Status: review

## What changed
### New files
- `src/world/palisade.js` — pure terrain, road, and spatial data (no Three.js rendering): three-tier limestone headland heightfield (`x +460..+820, z -150..+170`, `y = 0, 14, 28–30 m`), Lumina East Viaduct C1 cosine arch (`x +300..+460, z 44..62`, crown `7.4 m`, 40 m boat channel `x 360..400` with `6.55 m` clearance), South Cove Jetty (`+540, +170`, two swim exit ladders), Summit Helipad (`+735, -15, y 30`), switchback `PALISADE_ROAD_RECTS`, AI traffic nodes/links, `clampPalisade()`, `palisadeZoneName()`, `registerPalisade()` (`surf.curve` + helipad `surf.rect`), and T-025/T-026 landmark anchors.
- `src/world/palisadeWorld.js` — district builder (`buildPalisade`) with painted three-tier terrain mesh (`groundMaterial` + night lamp map, 1 call), merged static solid & emissive neon geometry (2 calls), glow sprites (1 call), instanced swaying palms (1 call), signboards (1 call), and 1-draw-call `silBoxes` silhouette. Contains P1-interface stub models (`PM`) matching `docs/collab/briefs/PALISADE.md` (`{ solid, neon, colliders, glows, anchors }`, local frame) for all 13 pieces (`viaductSegment`, `viaductArch`, `driveInScreen`, `driveInKiosk`, `speakerPost`, `observatory`, `radioMast`, `cliffVilla`, `retainingWall`, `grandStair`, `hairpinBarrier`, `overlookDeck`, `terracePalm`, `cliffFace`) so swapping in P1 is a one-line import change.
- `tests/palisadetest.py` — 25 automated Playwright checks covering placement checks, tier heights/dryness, district culling (300/330 m + silhouette), sedan round-trip Old Town → viaduct → switchbacks → summit → Old Town, bus climb, player walking all 3 tiers + Grand Stair, boat passing under viaduct arch & stopped by approaches/bluffs, South Cove Jetty swim exit (`E`), Summit Helipad landing, GPS drive/walk/boat routing, HUD zone names, bigmap POIs, AI traffic elevation tracking, plus optional `--viewperf` (Palisade Low/High views) and `--shots`.
- `docs/collab/handoffs/T-024-img/` — 4 verification screenshots (`viaduct-day.png`, `switchbacks.png`, `summit-sunset.png`, `headland-night.png`).

### Shared-file hooks (claimed)
- `src/world/layout.js` — imported Palisade data; split Old Town east seawall seat line around the viaduct (`z 44..62`); registered Palisade surfaces in `makeLayout()`; added `PALISADE_ROAD_RECTS` to `ROAD_RECTS`; added 4th `seaPull()` anchor; added viaduct/headland/jetty to `onLand()`; opened east viaduct & Palisade handling in `clampToWorld()`; hooked `palisadeZoneName()` into `zoneName()`.
- `src/world/districts.js` — added 4th district `D` (`palisade`, `silD`, `showD`) with 300/330 m show/hide hysteresis (`VIEW.far` scaled).
- `src/world/horizon.js` — added optional 8th parameter `y0 = 0` to `silhouette(boxes)` (2 lines, backwards-compatible) so Tier 2/3 silhouette boxes sit at their true elevation.
- `src/game/nav.js` — extended `drive`/`walk`/`boat`/`air` bounds east to cover Palisade Heights (`x1 = 840` / `1040`), gated `walk` on `palisadeWalkable()` and `boat`/`air` on the viaduct arch channel, and compacted grid/workspace typed arrays (`Uint8Array` ×5 exact costs, `Int16Array` components, `Uint16Array` stamps) so total retained memory stays `9.18 MiB` (down from `13.13 MiB`, well inside `navtest.py`'s `13.2 MiB` limit) with identical existing routes.
- `src/ui/hud.js` — extended `mapBase` width east to `PALISADE.x1`, painted `palisadeCanvas` (masking outer sea to `#0d1440`), Lumina East Viaduct, South Cove Jetty, and Summit Helipad onto the shared minimap/bigmap base.
- `src/ui/bigmap.js` — extended east pan clamp to `x <= +950`, added Palisade area labels, road labels, viaduct/jetty vector strokes, and 4 POIs (Starlite Drive-In, Wave 86 FM Observatory, South Cove Jetty, Summit Helipad).
- `src/main.js` — built `palisadeWorld` after `parkWorld` (preserving `keyCity.group` ordering in `scene.children` for `propstest.py`), wired into `createDistricts`, `city.setLights`, `createHud`, `game.palisadeWorld`, and startup shader warm-up.

### Additional small hooks (outside default list, justified)
- `src/world/sea.js` — included Palisade in `islandDist()`, `nearestLand()`, `bedAt()`, `depthAt()` (open water under viaduct boat arch `x 360..400`, dry headland), `onDeck()` (South Cove Jetty), `pushFromSolids()` (viaduct approaches, jetty pilings, limestone headland bluffs stop boats/swimmers), and checked `JETTY_LADDERS` inside `nearLadder()` while keeping `LADDERS.length === 5` untouched for `waterfronttest.py`.
- `src/world/edges.js` — split Old Town's east seawall around the Lumina East Viaduct (`z 44..62`) and removed the east boulevard `Lumina Point · Road Ends` dead-end chevrons/sign (`WATERFRONT_RUNS.old` at `z 16..32` untouched; `waterfronttest.py` passes 59/59).
- `src/world/roads.js` — connected Old Town's Lumina Boulevard east end (`291, 53`) across the viaduct to Palisade's switchbacks and summit loop for AI traffic.
- `src/actors/traffic.js` — read `palisadeY()` and `palisadeSlope()` for rail traffic east of `x = 299` (matching `causewaySpan.js`).
- `src/vehicles/vehicles.js` — 2-line hook in `vertical()` using `viaductY()` alongside `spanY()` on the Lumina East Viaduct deck.
- `src/game/gps.js` — 2-line hook in `chevrons()` reading `palisadeY()` alongside `spanY()` so GPS ground arrows climb the viaduct and switchbacks.

## How to check
```bash
npm run build
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/palisadetest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/palisadetest.py --viewperf --frames 30 --warmup 15 --seed 1986
```
Regression suite (all run after `npm run build` with the same env):
- `tests/palisadetest.py`: **25/25 PASS**
- `tests/smoke.py`: **22/22 PASS**
- `tests/beach.py`: **35/35 PASS**
- `tests/navtest.py`: **PASS** (`9,621,234` bytes retained, all existing routes unchanged)
- `tests/savetest.py`: **25/25 PASS** (save schema remains 6; T-025 owns schema 7)
- `tests/waterfronttest.py`: **59/59 PASS**
- `tests/propstest.py`: **17/17 PASS**
- `tests/bridgetest.py`: **16/16 PASS** up to the known `main` timeout at line 62 (`wait_for_function('!__neon.saves.unsafe()')`)

Debug probes:
- `__neon.debug.footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad`, `__neon.palisadeWorld.check()` — all `[]`.
- `__neon.palisadeWorld.anchors` — world-space anchors for T-025 (Drive-In screen/kiosk/bays, Observatory, Radio Mast, 3 Cliff Villas, Overlooks, Helipad, Jetty, hillclimb/skate/stunt spots).

## Numbers
### Bundle size (`dist/index.html`, not committed)
- `origin/main`: `2913.8 KB` (`2,983,778` bytes)
- T-024: `2939.0 KB` (`3,009,478` bytes) — **+25.2 KB**

### `tests/viewperf.py` (SwiftShader, `960x540`, `dpr=1`, `--frames 30 --warmup 15 --seed 1986`)
All **28/28** gates (calls & triangles, Low & High) **PASS**:

| View | Low Calls (before → after, Δ) | Low Tris (before → after, Δ) | High Calls (before → after, Δ) | High Tris (before → after, Δ) |
| --- | --- | --- | --- | --- |
| `street` | 74 → 75 (**+1.35%**) | 605.1k → 607.2k (**+0.34%**) | 107 → 108 (**+0.93%**) | 709.6k → 714.0k (**+0.62%**) |
| `bridge` | 104 → 104 (**+0.00%**) | 615.9k → 616.0k (**+0.01%**) | 117 → 118 (**+0.85%**) | 692.9k → 692.9k (**-0.01%**) |
| `rain` | 79 → 80 (**+1.27%**) | 604.9k → 605.6k (**+0.12%**) | 84 → 85 (**+1.19%**) | 622.2k → 623.3k (**+0.16%**) |
| `quiet` | 75 → 76 (**+1.33%**) | 600.7k → 602.4k (**+0.29%**) | 81 → 82 (**+1.23%**) | 618.6k → 619.6k (**+0.18%**) |
| `key-east` | 104 → 105 (**+0.96%**) | 833.3k → 832.8k (**-0.07%**) | 135 → 136 (**+0.74%**) | 949.2k → 948.0k (**-0.12%**) |
| `crown` | 95 → 97.5 (**+2.63%**) | 813.1k → 813.8k (**+0.09%**) | 109 → 115 (**+5.50%**) | 888.7k → 893.3k (**+0.51%**) |
| `west-wall` | 108 → 108 (**+0.00%**) | 808.9k → 807.9k (**-0.12%**) | 132 → 129 (**-2.27%**) | 884.2k → 881.4k (**-0.31%**) |

### Inside Palisade Heights (`tests/palisadetest.py --viewperf --frames 30 --warmup 15 --seed 1986`)
| View | Low Calls / Tris | High Calls / Tris |
| --- | --- | --- |
| `palisade-viaduct` (Old Town overlap) | 72 calls / 692.9k tris | 91 calls / 802.1k tris |
| `palisade-switchbacks` | 58 calls / 483.2k tris | 76 calls / 590.9k tris |
| `palisade-summit` (sunset) | 97 calls / 361.8k tris | 122.5 calls / 418.8k tris |

### Screenshots
![Lumina East Viaduct by day](T-024-img/viaduct-day.png)
![Switchbacks and Starlite Drive-In](T-024-img/switchbacks.png)
![Wave 86 Summit at sunset](T-024-img/summit-sunset.png)
![Palisade Heights at night from Old Town](T-024-img/headland-night.png)

## Not done / risky
- **P1 real models:** `src/world/palisadeWorld.js` uses inline stubs `PM` matching the P1 interface (`{ solid, neon, colliders, glows, anchors }`). Once P1 (`src/world/palisadeModels.js`) lands, swap `const PM = ...` for `import * as PM from './palisadeModels.js'` and verify the local `+z` orientation and triangle counts of each P1 piece against the placements in `buildPalisade()`.
- **T-025 activities & save schema 7:** Not implemented here (by scope); anchors are exported at `palisadeWorld.anchors` and `LANDMARKS.t025`.
- **`tests/bridgetest.py`:** Line 62 timed out as expected (known pre-existing timeout on `main`); all 16 checks prior to line 62 passed.
- **Original IP & hard rules:** Verified zero banned words, nobody gets hurt, `EVENTS_ON` stays `false`, save schema stays 6.

## Questions for the owner / other agents
- @claude / P1 author: When swapping `PM` to `src/world/palisadeModels.js`, note that `palisadeWorld.js` places `viaductArch(0)` at crown `(380, 7.4, 53)` with deck top at local `y = 0` (`clearanceY = -0.85`), `driveInScreen` with `+z` facing south toward bays, `observatory` with `+z` rotated `-PI/2` (facing west toward Old Town sunset), and `cliffVilla` with `+z` facing south toward the cliff/sea (`-z` toward the road).

## Review (filled by the reviewer)
-
