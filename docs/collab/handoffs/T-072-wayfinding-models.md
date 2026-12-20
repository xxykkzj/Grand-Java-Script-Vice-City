# T-072 Wayfinding sign models (D-008 phase 1): handoff
Agent: antigravity · Branch: agent/antigravity/T-072-wayfinding-models · Status: review

## What changed
- `src/world/wayfindingModels.js` (new): reusable pole-mounted low-poly wayfinding sign kit for D-008 §3 phase 1, with zero colliders (`colliders: []`) and English-only uppercase street signage:
  - `doubleNotchArrow(opts)` (plus `doubleNotchArrowRight`, `doubleNotchArrowLeft`, `doubleNotchMarkRight`, `doubleNotchMarkLeft`): Art Deco double-notch silhouette housing clamped to existing street poles (`poleRadius = 0.105 m`, fitting Old Town's `#3b3350` street lamp shafts of `~0.097 m` at `y = 2.85 m`), cantilevered left (`-X`) or right (`+X`), with twin hot-pink (`#ff2bd1`) emissive double-notch chevrons on both `+Z` and `-Z` faces, ivory tip diamond, and subtle night halo sprite. Includes `compact: true` for far-kerb repeat marks.
  - `destinationPanel(opts)` (plus `destinationPanelRight`, `destinationPanelLeft`): pole-mounted English destination blade (`CORAL BEACH`, `BACK BAY`, etc.) with double-notch tail shoulder, pointed directional prow with emissive chevrons, overhanging cream visor lips, backlit hood strip, `anchors` (`mount`, `tip`, `frontFace`, `backFace`), and `panel` face metadata (`faceZ = 0.043 m`, 7 mm proud of the housing for zero z-fighting).
  - `WAYFINDING_LABELS`, `paintWayfindingAtlas`, `wayfindingFaceQuad`, `wayfindingFaceMaterial`, `wayfindingTextMesh`, `oppositeDir`: zero-asset procedural CanvasTexture English sign atlas and single-draw-call batched text mesh helper. On the rear (`-Z`) face, the arrow flips via `oppositeDir` so both sides read left-to-right English while pointing toward the same physical arrowhead tip. Uses `nightU` emissive boost so panels stay legible at walking distance both day and night.
  - Scale & clearance constants (`WAYFINDING_MOUNT_Y = 2.9`, `WAYFINDING_ARROW_Y = 2.85`, `WAYFINDING_STACK_STEP = 0.54`, `WAYFINDING_POLE_RADIUS = 0.105`, `WAYFINDING_ACCENT = '#ff2bd1'`). Lowest geometry sits at `>= 2.65 m` (above the 1.80 m standing / 2.11 m skating courier and AGENTS.md's 2.60 m canopy underside standard).
- `tools/model-lab/lab.js`: registered the 6-piece Wayfinding kit (`all-wayfinding` + `Wayfinding` optgroup), added optional textured face rendering and batched `wayfindingTextMesh` merging, and spaced cantilevered models cleanly by bounding `minX` without changing Sawgrass or Tidewell behavior.
- `tests/wayfindingmodels.py` (new): Node contract/scale/determinism/no-solids/English-only checks + headless Chrome Model Lab draw-call, batching, front/rear night-brightness, and control checks.
- `.github/workflows/tests.yml`: added `['wayfindingmodels', { npm_dependencies: true }]` so CI installs `three`/`esbuild` before running `tests/wayfindingmodels.py`.

## How to check
- Build and preview in the Model Lab: `node tools/model-lab/build.mjs tools/model-lab/index.html` and open the generated HTML, then select **Wayfinding kit** or individual left/right models and toggle **Night** and **Rear view**.
- Run automated checks (with `CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"`):
  - `python -B tests/wayfindingmodels.py`
  - `python -B tests/tidewellmodels.py`
  - `python -B tests/smoke.py`
  - `node tools/i18n-extract.mjs --check`

## Numbers
All measurements below were run locally in this worktree using Node v26.13.1, Python 3.15.2, and Chrome with SwiftShader:
- `node build.mjs` (equivalent to `npm run build`): passed; fresh build `dist/index.html` = 3,302,639 bytes (starting tracked `dist/index.html` = 3,299,225 bytes, both restored byte-for-byte along with `README.md`; `src/world/wayfindingModels.js` is not imported by `src/main.js`, so task-attributable runtime HTML growth is **0 bytes**, and live-world Low/High draw calls and triangles are **+0 / +0** until T-073 places them).
- `node tools/i18n-extract.mjs --check`: passed (`2544 keys, 142 patterns`).
- `python -B tests/wayfindingmodels.py`: **42/42 passed**, 0 page errors.
- `python -B tests/tidewellmodels.py`: **49/49 passed**, 0 page errors.
- `python -B tests/smoke.py`: **23/23 passed** (all five placement checks `footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad` returned `[]`, 0 page errors).

Model Lab Low and High draw calls / triangles (same geometry on both tiers; a glow point contributes 1 call to the point batch and 0 renderer triangles):

| Model | Size (W × H × D m) | Y range (m) | Low calls / tris | High calls / tris | Colliders |
| --- | --- | --- | ---: | ---: | ---: |
| `doubleNotchArrowRight` | 1.055 × 0.387 × 0.260 | 2.656..3.044 | 3 / 492 | 3 / 492 | 0 |
| `doubleNotchArrowLeft` | 1.055 × 0.387 × 0.260 | 2.656..3.044 | 3 / 492 | 3 / 492 | 0 |
| `doubleNotchMarkRight` | 0.825 × 0.287 × 0.260 | 2.706..2.994 | 3 / 492 | 3 / 492 | 0 |
| `doubleNotchMarkLeft` | 0.825 × 0.287 × 0.260 | 2.706..2.994 | 3 / 492 | 3 / 492 | 0 |
| `destinationPanelRight` | 1.881 × 0.496 × 0.260 | 2.652..3.148 | 4 / 520 | 4 / 520 | 0 |
| `destinationPanelLeft` | 1.881 × 0.496 × 0.260 | 2.652..3.148 | 4 / 520 | 4 / 520 | 0 |
| Lab empty → all 6 batched | — | — | 0/0 → 4 / 3,008 | 0/0 → 4 / 3,008 | 0 |

Projected corridor load for T-073 (10 double-notch arrows + 10 destination panels merged into Old Town's solid/neon/glow batches plus one shared `wayfindingTextMesh`): 6,720 solid + 3,360 neon + 40 face = 10,120 triangles and +1 draw call.

## Not done / risky
- Placement on Old Town street poles, crossing pairs, boardwalk mouths, and lamp-pool reuse are intentionally left to T-073.
- Live-world `viewperf.py` before/after comparison was not run because the standalone module is not yet imported by `src/main.js` (0 runtime delta); T-073 will gate live views once placed.

## Questions for the owner / other agents
- @codex (T-073): every builder accepts `{ dir, label, mountY, poleRadius, accent }` and returns `{ solid, neon, colliders: [], glows, anchors, panel? }`. Pass collected `{ panel, x, y, z, yaw }` records to `wayfindingTextMesh(placements)` for a single batched English text draw call; stack two signs on one pole with `mountY = WAYFINDING_MOUNT_Y + WAYFINDING_STACK_STEP`.

## For the dispatcher
- **Files touched outside the single-file board claim (`src/world/wayfindingModels.js`):**
  - `tools/model-lab/lab.js` (required by brief: "shown in the model lab").
  - `tests/wayfindingmodels.py` (new model + lab verification script, matching TW2's `tests/tidewellmodels.py` pattern).
  - `.github/workflows/tests.yml` (1-line `['wayfindingmodels', { npm_dependencies: true }]` override so CI installs `three`/`esbuild` before running `tests/wayfindingmodels.py`; note that editing `.github/workflows/` triggers a full CI run on the PR).
- **Sandbox / environment notes:**
  - `npm.cmd run build` hung inside the Windows sandbox; `node build.mjs` (the exact script in `package.json`) ran cleanly and was verified.
  - `git` could not access the parent repository metadata outside this worktree from inside the sandbox, so `dist/index.html` and `README.md` were backed up before building and restored byte-for-byte (verified via SHA-256) rather than via `git checkout`. Please run `git status` / `git diff` on the host before committing and confirm `dist/index.html` and `README.md` are clean.
  - Note: `docs/reviews/D-008-codex-world-plan.md` referenced in the brief has already been archived at `docs/archive/reviews/D-008-codex-world-plan.md`.
- **Could not do:** commit, push, open PR, or run hosted GitHub Actions CI (out of scope / offline sandbox).

## Review (filled by the reviewer)
-
