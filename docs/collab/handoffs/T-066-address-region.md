# T-066 · Phase 1 address zones

Codex · `agent/codex/T-066-address-region` · ready for review

## Changes

- `src/world/addressZones.js` resolves D-008 §3 from the atlas and the existing terrain and link predicates. It preserves crossing precedence, extends the K9/K10 split, names S9, splits bare headland at z 6, and distinguishes the islet halves and four named spans. It uses the full station values from the link data with a 1e-9 m allowance for roundoff at the excluded 40 m endpoints.
- `src/world/region.js` imports `zoneFor` and binds one function per descriptor. The live district handles and display still use their existing predicates.
- `tests/addressbounds.mjs` queries all descriptors for each of the 50 phase 1 anchors, then checks cuts, aprons, station limits, shore overlaps and water. It does not assume that the registry ends after five entries.
- `docs/collab/handoffs/T-066-address-region.md` records the interface and local results.

## Using the resolver

`REGION[i].zone(x, z, surface)` returns the winning neighbourhood ID for that entry or null. For one lookup, import `resolveAddress` from `addressZones.js`. It returns `{ region, district, neighbourhood, name, aliasZh }` with the region key, builder key and neighbourhood ID. Open Water has null district and neighbourhood. Its region is Crown from z −150 through 300 inclusive, Sound north of that band and Outer south of it.

Omitting surface keeps the current x/z order with the four refinements. Use `'deck'` for the crossing, `'land'` for the shore at an overlap and `'water'` to skip decks and retain the protected Sawgrass mask. The caller supplies support. Queries do not inspect a mesh or a moving leaf. The two regional labels sit over open water. In particular, the Reeds anchor at (−715, 425) resolves to Outer water.

## Local verification

I used the existing dependencies and the specified Chrome with SwiftShader. All numbers below are from this worktree.

- `npm run build` passed before and after. Fresh HTML grew from 3,302,639 to 3,304,139 bytes (+1,500).
- `node --test tests/addressdata.mjs tests/addressbounds.mjs` passed 8/8 and 8/8.
- `python -B tests/regiontest.py` passed 34/34. `python -B tests/smoke.py` passed 23/23. Both reported zero page errors and smoke found all five placement arrays empty.
- A separate Node sweep sampled integer metres x −1100…850 and z −175…550 inclusive. I compared every descriptor and the combined lookup with the existing `layout.zoneName` adjusted for the four refinements. 1,416,426 points, zero mismatches.
- In a fresh Node process I measured the Three.js object and geometry ID counters around importing REGION and resolving 43 neighbourhood anchors. The probes passed 43/43 with zero additional Object3D or BufferGeometry instances, excluding the measuring objects.
- `python -B tests/viewperf.py --frames 8 --warmup 4 --width 480 --height 270 --views street --seed 66` passed placement on both tiers before and after. No visible changes were requested. I sampled street only. Both geometry measures changed by 0%, within the +10% budget.

| Street | Calls before → after | Triangles before → after | JS ms before → after | Frame p50 ms before → after |
| --- | ---: | ---: | ---: | ---: |
| Low | 74 → 74 | 618,434 → 618,434 | 5.35 → 5.00 | 596.95 → 415.10 |
| High | 107 → 107 | 711,631 → 711,631 | 6.65 → 5.60 | 266.80 → 257.50 |

## Open questions

None blocking phase 1. T-067 should supply actor support and door fallback. The existing park grid initializes lazily when a query needs terrain. The measurements above cover geometry and do not certify phone timing or memory.

## For the dispatcher

- The supplied plan path had moved to `docs/archive/reviews/D-008-codex-world-plan.md`. I used §3 and the decisions there.
- TW1 data is absent from this branch. No future district or polygon is activated here. The current Lantern stretch remains intact until the planned land handover.
- Outside the claim, the build temporarily refreshed `README.md` and `dist/index.html`. I restored the original bytes after each run. Local build and browser scratch files were kept in the worktree. No other deliverables, dependency changes, board or log edits. No commits or remote actions.
