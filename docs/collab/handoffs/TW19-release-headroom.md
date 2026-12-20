# TW19 · Release headroom

Codex · `agent/codex/TW19-headroom` · `7321089` · 2026-12-21

**Hold release.** The default renderer passes both Tidewell fades but misses the frozen limits at Auction, Lagoon and South on both tiers. Eight call medians also exceed the general 10% ceiling. Without multi-draw, every sampled view exceeds the call ceiling. Near-island Continue preloads the more expensive island mesh even with multi-draw. Desktop title times pass. The floor device remains unverified and the desktop renderer alone crossed 512 MiB during the second return circuit.

| Gate | Low passed | High passed | Worst Low margin | Worst High margin |
|---|---:|---:|---:|---:|
| TW1 calls, default | 14/32 | 14/32 | −7 south sunset and rain open | −7.5 Lagoon sunset closed |
| TW1 triangles, default | 20/32 | 19/32 | −30,739 Lagoon rain closed | −30,979 Lagoon rain open |
| General +10% calls, all 44 | 39/44 | 41/44 | −1.7 south sunset open | −1.25 Lagoon sunset closed |
| General +10% triangles, all 44 | 44/44 | 44/44 | +7,519.9 fade out | +12,221.6 fade in |
| TW1 calls, forced fallback | 0/10 | 0/10 | −66.5 | −66 |
| TW1 triangles, forced fallback | 4/10 | 4/10 | −32,055 | −33,371 |
| TW1 calls, island Continue | 4/10 | 4/10 | −7 | −6.5 |
| TW1 triangles, island Continue | 4/10 | 4/10 | −32,175 | −31,399 |

These checks overlap. The default path passed **67/128** tight metrics and **168/176** general metrics. The two additional paths passed **8/40** and **16/40** tight metrics respectively. All 128 camera samples completed. Across six camera pages the six placement results were empty every time. No page errors were reported.

## What changed since acceptance

[TW12](../../reviews/TW12-tidewell-acceptance.md) measured isolated features and cited [TW13 round 2](TW13-tidewell-perf.md), which passed 128/128. Peak call growth versus TW1 went from 7.89% / 7.14% to 11.50% / 11.02% on Low / High. Peak triangle growth went from 7.00% / 6.07% to 7.88% / 7.80%. Both default fades now have at least two calls left. The lost headroom is in the near views.

| TW13 reference | TW1 | TW13 round 2 | TW19 | TW19 left |
|---|---:|---:|---:|---:|
| Low fade in calls | 76 | 82 | 80 | +2 |
| High tower calls | 106 | 105 | 108 | +4 |
| High auction sunset closed calls | 115 | 113 | 123 | −2 |
| High Lagoon sunset closed calls | 122.5 | 124 | 136 | −7.5 |
| High fade out calls | 84 | 90 | 88 | +2 |
| High auction sunset open triangles | 1,034,813 | 1,045,326 | 1,086,844 | −4,031 |

## Causes and smallest follow-ups

The counts below identify where work is submitted. The historical builds have no matched per-object traces. Exact blame by merge and savings from proposed changes remain unverified. Each negative margin in the detailed tables is the minimum reduction in the corresponding median.

1. **Auction, Lagoon and South calls.** Every light and bridge state at these three eyes exceeds +6. The island's static detail costs two calls throughout the default pass. At noon Auction the two urban shores alone submit 23 + 14, rising to 27 + 13 at South in open rain. [LC10](LC10-life-accept.md) measured six extra calls on both eyes with city life enabled, and [A10](A10-neon-yard.md) documents two additional Key meshes when visible. First tighten bounds on fixed sign and service batches on the two shores and merge compatible trim into its parent. Target five fewer calls at Auction, eight at Lagoon and seven at South. Preserve moving lists. These same views account for all eight general misses listed below.
2. **Lagoon and South triangles.** Closed sunset Lagoon submits 349,974 town, 124,174 park and 53,390 crossing triangles before the Key and traffic. Its local 22,715 triangles alone cannot explain a 30k deficit. At open sunset South those four figures are 349,974, 116,902, 44,150 and 15,085. [TW16](TW16-market-lamps.md) already recorded Low noon Lagoon at 1,065,298 and South at 1,042,254. Start with a tighter visible range on the large town frontage using the existing Halcyon draw-range hook, then cull distant fixed park detail if needed. Save at least 30,979 and 23,988 respectively on the default path. Keep the silhouette and check sightlines.
3. **High Auction sunset open triangles.** The island submits only 3,178. Auxiliary passes rise from 42,321 triangles at closed noon to 59,333 here. Trim at least 4,031 from the sunset shadow casters, first checking bounds on the grouped Halcyon proxies. Rain and clear daytime Auction fit the triangle ceiling on the default renderer.
4. **No multi-draw.** Masking `WEBGL_multi_draw` before context creation returned false on both tiers. The fleet in `vehicles.js` is the only other BatchedMesh. Its main pass takes 17–69 / 17–71 calls across these views versus at most one with the extension. During either fade it alone costs 69 / 71 calls. The island adds one call for the instanced quay. First instance repeated distant vehicle proxies by geometry on the fallback path and group repeated wheels. Preserve individual dents and cockpit hiding. The fade needs 64 / 66 fewer total calls at worst. The fleet alone cannot solve the near views.
5. **Fallback and preloaded island triangles.** `prepareAreas` consumes nearby detail before `districts.attach` sets the extension flag. Both paths draw the full 22,715-triangle body and quay even at Auction, 19,537 more than the default local draw. Continue also showed the wildlife batches, up to 1,968 triangles as in TW12. Pass renderer capability into the Tidewell builder at registration to keep per-part culling on capable devices. On true fallback, partition only the parts outside the Auction sightline or use contiguous draw ranges without adding calls. Apply the common shore reductions above too. Across both paths the worst total requirements are 20,860 at Auction, 33,371 at Lagoon and 24,858 at South. The larger call deficit on Continue at open sunset Auction needs seven fewer calls in all.

## Scope and method

- Only `docs/collab/handoffs/TW19-release-headroom.md` changes. Report cost is 0 calls, 0 triangles on every view and 0 B of game content. Offline `npm.cmd run build` passed using installed dependencies. Tracked HTML on disk 3,690,528 B → measured build 3,684,711 B (−5,817 B). This is the checkout-to-build difference. SHA-256 of the measured build was `ec7df4ff4ae827324f27f8d831d5eb1d87ef632a0c692c77a59cc12476c84c11`.
- Local Chrome 159.0.8154.110, SwiftShader, file URL with `?debug&perf`, 960 × 540, DPR 1, separate Low and High pages, adaptive scaling off for camera samples. Smoke used its own 480 × 270 viewport and passed 23/23 with five empty placement results and zero page errors.
- No new test or standalone viewperf suite. In-memory Python used the existing viewperf camera data, INIT for new games, SAMPLE and summarize, seed 19, four warmup and six measured frames, live traffic. Waited for the world queue. Observed renderer counters around buffer submissions and reset the breakdown at the game's frame reset. Group figures are medians, so sums can differ from the frame median. Counts include post and shadow passes. Software frame timing is advisory.
- [TW1](TW1-tidewell-frame.md) supplies all 44 frozen camera medians. For 32 Tidewell views each tier gets the smaller of floor(10% of that metric) and 6 calls or 48,000 triangles. For all 44 views the separate [COLLAB §5](../../COLLAB.md) comparison uses 1.10 × baseline on each metric. This is the current rule after [R-001](../../archive/reviews/R-001-chatgpt-architecture.md). The earlier waves saved different resources, including navigation workspace and collision work. Their short 480 × 270 captures provide no interchangeable 44-view bank. No credit for those savings offsets an overrun.
- The standard tour precedes the five eyes at noon, sunset and rainy night with Lagoon closed then open. The two fades move from 280 or 200 to 225 scaled metres south of the island. Additional path probes use the five noon eyes, the closed Lagoon sunset, open auction sunset, open south rain and both fades. They compare to the same frozen ceilings as a release stress check. Their shorter sequence and the missing extension or different preload prevent a matched before/after attribution.

## Memory and startup

One serial call to the existing `memtest.tour(..., packed=True)` per tier, seed 42, precise heap flag, fresh page per tier in one browser. Both passed, including first frame completeness on returns, eviction, quality changes and context recovery. The script freezes simulation between visits, skips audio startup and collects garbage at retention checkpoints. These conditions matter for phone comparisons.

The title clock is `debug.bootTimes()` startMs + ms from navigation to the enabled title, with the world still loading. CPU is system-wide busy time from Windows GetSystemTimes (kernel + user less idle), measured from navigation through the corresponding readiness wait. All new timings below include CPU. Full build has no 8 s limit.

| Cold page | Low | High |
|---|---:|---:|
| Title ≤8,000 ms | 4,937.5 ms @ 84.3% CPU | 4,133.3 ms @ 64.8% CPU |
| Title margin | +3,062.5 ms | +3,866.7 ms |
| Full world | 9,964 ms @ 85.5% CPU | 10,543 ms @ 59.2% CPU |

**512 MiB peak tab limit.** The table uses the active Chrome renderer's Windows working set in MiB as a desktop risk indicator. Each cell gives measured / difference to 512. The high-water mark is cumulative from process start. It includes native and shared resident pages and excludes the separate graphics process. The actual device margin is unknown on both tiers.

| Checkpoint | Low current / left | High current / left | Low peak / left | High peak / left |
|---|---:|---:|---:|---:|
| Boot to title | 487.23 / +24.77 | 540.11 / −28.11 | 487.73 / +24.27 | 551.24 / −39.24 |
| After 12 views | 361.97 / +150.03 | 421.71 / +90.29 | 490.47 / +21.53 | 551.24 / −39.24 |
| After first return circuit | 322.02 / +189.98 | 360.54 / +151.46 | 490.47 / +21.53 | 551.24 / −39.24 |
| After second return circuit | 321.52 / +190.48 | 338.50 / +173.50 | 601.04 / −89.04 | 641.73 / −129.73 |

Peak private commit also crossed 512 during lap two at 517.10 / 561.44 MiB. At the title it was 441.71 / 498.69 MiB. The shared software GPU process had working sets of 444.67 / 632.30 at title and 571.47 / 789.88 after lap two. High reused that process after Low's context recovery. Adding those counters would double count shared memory and include unrelated browser costs.

| Separate inventories, MiB | Low | High |
|---|---:|---:|
| Title geometry + textures from `debug.mem()` | 44.10 + 23.24 | 47.72 + 43.67 |
| Tour geometry + textures | 73.92 + 35.36 | 81.23 + 69.21 |
| Each lap end geometry + textures | 38.64 + 18.39 | 42.25 + 38.83 |
| Reported heap at title → tour, before forced GC | 241.91 → 135.45 | 240.94 → 145.76 |

The inventory omits render targets and recovery data and overlaps heap storage. It cannot establish tab headroom. CDP retained bytes below are usedSize plus backingStorageSize after collection, following [T-097](T-097-full-teardown.md).

| Retention check, B | Low | High |
|---|---:|---:|
| Full → lap one → lap two | 127,144,109 → 101,434,549 → 101,664,516 | 136,219,861 → 106,107,444 → 106,376,376 |
| Lap growth ≤450,000 / left | 229,967 / +220,033 | 268,932 / +181,068 |
| Backing growth ≤32,768 / left | 51 / +32,717 | 56 / +32,712 |

The boot risk coincides with cold construction and larger High buffers, including 20.44 MiB more texture inventory. The second peak arose between lap checkpoints before the final quality switch and context loss. Stable end inventories and tiny backing deltas point to temporary allocations. In `districts.js` retirement starts several archive and canvas encodes together. In `staticPack.js` return holds a full decoded buffer while copying its attributes. The process counters cannot isolate the largest allocator. First profile those lifetimes on device. The smallest candidates are deferring one nonessential High texture upload until after title and limiting in-flight archive or decode buffers to one batch at a time. Check hold time before adopting either.

## Continue and timing exceptions

Additional page starts from the camera and Continue checks. Title times are navigation-relative ms @ CPU, with the same 8,000 ms ceiling. Peak is renderer working set to title in MiB / difference to 512, using the same desktop proxy as above.

| Page | Low title | Left | Low peak / left | High title | Left | High peak / left |
|---|---:|---:|---:|---:|---:|---:|
| Default | 5604.2 @ 94.4% | +2395.8 | 493.47 / +18.53 | 4848.3 @ 100% | +3151.7 | 549.32 / −37.32 |
| Fallback | 3696.9 @ 66% | +4303.1 | 488.91 / +23.09 | 5139.8 @ 92.3% | +2860.2 | 556.13 / −44.13 |
| Tidewell save | 3907.6 @ 65.2% | +4092.4 | 509.54 / +2.46 | 6625.6 @ 95.2% | +1374.4 | 570.77 / −58.77 |
| Town save | 5016.7 @ 84.1% | +2983.3 | 494.62 / +17.38 | 4236.3 @ 59.5% | +3763.7 | 550.78 / −38.78 |

Used a local version 7 slot at 21:00 in rain with 43,210 cash and 72 health. Both values and the Continue action were verified. Town (−10, 67) resumed on foot at the saved point with town ready. At (−443, 410) the title had town, Key and Tidewell ready. The save validator moved the player to (−446, 415.196) on both tiers. The extension remained available. The observed mesh was a merged body and 37 quay instances.

**Arrival ≤1,000 ms.** All four starts and three targeted retries reached an input-enabled frame in one animation callback with no readiness hold recorded (0 ms blocked, +1,000 ms left). The more conservative click-to-first-enabled-frame interval includes synchronous start work and waiting for a callback. It does not measure presentation on the display. Each busy overrun alone was retried once after a quieter interval, on a fresh identical slot. No camera passes were repeated.

| Save / tier | First ms @ CPU | Left ms | Quieter ms @ CPU | Left ms |
|---|---:|---:|---:|---:|
| Town Low | 2,070.9 @ 94.6% | −1,070.9 | 482.3 @ 62.1% | +517.7 |
| Town High | 846.7 @ 54.7% | +153.3 | — | — |
| Tidewell Low | 1,163.1 @ 98.7% | −163.1 | 645.6 @ 52.6% | +354.4 |
| Tidewell High | 1,144.6 @ 99.3% | −144.6 | 694.8 @ 34.4% | +305.2 |

The busy misses track contention during startup and software rendering. The loader did not block input. No change to preload distance is justified by these timings. If a phone reproduces this delay, profile the first draw and defer nonessential start work past it. Longest hold during a forced cold district return is still unknown. The memory test checks completeness after that hold with a synthetic simulation clock.

## District checks

These are Tidewell group contributions from the submitted frame, including the far mesh during overlap. For each metric the table takes the largest observed group median independently. The first two inventories were taken immediately after world completion, before approaching the island. Continue already had three fauna meshes at that checkpoint. Geometry counts deduplicate present attribute and instance buffers. They exclude renderer internals.

| Limit | Low value / left | High value / left |
|---|---:|---:|
| Default calls ≤10 | 3 / +7 | 3 / +7 |
| Default triangles ≤160,000 | 23,387 / +136,613 | 23,387 / +136,613 |
| Fallback calls ≤10 | 4 / +6 | 4 / +6 |
| Fallback triangles ≤160,000 | 23,387 / +136,613 | 23,387 / +136,613 |
| Island Continue calls ≤10 | 5 / +5 | 5 / +5 |
| Island Continue triangles ≤160,000 | 24,971 / +135,029 | 24,971 / +135,029 |
| Default geometry B ≤6,000,000 | 2,295,060 / +3,704,940 | 2,295,060 / +3,704,940 |
| Fallback geometry B ≤6,000,000 | 2,297,428 / +3,702,572 | 2,297,428 / +3,702,572 |
| Island Continue geometry B ≤6,000,000 | 2,452,980 / +3,547,020 | 2,452,980 / +3,547,020 |
| Class L geometry B ≤9,000,000, largest | 2,452,980 / +6,547,020 | 2,452,980 / +6,547,020 |
| Light map B ≤250,000 | 86,240 / +163,760 | 86,240 / +163,760 |
| New grid cells ≤0 | 0 / 0 | 0 / 0 |
| Isolated build ≤200 ms | unmeasured | unmeasured |

The lamp map is calculated from `tidewellWorld.js` and the live descriptor's 280 × 154 two-channel allocation. The grid result is structural. The district reuses existing grid kinds and `debug.mem().nav.gridBytes` was zero at all six world checkpoints. No routing stress test was run. Progressive elapsed time includes other frames, so it cannot replace TW12's isolated build measurement.

## Camera measurements

Each pair shows the measured median and ceiling minus median. Negative means over budget. Half calls come from medians of six frames. The first table uses +10%. All subsequent camera tables use TW1's tighter limits and omit the `tw-` prefix. Plain names in those tables mean noon closed. Each fade measured a blend of 0.5 with both detail and the 672-triangle silhouette submitted on both tiers, in all three paths.

### Standard route

| View | Low calls | Left | Low tris | Left | High calls | Left | High tris | Left |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| lagoon | 73.5 | +7.9 | 650571 | +146770.6 | 85.5 | +9.65 | 705432 | +145603.9 |
| driftwood | 58 | +10.2 | 362364 | +351828.6 | 67 | +10 | 410445 | +356319.9 |
| cove | 57 | +10.1 | 435942 | +131847.2 | 72 | +10.5 | 496547 | +137362.1 |
| marsh | 78.5 | +5.1 | 669078 | +60743.4 | 83.5 | +6.15 | 755250 | +69360.6 |
| hill | 64 | +9.7 | 469084 | +141020 | 84 | +12.8 | 586439 | +152676.3 |
| street | 80 | +2.5 | 662940 | +20250.2 | 108 | +11.35 | 758153 | +29030.1 |
| bridge | 109 | +8.7 | 562004 | +135705.1 | 125 | +8.1 | 639878 | +143209.8 |
| rain | 85.5 | +1.4 | 664968 | +20334.2 | 89 | +2.3 | 677487 | +22853.3 |
| quiet | 83 | +0.6 | 662928 | +20130.2 | 87 | +2.1 | 675935 | +22442.9 |
| key-east | 115 | +2.7 | 915309 | +41269.7 | 147 | +5.9 | 1038027 | +48451.8 |
| crown | 107 | +1.9 | 895902 | +39527 | 123 | +1.3 | 972502 | +46561.1 |
| west-wall | 113 | +5.8 | 891302 | +32806.9 | 138 | +10.5 | 965677 | +38018 |

### Default Tidewell

| View | Low calls | Left | Low tris | Left | High calls | Left | High tris | Left |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| east | 101 | +4 | 571899 | +95683 | 109 | +4 | 621150 | +95395 |
| auction | 110 | −2 | 1018305 | +2708 | 118 | −2 | 1067456 | +2304 |
| lagoon | 118 | −3 | 1070541 | −27884 | 128 | −3 | 1119626 | −28292 |
| south | 121 | −3.5 | 1048061 | −13686 | 129 | −3 | 1096622 | −14238 |
| tower | 100 | +4 | 571354 | +96644 | 108 | +4 | 620137 | +96824 |
| east-sunset-closed | 105 | +1 | 579623 | +89725 | 118 | +2 | 634518 | +88851 |
| auction-sunset-closed | 114 | −3 | 1018633 | +3052 | 123 | −2 | 1071932 | +3426 |
| lagoon-sunset-closed | 121.5 | −5.5 | 1075517 | −30340 | 136 | −7.5 | 1129662 | −30152 |
| south-sunset-closed | 124 | −4 | 1052573 | −14781 | 134 | −3 | 1105790 | −15237 |
| tower-sunset-closed | 104 | +3 | 579010 | +92440 | 116 | +7 | 634741 | +98292 |
| east-rain-closed | 108 | +2.5 | 583399 | +91739 | 112 | +3.5 | 595864 | +94927 |
| auction-rain-closed | 117 | −5 | 1021345 | +1948 | 121 | −4 | 1031906 | +2880 |
| lagoon-rain-closed | 124.5 | −5.5 | 1078029 | −30739 | 130 | −4 | 1090560 | −30271 |
| south-rain-closed | 127 | −5 | 1054845 | −15769 | 131 | −5 | 1065392 | −15749 |
| tower-rain-closed | 108 | 0 | 581638 | +91056 | 112 | 0 | 593475 | +90956 |
| east-noon-open | 103 | +3 | 580603 | +92155 | 115 | +3 | 641644 | +82713 |
| auction-noon-open | 113 | −4 | 1016609 | +2821 | 124 | −3 | 1071776 | +5911 |
| lagoon-noon-open | 118.5 | −3.5 | 1072017 | −28951 | 129 | −3 | 1124154 | −29759 |
| south-noon-open | 122 | −4 | 1049369 | −14613 | 130 | −4 | 1098762 | −15705 |
| tower-noon-open | 101 | +3 | 572706 | +97204 | 111.5 | +0.5 | 624175 | +95290 |
| east-sunset-open | 105 | +1 | 588683 | +87179 | 119 | +1 | 657962 | +76443 |
| auction-sunset-open | 113 | −4 | 1015721 | +3781 | 128 | −4 | 1086844 | −4031 |
| lagoon-sunset-open | 121 | −5 | 1075533 | −30255 | 136 | −4 | 1131078 | −29135 |
| south-sunset-open | 126 | −7 | 1058696 | −22440 | 136 | −7 | 1112805 | −23988 |
| tower-sunset-open | 104 | +1 | 580390 | +91988 | 119 | +3 | 646253 | +87480 |
| east-rain-open | 108 | +1 | 591235 | +87351 | 112 | +2 | 604632 | +85563 |
| auction-rain-open | 117 | −4 | 1018649 | +3673 | 121 | −4 | 1029662 | +4129 |
| lagoon-rain-open | 124 | −5 | 1077261 | −30115 | 130 | −5 | 1091692 | −30979 |
| south-rain-open | 129 | −7 | 1060532 | −22416 | 133 | −7 | 1071747 | −22980 |
| tower-rain-open | 106 | +2 | 583346 | +91540 | 111 | +1 | 596071 | +91336 |
| fade-in | 80 | +2 | 355144 | +7711 | 88 | +3 | 403409 | +12221 |
| fade-out | 80 | +3 | 355336 | +7519 | 88 | +2 | 403409 | +12353 |

### General +10% exceptions on the default route

| Tier and view | TW1 calls | RC calls | Left |
|---|---:|---:|---:|
| low lagoon-sunset-closed | 110 | 121.5 | −0.5 |
| low auction-rain-closed | 106 | 117 | −0.4 |
| low lagoon-rain-closed | 113 | 124.5 | −0.2 |
| low south-sunset-open | 113 | 126 | −1.7 |
| low south-rain-open | 116 | 129 | −1.4 |
| high lagoon-sunset-closed | 122.5 | 136 | −1.25 |
| high south-sunset-open | 123 | 136 | −0.7 |
| high south-rain-open | 120 | 133 | −1 |

### Fallback

| View | Low calls | Left | Low tris | Left | High calls | Left | High tris | Left |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| east | 119 | −14 | 575721 | +91861 | 127 | −14 | 624972 | +91573 |
| auction | 151 | −43 | 1040126 | −19113 | 158 | −42 | 1089221 | −19461 |
| lagoon | 181 | −66 | 1074596 | −31939 | 191 | −66 | 1124705 | −33371 |
| south | 183 | −65.5 | 1059002 | −24627 | 189 | −63 | 1106819 | −24435 |
| tower | 117 | −13 | 575405 | +92593 | 125 | −13 | 624608 | +92353 |
| lagoon-sunset-closed | 182.5 | −66.5 | 1077232 | −32055 | 193.5 | −65 | 1130685 | −31175 |
| auction-sunset-open | 153 | −44 | 1040226 | −20724 | 165 | −41 | 1094897 | −12084 |
| south-rain-open | 186 | −64 | 1062974 | −24858 | 191 | −65 | 1073513 | −24746 |
| fade-in | 146 | −64 | 355160 | +7695 | 156 | −65 | 403517 | +12113 |
| fade-out | 146 | −63 | 355160 | +7695 | 156 | −66 | 403517 | +12245 |

Low passed 0/10 general call checks and 10/10 general triangle checks. Tightest general margins were −62.4 calls at fade-in and +7695.9 triangles at fade-in. High passed 0/10 general call checks and 10/10 general triangle checks. Tightest general margins were −63.6 calls at fade-out and +12113.6 triangles at fade-in.

### Tidewell save

| View | Low calls | Left | Low tris | Left | High calls | Left | High tris | Left |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| east | 102 | +3 | 578233 | +89349 | 110 | +3 | 625128 | +91417 |
| auction | 112 | −4 | 1040082 | −19069 | 120 | −4 | 1089333 | −19573 |
| lagoon | 117.5 | −2.5 | 1074416 | −31759 | 128 | −3 | 1122733 | −31399 |
| south | 121 | −3.5 | 1059074 | −24699 | 128 | −2 | 1106771 | −24387 |
| tower | 101 | +3 | 575405 | +92593 | 109 | +3 | 624608 | +92353 |
| lagoon-sunset-closed | 122.5 | −6.5 | 1077352 | −32175 | 135 | −6.5 | 1130877 | −31367 |
| auction-sunset-open | 116 | −7 | 1040362 | −20860 | 126 | −2 | 1094305 | −11492 |
| south-rain-open | 127.5 | −5.5 | 1062750 | −24634 | 131 | −5 | 1073221 | −24454 |
| fade-in | 79 | +3 | 355736 | +7119 | 87 | +4 | 403685 | +11945 |
| fade-out | 78 | +5 | 355736 | +7119 | 86 | +4 | 403685 | +12077 |

Low passed 8/10 general call checks and 10/10 general triangle checks. Tightest general margins were −2.7 calls at auction-sunset-open and +7119.9 triangles at fade-in. High passed 9/10 general call checks and 10/10 general triangle checks. Tightest general margins were −0.25 calls at lagoon-sunset-closed and +11945.6 triangles at fade-in.

### Additional tour endpoints

Renderer MiB / difference to 512, same convention as the memory tour. Different routes change which districts remain attached. The longer default Low tour finished with a smaller inventory than the 12-view pass.

| Route | Low current / left | Low peak / left | High current / left | High peak / left |
|---|---:|---:|---:|---:|
| Default | 238.45 / +273.55 | 493.49 / +18.51 | 462.15 / +49.85 | 549.32 / −37.32 |
| Fallback | 363.59 / +148.41 | 502 / +10.00 | 544.29 / −32.29 | 556.13 / −44.13 |
| Tidewell save | 360.23 / +151.77 | 509.54 / +2.46 | 530.69 / −18.69 | 570.77 / −58.77 |

### Advisory software timings

Median JS / frame gap p50 / p95 in ms @ system CPU over the camera interval including warmup. With six samples p95 is the maximum. The frame gaps reflect SwiftShader and concurrent machine load.

| Path and view | Low | High |
|---|---:|---:|
| Default fade-in | 4.7 / 293.9 / 375.7 @ 100% | 4.75 / 145.4 / 151.5 @ 91.5% |
| Default fade-out | 4.7 / 421.2 / 436.3 @ 100% | 4.75 / 142.4 / 254.6 @ 94.9% |
| Default south-rain-open | 5.5 / 951.5 / 1721.3 @ 100% | 5.4 / 254.5 / 272.7 @ 95.8% |
| Fallback fade-in | 4 / 218.2 / 296.9 @ 98.3% | 5.15 / 157.6 / 254.5 @ 90.9% |
| Fallback fade-out | 4.25 / 251.6 / 284.9 @ 98.1% | 5.2 / 178.7 / 224.2 @ 97.5% |
| Fallback south-rain-open | 5.55 / 703 / 745.4 @ 97.6% | 5.1 / 269.7 / 812.1 @ 92.2% |
| Tidewell save fade-in | 4.65 / 290.9 / 309.1 @ 99.9% | 5.15 / 212.1 / 793.9 @ 98.4% |
| Tidewell save fade-out | 4.4 / 263.6 / 297 @ 99.8% | 4.9 / 215.2 / 254.5 @ 99.3% |
| Tidewell save south-rain-open | 54.1 / 787.9 / 842.4 @ 99.9% | 5.7 / 433.3 / 466.6 @ 99% |

## For the dispatcher

- Split follow-ups into shore draw counts and triangle ranges, fallback fleet submission, renderer capability before preload, and peak-memory profiling. No fixes or new test files in TW19. The specific first changes and remaining deficits are above.
- The physical A15 / 4 GB floor and primary phone were unavailable. Capture peak tab footprint including graphics once, navigation to usable title, and longest readiness block through the controllable frame including cover fade. The desktop data cannot sign off those three gates. The forced fallback is extension masking on SwiftShader. Its original no-extension TW1 baseline is unavailable.
- The open measurement question is which temporary allocator drives the second-circuit peak on device. The 200 ms isolated builder gate also remains open for this revision. No separate model suite was permitted. No installation or network verification was needed for the desktop checks.
- The local tracking ref advanced six commits through `ee83da8` during measurement, including TW17 tower work. This report covers only the assigned checkout at `7321089`. No fetch, integration, branch change, commit, push or publication.
- Only this handoff remains changed. The build temporarily wrote `README.md` and `dist/index.html`. Restored both from filtered HEAD blobs without writing the shared worktree index and verified both original SHA-256 hashes. Temporary local caches were cleared. Board and log untouched.
