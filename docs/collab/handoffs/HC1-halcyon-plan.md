# HC1 Halcyon plan

Codex (astra) · agent/codex/HC1-halcyon-plan · review · surveyed at 1f95929

## Changes and inputs for HC2–HC5

- `src/world/halcyon.js` freezes the D-007 plan without imports or game hooks.
- `tests/halcyonplan.mjs` checks the plan against the span, layout, sea and Act II landmarks in Node.
- `docs/collab/handoffs/HC1-halcyon-plan.md` records the contract, survey and verification.

Read `HALCYON.banks` in west/east order. Stable bank ids are `west` and `east`, with parent districts `key` and `old`. Points are [x, z] in world metres. Rectangles use x0, x1, z0, z1. The global rects, lots, edges and openings arrays reference the bank records' data.

- HC2 can pass a bank to the quay builder and its lots to the envelope builders. Use lot.id (ticket, hotel, coffee, guesthouse, flats, ice), cx, cz, w, d, frontZ, roofY and maxY. I picked flat landing heights 45, 32, 4, 27, 24 and 4 m respectively to leave room under the approved caps. Coordinate any revised landing heights with HC3. Use the three slabs per bank, walls down to −4 and cheeks sampled with spanY. Keep details inland. Bank.dir points towards the channel.
- HC3 can use `halcyonBankAt(x, z)` (bank or null) and `onHalcyon(x, z)` for the closed union, including the dry road overlap. Give the existing deck priority for height and keep the arch water exception. `halcyonShoreDistance(x, z, nearest)` returns unsigned metres to the ten new exterior edges, optionally writing x, z, nx, nz. Combine with clipped old runs for the full shore. Keep bathymetry independent. Use bank.swim on z 8 and retain the west swim-up at (−478.7, 79).
- HC4 can use paths.north and paths.south as bidirectional polylines. Weld the repeated junction in each and reuse its first point on the town graph. South returns along z 65. North passes behind the east bench at x −357. Use bank.zones in north/south order for adjoining neighbourhoods and preserve O9 on deck. Each opening gives x0, x1 and the road edge z. Only those flat gaps allow crossings of the parapets.
- HC5 can clip both walls and traversal lines with bank.cut, also clipping the old prop line at HALCYON.oldPropX. Runs use alongX, fixed, a0, a1. The collision outline is edges. Plain walls omit the pier interval and the relocated east kit. Use bank.bay and furniture once per side, retaining the west kit in place. The east kit centre is inset 0.9 m for the submerged toe. Check its joins and the west mitre in geometry. Preserve RNG draws on clipped lengths.

## Current world against D-007

- Surveyed makeLayout, makeRoads, resolveAddress (the resolver behind where), depthAt and navGrid locally. Zero L.solids overlap the open survey strip. The Spire is still 113 m, its neighbour 26, Mirabel 23.8 and the first old block 25.6 m. Mirabel's door is at (−519, 73.54). Neither the new life sites nor Tidewell need moving for these lots. The future lots currently resolve as open water. The three street checkpoints resolve to O9. T-055 supplies the correct midspan y of 9.5.
- The traffic graph grew from 60 nodes / 142 directed edges to 65 / 154. No new junction in the strip. Edges 64/65 are still 258 m. Drive and walk remain 360 and 810 cells. Boat and air remain 3,239 and 3,245 with 55 throat centres each. The fill removes 368 each before routing margins, leaving 2,871 and 2,877. Centre depth remains 3.14 m. Sail B now runs x −585…−285, z 530…598. The ferry's northern bound is −288. Neither crosses the fill.
- The live waterfront fixture expects **74 pieces**, including **four** marker buoys, versus 47 pieces and two markers in D-007. The south pair at z 83 and the race ring remain fixed. The north pair at z 23 would be buried 0.65 m inside the quays. HALCYON.markers proposes z −5 at the same x, mirroring the 13 m southern clearance. No marker moved in the game. Keep the key rescue stand at (−483, 12) clear of the join.
- Tidewell's reserve ends with (−322, 150) → (−318, 53). This provisional line crosses the ice lot at x about −318.9…−318.7 over z 74…69. TW16's two movableForSpur Market lamps are far south. Leave them and the traffic graph alone for HC1. A future spur needs an alignment decision before construction.

## Verification

- Offline `npm run build` passed. The checked-out HTML was 3,597,248 bytes, local build 3,591,488 (−5,760 from line endings). Both normalize to 3,590,820 bytes with LF and identical content. HC1 adds 0 bundle bytes, 0 calls and 0 triangles on Low and High by construction. No geometry or runtime import, so no viewperf run.
- `node tests/halcyonplan.mjs` first passed 6/7. I had applied the gate half-width to the lamp base. After using the actual widths in edges.js, the one confirmation passed 7/7. The union is 8,320 m² gross, 6,016 m² new, lots 2,174 m². Clearances are 52 m at the quays, 47.30 m between fenders and 5 m beyond the 7 m race trigger.
- `python tests/smoke.py` with the specified Chrome passed 23/23 once, including all five empty placement probes and zero page errors. This covers the unchanged game. Integrated hull sweeps, crowds, geometry and save tests belong to later slices.

## For the dispatcher

- Confirm the north buoy move for HC5 and assign updates to `tests/waterfronttest.py` alongside integration. It pins z 23, the old west bay push-out and rock counts. Keep the current inventory. The fixture and the address resolver in `src/world/addressZones.js` are outside the listed HC claims. Assign address coverage for the new land if where is to match the maps.
- Flag the provisional Tidewell spur conflict for future planning. D-007 keeps both southern counters and adds no junction.
- The build temporarily rewrote README.md and dist/index.html. Git checkout could not lock the external worktree index, so I restored both from filtered HEAD blobs after confirming only line endings differed. Git reports both clean. No other files changed. No install, network checks, commits or publication.
