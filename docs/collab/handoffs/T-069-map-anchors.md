# T-069 Map anchors and zoom priority

Codex · `agent/codex/T-069-map-anchors` · Ready for review

## Changes

- `src/ui/bigmap.js` uses one atlas anchor per registered address ID, including Tidewell, and uses the registered K9 warehouse at (−1040, 82) and K10 berth at (−790, 211). The two levels of Lantern Causeway share a caption. Landmarks that share an address name keep their interactive pins and use the atlas caption.
- Below 0.8, captions favour districts, connections and water. From 0.8 through 1.6, the map adds the selected address and major areas. Above 1.6, it offers local labels and gives objectives and doors first choice of space. Narrow routes use leader lines. The painter checks both lines as a single block and keeps captions clear of the map controls.
- The TW10 caption painter now shows the Chinese primary line and the smaller English line for translated names across the map. POI titles without a catalogue entry retain the English fallback. Existing cards use the shared live localization for the place title.
- `tests/bigmaptest.py` adds focused coverage because the existing smoke suite only opens and closes the map. It checks registered IDs, the dock coordinates, shared captions, zoom thresholds, priority, live language switching, touch zoom and the bounds of drawn text at desktop and phone sizes.

## Verification

- `npm.cmd run build` passed. The rebuilt `dist/index.html` was 3,455,672 bytes, down 5,225 bytes from the 3,460,897-byte starting checked-out file.
- `python -B -u tests/bigmaptest.py` passed 40/40 with Chrome and SwiftShader at 1280 × 720 and 390 × 844. Both earlier runs passed 38/40. The final door fixture selects the door in a controlled overlap after hiding jobs, so the assertion measures priority without interference from other nearby captions.
- `python -B -u tests/smoke.py` passed 23/23 with Chrome and SwiftShader. All five placement probes returned empty arrays. Both suites finished with zero page errors.
- Per Low and High view, the source-level delta is 0 WebGL draw calls and 0 triangles. The changes are to the 2D canvas and the map card. No geometry benchmark was run under the geometry-only test rule.

## For the dispatcher

- The handoff is the only extra delivery file. The build temporarily rewrote the HTML bundle and README, and both were restored from the index. No branch or remote operations are needed to reproduce the verification.
- Phone verification used Chrome touch emulation. Physical phone testing remains unverified. The active game has bay ferry traffic, with passenger stops still planned for a later phase, so there was no ferry stop label to exercise.
- Open design questions in T-069 scope: none.
