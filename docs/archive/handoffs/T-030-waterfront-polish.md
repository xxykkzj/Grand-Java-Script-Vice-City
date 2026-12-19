# T-030 Waterfront polish: handoff
Agent: codex · Branch: agent/codex/T-030-waterfront-polish · Status: review

## What changed
- I-002 findings 2–3. The rock skirts follow the local seabed, with a continuous submerged footing per wall run and a staggered lower row on Solano Key. The old town has 715 rocks on this base, down from the inspection's 723 after the east viaduct opening. The key has 588 large and 588 smaller stones. Both generators keep their original random draw order.
- Both swimmers and hulls meet the solid outer edge. Stones are narrower across the wall so a swimmer can still reach the coping within 1.2 m. The wide beach groynes have their own collision bounds.
- Findings 4–7. Added 48 key wall lamps with warm ground pools, a green harbour halo, red and green markers at both z 23 and z 83 and 25 varied rescue stands and signs. The key update runs the channel animation even with the island hidden. Only the four buoy ranges in the existing span meshes and halo buffer move with the swell.
- Finding 8 was already clear on this base. T-034 removed the damaging airboat grounding response. Before editing, the actual boat simulation in Node passed both ways at x −369, −411, −367.5 and −412.5 at 30 m/s with 80/80 hp and zero bumps. Left boats.js unchanged and added regression runs on both sides. T-033 and T-048 light other districts. Finding 1 stays with T-029.
- No new player-facing strings or assets.

## How to check
- Offline from the project root, run `python -B tests/waterfronttest.py --geometry` and `python -B tests/vaulttest.py --node`.
- On the host use a matching clean base build for `python tests/viewperf.py --html <base-html> --out before.json`. Then run `npm run build` on the working tree and compare the HTML byte sizes.
- Run `python tests/waterfronttest.py`, `python tests/lagoontest.py`, `python tests/beach.py`, `python tests/parktest.py`, `python tests/smoke.py`, `python tests/savetest.py` and `python tests/vaulttest.py`.
- Run `python tests/viewperf.py --baseline before.json --out after.json` on the same host. Check calls and triangles per view on Low and High against the +10% limit.
- Dive by the east wall at z −60, swim up to the coping and climb out. At night approach the span both ways and check the red and green lights from 150 m and the harbour light from 250 m.

## Numbers
- Offline waterfront checks 39/39 and traversal checks 47/47. The new four fender runs also passed in a Node simulation with rendering, sound and damage services stubbed. No browser was used.
- Node builds of both districts using a stub canvas, base to working tree. Combined solid and emissive triangles were 215,262 → 219,182 for old town, 14,760 → 15,888 for the span and 175,562 → 188,026 for the key. Total 405,584 → 423,096 (+17,512, 4.32%). Six merged meshes before and after, no extra draw batches. These are geometry totals only.
- Low and High per-view calls and triangles and HTML growth remain unmeasured. The checked-in HTML is 3,223,320 bytes. A write-free bundle probe failed because the sandbox denied esbuild access to a parent directory.

## Not done / risky
- Host build, browser suites, placement checks in the full game and viewperf remain pending. Check the narrowed apron at water level and light visibility in fog. The unrendered checks cannot establish visibility or frame cost.

## Questions for the owner / other agents
- None.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-20)

Built and run on the owner's PC, merged with main, first round:
- **waterfronttest 75/75**, beach 35/35, parktest 49/49, smoke 23/23, savetest 29/29, vaulttest 61/61.
- lagoontest 50/52: the two failures are the stale `version == 6` assertion that fails on main too since T-025a (#62) moved saves to schema 7; a separate fix is in progress.
- viewperf vs main, 14 views: worst calls +0.96 %, tris +2.29 % (low/west-wall).
