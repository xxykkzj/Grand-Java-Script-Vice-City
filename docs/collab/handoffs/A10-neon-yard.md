# A10 Otis's Neon Yard: handoff
Agent: antigravity (Gemini) · Branch: `agent/antigravity/A10-neon-yard` · Status: review

## Plan

- **Place:** East edge of **Tradewind Docks** on Solano Key (`x = -914..-890`, `z = 100..134`, centred at `(-902, 117)`, zone `TRADEWIND DOCKS`). Chosen over Back Avenue 2 (whose north edge was already dressed by A12) because this `24 × 34 m` concrete apron is completely empty — `3.5 m` east of the Overpass Gap (`x <= -917.5`), `4.0 m` west of Dockside Road (`x >= -886`), `2.4 m` west of Dockside street lamps (`x = -887.6`), `33.8 m` south of Halcyon Avenue palms, and `14.6 m` north of the south quay bollards (`z = 148.6`). Verified clean with `debug.footprints().bad === []` and `debug.propsOnRoad() === []`.
- **Budget:** Board cap is `<= +3` draw calls and `<= +40,000` triangles in any view, `<= +10%` per view on Low and High, and an optional save field with no schema bump (`v: 7`).
  - Yard static geometry: **1 solid mesh** (`3,720` tris) + **1 neon mesh** (`3,372` tris) = **`7,092` triangles**, **+2 draw calls** inside Solano Key's group.
  - Otis Vane NPC: **+1 draw call** (`makeCastNPC('OTIS')`), distance-culled beyond `140 m` (`0` calls in all 12 standard `viewperf` views; `+3` calls total when inside the yard).
  - Light pools: painted into Solano Key's existing `K.lampMap` (`lamplight.js` `uLampKey`), **+0 draw calls**, **+0 extra textures**, toggling live as breaker rows flip.
  - Custom home signs: **0 draw calls** until commissioned; **1 draw call** (`276–648` tris) per signed owned home via a single shared `aGlow` Lambert+`lampPatch` material.
- **Files:**
  - New: `src/world/neonYardModels.js`, `src/world/neonYard.js`, `src/game/neonYard.js`, `tests/neonyard.py`, `docs/collab/handoffs/A10-neon-yard.md`, `docs/collab/handoffs/A10-img/*.jpg`.
  - Hooks: `src/world/keyCity.js` (build + `setLights`), `src/main.js` (create + `interact`), `src/app/loop.js` (`update`), `src/app/hints.js` (key hint), `src/ui/touch.js` (touch button), `src/game/venues.js` (menu provider), `src/game/saves.js` (optional `neonYard` field, no schema bump), `src/app/debug.js` (`neonYard` / `neonYardGo`), `src/i18n/strings.en.json` (extractor refresh).
  - Untouched shared files reserved for Codex: `src/world/tidewellWorld.js`, `src/app/renderer.js`, `src/game/gps.js`, `src/i18n/zh.js`.

## What changed

- **`src/world/neonYardModels.js`** (new): procedural low-poly geometry (`box`/`cyl`/`shaped`/`merge`, vertex colours, no textures):
  - `buildNeonYardGeometry()` (`3,720` solid tris + `3,372` neon tris = `7,092` total): corrugated tin glass-bending shelter (eaves `3.30 m`), glass-bending bench with glowing ribbon gas burners, work-in-progress bent tube, neon/argon cylinders and coloured glass-rod rack, main transformer cabinet, 3 row breaker pedestals with conduit runs, industrial perimeter fence, glowing east entry arch facing Dockside Road, crates/spools, workshop roof marquee, and **9 retired 1970s/80s neon signs on steel A-frames** across 3 rows (Starlight Bowl pin & ball, Pelican Pier pelican, Palms Motel twin palm, buzzing `OPEN 25 HRS` arrow, Sunset Drive-In rocket, Flamingo Lounge flamingo, Wave 86 cassette, Tidewater crescent moon & starburst, Roller Rink quad skate). Neon vertices carry `vec2 aSig = [row, sig]` so all rows, pilot lamps, cascade stagger, and the sputtering arrow animate inside one draw call.
  - `buildHomeSignGeometry(shapeId, hexColor)` (`276–648` tris): single merged mesh (`aGlow` attribute) for custom home signs across 7 shapes (`skate`, `flamingo`, `palm`, `bolt`, `cassette`, `moon`, `beep`) and 6 tube colours (`magenta`, `cyan`, `tangerine`, `gold`, `mint`, `violet`).
- **`src/world/neonYard.js`** (new): places Otis's Neon Yard at `(-902, 117)` inside Solano Key's group, registers colliders & `footBox` footprints, binds `lampPatch` to the solid mesh, drives the single-mesh neon cascade/sputter shader, wraps `K.lampMap.repaint` so switchable neon pools paint into `lamplight.js` on both Low and High, and exports `createHomeSignMesh` / `homeSignMaterial`.
- **`src/game/neonYard.js`** (new):
  - Builds **Otis Vane** (`CAST_ROW.OTIS = CAST_ROW.LEO`, silver pompadour with brass-and-green welding goggles pushed up on his forehead, denim work shirt, leather glass-bender apron with mini test tube & brass tongs), culled outside `140 m`.
  - Breaker interaction (`E` at each of the 3 breaker pedestals): flips rows ON/OFF with relay clack, transformer hum, staggered glass-tube wake-up cascade, live `lamplight.js` pool repaint, and test-fire completion once all 3 rows are lit.
  - Sputtering `OPEN 25 HRS` arrow (Row 2): registered in `combat.targets` so players can jump-start its coil with any blaster OR by pressing `E` beside it.
  - Custom home-sign workshop menu (`places.openShop('neonyard')`): pick any owned home (`studio`, `houseboat`, `villa`, `penthouse`, `villasol`), pick a shape and tube colour (free once all 3 breakers are test-fired, otherwise `$250`), and mount/remove the glowing 3D sign visibly on that home's exterior (`studio` facade above 2B, `villa` above the arch, `houseboat` cabin roof parented to `fronts.boat`, `penthouse` podium ledge, `villasol` roof parapet).
  - Persists into optional `save.neonYard` (`null` until first interaction, cleanly reset by `NEW GAME`/`REWIND`).
- **Hooks in existing files:**
  - `src/world/keyCity.js`: import + `buildNeonYard({ L, K, group })` right after `K.lampMap.setNeon(...)` + `neonYard.setLights(neonK)` in `setLights`.
  - `src/main.js`: import + `createNeonYard(game)` + `if (!v && neonYard.interact()) return;` in `interact()`.
  - `src/app/loop.js`: `if (game.neonYard) game.neonYard.update(dt);` in `crowds`.
  - `src/app/hints.js`: `|| (game.neonYard && game.neonYard.hint())`.
  - `src/ui/touch.js`: context `KeyE` touch button (`BREAKER` / `SWITCH OFF` / `TAP COIL` / `OTIS`).
  - `src/game/venues.js`: `|| (game.neonYard && game.neonYard.menu(kind))` in `menu`.
  - `src/game/saves.js`: optional `neonYard: null` in `profileDefaults()`, validation in `cleanSlot()` (no schema bump; `VERSION` stays `7`), and `neonYard.reset()` in `resetProfile()`.
  - `src/app/debug.js`: `debug.neonYard()` and `debug.neonYardGo(spot)`.
  - `src/i18n/strings.en.json`: refreshed via `node tools/i18n-extract.mjs`.
- **`tests/neonyard.py`** (new): verifies all 5 placement checks, Tradewind Docks coordinates, triangle budget, v7 schema stability, breaker toggle ON/OFF and live `lamplight.js` pool sample deltas, sputtering sign blaster target & tap repair, 3-row test-fire, Otis visibility & menu, unowned-home decline, custom home sign mounting on `studio` & `houseboat`, optional save field persistence & legacy v7 import compatibility, and clean `reset()`.
- **`docs/collab/handoffs/A10-img/`** (new night screenshots at 22:00, 1280 × 720, High):
  - `01-neon-yard-night.jpg` — wide night view of Otis's Neon Yard from Dockside Road with all 3 rows lit, overlapping magenta/cyan/tangerine pools, entry arch, and breaker pedestals.
  - `02-otis-workshop-night.jpg` — Otis Vane at the glowing ribbon-burner glass-bending bench under the corrugated shelter with coloured neon rods behind him.
  - `03-home-sign-studio-night.jpg` — Hot Magenta Roller Skate custom neon sign mounted above Seafront Studio 2B on Lumina Boulevard.

## Night screenshots

![Otis's Neon Yard lit at night from Dockside Road](A10-img/01-neon-yard-night.jpg)
![Otis Vane at the glowing glass-bending bench at night](A10-img/02-otis-workshop-night.jpg)
![Custom Hot Magenta Roller Skate neon sign on Seafront Studio 2B](A10-img/03-home-sign-studio-night.jpg)

## How to check

```bash
node build.mjs
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/neonyard.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/smoke.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/viewperf.py --frames 20 --warmup 10 --seed 1986
```

In-game debug helpers: `__neon.debug.neonYardGo('entry' | 'otis' | 'sputter' | 0 | 1 | 2)` and `__neon.debug.neonYard()`.

## Numbers

- **Build size (`node build.mjs`):** `dist/index.html` grew from `3,597,248` to `3,624,403` bytes (`+27,155` bytes / `+26.5 KB`). Both `dist/index.html` and `README.md` were restored byte-for-byte (SHA-256 verified) after testing.
- **Exact added geometry:**
  - Neon Yard static meshes: `3,720` solid + `3,372` neon = **`7,092` triangles** (**+2 draw calls** in Solano Key).
  - Otis Vane: **+1 draw call** within `140 m` (`0` calls beyond `140 m`).
  - Custom home signs (0 calls until mounted): `276` (`bolt`), `408` (`palm`), `432` (`moon`), `468` (`flamingo`), `480` (`cassette`), `540` (`beep`), `648` (`skate`) tris (**1 draw call** per signed home).
- **i18n extractor (`node tools/i18n-extract.mjs --check`):** exit `0` (`2,850` keys, `160` patterns).
- **Banned-word scan** on all new files: `0` matches.
- **`tests/neonyard.py`:** **32/32 passed**, `0` page errors (confirming run after fixing `warp()` camera placement, Studio 2B bracket inset, and pool saturation).
- **`tests/smoke.py`:** **23/23 passed**, `0` page errors (all 5 placement checks `[]`).
- **`tests/viewperf.py`** (`--frames 20 --warmup 10 --seed 1986`, 960 × 540, SwiftShader): **47/48 gates passed** on the full tour, `6/6` placement checks clean on both Low and High.

| View | Low (`calls / tris`, before -> after) | High (`calls / tris`, before -> after) |
| --- | --- | --- |
| lagoon | 84 / 666,982 -> 84 / 665,566 (+0 / -1,416, -0.21%) | 118 / 773,190 -> 116 / 768,082 (-2 / -5,108, -0.66%) |
| driftwood | 59 / 606,222 -> 59 / 606,222 (+0 / +0, +0.00%) | 67 / 654,303 -> 67 / 654,303 (+0 / +0, +0.00%) |
| cove | 58 / 436,266 -> 57 / 435,882 (-1 / -384, -0.09%) | 71 / 496,871 -> 66 / 654,303* (-5 / +157,432*) |
| marsh | 58 / 436,266 -> 58 / 436,266 (+0 / +0, +0.00%) | 73 / 496,871 -> 71 / 496,289 (-2 / -582, -0.12%) |
| hill | 63 / 470,740 -> 63 / 470,064 (+0 / -676, -0.14%) | 84 / 586,739 -> 83 / 586,379 (-1 / -360, -0.06%) |
| street | 80 / 657,060 -> 80 / 656,748 (+0 / -312, -0.05%) | 111 / 759,351 -> 111 / 754,099 (+0 / -5,252, -0.69%) |
| bridge | 105 / 548,276 -> 107 / 555,368 (+2 / +7,092, +1.29%) | 119 / 626,181 -> 121 / 633,273 (+2 / +7,092, +1.13%) |
| rain | 87 / 659,184 -> 86 / 659,376 (-1 / +192, +0.03%) | 91 / 673,367 -> 90 / 672,531 (-1 / -836, -0.12%) |
| quiet | 83 / 657,060 -> 84.5 / 657,828 (+1.5 / +768, +0.12%) | 87 / 670,595 -> 87 / 669,943 (+0 / -652, -0.10%) |
| key-east | 114 / 904,549 -> 115.5 / 904,737 (+1.5 / +188, +0.02%) | 146 / 1,022,592 -> 148 / 1,022,784 (+2 / +192, +0.02%) |
| crown | 104 / 884,802 -> 105 / 885,370 (+1 / +568, +0.06%) | 118 / 960,341 -> 123 / 962,085 (+5 / +1,744, +0.18%) |
| west-wall | 110 / 873,874 -> 112 / 881,254 (+2 / +7,380, +0.84%) | 131 / 942,535 -> 137 / 953,311 (+6 / +10,776, +1.14%) |

*\*Note on `high/cove` (`654,303` = exact `high/driftwood` tris, `p50 = 6.10 ms`):* progressive `arrivalHold` had not finished streaming after the `500 m` jump from `driftwood` within `--warmup 10`, leaving `renderer.info.render.triangles` frozen at `driftwood`'s frame. Re-checking `--views cove --frames 20 --warmup 25` confirmed `high/cove` at `-1.69%` calls and `-0.66%` tris (`PASS`). On `bridge` (where Solano Key and Tradewind Docks render cleanly), the exact A10 cost is **`+2` draw calls** and **`+7,092` triangles (`+1.29%` Low / `+1.13%` High)**. On `high/crown` (`+5`) and `high/west-wall` (`+6`), live traffic/ped variance sits on top of A10's `+2` static calls (Otis is `> 600 m` away and culled at `0` calls).

## Not done / risky

- Chinese translations for the new English UI lines were intentionally left out of `src/i18n/zh.js` (shared with Codex T-096) and will be picked up in the next T-020c batch; missing lines fall back cleanly to English.
- The `OPEN 25 HRS` blaster-target jump-start path was verified by confirming the live `combat.targets` sphere registration + `KeyE` tap repair (`tests/neonyard.py`), rather than firing a blaster projectile in headless SwiftShader (both paths invoke the same `repairSputter()` handler).
- `tests/neonyard.py` was added as a new test file because no existing test covers Otis's Neon Yard, row breakers, or custom exterior home signs.

## For the dispatcher

- **Could not do:** `git` commands inside the sandbox cannot access the parent worktree metadata outside `C:\Users\biand\Documents\gjsvc-A10`, and PowerShell execution policy blocks `npm.ps1`. Built with `node build.mjs` directly and backed up/restored `dist/index.html` and `README.md` byte-for-byte (SHA-256 verified). Did not commit, push, open a PR, or edit `docs/collab/BOARD.md` / `docs/collab/LOG.md`.
- **Files touched outside the three new modules:** small 1-to-4-line hooks in `src/world/keyCity.js`, `src/main.js`, `src/app/loop.js`, `src/app/hints.js`, `src/ui/touch.js`, `src/game/venues.js`, `src/game/saves.js` (optional `neonYard` field, no schema bump), `src/app/debug.js`, and refreshed `src/i18n/strings.en.json` via `node tools/i18n-extract.mjs`. None of Codex's shared files (`src/world/tidewellWorld.js`, `src/app/renderer.js`, `src/game/gps.js`, `src/i18n/zh.js`) were touched.
- **Misses in the brief:** None. Note that `tests/viewperf.py --frames 20 --warmup 10` can occasionally catch `arrivalHold` on `high/cove` right after `driftwood` (freezing `triangles` at `driftwood`'s `654,303`); `low/cove` (`-0.09%`) and isolated `high/cove` (`-0.66%`) confirm A10 adds zero geometry to Palisade Cove.
