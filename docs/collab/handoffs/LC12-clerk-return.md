# LC12 · Sunburst’s evening clerk

Agent `codex` · Branch `agent/codex/LC12-clerk-return`

## Changes

- `src/game/lifeRooms.js` exposes Sunburst’s closing hour from the same room data that controls the door and sign.
- `src/actors/services.js` starts one clerk per day at the storefront after closing. The clerk wears the morning palette, takes a checked route to the kerb and waits clear of the bay. The evening bus prioritizes Sunburst and can hold for up to 25 simulation seconds while the clerk approaches. The pickup uses the existing boarding walk and dwell once the clerk reaches the kerb at or after 21:10.
- `src/actors/peds.js` borrows an available crowd slot in a walking pose and lets the clerk transfer directly from the outgoing walk to boarding. The crowd torso has a scene name for checking the actual instance colours.
- `tests/lifewalk.py` checks the same pedestrian from the closed door through the 21:10 bus pickup. The fixture seeds the bus’s final approach and compares the evening and morning shirt and trousers colours. The return and Sunburst’s 1.25 MiB room inventory cap use required checks in English and Chinese with both control schemes.

## Round 1 verification

- `npm.cmd run build` passed with the installed dependencies. The final HTML is 3,589,678 bytes, up 1,954 bytes from the LF-normalized checked-in HTML of 3,587,724 bytes.
- The first `lifewalk` run passed 352 of 364 checks. In all four combinations the day replay saw the clerk leave the shop, and the isolated evening stop missed the clerk’s approach, colours and boarding. The confirmation attaches the bus fixture to the day replay so it follows the same actor across the handoff.
- The first confirmation passed 356 of 364 checks. The matching colours passed in all four combinations. The standard bus dwell ended before the clerk reached the stop. The evening hold now allows the clerk to finish the walk before the boarding dwell starts.
- The final `python -B -u tests/lifewalk.py` run passed 364/364 with zero page errors and four LC15 inventory XFAILs. All four combinations observed the clerk leaving the storefront, reaching the stop and visibly boarding. The bus recorded the pickup, and the morning and evening colours matched.
- `python -B -u tests/liferooms.py` passed 44/44 and `python -B -u tests/smoke.py` passed 23/23. Both reported zero page errors. Smoke verified that all five placement checks returned empty arrays. The three suites ran sequentially in local Chrome with SwiftShader.

## Round 2 verification

- LC15 merged before round 2. `npm.cmd run build` passed with the installed dependencies. The HTML is 3,591,006 bytes, up 1,896 bytes from the LF-normalized checked-in HTML of 3,589,110 bytes.
- One `python -B -u tests/lifewalk.py` run passed 368/368 with zero page errors. All four language and control combinations measured Sunburst at 1,279,328 bytes against its 1,310,720-byte cap. The three-room cache measured 4,339,760 bytes. All inventory checks were required.

## Rendering cost

- The evening scene uses the existing pedestrian and bus meshes and instance counts. The structural change in submitted draw calls and triangles is 0 → 0 added on Low and High. The night scene has no sun shadow pass. The brief limits `viewperf` to geometry or model changes, so these are structural counts rather than a paired browser measurement.

## Open questions

- None. The final-approach fixture verifies the clerk handoff and bus dwell. Arrival through unscripted traffic over the full bus route was outside the fixture.

## For the dispatcher

- The initial eight known failures covered four return-walk checks and four Sunburst inventory checks. Round 1 made the return-walk checks required. Round 2 made the inventory checks required after LC15 merged.
- The street routines module required no edit because the clerk and the boarding handoff share the existing service-walk lifecycle. This handoff is the only delivered file outside the listed claim.
- The build generated the HTML and refreshed the music credits. `dist/index.html` and `README.md` were restored and their hashes matched the original files. No dependencies were installed and no network was needed.
