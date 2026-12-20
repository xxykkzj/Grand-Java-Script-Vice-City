# TW3 · Tidewell wave 1, fauna models

Agent: antigravity (Gemini) · Branch: `agent/antigravity/TW3-tidewell-fauna-models` · Status: review

## What changed

- `src/world/tidewellFaunaModels.js` (new):
  - Re-exports `pelican` directly from `src/world/sawgrassModels.js` (zero duplicated geometry) and `PART` / `rigged` from `src/world/palisadeFaunaModels.js`.
  - Adds the two new D-006 §5 wildlife rigs in local +Z metres, grounded at `y = 0`, vertex-coloured with zero `#ffffff`, deterministic across `seed`, and spread-winged for `faunaMaterial(true)`:
    - `skimmer` (Black Skimmer): sleek white belly / glossy black mantle, crisp white inner-wing trailing edge, forked tail, short coral-orange legs & webbed feet (`PART.LEGS`), spread narrow swept wings (`PART.WING_L` / `PART.WING_R`), and red-base / black-tip asymmetric knife bill with elongated lower mandible (`PART.NECK`).
    - `hermitCrab` (Hermit Crab): banded dextral spiral gastropod shell in 3 seeded coastal colourways (`PART.BODY`), peeking coral-red face with upright eye stalks, swept antennae and small right feeder claw (`PART.NECK`), oversized waving left cheliped (`PART.CLAW`, rolls up on negative `aAct.x` while tilting eyes up toward the camera), and four jointed walking legs (`PART.LFL`–`PART.LBR`). The primary shell whorl completely encloses the `faunaMaterial(true)` tuck collapse zone `(x*0.2, 0.09, z*0.2)` so `aAct.y = -2` retracts every limb cleanly inside the hollow shell.
  - Exports `SPECIES`, `tidewellRigs(seed)` (returns merged `BufferGeometry` rigs with `position`, `normal`, `color`, `aPart`, `aPivot`), `PIVOT_SAMPLES` (named pivots, channel docs, static pose tuples, `pitch`/`roll`/`yOffset`, and live `sample(t)` generators for all 8 D-006 §5 album actions plus `scuttle`), and `sampleAct(species, action, t)`.
- `tools/model-lab/lab.js` (edited, outside narrow TW3 file claim — requested by brief "show them in the model lab"):
  - Preserves existing Sawgrass `window.__report` / `window.__items` / `window.__show(names)` API unchanged.
  - Adds `window.__tidewellReport`, `window.__showTidewellLineup()`, `window.__showTidewellPoses()`, and `?set=tidewell` (`&view=poses`) auto-render using `faunaMaterial(true)` alongside a 1.80 m scale figure.
- `tools/model-lab/build.mjs` (edited, outside narrow TW3 file claim):
  - Switched `entryPoints` to `fileURLToPath` so the lab builds cleanly on Windows as well as POSIX, and added `--out <dir>` (defaulting to `os.tmpdir()/lab` on Windows and `/tmp/lab` on POSIX).
- `docs/collab/handoffs/TW3-img/01-lineup-and-scale.png` and `docs/collab/handoffs/TW3-img/02-pivot-poses.png` (new):
  - Model-lab renders showing the 1.80 m scale lineup and all 8 D-006 §5 album poses + crab scuttle.

## How to check

1. Build the model lab and inspect the Tidewell rigs and animated poses:
   ```bash
   node tools/model-lab/build.mjs
   # open the printed index.html with ?set=tidewell (lineup) or ?set=tidewell&view=poses
   ```
2. Build the game bundle and run regression tests:
   ```bash
   npm run build
   CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/smoke.py
   CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/palisadefauna.py
   ```
3. Restore generated files after local build: `git checkout dist/index.html README.md`.

## Numbers

### Triangles & dimensions per rig (D-006 §4 & §5 budgets)

| Species | Source | Size (W × H × D m) | Min Y | Tris / rig | §5 cap | Max live | Max live tris |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| `pelican` | Reused (`sawgrassModels.js`) | `2.12 × 0.86 × 1.43` | `0.000` | **192** | ≤ 1,200 | 2 | **384** |
| `skimmer` | New (`tidewellFaunaModels.js`) | `1.11 × 0.30 × 0.65` | `0.000` | **396** | ≤ 800 | 4 | **1,584** |
| `hermitCrab` | New (`tidewellFaunaModels.js`) | `0.30 × 0.19 × 0.41` | `0.000` | **404** | ≤ 500 | 4 | **1,616** |
| **Total** | **3 instanced draws** | — | — | — | — | **10** | **3,584 / 8,000** (44.8 %) |

- **Performance / bundle delta:** Not placed in the world or imported by `src/main.js` yet, so runtime draw calls (+0), triangles (+0), and `dist/index.html` growth (+0 B) are unchanged on both Low and High tiers. Standalone minified size of `src/world/tidewellFaunaModels.js` is **8,355 B** (~8.2 KB).
- **Checks I ran (local Windows, Chrome + SwiftShader):**
  - Model-lab + Node geometry/budget/determinism/grounding/tuck verification (`verify_tw3.py` in scratch): **26/26 passed** (pelican reuse identity, non-indexed `position`/`normal`/`color`/`aPart`/`aPivot`, no `uv`, no `NaN`, zero `#ffffff`, determinism across seeds, `min.y === 0`, hermit crab tucked vertices strictly inside shell, all `sampleAct()` outputs finite, Sawgrass `__show(['pelican'])` compatibility, `?set=tidewell` auto-render, 0 page errors).
  - `node tools/i18n-extract.mjs --check`: passed (`2544 keys, 142 patterns`).
  - `npm.cmd run build`: passed (`dist/index.html` 3,293,539 B; restored `dist/index.html` and `README.md` byte-for-byte afterwards).
  - `python tests/smoke.py`: **23/23 passed** (all 5 placement checks clean, 0 page errors).
  - `python tests/palisadefauna.py`: **48/48 passed** (0 failed, 0 page errors).

## Visual previews

- `docs/collab/handoffs/TW3-img/01-lineup-and-scale.png` — full cast vs 1.80 m scale figure (pelican lift & pile, skimmer skim & roost, hermit crab 3 shell seeds in wave / scuttle / hide).
- `docs/collab/handoffs/TW3-img/02-pivot-poses.png` — all 8 D-006 §5 album action poses (`pile`, `preen`, `lift`; `skim`, `bank`, `roost`; `wave`, `hide`) plus `scuttle`, driven by `PIVOT_SAMPLES` through `faunaMaterial(true)`.

## Notes & open questions for TW7 (`actors/tidewellFauna.js`)

- Pass `faunaMaterial(true)` (from `src/actors/parkfauna.js`) so `hermitCrab` `hide` (`aAct.y = -2`) tucks all `aPart > 5.5` limbs cleanly inside the spiral shell on the single instanced mesh, matching `palisadeFauna.js`'s tortoise tuck.
- `hermitCrab`'s major waving claw is the biologically authentic **left** cheliped (`clawAt[0] < 0`), so negative `aAct.x` (`-0.68..0`) simultaneously raises the claw upward and tilts the stalked eyes upward toward the camera.
- Confirm whether TW7 wants `SPECIES` keys to stay `['pelican', 'skimmer', 'hermitCrab']` or prefers `crab` as the runtime key in `tidewellFauna.js` (easy alias in TW7 when building its `meshes` map).

## For the dispatcher

- **Outside the narrow D-006 §6 TW3 claim (`src/world/tidewellFaunaModels.js`):**
  - Edited `tools/model-lab/lab.js` and `tools/model-lab/build.mjs` because the brief explicitly asked to "show them in the model lab" and the existing `lab.js` only imported `sawgrassModels.js` while `build.mjs` broke on Windows paths (`URL.pathname`).
  - Added `docs/collab/handoffs/TW3-tidewell-fauna-models.md` and two screenshots under `docs/collab/handoffs/TW3-img/` (`01-lineup-and-scale.png`, `02-pivot-poses.png`).
- **Could not do inside sandbox:**
  - `git` commands could not read the parent worktree metadata (outside the sandbox directory), so `dist/index.html` and `README.md` were restored from exact pre-build backups and verified by SHA-256 hash instead of `git checkout`. Please run `git status` / `git diff --stat` before committing.
  - PowerShell execution policy blocked `npm.ps1`; invoked `npm.cmd run build` instead (same `node build.mjs` script).
- **Misses in this brief:**
  - D-006 §6 listed only `world/tidewellFaunaModels.js` under TW3's claimed files, omitting `tools/model-lab/*` even though the task brief asked to show the models in the model lab.
  - D-006 §5 did not lock canonical species keys (`skimmer` vs `blackSkimmer`, `hermitCrab` vs `crab`) or the `PIVOT_SAMPLES` export shape ahead of TW7; TW7 should import `tidewellRigs`, `PIVOT_SAMPLES`, and `sampleAct` from `src/world/tidewellFaunaModels.js`.
