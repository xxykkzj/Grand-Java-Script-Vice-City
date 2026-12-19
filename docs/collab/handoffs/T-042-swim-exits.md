# T-042 Lantern Causeway swim exits
Agent: codex · Branch: agent/codex/T-042-swim-exits · Status: review

## What changed
- The swim current, hard limit and traversal bounds allow 40 m beyond each parapet along the whole link and a 10 m shelf around Lantern Key. Swimmers leaving the corridor beyond the island limit stay at its edge. Boats keep their own shelter.
- Thirty deck ladders serve both sides, including both approaches to each bascule and the arch piers. Three more serve Lantern Key. Geometry shares the solid and neon batches. Climbing uses the pier action and existing translated text, clears the rail and lands at the local deck height.
- Drops clear the deck. Swimmers stay outside its dry apron when the leaves close and no longer hold up the opening sequence from below. The park pod turns along the seaward side and breaks off a bow ride near the deck.
- The T-053 base already has the Lagoon channel and moving arms. The test now drives a boat through that channel and checks the arms on both bridges.

## How to check
- Build with `npm run build` and run `python tests/lanterntest.py`. Drop at (40, 425), wait six seconds, then swim to the gold handholds just beyond a gate. Press E or tap CLIMB. Try the high arch and the shallow shelf too.
- Run jettytest, bridgetest, waterfronttest, smoke, savetest and i18ntest from tests/. Check the five placement queries and compare Low and High in viewperf.py.

## Numbers
- Offline production build 3,222,826 → 3,224,816 bytes (+1,990). The local build suppressed the unrelated README credit rewrite. The first comparison used a local module resolver because esbuild could not list a parent directory. The default resolver built the final and baseline pages.
- Chrome SwiftShader, 640×360, seed 42, 4 warmup and 6 measured frames per view. The render comparison preceded the final water-boundary and dry-land bail checks, which change no geometry. Seven standard views plus Driftwood, arch, Lagoon and Lantern Key. All 44 calls/triangles comparisons passed the +10% limit. Largest increases were +1.37% / +0.69% on Low and +2.33% / +0.74% on High. Placement checks clean on both tiers.

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| street | 75 → 75 | 613722 → 612942 | 108 → 109 | 711258 → 707324 |
| bridge | 107 → 107 | 620689 → 620689 | 121 → 121 | 697958 → 697958 |
| rain | 80 → 80 | 620538 → 619902 | 85 → 85 | 634968 → 634440 |
| quiet | 77 → 77 | 618810 → 617838 | 83 → 83 | 633108 → 632400 |
| key-east | 107 → 107 | 852921 → 851705 | 139 → 139 | 968258 → 967666 |
| crown | 99 → 99 | 833792 → 832576 | 113 → 113 | 908421 → 907829 |
| west-wall | 108 → 108 | 821863 → 821779 | 129 → 132 | 891625 → 892875 |
| drift | 98 → 98 | 675100 → 679728 | 106 → 106 | 722689 → 728049 |
| arch | 115 → 115 | 777977 → 782665 | 123 → 123 | 830390 → 835750 |
| lagoon | 123 → 122.5 | 981808 → 987912 | 135 → 135 | 1031651 → 1038403 |
| lantern | 73 → 74 | 730644 → 734228 | 81 → 82 | 783057 → 786725 |

- lanterntest 54/54. Boat and horn probes now advance traffic during the bridge clock so cars in the warning zone can clear the leaves.
- Water grid (0.5 m along, 1 m across) covered 241,056 wet samples, all sheltered. Furthest straight-line distance to an exit was 139.41 m. The deck scan found zero positions remaining under a solid over-water run.
- The swimmer at Driftwood stayed at (40, 425) for six seconds with zero current. The test swims from there to a pier, approaches the other ladders from the water, checks touch availability, climbs and walks a metre inland at each landing.
- jettytest 25/25, waterfronttest 59/59, smoke 23/23, savetest 29/29 on rerun, i18ntest 2/2 (2391/2391 coverage). No new player text. bridgetest 17/18 at 960×540 and 18/18 at 480×270.

## Not done / risky
- At 960×540 the old-save car test saw 0.4 m, 1.0 m and 0.6 m in three seconds on SwiftShader. Its assertion requires more than 1 m. The smaller viewport passed unchanged assertions. Recheck at normal resolution on the host.
- The first local save run failed the final balance and page-error checks. Both the stock rerun and a separate offline page with a stable origin passed. The baseline also passed. No save code changed.
- The 150 m check measures straight-line distance. The short software render sample gates geometry only. Hardware timing was not measured.

## Questions for the owner / other agents
- None.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-20)

- **Codex's own run** (in its sandbox, before the merge): lanterntest, smoke 23/23, savetest 29/29, i18ntest pass; viewperf 44/44, calls ≤ +2.33 %, tris ≤ +0.74 %; all 241,056 water samples covered, the farthest exit about 139 m away.
- **Merged with main** (T-053 #63 landed with one-liner test lines that this branch had expanded; I took this branch's side in both conflicted files and checked that main has no other lines missing).
- **My spot check after the merge:** lanterntest **54/54**. bridgetest: the known `wait_for_function` timeout, twice, as on main and T-053.
