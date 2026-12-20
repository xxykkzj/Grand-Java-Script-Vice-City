# TW13 Tidewell rendering and live patrols

Codex · `agent/codex/TW8b-tidewell-perf` · base `b59485d`

**Confirmed in round 2.** The build with park instance bounds passed all 128 TW1 metrics. High Lagoon at sunset with the bridge closed drew a median of 124 calls against a ceiling of 128.5. Smoke and the Lagoon camera comparison passed.

## Changes

- `src/world/tidewellWorld.js` batches the island and checks bounds for anchored instances on the adjacent shores.
- `docs/collab/handoffs/TW13-tidewell-perf.md` records the measurements and patrol results.

The old body, repeated quay and glow points used three detail draws. The body submitted the entire island even at the auction counter. With multi-draw, a BatchedMesh shares a material across the static parts, including one geometry range for repeated quay lengths. Each part retains a culling sphere. Glow points still draw separately. The wet shader applies the batch transform before sampling the light map. The skyline and fade thresholds are unchanged.

The district attach hook also enables normal frustum tests for fixed-base instances on shores still within detail range. The bounds include rotation about each base and wind sway. Disposal restores the old settings. Moving plant lists, mist and gulls stay on their own paths. This affects other cameras too. No changes to traffic, routes, models, collision, gameplay or test thresholds.

## Round 1 validation

- Three offline `npm.cmd run build` invocations succeeded. The final HTML was 3,386,577 bytes versus 3,360,568 on disk before building (+26,009 bytes including integrated changes since the tracked build). The two measured builds were 3,385,718 and 3,386,472 bytes. No fresh parent build.
- Local Chrome, SwiftShader, installed dependencies. All suites ran serially. The performance command was `python tests/viewperf.py --tidewell --check-tw1`, 960 × 540, seed 19, four warmup and six measured frames, multi-draw available on both tiers. Both runs completed 88/88 samples and passed placement on both tiers. Both exited 1.
- First tour after batching passed 126/128. High tw-tower was +7 calls and High tw-tower-noon-open was +9. The latter fell from 115 to 109 calls after enabling town instance bounds.
- The single confirmation with town bounds passed Low 64/64 and High 63/64. All 176 per-view comparisons met the 10% cap against TW8 and also against TW1. See the six requested measurements below. The historical references come from [TW8](TW8-tidewell-live.md) and the frozen TW1 values. Traffic is live, so the differences include variation outside Tidewell.
- After confirmation, the same bounds were extended to park lids, rings and palms. During the boat run I read the three live spheres and projected their centres along the supplied Lagoon eye direction, adding the radius. Their furthest forward extents were −187.25, −93.39 and −151.38 m respectively. All three lie entirely behind that eye. This verifies the geometry for culling. It does not establish a new frame median.

| Tier and view | Metric | TW1 | TW8 | Confirmation | Delta vs TW1 | Limit on delta |
|---|---|---:|---:|---:|---:|---:|
| Low tw-fade-in | calls | 76 | 83 | 82 | +6 | +6 |
| High tw-tower | calls | 106 | 114 | 109 | +3 | +6 |
| High tw-auction-sunset-closed | calls | 115 | 123 | 120 | +5 | +6 |
| High tw-lagoon-sunset-closed | calls | 122.5 | 132 | 130 | **+7.5** | +6 |
| High tw-fade-out | calls | 84 | 91 | 90 | +6 | +6 |
| High tw-auction-sunset-open | triangles | 1034813 | 1086272 | 1063976 | +29163 | +48000 |

## Live water and solids

Ran the unchanged `tests/tidewellboats.py` suite once through its Python `run` helper with a read-only observation on the same page before replay. **26/26 passed** including all 24 route scenarios and no page errors. Each scenario completed five laps at 20, 30 or 60 Hz, clear or yielding. No bridge warnings or horns. The test samples the active bed across the oriented hull and checks the swept hull disk against the shore.

All 51 live Tidewell collision boxes had every corner inland (largest signed distance −1.19 m). None intersected the rectangular slip. The outline outside that notch is convex, so these boxes are entirely on land and the swept shore distances also bound clearance to the solids from below. The script itself does not enumerate those boxes.

| Route | Scenarios | Minimum swept clearance | Minimum depth | Draft plus 0.20 m |
|---|---:|---:|---:|---:|
| sailB | 6/6 | 25.67 m | 2.17 m | 0.70 m |
| ferry | 6/6 | 523.11 m | 1.83 m | 1.60 m |
| sailA | 6/6 | 61.30 m | 2.39 m | 0.70 m |
| fisher | 6/6 | 574.04 m | 2.03 m | 1.10 m |

`python tests/smoke.py` passed **23/23** on the final build. All five placement probes were empty and there were no page errors.

## Confirmation measurements before park bounds

| Tier | Reference | Largest increase | View | Before | After | Change |
|---|---|---|---|---:|---:|---:|
| low | TW1 | calls | tw-fade-in | 76 | 82 | 7.89% |
| low | TW1 | triangles | tw-fade-out | 329869 | 354126 | 7.35% |
| low | TW8 | calls | quiet | 79 | 80 | 1.27% |
| low | TW8 | triangles | tw-lagoon-noon-open | 1040021 | 1041617 | 0.15% |
| high | TW1 | calls | tw-fade-out | 84 | 90 | 7.14% |
| high | TW1 | triangles | tw-fade-in | 377846 | 402351 | 6.49% |
| high | TW8 | calls | quiet | 84 | 85 | 1.19% |
| high | TW8 | triangles | key-east | 1014856 | 1015972 | 0.11% |

### Median calls and triangles from TW8 to TW13

| View | Low calls | Low triangles | High calls | High triangles |
|---|---:|---:|---:|---:|
| lagoon | 80 → 75.5 | 752999 → 643607 | 91.5 → 86 | 799580 → 687668 |
| driftwood | 65 → 61 | 669622 → 582630 | 73 → 68 | 717703 → 630711 |
| cove | 62 → 57 | 523726 → 430554 | 76 → 72 | 584123 → 491159 |
| marsh | 79.5 → 79 | 665668 → 665668 | 85 → 84 | 751840 → 751840 |
| hill | 69 → 64 | 562194 → 469024 | 89 → 84 | 679573 → 586379 |
| street | 78 → 78 | 647606 → 646934 | 111 → 111 | 746107 → 744795 |
| bridge | 110 → 104 | 642529 → 548036 | 124 → 118 | 720434 → 625941 |
| rain | 82 → 83 | 649190 → 649238 | 86 → 86 | 662509 → 662665 |
| quiet | 79 → 80 | 647150 → 647198 | 84 → 85 | 660709 → 660985 |
| key-east | 110 → 111 | 895993 → 896117 | 142 → 143 | 1014856 → 1015972 |
| crown | 102 → 103 | 876406 → 876686 | 116 → 117 | 952429 → 952921 |
| west-wall | 111 → 109 | 864947 → 863454 | 132 → 131 | 933908 → 931915 |
| tw-east | 104 → 98 | 645253 → 548151 | 112 → 106 | 694504 → 597402 |
| tw-auction | 106 → 105 | 1016608 → 997823 | 114 → 113 | 1066303 → 1046874 |
| tw-lagoon | 114 → 114 | 1038288 → 1039649 | 124 → 124 | 1089153 → 1089226 |
| tw-south | 117 → 117 | 1030090 → 1024073 | 125 → 125 | 1078675 → 1072386 |
| tw-tower | 103 → 97 | 645513 → 546738 | 114 → 109 | 695708 → 597581 |
| tw-east-sunset-closed | 105 → 99 | 648185 → 549903 | 119 → 113 | 701384 → 610786 |
| tw-auction-sunset-closed | 109 → 106 | 1016800 → 997859 | 123 → 120 | 1072171 → 1052214 |
| tw-lagoon-sunset-closed | 116 → 114 | 1040580 → 1040889 | 132 → 130 | 1096901 → 1095854 |
| tw-south-sunset-closed | 120 → 118 | 1033171 → 1026149 | 130 → 128 | 1086760 → 1078494 |
| tw-tower-sunset-closed | 107 → 101 | 648657 → 549414 | 120 → 114 | 705292 → 606625 |
| tw-east-rain-closed | 110 → 104 | 651825 → 553515 | 114 → 109 | 662646 → 567708 |
| tw-auction-rain-closed | 112 → 111 | 1019494.5 → 1000567 | 115 → 115 | 1030885 → 1011648 |
| tw-lagoon-rain-closed | 119 → 119 | 1043545 → 1044065 | 125 → 125 | 1056140 → 1056744 |
| tw-south-rain-closed | 122 → 121 | 1035091 → 1027689 | 126 → 125 | 1046014 → 1038016 |
| tw-tower-rain-closed | 107 → 101 | 648585 → 551118 | 111 → 106 | 662638 → 564019 |
| tw-east-noon-open | 105 → 99 | 651845 → 553927 | 117 → 111 | 702376 → 607058 |
| tw-auction-noon-open | 108 → 106 | 1014381 → 995191 | 120 → 118 | 1070952 → 1047370 |
| tw-lagoon-noon-open | 115 → 113 | 1040021 → 1041617 | 125 → 124.5 | 1091734 → 1089882 |
| tw-south-noon-open | 118 → 117 | 1032083 → 1025237 | 126 → 125 | 1081708 → 1071594 |
| tw-tower-noon-open | 103 → 97.5 | 646341 → 548634 | 111 → 109 | 698120 → 603503 |
| tw-east-sunset-open | 105 → 100 | 651757 → 557511 | 119 → 113 | 721096 → 614890 |
| tw-auction-sunset-open | 108 → 107 | 1014561 → 995539 | 122 → 121 | 1086272 → 1063976 |
| tw-lagoon-sunset-open | 116 → 115 | 1041161 → 1042237 | 128 → 127 | 1096646 → 1095230 |
| tw-south-sunset-open | 119 → 118 | 1033679 → 1026633 | 129 → 128 | 1087036 → 1078086 |
| tw-tower-sunset-open | 104 → 99 | 649217 → 550174 | 120 → 115 | 716756 → 622329 |
| tw-east-rain-open | 108 → 103 | 655669 → 560179 | 113 → 107 | 669638 → 574528 |
| tw-auction-rain-open | 111 → 110 | 1016505 → 997303 | 116 → 114 | 1029458 → 1009052 |
| tw-lagoon-rain-open | 119 → 118 | 1043621 → 1043857 | 125 → 124 | 1056676 → 1055992 |
| tw-south-rain-open | 122 → 121 | 1035611 → 1027689 | 126 → 125 | 1046218 → 1037772 |
| tw-tower-rain-open | 107 → 101 | 651233 → 552198 | 111 → 105 | 663118 → 567491 |
| tw-fade-in | 83 → 82 | 354346 → 354126 | 91 → 90 | 403155 → 402351 |
| tw-fade-out | 83 → 82 | 354346 → 354126 | 91 → 90 | 403107 → 402111 |

## Round 2 confirmation with park bounds

- `npm.cmd run build` passed using the installed dependencies. It produced 3,386,577 bytes, the same size as the prior final build and 26,009 bytes above the tracked HTML on disk.
- `python tests/viewperf.py --tidewell --check-tw1` passed on Chrome 159.0.8154.110 with SwiftShader and multi-draw on both tiers. The tour completed 88/88 samples. Low passed 64/64 metrics and High passed 64/64. Both tiers passed placement.
- The unchanged smoke suite passed 23/23 once, including five empty placement checks and zero page errors. In the same browser session, eight camera headings swept from Lagoon toward the park. Holding each camera and scene state fixed, rendering with the three park batches culled or forced to draw gave identical pixels in all eight pairs. As the camera turned, the number of submitted batches rose from zero to three.
- All 176 per-view comparisons met the 10% project cap against both TW1 and TW8. These are separate runs with live traffic.

| Tier and view | Metric | TW1 | Before park bounds | Round 2 | Delta vs TW1 | Limit on delta |
|---|---|---:|---:|---:|---:|---:|
| Low tw-fade-in | calls | 76 | 82 | 82 | +6 | +6 |
| High tw-tower | calls | 106 | 109 | 105 | −1 | +6 |
| High tw-auction-sunset-closed | calls | 115 | 120 | 113 | −2 | +6 |
| High tw-lagoon-sunset-closed | calls | 122.5 | 130 | 124 | +1.5 | +6 |
| High tw-fade-out | calls | 84 | 90 | 90 | +6 | +6 |
| High tw-auction-sunset-open | triangles | 1034813 | 1063976 | 1045326 | +10513 | +48000 |

| Tier | Reference | Metric | View with largest increase | Before | Round 2 | Change |
|---|---|---|---|---:|---:|---:|
| Low | TW1 | Calls | tw-fade-in | 76 | 82 | +7.89% |
| Low | TW8 | Calls | quiet | 79 | 80 | +1.27% |
| Low | TW1 | Triangles | tw-fade-out | 329869 | 352966 | +7.00% |
| Low | TW8 | Triangles | quiet | 647150 | 647654 | +0.08% |
| High | TW1 | Calls | tw-fade-out | 84 | 90 | +7.14% |
| High | TW8 | Calls | quiet | 84 | 85 | +1.19% |
| High | TW1 | Triangles | tw-fade-in | 377846 | 400777 | +6.07% |
| High | TW8 | Triangles | rain | 662509 | 663085 | +0.09% |

## For the dispatcher

- Round 2 confirmed the final park culling with one performance tour and one smoke run. The culling is retained.
- Without multi-draw or if a nearby save preloads detail before renderer attachment, the original merged body and instanced quay path remains. That path and physical phones remain unmeasured.
- The boat script still describes a dormant island and checks the shoreline. The same-page observation above covered live solids without editing the suite. The 88 samples include 24 standard views. TW1 gates the 64 Tidewell samples across two metrics.
- Only the claimed world module and this handoff remain changed. The build temporarily wrote `README.md` and `dist/index.html`. Both were restored using filtered Git blobs and verified against their original SHA-256 hashes. The local build cache was removed. No dependency installs, network operations, commits, branch changes or external actions.
