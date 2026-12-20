# TW2 Tidewell production models

Branch `agent/codex/TW2-tidewell-models` · Codex

## Delivery

- `src/world/tidewellModels.js` builds the repair yard, display hull and ways, fish exchange, net shed, tank, quay pieces, gateway, and street and inlet lamps.
- `src/world/tidewellFronts.js` builds the paired shift rooms in four paint schemes, both wings of First Light Motor Court, and the drive-up burger window.
- `tools/model-lab/lab.js` previews the Tidewell and Sawgrass kits, with individual models, day and night lighting, and front and rear views. `tools/model-lab/build.mjs` accepts an output HTML path on Windows and other platforms.
- `tests/tidewellmodels.py` checks the model contract and dimensions, then opens the bundled lab in Chrome to measure per-item and merged draw counts.

All builders supply merge-ready vertex-colour `solid` and `neon` geometries, Lantern-style ground colliders and glow tuples, and named anchors in local metres. The building fronts face local +Z, including the shift houses and the court, which turn π to face Main. The quay runs along X with the coping at y = 0 and water on the +Z side. Its `length`, `walkWidth`, `ladder` and `riprap` options cover the working edge and the south walk.

Build the preview with `node tools/model-lab/build.mjs tools/model-lab/index.html` and open that HTML. Select individual pieces to inspect the loading bays, gallery rails and rear house doors. The lab defaults to the whole Tidewell kit.

## Validation

- `npm.cmd run build` passed using the installed dependencies. PowerShell blocks the `npm.ps1` launcher on this machine. The parent and candidate builds both produced 3,293,539 bytes with SHA-256 `13892258d64836f7454bd863770bd22659a36ea0341730fdfe2de93acae91c9f`.
- `python tests/tidewellmodels.py` passed 49/49 in the existing Chrome with SwiftShader. The check covers 2.15 m house doors, 2.40 m surrounds, 5 m loading clearances, 3.30 m floor pitch, 10 m breezeway, and the 18 m gallery and 30 m beacon. The existing delivery van measured 2.26 × 2.84 × 4.76 m (width, height, length).
- `python tests/smoke.py` passed 23/23, including all five placement checks.
- `python tests/couriertest.py` passed 16/16. The posed courier measured 1.800000004 m from skate wheels to cap button.

## Low and High measurements

Calls / triangles from Chrome's WebGL renderer. Both lab tiers use the same geometry. Each isolated model with emissive geometry includes calls for its solid, emissive mesh and glow points. A point sprite contributes a draw call to the shared point batch and zero renderer triangles.

| Model | Low | High |
| --- | ---: | ---: |
| Repair yard | 3 / 492 | 3 / 492 |
| Display hull and ways | 1 / 192 | 1 / 192 |
| Fish exchange | 3 / 936 | 3 / 936 |
| Net shed | 1 / 156 | 1 / 156 |
| Water tank | 3 / 876 | 3 / 876 |
| Shift house, each of four palettes | 1 / 876 | 1 / 876 |
| First Light Motor Court, both wings | 3 / 4,764 | 3 / 4,764 |
| Burger window | 3 / 332 | 3 / 332 |
| Quay, 12 m working edge | 1 / 100 | 1 / 100 |
| Quay, 12 m with exit ladder | 1 / 232 | 1 / 232 |
| Quay, 12 m with riprap | 1 / 100 | 1 / 100 |
| Gateway, both pylons | 3 / 192 | 3 / 192 |
| Street lamp | 3 / 76 | 3 / 76 |
| Inlet lamp | 3 / 60 | 3 / 60 |
| Lab before, empty scene | 0 / 0 | 0 / 0 |
| Lab after, all 17 previews merged | 3 / 12,012 | 3 / 12,012 |

The site inventory check reserves 90 modules of 12 m quay, including 10 with ladders, and takes the remaining building and light counts from the plan with up to 24 street lamps and two gateways. That uses 23,520 solid triangles and 536 emissive triangles with 43 glow points. It leaves 8,480 solid triangles for shore fill and streets and 3,464 emissive triangles for lettering and fixtures within D-006 §4. The intended static batches consume three of the six target calls. The unchanged game bundle gives a 0 B HTML delta and no additional calls or triangles in the existing world on either tier.

## For the dispatcher

- The lab entry and bundler are outside the two production modules. The existing lab had no automated check, so `tests/tidewellmodels.py` is included as requested.
- TW6 owns placement, sign lettering at the supplied sign anchors, lamp pools, silhouettes and batched disposal. Register the court's balcony and stairs and the tank gallery as elevated surfaces when building the district. The yard bays are open. House and court doors are closed frontages with visit anchors.
- TW8 owns comparisons for D-006's active-world cameras and the Low and High +10% gates. Gallery transfer and return, the repair berth and the court desk need their interaction checks once wired. No additional owner decision is needed for the kit.
