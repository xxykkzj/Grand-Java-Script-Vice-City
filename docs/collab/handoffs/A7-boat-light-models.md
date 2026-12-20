# A7 · Boat light strips and a two-deck harbour cruise boat

Agent: antigravity (Gemini) · Branch: `agent/antigravity/A7-boat-light-models` · Status: review

## What changed

- `src/vehicles/boatLightModels.js` (new):
  - **`PALETTES` / `paletteFor(seed)`:** Three deterministic 1980s neon colourways (`pink`, `cyan`, `amber`), zero `#ffffff` vertices. When `seed` is omitted on `strips(id)`, each boat type uses a signature default matching its daytime livery (`sailA` pink, `sailB` cyan, `motor` amber, etc.); passing an explicit numeric `seed` (`0`, `1`, `2`, …) deterministically selects pink / cyan / amber.
  - **`strips(id, seed)` & `STRIP_IDS`:** Non-indexed emissive `BufferGeometry` (`position`, `normal`, `color`, no `uv`, outward CCW winding, **≤ 400 triangles per boat**) fitted directly to every boat hull using `src/vehicles/boatmodels.js`'s exact lofted cross-section equations and `boats.js` / `sawgrassModels*.js` coordinates:
    - Player & rental craft: `jetski`, `runabout`, `sport`, `motor` (with waterline under-hull glow strip + swim-platform underglow + submerged stern light pods), `airboat`, `kayak`.
    - Bay AI traffic: `ferry`, `sailA`, `sailB` (with forestay/backstay masthead festoon bulb strings), `fisher` (wheelhouse windows + outrigger crossbar work lanterns), `marigold` (evening ketch sheer strips, warm cabin windows, twin-mast festoon string).
    - Moored static boats (bonus helpers for T-031): `mooredCruiser`, `mooredSail` (`world/details.js` Driftwood Pier), `mooredMarina` (`world/keyCity.js` Starboard Marina, unit scale `s = 1`), plus compact `cruise` (≤ 400 tris summary).
  - **`cruiseBoat(seed)`:** Original ~26 m two-deck harbour cruise boat in the `boats.js` local frame (`+Z` bow, `+X` port, `y = 0` waterline), returning `{ solid, neon, deck, seats, lights, blocks, board }`:
    - Lofted two-tone hull with 80s painted stripe, stern boarding swim platform, side boarding gangway gates (port & starboard at `z = -9.0`), and bow anchor winch.
    - Covered lower saloon (`y = 1.60..4.55`) with panoramic warm-lit window bays, wide 2.25 m aft doorway, interior refreshment bar with stools, four window booths, forward wheelhouse console, and wrap-around side walkways.
    - Exterior starboard aft staircase (`y = 1.60 -> 4.55`) with non-overlapping deck ramp rectangles verified against `boats.js`'s `heightAt()` step tolerance (`0.56 m`).
    - Open upper deck (`y = 4.55`) with waist-high perimeter safety rails, nine viewing benches (`view: true` seats for skip-time-to-sunset/night), glowing dance floor, and a DJ booth with twin turntables, mixer, twin speaker stacks, chrome arch, and glowing 5-bar equalizer fascia.
    - Two tapered masts with yardarms, radar radome, twin decorative funnel stacks, dark day-visible rigging cables, 43 octahedron festoon bulbs draped across five catenary spans, sheer & underwater hull glow strips, and 13 night-only `createGlow` halo entries `[x, y, z, hex, size, 0]` in `lights`.
- `tools/model-lab/lab.js`:
  - Added the `Boat lights` kit (all 11 game boats overlaid with their `strips(id)` + 3 `cruiseBoat` seeds), dropdown presets (`Boat lights · fleet`, `Boat lights · cruise (3 seeds)`), and `?set=boatlights` (`&view=cruise`) URL trigger. All existing sets (`all-tidewell`, `all-sawgrass`, `all-wayfinding`, `fauna-lineup`, `fauna-poses`) are untouched.
- `docs/collab/handoffs/A7-img/` (new night screenshots):
  - `01-cruise-boat-night-front.png` — `cruiseBoat(0)` (pink) front 3/4 night view with halos.
  - `02-cruise-boat-night-rear.png` — `cruiseBoat(1)` (cyan) rear 3/4 night view showing open upper deck, benches, DJ booth EQ, aft stairs, festoon bulbs, and stern underglow.
  - `03-cruise-boat-3-seeds.png` — all three colour schemes (`pink`, `cyan`, `amber`) side by side at night.
  - `04-fleet-small-night.png` — `jetski`, `kayak`, `airboat`, `runabout`, `sport`, `motor` hulls with `strips()` at night.
  - `05-fleet-bay-night.png` — `sailA`, `sailB`, `fisher`, `marigold`, `ferry` hulls with `strips()` at night.

## How to check

1. Preview in the model lab (night mode enabled automatically):
   ```bash
   node tools/model-lab/build.mjs
   # open the printed index.html with ?set=boatlights or ?set=boatlights&view=cruise
   ```
2. Build and run smoke:
   ```bash
   npm run build
   CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/smoke.py
   git checkout dist/index.html README.md
   ```

## Numbers

### Triangle counts & bounding sizes

| Export | Size (W × H × D m) | Solid tris | Neon tris | Budget |
| --- | --- | ---: | ---: | --- |
| `strips('jetski')` | `1.20 × 0.64 × 3.56` | — | **192** | ≤ 400 |
| `strips('runabout')` | `2.33 × 1.64 × 6.45` | — | **240** | ≤ 400 |
| `strips('sport')` | `3.52 × 3.54 × 11.56` | — | **296** | ≤ 400 |
| `strips('motor')` | `4.95 × 6.61 × 17.47` | — | **400** | ≤ 400 |
| `strips('airboat')` | `2.29 × 2.24 × 5.14` | — | **176** | ≤ 400 |
| `strips('kayak')` | `0.82 × 0.20 × 3.77` | — | **112** | ≤ 400 |
| `strips('ferry')` | `7.00 × 6.53 × 22.07` | — | **288** | ≤ 400 |
| `strips('sailA')` / `sailB` | `2.92 × 11.47 × 9.05` | — | **288** | ≤ 400 |
| `strips('fisher')` | `7.12 × 6.36 × 11.06` | — | **244** | ≤ 400 |
| `strips('marigold')` | `4.16 × 6.66 × 14.12` | — | **232** | ≤ 400 |
| `strips('mooredCruiser')` | `2.13 × 1.47 × 7.05` | — | **92** | ≤ 400 |
| `strips('mooredSail')` | `2.13 × 6.55 × 7.05` | — | **124** | ≤ 400 |
| `strips('mooredMarina')` | `2.31 × 6.86 × 7.05` | — | **148** | ≤ 400 |
| `strips('cruise')` | `7.40 × 10.85 × 26.00` | — | **344** | ≤ 400 |
| `cruiseBoat(seed)` (0 / 1 / 2) | `7.40 × 12.10 × 26.56` | **4,307** | **1,036** | ≤ 6,000 / ≤ 1,200 |

- **Performance / bundle delta:** Models only — not yet imported by `src/main.js` or placed in the world, so runtime draw calls (**+0**), runtime triangles (**+0**), and `dist/index.html` growth (**+0 B**, Low and High unchanged; `viewperf` not applicable until T-031/T-032 wire them). Standalone minified size of `src/vehicles/boatLightModels.js` is **21,821 B** (~21.3 KB).
- **Checks run (local Windows, Chrome + SwiftShader):**
  - Node geometry contract, determinism, budget, zero-`#ffffff`, stair-climb continuity (`heightAt` from `y = 1.60` to `4.55`), seat-on-deck, and `lights` 6-tuple verification: **all passed (0 failures)** across all 15 `STRIP_IDS` and 3 `cruiseBoat` seeds.
  - Model-lab build (`node tools/model-lab/build.mjs`) & headless Chrome night render verification: **66/66 items registered cleanly (0 builder errors, 0 page errors)**; existing kits (`all-tidewell`, `all-sawgrass`, `all-wayfinding`, `fauna-lineup`) verified intact; 5 night screenshots captured and visually inspected.
  - `npm.cmd run build`: passed (`dist/index.html` 3,274.9 KB; restored `dist/index.html` and `README.md` byte-for-byte afterwards).
  - `python tests/smoke.py`: **23/23 passed** (all 5 placement probes clean, 0 page errors).

## Night screenshots

![Cruise boat front 3/4 night (pink)](A7-img/01-cruise-boat-night-front.png)
![Cruise boat rear 3/4 night (cyan)](A7-img/02-cruise-boat-night-rear.png)
![Cruise boat 3 colour schemes at night](A7-img/03-cruise-boat-3-seeds.png)
![Small and medium boats with night strips](A7-img/04-fleet-small-night.png)
![Bay traffic boats with night strips](A7-img/05-fleet-bay-night.png)

## Not done / open questions

- Models are not wired into `src/vehicles/boats.js` or `src/world/` (owned by T-031 and T-032).
- Because the ocean plane in `src/world/sky.js` is opaque at `y = WL` (`local y = 0`), underwater hull glow on `motor` and `cruiseBoat` pairs a waterline cove ribbon just kissing the sea (`y = 0.025..0.16`) + transom/swim-platform underglow with submerged flood pods (`y = -0.18..-0.22`) visible in wave troughs and underwater; T-031 can layer soft additive `createGlow` halos and a water reflection streak beneath them.
- `cruiseBoat(seed).seats` contains 13 seats (9 upper deck, 4 lower saloon), all with `view: true` so T-032's skip-time-to-night works on deck exactly like `motor`, plus bonus `blocks` and `board: { x: 2.2, z: -9.0 }` aligned to the port boarding gangway gate.

## For the dispatcher

- **Could not do inside sandbox:**
  - `git` commands could not read the worktree's parent `.git` metadata outside the sandbox directory, so `git checkout dist/index.html README.md` could not run; instead `dist/index.html` and `README.md` were restored from exact pre-build byte-for-byte backups and verified by SHA-256 hash (`2067D36E...` and `D55252A0...`). Please confirm clean `git status` on those two files before committing.
  - PowerShell execution policy blocked `npm.ps1`; invoked `npm.cmd run build` instead.
- **Outside the narrow single-file claim (`src/vehicles/boatLightModels.js`):**
  - Edited `tools/model-lab/lab.js` (explicitly permitted by the task prompt to preview the new models while keeping existing sets).
  - Added `docs/collab/handoffs/A7-boat-light-models.md` and five night screenshots under `docs/collab/handoffs/A7-img/`.
- **Misses in this brief:**
  - `docs/collab/briefs/T-031-boats-at-night.md` mentions "Ambient boats (`src/actors/marine.js`)" and "`strips(id)` ... per marine type in `marine.js`". Checking `src/actors/marine.js` confirms it only contains sea wildlife (fish, rays, jellyfish, turtles, dolphins, sharks) and **no boats**. Ambient bay traffic boats live in `AI_TYPES` (`src/vehicles/boatmodels.js`: `ferry`, `sailA`, `sailB`, `fisher`) and `MARIGOLD` (`src/vehicles/boats.js`: `marigold`), while static moored boats live in `src/world/details.js` (Driftwood Pier) and `src/world/keyCity.js` (Starboard Marina). `strips(id, seed)` covers all of them (`STRIP_IDS`).
  - `viewperf` was not run because A7 adds unplaced model modules only (not imported by `src/main.js`, +0 runtime draw calls/tris); T-031 and T-032 should run `viewperf` once wired into the world.
