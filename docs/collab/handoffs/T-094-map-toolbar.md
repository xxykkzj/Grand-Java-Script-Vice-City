# T-094 Map toolbar and bilingual titles

Codex · `agent/codex/T-094-map-toolbar`

## What changed

- `src/ui/bigmap.js` moves the whole district title below the toolbar when the anchor is already below it and the caption crosses its bottom edge. If a pin card blocks that position, the title tries below or beside the card. Each candidate still has to clear the viewport, controls and higher-priority captions. The caption order and search behavior are preserved.
- `tests/bigmaptest.py` checks that the Tidewell Chinese title and smaller English subtitle draw as one block in one frame, clear of the visible controls at 1280 × 720 and at 480 × 270 with zoom 1.55 and a photo pin card open.

## Verification

All browser runs used the specified local Chrome with SwiftShader and were run serially.

| Check | Result |
| --- | --- |
| `npm.cmd run build` | Baseline, both fixes and the round 2 confirmation build succeeded. |
| `python -B -u tests/bigmaptest.py` | Baseline 68 passed, 2 failed on the landscape title. The first fix passed 70 checks with 0 failures. The round 2 run on the final build with the card-side fallback also passed 70 checks with 0 failures, including search, caption priorities and the new desktop and landscape touch checks. |
| `python -B -u tests/tidewellfauna.py --atlas-only` | The first fix passed 1 check and failed the bilingual caption check with the taller keyboard-mode overlays. After adding the card-side fallback, 2 passed and 0 failed. Both title lines were recorded in the same redraw. |
| `python -B -u tests/smoke.py` | Final build passed 23 checks with 0 failures, including the five placement probes. |

The map suite, focused atlas check and smoke passed against the final build with no page errors. Round 2 required no code changes.

## Numbers

- HTML size on the same worktree went from 3,584,618 to 3,584,988 bytes, an increase of 370 bytes.
- Low and High each add 0 WebGL draw calls and 0 triangles by inspection. The changes affect the 2D map caption painter. The brief excludes `viewperf` for changes without geometry or models.

## Open questions

None.

## For the dispatcher

- The build wrote `dist/index.html` and `README.md`. Both were restored byte-for-byte from the pre-build copies and verified with SHA-256.
- No dependency installation, network testing or edits outside the worktree were needed.
