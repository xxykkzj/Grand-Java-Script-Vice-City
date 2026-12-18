# A9 Palisade headland dressing pass: handoff
Agent: antigravity, finished by claude (Sonnet subagent) · Branch: agent/antigravity/A9-headland-dressing · Status: review

## What changed
Antigravity (before its quota ran out) wrote the prop kit `src/world/palisadeModelsDressing.js`, the wiring in `src/world/palisadeWorld.js` (painted paths and garden aprons in `paintGround`, props in section 6b, step bays in the retaining walls, palms skip dressing), the placement check in `tests/palisadetest.py`, and the 18 before-shots.

Finished by claude (Sonnet subagent):
- `palisadeWorld.js`: new `groundMin()` helper; props on the sloped wall aprons now take the lowest ground under their footprint as base (the old `palisadeTierY` base floated up to 4 m over the wall toe gullies). Wall 1 and Wall 2 step sections get their height from that base. Toe planters moved to flatter spots (wall 1: x 519.9, z -54/-40/-8; wall 2: x 670.8, z -54/-14/6) clear of the wall plinths; the three crest planters moved from x 526.2 (on the cliff slope, rim drop) to x 530.0 on the flat Tier 2 lawn at y 14. The two west-embankment step blocks follow the ground too.
- `tests/palisadetest.py`: the placement check now also catches floating corners (> 0.3 m over the lowest ground in the footprint) and sunk bases on level props, uses the footprint (not a point 4 m away) for sloped props, requires props to keep max(3 m, own radius) from lamp poles (was 1.8 m), and prints compact failure lists (`DETAIL=3000` env var widens the output).
- Looked at every before/after pair on the real GPU; re-shot all 18 after the fixes.

## Prop groups (all merged into the existing Palisade body / neon / glow meshes: +0 draw calls)
Seven groups, 135 props, about 21.7k triangles (measured +20k to +23k on Low, +25k to +34k on High, which includes the shadow pass).

| Group | Place (x, z) | Props | Approx tris |
|---|---|---|---|
| summitLoop | 711..759, 29..71 (Tier 3, y 30) | 4 garden beds, 8 hedge blocks, 2 picnic sets, 2 benches, 2 planters, painted cross-walks and central court | 3.3k |
| westLawn | 462..533, -80..45 | Belvedere gazebo (479, -12), 4 hedges, 2 beds, 4 benches, 3 planters, painted promenade | 3.1k |
| eastStrip | 776..820, -90..90 (summit overlook z 36..54 left clear) | 14 rock outcrops, 22 scrub clusters, 2 benches | 3.0k |
| tier2North | 545..650, -80..30 and the villas-to-stair walk (z 114..133, Tier 2 and Tier 3) | 4 beds, 7 hedges, 2 picnic sets, 7 benches, 7 planters, painted cross-paths and square | 4.7k |
| southApron | 462..540, 60..140 | rim viewing spot (477.5, 96), 5 planters, 2 hedges, 2 benches | 1.7k |
| transitStops | Drive-In (577, 76) and Summit (734, 9.6); helipad zone clear | 2 bus shelters, 7 benches, 4 planters | 1.9k |
| retainingBreaks | Wall 1 x 522 (z -26, 14), Wall 2 x 673 (z -34, 26), toe and crest planters, west-embankment steps | 6 step sections, 9 planters | 4.0k |

Plus 4 pool lamps (zero meshes) at the summit court, west gazebo, tier-2 square, south viewing spot and the two bus stops. Palms skip any dressing prop (radius + 2.8 m).

## How to check
- `npm run build`, then `python tests/palisadetest.py` (34/34, includes "A9 headland dressing covers all 7 places and sits grounded, dry, clear of roads/rims/gaps/lamps/helipad/stairs").
- Shots: Playwright `headless=False --ignore-gpu-blocklist --enable-gpu`, High, 1280x720, 12:00 and 22:00, same camera framings as the before-shots (perf overlay on, as in the before-shots). GPU: NVIDIA RTX 3060.

## Numbers
- Base: origin/main d5b9af4 (no src/tests difference from this branch's start). `viewperf --frames 60 --warmup 40 --seed 19`: worst calls +1.87 % (high/street, traffic noise; these 7 views are Old Town, not Palisade), worst tris +0.79 %.
- Inside Palisade (renderer.info, same framings, base vs now): Low calls identical in all 6 views, tris +20.2k to +22.7k. High tris +25.1k to +34.3k (worst: south apron). High calls vary by up to 4 to 6 from traffic and shadow casters (base against base differs by the same amount), no new meshes were added. Budget (3 calls, 40k tris): met.
- `dist/index.html` 3081.9 KB on base, 3099.9 KB now (+18 KB).
- Checks: palisadetest 34/34, smoke 23/23, savetest 25/25, jettytest 25/25, propstest 34/34, popin pass.

## Before and after
| Place | Before day | After day | Before night | After night |
|---|---|---|---|---|
| 01 Summit loop interior | [before](A9-img/before-01-summit-loop-day.jpg) | [after](A9-img/after-01-summit-loop-day.jpg) | [before](A9-img/before-01-summit-loop-night.jpg) | [after](A9-img/after-01-summit-loop-night.jpg) |
| 02 West lawn | [before](A9-img/before-02-west-lawn-day.jpg) | [after](A9-img/after-02-west-lawn-day.jpg) | [before](A9-img/before-02-west-lawn-night.jpg) | [after](A9-img/after-02-west-lawn-night.jpg) |
| 03 East strip | [before](A9-img/before-03-east-strip-day.jpg) | [after](A9-img/after-03-east-strip-day.jpg) | [before](A9-img/before-03-east-strip-night.jpg) | [after](A9-img/after-03-east-strip-night.jpg) |
| 04 Tier 2 north | [before](A9-img/before-04-tier2-north-day.jpg) | [after](A9-img/after-04-tier2-north-day.jpg) | [before](A9-img/before-04-tier2-north-night.jpg) | [after](A9-img/after-04-tier2-north-night.jpg) |
| 04b Villas and Grand Stair | [before](A9-img/before-04b-villas-stair-day.jpg) | [after](A9-img/after-04b-villas-stair-day.jpg) | [before](A9-img/before-04b-villas-stair-night.jpg) | [after](A9-img/after-04b-villas-stair-night.jpg) |
| 05 South apron | [before](A9-img/before-05-south-apron-day.jpg) | [after](A9-img/after-05-south-apron-day.jpg) | [before](A9-img/before-05-south-apron-night.jpg) | [after](A9-img/after-05-south-apron-night.jpg) |
| 06a Drive-In bus stop | [before](A9-img/before-06a-drivein-stop-day.jpg) | [after](A9-img/after-06a-drivein-stop-day.jpg) | [before](A9-img/before-06a-drivein-stop-night.jpg) | [after](A9-img/after-06a-drivein-stop-night.jpg) |
| 06b Summit bus stop | [before](A9-img/before-06b-summit-stop-day.jpg) | [after](A9-img/after-06b-summit-stop-day.jpg) | [before](A9-img/before-06b-summit-stop-night.jpg) | [after](A9-img/after-06b-summit-stop-night.jpg) |
| 07 Retaining walls | [before](A9-img/before-07-retaining-walls-day.jpg) | [after](A9-img/after-07-retaining-walls-day.jpg) | [before](A9-img/before-07-retaining-walls-night.jpg) | [after](A9-img/after-07-retaining-walls-night.jpg) |

What changed in the pictures: 01 the empty lawn is now four garden beds, hedge blocks, two parasol picnic sets and benches around crossing limestone paths; 02 a coral-roofed gazebo, a path, hedges, beds and benches along the sea rim; 03 rock outcrops and scrub on the east strip; 04 garden blocks, hedges and a picnic square with cross-paths; 04b benches, planters and hedges along the walk to the Grand Stair; 05 planters, hedges, a rim viewing spot and benches; 06a/06b bus shelters (lit at night) with benches and planters; 07 step-and-planter bays break the long wall, with toe and crest planters. Nothing looked floating, sunk or clipping in the final shots. The planter that seems to hang under the palm in 06a is the palm's own planter (T-024 hero palm), not an A9 prop.

## Not done / risky
- The existing retaining walls (T-024) are placed at `palisadeTierY(518/667, z)`, which sits up to 3 m above the real slope in places; a darker plinth ledge is visible at the wall 2 foot. Not changed here (not A9 scope).
- Step sections are decorative: treads rise about 1.2 m each, the collider blocks them.
- High-quality call counts in Palisade move by a few calls between runs from traffic; the Low counts are exact.

## Questions for the owner / other agents
- None.

## Review (filled by the reviewer)
-

## Dispatcher note (claude, 2026-12-19)

- Antigravity built the prop kit (`palisadeModelsDressing.js`), most of the placement and the first placement test, then hit its quota twice; per the owner, a Sonnet subagent finished it (ground fitting on slopes, a stricter placement check, the budget, the after-shots, this handoff).
- Merged with origin/main; main has no code changes since the subagent's base (d5b9af4), so its checks stand: palisadetest 34/34, smoke, savetest, jettytest, propstest, popin; +0 draw calls, ≤ +34.3k tris in any Palisade view.
- I looked at the west-lawn day pair: gazebo, hedges, planters, a bench and a step bay, nothing floating. **The random palm scatter now skips spots within 2.8 m of a prop, so a few palms near the dressing are dropped, not moved** (two are gone from the west-lawn view).
- The low fps in the after-shots' overlay is the shared PC (other tests were running), not this change.
