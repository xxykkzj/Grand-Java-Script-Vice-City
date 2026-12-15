# T-024 Palisade Heights: the district you can drive into — handoff
Agent: antigravity · Branch: agent/antigravity/T-024-palisade-terrain · Status: review

## What changed
### New files
- `src/world/palisade.js` — pure terrain, road, and spatial data (no Three.js rendering): three-tier limestone headland heightfield (`x +460..+820, z -150..+170`, `y = 0, 14, 28–30 m`), Lumina East Viaduct C1 cosine arch (`x +300..+460, z 44..62`, flat 20 m approaches `300..320`/`440..460`, 40 m cosine ramps `320..360`/`400..440`, flat 40 m crown `360..400` at `y = 7.38 m` matching P1 `viaductArch` with `6.50 m` clearance above `y = 0` / `7.10 m` above `WL` across `33.6 m` navigable channel `363.2..396.8`), South Cove Jetty (`+540, +170`, two swim exit ladders), Summit Helipad (`+735, -15, y 30`), Grand Stair flights matching P1's `32.1 m` run (`546..578.1` and `656..688.1`), switchback `PALISADE_ROAD_RECTS`, AI traffic nodes/links, `clampPalisade()`, `palisadeZoneName()`, `registerPalisade()` (`surf.curve` + helipad `surf.rect`), and T-025/T-026 landmark anchors (villas aligned to P1 variants `0 = Villa Sol`, `1 = Villa Cascada`, `2 = Villa Horizon`).
- `src/world/palisadeWorld.js` — district builder (`buildPalisade`) wired to P1's real procedural models (`import * as PM from './palisadeModels.js'`; all inline stubs deleted). Builds the painted three-tier terrain mesh (`groundMaterial` + night lamp map, 1 call, `24,518` tris), merged static solid & emissive neon geometry across 59 real P1 placements (`47,808` tris, 2 calls), glow sprites (1 call), instanced swaying hillside palms alongside 8 curated hero P1 `terracePalm` planters (1 call), signboards (1 call), and 1-draw-call `silBoxes` silhouette.
- `tests/palisadetest.py` — 25 automated Playwright checks covering placement checks, `palisadeWorld.stats`, tier heights/dryness, district culling (300/330 m + silhouette), sedan round-trip Old Town → viaduct → switchbacks → summit → Old Town, bus climb, player walking all 3 tiers + Grand Stair, boat passing under viaduct arch & stopped by approaches/bluffs, South Cove Jetty swim exit (`E`), Summit Helipad landing, GPS drive/walk/boat routing, HUD zone names, bigmap POIs, AI traffic elevation tracking, plus optional `--viewperf` (Palisade Low/High views) and `--shots`.
- `docs/collab/handoffs/T-024-img/` — 4 refreshed screenshots rendered with P1's real models (`viaduct-day.png`, `switchbacks.png`, `summit-sunset.png`, `headland-night.png`).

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
Regression suite (all rerun after wiring P1 models and rebuilding):
- `tests/palisadetest.py`: **25/25 PASS** (`STATS {"tris": 47808, "groundTris": 24518, "palms": 58, "pieces": 59}`)
- `tests/smoke.py`: **22/22 PASS**
- `tests/beach.py`: **35/35 PASS**
- `tests/navtest.py`: **PASS** (`9,621,234` bytes retained, all existing routes unchanged)
- `tests/savetest.py`: **25/25 PASS** (save schema remains 6; T-025 owns schema 7)
- `tests/waterfronttest.py`: **59/59 PASS**
- `tests/propstest.py`: **17/17 PASS**

Debug probes:
- `__neon.debug.footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad`, `__neon.palisadeWorld.check()` — all `[]`.
- `__neon.palisadeWorld.anchors` — world-space anchors for T-025/T-026 (Drive-In screen/kiosk/bays, Observatory, Radio Mast `ospreyNest`/`perches`, 3 Cliff Villas `door`/`infinityPool`/`garage`/`balcony`, Overlooks `photoSpot`/`telescope`/`benches`, Helipad, Jetty, hillclimb/skate/stunt spots).

## Numbers
### Bundle size (`dist/index.html`, not committed)
- `origin/main` (merged with P1 `palisadeModels.js` unused): `2913.9 KB` (`2,983,796` bytes)
- T-024 + P1 real models: `2964.5 KB` (`3,035,656` bytes) — **+50.6 KB** (`+51,860` bytes)

### Palisade geometry totals (real P1 models, see `docs/archive/handoffs/P1-palisade-models.md`)
- Merged static `solid + neon` mesh: **`47,808` triangles** (2 draw calls, 59 P1 piece placements: 1 `viaductArch`, 2 `viaductSegment`, 1 `driveInScreen`, 1 `driveInKiosk`, 8 `speakerPost`, 1 `observatory`, 1 `radioMast`, 3 `cliffVilla` v0/v1/v2, 14 `retainingWall`, 8 `hairpinBarrier`, 2 `grandStair`, 3 `overlookDeck`, 8 hero `terracePalm`, 6 `cliffFace` + slope-following ramp decks/guardrail, jetty, gateway arch & street lamps).
- Three-tier painted terrain heightfield: **`24,518` triangles** (1 draw call).
- Hillside swaying palms: `58` on High / `34` on Low (1 `InstancedMesh` draw call).

### `tests/viewperf.py` (SwiftShader, `960x540`, `dpr=1`, `--frames 30 --warmup 15 --seed 1986`)
Baseline: `origin/main` build vs `T-024 + P1` build. All **28/28** gates (calls & triangles, Low & High) **PASS**:

| View | Low Calls (before → after, Δ) | Low Tris (before → after, Δ) | High Calls (before → after, Δ) | High Tris (before → after, Δ) |
| --- | --- | --- | --- | --- |
| `street` | 74 → 75 (**+1.35%**) | 605.1k → 605.6k (**+0.07%**) | 107 → 108 (**+0.93%**) | 709.6k → 713.5k (**+0.56%**) |
| `bridge` | 103 → 104 (**+0.97%**) | 615.6k → 615.9k (**+0.05%**) | 118 → 118 (**+0.00%**) | 693.3k → 693.4k (**+0.02%**) |
| `rain` | 79 → 80 (**+1.27%**) | 604.9k → 607.0k (**+0.34%**) | 84 → 85 (**+1.19%**) | 622.4k → 622.9k (**+0.07%**) |
| `quiet` | 75 → 77 (**+2.67%**) | 600.8k → 603.4k (**+0.45%**) | 81 → 82 (**+1.23%**) | 616.2k → 619.2k (**+0.49%**) |
| `key-east` | 104 → 105 (**+0.96%**) | 833.9k → 833.1k (**-0.09%**) | 135 → 136 (**+0.74%**) | 949.8k → 948.1k (**-0.18%**) |
| `crown` | 95 → 96 (**+1.05%**) | 813.3k → 813.4k (**+0.01%**) | 109 → 110 (**+0.92%**) | 889.0k → 888.0k (**-0.11%**) |
| `west-wall` | 107 → 109 (**+1.87%**) | 809.4k → 810.9k (**+0.18%**) | 132 → 129 (**-2.27%**) | 888.1k → 878.1k (**-1.13%**) |

### Inside Palisade Heights (`tests/palisadetest.py --viewperf --frames 30 --warmup 15 --seed 1986`)
| View | Low Calls / Tris | High Calls / Tris |
| --- | --- | --- |
| `palisade-viaduct` (Old Town overlap) | 72 calls / 729.8k tris | 91 calls / 841.9k tris |
| `palisade-switchbacks` | 58 calls / 520.0k tris | 76 calls / 631.0k tris |
| `palisade-summit` (sunset) | 97 calls / 399.9k tris | 125 calls / 469.3k tris |

### Screenshots
![Lumina East Viaduct by day](T-024-img/viaduct-day.png)
![Switchbacks and Starlite Drive-In](T-024-img/switchbacks.png)
![Wave 86 Summit at sunset](T-024-img/summit-sunset.png)
![Palisade Heights at night from Old Town](T-024-img/headland-night.png)

## P1 integration & fit notes (`palisadeModels.js` untouched)
- **`viaductArch` & `viaductSegment`:** P1's `viaductArch` has a 40 m flat deck (`y = 0`), soffit at `-0.88`, and piers down to `-9.5` at `x = ±18.4` (`33.8 m` clear channel). Placed at `(380, 7.38, 53)` (`6.50 m` clearance above `y = 0`, `7.10 m` above `WL = -0.6`) and updated `palisade.js` to flat 20 m approaches (`300..320`, `440..460`) + 40 m cosine ramps (`320..360`, `400..440`) + 40 m flat crown (`360..400`), skipping custom `deckStrip` asphalt over P1's flat decks to prevent z-fighting. **Note on P1 piers:** at deck `y = 7.38`, P1's pier bottoms reach `7.38 - 9.5 = -2.12`, stopping ~1.5 m above the `-3.6 m` channel seabed; `palisadeWorld.js` adds two concrete footing extensions (`y = -2.0..-4.8`) underneath so piers seat into the seabed.
- **`grandStair`:** P1 climbs along `-Z` (`+Z` downhill) with an exact `32.1 m` run for `rise = 14`. Updated both flights in `palisade.js` to `32.1 m` (`546..578.1` and `656..688.1`) and placed with `yaw = -PI / 2` to ascend east (`+X`).
- **`hairpinBarrier`:** P1's `+Z` faces outward over the cliff/sea (`-Z` chevrons/neon face traffic), opposite the stub convention, so all flat hairpin/rim barrier yaws were flipped to face outward. Along sloping Ramp 1A (`x = 496.4`, 12% grade), flat horizontal barriers floated at their downhill ends, so Ramp 1A uses a slope-hugging `shaped` guardrail in P1's palette while all flat hairpins and summit rims use `PM.hairpinBarrier`.
- **`cliffVilla`:** P1's recessed infinity pools place water at local `y = -0.12` (v0/v2) and `-0.42` (v1) below the `y = 0` deck. On flat tier terrain (`y = 14` / `28`), the ground heightfield would poke through the sunken water box; `palisadeWorld.js` elevates each villa onto a low limestone terrace pad (`+0.35 m` for v0/v2, `+0.65 m` + grounded entry plinth for v1) so all three pools and underwater neon strips stay unobstructed. Variant IDs were also mapped to match P1 (`0 = Villa Sol`, `1 = Villa Cascada`, `2 = Villa Horizon`).
- **`observatory` & `driveInScreen`:** Signboards were repositioned so `STARLITE DRIVE-IN` sits on the screen's lower apron plinth (leaving P1's sunburst crown clear) and `WAVE 86 FM · SUMMIT` sits cleanly above P1's east portico marquee canopy (`y = 35.3`, facing Summit Plaza/Helipad) without overlapping its neon trim or west sunset balcony.
- **`terracePalm` & `cliffFace`:** Placed 8 curated hero P1 `terracePalm` planters around landmarks (keeping 58 hillside palms on the 1-call instanced `palmMesh`). Placed `cliffFace` at `y = -0.35` strictly along the tall North, East, and South bluffs (skipping the low `y = 0` west coastal lawn), and guarded empty `neon` geometries (`count === 0`) in `placePiece()`.

## Not done / risky
- **T-025 activities & save schema 7:** Not implemented here (by scope); all world-space anchors from P1 (`screenRect`, `infinityPool`, `speakerBays`, `ospreyNest`, `photoSpot`, etc.) plus `LANDMARKS.t025` are exported on `__neon.palisadeWorld.anchors`.
- **Original IP & hard rules:** Verified zero banned words, nobody gets hurt, `EVENTS_ON` stays `false`, save schema stays 6, `src/world/palisadeModels.js` untouched.

## Questions for the owner / other agents
- None — P1 pieces are integrated, aligned, and verified across all test suites and `viewperf.py` (28/28 PASS).

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-16)

Run by Haiku subagents on the owner's PC, after merging origin/main (2e46e66: A6, T-028, the span median curb) into this branch:
- Stub version (before the P1 swap): palisadetest 25/25 and all suites pass; viewperf 28/28, calls <= +2.67 %, tris <= +0.57 %.
- Final (P1 models, merged main): palisadetest 25/25, smoke 22/22, beach 35/35, savetest 25/25, navtest pass, waterfronttest 59/59, propstest 34/34, backrowtest 28/28, parktest 35/35.
- viewperf vs a fresh origin/main build (--frames 60 --warmup 40 --seed 19): 28 PASS / 0 FAIL; worst calls +4.27 % (high/bridge), worst tris +0.55 % (high/street). Timings advisory (other builds were running).
- No banned words in the diff. bridgetest not run: it fails on plain main too (see LOG).
- Traffic: a review worried spawns could land on Palisade edges; `place()` in traffic.js already rejects spawns more than 300 m from the player for its first 75 tries, so no change needed.
