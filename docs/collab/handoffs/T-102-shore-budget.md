# T-102 Tidewell shore budget

Codex · `agent/codex/T-102-shore-budget` · d6dde17 · 2026-12-21 · review

**All 36 target camera states fit.** The 72 near-view metrics improved from 11 passing to 72. Minimum call headroom is 5 on Low and 6 on High, both at Auction in rain with the bridge closed. Minimum triangle headroom is 12,005 on Low and 14,993 on High. High Auction at sunset with Lagoon open went from 1,085,952 to 1,018,368 triangles against 1,082,813 allowed.

## What changed

Recorded these three additional source files here before editing them. A per-submission trace of the High sunset views with Lagoon open located the work outside the four suggested files.

- `src/game/places.js` skips ordinary venue and service pillars farther than 200 m from the camera. The existing shader discards every fragment past 170 m. The extra 30 m covers the ring, height and camera motion after the game tick. Door prompts and entry still use player distance. The rotating shop signs, illuminated shop fronts and yard stay intact.
- `src/world/city.js` reuses the street trees' 20 m fade for the town's flowers and grasses, ending at 280 m Low and 300 m High with the existing view-distance multiplier. The bed surrounds remain in the town mesh. The plant batch skips submission when even the closest instance is beyond the fade and 5 m movement guard. Its count is restored after each camera pass. The instance list is captured before Key adds its planters.
- `src/world/loose.js` updates each street prop's bounding sphere with the same transform as its vertices. Only the shadow pass trims the contiguous vertex range from both ends against the light camera. The main pass keeps all props. The range may still include off-screen props between two casters.
- `docs/collab/handoffs/T-102-img/contact.png` contains the six hardware captures. This handoff records the measurements.

## Where the savings came from

I checked the grouped Halcyon shadow bounds first. The joined span follows the deck around z = 44–62 m. Its conservative box includes the approaches, but the submitted shadow list at Auction contained no joined bank or span proxy. The merged loose prop batch bypasses frustum culling and was submitting all 26,400 triangles to the sun. In the matched hardware trace its shadow range went to zero and its colour pass stayed at 26,400. This exceeds the requested 4,031 reduction in casters alone. The zero-length shadow draw still counts as a call.

The town submitted 224 plant instances × 192 triangles each. Removing that distant batch saves 43,008 triangles without changing building frontage, the park, crossing or skyline. The three hardware traces below show individual rendered frames, separate from the software medians.

| High sunset open | 112-triangle marker draws | Plant triangles | Loose shadow triangles | Total calls |
|---|---:|---:|---:|---:|
| Auction | 9 → 0 | 43,008 → 0 | 26,400 → 0 | 128 → 118 |
| Lagoon | 14 → 1 | 43,008 → 0 | 26,400 → 0 | 133 → 119 |
| South | 16 → 1 | 43,008 → 0 | 26,400 → 0 | 134 → 118 |

[Contact sheet](T-102-img/contact.png) · Chrome on the local GeForce RTX 3060 via D3D11, High, 960 × 540 per tile, 19:00, Lagoon open. The ice counter, shoreline, water tower and skyline remain visible. No obvious missing structure or new clipping in these pairs. The HUD refreshes asynchronously and can still show a previous shot or the measuring message. Live traffic, people and water can move between shots.

## Checks

- Local `npm.cmd run build` succeeded before and after. The source builds measured 3,685,279 → 3,686,038 B (+759 B). Original tracked HTML was 3,691,096 B. Restored it and README byte for byte.
- [TW19 method](TW19-release-headroom.md) on this checkout, including the newer tower rails. Used the existing `viewperf.measure` for the unmodified baseline. Ran `python tests/viewperf.py --tidewell --check-tw1 --baseline .tw102/before.json --out .tw102/after.json` once for the revised build. This one tour supplies both viewperf and TW19 results. Local Chrome 159.0.8154.110, SwiftShader, multi-draw enabled, file URL with `?debug&perf`, fresh page per tier, DPR 1 at 960 × 540, adaptive off, seed 19. Waited for the world queue. Standard 12 shots first, then the five Tidewell eyes across noon, sunset and rainy night with Lagoon closed then open, then both fades. Live traffic, four warm-up frames and six measured frames per camera, medians including post and shadows.
- TW1 tight metrics went from 66/128 to 128/128. High tower noon open also missed calls locally before the change. All 176/176 local +10% comparisons and 176/176 general TW1 +10% comparisons passed. Maximum per-view call growth was 0% on both tiers. Peak local triangle growth was 1.18% or less on Low and 0.11% or less on High. Six placement results were empty on each page. No page errors. `python tests/smoke.py` passed 23/23 after the tour, including all five placement checks. No repeat runs.
- Advisory medians across the 18 near states per tier, in ms (JS / frame gap p50 / frame gap p95). Low 5.53 / 865.07 / 1,066.60 → 5.23 / 692.42 / 839.30. High 5.50 / 306.05 / 351.55 → 5.88 / 298.45 / 321.20. Software timing varies with system load.

## Camera results

Local before → after. Left is the ceiling minus the new median. For the 32 Tidewell shots the [TW1](TW1-tidewell-frame.md) allowance is the smaller of floor(10% of baseline) and 6 calls or 48,000 triangles. Standard shots use 110% of TW1. Unsuffixed Tidewell eyes are noon closed.

### Near views

| Camera | Low calls | Left | Low triangles | Left | High calls | Left | High triangles | Left |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| tw-auction | 110 → 100 | +8 | 1,018,533 → 974,157 | +46,856 | 118 → 108 | +8 | 1,067,240 → 996,776 | +72,984 |
| tw-lagoon | 118 → 104 | +11 | 1,070,865 → 1,026,149 | +16,508 | 128 → 114.5 | +10.5 | 1,120,410 → 1,049,466 | +41,868 |
| tw-south | 121 → 105 | +12.5 | 1,048,673 → 1,003,649 | +30,726 | 129 → 112.5 | +13.5 | 1,096,330 → 1,025,223.5 | +57,160.5 |
| tw-auction-sunset-closed | 114 → 103 | +8 | 1,018,701 → 973,185 | +48,500 | 127 → 113 | +8 | 1,072,592 → 1,001,640 | +73,718 |
| tw-lagoon-sunset-closed | 121 → 107 | +9 | 1,075,101 → 1,030,727 | +14,450 | 137 → 119 | +9.5 | 1,130,606 → 1,058,278 | +41,232 |
| tw-south-sunset-closed | 124 → 108 | +12 | 1,052,897 → 1,008,065 | +29,727 | 134 → 118 | +13 | 1,105,366 → 1,034,558 | +55,995 |
| tw-auction-rain-closed | 117 → 107 | +5 | 1,020,705 → 976,293 | +47,000 | 121 → 111 | +6 | 1,031,762 → 988,314 | +46,472 |
| tw-lagoon-rain-closed | 124 → 111.5 | +7.5 | 1,078,217 → 1,033,761 | +13,529 | 130.5 → 116 | +10 | 1,089,840 → 1,044,984 | +15,305 |
| tw-south-rain-closed | 127 → 111 | +11 | 1,054,997 → 1,010,513 | +28,563 | 131 → 115 | +11 | 1,065,044 → 1,020,584 | +29,059 |
| tw-auction-noon-open | 112 → 102 | +7 | 1,016,997 → 972,725 | +46,705 | 124 → 114 | +7 | 1,069,428 → 1,004,416 | +73,271 |
| tw-lagoon-noon-open | 120 → 105 | +10 | 1,074,229 → 1,031,001 | +12,065 | 130 → 114 | +12 | 1,121,018 → 1,051,582 | +42,813 |
| tw-south-noon-open | 121 → 105 | +13 | 1,050,293 → 1,006,789 | +27,967 | 130 → 113 | +13 | 1,096,966 → 1,027,538 | +55,519 |
| tw-auction-sunset-open | 113 → 103 | +6 | 1,016,277 → 972,309 | +47,193 | 128 → 117 | +7 | 1,085,952 → 1,018,368 | +64,445 |
| tw-lagoon-sunset-open | 121 → 107 | +9 | 1,076,565 → 1,033,273 | +12,005 | 133 → 119 | +13 | 1,128,670 → 1,058,770 | +43,173 |
| tw-south-sunset-open | 126 → 110 | +9 | 1,059,536 → 1,016,560 | +19,696 | 136 → 120 | +9 | 1,111,693 → 1,040,501 | +48,316 |
| tw-auction-rain-open | 117 → 106 | +7 | 1,018,665 → 974,049 | +48,273 | 120 → 110 | +7 | 1,029,686 → 985,562 | +48,229 |
| tw-lagoon-rain-open | 124 → 110.5 | +8.5 | 1,078,149 → 1,034,273 | +12,873 | 130.5 → 116.5 | +8.5 | 1,088,472 → 1,045,720 | +14,993 |
| tw-south-rain-open | 129 → 113 | +9 | 1,061,516 → 1,017,156 | +20,960 | 133 → 117 | +9 | 1,071,139 → 1,026,167 | +22,600 |

### Remaining cameras

| Camera | Low calls | Left | Low triangles | Left | High calls | Left | High triangles | Left |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| lagoon | 73.5 → 73.5 | +7.9 | 650,571 → 650,571 | +146,770.6 | 85 → 85 | +10.15 | 705,432 → 679,032 | +172,003.9 |
| driftwood | 59 → 59 | +9.2 | 362,364 → 362,364 | +351,828.6 | 66 → 66 | +11 | 410,445 → 384,045 | +382,719.9 |
| cove | 57 → 57 | +10.1 | 435,942 → 435,942 | +131,847.2 | 72 → 72 | +10.5 | 496,547 → 470,147 | +163,762.1 |
| marsh | 78.5 → 78 | +5.6 | 669,078 → 669,078 | +60,743.4 | 83.5 → 83 | +6.65 | 755,250 → 755,250 | +69,360.6 |
| hill | 65 → 64 | +9.7 | 469,776 → 469,516 | +140,588 | 83 → 83 | +13.8 | 586,283 → 560,039 | +179,076.3 |
| street | 80 → 79 | +3.5 | 662,916 → 662,624 | +20,566.2 | 108 → 107 | +12.35 | 758,621 → 747,469 | +39,714.1 |
| bridge | 109 → 104 | +13.7 | 562,004 → 561,444 | +136,265.1 | 125 → 120 | +13.1 | 639,878 → 612,918 | +170,169.8 |
| rain | 85 → 84 | +2.9 | 664,656 → 664,568 | +20,734.2 | 89 → 88 | +3.3 | 678,283 → 677,723 | +22,617.3 |
| quiet | 82 → 82 | +1.6 | 662,280 → 662,756 | +20,302.2 | 87 → 86 | +3.1 | 676,331 → 675,527 | +22,850.9 |
| key-east | 114 → 102 | +15.7 | 914,881 → 913,985 | +42,593.7 | 147 → 134 | +18.9 | 1,038,251 → 1,009,839 | +76,639.8 |
| crown | 106 → 95 | +13.9 | 895,474 → 894,870 | +40,559 | 123 → 111 | +13.3 | 972,374 → 944,442 | +74,621.1 |
| west-wall | 112 → 107 | +11.8 | 890,114 → 889,822 | +34,286.9 | 138 → 132 | +16.5 | 965,197 → 937,589 | +66,106 |
| tw-east | 101 → 97 | +8 | 571,959 → 571,511 | +96,071 | 109 → 105 | +8 | 621,210 → 594,362 | +122,183 |
| tw-tower | 100 → 97 | +7 | 570,354 → 570,558 | +97,440 | 108 → 105 | +7 | 619,833 → 593,277 | +123,684 |
| tw-east-sunset-closed | 104.5 → 100 | +6 | 577,695 → 577,595 | +91,753 | 119 → 114 | +6 | 637,222 → 617,650 | +105,719 |
| tw-tower-sunset-closed | 104 → 101 | +6 | 578,106 → 578,966 | +92,484 | 120 → 117 | +6 | 638,609 → 611,657 | +121,376 |
| tw-east-rain-closed | 108 → 104 | +6.5 | 582,207 → 588,159 | +86,979 | 112 → 108 | +7.5 | 597,696 → 595,328 | +95,463 |
| tw-tower-rain-closed | 108 → 105 | +3 | 580,218 → 580,494 | +92,200 | 111 → 107 | +5 | 592,817 → 592,859 | +91,572 |
| tw-east-noon-open | 103 → 100 | +6 | 577,823 → 584,595 | +88,163 | 116 → 111.5 | +6.5 | 632,718 → 610,690 | +113,667 |
| tw-tower-noon-open | 100 → 97.5 | +6.5 | 572,886 → 572,010 | +97,900 | 114 → 110 | +2 | 629,643 → 603,365 | +116,100 |
| tw-east-sunset-open | 104 → 100 | +6 | 584,155 → 587,515 | +88,347 | 119 → 114 | +6 | 646,298 → 628,770 | +105,635 |
| tw-tower-sunset-open | 103 → 100 | +5 | 579,386 → 578,690 | +93,688 | 119 → 116 | +6 | 648,275 → 620,405 | +113,328 |
| tw-east-rain-open | 107 → 103 | +6 | 588,191 → 588,727 | +89,859 | 111 → 107 | +7 | 602,712 → 603,332 | +86,863 |
| tw-tower-rain-open | 106 → 103 | +5 | 581,214 → 580,622 | +94,264 | 110 → 107 | +5 | 597,331 → 596,355 | +91,052 |
| tw-fade-in | 80 → 65 | +17 | 355,176 → 354,096 | +8,759 | 87 → 74 | +17 | 402,853 → 374,461 | +41,169 |
| tw-fade-out | 80 → 65 | +18 | 354,870 → 354,096 | +8,759 | 87 → 74 | +16 | 402,853 → 374,305 | +41,457 |

## Review

Open for dispatcher review.

## For the dispatcher

- All three assigned default-path items passed. The actual call sources required `src/game/places.js`, `src/world/city.js` and `src/world/loose.js`, listed here before source changes. The four initial candidates needed no edits. No changes to board, log, tracked build or README remain.
- The historical TW19 numbers and the new local baseline differ slightly with live traffic and revision. The camera table uses paired local builds. The shadow reduction is isolated in the GPU trace. The six pictures cover the requested sunset views only. They do not establish appearance along every approach or on phones.
- No open question for these three items. Forced fallback, Continue preload and memory remain separate release checks. No dependencies installed, network verification, delegation, commit or publication.
