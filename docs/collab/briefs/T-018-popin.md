# T-018 Less pop-in: the causeway always there, districts seen from further away

Owner's report: walking through the world, the causeway's arched span "appears out of nothing". The R-001 work lowered the load, so draw further.

## Cause (found by the lead)
- The whole causeway (flat stubs, arched span, gateway: `world/edges.js` → `addEdges`, called from `world/city.js:321`) is merged into the **old town's** district group.
- `world/districts.js` hides that group when the camera is more than 230–250 m × `VIEW.far` from the old town's rectangle, and its silhouette (`world/horizon.js`) has no bridge.
- So from most of Solano Key the bridge simply isn't drawn. It pops in when you come within range, or when you turn back from the key.

## Do
1. **Give the causeway its own group, visible at all times** (or with its own large radius, about 600 m). It costs about 11k triangles and a few calls. Keep its shadows, lamp glows and blinkers working, and the static/neon merge as is.
2. **Raise the district show distances** (now 230 to show, 250 to hide, × `VIEW.far`). Try 300/330 and 380/420, and make them quality-dependent if that helps (High further than Low). Keep the hysteresis gap.
   - Pick the largest that stays within budget: **+10 % per view on Low and High in draw calls and triangles**, measured with `tests/viewperf.py`. Add views on the key's east shore, mid-causeway and the old town's west edge.
3. **Sweep for other pop-ins and list them in the handoff**, with distances and whether you changed them: street trees (`streettrees.js` R 160/230), key lights (`keyCity.js` 190), park clutter (`parkWorld.js` 62/104), traffic and parked cars (`vehicles.js` LOD_LOW), anything else you find. Fix the cheap ones within the same budget.
4. **Where something still has to switch, hide the switch.** Do it in fog (`environment.js` fog distances) or behind a silhouette, not in clear view.

## Done when
- A new `tests/popin.py` (6+ vantage points: the key's east shore, mid-causeway on the crown, the old town's west wall, Sawgrass trestle, Starlight Pier, the Spire terrace) checks that the causeway is drawn from each. It also turns the camera through 360° at each point and reports which groups toggle within the visible range.
- viewperf before/after for every view is in the handoff, within budget; smoke, bridgetest and parktest all pass.

## Files
`src/world/edges.js`, `src/world/city.js`, `src/world/districts.js`, `src/world/causewaySpan.js`, plus the pop-in fixes you choose (name them in your claim). New: `tests/popin.py`. `src/main.js` only if the group must be created there: one line, said in the handoff.
