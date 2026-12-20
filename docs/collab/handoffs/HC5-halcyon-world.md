# HC5 Halcyon banks

Codex · T-037 slice 5 · `agent/codex/HC5-halcyon-world` · review

## Integration

- `src/world/halcyonWorld.js` places the six HC2 envelopes above HC3's existing lot solids. Each parent gets its own solid, emissive, light and far geometry. West solids retain the window attribute. The coastal shelf supplies the existing paving and retaining faces. Both banks get caps over the rail recesses, shaped cheeks 4 cm in front of the backing, four corner lights each and inset thresholds. A recessed west base keeps the Key supported when the shared shelf culls. The original lamp canvases stop at the old shores, so the new light pools use low night-fading glow sprites.
- `src/world/edges.js` clips the original west edge of Old Town, keeps the original rock draws, installs the east kit and bank, drops the buried stub supports and cuts both parapets at each flat opening. The independent span keeps its four rail inserts, lamps and gates.
- `src/world/waterfront.js` uses the HC1 kit, furniture and marker records. The Key wall uses two end gaps with its original random sequence. Its kit still begins at z 76. Both north buoys move to z −5 and both south buoys stay at z 83.
- `src/world/keyCity.js` places the west bank and binds the existing batches after both cities register. The Neon Yard builder and light updates remain in place.
- `src/world/districts.js` adds just two lines in `urbanBoxes` for the five silhouettes per parent. The two ground boxes extend down into the water. No registration or range changes.
- `tests/waterfronttest.py` verifies the east wall fit, furniture pose, cleared seating and stub gaps, rock counts, markers, padded grids and three roof heights plus quay trim in each T-040 packed body.
- `docs/collab/handoffs/HC5-img/north.png` and `south.png` show the live crossing from the two specified cameras.

## Verification

Used the installed modules, local Chrome and SwiftShader. Ran `npm.cmd run build` and then each requested Python suite once, serially. Ran the exact JS block from HC4's handoff after opening the map in a fresh game. Both swim probes returned zero depth and the dry branch executed on both sides.

| Check | Passed | Failed |
| --- | ---: | ---: |
| waterfronttest | 95 | 0 |
| bridgetest | 20 | 0 |
| navtest (group including 12 route executions) | 1 | 0 |
| bigmaptest | 70 | 0 |
| wheretest | 107 | 0 |
| savetest | 69 | 0 |
| smoke | 23 | 0 |
| HC4 handoff | 28 | 0 |

All five placement probes were empty. The two 8 m modules at x −363.1 meet at z 24 and fill z 16–32 between the plain runs. The toe stays inland of x −364. There are 74 pieces and six usable bench seats. The shoreline counts are 693 old-town stones and 1,142 Key stones. HC4's 3 m margin leaves 2,795 boat and 2,801 airboat cells in the survey, including all 55 throat cells in each mode. The retained navigation buffers total 9,667,602 bytes.

## Night approaches

High, 1440 × 810, clear at 22:00, looking at (−390, 5, 53). Both cities reported active in both views. These images and the functional results above precede the performance fix below.

![From the north at (−390, 2, −20)](HC5-img/north.png)

![From the south at (−390, 2, 115)](HC5-img/south.png)

## Performance

Used the checked-in HTML as the pre-integration baseline. Ran `tests/viewperf.py` through its Python module with seed 19, 960 × 540, four warmup frames and six measured frames per camera on each tier. Appended the two night approaches in memory to the standard twelve views. Used the tour's full-world wait on both builds so the deferred districts were present. The player was at camera x, z and y 0 on both water views.

The first comparison passed 53/56. At `bridge` the shared west foundation made the whole town visible to sphere culling. Low submitted 810,702 triangles (+45.98%). High submitted 898,600 (+41.90%) and 136 calls (+12.40%). The fix limits the town draw to the coastal end of its buffer when the main town is outside the camera frustum. On High it also groups the crossing's shadow tiles by parent and excludes faces under 0.25 m² from those grouped shadows. This reduces small-detail shadows on the span and banks. Visible model triangles are unchanged. Rebuilt and ran only the viewperf confirmation.

The confirmation passed **56/56** call and triangle comparisons at the 10% limit. The six named near views also met the tighter +4 calls and +15,000 triangles ceilings on both tiers. High at bridge reached +4 calls (+3.31%). The largest triangle increase was 12,211 at High key-east and the largest relative increase was 1.21% at High west-wall. Driftwood also benefits from the tighter cull when facing away from town. These are live scene totals with traffic and crowds.

| Tier / view | Calls | Triangles | JS median ms | Frame gap p50 ms | Frame gap p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| low/lagoon | 73 → 73 | 647567 → 650571 | 5.65 → 5.25 | 212.1 → 218.2 | 1036.3 → 981.7 |
| low/driftwood | 59 → 58 | 606222 → 362364 | 4.75 → 4.85 | 196.95 → 151.55 | 218.2 → 193.9 |
| low/cove | 57 → 57 | 435882 → 435942 | 4.5 → 4.65 | 148.5 → 148.45 | 175.7 → 163.8 |
| low/marsh | 78.5 → 78.5 | 666014 → 669078 | 5.2 → 4.95 | 257.6 → 260.6 | 260.7 → 266.6 |
| low/hill | 64 → 65 | 469024 → 469216 | 4.75 → 5.1 | 209.1 → 206.05 | 218.1 → 218.3 |
| low/street | 80 → 80 | 658128 → 662916 | 4.9 → 4.45 | 263.7 → 269.75 | 321.1 → 478.6 |
| low/bridge | 107 → 109 | 555368 → 562004 | 4.8 → 5.1 | 221.2 → 230.3 | 230.3 → 303 |
| low/rain | 86 → 85 | 660456 → 664782 | 5.35 → 5.1 | 293.95 → 293.9 | 309.1 → 303.1 |
| low/quiet | 83 → 82 | 658416 → 662664 | 4.6 → 4.7 | 299.95 → 278.75 | 303.1 → 290.9 |
| low/key-east | 115 → 114 | 907501 → 915133 | 4.3 → 4.75 | 333.3 → 327.3 | 345.5 → 339.5 |
| low/crown | 107 → 106 | 888142 → 895906 | 4.75 → 4.65 | 496.85 → 500 | 509.4 → 527.3 |
| low/west-wall | 112 → 112 | 882798 → 888702 | 4.6 → 4.5 | 303 → 300 | 309.1 → 315.1 |
| low/north | 87 → 86.5 | 878748 → 886442 | 4 → 4.4 | 260.6 → 257.55 | 260.6 → 272.6 |
| low/south | 93 → 92 | 886017 → 893669 | 4.4 → 4.45 | 275.75 → 272.75 | 909 → 309.1 |
| high/lagoon | 85 → 85 | 702428 → 705432 | 5.9 → 5.5 | 206.1 → 263.7 | 800.2 → 854.5 |
| high/driftwood | 66 → 66 | 654303 → 410445 | 4.85 → 4.7 | 145.4 → 139.4 | 181.6 → 163.6 |
| high/cove | 72 → 72 | 496487 → 496547 | 5.6 → 4.9 | 136.4 → 136.35 | 660.5 → 175.8 |
| high/marsh | 83 → 83.5 | 752186 → 755250 | 4.95 → 5.1 | 230.35 → 233.45 | 751.4 → 260.6 |
| high/hill | 82 → 82.5 | 586223 → 586023 | 5.6 → 5.2 | 182.2 → 193.9 | 187.9 → 684.7 |
| high/street | 111 → 108 | 756201 → 758273 | 5.3 → 5 | 272.7 → 254.45 | 290.9 → 769.7 |
| high/bridge | 121 → 125 | 633273 → 639878 | 4.9 → 5.2 | 215.15 → 242.4 | 739.4 → 309.1 |
| high/rain | 90 → 89 | 673955 → 677727 | 4.55 → 4.6 | 275.85 → 309.15 | 309.2 → 812 |
| high/quiet | 88 → 87 | 671915 → 676121 | 4.55 → 3.9 | 281.75 → 272.75 | 793.9 → 309.1 |
| high/key-east | 147 → 147 | 1025852 → 1038063 | 5.4 → 5.6 | 242.35 → 278.8 | 242.6 → 793.9 |
| high/crown | 121 → 123 | 963541 → 971970 | 5.45 → 5.3 | 275.7 → 293.95 | 309.1 → 309.1 |
| high/west-wall | 137 → 138 | 954351 → 965925 | 5.5 → 5.45 | 233.4 → 254.55 | 296.9 → 254.7 |
| high/north | 92 → 92 | 902889 → 910625 | 3.85 → 4.15 | 190.85 → 209.1 | 200 → 745.4 |
| high/south | 99 → 99 | 905208 → 913160 | 4.05 → 4.05 | 215.1 → 224.15 | 218.2 → 236.3 |

The two detailed kits together start at 9,960 triangles before replacing the 36 slab triangles per bank and the plain HC2 walls with the shared foundation and trim. Even counting the full kits, HC3's 636 triangles, the 13 pairs of trim boxes, three west backing boxes, ten far boxes and 12 extra stub boxes gives a conservative 11,208 triangles before cuts. At 132 bytes per triangle including position, colour, normal, window and movement attributes that is under 1.49 MB before packing. The shadow indices reuse the existing positions. The estimate excludes the engine's shared buffers and is not a heap measurement.

The initial High screenshot session reported 50,046,140 geometry bytes and 45,794,485 texture bytes at title, then 85,178,136 and 72,569,237 after world build, map and visits. The title-ready measure lasted 3,915 ms. City edges took 77.2 ms and Key street 128.3 ms including other work. No isolated build timing or device memory measurement for HC5. SwiftShader timing is advisory.

The HTML grew from 3,632,420 to 3,672,019 bytes with LF normalization (+39,599 for the integrated work). On disk it went from 3,638,886 to 3,672,687 (+33,801). Both generated files were restored from filtered HEAD blobs and matched their pre-build SHA-256 hashes.

## For the dispatcher

- Please keep the two `urbanBoxes` additions when reconciling T-041. The town cull relies on the shared shelf following `addEdges` in the city solid array. If the shelf moves, revisit `coastStart`. The scene still uses HC3's underlying coastal mesh. No edit to `sea.js` was needed.
- The normal angle and both water cameras passed. Continuous far transitions, separate mobile timing, underwater inspection and rain-night visual checks remain for integrated acceptance. High at bridge has no spare calls under D-007. Inspect small shadow detail on hardware if tuning the proxy threshold.
- The brief's file list omits the requested handoff and two PNGs. These are the only extra deliverables. No persistent change to the bench script, generated HTML, credits, board or log. No installation, network activity, commits or publication.
