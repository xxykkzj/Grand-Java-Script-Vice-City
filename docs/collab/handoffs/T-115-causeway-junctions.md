# T-115 Causeway junction flicker

Branch `agent/codex/T-115-junction-flicker`

## Changes

- `src/world/links.js` shares the South Cove and Sawgrass render seams with their terrain builders. Navigation, collision and the wet table still use the original link.
- `src/world/lanternCauseway.js` stops the deck at those seams and mitres the straight strips at each bend. It also separates the Lantern Key ground material from the bridge and aligns the Sawgrass booth to the outgoing walkway.
- `src/world/lanternModels.js` recesses the forecourt and removes the duplicate asphalt on the bascule heel supports.
- `src/world/palisadeWorld.js` extends the painted South Cove road to the abutment and recesses the ground under the joint.
- `src/world/parkWorld.js` paints the Sawgrass land approach and recesses the ground under the joint.
- `src/world/tidewellWorld.js` cuts the coping at the bridge width, recesses the fill and uses positive polygon offset on the fill. The east approaches and yield markings now use the east segment of Main.
- `src/world/tidewellModels.js` ends the flush mooring-post tops at the edge of the quay slab.

The Halcyon stubs in `src/world/edges.js` run up to their town edges. The quay pavement from `src/world/sea.js` stops at the road sides. Both shore ends were photographed. The exterior scan found no coplanar deck clusters there and still reported the short gaps between paint and asphalt.

## Verification

- `npm run build` passed. The fresh single-file build grew from 3,697,429 to 3,698,788 bytes (+1,359 bytes).
- `lanterntest.py` passed 54 of 54 checks.
- `tidewellplay.py` passed 41 of 41 checks.
- `smoke.py` passed 23 of 23 checks. The five placement checks returned empty lists.

The repository's `tools/zfight-scan.py` has an indoor-room walk and a hard-coded Linux Chrome path. A temporary Windows exterior driver ran its shared `tools/zfight-scan.js` algorithm on near-horizontal faces along the full Lantern alignment and at both Halcyon ends. It also compared projected faces less than 5 cm apart as a separate diagnostic. Adjacent scan windows can count the same cluster. The scan excludes deliberate polygon-offset surfaces and shadow proxies.

The sum of the full-line windows fell from 29 coplanar clusters to 0. Both Halcyon end windows returned 0 before and after. In the separate 5 cm diagnostic, South Cove's bridge-to-terrain pairs fell from 161 to 0 and Sawgrass's fell from 651 to 0. Tidewell's east and west bridge-to-quay windows fell from 69 to 16 and from 80 to 20 respectively. The remaining examples involve fascia, fill, slab and seawall cap below the travel surface. The diagnostic also finds the thinner gaps between existing road markings and asphalt.

[Before/after contact sheet](T-115-img/contact.png) from the NVIDIA GeForce RTX 3060 using Chrome's D3D11 renderer. It contains 72 frames across nine camera locations, with matched near and far views in daylight and at night.

### Performance

`viewperf.py` passed all 32 call and triangle limits across eight views at each tier. Chrome SwiftShader, 640 × 360, seed 115, eight warm-up frames and 12 sampled frames per view. The largest call increase was 1.75% on Low and 1.54% on High. The largest triangle increase was 0.03% on Low and all High views decreased.

| Tier and view | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Low / Cove | 57 → 58 | 435,942 → 434,790 |
| Low / Marsh | 76 → 76 | 668,534 → 667,990 |
| Low / Driftwood | 57 → 57 | 362,340 → 360,468 |
| Low / Tidewell east | 96 → 97 | 572,435 → 571,313 |
| Low / Tidewell auction | 98 → 99 | 975,509 → 974,381 |
| Low / Tidewell lagoon | 103 → 104 | 1,030,793 → 1,027,439 |
| Low / Key east | 98.5 → 99 | 913,377 → 911,729 |
| Low / West wall | 105 → 105 | 889,230 → 889,518 |
| High / Cove | 72 → 73 | 470,147 → 468,995 |
| High / Marsh | 81 → 80.5 | 754,706 → 754,162 |
| High / Driftwood | 65 → 66 | 384,021 → 382,149 |
| High / Tidewell east | 104 → 105 | 595,418 → 594,560 |
| High / Tidewell auction | 106 → 107 | 998,360 → 997,388 |
| High / Tidewell lagoon | 113 → 114 | 1,053,714 → 1,051,102 |
| High / Key east | 131 → 132 | 1,009,615 → 1,008,195 |
| High / West wall | 127 → 127 | 934,365 → 933,043 |

The gameplay tests and performance comparison used the first repaired build. The follow-up scan and GPU captures use the final build, which rotates the existing Sawgrass booth, moves the existing quay posts 2 cm and corrects the reference segment for Tidewell's east approaches and yield markings.

## For the dispatcher

- The four world files outside the board claim are listed above. They own the Lantern models, the two painted abutments and the Tidewell quay model.
- The exterior scan verified zero coplanar clusters. A blanket 5 cm clearance across the remaining buried structure and paint layers was not established.
- The exterior scan used a temporary driver because the checked-in Python entry point only walks indoor rooms. The driver and temporary builds are outside the deliverables.
- Review the contact sheet in the look-check.
