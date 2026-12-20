# HC2 · Halcyon models (T-037 slice 2)

Agent: antigravity (Gemini) · Branch: `agent/antigravity/HC2-halcyon-models` · Status: review

## What changed

- `src/world/halcyonModels.js` (new): procedural low-poly vertex-colour building envelopes for all six frozen HC1 lots (`src/world/halcyon.js`), coastal Art Deco corner beacon lights, and the Halcyon quay & rising bridge cheek-wall kit, built solely from `box`/`cyl`/`shaped`/`merge` with zero textures and zero pure `#ffffff` on solid geometry:
  - **West bank (`district: 'key'`, cool CBD/coastal palette, `aWin` float attribute attached to all solid geometry to merge straight into `keyCity.js`'s `S` batch):**
    - `halcyonTicket(lot, opts)` (`ticket`, `22 × 24 m`, `roofY = 45`, `maxY = 48`): double-height glazed ticket hall podium with four storefront bays, recessed `2.20 m` double glass doors (`2.40 m` surround) under a cantilevered cyan-lit canopy (underside `3.10 m`), upper office tower shaft (`aWin = 3` cool ribbon windows), a glowing octagonal **cyan clock** facing the Solano west gate (`-X`, `y = 19.0 m` above the `12 m` gate beam), and a clear flat landing roof at `y = 45.0 m` (north-offset lift penthouse `≤ 47.74 m`).
    - `halcyonHotel(lot, opts)` (`hotel`, `22 × 20 m`, `roofY = 32`, `maxY = 36`): waterfront lobby & colonnade, recessed `2.20 m` entrance under a pink/cyan marquee (underside `3.15 m`), lower 3-floor tier (`aWin = 1`) opening onto a `5.6 m`-deep **stepped channel terrace** at `y = 17.0 m` (`5 × 3.4 m` shader floor pitch), stepped-back upper tower (`aWin = 1`) with clear `y = 32.0 m` landing roof, and wraparound **lit corner windows** + neon corner ribs on both channel corners (`+X/+Z`, `+X/-Z`) framing the crossing & Solstice Spire from boats.
    - `halcyonCoffee(lot, opts)` (`coffee`, `22 × 5 m`, `roofY = 4`, `maxY = 6`, `frontZ = -1`): low 1-storey pavilion facing north toward the flat west approach with two backlit coffee serving hatches, terrazzo counters, propped mint louvered shutters, thin tie-rod north canopy (underside `2.86 m ≥ 2.6 m`), recessed `2.16 m` service door (`2.40 m` surround), clear `y = 4.0 m` roof, and back-rim neon crest (`≤ 5.60 m`).
  - **East bank (`district: 'old'`, warm stucco/coral palette, no `aWin` on solid geometry to merge straight into `city.js`'s `solid` batch):**
    - `halcyonGuesthouse(lot, opts)` (`guesthouse`, `20 × 20 m`, `roofY = 27`, `maxY = 30`): cream Art Deco stucco guesthouse with horizontal eyebrow bands, recessed `2.20 m` double doors (`2.40 m` surround) under a teal porch canopy (underside `3.05 m`), a **coral stair tower** on the south-west channel/street corner rising to `y = 29.8 m` (`≤ 30.0 m`) with glowing glass-block stair windows, warm individual window bays, lit north-west channel corner windows facing north bay boats, and clear `y = 27.0 m` landing roof.
    - `halcyonFlats(lot, opts)` (`flats`, `24 × 24 m`, `roofY = 24`, `maxY = 26`): **two distinct ground-floor shopfronts** (teal west shop, coral east shop) with recessed `2.18 m` doors (`2.40 m` surrounds), wide display windows, and sloped 7-stripe **striped awnings** facing Lumina (`+Z`, underside `2.76 m ≥ 2.6 m`) below six residential flat storeys with warm individual windows, compact juliet balconies, and a clear `y = 24.0 m` roof with stepped Deco pediment (`≤ 25.78 m`).
    - `halcyonIce(lot, opts)` (`ice`, `24 × 5 m`, `roofY = 4`, `maxY = 6`, `frontZ = -1`): evening ice counter pavilion facing north with two wide gelato hatches, propped teal shutters, thin tie-rod north canopy (underside `2.86 m`), recessed `2.16 m` service door (`2.40 m` surround), clear `y = 4.0 m` roof, and warm pink/amber evening neon crest (`≤ 5.60 m`).
  - **Corner lights & quay / cheek-wall kit:**
    - `halcyonCornerLight(opts)`: standalone Art Deco coastal quay-corner beacon lamp (`0.6 × 4.4 × 0.6 m`, `84` solid + `24` neon tris) with bank-themed collar & vertical neon fin (`#18f0ff` west / `#ff6e78` east), 2 `glows` sprites (warm lantern + neon fin), and 1 ground lamp pool.
    - `buildHalcyonQuay(bank, opts)`: builds the three dry paving slabs (`y = 0`), viewing-terrace paver accent, flush contrasting threshold kerbs at `bank.openings`, exposed retaining walls (`bank.walls`) down to `HALCYON.wallBottomY = -4` with waterline plinth, teal coping (`y = 0.99`, matching `swim.js` traversal), cream double rails & posts (all thickness strictly inland, corner-trimmed to eliminate coplanar z-fighting), cosine-sampled rising bridge **cheek walls** (`bank.cheeks`, sampled with `spanY`, strictly tucked under `z ∈ [44, 62]` and `y ≤ spanY(x, 53)` with Art Deco pilasters), and four coping-mounted corner lights per bank clear of lots, 2 m walks, swim-ups, kit bays, and bridge pylons.
    - `buildHalcyonLot(lotOrId, opts)`, `buildHalcyonBank(bankOrId, opts)`, `buildHalcyonKit(opts)`, and `HALCYON_BUDGET`: return merged `solid` and `neon` geometries (supporting both `{ world: true }` for HC5 placement and `{ world: false }` for origin-centred preview), 6-tuple `glows` (`createGlow` & `neonPools` compatible), ground `pools` (`{ x, z, r, a, rgb }`), `silBoxes` (`5 ≤ 6` per bank), and full `anchors` (`doors`, `lightPoints`, `roofs`, `quayEnds`, `cheekEnds`, `openings`, `swim`, `bay`, plus lot-specific `clock`, `terrace`, `stairTower`, `hatches`, `awnings`).
- `tests/halcyonmodels.mjs` (new, Node): fast pure-Node test suite (`node:test`) checking all six envelopes against HC1's frozen footprints, `roofY`, clear roof landing zones, `maxY`, I-005 door heights & dry approaches, `aWin` attribute contracts, zero pure `#ffffff`, quay/wall/cheek inland & channel clearances, corner-light path/swim/pylon clearances, `silBoxes ≤ 6`, `neonPools` compatibility, and D-007 §4 triangle & 2 MB CPU memory limits.
- `tools/model-lab/lab.js`: registered all 12 Halcyon items (`halcyon_ticket`, `halcyon_hotel`, `halcyon_coffee`, `halcyon_guesthouse`, `halcyon_flats`, `halcyon_ice`, `halcyon_cornerLightWest`, `halcyon_cornerLightEast`, `halcyon_westQuay`, `halcyon_eastQuay`, `halcyon_westBank`, `halcyon_eastBank`), added `window.__showHalcyonCrossing(opts)` (both banks at true 52 m canal spacing with bridge arch context), dropdown presets (`Halcyon kit · crossing (HC2)`, `Halcyon kit · 6 lots`, `Halcyon kit · west & east banks`), and `?set=halcyon` URL trigger. All existing lab kits are unchanged.
- `docs/collab/handoffs/HC2-img/01..04-*.png` (new): Model Lab day & night screenshots of the full crossing (south and north boat approaches) and the south counter hatches + corner lights.

## How to check

1. Fast Node invariant & budget test (also runs in GitHub's Build check):
   ```bash
   node tests/halcyonmodels.mjs
   ```
2. Preview in the Model Lab:
   ```bash
   node tools/model-lab/build.mjs
   # open the printed index.html with ?set=halcyon (toggle Night / Rear view, or select individual Halcyon items)
   ```
3. Build and run smoke regression:
   ```bash
   npm run build
   CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python -B tests/smoke.py
   git checkout dist/index.html README.md
   ```

## Numbers

### Geometry, triangles & CPU memory vs D-007 §4 ceilings

| Export | Size (W × H × D m) | Solid tris | Neon tris | Total tris | Budget |
| --- | --- | ---: | ---: | ---: | --- |
| `halcyonTicket` (west gate) | `21.7 × 47.7 × 23.6` (roof `45`) | 744 | 324 | **1,068** | — |
| `halcyonHotel` (west nose) | `21.3 × 35.6 × 19.6` (roof `32`) | 780 | 552 | **1,332** | — |
| `halcyonCoffee` (west south) | `21.7 × 5.6 × 4.9` (roof `4`) | 396 | 72 | **468** | — |
| **West buildings subtotal** | — | 1,920 | 948 | **2,868** | **≤ 4,500** |
| `halcyonGuesthouse` (east nose) | `19.3 × 29.8 × 19.6` (roof `27`) | 984 | 492 | **1,476** | — |
| `halcyonFlats` (east gate) | `23.3 × 25.8 × 23.5` (roof `24`) | 1,620 | 300 | **1,920** | — |
| `halcyonIce` (east south) | `23.7 × 5.6 × 4.9` (roof `4`) | 396 | 72 | **468** | — |
| **East buildings subtotal** | — | 3,000 | 864 | **3,864** | **≤ 4,500** |
| `halcyonCornerLight` (each) | `0.6 × 4.4 × 0.6` | 84 | 24 | **108** | — |
| `buildHalcyonQuay('west')` | `64.0 × 10.5 × 68.0` (wall to `-4`) | 1,512 | 96 | **1,608** | **≤ 2,500** |
| `buildHalcyonQuay('east')` | `64.0 × 10.5 × 68.0` (wall to `-4`) | 1,524 | 96 | **1,620** | **≤ 2,500** |
| `buildHalcyonBank('west')` | `64.0 × 51.7 × 68.0` · 19 glows · 10 pools · 5 sil | 3,432 | 1,044 | **4,476** | `524,592 B` |
| `buildHalcyonBank('east')` | `64.0 × 33.8 × 68.0` · 17 glows · 10 pools · 5 sil | 4,524 | 960 | **5,484** | `592,272 B` |
| **Combined both banks (`buildHalcyonKit`)** | — | **7,956** | **2,004** | **9,960** | **≤ 15,000** (`5,040` headroom) |

- **Unique retained CPU geometry memory:** `1,116,864 B` (`~1.07 MiB`, including `aWin` on all west solids; `~1.08 MiB` with all 10 silhouette boxes) — well under D-007 §4's **2.00 MB** ceiling.
- **Standalone minified module size (`src/world/halcyonModels.js`):** `28,248 B` (~27.6 KB).
- **Live-world bundle & frame delta:** Models are not wired into `src/main.js` yet (owned by HC5), so `dist/index.html` runtime growth is **+0 B**, Low/High draw calls **+0**, and Low/High triangles **+0** (`viewperf.py` deferred to HC6 once integrated).
- **Checks run (local Windows, Node + Python Playwright with Chrome SwiftShader):**
  - `node tests/halcyonmodels.mjs`: initially failed 1/3 (two multi-arg `addS` / `aWin` argument bugs on `ticket`/`hotel`, then a `2 cm` canopy overhang on `hotel`); fixed and re-run once to confirm — **3/3 passed** (`209 ms`).
  - Model Lab bundle (`node tools/model-lab/build.mjs`) & headless Chrome inspection: **83/83 registered items (0 builder errors, 0 console/page errors)**; existing Tidewell, Life, and Boat Light kits spot-checked clean; crossing view rendered at `3 calls · 21,012 tris` (includes existing `11,040`-tri bridge span + `12`-tri water plane + `9,960`-tri Halcyon kit).
  - `npm.cmd run build`: passed (`3,591,914 B` LF local vs `3,597,674 B` CRLF checked-out; restored `dist/index.html` and `README.md` byte-for-byte afterwards).
  - `python -B tests/smoke.py`: **23/23 passed** (all 5 placement probes clean, 0 page errors).
  - Banned-word scan across all created/modified files: **0 matches**.

## Model Lab Screenshots

### 1. Full Crossing — South Boat Approach (Day & Night)
![Halcyon crossing south approach day](HC2-img/01-halcyon-crossing-day.png)
![Halcyon crossing south approach night](HC2-img/02-halcyon-crossing-night.png)

### 2. North Bay Approach (Night) & South Counters + Corner Lights (Night)
![Halcyon crossing north rear approach night](HC2-img/03-halcyon-crossing-rear-night.png)
![Halcyon coffee & ice counters and corner beacon lights night](HC2-img/04-halcyon-counters-lights-night.png)

## Open questions / integration notes for HC5

- **Batch assembly (0 added draw calls):** Call `buildHalcyonBank('west')` and push `west.solid` directly into Solano Key's `S` (already carries `aWin`) and `west.neon` into `N`, `west.glows` into `glows`, `west.pools` into `keyLampMap`, and `west.silBoxes` (5 boxes) into `urbanBoxes().key`. Call `buildHalcyonBank('east')` and push `east.solid` directly into Old Town's `solid` (no `aWin`), `east.neon` into `neon`, `east.glows` into `glows`, `east.pools` into `createLampMap`, and `east.silBoxes` (5 boxes) into `urbanBoxes().town`.
- **Wall joins with `waterfront.js` & `edges.js`:** `buildHalcyonQuay` omits the pier interval (`z 44..62`) on both banks and the relocated east kit bay (`z 16..32`) per `bank.walls`. Check visual contact between the east relocated kit bay (`x = -363.1`, `z = 16..32`) and the adjacent plain wall ends reported in `anchors.quayEnds`, and verify the buried `edges.js` approach supports (`box(3, 9, wz - 4, ...)`) are hidden/omitted under the new flat landings.
- **Landing roof heights:** Kept HC1's frozen `roofY` values (`45, 32, 4, 27, 24, 4`) with verified clear landing rectangles in `anchors.roofs`; no HC3 re-coordination needed.

## For the dispatcher

- **Could not do inside sandbox:**
  - `git` cannot access the parent worktree metadata outside `C:\Users\biand\Documents\gjsvc-HC2` (`fatal: not a git repository`), so `git checkout dist/index.html README.md` could not run; both files were restored from exact pre-build byte-for-byte backups and verified by identical SHA-256 hashes (`A9D087CF...` and `D55252A0...`). Please confirm clean `git status` on `dist/index.html` and `README.md` before committing.
  - PowerShell execution policy blocked `npm.ps1`; invoked `npm.cmd run build` instead.
  - Did not commit, push, open a PR, or touch `docs/collab/BOARD.md` or `docs/collab/LOG.md` per run constraints.
  - `viewperf.py` was not run because HC2 adds standalone unplaced models not yet imported by `src/main.js` (+0 runtime calls/tris; HC6 owns integrated `viewperf`).
- **Outside the two core code files (`src/world/halcyonModels.js`, `tests/halcyonmodels.mjs`):**
  - Edited `tools/model-lab/lab.js` (explicitly requested by brief to add a lab view for the kit).
  - Added `docs/collab/handoffs/HC2-halcyon-models.md` and four screenshots under `docs/collab/handoffs/HC2-img/` (requested by brief).
- **Misses in this brief:**
  - None; HC1's frozen `src/world/halcyon.js`, `docs/collab/handoffs/HC1-halcyon-plan.md`, and `D-007` specified all lot footprints, wall runs, cheek spans, `aWin` requirements, and triangle/memory budgets unambiguously.
