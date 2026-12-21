# T-109 · Draw gates on combined main

Codex · agent/codex/T-109-remeasure · 92af446 · 2026-12-21

**Pass all measured draw gates.** On Low and High, the default route clears both frozen ceilings across all 44 views. Forced fallback and near-island Continue each clear both ceilings across all 10 probes. The closest result is High default Auction at sunset with Lagoon closed, at 120 calls against 121 allowed. Two fallback bounding-sphere console errors remain open.

## What was measured

- The assigned branch matched local main and origin/main at 92af446, with T-102, T-103, T-104 and T-106 present. Before values are TW19's report for build 7321089. The camera order, seed, frame counts, and ceilings follow that report. [TW19 scope and method](TW19-release-headroom.md#scope-and-method) · [TW1 baseline](TW1-tidewell-frame.md)
- Chrome 159.0.8154.110 with SwiftShader loaded the newly built local HTML with ?debug&perf. Each tier and path used a fresh page at 960 × 540 and DPR 1, with adaptive scaling off. The in-memory probe reused the existing viewperf INIT, camera definitions, SAMPLE and summarize with seed 19, four warm-up frames and six measured frames per view. It waited for world completion and kept traffic live. Frame counters include post and shadows. A renderer submission trace was collected during the same frames.
- The default tour used the 12 standard cameras, five Tidewell eyes at noon, sunset and rainy night with Lagoon closed and then open, and both south fades. Both short routes used the five noon eyes, Lagoon sunset closed, Auction sunset open, South rain open and both fades, in that order. The fades moved in from 280 or out from 200 scaled metres to 225. Every fade stayed at blend 0.5 for all six frames and submitted the 672-triangle silhouette alongside detail.
- The frozen general ceiling is 110% of TW1 for each metric and view. The tight ceiling adds the smaller of floor(10%) and six calls or 48,000 triangles to each TW1 Tidewell median. The gate table uses the frozen TW1 ceilings.
- T-109 changes only this handoff. Game cost is 0 calls, 0 triangles and 0 B. The offline build succeeded once with installed dependencies. Measured HTML was 3,694,144 B, up 9,433 B from TW19's 3,684,711 B. The checkout copy was 3,699,984 B on disk, so the temporary build was 5,840 B smaller. Measured SHA-256 was a1a1cf75a7abe2fc6b8f6be74885001da9e5afb8ff7eadb7243e64faf5ce58df.

## What the submissions show

- **Default.** T-102's distance culling of venue markers and town planting and its shadow-range trimming explain the largest changes at Auction, Lagoon and South. For example, High Auction sunset open fell from 128 to 117 calls and from 1,086,844 to 1,009,964 triangles. The combined frame trace shows 305,126 town triangles there and 3,178 from the island body and quay. The local traces use live traffic, so the whole-frame differences also include variation in traffic, crowds and auxiliary passes. [T-102 source measurements](T-102-shore-budget.md#where-the-savings-came-from)
- **Forced fallback.** Masking WEBGL_multi_draw before context creation was confirmed on both tiers. The merged fleet's main pass measured one call at every probe. Fade-out dropped from 146 to 65 whole-frame calls on Low and from 156 to 73 on High. The island still uses the merged body and instanced quay, submitting 22,775 static triangles at Auction on each tier. T-102's shore and shadow savings leave that view inside both triangle ceilings. [T-103 fleet change](T-103-fleet-fallback.md)
- **Near-island Continue.** The schema 7 save at (−443, 410), 21:00 in rain, restored $43,210 and 72 health. Both tiers snapped to (−446, 415.196) on foot with zero recorded arrival holds. Tidewell was ready at the title as a 236-instance BatchedMesh, and its body and quay submitted 3,178 triangles at Auction with the extension available. The old full static body and quay submitted 22,715 at that view in TW19. The combined trace also counted 1,968 wildlife triangles at Auction. [T-104 preload change](T-104-capability-first.md)
- **Fallback console message.** One message per fallback page reported that BufferGeometry.computeBoundingSphere computed a NaN radius. The likely source is the fallback fleet assigning a scalar vertex lookup stream to position for draw counts. Three.js also reads that attribute as XYZ when it calculates the sort depth. The sampled frames still submitted the fleet and completed the camera checks. The message's effect on ordering and visuals remains unverified. [Fleet stream](../../../src/vehicles/vehicles.js#L217)

## Draw gates

Cells give TW19 passes → combined passes, followed by the combined verdict and its smallest margin. A margin of zero passes. General and tight checks overlap.

| Path | Gate | Low | High |
| --- | --- | --- | --- |
| default | TW1 tight calls | 14/32 → 32/32 PASS · +5 at tw-auction-sunset-closed | 14/32 → 32/32 PASS · +1 at tw-auction-sunset-closed |
| default | TW1 tight triangles | 20/32 → 32/32 PASS · +9,103 at tw-fade-in | 19/32 → 32/32 PASS · +13,797 at tw-lagoon-rain-open |
| default | TW1 +10% calls | 39/44 → 44/44 PASS · +2.6 at quiet | 41/44 → 44/44 PASS · +3.1 at quiet |
| default | TW1 +10% triangles | 44/44 → 44/44 PASS · +9,103.9 at tw-fade-in | 44/44 → 44/44 PASS · +22,392.9 at quiet |
| fallback | TW1 tight calls | 0/10 → 10/10 PASS · +2 at tw-auction-sunset-open | 0/10 → 10/10 PASS · +3 at tw-auction-sunset-open |
| fallback | TW1 tight triangles | 4/10 → 10/10 PASS · +8,747 at tw-fade-in | 4/10 → 10/10 PASS · +19,834 at tw-south-rain-open |
| fallback | TW1 +10% calls | 0/10 → 10/10 PASS · +6.3 at tw-auction-sunset-open | 0/10 → 10/10 PASS · +8.8 at tw-auction-sunset-open |
| fallback | TW1 +10% triangles | 10/10 → 10/10 PASS · +8,747.9 at tw-fade-in | 10/10 → 10/10 PASS · +39,769.6 at tw-fade-in |
| continue | TW1 tight calls | 4/10 → 10/10 PASS · +4 at tw-auction-sunset-open | 4/10 → 10/10 PASS · +4 at tw-east |
| continue | TW1 tight triangles | 4/10 → 10/10 PASS · +8,615 at tw-fade-out | 4/10 → 10/10 PASS · +28,056 at tw-south-rain-open |
| continue | TW1 +10% calls | 8/10 → 10/10 PASS · +8.3 at tw-auction-sunset-open | 9/10 → 10/10 PASS · +8.7 at tw-east |
| continue | TW1 +10% triangles | 10/10 → 10/10 PASS · +8,615.9 at tw-fade-out | 10/10 → 10/10 PASS · +39,817.6 at tw-fade-in |

## Camera measurements

Cells give **TW19 (margin) → combined (margin)**. Margin equals ceiling minus median. Bold cells mark combined misses. The 12 standard views use the general ceiling. The Tidewell tables use the tight ceiling. Unsuffixed Tidewell names mean noon closed. The standard lagoon is the Sawgrass view.

### Standard route

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| lagoon | 73.5 (+7.9) → 73 (+8.4) | 650,571 (+146,770.6) → 650,571 (+146,770.6) | 85.5 (+9.65) → 85 (+10.15) | 705,432 (+145,603.9) → 679,032 (+172,003.9) |
| driftwood | 58 (+10.2) → 58 (+10.2) | 362,364 (+351,828.6) → 362,364 (+351,828.6) | 67 (+10) → 66 (+11) | 410,445 (+356,319.9) → 384,045 (+382,719.9) |
| cove | 57 (+10.1) → 57 (+10.1) | 435,942 (+131,847.2) → 435,942 (+131,847.2) | 72 (+10.5) → 72 (+10.5) | 496,547 (+137,362.1) → 470,147 (+163,762.1) |
| marsh | 78.5 (+5.1) → 78.5 (+5.1) | 669,078 (+60,743.4) → 669,078 (+60,743.4) | 83.5 (+6.15) → 83 (+6.65) | 755,250 (+69,360.6) → 755,250 (+69,360.6) |
| hill | 64 (+9.7) → 65 (+8.7) | 469,084 (+141,020) → 469,240 (+140,864) | 84 (+12.8) → 82 (+14.8) | 586,439 (+152,676.3) → 559,883 (+179,232.3) |
| street | 80 (+2.5) → 79 (+3.5) | 662,940 (+20,250.2) → 662,696 (+20,494.2) | 108 (+11.35) → 107 (+12.35) | 758,153 (+29,030.1) → 747,313 (+39,870.1) |
| bridge | 109 (+8.7) → 104 (+13.7) | 562,004 (+135,705.1) → 561,444 (+136,265.1) | 125 (+8.1) → 120 (+13.1) | 639,878 (+143,209.8) → 612,918 (+170,169.8) |
| rain | 85.5 (+1.4) → 84 (+2.9) | 664,968 (+20,334.2) → 664,544 (+20,758.2) | 89 (+2.3) → 88 (+3.3) | 677,487 (+22,853.3) → 677,567 (+22,773.3) |
| quiet | 83 (+0.6) → 81 (+2.6) | 662,928 (+20,130.2) → 662,168 (+20,890.2) | 87 (+2.1) → 86 (+3.1) | 675,935 (+22,442.9) → 675,985 (+22,392.9) |
| key-east | 115 (+2.7) → 101 (+16.7) | 915,309 (+41,269.7) → 913,457 (+43,121.7) | 147 (+5.9) → 134 (+18.9) | 1,038,027 (+48,451.8) → 1,011,569 (+74,909.8) |
| crown | 107 (+1.9) → 94 (+14.9) | 895,902 (+39,527) → 894,162 (+41,267) | 123 (+1.3) → 111 (+13.3) | 972,502 (+46,561.1) → 944,398 (+74,665.1) |
| west-wall | 113 (+5.8) → 106 (+12.8) | 891,302 (+32,806.9) → 890,162 (+33,946.9) | 138 (+10.5) → 132 (+16.5) | 965,677 (+38,018) → 938,869 (+64,826) |

### Default Tidewell

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| east | 101 (+4) → 97 (+8) | 571,899 (+95,683) → 571,511 (+96,071) | 109 (+4) → 105 (+8) | 621,150 (+95,395) → 594,362 (+122,183) |
| auction | 110 (−2) → 100 (+8) | 1,018,305 (+2,708) → 974,349 (+46,664) | 118 (−2) → 108 (+8) | 1,067,456 (+2,304) → 997,620 (+72,140) |
| lagoon | 118 (−3) → 104 (+11) | 1,070,541 (−27,884) → 1,026,497 (+16,160) | 128 (−3) → 114 (+11) | 1,119,626 (−28,292) → 1,049,362 (+41,972) |
| south | 121 (−3.5) → 105 (+12.5) | 1,048,061 (−13,686) → 1,003,925 (+30,450) | 129 (−3) → 113 (+13) | 1,096,622 (−14,238) → 1,025,918 (+56,466) |
| tower | 100 (+4) → 97 (+7) | 571,354 (+96,644) → 570,306 (+97,692) | 108 (+4) → 105 (+7) | 620,137 (+96,824) → 593,621 (+123,340) |
| east-sunset-closed | 105 (+1) → 100 (+6) | 579,623 (+89,725) → 577,343 (+92,005) | 118 (+2) → 115 (+5) | 634,518 (+88,851) → 613,034 (+110,335) |
| auction-sunset-closed | 114 (−3) → 106 (+5) | 1,018,633 (+3,052) → 975,009 (+46,676) | 123 (−2) → 120 (+1) | 1,071,932 (+3,426) → 1,004,474 (+70,884) |
| lagoon-sunset-closed | 121.5 (−5.5) → 108 (+8) | 1,075,517 (−30,340) → 1,031,405 (+13,772) | 136 (−7.5) → 120 (+8.5) | 1,129,662 (−30,152) → 1,059,950 (+39,560) |
| south-sunset-closed | 124 (−4) → 109 (+11) | 1,052,573 (−14,781) → 1,008,953 (+28,839) | 134 (−3) → 119 (+12) | 1,105,790 (−15,237) → 1,035,314 (+55,239) |
| tower-sunset-closed | 104 (+3) → 102 (+5) | 579,010 (+92,440) → 578,694 (+92,756) | 116 (+7) → 118 (+5) | 634,741 (+98,292) → 611,777 (+121,256) |
| east-rain-closed | 108 (+2.5) → 105 (+5.5) | 583,399 (+91,739) → 584,799 (+90,339) | 112 (+3.5) → 110 (+5.5) | 595,864 (+94,927) → 598,540 (+92,251) |
| auction-rain-closed | 117 (−5) → 107 (+5) | 1,021,345 (+1,948) → 977,037 (+46,256) | 121 (−4) → 112 (+5) | 1,031,906 (+2,880) → 988,926 (+45,860) |
| lagoon-rain-closed | 124.5 (−5.5) → 110 (+9) | 1,078,029 (−30,739) → 1,033,729 (+13,561) | 130 (−4) → 116 (+10) | 1,090,560 (−30,271) → 1,046,004 (+14,285) |
| south-rain-closed | 127 (−5) → 111 (+11) | 1,054,845 (−15,769) → 1,010,261 (+28,815) | 131 (−5) → 115 (+11) | 1,065,392 (−15,749) → 1,020,864 (+28,779) |
| tower-rain-closed | 108 (0) → 103 (+5) | 581,638 (+91,056) → 580,326 (+92,368) | 112 (0) → 107 (+5) | 593,475 (+90,956) → 593,043 (+91,388) |
| east-noon-open | 103 (+3) → 98 (+8) | 580,603 (+92,155) → 578,135 (+94,623) | 115 (+3) → 110 (+8) | 641,644 (+82,713) → 611,822 (+112,535) |
| auction-noon-open | 113 (−4) → 101 (+8) | 1,016,609 (+2,821) → 972,317 (+47,113) | 124 (−3) → 113 (+8) | 1,071,776 (+5,911) → 998,764 (+78,923) |
| lagoon-noon-open | 118.5 (−3.5) → 103.5 (+11.5) | 1,072,017 (−28,951) → 1,029,449 (+13,617) | 129 (−3) → 113 (+13) | 1,124,154 (−29,759) → 1,052,722 (+41,673) |
| south-noon-open | 122 (−4) → 105 (+13) | 1,049,369 (−14,613) → 1,005,509 (+29,247) | 130 (−4) → 113 (+13) | 1,098,762 (−15,705) → 1,027,370 (+55,687) |
| tower-noon-open | 101 (+3) → 97 (+7) | 572,706 (+97,204) → 572,558 (+97,352) | 111.5 (+0.5) → 110 (+2) | 624,175 (+95,290) → 601,221 (+118,244) |
| east-sunset-open | 105 (+1) → 100 (+6) | 588,683 (+87,179) → 584,003 (+91,859) | 119 (+1) → 114 (+6) | 657,962 (+76,443) → 630,298 (+104,107) |
| auction-sunset-open | 113 (−4) → 103 (+6) | 1,015,721 (+3,781) → 971,825 (+47,677) | 128 (−4) → 117 (+7) | 1,086,844 (−4,031) → 1,009,964 (+72,849) |
| lagoon-sunset-open | 121 (−5) → 107 (+9) | 1,075,533 (−30,255) → 1,032,241 (+13,037) | 136 (−4) → 123 (+9) | 1,131,078 (−29,135) → 1,061,262 (+40,681) |
| south-sunset-open | 126 (−7) → 110 (+9) | 1,058,696 (−22,440) → 1,014,928 (+21,328) | 136 (−7) → 120 (+9) | 1,112,805 (−23,988) → 1,040,413 (+48,404) |
| tower-sunset-open | 104 (+1) → 100 (+5) | 580,390 (+91,988) → 577,986 (+94,392) | 119 (+3) → 116 (+6) | 646,253 (+87,480) → 622,349 (+111,384) |
| east-rain-open | 108 (+1) → 103 (+6) | 591,235 (+87,351) → 585,439 (+93,147) | 112 (+2) → 107 (+7) | 604,632 (+85,563) → 605,524 (+84,671) |
| auction-rain-open | 117 (−4) → 106.5 (+6.5) | 1,018,649 (+3,673) → 973,829 (+48,493) | 121 (−4) → 110 (+7) | 1,029,662 (+4,129) → 985,310 (+48,481) |
| lagoon-rain-open | 124 (−5) → 110 (+9) | 1,077,261 (−30,115) → 1,033,033 (+14,113) | 130 (−5) → 116 (+9) | 1,091,692 (−30,979) → 1,046,916 (+13,797) |
| south-rain-open | 129 (−7) → 113 (+9) | 1,060,532 (−22,416) → 1,016,596 (+21,520) | 133 (−7) → 117 (+9) | 1,071,747 (−22,980) → 1,026,571 (+22,196) |
| tower-rain-open | 106 (+2) → 103 (+5) | 583,346 (+91,540) → 581,546 (+93,340) | 111 (+1) → 107 (+5) | 596,071 (+91,336) → 591,887 (+95,520) |
| fade-in | 80 (+2) → 66 (+16) | 355,144 (+7,711) → 353,752 (+9,103) | 88 (+3) → 74 (+17) | 403,409 (+12,221) → 374,425 (+41,205) |
| fade-out | 80 (+3) → 66 (+17) | 355,336 (+7,519) → 353,512 (+9,343) | 88 (+2) → 74 (+16) | 403,409 (+12,353) → 374,425 (+41,337) |

### Forced fallback

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| east | 119 (−14) → 98 (+7) | 575,721 (+91,861) → 575,333 (+92,249) | 127 (−14) → 106 (+7) | 624,972 (+91,573) → 598,184 (+118,361) |
| auction | 151 (−43) → 102 (+6) | 1,040,126 (−19,113) → 996,170 (+24,843) | 158 (−42) → 110 (+6) | 1,089,221 (−19,461) → 1,018,865 (+50,895) |
| lagoon | 181 (−66) → 104.5 (+10.5) | 1,074,596 (−31,939) → 1,029,808 (+12,849) | 191 (−66) → 115 (+10) | 1,124,705 (−33,371) → 1,052,817 (+38,517) |
| south | 183 (−65.5) → 105 (+12.5) | 1,059,002 (−24,627) → 1,014,434 (+19,941) | 189 (−63) → 112 (+14) | 1,106,819 (−24,435) → 1,035,815 (+46,569) |
| tower | 117 (−13) → 98 (+6) | 575,405 (+92,593) → 575,129 (+92,869) | 125 (−13) → 106 (+6) | 624,608 (+92,353) → 597,932 (+119,029) |
| lagoon-sunset-closed | 182.5 (−66.5) → 108.5 (+7.5) | 1,077,232 (−32,055) → 1,033,020 (+12,157) | 193.5 (−65) → 120.5 (+8) | 1,130,685 (−31,175) → 1,060,133 (+39,377) |
| auction-sunset-open | 153 (−44) → 107 (+2) | 1,040,226 (−20,724) → 996,126 (+23,376) | 165 (−41) → 121 (+3) | 1,094,897 (−12,084) → 1,025,153 (+57,660) |
| south-rain-open | 186 (−64) → 112 (+10) | 1,062,974 (−24,858) → 1,018,754 (+19,362) | 191 (−65) → 116 (+10) | 1,073,513 (−24,746) → 1,028,933 (+19,834) |
| fade-in | 146 (−64) → 64 (+18) | 355,160 (+7,695) → 354,108 (+8,747) | 156 (−65) → 72 (+19) | 403,517 (+12,113) → 375,861 (+39,769) |
| fade-out | 146 (−63) → 65 (+18) | 355,160 (+7,695) → 354,108 (+8,747) | 156 (−66) → 73 (+17) | 403,517 (+12,245) → 375,813 (+39,949) |

### Near-island Continue

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| east | 102 (+3) → 97 (+8) | 578,233 (+89,349) → 575,439 (+92,143) | 110 (+3) → 109 (+4) | 625,128 (+91,417) → 602,994 (+113,551) |
| auction | 112 (−4) → 101 (+7) | 1,040,082 (−19,069) → 975,469 (+45,544) | 120 (−4) → 109 (+7) | 1,089,333 (−19,573) → 998,320 (+71,440) |
| lagoon | 117.5 (−2.5) → 101.5 (+13.5) | 1,074,416 (−31,759) → 1,028,604 (+14,053) | 128 (−3) → 111.5 (+13.5) | 1,122,733 (−31,399) → 1,051,613 (+39,721) |
| south | 121 (−3.5) → 104 (+13.5) | 1,059,074 (−24,699) → 1,006,048 (+28,327) | 128 (−2) → 111 (+15) | 1,106,771 (−24,387) → 1,028,317 (+54,067) |
| tower | 101 (+3) → 97 (+7) | 575,405 (+92,593) → 570,438 (+97,560) | 109 (+3) → 105 (+7) | 624,608 (+92,353) → 594,065 (+122,896) |
| lagoon-sunset-closed | 122.5 (−6.5) → 108 (+8) | 1,077,352 (−32,175) → 1,032,204 (+12,973) | 135 (−6.5) → 120 (+8.5) | 1,130,877 (−31,367) → 1,060,109 (+39,401) |
| auction-sunset-open | 116 (−7) → 105 (+4) | 1,040,362 (−20,860) → 975,485 (+44,017) | 126 (−2) → 119 (+5) | 1,094,305 (−11,492) → 1,005,144 (+77,669) |
| south-rain-open | 127.5 (−5.5) → 109 (+13) | 1,062,750 (−24,634) → 1,009,620 (+28,496) | 131 (−5) → 113 (+13) | 1,073,221 (−24,454) → 1,020,711 (+28,056) |
| fade-in | 79 (+3) → 63 (+19) | 355,736 (+7,119) → 354,096 (+8,759) | 87 (+4) → 71 (+20) | 403,685 (+11,945) → 375,813 (+39,817) |
| fade-out | 78 (+5) → 64 (+19) | 355,736 (+7,119) → 354,240 (+8,615) | 86 (+4) → 72 (+18) | 403,685 (+12,077) → 375,765 (+39,997) |

### General +10% exceptions

This table includes every view that exceeded the general ceiling in either run. Positive margins show how far an earlier exception now clears the ceiling.

| Path | Tier and view | Metric | TW1 ceiling | TW19 median (margin) | Combined median (margin) |
| --- | --- | --- | ---: | ---: | ---: |
| default | low tw-lagoon-sunset-closed | calls | 121 | 121.5 (−0.5) | 108 (+13) |
| default | low tw-auction-rain-closed | calls | 116.6 | 117 (−0.4) | 107 (+9.6) |
| default | low tw-lagoon-rain-closed | calls | 124.3 | 124.5 (−0.2) | 110 (+14.3) |
| default | low tw-south-sunset-open | calls | 124.3 | 126 (−1.7) | 110 (+14.3) |
| default | low tw-south-rain-open | calls | 127.6 | 129 (−1.4) | 113 (+14.6) |
| default | high tw-lagoon-sunset-closed | calls | 134.75 | 136 (−1.25) | 120 (+14.75) |
| default | high tw-south-sunset-open | calls | 135.3 | 136 (−0.7) | 120 (+15.3) |
| default | high tw-south-rain-open | calls | 132 | 133 (−1) | 117 (+15) |
| fallback | low tw-east | calls | 108.9 | 119 (−10.1) | 98 (+10.9) |
| fallback | low tw-auction | calls | 112.2 | 151 (−38.8) | 102 (+10.2) |
| fallback | low tw-lagoon | calls | 119.9 | 181 (−61.1) | 104.5 (+15.4) |
| fallback | low tw-south | calls | 122.65 | 183 (−60.35) | 105 (+17.65) |
| fallback | low tw-tower | calls | 107.8 | 117 (−9.2) | 98 (+9.8) |
| fallback | low tw-lagoon-sunset-closed | calls | 121 | 182.5 (−61.5) | 108.5 (+12.5) |
| fallback | low tw-auction-sunset-open | calls | 113.3 | 153 (−39.7) | 107 (+6.3) |
| fallback | low tw-south-rain-open | calls | 127.6 | 186 (−58.4) | 112 (+15.6) |
| fallback | low tw-fade-in | calls | 83.6 | 146 (−62.4) | 64 (+19.6) |
| fallback | low tw-fade-out | calls | 84.7 | 146 (−61.3) | 65 (+19.7) |
| fallback | high tw-east | calls | 117.7 | 127 (−9.3) | 106 (+11.7) |
| fallback | high tw-auction | calls | 121 | 158 (−37) | 110 (+11) |
| fallback | high tw-lagoon | calls | 130.9 | 191 (−60.1) | 115 (+15.9) |
| fallback | high tw-south | calls | 132 | 189 (−57) | 112 (+20) |
| fallback | high tw-tower | calls | 116.6 | 125 (−8.4) | 106 (+10.6) |
| fallback | high tw-lagoon-sunset-closed | calls | 134.75 | 193.5 (−58.75) | 120.5 (+14.25) |
| fallback | high tw-auction-sunset-open | calls | 129.8 | 165 (−35.2) | 121 (+8.8) |
| fallback | high tw-south-rain-open | calls | 132 | 191 (−59) | 116 (+16) |
| fallback | high tw-fade-in | calls | 93.5 | 156 (−62.5) | 72 (+21.5) |
| fallback | high tw-fade-out | calls | 92.4 | 156 (−63.6) | 73 (+19.4) |
| continue | low tw-lagoon-sunset-closed | calls | 121 | 122.5 (−1.5) | 108 (+13) |
| continue | low tw-auction-sunset-open | calls | 113.3 | 116 (−2.7) | 105 (+8.3) |
| continue | high tw-lagoon-sunset-closed | calls | 134.75 | 135 (−0.25) | 120 (+14.75) |

### Tidewell district submissions

Each cell gives TW19 → combined peak and the combined margin. The peak is taken independently for each metric. The combined figure sums the per-group medians for Tidewell detail, wildlife, glow and silhouette.

| Path and district gate | Low | High |
| --- | ---: | ---: |
| default calls ≤10 | 3 → 4 (+6) | 3 → 4 (+6) |
| default triangles ≤160,000 | 23,387 → 25,031 (+134,969) | 23,387 → 25,031 (+134,969) |
| fallback calls ≤10 | 4 → 5 (+5) | 4 → 5 (+5) |
| fallback triangles ≤160,000 | 23,387 → 25,031 (+134,969) | 23,387 → 25,031 (+134,969) |
| continue calls ≤10 | 5 → 4 (+6) | 5 → 4 (+6) |
| continue triangles ≤160,000 | 24,971 → 25,031 (+134,969) | 24,971 → 25,031 (+134,969) |

## Advisory software timings

Median JavaScript time, median frame gap and p95 frame gap in ms, followed by system-wide CPU busy percentage. CPU comes from Windows GetSystemTimes over each camera evaluation including warm-up. With six frames, p95 is the longest sampled gap. SwiftShader gaps include contention from other work on the machine.

| Path and view | Low TW19 → combined | High TW19 → combined |
| --- | ---: | ---: |
| default fade-in | 4.7 / 293.9 / 375.7 @ 100% → 4.2 / 260.6 / 284.9 @ 99.9% | 4.75 / 145.4 / 151.5 @ 91.5% → 4.1 / 121.25 / 133.4 @ 80.3% |
| default fade-out | 4.7 / 421.2 / 436.3 @ 100% → 4.05 / 281.85 / 684.7 @ 99.8% | 4.75 / 142.4 / 254.6 @ 94.9% → 4.3 / 124.25 / 133.3 @ 81.2% |
| default south-rain-open | 5.5 / 951.5 / 1721.3 @ 100% → 5.5 / 818.2 / 872.8 @ 100% | 5.4 / 254.5 / 272.7 @ 95.8% → 4.1 / 224.25 / 230.3 @ 88.6% |
| fallback fade-in | 4 / 218.2 / 296.9 @ 98.3% → 4.55 / 227.3 / 272.8 @ 94.5% | 5.15 / 157.6 / 254.5 @ 90.9% → 4.45 / 154.55 / 763.7 @ 95.5% |
| fallback fade-out | 4.25 / 251.6 / 284.9 @ 98.1% → 3.95 / 203.05 / 260.7 @ 94.4% | 5.2 / 178.7 / 224.2 @ 97.5% → 5.25 / 160.6 / 175.7 @ 97.4% |
| fallback south-rain-open | 5.55 / 703 / 745.4 @ 97.6% → 5.95 / 669.7 / 696.9 @ 95.3% | 5.1 / 269.7 / 812.1 @ 92.2% → 5.5 / 303 / 424.2 @ 97.2% |
| continue fade-in | 4.65 / 290.9 / 309.1 @ 99.9% → 7.25 / 342.4 / 369.7 @ 98.7% | 5.15 / 212.1 / 793.9 @ 98.4% → 4.55 / 142.45 / 224.2 @ 91.1% |
| continue fade-out | 4.4 / 263.6 / 297 @ 99.8% → 4.35 / 290.9 / 339.3 @ 97.4% | 4.9 / 215.2 / 254.5 @ 99.3% → 4.2 / 136.35 / 139.4 @ 90% |
| continue south-rain-open | 54.1 / 787.9 / 842.4 @ 99.9% → 5.45 / 1,072.75 / 1,145.4 @ 99.2% | 5.7 / 433.3 / 466.6 @ 99% → 4.8 / 242.5 / 751.4 @ 91.6% |

## Checks

- All 128 camera samples completed in one serial run. The default route passed 128/128 tight checks and 176/176 general checks. The fallback and Continue routes each passed 40/40 tight checks and 40/40 general checks. Total ceiling comparisons on combined main were 464 passed and 0 failed. The 12 district draw checks also passed.
- All six placement results were empty on each camera page. The camera probe recorded zero page exceptions and two console errors, both on forced fallback.
- The single smoke.py run passed 23/23 with zero failures, including five empty placement checks and zero page errors.

## For the dispatcher

- All three draw routes passed. The open question from this run is whether the two fallback bounding-sphere console errors affect sort order or visuals. The renderer was SwiftShader with the extension masked for the fallback route.
- Memory and standalone startup gates were outside T-109. T-107 owns the memory investigation. There were no missing camera probes, dependency installs or network-dependent checks for the draw measurements.
- The build temporarily wrote dist/index.html and README.md. Both were restored byte for byte from the original worktree snapshots. The build also generated the ignored src/i18n/strings.en.json index, which was removed to restore its original absence. Board and log were untouched. This handoff is the only retained change. No claim expansion or branch operation was needed.
