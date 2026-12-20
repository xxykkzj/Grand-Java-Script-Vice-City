# T-095 | Shift Row night lighting

## Finding

**TW8 #127 (`a60552a`) introduced the live failure.** TW6 #119 (`5a78354`) had already given the offline builder a third light argument called `glareK`. Its test passed zero. TW8 registered Tidewell in `region.js` and `districts.js`, connecting it to the existing `environment.js` → `main.js` → district lighting call. The third argument there is `cur.glass`, a colour.

At 23:00 the live material had `uTideNight = 0.62` and a colour object in the float uniform `uTideGlare`. Its numeric conversion was NaN. The lamp-pool calculation ran on faces between −0.02 and 3 m, including the ground, street, quay and lower walls. This explains the horizontal cutoff. The ocean sits below that opaque surface at −0.6 m.

* Reproduced with the Chinese locale, GPS set west toward Sawgrass, SUV in drive mode at (−500, 404), clear weather, High and a 2.8 m camera. East, west and south all returned black across both lower sampling regions.
* In the same session, supplying only the scalar environment glare (0) to Tidewell restored all three views. Mean RGB went from (0, 0, 0) to (52, 44, 56), (57, 48, 59) and (40, 31, 48). The district remained visible. Batching, bounds, water, Lagoon and signs were unchanged.
* The local historical build `9c0e780` after #128 reproduced all three black views with the same bad value and an unbatched mesh. Its world, main and loop sources match #127. This predates both TW13 #139 and LC13 #166.

## Changes and checks

* `src/world/tidewellWorld.js` binds the shared numeric `glareU` directly, as the city ground does. Removed the local glare copy and third callback parameter.
* `tests/tidewellmodels.py` passes a glass colour offline and exercises the live game after the Start button appears. Each view requires over 75% of samples beside the SUV to exceed 8 in at least one RGB channel. Reading after draw excludes the HTML overlays.
* Local builds passed. The generated HTML shrank by 54 bytes (3,591,488 → 3,591,434 with the same checkout and build command).
* Against the original game bundle the extended model test passed 71/74, failing exactly the three new views at 0.0%. After the fix it passed 74/74 with 100.0% in each view. Offline detail on both tiers held at 3 calls and 22,715 triangles. Smoke passed 23/23 including all five placement checks.

## Tidewell performance

Chrome 159.0.8154.110, SwiftShader, multi-draw enabled. Ran `tests/viewperf.py` on the 32 Tidewell views in tour order, Low and High, before and after, at 480×270 with seed 19, 2 warmup and 3 measured frames. Both runs passed placement checks. Values below are median draws / triangles, before → after. Frame times on this software renderer are advisory.

All 128 comparisons passed the +10% per-view cap. Maximum increases in calls and triangles were +1.03% and +0.07% on Low, +3.33% and +1.49% on High. No mesh, vertex, pass or draw was added. The short live samples include varying traffic and environment rebuilds.

| Tier | Median JS (ms) | Median of view p50 (ms) | Median of view p95 (ms) |
| --- | ---: | ---: | ---: |
| Low | 5.00 → 5.10 | 296.85 → 318.20 | 330.40 → 393.85 |
| High | 6.05 → 5.85 | 163.60 → 157.60 | 181.85 → 178.80 |

| View | Low | High |
| --- | ---: | ---: |
| tw-east | 98 / 558,891 → 98 / 558,891 | 106 / 608,142 → 106 / 608,142 |
| tw-auction | 111 / 1,012,113 → 111 / 1,011,981 | 119 / 1,061,364 → 119 / 1,061,364 |
| tw-lagoon | 117 / 1,066,188 → 117 / 1,066,296 | 127 / 1,115,809 → 127 / 1,115,249 |
| tw-south | 122 / 1,044,252 → 122 / 1,044,084 | 130 / 1,092,105 → 130 / 1,092,285 |
| tw-tower | 97 / 557,346 → 98 / 557,082 | 106 / 606,513 → 105 / 606,381 |
| tw-east-sunset-closed | 101 / 564,555 → 102 / 564,159 | 112 / 618,438 → 115 / 626,226 |
| tw-auction-sunset-closed | 114 / 1,011,889 → 114 / 1,012,093 | 124 / 1,065,988 → 124 / 1,065,748 |
| tw-lagoon-sunset-closed | 121 / 1,069,376 → 121 / 1,069,352 | 133 / 1,123,557 → 133 / 1,123,141 |
| tw-south-sunset-closed | 125 / 1,046,228 → 125 / 1,046,360 | 135 / 1,098,845 → 135 / 1,099,121 |
| tw-tower-sunset-closed | 101 / 562,686 → 101 / 562,554 | 117 / 620,905 → 117 / 623,517 |
| tw-east-rain-closed | 106 / 567,099 → 106 / 567,263 | 110 / 579,556 → 110 / 582,344 |
| tw-auction-rain-closed | 118 / 1,013,809 → 118 / 1,013,809 | 122 / 1,025,350 → 122 / 1,025,506 |
| tw-lagoon-rain-closed | 124 / 1,071,224 → 124 / 1,071,152 | 130 / 1,083,291 → 130 / 1,082,623 |
| tw-south-rain-closed | 128 / 1,048,028 → 128 / 1,047,956 | 132 / 1,058,171 → 132 / 1,058,327 |
| tw-tower-rain-closed | 104 / 564,738 → 104 / 564,558 | 108 / 577,639 → 108 / 576,899 |
| tw-east-noon-open | 100 / 563,247 → 100 / 561,407 | 111 / 614,710 → 111 / 623,354 |
| tw-auction-noon-open | 112 / 1,010,241 → 112 / 1,010,397 | 120 / 1,059,200 → 124 / 1,062,864 |
| tw-lagoon-noon-open | 118 / 1,066,896 → 118 / 1,066,356 | 128 / 1,115,861 → 128 / 1,114,841 |
| tw-south-noon-open | 122 / 1,043,904 → 122 / 1,042,908 | 130 / 1,091,685 → 130 / 1,090,953 |
| tw-tower-noon-open | 98 / 557,902 → 98 / 557,046 | 110 / 608,797 → 106 / 608,137 |
| tw-east-sunset-open | 102 / 573,851 → 102 / 568,623 | 115 / 632,490 → 115 / 639,918 |
| tw-auction-sunset-open | 113 / 1,008,913 → 113 / 1,008,697 | 127 / 1,064,860 → 127 / 1,069,536 |
| tw-lagoon-sunset-open | 122 / 1,070,473 → 122 / 1,070,053 | 134 / 1,124,138 → 134 / 1,123,454 |
| tw-south-sunset-open | 125 / 1,046,744 → 125 / 1,045,940 | 135 / 1,098,737 → 135 / 1,098,257 |
| tw-tower-sunset-open | 101 / 563,714 → 101 / 563,274 | 118 / 624,321 → 117 / 626,601 |
| tw-east-rain-open | 105 / 575,847 → 105 / 574,183 | 119 / 632,954 → 118 / 642,410 |
| tw-auction-rain-open | 116 / 1,010,437 → 116 / 1,010,617 | 121 / 1,022,202 → 121 / 1,022,518 |
| tw-lagoon-rain-open | 125 / 1,072,093 → 125 / 1,072,069 | 131 / 1,083,824 → 131 / 1,083,736 |
| tw-south-rain-open | 129 / 1,049,469 → 129 / 1,049,145 | 133 / 1,059,612 → 133 / 1,058,736 |
| tw-tower-rain-open | 104 / 565,422 → 104 / 565,826 | 109 / 577,499 → 109 / 577,863 |
| tw-fade-in | 80 / 356,508 → 80 / 356,076 | 89 / 404,589 → 89 / 404,121 |
| tw-fade-out | 81 / 356,508 → 81 / 356,076 | 89 / 404,589 → 89 / 404,253 |

## For the dispatcher

* No outstanding code or test failures. Build outputs in `dist/index.html` and `README.md` were restored. No board or log edits.
* Local cleanup approval failed. Exclude the untracked `.t095/` directory from staging. It contains the two performance reports, build cache and logs created for this task. The owner's screenshot directory was already untracked.
* The brief's suspected culling change came later. The old offline test bypassed the live glass-colour argument. The initial diagnostic also exposed a startup race, since the hidden Start button can already be enabled before its listener is installed. The regression waits for it to be visible.
* The screenshot does not give an exact pose or clock time. These are fixed driving-height views with the SUV stationary. The checks cover local software rendering, not device frame times. No open questions.
