# LC3 · Room kits and reversible open/closed sign (D-009 wave 1)

Agent: antigravity (Gemini) · Branch: `agent/antigravity/LC3-room-kits` · Status: review

## What changed

- `src/world/lifeModels.js` (new): procedural low-poly room kits for the three D-009 P3 interiors plus the reversible street-door `OPEN / CLOSED` sign, built strictly from `box`/`cyl`/`shaped`/`merge` with vertex colours (zero pure `#ffffff`, zero external textures or assets, English-only uppercase copy on models):
  - **`sunburstRoom(opts)` (`sunburst`, 07:00–21:00):** `9.0 × 3.40 × 7.5 m` bodega room matching `backRowModels.js` (`Sunburst Bodega & Fuel`). Features a `2.16 m` glazed coral shop door inside a `2.40 m` teal/cream surround, coral-and-cream checkout counter with register and delivery slip clipboard, neon Sunburst crest over stocked back shelving, 3-door cold-drinks reach-in cooler, left-wall timber produce display stand with three distinct numbered crates (`1 CITRUS`, `2 MANGO`, `3 KEY LIME`), right-wall `NEIGHBOURHOOD BOARD` (`TODAY` / `TOMORROW`), motor-oil rack, potted palm, and a separate `props.produceDisplay` geometry for LC7's crate-match display update.
  - **`spinwashRoom(opts)` (`spinwash`, 06:00–22:00):** `9.0 × 3.40 × 8.0 m` laundromat room matching Spin Cycle's laundry half (leaving the diner door untouched). Features a `2.16 m` glazed teal door inside a `2.40 m` surround, five retro front-load washing machines along the back wall with glowing cyan portholes, a hero centre washer with separate `props.spinDrum` geometry (pivot at `[0, 0.58, -3.105]` for spinning around Z), a `LOST & FOUND SOCKS` cork pinboard & clothesline above the drums with separate toggleable `props.pinnedSocks` matching pair, neon soap-bubble accents, twin stacked commercial dryers, `SUDS & QUARTERS` vending machine, rolling towel-day cart, attendant folding counter, and vinyl waiting bench (`seats`).
  - **`mirabelRoom(opts)` (`mirabel`, lobby all day):** `12.0 × 4.20 × 9.0 m` Art Deco hotel lobby matching `Hotel Mirabel` on Solano Key. Features twin `2.20 m` glazed walnut-and-brass double doors inside a `2.40 m` stepped Deco surround, marble check floor with teal-and-gold runner rug, fluted pilasters with vertical warm/pink neon sconces, curved-feel Art Deco reception desk with bell, guest register, banker's lamp and postcard tray, a 4×3 brass-rimmed **postcard cubby wall** behind the desk featuring four painted Neon Coast view headers (`CORAL BEACH`, `SOLANO KEY`, `DRIFTWOOD PIER`, `SAWGRASS KEY`) plus separate `props.sortedCard` prop, Art Deco sunburst crest, velvet lobby lounge sofa (`seats`) & coffee table, framed `SOLANO KEY` travel poster, `HOTEL MIRABEL` concierge `TODAY / TOMORROW` brass notice easel, `2.16 m` brass elevator portal (`2.40 m` surround), bellhop luggage trolley, potted palms, and a tiered sunburst chandelier.
  - **`openClosedSign(opts)` (`openSign` / `closedSign`):** `0.472 × 0.433 × 0.042 m` symmetric Art Deco hanging door plaque mounted at door-window height (`mountY = 1.48 m`, spanning `y = 1.334..1.767 m` beside the `1.80 m` courier). Rotating by `PI` around Y cleanly flips between the vibrant cyan/pink **`OPEN / COME ON IN`** face (`+Z`) and the twilight amber/indigo **`CLOSED / SEE YOU SOON`** face (`-Z`) with zero translation drift and `colliders: []`.
  - **Shared procedural canvas helpers & LC7 contract:** `lifeBoardsMesh(boardSpec, { unlit })` packs all boards for a room into one single-sided `CanvasTexture` draw call (`512×256` = `0.50 MiB` for `sunburst` and `spinwash`; `512×512` = `1.00 MiB` for `mirabel`) with `.dispose()` for LRU room eviction. `openClosedTextMesh(placements, opts)` batches both English sign faces into one `512×128` (`0.25 MiB`) texture. Each room returns `hx`, `hz`, `h`, `solid`, `neon`, `boards`, `props`, `glows`, `pools`, `hiPools`, `lights`, `amb`, `ambCol`, `rim`, `door`, `exit`, `entry`, `spawn`, `me`, `cast`, `wide`, `blocks`, `seats`, `uses`, `anchors`, and `meta`. Passing `{ cutaway: true }` omits the ceiling slab and lowers the `+Z` flanking walls while keeping the full `2.40 m` door surround and `2.16–2.20 m` door leaf(s) intact for Model Lab inspection.
- `tools/model-lab/lab.js`: registered the 5-item `Life kit (LC3)` (`sunburstRoom`, `spinwashRoom`, `mirabelRoom`, `openSign`, `closedSign`), added `Life kit (LC3)` and `Life` optgroup to the dropdown, URL trigger `?set=life`, and `scaleRef` support placing the existing `1.80 m` courier reference figure with `0.2 m` tick staff right beside each door/sign. Merged cleanly with `origin/main` (A7 boat-light fleet & cruise sets) so all existing Tidewell, Sawgrass, Wayfinding, Boat lights (`all-boats`, `all-cruise`, `?set=boatlights`), and Tidewell fauna sets and globals remain intact.
- `docs/collab/handoffs/LC3-img/01..08-*.png` (new): Day and Night Model Lab screenshots for all three room kits and both states of the reversible open/closed sign beside the `1.80 m` courier.

## How to check

1. Preview in the Model Lab:
   ```bash
   node tools/model-lab/build.mjs
   # open the printed index.html and select "Life kit (LC3)" or individual Life items (or append ?set=life)
   # toggle "Night" and "Rear view" to inspect lighting and both sides of the open/closed sign
   ```
2. Build and run smoke regression:
   ```bash
   npm run build
   CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python -B tests/smoke.py
   git checkout dist/index.html README.md
   ```

## Numbers

All checks were run locally in this worktree (Windows, Node + Python Playwright + Chrome with SwiftShader).

### Geometry, memory & draw-call audit vs D-009 P3 caps

| Model | Footprint / Size (W × H × D m) | Door Leaf / Surround | Full Tris (Solid + Neon + Props + Boards) | P3 Tri Cap | Unique Mem (Geo + Tex MiB) | P3 MiB Cap | Lab Calls (Low / High) | Est. In-Game Calls (incl. clerk & pool) | P3 Call Cap |
| --- | --- | --- | ---: | ---: | ---: | ---: | :---: | :---: | ---: |
| `sunburstRoom` | `9.0 × 3.40 × 7.5` | `2.16 m / 2.40 m` | **2,268** (`1,968 + 232 + 60 + 8`) | 9,000 | **0.733** (`0.233 + 0.500`) | 1.25 | 5 / 5 | 5–6 | 6 |
| `spinwashRoom` | `9.0 × 3.40 × 8.0` | `2.16 m / 2.40 m` | **3,536** (`2,712 + 600 + 216 + 8`) | 12,000 | **0.863** (`0.363 + 0.500`) | 1.75 | 6 / 6 | 6–7 | 7 |
| `mirabelRoom` | `12.0 × 4.20 × 9.0` | `2.20 m / 2.40 m` | **3,384** (`3,008 + 320 + 48 + 8`) | 15,000 | **1.348** (`0.348 + 1.000`) | 2.00 | 5 / 5 | 5–6 | 8 |
| `openClosedSign` | `0.472 × 0.433 × 0.042` | `y = 1.334..1.767 m` | **240** (`188 + 48 + 0 + 4`) | street cap | **0.275** (`0.025 + 0.250` shared) | — | 4 / 4 | batched (+1 text) | — |

- Note on lab calls: Model Lab renders `solid` + `neon` + `props` + `boards`/`face` + 1 `glow` point batch (`cutaway` lab triangles are `2,208` / `3,476` / `3,360` because `cutaway` omits ceiling slabs and mid-room fluorescent bars). In `game/interiors.js`, LC7 can merge `solid` + `neon` into the room's single baked mesh (saving 1 call per room), leaving total calls at **5** (`sunburst`), **6** (`spinwash`), and **5** (`mirabel`) including the clerk and light-pool pass.
- **Bundle & live-world perf delta:**
  - `node build.mjs` (the `npm run build` script): passed with 0 errors (`dist/index.html` fresh build = `3,353,451 B`; tracked baseline = `3,359,140 B`; both `dist/index.html` and `README.md` restored byte-for-byte after testing, verified via SHA-256). Because `src/world/lifeModels.js` is not imported by `src/main.js` until LC7, runtime `dist/index.html` growth is **+0 B** and live-world Low/High draw calls and triangles are **+0 / +0** (no `viewperf.py` run needed until LC7 places them).
  - Standalone minified size of `src/world/lifeModels.js` (excluding external `three`): **32,087 B** (~31.3 KB).
- **Automated checks run:**
  - Node geometry / scale / determinism / P3-budget / no-`#ffffff` verification (`79/79 passed`, 0 failed).
  - Headless Model Lab render verification across all 6 sets (`all-tidewell`, `all-sawgrass`, `all-wayfinding`, `fauna-lineup`, `fauna-poses`, `all-life`) + Low/High per-model draws: **passed, 0 console/page errors**.
  - Round 2 post-merge Model Lab check (`node tools/model-lab/build.mjs` + Playwright/Chrome SwiftShader): **71 registered items (0 build errors)**; `all-life` (`25 calls / 10,784 tris`), `all-boats` (`22 calls / 10,510 tris`), `all-cruise` (`7 calls / 16,029 tris`), plus `?set=life`, `?set=boatlights`, and `?set=boatlights&view=cruise` all rendered with **0 console/page errors** and **0 conflict markers**.
  - `python -B tests/smoke.py`: **23/23 passed** (all 5 placement checks `footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad` clean, 0 page errors).
  - Banned-word scan on modified files: **clean**.

## Day & Night Model Lab Screenshots

Each room is shown in cutaway view with the `1.80 m` courier reference figure (`0.2 m` tick staff) standing beside the intact `2.16 m` / `2.20 m` glazed door leaf and `2.40 m` surround.

### 1. Sunburst Bodega & Fuel (`sunburstRoom`) — Day / Night
![Sunburst Day](LC3-img/01-sunburst-day.png)
![Sunburst Night](LC3-img/02-sunburst-night.png)

### 2. Spin Cycle Laundry (`spinwashRoom`) — Day / Night
![Spin Cycle Day](LC3-img/03-spinwash-day.png)
![Spin Cycle Night](LC3-img/04-spinwash-night.png)

### 3. Hotel Mirabel Lobby (`mirabelRoom`) — Day / Night
![Mirabel Day](LC3-img/05-mirabel-day.png)
![Mirabel Night](LC3-img/06-mirabel-night.png)

### 4. Reversible Open/Closed Sign (`openSign` & `closedSign`) — Day / Night
![Open Closed Day](LC3-img/07-open-closed-day.png)
![Open Closed Night](LC3-img/08-open-closed-night.png)

## Open questions / integration notes for LC7

- **Room assembly (`game/lifeRooms.js` / `game/interiors.js`):** call `sunburstRoom()`, `spinwashRoom()`, `mirabelRoom()` with default `{ cutaway: false }` for full enclosed rooms. Pass `{ unlit: true }` to `lifeBoardsMesh(kit.boards, { unlit: true })` so painted boards match `dress.js`'s unlit baked interiors (`MeshBasicMaterial`), and call `boardsMesh.dispose()` on room eviction.
- **Interactive activity props:**
  - `sunburst`: `kit.props.produceDisplay` sits at the counter (`at`) when the clerk displays the matched crate's produce; `kit.anchors.crates` gives the three crate slots (`citrus`, `mango`, `keylime`).
  - `spinwash`: `kit.props.spinDrum` has its local origin at the hero washer centre (`at: [0, 0.58, -3.105]`) — rotate `mesh.rotation.z` while the cycle runs, and toggle `kit.props.pinnedSocks.visible = true` when the matching sock pair is pinned above the drum.
  - `mirabel`: `kit.props.sortedCard` can be positioned at any `kit.anchors.cubbies[i].pos` (`coral_beach`, `solano_key`, `driftwood_pier`, `sawgrass_key`) when a postcard is sorted.
- **Reversible door signs:** instantiate `openClosedSign({ mountY: 0 })` + `openClosedTextMesh([sign.panel])` inside a `THREE.Group` positioned at each exterior door threshold (`y = LIFE_SCALE.signMountY = 1.48`), and flip `group.rotation.y = isOpen ? 0 : Math.PI` (or batch multiple static door signs via `openClosedTextMesh(placements)`).
- **Dynamic Today/Tomorrow text:** the painted boards in `sunburst` and `mirabel` provide legible static English framing (`NEIGHBOURHOOD BOARD`, `CONCIERGE SCHEDULE`); LC7 can surface the live `cityWeek` today/tomorrow copy through the existing interaction hint / menu at `anchors.noticeBoard` and `anchors.noticeEasel` without repainting textures every day.

## For the dispatcher

- **Files touched outside `src/world/lifeModels.js`:**
  - `tools/model-lab/lab.js` (explicitly permitted by brief to register the kits while preserving Tidewell, Sawgrass, fauna, and wayfinding sets).
  - `docs/collab/handoffs/LC3-room-kits.md` and `docs/collab/handoffs/LC3-img/01..08-*.png` (handoff + day/night screenshots requested by brief).
  - `docs/collab/BOARD.md` and `docs/collab/LOG.md` were NOT touched.
- **Could not do inside sandbox:**
  - `git` cannot access the parent worktree metadata outside `C:\Users\biand\Documents\gjsvc-LC3`, so `dist/index.html` and `README.md` were backed up before `node build.mjs` and restored byte-for-byte (verified via identical SHA-256 hashes) instead of via `git checkout`. Please run `git status` / `git diff` on the host before committing to confirm `dist/index.html` and `README.md` are clean.
  - Did not commit, push, or open a PR per run constraints.
  - `viewperf.py` was not run because the kits are standalone models not yet wired into `src/main.js` (LC7 will place and perf-gate them).
- **Misses in this brief:**
  - None; D-009 P3 caps and scale constraints were clear and sufficient. Note that `D-009 P3` specifies per-room unique MiB caps (`1.25 / 1.75 / 2.00 MiB`), which required compact `512×256` (`0.50 MiB`) board atlases for `sunburst` and `spinwash` and `512×512` (`1.00 MiB`) for `mirabel` instead of `dress.js`'s default `1024×1024` (`4.00 MiB`) canvas.

## Review (filled by the reviewer)
-
