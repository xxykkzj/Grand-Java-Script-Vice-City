# A11 Lantern Causeway dressing: handoff
Agent: antigravity (Gemini) · Branch: `agent/antigravity/A11-causeway-dressing` · Status: review

## What changed

- **`src/world/lanternModelsDressing.js`** (new): procedural low-poly 1980s coastal Art-Deco dressing kit for the 1 km Lantern Causeway stretch from the Lantern Arch to the Lagoon Bascule (non-indexed vertex-colour `BufferGeometry`, no pure `#ffffff` vertices, separate `neon` + night-only `glows`, zero road colliders):
  - `kioskPullout(seed, opts)` (1,164 solid / 96 neon tris; 18.8 m cantilevered concrete bay outside the parapet with chamfered approach wings, marine pilings & tidal collars, safety railing, corner bollard lanterns, Art-Deco Bait & Brew / Tackle & Coffee serving kiosk with counter stools, 2.74 m awning underside, rooftop marquee frame, benches, cooler, bait crates, and lifebuoy).
  - `fishingPullout(seed, opts)` (1,412 solid / 108 neon tris; 18.8 m cantilevered weathered-cedar fishing bay with timber shade pergola at 2.78 m beam underside, warm festoon bulbs, overhead marquee frame, bait-cutting table, cooler, bucket, 4 angled fishing rods in rail holders, coastal benches, lifebuoy, and an offshore piling with a perched low-poly coastal seabird).
  - `causewaySign(seed, opts)` (192 solid / 48 neon tris; parapet-mounted Deco column and cantilevered double-sided English destination sign with 4.55 m clear road underside and cyan/gold/lime neon trim).
  - `mileMarker(seed, opts)` (96 solid / 36 neon tris; parapet-mounted double-sided backlit English distance marker pylon with warm amber top lantern).
  - `markerBuoy(seed, kind)` (264 solid / 24 neon tris; lighted red port nun, green starboard can, and amber no-wake coastal buoys seated at `TIDEWELL.waterY = -0.60`, top beacon `<= 1.7 m` world height).
  - `causewaySignMesh(placements)`: zero-asset procedural `CanvasTexture` English sign atlas batching all 19 sign, mile-marker, and pull-out marquee faces into **one single draw call**, with `nightU` emissive tuning (`0.28 + 0.50 * uNight`) that stays crisp below HDR bloom at night and dissolves cleanly with the causeway silhouette.
- **`src/world/lanternModels.js`**:
  - Upgraded `bascule()` leaf geometry (`leaves`: `1,312 -> 2,176` tris per bascule, `+864` tris per bascule / `+1,728` total) for I-006 finding 7: added a central keel box-girder, intermediate longitudinal steel stringers, bright teal underside cross-beam trim flanges, alternating yellow/coral diagonal hazard chevron belly panels, cyan & gold tip reflector bands, and flush steel-grid deck expansion ribs, kerb cat's-eye studs, and approach tip hazard chevrons so raised leaves never read as flat black walls from either the road approach or the boat channel.
- **`src/world/lanternCauseway.js`**:
  - Placed 3 pull-out bays cantilevered outside the parapet along the Arch → Tidewell runs (`s = 472` bay-side *Archway Bait & Brew*, `s = 732` sea-side *Driftwood Fishing Bay*, `s = 862` bay-side *Bayview Tackle & Coffee*), leaving Tidewell's landing (`s = 991.7..1276.2`) completely untouched, and stamped matching warm amber light pools into `deckLights()`'s existing `DataTexture` (`+0` calls, `+0` extra textures).
  - Placed 5 double-sided lit English cantilevered signs (`s = 426, 588, 706, 958, 1300`) and 3 lit English mile markers (`s = 516, 758, 912`), all clear of lamps, ladders, bends, and Tidewell's landing, plus 26 lighted channel and hazard marker buoys flanking the Lantern Arch channel, Driftwood Bascule fairway, Lagoon Bascule gate, and open spans (all clear of AI boat routes, `TIDEWELL.water.approach`, `testLaunch`, and `lanterntest.py` checks).
  - Added `leafNightGlow(leafMat)` (`+0` draw calls) to boost night retro-reflectivity on high-chroma leaf safety markings and give raised leaf steelwork a subtle fill without affecting `MeshBasicMaterial` bascule signal-light counts.
  - Attached the single batched `causewaySignMesh` (`+1` static draw call) to `group` with `dissolve(signBatch.material, silFade, false)`.
- **`docs/collab/handoffs/A11-img/`** (new night screenshots at 22:00, 1280 × 720):
  - `01-kiosk-pullout-night.jpg` — *Archway Bait & Brew* kiosk pull-out (`s = 472`), warm deck lighting, flanking channel buoys, and Old Town night skyline.
  - `02-fishing-bay-night.jpg` — *Driftwood Fishing Bay* (`s = 732`) with cedar fishing deck, festoon pergola, angled fishing rods, cooler, and Tidewell tower ahead.
  - `03-lit-signs-buoys-night.jpg` — lit English cantilevered sign (`DRIFTWOOD BASCULE / HORN [B] TO CALL BRIDGE`) at `s = 588` with glowing red/green fairway buoys flanking the causeway.
  - `04-raised-leaf-approach-night.jpg` — raised Driftwood Bascule leaf (74.5°) seen from the east approach, with glowing gold/coral chevrons, steel-grid ribs, and side reflector studs.
  - `05-raised-leaf-underside-buoys-night.jpg` — open Driftwood Bascule seen from the boat channel past the green/red channel buoys, showing the glowing teal coffered underside truss, chevron belly panels, and cyan/gold tip bands.

## Night screenshots

![Archway Bait & Brew kiosk pull-out at night](A11-img/01-kiosk-pullout-night.jpg)
![Driftwood Fishing Bay pull-out at night](A11-img/02-fishing-bay-night.jpg)
![Lit English causeway sign and flanking marker buoys at night](A11-img/03-lit-signs-buoys-night.jpg)
![Raised Driftwood Bascule leaf from the road approach at night](A11-img/04-raised-leaf-approach-night.jpg)
![Open Driftwood Bascule leaf underside and channel buoys at night](A11-img/05-raised-leaf-underside-buoys-night.jpg)

## How to check

```bash
node build.mjs   # or npm run build
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/lanterntest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/smoke.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/viewperf.py --frames 20 --warmup 10 --seed 1986
```

## Numbers

- **Build size (`node build.mjs`):** `dist/index.html` grew from `3,412,435` to `3,423,106` bytes (`+10,671` bytes / `+10.4 KB`). Both `dist/index.html` and `README.md` were restored byte-for-byte after verification.
- **Exact added causeway geometry:** `14,890` triangles total across all 3 causeway chunks and both bascules (`2 × kioskPullout` = 2,520; `1 × fishingPullout` = 1,520; `5 × causewaySign` = 1,200; `3 × mileMarker` = 396; `26 × markerBuoy` = 7,488; upgraded bascule leaves = +1,728; batched sign quads = 38) and **`+1` static draw call** (`causewaySignMesh`).
- **Banned-word scan** on `src/world/lanternModels.js`, `src/world/lanternModelsDressing.js`, `src/world/lanternCauseway.js`: `0` matches.
- **`tests/smoke.py`:** **23/23 passed**, `0` page errors (all 5 placement checks `[]`).
- **`tests/lanterntest.py` (round 2 confirming run after the sign halo & emissive tweak):** **52/54 passed**, `0` page errors (identical to round 1).
  - Passed: all 5 placement checks (`footprints`, `propsOnRoad`, `doorCheck`, `beachCheck`, `parkedCheck`), arch/deck/sea/zone checks, sedan Palisade→Sawgrass drive, parapet car & walker holds, full dry walk, nav & GPS, all boat & Lagoon/Driftwood/Arch passes, traffic wait, DRIFTWOOD LEAP stunt, slow-drop bail, wall crash, all 12 driver-call & jump-light checks (`lights: 296` exact on both bascules), all 36 swim ladders, dolphin patrol, deck light pools (`worst = 13.42 m <= 20 m`), and silhouette fade.
  - Failed (2/54 — **confirmed pre-existing on clean `main`**): `sedan drives back Sawgrass -> Palisade` (`at: [504, 0, 150.5], t: 6.8, n: 33`, `s = 14` Palisade South Cove ramp) and `a bus takes Lantern Key and the arch` (`at: [461.8, 0, 320.5], t: 45, n: 6`, `s = 196` Lantern Key). Running only those drive cases once against the untouched `main` build (`dist/index.html`, SHA-256 `98CF7B1C...`) reproduced **the exact same two failures to the decimal**:
    - `main` forward sedan: `PASS` (`at: [-874.3, 0, 326.8], t: 12.9, n: 34`)
    - `main` return sedan: `FAIL` (`at: [504, 0, 150.5], t: 6.8, n: 33`)
    - `main` bus: `FAIL` (`at: [461.8, 0, 320.5], t: 45, n: 6`)
    Both failures are deterministic pre-existing regressions on `main` (250–450 m outside A11's `s = 258..1375` span; A11 adds zero colliders).
- **`tests/viewperf.py`** (`--frames 20 --warmup 10 --seed 1986`, 960 × 540, SwiftShader): **48/48 gates passed**, `6/6` placement checks clean on both Low and High.

| View | Low (`calls / tris`, before -> after) | High (`calls / tris`, before -> after) |
| --- | --- | --- |
| lagoon | 83 / 661,102 -> 83 / 661,530 (+0 / +428, +0.06%) | 117 / 764,100 -> 117 / 765,788 (+0 / +1,688, +0.22%) |
| driftwood | 65 / 679,942 -> 66 / 693,104 (+1 / +13,162, +1.94%) | 72 / 728,023 -> 74 / 741,185 (+2 / +13,162, +1.81%) |
| cove | 62 / 524,602 -> 62 / 529,930 (+0 / +5,328, +1.02%) | 72 / 728,023 -> 73 / 741,185 (+1 / +13,162, +1.81%) |
| marsh | 62 / 524,602 -> 62 / 529,930 (+0 / +5,328, +1.02%) | 72 / 728,023 -> 73 / 741,185 (+1 / +13,162, +1.81%) |
| hill | 68 / 563,512 -> 68 / 563,592 (+0 / +80, +0.01%) | 87 / 680,271 -> 88 / 680,271 (+1 / +0, +0.00%) |
| street | 79 / 656,702 -> 79 / 656,582 (+0 / -120, -0.02%) | 110 / 755,467 -> 111.5 / 755,481 (+1.5 / +14, +0.00%) |
| bridge | 109 / 642,084 -> 109 / 642,084 (+0 / +0, +0.00%) | 110 / 755,467 -> 112 / 756,491 (+2 / +1,024, +0.14%) |
| rain | 83 / 659,132 -> 83 / 659,162 (+0 / +30, +0.00%) | 87 / 672,037 -> 88 / 672,181 (+1 / +144, +0.02%) |
| quiet | 80 / 657,238 -> 81 / 656,726 (+1 / -512, -0.08%) | 85 / 669,877 -> 85 / 669,661 (+0 / -216, -0.03%) |
| key-east | 111 / 903,485 -> 111 / 903,781 (+0 / +296, +0.03%) | 143 / 1,021,576 -> 143 / 1,022,260 (+0 / +684, +0.07%) |
| crown | 101 / 886,690 -> 101 / 883,854 (+0 / -2,836, -0.32%) | 115 / 959,329 -> 118 / 960,249 (+3 / +920, +0.10%) |
| west-wall | 112 / 875,674 -> 110 / 879,322 (-2 / +3,648, +0.42%) | 135 / 948,727 -> 137 / 947,611 (+2 / -1,116, -0.12%) |

Worst-case deltas across all 24 views: **+3 calls** (`high/crown`, live traffic variance; `+1` static call from A11; Driftwood `+1` Low / `+2` High; Lagoon `+0` Low / `+0` High) and **+13,162 triangles / +1.94%** (budget: `<= +3` calls, `<= +40,000` triangles, `<= +10%`).

## Open questions

- Pull-outs are cantilevered visually outside the existing concrete parapet (`|lat| >= 6.54 m`) because `src/world/links.js` (`clampLink`, `onLinkLand`) was outside A11's claimed files; players see the lit kiosks, fishing spots, benches, and signs right alongside the walkway/road as they drive or walk past. If a future gameplay pass wants players to step out onto the cantilevered pull-out bays and sit or buy snacks, a small `pullouts` widening in `links.js` will unlock walking onto them with no model changes needed.

## For the dispatcher

- **Could not do:** `git` commands inside the sandbox cannot access the parent repository metadata at `../Grand-Java-Script-Vice-City/.git/worktrees/gjsvc-A11`, and PowerShell execution policy blocks `npm.ps1`. Worked around cleanly by running `node build.mjs` directly and backing up/restoring `dist/index.html` and `README.md` byte-for-byte (SHA-256 verified). Also did not commit, push, open a PR, or edit `docs/collab/BOARD.md` / `docs/collab/LOG.md`.
- **Files touched outside claimed scope:** None — only `src/world/lanternModels.js`, `src/world/lanternModelsDressing.js`, `src/world/lanternCauseway.js`, and the handoff + night screenshots (`docs/collab/handoffs/A11-causeway-dressing.md`, `docs/collab/handoffs/A11-img/*.jpg`) were modified/created. Round 2 confirmed the 3-point glow-halo offset and 1-line sign emissive tweak (`0.38+0.85 -> 0.28+0.50`) with a full `tests/lanterntest.py` run (`52/54`, `0` page errors, all placement and signal-light checks clean) and verified against untouched `main` that the 2/54 drive failures (`s = 14` and `s = 196`) are deterministic pre-existing `main` failures.
- **Misses in the brief:** None. Note for the lead/dispatcher: `tests/lanterntest.py` already fails deterministically on clean `main` on `sedan drives back Sawgrass -> Palisade` (`[504, 0, 150.5]`, `t = 6.8`) and `a bus takes Lantern Key and the arch` (`[461.8, 0, 320.5]`, `t = 45`) — worth filing a separate follow-up fix task rather than blocking A11.
