# TW10 · Tidewell camera, album and maps

Codex · `agent/codex/TW10-tidewell-album`

## Changes

- `src/game/park.js` feeds TW9's live sightings and TW7's vistas into the shared camera. The album opens at Tidewell from the island and uses each chapter's names and rewards. Every new Tidewell page earns $300. The twelfth also earns $1,500 and Early Riser through the existing profile and thumbnail storage.
- `src/ui/bigmap.js` shows the five camera pins and Tidewell's five neighbourhoods. Tidewell's atlas labels use the existing Chinese names and a smaller English line in Chinese mode. Pin cards use the current input mode for camera and album instructions.
- `src/ui/hud.js` displays the shared album prompts in keyboard and touch modes. The park's minimap blips also show the Tidewell camera pins.
- `tests/tidewellfauna.py` exercises the live camera, all twelve album cards, exit paths, wrong-hour and wrong-chapter shots, obstruction, rewards, the driver horn, wildlife escapes, export and Continue.

## Opening Time

The West Wall pin is at (−581, 0, 403), four metres inside the shore. The camera faces the Lagoon lift at (−650, 12, 360). The pin sits six metres south of TW7's first proposal, on the public quay south of the causeway approach. The original photo ID and place tag still identify this page in saves and callbacks.

## Verification

- `python -B -u tests/tidewellfauna.py` passed 71/71 with Chrome and SwiftShader. Earlier runs passed 66/67 and 69/71. The west-wall approach and the bridge simulation were corrected before the final run.
- `python -B -u tests/smoke.py` passed 23/23 with Chrome and SwiftShader, including all five placement checks.
- `python -B -u tests/parktest.py` passed 51/51 with Chrome and SwiftShader, including the Sawgrass camera, album and reload paths. All three browser suites finished with zero page errors.
- `node tools/i18n-extract.mjs` generated 2,772 keys and 146 patterns. The tracked index was restored for TW12's integration pass.
- The implementation changes no scene geometry, lighting batches or render passes. The source-level change is 0 draw calls and 0 triangles per view on Low and High. No view benchmark was run under the task's geometry-only rule.
- `npm.cmd run build` passed. The rebuilt HTML was 3,429,878 bytes, 548 bytes smaller than the tracked starting bundle.

## For the dispatcher

- TW12 owns the generated English index and Chinese translations for the new pin names, photo hints and other album copy. Tidewell's registered district and neighbourhood names already use the address book.
- Verification used the assigned worktree. Its local `origin/main` reference advanced six commits during the task. Integration with those commits was outside this run.
- The handoff is the only extra delivery file. The built HTML and README music credits were restored from the tracked files after verification. No open design question remains for the album.
