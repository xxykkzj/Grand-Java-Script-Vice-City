# T-104 · Select the Tidewell mesh at registration

Codex · `agent/codex/T-104-capability-first`

## Changes

- `src/world/districts.js` reads `WEBGL_multi_draw` from the initialized renderer when registering Tidewell. The preload and progressive build receive the same capability.
- `src/world/tidewellWorld.js` uses that capability on its first detail build. Callers that build without a renderer still get the merged body and instanced quay. `attach` still sets the shore bounds. Both mesh paths use the existing geometry, materials, lighting and model placements.

## Measurement method

The baseline is a fresh build of `d6dde17`, before the source edits. TW1 supplies the frozen ceilings and TW19 supplies the routes and startup conditions. Both builds used the installed Chrome with SwiftShader, `?debug&perf`, 960 × 540, DPR 1, adaptive scaling disabled, seed 19, live traffic, four warm-up frames and six sampled frames per view. Each tier and startup path used a fresh page. Sampling waited for the world queue and included post and shadow submissions.

The default `viewperf.py --tidewell --check-tw1` route covers the 12 standard views, five island cameras in each of the six light and bridge states, and both fades. The auxiliary probes reused `viewperf.py`'s camera data, frame sampler and medians for the five noon cameras, Lagoon sunset closed, Auction sunset open, South rain open and both fades. For fallback, the probe masked `WEBGL_multi_draw` before context creation. For Continue, it supplied a schema 7 foot save at (−443, 410), 21:00 in rain, with $43,210 and 72 health. The first baseline Continue attempt stopped at the translated title button before sampling. The corrected probe checked title state and verified the restored save without relying on UI language.

TW1 allows the smaller of 10% rounded down and 6 calls or 48,000 triangles at each island view. The general release comparison uses TW1 +10% for both metrics. The per-change budget uses +10% over the paired checkout baseline. Camera medians can differ slightly with live traffic and simulation pacing.


## Results

- `npm.cmd run build` passed for both builds using the installed dependencies. Generated HTML grew from 3,685,279 to 3,685,286 bytes (+7 B).
- `python tests/smoke.py` passed 23/23, including five empty placement results and zero page errors.
- Chrome 159.0.8154.110 completed 88 default, 20 Continue and 20 forced-fallback camera samples per build, with zero page errors. All six placement results were empty on each of the 12 pages. Both fades sampled a blend of 0.5 on each route and tier.
- On both tiers, Continue loaded the island at the title. The baseline had a merged body and 37 quay instances. The fix produced a single `BatchedMesh` with 236 instances at the same point. Both builds restored the expected cash, health and rain and snapped the player to (−446, 415.196). Wildlife still submitted up to 1,968 triangles on both Continue tiers. The checkout's full island body and quay total 22,775 submitted triangles, 60 above TW19's earlier baseline.

### Island body and quay submissions

Each pair is calls / triangles. Forced fallback still uses the existing merged body and instanced quay, with the extension confirmed absent.

| Route | Tier | Auction | Auction sunset open | Lagoon | South rain open |
| --- | --- | ---: | ---: | ---: | ---: |
| continue | Low | 2 / 22,775 → 1 / 3,178 | 2 / 22,775 → 1 / 3,178 | 2 / 22,775 → 1 / 22,775 | 2 / 22,775 → 1 / 15,145 |
| fallback | Low | 2 / 22,775 → 2 / 22,775 | 2 / 22,775 → 2 / 22,775 | 2 / 22,775 → 2 / 22,775 | 2 / 22,775 → 2 / 22,775 |
| continue | High | 2 / 22,775 → 1 / 3,178 | 2 / 22,775 → 1 / 3,178 | 2 / 22,775 → 1 / 22,775 | 2 / 22,775 → 1 / 15,145 |
| fallback | High | 2 / 22,775 → 2 / 22,775 | 2 / 22,775 → 2 / 22,775 | 2 / 22,775 → 2 / 22,775 | 2 / 22,775 → 2 / 22,775 |

### Frame-wide checks

The summary shows passed / total metrics. Camera tables show calls / triangles and bold any after pair with a TW1 tight miss. The default route also checks the 12 standard views against the general ceilings.

| Route | Tier | TW1 tight before → after | TW1 +10% before → after | T-104 +10% after |
| --- | --- | ---: | ---: | ---: |
| default | Low | 34/64 → 34/64 | 85/88 → 84/88 | 88/88 |
| default | High | 32/64 → 34/64 | 86/88 → 85/88 | 88/88 |
| continue | Low | 8/20 → 9/20 | 18/20 → 18/20 | 20/20 |
| continue | High | 7/20 → 10/20 | 18/20 → 19/20 | 20/20 |
| fallback | Low | 4/20 → 4/20 | 10/20 → 10/20 | 20/20 |
| fallback | High | 4/20 → 4/20 | 10/20 → 10/20 | 20/20 |

### Default

| View | Low before → after | Low ceiling | High before → after | High ceiling |
| --- | ---: | ---: | ---: | ---: |
| east | 101 / 571,959 → 101 / 571,959 | 105 / 667,582 | 109 / 621,210 → 109 / 621,210 | 113 / 716,545 |
| auction | 110 / 1,018,165 → **110 / 1,018,365** | 108 / 1,021,013 | 118 / 1,067,472 → **118 / 1,067,696** | 116 / 1,069,760 |
| lagoon | 118 / 1,070,845 → **118.5 / 1,071,341** | 115 / 1,042,657 | 128.5 / 1,119,946 → **128 / 1,120,686** | 125 / 1,091,334 |
| south | 121 / 1,048,497 → **120.5 / 1,048,122.5** | 117.5 / 1,034,375 | 129 / 1,096,490 → **129 / 1,096,666** | 126 / 1,082,384 |
| tower | 100 / 570,714 → 100 / 570,714 | 104 / 667,998 | 111 / 620,433 → 108 / 619,893 | 112 / 716,961 |
| east-sunset-closed | 104 / 580,611 → 105 / 580,995 | 106 / 669,348 | 119 / 640,434 → 116 / 632,030 | 120 / 723,369 |
| auction-sunset-closed | 113 / 1,018,153 → **114 / 1,018,443** | 111 / 1,021,685 | 124 / 1,072,404 → **124.5 / 1,072,360** | 121 / 1,075,358 |
| lagoon-sunset-closed | 121 / 1,075,537 → **122 / 1,075,633** | 116 / 1,045,177 | 133.5 / 1,129,626 → **137 / 1,129,966** | 128.5 / 1,099,510 |
| south-sunset-closed | 124 / 1,052,949 → **124 / 1,053,089** | 120 / 1,037,792 | 134 / 1,105,898 → **134 / 1,106,158** | 131 / 1,090,553 |
| tower-sunset-closed | 104 / 579,606 → 104.5 / 578,166 | 107 / 671,450 | 120 / 636,545 → 120 / 637,185 | 123 / 733,033 |
| east-rain-closed | 108 / 583,403 → 108 / 583,303 | 110.5 / 675,138 | 112 / 598,660 → 112 / 595,912 | 115.5 / 690,791 |
| auction-rain-closed | 117 / 1,020,985 → **117 / 1,020,669** | 112 / 1,023,293 | 121 / 1,032,582 → **121 / 1,032,614** | 117 / 1,034,786 |
| lagoon-rain-closed | 124 / 1,077,685 → **124 / 1,078,665** | 119 / 1,047,290 | 130 / 1,090,276 → **130 / 1,089,180** | 126 / 1,060,289 |
| south-rain-closed | 127 / 1,054,953 → **127 / 1,055,217** | 122 / 1,039,076 | 131 / 1,065,636 → **131 / 1,065,256** | 126 / 1,049,643 |
| tower-rain-closed | 108 / 580,926 → 106 / 579,966 | 108 / 672,694 | 112 / 594,031 → 112 / 592,187 | 112 / 684,431 |
| east-noon-open | 103 / 581,943 → 104 / 578,607 | 106 / 672,758 | 116 / 644,322 → 116 / 631,638 | 118 / 724,357 |
| auction-noon-open | 112 / 1,016,597 → **112 / 1,015,585** | 109 / 1,019,430 | 124 / 1,071,854 → **124 / 1,072,668** | 121 / 1,077,687 |
| lagoon-noon-open | 118 / 1,073,617 → **118 / 1,071,469** | 115 / 1,043,066 | 129.5 / 1,124,574 → **128 / 1,123,826** | 126 / 1,094,395 |
| south-noon-open | 121 / 1,049,985 → **121 / 1,048,053** | 118 / 1,034,756 | 130 / 1,098,618 → **129 / 1,098,638** | 126 / 1,083,057 |
| tower-noon-open | 100 / 572,850 → 100 / 572,526 | 104 / 669,910 | 113 / 626,221 → 112 / 630,177 | 112 / 719,465 |
| east-sunset-open | 104 / 587,355 → 104 / 581,663 | 106 / 675,862 | 118 / 658,754 → 118 / 648,048 | 120 / 734,405 |
| auction-sunset-open | 113 / 1,016,097 → **113 / 1,015,349** | 109 / 1,019,502 | 127 / 1,089,752 → **127 / 1,081,632** | 124 / 1,082,813 |
| lagoon-sunset-open | 121 / 1,076,925 → **121 / 1,075,501** | 116 / 1,045,278 | 138 / 1,134,770 → **134 / 1,130,610** | 132 / 1,101,943 |
| south-sunset-open | 126 / 1,059,692 → **126 / 1,058,592** | 119 / 1,036,256 | 136 / 1,112,661 → **136 / 1,112,677** | 129 / 1,088,817 |
| tower-sunset-open | 103 / 578,814 → 103 / 580,322 | 105 / 672,378 | 119 / 645,105 → 119 / 643,305 | 122 / 733,733 |
| east-rain-open | 107 / 590,635 → 107 / 587,119 | 109 / 678,586 | 111 / 602,876 → 111 / 601,820 | 114 / 690,195 |
| auction-rain-open | 117 / 1,018,569 → **117 / 1,018,373** | 113 / 1,022,322 | 120 / 1,029,558 → **120 / 1,030,154** | 117 / 1,033,791 |
| lagoon-rain-open | 124 / 1,077,957 → **124 / 1,077,625** | 119 / 1,047,146 | 131 / 1,091,872 → **130 / 1,089,920** | 125 / 1,060,713 |
| south-rain-open | 129 / 1,061,624 → **129 / 1,061,004** | 122 / 1,038,116 | 132 / 1,071,783 → **133 / 1,071,127** | 126 / 1,048,767 |
| tower-rain-open | 106 / 581,698 → 106 / 582,666 | 108 / 674,886 | 110 / 593,827 → 110 / 593,027 | 112 / 687,407 |
| fade-in | 80 / 354,892 → 80 / 355,956 | 82 / 362,855 | 87 / 403,445 → 88 / 402,933 | 91 / 415,630 |
| fade-out | 80 / 354,892 → 80 / 355,740 | 83 / 362,855 | 87 / 403,433 → 88 / 402,933 | 90 / 415,762 |

### Continue

| View | Low before → after | Low ceiling | High before → after | High ceiling |
| --- | ---: | ---: | ---: | ---: |
| east | 102 / 576,069 → 101 / 575,707 | 105 / 667,582 | 114 / 630,572 → 109 / 621,978 | 113 / 716,545 |
| auction | 112 / 1,039,466 → **111 / 1,019,485** | 108 / 1,021,013 | 120 / 1,088,717 → **119 / 1,068,736** | 116 / 1,069,760 |
| lagoon | 117 / 1,073,324 → **115.5 / 1,074,204** | 115 / 1,042,657 | 126.5 / 1,121,697 → **126.5 / 1,123,293** | 125 / 1,091,334 |
| south | 120 / 1,057,806 → **119 / 1,051,492** | 117.5 / 1,034,375 | 129 / 1,105,563 → **128 / 1,099,741** | 126 / 1,082,384 |
| tower | 101 / 575,369 → 100 / 570,918 | 104 / 667,998 | 112 / 625,088 → 108 / 621,597 | 112 / 716,961 |
| lagoon-sunset-closed | 123 / 1,076,240 → **122 / 1,077,460** | 116 / 1,045,177 | 135 / 1,129,657 → **134 / 1,131,237** | 128.5 / 1,099,510 |
| auction-sunset-open | 116 / 1,039,614 → **116 / 1,019,669** | 109 / 1,019,502 | 131 / 1,094,909 → **130 / 1,074,892** | 124 / 1,082,813 |
| south-rain-open | 126 / 1,061,894 → **125 / 1,054,980** | 122 / 1,038,116 | 130 / 1,072,457 → **129 / 1,065,567** | 126 / 1,048,767 |
| fade-in | 78 / 354,708 → 77 / 355,676 | 82 / 362,855 | 86 / 403,029 → 85 / 403,745 | 91 / 415,630 |
| fade-out | 79 / 354,708 → 78 / 355,676 | 83 / 362,855 | 87 / 403,029 → 86 / 403,745 | 90 / 415,762 |

### Fallback

| View | Low before → after | Low ceiling | High before → after | High ceiling |
| --- | ---: | ---: | ---: | ---: |
| east | 119 / 575,781 → **119 / 575,781** | 105 / 667,582 | 127 / 625,032 → **127 / 625,032** | 113 / 716,545 |
| auction | 151 / 1,040,186 → **151 / 1,040,186** | 108 / 1,021,013 | 157 / 1,089,149 → **157 / 1,089,149** | 116 / 1,069,760 |
| lagoon | 180 / 1,074,932 → **180 / 1,074,944** | 115 / 1,042,657 | 190 / 1,124,297 → **188.5 / 1,123,621** | 125 / 1,091,334 |
| south | 182 / 1,058,990 → **183 / 1,059,002** | 117.5 / 1,034,375 | 190 / 1,107,155 → **188 / 1,106,447** | 126 / 1,082,384 |
| tower | 117 / 575,465 → **117 / 575,465** | 104 / 667,998 | 126 / 625,384 → **125 / 624,572** | 112 / 716,961 |
| lagoon-sunset-closed | 183.5 / 1,077,328 → **183.5 / 1,077,436** | 116 / 1,045,177 | 195.5 / 1,131,129 → **191.5 / 1,130,385** | 128.5 / 1,099,510 |
| auction-sunset-open | 153 / 1,040,262 → **152 / 1,040,130** | 109 / 1,019,502 | 165 / 1,095,125 → **165 / 1,094,433** | 124 / 1,082,813 |
| south-rain-open | 189 / 1,063,466 → **190 / 1,063,694** | 122 / 1,038,116 | 193 / 1,073,849 → **191 / 1,073,681** | 126 / 1,048,767 |
| fade-in | 149 / 355,700 → **150 / 355,928** | 82 / 362,855 | 157.5 / 403,793 → **159 / 404,237** | 91 / 415,630 |
| fade-out | 150 / 355,700 → **151 / 355,928** | 83 / 362,855 | 158 / 403,793 → **158 / 404,237** | 90 / 415,762 |

### Software-rendering timings

Median JavaScript, median frame gap and p95 frame gap in ms. These are advisory.

| Route and view | Low before → after | High before → after |
| --- | ---: | ---: |
| default south-rain-open | 5.2 / 769.7 / 793.9 → 5.3 / 1,072.7 / 1,193.9 | 58.2 / 375.7 / 1,163.6 → 5.5 / 257.6 / 266.6 |
| default fade-in | 4.2 / 281.8 / 290.9 → 4.3 / 336.4 / 339.3 | 5 / 166.6 / 715.2 → 4.4 / 139.3 / 139.4 |
| default fade-out | 4.2 / 278.8 / 284.8 → 4.1 / 306.1 / 315.3 | 4.5 / 154.6 / 175.8 → 4.4 / 130.3 / 139.4 |
| continue south-rain-open | 5.3 / 633.3 / 648.4 → 5.7 / 866.6 / 927.3 | 4.9 / 239.4 / 751.5 → 5.5 / 315.1 / 345.4 |
| continue fade-in | 3.9 / 209.1 / 218.2 → 4.4 / 272.8 / 284.8 | 4.1 / 130.3 / 139.4 → 4.7 / 151.5 / 175.8 |
| continue fade-out | 4.2 / 203 / 212.2 → 4.1 / 272.7 / 303 | 4.1 / 127.2 / 145.5 → 4.8 / 145.5 / 181.7 |
| fallback south-rain-open | 6.2 / 1,239.2 / 1,430.3 → 7.4 / 1,084.8 / 1,339.3 | 5.7 / 390.9 / 957.4 → 73 / 527.2 / 1,521.2 |
| fallback fade-in | 57.8 / 454.5 / 521.2 → 4.5 / 399.9 / 436.4 | 5.1 / 200 / 254.6 → 5 / 227.2 / 278.8 |
| fallback fade-out | 4.1 / 421.2 / 751.4 → 202.1 / 427.2 / 824.2 | 5.7 / 163.7 / 218.1 → 61.1 / 215.1 / 630.3 |

All 256 paired call and triangle comparisons stay within the per-change +10% budget.

## For the dispatcher

- The preload fix is verified. The remaining TW1 misses in the tables still block release. TW19's shore ranges and draw counts, fallback fleet and fallback island culling are separate follow-ups. Continue's wildlife still renders within the existing rules.
- The path switch uses the same geometry and materials as a progressive build. Pixel equivalence and physical-device performance remain unverified.
- The requested handoff is the only file changed outside the two source claims. The build temporarily wrote `dist/index.html` and `README.md`. Both were restored byte for byte. Board and log were untouched. Verification used installed local dependencies and Chrome.
