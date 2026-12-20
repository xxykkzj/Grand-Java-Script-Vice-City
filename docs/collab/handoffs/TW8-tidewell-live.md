# TW8 · Tidewell Key live

Codex · agent/codex/TW8-tidewell-live

## Integration

One REGION entry runs the sliced boot hook. The first yield installs collision, the
shared surface levels, map painter, zone, lighting and skyline. The existing queue
finishes detail. TW9 can use `districts.byName.tidewell.d`. No counters, food,
fauna lifecycle, album, story or save changes.

The three transverse samples must all be more than 5 m inland before dilation.
The resulting dry stations are 1004–1262. The model hands off at 1003.5 and
1262.5. Main keeps the existing lane offsets. The light reuses vertex 7 and the
shared signal batches. Only the traffic graph gains a node at the return.
Market Road stops before the future spur. The seven wall exits use the outward
normals of the fill outline. The four buried deck exits are retired.
The first approach leg has a 1.75 m depth floor tapered to the existing bed at
9 m from the track. Lift clearances, requests and gates are unchanged.

## Files

- `src/world/region.js` registers Tidewell with the TW1 class and fade distances.
- `src/world/districts.js` supplies the timed generator hook.
- `src/world/addresses.js` adds T and T1–T5 and moves the Lantern label off the new fill.
- `src/world/addressZones.js` resolves the dry neighbourhoods after wet decks.
- `src/world/tidewell.js` supplies perimeter projection, zones and shared street cuts.
- `src/world/tidewellWorld.js` uses those cuts and registers raised surfaces.
- `src/world/links.js` applies wet, local road and map masks and retires deck ladders.
- `src/world/lanternCauseway.js` cuts deck runs, joints and lamp geometry and keeps lamp parity.
- `src/world/layout.js` handles land, clamping, street checks and district names.
- `src/world/sea.js` handles shelf depth, current targets, shore push and wall ladders.
- `src/world/roads.js` joins the traffic lanes and light.
- `src/game/nav.js` includes local road strips in the existing grid bounds.
- `src/player/swim.js` keeps a drop onto fill at ground height.
- `src/app/debug.js` exposes copies of the wall exits.
- `tests/tidewelltest.py` covers integrated play. The previous model and frame tests only exercised isolated data and geometry.
- `tests/addressdata.mjs`, `tests/tidewellframe.mjs` and `tests/lanterntest.py` update assumptions about absent addresses, buried exits and a former offshore drop.

## Local checks

- Built with installed dependencies using `npm.cmd run build`. Tracked HTML on disk
  3,330,981 → 3,358,801 bytes (+27,820). The tracked LF blob is 3,324,631 bytes
  (+34,170 relative to that blob). No separate parent rebuild.
- `python tests/tidewelltest.py` passed 19/19. Sedan crossed both landings in both
  directions. The mainland render list included the distant 30 m tank. All seven
  climbs succeeded. The open approach minimum over 804 samples was 1.75 m
  (TW1 1.638 m). Both water routes reached the inlet in 184 m with 100% wet
  samples. Runabout and airboat passed the open lift both ways. Closed depth at
  the lift was zero. Slip head sample 1.51 m and fill zero.
- `python tests/smoke.py` passed 23/23. All five placement checks empty. Neither
  browser test reported a page error.
- Local Chrome with SwiftShader. Registration took 3.4 ms. Progressive detail
  elapsed time was 3,749.2 ms including yields, rendering and buffer warmup.
  This is not an isolated CPU build measurement. After completion the district
  inventory showed 2,297,428 geometry bytes, 86,240 texture bytes and 22,715
  triangles. No increase in grid dimensions.

## Performance

Chrome 159.0.8154.110, SwiftShader at 960 × 540. Ran `python tests/viewperf.py --tidewell --check-tw1 --out tw8-perf.json` once, seed 19, four warmup and six measured frames. Both tiers passed placement. All 88 samples completed. The command exited 1 on the stricter cumulative TW1 gate. The reference is the published TW1 run on bd563d7, not a new run on the immediate parent. The differences include intervening work and live traffic.

- Low calls peak growth 9.21% at tw-fade-in (76 → 83).
- Low tris peak growth 7.42% at tw-fade-out (329869 → 354346).
- High calls peak growth 8.33% at tw-fade-out (84 → 91).
- High tris peak growth 6.70% at tw-fade-in (377846 → 403155).

All 176 comparisons meet the project 10% per-view limit. TW1 passed 122/128 metrics (Low 63/64, High 59/64). Five call medians exceed +6 and one triangle median exceeds +48,000.

- low/tw-fade-in calls +7
- high/tw-tower calls +8
- high/tw-auction-sunset-closed calls +8
- high/tw-lagoon-sunset-closed calls +9.5
- high/tw-fade-out calls +7
- high/tw-auction-sunset-open tris +51459

### Median calls and triangles against TW1

| View | Low calls → Low calls | Low triangles → Low triangles | High calls → High calls | High triangles → High triangles |
|---|---:|---:|---:|---:|
| lagoon | 74 → 80 | 724856 → 752999 | 86.5 → 91.5 | 773669 → 799580 |
| driftwood | 62 → 65 | 649266 → 669622 | 70 → 73 | 697059 → 717703 |
| cove | 61 → 62 | 516172 → 523726 | 75 → 76 | 576281 → 584123 |
| marsh | 76 → 79.5 | 663474 → 665668 | 81.5 → 85 | 749646 → 751840 |
| hill | 67 → 69 | 554640 → 562194 | 88 → 89 | 671923 → 679573 |
| street | 75 → 78 | 621082 → 647606 | 108.5 → 111 | 715621 → 746107 |
| bridge | 107 → 110 | 634281 → 642529 | 121 → 124 | 711898 → 720434 |
| rain | 79 → 82 | 623002 → 649190 | 83 → 86 | 636673 → 662509 |
| quiet | 76 → 79 | 620962 → 647150 | 81 → 84 | 634889 → 660709 |
| key-east | 107 → 110 | 869617 → 895993 | 139 → 142 | 987708 → 1014856 |
| crown | 99 → 102 | 850390 → 876406 | 113 → 116 | 926421 → 952429 |
| west-wall | 108 → 111 | 840099 → 864947 | 135 → 132 | 912450 → 933908 |
| tw-east | 99 → 104 | 619582 → 645253 | 107 → 112 | 668545 → 694504 |
| tw-auction | 102 → 106 | 973013 → 1016608 | 110 → 114 | 1021760 → 1066303 |
| tw-lagoon | 109 → 114 | 994657 → 1038288 | 119 → 124 | 1043334 → 1089153 |
| tw-south | 111.5 → 117 | 986375 → 1030090 | 120 → 125 | 1034384 → 1078675 |
| tw-tower | 98 → 103 | 619998 → 645513 | 106 → 114 | 668961 → 695708 |
| tw-east-sunset-closed | 100 → 105 | 621348 → 648185 | 114 → 119 | 675369 → 701384 |
| tw-auction-sunset-closed | 105 → 109 | 973685 → 1016800 | 115 → 123 | 1027358 → 1072171 |
| tw-lagoon-sunset-closed | 110 → 116 | 997177 → 1040580 | 122.5 → 132 | 1051510 → 1096901 |
| tw-south-sunset-closed | 114 → 120 | 989792 → 1033171 | 125 → 130 | 1042553 → 1086760 |
| tw-tower-sunset-closed | 101 → 107 | 623450 → 648657 | 117 → 120 | 685033 → 705292 |
| tw-east-rain-closed | 104.5 → 110 | 627138 → 651825 | 109.5 → 114 | 642791 → 662646 |
| tw-auction-rain-closed | 106 → 112 | 975293 → 1019494.5 | 111 → 115 | 986786 → 1030885 |
| tw-lagoon-rain-closed | 113 → 119 | 999290 → 1043545 | 120 → 125 | 1012289 → 1056140 |
| tw-south-rain-closed | 116 → 122 | 991076 → 1035091 | 120 → 126 | 1001643 → 1046014 |
| tw-tower-rain-closed | 102 → 107 | 624694 → 648585 | 106 → 111 | 636431 → 662638 |
| tw-east-noon-open | 100 → 105 | 624758 → 651845 | 112 → 117 | 676357 → 702376 |
| tw-auction-noon-open | 103 → 108 | 971430 → 1014381 | 115 → 120 | 1029687 → 1070952 |
| tw-lagoon-noon-open | 109 → 115 | 995066 → 1040021 | 120 → 125 | 1046395 → 1091734 |
| tw-south-noon-open | 112 → 118 | 986756 → 1032083 | 120 → 126 | 1035057 → 1081708 |
| tw-tower-noon-open | 98 → 103 | 621910 → 646341 | 106 → 111 | 671465 → 698120 |
| tw-east-sunset-open | 100 → 105 | 627862 → 651757 | 114 → 119 | 686405 → 721096 |
| tw-auction-sunset-open | 103 → 108 | 971502 → 1014561 | 118 → 122 | 1034813 → 1086272 |
| tw-lagoon-sunset-open | 110 → 116 | 997278 → 1041161 | 126 → 128 | 1053943 → 1096646 |
| tw-south-sunset-open | 113 → 119 | 988256 → 1033679 | 123 → 129 | 1040817 → 1087036 |
| tw-tower-sunset-open | 99 → 104 | 624378 → 649217 | 116 → 120 | 685733 → 716756 |
| tw-east-rain-open | 103 → 108 | 630586 → 655669 | 108 → 113 | 642195 → 669638 |
| tw-auction-rain-open | 107 → 111 | 974322 → 1016505 | 111 → 116 | 985791 → 1029458 |
| tw-lagoon-rain-open | 113 → 119 | 999146 → 1043621 | 119 → 125 | 1012713 → 1056676 |
| tw-south-rain-open | 116 → 122 | 990116 → 1035611 | 120 → 126 | 1000767 → 1046218 |
| tw-tower-rain-open | 102 → 107 | 626886 → 651233 | 106 → 111 | 639407 → 663118 |
| tw-fade-in | 76 → 83 | 329869 → 354346 | 85 → 91 | 377846 → 403155 |
| tw-fade-out | 77 → 83 | 329869 → 354346 | 84 → 91 | 377966 → 403107 |

## For the dispatcher

- Read TW5's handoff from the local origin/main reference. TW5 uses the southern sailB waypoints and adjusts the ferry. This worktree still starts sailB at (−630,282) and goes to (−520,318). I left `src/vehicles/boatmodels.js` untouched. Keep TW5 in the integration and check its patrols against the active shelf and solids. The TW8 water tests used player-controlled craft.
- The TW1 performance gate remains open on the six measurements above. Review cumulative draw costs and the auction view before adding fauna. The requested single run cannot isolate each contributing change. No benchmark rerun, threshold changes or untested rendering changes followed it.
- Outside the listed claim, the registry needed `src/world/districts.js`, `src/world/addresses.js` and `src/world/addressZones.js`. Shared street, shoreline and elevation data needed `src/world/tidewell.js` and `src/world/tidewellWorld.js`. Existing checks `tests/addressdata.mjs`, `tests/tidewellframe.mjs` and `tests/lanterntest.py` explicitly expected the offline state. Those three were updated but not run under the single-suite rule. This handoff is the other delivery file.
- No phone measurements, separate boot vs post-tour heap peaks, old save replay, bus pass or full queue-release survey. The task checks cover the two-way sedan, working water exits, open lift passage and route grids. The far check verifies render submission and tower height, not pixel-level visibility.
- Both generated files were restored to their pre-build SHA-256 hashes. No board, log, commit or external action.
