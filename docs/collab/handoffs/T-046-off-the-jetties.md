# T-046 Off the jetties into the water: handoff
Agent: antigravity · Branch: agent/antigravity/T-046-off-the-jetties · Status: review

## What changed
Stacked on `agent/antigravity/T-038-boot-quick-wins` (all T-038 changes in `palisade.js` and `park*.js` kept untouched).

Root causes removed (all logic-only, zero geometry/visual changes, zero impact on AI traffic or people/animals):
- `src/world/layout.js` (`clampToWorld`, `clampPark`, `clampKeyEdge`):
  - **Driftwood Pier** (`PIER`, `x 34..46, z 150..250`, railed) and **Starlight Pier** (`APIER` / `onAPier`, `x 250..294, z 106..214`, railed): removed the `Q !== APIER` block so player vehicles above main pier speed (`sp > 8`, `w & 2`) punch through both piers' seaward rails into `sinking.js`; stopped snapping vehicles back once already past a pier edge (`pastPier`) or out in Coral Beach surf past `HZ + 12`; prevented open-water coordinates south of `HZ + 0.5` (e.g. off Starlight Pier's east rail) from hitting the east seawall or teleporting north to the Lumina East Viaduct (`z 44..62`).
  - **Starboard Marina Pier** (`MPIER`, `x -796..-784, z 150..236`, railed sides, unrailed end): opened the unrailed end (`z = 236`) to player vehicles at any speed (`w & 1`), kept side rails at `w & 2` (`sp > 8`), and prevented open-water positions past the pier or south seawall from snapping back onto `MPIER`.
  - **Sawgrass Ranger Outpost Dock & Outpost Lagoon shore** (`PARK_DOCK`, `x -846..-841, z 364.2..367.8, y = 0.5`, and `LAGOON` at `(-818, 368, r = 24)`, unrailed): exempted player vehicles (`w & 1`) within `LAGOON.r + 8` in `clampPark` so cars can drive off the dock or lagoon bank into deep lagoon water (`depth = 1.4 m`) and sink, while preserving the Sawgrass Trestle guard rails and the marsh-hammock firm-ground clamp (`parktest.py`).
  - Passed `w` through to `clampLink(o, m, w)` and bounded `clampPalisade` dispatch to `o.z < PALISADE.z1 + 40` so Lantern Key water coordinates never fall into Palisade's headland clamp.
- `src/world/palisade.js` (`clampPalisade`):
  - **Palisade South Cove Jetty** (`JETTY`, `x 534..546, z 140..176`, unrailed end and sides): allowed `w & 1` through the unrailed end and open sides at any speed, and stopped the `headlandSD` cliff clamp from snapping cars 15–30 m back onto the headland once they left the jetty into South Cove water (`o.z > 142 && x in [514, 566] && headlandSD > -0.2`).
- `src/world/links.js` (`clampLink`, extra file outside board claim):
  - Needed because **Lantern Key's forecourt edge** (`LANTERN_KEY.pad`, `x 478..486, z 297..316`, islet centred at `(482, 324)` `rx = 34, rz = 30`, unrailed) is clamped inside `clampLink`. Allowed player vehicles (`(w & 1) && (wheels || m < 0.5)`) to drive off the forecourt opening and islet (`!h || h.d > L.hw + 1.5 || (h.lat < -lim && o.x >= K.pad.x0)`) into the sea, while keeping walkers on dry ground (`lanterntest.py`), causeway parapets/bend intact (`latMax = 4.7 < 6`), and drawbridge barriers intact. Checking `h.d > L.hw + 1.5` and dropping the `o.z <= K.pad.z1` cap fixes the south-bound forecourt snap-back at `(482, 320.8)` where `linkHit`'s rotated `|u|, |v| <= 9` corner box matched segment 2 at `h.d = 12.3 m` off the deck.
- `src/world/loose.js` (`props.onHit`, extra file outside board claim):
  - Needed because Starlight Pier (`pier.js`) registers static `P.box` prop colliders (`own = 'pier'`, `tag = 'rail' | 'end rail'`, `y0 = 0`) over its seaward perimeter in addition to `clampToWorld`. Added a pass-through in `props.onHit` for fast player vehicles (`!mv.ai && mv.kind !== 'heli' && (tank || sp > 8)`), leaving slow vehicles stopped and players on foot completely sealed (`player.js` passes `mover = null`, keeps its `onStar` clamp, and `swim.js` keeps `sealed()` for `vaulttest.py`).
- `tests/jettytest.py` (new):
  - Automated Playwright test driving a sedan off every jetty, dock, and pier end/side at 10 m/s (plus 4 m/s on unrailed edges and 5 m/s rail-hold checks on railed piers), asserting `v.sink`, player bail-out, and swimming, plus placement checks and zero page errors.

### Every jetty, dock, and pier tested (by name & position)
| Place | Coordinates | Rails | Tested drops (all sink + bail + swim) |
| --- | --- | --- | --- |
| Driftwood Pier (`PIER`, Old Town) | `x 34..46, z 150..250` | Side & end rails | End `(40, 250)` @ 10 m/s; west side `(34, 200)` @ 10 m/s; end rail holds @ 5 m/s |
| Starlight Pier (`APIER` / `onAPier`, Old Town) | `x 250..294, z 106..214` | Side & end rails | End `(272, 214)` @ 10 m/s; east side `(294, 186)` @ 10 m/s (no viaduct snap); end rail holds @ 5 m/s; stays sealed on foot |
| Starboard Marina Pier (`MPIER`, Solano Key) | `x -796..-784, z 150..236` | Side rails, open end | End `(-790, 236)` @ 10 m/s & 4 m/s; west side `(-796, 200)` @ 10 m/s |
| Palisade South Cove Jetty (`JETTY`, Palisade Heights) | `x 534..546, z 140..176` | Unrailed (end & sides) | End `(540, 176)` @ 10 m/s & 4 m/s; west side `(534, 160)` @ 10 m/s; east side `(546, 160)` @ 10 m/s |
| Sawgrass Ranger Outpost Dock & Lagoon shore (`PARK_DOCK` / `LAGOON`, Sawgrass Key) | Dock `x -846..-841, z 364.2..367.8, y 0.5`; shore `(-842, 375)` | Unrailed | Dock end `(-841, 366)` @ 10 m/s & 4 m/s; lagoon shore south of Outpost `(-842, 375)` @ 10 m/s; marsh hammock `(-905, 386)` still holds cars on firm ground |
| Lantern Key forecourt & islet edge (`LANTERN_KEY.pad`, Lantern Causeway) | Forecourt `x 478..486, z 297..316`; islet `(482, 324)` `rx 34, rz 30` | Unrailed | East past diner `(517, 314)` @ 10 m/s & 4 m/s; south `(482, 357)` @ 10 m/s; causeway parapet `(-200, 442)` still holds car |

## How to check
```bash
npm run build
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/jettytest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/smoke.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/savetest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/waterfronttest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/parktest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/palisadetest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/lagoontest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/vaulttest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/lanterntest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/beach.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/cheat.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" python tests/propstest.py
```

## Numbers
- **Build (`dist/index.html`):** `3057.4 KB` → `3058.0 KB` (`+0.6 KB` pre-merge; `3073.8 KB` on merged branch with T-038 + `origin/main`; `dist/index.html` and `README.md` restored unchanged before leaving worktree).
- **Automated checks (re-verified on merged branch for `jettytest`, `lanterntest`, `smoke`, `waterfronttest`):**
  - `tests/jettytest.py`: **25/25** passed
  - `tests/smoke.py`: **23/23** passed
  - `tests/savetest.py`: **25/25** passed
  - `tests/waterfronttest.py`: **59/59** passed
  - `tests/parktest.py`: **40/40** passed
  - `tests/palisadetest.py`: **25/25** passed
  - `tests/lagoontest.py`: **52/52** passed
  - `tests/vaulttest.py`: **61/61** passed
  - `tests/lanterntest.py`: **29/29** passed
  - `tests/beach.py`: **35/35** passed
  - `tests/cheat.py`: **24/24** passed
  - `tests/propstest.py`: **34/34** passed
- **Performance (`tests/viewperf.py --frames 60 --warmup 40 --seed 19`, SwiftShader, baseline = branch start build): 28/28 PASS**

| View | Calls (before → after) | Δ Calls | Tris (before → after) | Δ Tris |
| --- | --- | --- | --- | --- |
| low/street | 76 → 76 | +0.00% | 617,596 → 617,596 | +0.00% |
| low/bridge | 104 → 104 | +0.00% | 616,358 → 616,262 | -0.02% |
| low/rain | 81 → 81 | +0.00% | 616,222 → 616,852 | +0.10% |
| low/quiet | 78 → 79 | +1.28% | 613,468 → 613,612 | +0.02% |
| low/key-east | 105 → 105 | +0.00% | 843,815 → 843,755 | -0.01% |
| low/crown | 98 → 98 | +0.00% | 825,131 → 825,071 | -0.01% |
| low/west-wall | 107 → 107 | +0.00% | 820,596 → 820,464 | -0.02% |
| high/street | 110 → 110 | +0.00% | 720,648 → 720,648 | +0.00% |
| high/bridge | 118 → 118 | +0.00% | 693,627 → 693,675 | +0.01% |
| high/rain | 86 → 86 | +0.00% | 631,038 → 631,798 | +0.12% |
| high/quiet | 85 → 85 | +0.00% | 629,686 → 630,114 | +0.07% |
| high/key-east | 137 → 137 | +0.00% | 959,716 → 961,228 | +0.16% |
| high/crown | 112 → 112 | +0.00% | 900,156 → 901,404 | +0.14% |
| high/west-wall | 128 → 128 | +0.00% | 890,382 → 889,266 | -0.13% |

## Not done / risky
- `tests/bridgetest.py`: all 16 span/driving/boat/GPS assertions pass, but line 62 (`wait_for_function('!__neon.saves.unsafe()')`) times out due to a pre-existing issue in `bridgetest.py` (line 50 rents an airboat with `B.rent(2)` and line 53 calls `D.leave()` without `boats.drop()`, leaving `__neon.boats.aboard === true` so `saves.unsafe()` stays `'water'`).
- `src/world/links.js` and `src/world/loose.js` were touched in addition to the board's listed files (noted above); `links.js` is also in T-045's future claim, though the change is a single line in `clampLink`'s `nearIslet` branch.
- Real-GPU browser check not run (headless Chrome with SwiftShader only).

## Questions for the owner / other agents
- None.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-17)

Owner's PC, branch merged with the updated T-038 branch and origin/main (headless Chrome):
- Round 1 (Haiku subagent): jettytest 24/25. Lantern Key forecourt south @ 10 m/s stopped at z 315.7, 41 m short, after the merge. All other suites passed: smoke 23/23, savetest 25/25, waterfronttest 59/59, parktest, palisadetest 25/25, lagoontest, vaulttest 61/61, lanterntest 29/29, beach 35/35, cheat 24/24, propstest 34/34. viewperf vs the T-038 branch: 28/28 (calls ≤ +1.30 %, tris ≤ +0.25 %).
- Round 2 (antigravity, resumed): one-line fix in `links.js`. The car is now released when it is more than 1.5 m beyond the causeway road edge (`h.d > L.hw + 1.5`), not only inside the forecourt corner box.
- Dispatcher rerun after the fix: jettytest **25/25**, smoke 23/23, waterfronttest 59/59, lanterntest 28/29 then 29/29 ×3 (the one miss: "traffic waits at the stop line while the bascule is up" caught in `warning`, a timing race; antigravity saw it once before the fix too), bridgetest only the known line-62 timeout.
