# T-103 · Vehicle fleet on the fallback renderer

## Change

`src/vehicles/vehicles.js` packs visible vehicle geometry into a single main-pass draw when Chrome reports no `WEBGL_multi_draw`. The existing batch supplies the models, poses, paint, char, dents and LOD selection. Hero bodies and wheels use the same path, including the visibility flags for the first-person cockpit. The existing batch still supplies shadows. On devices with the extension the ordinary batch continues to render the fleet.

## Method

Chrome 159, SwiftShader, 960 × 540, DPR 1, seed 19, four warm-up frames and six measured frames per view with live traffic. Each tier starts a fresh game and waits for the world queue. The default route uses the 12 standard viewperf cameras and 32 Tidewell views. The fallback route uses TW19's 10 probes in order with the extension masked before WebGL context creation. Both runs use the viewperf camera definitions, initialization, sampling and median functions. TW1 supplies the ceilings. [TW19 method](TW19-release-headroom.md) · [TW1 reference](TW1-tidewell-frame.md).

## Forced fallback

The call gate improves from 0/10 to 4/10 on Low and from 0/10 to 3/10 on High. The triangle gate stays at 4/10 on both tiers. Both fades clear both tight limits. Auction, Lagoon and South still exceed the tight call and triangle limits, and High Tower is one call over. The separate TW1 +10% gate passes 17/20 metrics on Low and 20/20 on High.

Against the matched worktree build, every fallback median saves at least 13.67% of Low calls or 13.38% of High calls. The largest triangle increases are 0.027% on Low and 0.029% on High. All 40 matched metrics pass the per-change +10% budget.

Each cell shows the measured `before → after / TW1 ceiling`. These are whole-frame medians. The before column comes from rebuilding this worktree before the change. Live traffic accounts for some variation between runs.

| View | Low calls | Low triangles | High calls | High triangles |
|---|---:|---:|---:|---:|
| East | 119 → 102 / 105 | 575,781 → 575,781 / 667,582 | 127 → 110 / 113 | 625,032 → 625,032 / 716,545 |
| Auction | 151 → 112 / 108 | 1,040,186 → 1,040,186 / 1,021,013 | 157 → 120 / 116 | 1,089,149 → 1,089,461 / 1,069,760 |
| Lagoon | 179.5 → 118.5 / 115 | 1,074,424 → 1,074,152 / 1,042,657 | 190.5 → 128.5 / 125 | 1,123,761 → 1,122,793 / 1,091,334 |
| South | 182 → 120 / 117.5 | 1,058,798 → 1,059,062 / 1,034,375 | 190 → 129 / 126 | 1,107,107 → 1,106,879 / 1,082,384 |
| Tower | 117 → 101 / 104 | 575,417 → 575,465 / 667,998 | 131 → 113 / 112 | 627,800 → 625,876 / 716,961 |
| Lagoon sunset, closed | 182.5 → 122.5 / 116 | 1,077,244 → 1,077,436 / 1,045,177 | 195.5 → 134.5 / 128.5 | 1,131,285 → 1,130,973 / 1,099,510 |
| Auction sunset, open | 154 → 117 / 109 | 1,040,418 → 1,040,274 / 1,019,502 | 171 → 127 / 124 | 1,098,769 → 1,094,505 / 1,082,813 |
| South rain, open | 190 → 128.5 / 122 | 1,063,622 → 1,063,718 / 1,038,116 | 192 → 132 / 126 | 1,073,861 → 1,073,549 / 1,048,767 |
| Fade in | 150 → 79 / 82 | 355,856 → 355,952 / 362,855 | 157 → 86 / 91 | 403,757 → 403,841 / 415,630 |
| Fade out | 151 → 78 / 83 | 355,856 → 355,952 / 362,855 | 156 → 86.5 / 90 | 403,757 → 403,841 / 415,762 |

## Default with multi-draw

All 176 matched viewperf checks pass the per-change +10% budget. The largest call and triangle increases are 1.72% and 0.80% on Low, and 1.87% and 2.36% on High. The separate cumulative TW1 +10% gate passes 84/88 on Low and 85/88 on High, the same as before.

The tight TW1 gate passes 34/64 on Low and 32/64 on High. High Auction at open sunset crosses the triangle ceiling in this matched run. TW19 also recorded a miss there. The extension path uses the original batch and the observed counts include live scene variation. Rows below include every camera with a tight miss before or after.

| View | Low calls | Low triangles | High calls | High triangles |
|---|---:|---:|---:|---:|
| auction | 110 → 110 / 108 | 1,018,229 → 1,018,749 / 1,021,013 | 118 → 118 / 116 | 1,067,828 → 1,067,352 / 1,069,760 |
| lagoon | 118.5 → 118.5 / 115 | 1,070,881 → 1,071,621 / 1,042,657 | 128 → 128 / 125 | 1,120,130 → 1,120,706 / 1,091,334 |
| south | 121 → 121 / 117.5 | 1,048,357 → 1,049,013 / 1,034,375 | 129 → 129 / 126 | 1,097,018 → 1,096,794 / 1,082,384 |
| auction-sunset-closed | 113 → 113 / 111 | 1,017,353 → 1,018,693 / 1,021,685 | 127 → 123 / 121 | 1,073,900 → 1,072,132 / 1,075,358 |
| lagoon-sunset-closed | 121 → 121.5 / 116 | 1,075,265 → 1,076,109 / 1,045,177 | 133.5 → 136 / 128.5 | 1,129,578 → 1,130,558 / 1,099,510 |
| south-sunset-closed | 124 → 124 / 120 | 1,052,965 → 1,053,621 / 1,037,792 | 134 → 134 / 131 | 1,105,526 → 1,105,602 / 1,090,553 |
| auction-rain-closed | 117 → 117 / 112 | 1,019,885 → 1,021,741 / 1,023,293 | 121 → 121 / 117 | 1,032,522 → 1,032,190 / 1,034,786 |
| lagoon-rain-closed | 124 → 124 / 119 | 1,077,561 → 1,078,819 / 1,047,290 | 130 → 130 / 126 | 1,089,332 → 1,090,668 / 1,060,289 |
| south-rain-closed | 127 → 127 / 122 | 1,054,985 → 1,055,397 / 1,039,076 | 131 → 131 / 126 | 1,065,324 → 1,064,988 / 1,049,643 |
| auction-noon-open | 112 → 112 / 109 | 1,016,809 → 1,015,945 / 1,019,430 | 125 → 125 / 121 | 1,068,340 → 1,071,908 / 1,077,687 |
| lagoon-noon-open | 119 → 118 / 115 | 1,074,117 → 1,071,237 / 1,043,066 | 130.5 → 128 / 126 | 1,120,558 → 1,124,074 / 1,094,395 |
| south-noon-open | 121 → 121 / 118 | 1,050,525 → 1,047,769 / 1,034,756 | 130 → 130 / 126 | 1,096,438 → 1,099,014 / 1,083,057 |
| tower-noon-open | 100 → 100 / 104 | 574,110 → 572,686 / 669,910 | 113 → 113.5 / 112 | 625,081 → 627,145 / 719,465 |
| auction-sunset-open | 113 → 113 / 109 | 1,016,201 → 1,015,853 / 1,019,502 | 127 → 127 / 124 | 1,079,912 → 1,085,232 / 1,082,813 |
| lagoon-sunset-open | 121 → 121 / 116 | 1,076,013 → 1,074,813 / 1,045,278 | 136.5 → 133 / 132 | 1,129,794 → 1,129,878 / 1,101,943 |
| south-sunset-open | 126 → 126 / 119 | 1,058,624 → 1,057,768 / 1,036,256 | 136 → 136 / 129 | 1,111,249 → 1,112,637 / 1,088,817 |
| auction-rain-open | 117 → 117 / 113 | 1,017,977 → 1,018,845 / 1,022,322 | 121 → 120 / 117 | 1,030,298 → 1,029,218 / 1,033,791 |
| lagoon-rain-open | 124.5 → 124 / 119 | 1,076,713 → 1,077,737 / 1,047,146 | 130 → 130.5 / 125 | 1,089,504 → 1,090,256 / 1,060,713 |
| south-rain-open | 129 → 129 / 122 | 1,059,508 → 1,060,792 / 1,038,116 | 133 → 133 / 126 | 1,071,459 → 1,071,551 / 1,048,767 |

## Build and regression checks

`npm.cmd run build` succeeded offline. The matched HTML grows from 3,685,279 B to 3,689,183 B, an increase of 3,904 B. The first forced-fallback run revealed a Lambert vertex-colour type mismatch. The confirming run passed shader compilation on both tiers and completed all 108 camera samples across the two routes. All six placement checks returned empty on every measuring page and there were zero page errors.

`python tests/smoke.py` passed 23/23, including the five placement checks and zero page errors.

The four contact-sheet tiles use the local NVIDIA GeForce RTX 3060 through ANGLE D3D11 at 960 × 540 on Low. Chrome reported the extension enabled in the first row and masked in the second row. [Contact sheet](T-103-img/contact.png).

## For the dispatcher

- The fleet main pass is one draw in fallback when vehicles are visible. The tight whole-frame release gate still has 25 misses across the 40 fallback checks. The largest remaining call deficit is eight at Low Auction in open sunset. The largest triangle deficit is 32,259 at Low Lagoon in closed sunset. High Tower also needs one fewer call. The existing shadow pass stays in place.
- The handoff and contact sheet accompany the one source file. The build temporarily rewrote `dist/index.html` and `README.md`. Both were restored to their original bytes.
- No dependency installation or network verification was needed. Hardware capture verifies the two visual paths on this PC. The frame counters in the tables come from SwiftShader.
