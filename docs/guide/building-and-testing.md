# Building, Architecture & Testing

← [Back to README](../../README.md)

## Building

Requires **Node.js 18+**. Dependencies are minimal (`three`, `esbuild`, `acorn`).

```sh
npm install          # once
npm run build        # bundles src/ -> dist/index.html and refreshes README music credits
npm run dev          # unminified watch build while editing src/
```

`build.mjs` bundles `src/main.js` as a minified IIFE via esbuild, bakes the CC0 models from `assets/packed/` into a single compact binary via `tools/bake-models.mjs`, inlines the bundle into `src/index.html` to produce **`dist/index.html`**, and runs `tools/build-music-credits.mjs` to keep `README.md`'s music credits table in sync with `assets/music/manifest.json`.

### Build flags

- `--debug-api=on` *(default)*: Always installs `window.__neon` and `__neon.debug` (used by automated tests against `dist/index.html`).
- `--debug-api=query`: Installs the debug API only when opened with `?debug` in the URL (or in `npm run dev`).
- `--debug-api=off`: Strips `src/app/debug.js` completely for a release build (`node build.mjs --debug-api=off`).
- `--debug`: Emits an unminified bundle without watch mode.

> **Branch hygiene:** Feature branches never commit `dist/index.html` (only the integrator rebuilds and commits it on `main`). Restore `dist/index.html` after local test builds (`git checkout -- dist/index.html`).

## What ships

`src/` holds **152 JavaScript modules** (~3.73 MB), `src/index.html` (~60.5 KB), and `src/i18n/strings.en.json` (~155 KB). Everything compiles into one self-contained `dist/index.html` (**~3,068 KB / ~3.0 MB** minified: Three.js 0.187.0 ~606 KB, game code & Simplified Chinese ~1,993 KB, baked CC0 models ~409 KB, HTML + CSS ~60.5 KB—zero external images, audio files, or web fonts).

The `assets/` directory (~19 MB, 149 GLB models) is a reference library; only the 24 CC0 entries listed in `MODELS` inside `tools/bake-models.mjs` are embedded into `dist/index.html`. See [assets/README.md](../../assets/README.md) and [assets/CREDITS.md](../../assets/CREDITS.md).

## Architecture highlights

- **Procedural low-poly style:** Custom geometry helpers (`box`, `cyl`, `shaped`, `merge` in `src/core/util.js` and `src/vehicles/models.js`) with vertex colours and procedural canvas atlases—no external textures. See [docs/MODEL_BRIEF.md](../MODEL_BRIEF.md).
- **Draw-call discipline:** Static architecture, rooftops, and props merge into per-district solid and neon meshes. Repeated elements (windows, palms, street trees, lamps, pedestrians, vehicles, marsh plants, wildlife) use `InstancedMesh` or `BatchedMesh`. Far districts swap to 1-draw-call horizon silhouettes (`src/world/districts.js`).
- **Shared geometry truth:** Pure-data world modules (`layout.js`, `key.js`, `park.js`, `palisade.js`, `links.js`) feed rendering, collisions, navigation grids, GPS, traffic, maps, and placement validators from a single source of truth.
- **High-quality rendering & shadows:** `src/world/post.js` (HDR target, selective ACES Filmic tone mapping, bloom, FXAA), `src/world/shadows.js` (48 m tiled static shadow casters + culled dynamic instances), `src/world/envlight.js` (procedural PMREM IBL), `src/world/lamplight.js` (shared ground/actor/vehicle night lamp maps), and `src/world/wetDeck.js` (rain-wet road & deck sheen).
- **Diagnostics:** `debug.bootTimes()` (`src/app/boot.js`) reports User Timing phases for cold boot profiling; `debug.mem()` (`src/app/memory.js`) reports per-district geometry, texture, and draw-call budgets.

## Source layout

```text
src/
  index.html        HUD markup, CSS, title & pause screens, map & album overlays
  main.js           Boot sequence, loading progress, world wiring, input handlers
  app/              renderer.js, loop.js, hints.js, audioMixer.js, debug.js,
                    boot.js (boot timings), memory.js (GPU memory audit), perf.js
  core/             input.js, util.js (geometry, spatial grid, solids), quality.js, adaptive.js
  i18n/             i18n.js (runtime translation & MutationObserver), zh.js (Simplified Chinese),
                    starter.js (fallback sample), strings.en.json (extracted key index)
  world/            Old Town: layout.js, city.js, streetscape.js, backRow.js, backRowModels.js,
                    details.js, beach.js, pier.js, streettrees.js, streetPropModels.js,
                    edges.js, waterfront.js, waterfrontModels.js, barberpole.js
                    Solano Key: key.js, keyCity.js, keyscape.js, spire.js, cherrytree.js,
                    causewaySpan.js, bridgeModels.js, homefronts.js, ads.js
                    Sawgrass Key: park.js, parkWorld.js, sawgrassModels.js / 2 / 3, lagoonGlow.js
                    Palisade Heights: palisade.js, palisadeWorld.js, palisadeModels.js,
                    palisadeFaunaModels.js
                    Lantern Causeway: links.js, lanternCauseway.js, lanternModels.js, lanternStubs.js
                    Shared: roads.js, districts.js, horizon.js, sky.js, waves.js, sea.js,
                    underwater.js, environment.js, fireworks.js, glow.js, headlamps.js,
                    lamplight.js, neonpools.js, motes.js, post.js, shadows.js, envlight.js,
                    wetDeck.js, surfaces.js, rampGeo.js, props.js, loose.js, kits.js, textures.js
  actors/           blocky.js (refined block people & 23 hairstyles), peds.js, pedprops.js,
                    traffic.js, beachgoers.js, animals.js, marine.js, parkfauna.js,
                    cat.js, moves.js, act2cast.js
  player/           player.js (courier & skating), camera.js (orbit + Auto/Manual follow),
                    vault.js (vault & climb traversal), swim.js, cockpit.js
  vehicles/         vehicles.js, types.js (16 types), models.js, heroCars.js, heroCarMid.js,
                    heroCarModels.js / 2, boatmodels.js, boats.js, wake.js, sinking.js, effects.js
  game/             story.js, story2.js, missions.js, jobs2.js, cutscene.js, palisadeStory.js,
                    playerState.js, rules.js, saves.js, combat.js, damage.js, pursuit.js,
                    events.js (EVENTS_ON = false), interiors.js, roomPrimitives.js, roomcam.js,
                    dress.js, redress.js, places.js, venues.js, venuerooms.js, salon.js,
                    homes.js, homerooms.js, penthouse.js, spire.js, spireroom.js, pier.js,
                    park.js, parkAlbum.js, parkLines.js, activity.js, eat.js, parking.js,
                    rooftops.js, stunts.js, cinematic.js, nav.js, gps.js
  audio/            audio.js (Web Audio synth & SFX), themes.js, music.js (Blue Pelican player)
  cheats/           cheats.js (NEON-DOS console & 19 codes)
  ui/               hud.js, touch.js (touch UI + pause/settings), bigmap.js, heathint.js
```

## Testing & verification

Headless browser checks live in `tests/` and use **Python + Playwright** driving Chrome with SwiftShader (`--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --mute-audio`, configured in `tests/common.py`). Set `CHROME` if Chrome is not at `/usr/bin/google-chrome`.

### Core regression suite

Run after `npm run build`:

```sh
python tests/smoke.py
python tests/beach.py
python tests/cheat.py
python tests/savetest.py
python tests/parktest.py
```

### Feature & system checks

- **Offline Node logic suites (no browser needed):** `python tests/camfollow.py --logic` (camera follow) and `python tests/vaulttest.py --node` (vault & climb probe). Both also run full browser tests without the flag.
- **Districts & links:** `tests/backrowtest.py`, `tests/bridgetest.py`, `tests/palisadetest.py`, `tests/lanterntest.py`, `tests/lanternmodels.py`, `tests/lagoontest.py`, `tests/waterfronttest.py`.
- **Vehicles, props & nav:** `tests/herotest.py`, `tests/heroalloc.py`, `tests/carflicker.py`, `tests/driverslots.py`, `tests/propstest.py`, `tests/solidpairs.py`, `tests/popin.py`, `tests/navtest.py`.
- **Graphics & performance:** `tests/viewperf.py` (before/after Low & High draw calls and triangles across standard camera views), `tests/postviews.py`, `tests/shadowviews.py`.
- **Internationalisation:** `node tools/i18n-extract.mjs`, then `python tests/i18ntest.py` (plus `smoke.py` and `savetest.py` under `NEON_LOCALE=en-US` and `NEON_LOCALE=zh-CN`; see [tests/README.md](../../tests/README.md)).

### Required placement checks

Every change must keep these five debug checks returning `[]`:

- `__neon.debug.footprints()`
- `__neon.debug.propsOnRoad()`
- `__neon.debug.doorCheck()`
- `__neon.debug.beachCheck()` (includes Sawgrass Key and Starlight Pier checks)
- `__neon.debug.parkedCheck().bad`

## Developer tools (`tools/`)

- `tools/model-lab/` — Standalone viewer for procedural model modules with live triangle counts.
- `tools/zfight-scan.py` / `tools/zfight-scan.js` — Scans interiors for coplanar / Z-fighting faces.
- `tools/i18n-extract.mjs` — Extracts translatable English strings into `src/i18n/strings.en.json`.
- `tools/bake-models.mjs` — Packs licensed CC0 GLBs into the embedded binary blob.
- `tools/build-music-credits.mjs` — Updates `README.md` between the `<!-- music-credits -->` markers from `assets/music/manifest.json`.
- `tools/glb-info.mjs`, `tools/pack-glb.mjs`, `tools/build-asset-manifest.mjs`, `tools/build-gallery.mjs`, `tools/build-readme-table.mjs`, `tools/convert-obj.mjs` — Asset-library pipeline tools (see [assets/README.md](../../assets/README.md)).

---

## Related guides

- [How the agents collaborate](agents.md)
- [Controls, settings, saves & languages](settings-and-languages.md)
- [Project rules (AGENTS.md)](../../AGENTS.md)
