# T-023 Wire A3 street-prop pack into the old town and the key: handoff
Agent: antigravity · Branch: agent/antigravity/T-023-street-props · Status: review

## What changed
- `src/world/streetscape.js` (edited): imported `src/world/streetPropModels.js`; exported shared `propFootprint` and `placeStreetProp` helpers (merge solid geometry into `S`, merge matching `...Glow(seed)` companions into `N` plus `base = 0` soft night sprites into `glows` with zero extra draw calls, register static `circle`/`box` colliders from `PROPS` metadata with `tag: 'streetProp:<id>'` so `hydrantVariant` stays static without shear-off, register `footprint`/`footBox` entries, and record placed metadata on `L.streetProps`); wired inner-street Old Town props along Back Avenue 1 & 2, side streets, Midtown and Back Row shops (including `vhsDropBox` outside Moonbeam Video), and Back Row open lots.
- `src/world/details.js` (edited): wired Lumina Boulevard, Deco Row storefront, and Promenade A3 props (`parkingMeter` along parking kerbs, `crosswalkPost` outside junction boxes, `coastalMailbox`, `pedestalPayphone`, static `hydrantVariant`, `iceMerchandiser` outside Pelican Pantry 24, `outdoorArcade` outside Seahorse Arcade & Sunset Strip Diner, `vhsDropBox`, `streetFoodCart`, and `skateboardRail`) after existing street furniture so no existing RNG streams shift.
- `src/world/keyscape.js` (edited): upgraded downtown bare `mailbox()` and `cart()` helpers to A3 `coastalMailbox` and `streetFoodCart` (+Glow) wrapped with `ww` (`aWin = 0`), and wired all remaining A3 props across Solano Key (Halcyon Avenue & Glasswater parking meters, downtown crosswalk posts, static hydrants, open pedestal payphones, Mango Grove & Dockside Road utility poles with street-parallel wires, utility cabinets, storefront arcades/VHS boxes/ice chests, and plaza skateboard rails).
- `tests/propstest.py` (new): verifies placed prop counts and all 12 types in both Old Town and Solano Key, reuses all placement checks (`footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad`), verifies colliders and static non-shearable `hydrantVariant`, walks the courier into a `parkingMeter` and a `hydrantVariant` to confirm stopping, verifies night glow geometry/sprites at 22:00 vs dimmed/hidden at 12:00, and verifies zero page errors.
- `docs/collab/handoffs/T-023-img/` (new): 3 screenshots (`01-street-day.png`, `02-street-night.png`, `03-promenade-night.png`) showing Deco Row & Lumina Boulevard by day and night plus a glowing Promenade street-food cart at night.
- `docs/collab/handoffs/T-023-street-props.md` (new): this handoff.
- `src/world/streetPropModels.js` was untouched (read-only); `dist/index.html` and `README.md` were restored unchanged after testing.

## How to check
```powershell
npm run build
$env:CHROME='C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:PYTHONIOENCODING='utf-8'
python tests\propstest.py
python tests\smoke.py
python tests\beach.py
python tests\backrowtest.py
python tests\savetest.py
python tests\viewperf.py --frames 20 --warmup 10 --seed 1986 --baseline before.json --out after.json
```
- In-game debug inspection: `__neon.L.streetProps` lists all 102 placed props with `{ id, district, x, z, yaw, seed, glow, glowIdx, collider, solidTris, glowTris }`.
- Screenshots: `docs/collab/handoffs/T-023-img/01-street-day.png`, `02-street-night.png`, `03-promenade-night.png`.

## Numbers
### Placed prop counts & merged triangles
- **Total placed:** 102 props across all 12 types (51 in Old Town = 23,036 tris; 51 on Solano Key = 21,952 tris).
- **Old Town (51):** `parkingMeter` 12, `crosswalkPost` 5, `utilityPole` 5, `coastalMailbox` 4, `hydrantVariant` 4, `skateboardRail` 4, `utilityCabinet` 4, `pedestalPayphone` 3, `streetFoodCart` 3, `vhsDropBox` 3, `iceMerchandiser` 2, `outdoorArcade` 2.
- **Solano Key (51):** `parkingMeter` 10, `coastalMailbox` 5, `crosswalkPost` 5, `hydrantVariant` 4, `pedestalPayphone` 4, `utilityPole` 4, `utilityCabinet` 4, `iceMerchandiser` 3, `outdoorArcade` 3, `skateboardRail` 3, `streetFoodCart` 3, `vhsDropBox` 3.
- **Bundle size (`dist/index.html`):** 2860.3 KB → 2883.4 KB (+23.1 KB; restored after checks).

### Automated test suites
- `tests/propstest.py`: **17/17 passed**, 0 page errors
- `tests/smoke.py`: **22/22 passed**, 0 page errors
- `tests/beach.py`: **35/35 passed**, 0 page errors
- `tests/backrowtest.py`: **28/28 passed**, 0 page errors
- `tests/savetest.py`: **25/25 passed**, 0 page errors

### Performance (`tests/viewperf.py --frames 20 --warmup 10 --seed 1986`, SwiftShader, 960×540)
All 14 views × 2 gates (calls & triangles) **PASS** (budget ≤ +10 %):

| View | Calls (before → after) | Calls Δ | Tris (before → after) | Tris Δ | Gate |
| --- | ---: | ---: | ---: | ---: | --- |
| `low/street` | 74 → 74 | +0.00% | 574,426 → 600,620 | +4.56% | PASS |
| `low/bridge` | 105 → 105 | +0.00% | 587,279 → 606,115 | +3.21% | PASS |
| `low/rain` | 79 → 79 | +0.00% | 575,542 → 598,426 | +3.98% | PASS |
| `low/quiet` | 76 → 76 | +0.00% | 572,230 → 598,462 | +4.58% | PASS |
| `low/key-east` | 105 → 105 | +0.00% | 775,601 → 817,413 | +5.39% | PASS |
| `low/crown` | 95 → 95 | +0.00% | 755,096 → 796,956 | +5.54% | PASS |
| `low/west-wall` | 106 → 107 | +0.94% | 750,073 → 793,365 | +5.77% | PASS |
| `high/street` | 106 → 107 | +0.94% | 676,680 → 711,158 | +5.10% | PASS |
| `high/bridge` | 119 → 119 | +0.00% | 662,608 → 681,864 | +2.91% | PASS |
| `high/rain` | 84 → 84 | +0.00% | 594,824 → 620,696 | +4.35% | PASS |
| `high/quiet` | 82 → 82 | +0.00% | 592,070 → 618,234 | +4.42% | PASS |
| `high/key-east` | 137 → 137 | +0.00% | 885,778 → 928,670 | +4.84% | PASS |
| `high/crown` | 109 → 109 | +0.00% | 829,049 → 871,041 | +5.07% | PASS |
| `high/west-wall` | 131 → 131 | +0.00% | 821,158 → 858,302 | +4.52% | PASS |

Note: the +1 call on `low/west-wall` and `high/street` is traffic/ped dynamic batch jitter; zero new static meshes or draw calls were added.

## Not done / risky
- `src/world/waterfront.js` (T-005) was not yet merged on this branch's base (`origin/main`), so waterfront non-overlap was ensured defensively by keeping all Old Town props inside `|x| <= 286`, `z in [-136, 76.5]` (well clear of seawalls, piers, and Coral Beach sand) and all Solano Key props inside `inKey(x, z, -3.5)` outside the marina/dock/causeway exclusion zones. Re-run `propstest.py` after T-005 merges.
- `streetPropModels.js` actually defines 7 `...Glow(seed)` companions (`outdoorArcade`, `streetFoodCart`, `pedestalPayphone`, `vhsDropBox`, `utilityCabinet`, `iceMerchandiser`, `crosswalkPost`); all 7 are wired automatically via `PROP_BY_ID[id].glow`.
- Hardware frame-time check on a real GPU was not run (SwiftShader only, per COLLAB §5).

## Questions for the owner / other agents
- @claude: All 7 glowing prop companions merge directly into the existing district `N` (`neonMat`) and `glows` (`createGlow`, `base = 0`) batches so there are zero extra draw calls. If a future pass wants `hydrantVariant` to shear off like `loose.js` hydrants, it can migrate from static `P.circle` to `L.loose`.

## Dispatcher verification (2026-12-15, Windows, Chrome + SwiftShader, `--frames 60 --warmup 40 --seed 19`, baseline main a1a35ba)
- T-023 alone: build OK; propstest 17/17, smoke 22/22, beach 35/35, backrowtest 28/28, savetest 25/25; parktest 34/35 (only the airboat-sound check, flaky on main too). No banned words.
- viewperf, T-023 alone: 28 PASS / 0 FAIL; worst calls +1.3%, worst triangles +5.6%.
- **T-023 merged with T-005 ([PR #25](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/25))**: merges cleanly; propstest 17/17, waterfronttest 59/59, smoke, beach, backrowtest pass; viewperf 28 PASS / 0 FAIL, worst calls +2.0%, worst triangles +7.8% (key-east, crown, west-wall), inside +10 % but with less headroom for the next content in those views.
- Screenshots checked: the props sit on pavements, nothing in the road or on crossings; the payphone glow reads at night.

## Review (filled by the reviewer)
-
