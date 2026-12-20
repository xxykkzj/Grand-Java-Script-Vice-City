# TW1 · Tidewell frame

Codex · agent/codex/TW1-tidewell-frame · local review on T-054 bd563d7

## What changed

- `src/world/tidewell.js` holds the frozen T-054 descriptor data, exact distance and polygon, station survey, streets, plots, anchors, water reservations, budgets and cameras. It has no imports and no registration.
- `docs/collab/briefs/TIDEWELL.md` sets the build sequence, constraints and acceptance checks for TW2–TW12.
- `tests/tidewellframe.mjs` checks the outline, inlet, joins, existing climb points, bridge and channel against source data.
- `tests/viewperf.py` keeps the original tour, adds selectable tw- views, the full --tidewell tour and an optional --check-tw1 geometry gate with measured medians.
- `docs/collab/handoffs/TW1-tidewell-frame.md` records this survey.

## Local checks

Used existing dependencies and local Chrome 159.0.8154.110 with SwiftShader.
Both `npm run build` runs passed. The T-054 source build before TW1 and
the rebuild with TW1 were **3,301,069 → 3,301,069 bytes (+0 B)** with identical
SHA-256 `1aab5afc79a62676a235f82ce7017d9d93558e7c26117403cc60af20110202df`.
The tracked HTML was 3,299,225 bytes on disk. The separate 1,844-byte
difference already existed on the parent build. Restored both HTML and README
to their original hashes.

- `python tests/regiontest.py` passed 34/34. The five existing districts registered.
- `python tests/smoke.py` passed 23/23. No page errors. Footprints, road props, doors, beach and parked failures were empty.
- `node --test tests/tidewellframe.mjs` passed 3/3 after fixing a floating-point wall residual and checking the open throat across the bend instead of demanding exact launch projection onto one vertex.
- `python tests/viewperf.py --tidewell --seed 19 --warmup 4 --frames 6 --out tw1-perf.json` completed 88/88 samples (44 views × 2 tiers), including 64 Tidewell samples. All six placement arrays empty on both tiers. The 960 × 540 run waited for world completion before sampling, with live traffic and fixed focus at the five eyes. Lagoon was held closed or fully open. South fade passes approach 225 × VIEW.far from 280 and 200 m scaled distances. These are reference cameras before any Tidewell fade exists.

- Independent half-metre grid cross-check against clamped segment projection and a vertical ray passed 238,125/238,125 points. The dormant key was absent and its class L budget matched the registry.
- Replayed the saved report against the embedded table. All 128/128 Tidewell metrics matched. The exact limit passed and simulated call and triangle overruns each failed as intended. All five camera arrays matched the data module.

## Geometry and water

Clockwise area 40,266.5 m². Shore s 991.694 / 1276.158, raw dry
998…1268, dilated dry 1004…1262. The whole 12 m deck sits on fill at
s 1003.5 and 1262.5 with minimum insets 11.37 / 10.04 m. The 259 m cut
ends 19.79 m before the driver call and 59.79 m before the first stop.
The 18 m approach stays west of the fill. Lagoon keeps its 22 m gap and
15 m navigable throat. Both pairs of pier ladders remain wet. Of the 33
T-042 exits, four deck ladders at s 1080 and 1210 would be buried. TW8
must retire those with the cut and provide the seven wall gaps.

I sampled WL minus bedAt along each proposed approach leg at 201 positions
including both endpoints. Minimum depths in metres were 1.638, 2.840,
3.248 and 3.560. The first low point was near (−743.2,363). Delaying
the turn until x −742 along z 360 still gave 1.663 m. The 1.7 m aim is
open. The bed survey excludes closed leaves and does not certify hull passage.
The existing park mouth and T-042 launch remain authoritative.

## My renderer measurements

Each pair gives the common before/after median for the **same byte-identical
game**. One capture, no separate claim of two timed tours. TW1 adds zero
runtime draws and triangles. Use `python tests/viewperf.py --tidewell --check-tw1`
for the cumulative Tidewell limits and fresh --baseline reports for matched
parent comparisons. Geometry only, with software timing advisory.

| View | Low calls | Low triangles | High calls | High triangles |
|---|---:|---:|---:|---:|
| lagoon | 74 | 724856 | 86.5 | 773669 |
| driftwood | 62 | 649266 | 70 | 697059 |
| cove | 61 | 516172 | 75 | 576281 |
| marsh | 76 | 663474 | 81.5 | 749646 |
| hill | 67 | 554640 | 88 | 671923 |
| street | 75 | 621082 | 108.5 | 715621 |
| bridge | 107 | 634281 | 121 | 711898 |
| rain | 79 | 623002 | 83 | 636673 |
| quiet | 76 | 620962 | 81 | 634889 |
| key-east | 107 | 869617 | 139 | 987708 |
| crown | 99 | 850390 | 113 | 926421 |
| west-wall | 108 | 840099 | 135 | 912450 |
| tw-east | 99 | 619582 | 107 | 668545 |
| tw-auction | 102 | 973013 | 110 | 1021760 |
| tw-lagoon | 109 | 994657 | 119 | 1043334 |
| tw-south | 111.5 | 986375 | 120 | 1034384 |
| tw-tower | 98 | 619998 | 106 | 668961 |
| tw-east-sunset-closed | 100 | 621348 | 114 | 675369 |
| tw-auction-sunset-closed | 105 | 973685 | 115 | 1027358 |
| tw-lagoon-sunset-closed | 110 | 997177 | 122.5 | 1051510 |
| tw-south-sunset-closed | 114 | 989792 | 125 | 1042553 |
| tw-tower-sunset-closed | 101 | 623450 | 117 | 685033 |
| tw-east-rain-closed | 104.5 | 627138 | 109.5 | 642791 |
| tw-auction-rain-closed | 106 | 975293 | 111 | 986786 |
| tw-lagoon-rain-closed | 113 | 999290 | 120 | 1012289 |
| tw-south-rain-closed | 116 | 991076 | 120 | 1001643 |
| tw-tower-rain-closed | 102 | 624694 | 106 | 636431 |
| tw-east-noon-open | 100 | 624758 | 112 | 676357 |
| tw-auction-noon-open | 103 | 971430 | 115 | 1029687 |
| tw-lagoon-noon-open | 109 | 995066 | 120 | 1046395 |
| tw-south-noon-open | 112 | 986756 | 120 | 1035057 |
| tw-tower-noon-open | 98 | 621910 | 106 | 671465 |
| tw-east-sunset-open | 100 | 627862 | 114 | 686405 |
| tw-auction-sunset-open | 103 | 971502 | 118 | 1034813 |
| tw-lagoon-sunset-open | 110 | 997278 | 126 | 1053943 |
| tw-south-sunset-open | 113 | 988256 | 123 | 1040817 |
| tw-tower-sunset-open | 99 | 624378 | 116 | 685733 |
| tw-east-rain-open | 103 | 630586 | 108 | 642195 |
| tw-auction-rain-open | 107 | 974322 | 111 | 985791 |
| tw-lagoon-rain-open | 113 | 999146 | 119 | 1012713 |
| tw-south-rain-open | 116 | 990116 | 120 | 1000767 |
| tw-tower-rain-open | 102 | 626886 | 106 | 639407 |
| tw-fade-in | 76 | 329869 | 85 | 377846 |
| tw-fade-out | 77 | 329869 | 84 | 377966 |

## Open questions

- Confirm a ground viewpoint for Opening Time before album integration if the gallery stays deferred. The tower shot remains a benchmark.
- Confirm draft margin near the park mouth with the channel owner. No channel changes in TW1.
- The east warp, district and neighbourhood label points and west slip ladder z are planning choices. Verify clearance with final models.

## For the dispatcher

- No activation, board/log edits, commits or external actions. Beyond the three TW1 claim paths, only the requested Node check and this handoff remain. Build outputs were restored.
- The TW8 file list needs addresses.js for the T-054 join and coordination on regiontest, address checks and lanterntest for the changed registry and exits. Use the phase 2 atlas spelling 潮井岛 and keep Tidewell 岛 searchable.
- TW1 cannot verify future geometry, live fades, old saves on fill, a navigable built inlet or phone budgets. TW8 and TW12 own those checks. Repair and the dawn alarm are provisional. Gallery access waits.
