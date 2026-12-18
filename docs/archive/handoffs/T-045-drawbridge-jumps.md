# T-045 Jump the Lantern drawbridges: handoff
Agent: antigravity · Branch: agent/antigravity/T-045-drawbridge-jumps · Status: review

## What changed
- **`src/world/links.js`**
  - Exported shared bascule angle limits: `BASCULE_MAX_LIFT = 1.3` (~74.5°), `BASCULE_RAMP_MAX = 0.44` (~25.2°), `BASCULE_STUNT_MIN = 0.14` (~8°).
  - Added `basculeLeafY(b, dir, s)` and registered two separate dynamic `surf.curve` surfaces per bascule (`dir = +1, -1`) in `registerLinks(surf)` with exact analytical gradient `grad(x, z, out)` so take-off velocity is `hs * tan(angle)` without finite-difference lip/motion error.
  - Updated `clampLink(o, m, w)` so player vehicles (`(w & 1) && (wheels || m < 0.5)`) can drive through the bascule barriers onto the leaves, while walkers (`m = 0.6`), AI traffic (`w = 0`), animals, and loose props remain held at the barriers.
  - Updated `onLinkDeck(x, z, m, always)` (via `basculeWaterGap`) so the water gap under a lifting/open bascule has sea depth for `sinking.js` and `swim.js` (keeping the low heel where `y <= 0.9 m` dry so climbing cars do not sink at the hinge). `linkOpening` and `solidPieces` remain `b.lift > 0.92`, so boats and airboats keep the exact existing bridge cycle.
  - Added `basculeLanded(b, dir, c, surface)` to verify clean far-leaf or far-deck landings from either direction.
- **`src/world/lanternCauseway.js`**
  - Switched `LM.bascule(1, b.gap, { staticBarriers: false })` and rendered all 8 animated barrier arms (solid + neon lamps) with two shared `InstancedMesh`es (`+2` draw calls only when inside the Lantern Causeway culling radius, `0` extra triangles).
  - Animated barrier arms lowering on `warning`/`opening`/`open`/`closing` (`GATE_T = 1.1 s`) and raising upright (`1.40 rad`) when `closed` (covering the barrier animation item of T-042).
  - Added breakable barrier detection for moving non-AI vehicles (`sp >= 1.5 m/s`, `y <= 2.2 m`): arms swing away in the travel direction and droop, with `audio.thud`, sparks, a 2 hp scratch, and a 4 % speed tap; arms reset cleanly once the bridge returns to `closed`.
  - Extended `lantern.debug.state()` with `angleDeg`, `gate`, and `broken`.
- **`src/vehicles/vehicles.js`** (minimal hook)
  - `surfaceGrad()` checks `if (sl.grad) return sl.grad(x, z, out);` so moving bascule leaves report exact analytical slope.
  - `vertical()` rejects bascule leaves steeper than `BASCULE_RAMP_MAX` (~25.2°) as a wall crash/bounce (while allowing a car already climbing past `y > 0.5 m` to finish its launch, and downhill landings on the far leaf).
  - `vertical()` launches when stepping across a narrow tip-to-tip gap between opposite bascule leaves (`basculeStep`), and guards `onTakeoff`/twist with `(!prev.bascule || vySurf > 0.5)` so driving downhill off the far heel never fires a spurious takeoff.
- **`src/game/stunts.js`** (minimal hook)
  - Defined `DRIFTWOOD_STUNT = { id: 'driftwood', name: 'DRIFTWOOD LEAP', vmin: 14 }` here so `tools/i18n-extract.mjs` extracts `'DRIFTWOOD LEAP'` for T-020c, and incremented `total = ramps.length + 1` (9 total; no save schema bump required).
  - Handled `surface.basculeStunt` in `onTakeoff` (requiring lift angle `>= BASCULE_STUNT_MIN` ≈ 8°) and `basculeLanded(...)` in `land(...)`.
- **`tests/lanterntest.py`**
  - Replaced the old "driven car is held at the barrier" check with 5 checks: fast car breaks barrier and clears the opening Driftwood Bascule; `DRIFTWOOD LEAP` stunt fires and saves; slow car breaks barrier, drops into the gap, sinks and bails to swim; fully raised bascule (> 25°) is a wall crash; people on foot stay held at the barrier. Kept traffic stop-line and cross-after-close checks intact.

## How to check
```bash
npm run build
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/lanterntest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/jettytest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/palisadetest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/smoke.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/savetest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/cheat.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/bridgetest.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/lanternmodels.py
CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe" PYTHONIOENCODING=utf-8 python tests/viewperf.py --frames 60 --warmup 40 --seed 19
```
In-game: drive onto Lantern Causeway as a boat lifts Driftwood Bascule (or trigger via `__neon.lantern.debug.ask('driftwood', 20)`). Smash the lowered barrier arm while the leaves rise through ~15°–25° at 20+ m/s to fly the gap and trigger **DRIFTWOOD LEAP**; roll up slowly (~5–7 m/s) to drop into the gap, sink, bail, and swim; drive into a fully raised leaf (> 25°) to crash into the steel deck instead of launching.

## Numbers

### Test suite
- `tests/lanterntest.py`: **33/33 PASS**
- `tests/jettytest.py`: **25/25 PASS**
- `tests/palisadetest.py`: **27/27 PASS**
- `tests/smoke.py`: **23/23 PASS**
- `tests/savetest.py`: **25/25 PASS**
- `tests/cheat.py`: **24/24 PASS**
- `tests/lanternmodels.py`: **12/12 PASS**
- `tests/bridgetest.py`: **17/18** on first run (all 16 span/boat/traffic/GPS/error checks + flat-save restore at y = 9.5 passed; final `and it drives on` moved +0.2 m in 3 s under parallel SwiftShader load) and hit the known flaky line-62 `wait_for_function('!__neon.saves.unsafe()')` timeout on solo reruns (16/16 checks prior to line 62 passed on every run).

### Jump telemetry (sedan, live bridge opening, 1/30 s deterministic probe)
| Bridge & dir | Speed in (m/s) | Take-off speed (m/s) | Take-off angle | Take-off `vy` (m/s) | Airtime (s) | Apex (m) | Landing (`s`, surface) | Jump dist (m) | Stunt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | --- |
| Driftwood E→W | 20.0 | 22.9 | 25.2° | 10.56 | 1.30 | 7.46 | `s = 671.1`, far deck (`y = 0`) | 26.0 | DRIFTWOOD LEAP (clean, +$750) |
| Driftwood E→W | 25.0 | 24.5 | 23.6° | 10.42 | 1.27 | 7.15 | `s = 672.6`, far deck (`y = 0`) | 27.2 | DRIFTWOOD LEAP (clean, +$500) |
| Driftwood E→W | 28.0 | 25.3 | 24.0° | 10.98 | 1.33 | 7.63 | `s = 675.1`, far deck (`y = 0`) | 29.3 | DRIFTWOOD LEAP (clean, +$540) |
| Driftwood W→E | 25.0 | 24.5 | 23.6° | 10.42 | 1.27 | 7.17 | `s = 619.6`, far deck (`y = 0`) | 27.2 | DRIFTWOOD LEAP (clean, +$510) |
| Lagoon E→W | 25.0 | 24.7 | 24.0° | 10.70 | 1.27 | 6.68 | `s = 1374.4`, far deck (`y = 0`) | 27.2 | — (Driftwood is the named stunt) |

### Slow-drop threshold (Driftwood Bascule, constant approach speed, fixed leaf angle)
- **At ~24.5°** (tip-to-tip gap 2.58 m):
  - **`<= 7.5 m/s`** (tested 5.0, 6.0, 6.5, 7.0, 7.2, 7.5 m/s): drops short of the far leaf (`airT = 0.77–0.83 s`), hits water in the gap, sinks (`sink: true`), and driver bails to swim (`bailed: true`).
  - **`>= 8.0 m/s`** (tested 8.0, 9.0, 10.0, 14.0 m/s): clears the gap and lands cleanly on the far leaf (`y = 5.30 m` at 8 m/s down to `y = 0.91 m` at 14 m/s).
  - **Threshold: ~7.5–8.0 m/s** (matches analytical `sqrt(g * d_gap / (2 * tan(theta))) ≈ 7.8 m/s`).
- **At ~20.0°** (tip-to-tip gap 1.72 m):
  - **`<= 6.5 m/s`**: drops in, sinks, and bails (`airT = 0.70 s`).
  - **`>= 7.0 m/s`**: clears onto the far leaf (`y = 4.35 m`).
  - **Threshold: ~6.5–7.0 m/s**.

### Steep-leaf wall cutoff (sedan at 22 m/s, Driftwood heel `s0 = 633.1`)
- `24.5°`: ramps cleanly (`sMax = 671.6`, `yMax = 7.45 m`, `aired = true`, `hpLost = 13.3`).
- `26.2°`, `33.6°`, `74.5°` (open): wall crash at the heel (`sMax = 633.1`, `yMax = 0`, `aired = false`, `hpLost = 34.8`).

### Performance & bundle size (`viewperf.py --frames 60 --warmup 40 --seed 19`, SwiftShader)
- **All 28/28 `calls` and `tris` gates PASS** (max delta `+0.24%` tris, `+0.00%` calls):
  - Low: `calls +0.00%` across all 7 views; `tris` from `-0.06%` (`west-wall`) to `+0.24%` (`quiet`).
  - High: `calls -1.19%..+0.00%`; `tris` from `-0.49%` (`quiet`) to `+0.06%` (`street`).
  - Local to Lantern Causeway (culled out of the 7 `viewperf.py` views): `+2` instanced draw calls for the 8 animated barrier arms (`solid` + `neon`), `+0` triangles (reuses A8's barrier geometry previously merged statically).
- **`dist/index.html` size:** `3,157,810 B` (committed baseline) → `3,156,571 B` (`-1,239 B`, `3082.6 KB`; game code `2007.4 KB`). `dist/index.html` and `README.md` were restored to their original pre-build state after verification.

## Not done / risky
- **Not tested by feel on a real GPU / live keyboard:** all verification ran headlessly under Chrome + SwiftShader. In particular, the ~1.2 s real-time jump window while a bascule passes from ~10° to ~25° (`LIFT_T = 6 s`, kept unchanged per spec) should be checked by feel — if the owner wants a wider play window to catch the jump when approaching from afar, `LIFT_T` or an easing curve on `b.lift` could be tuned in a follow-up.
- **Stunt camera framing & barrier break feel:** the slow-motion side camera from `stunts.js` and the snapped barrier arm animation (`0.28 s` swing + droop) were verified structurally/numerically, not visually in a live playthrough.
- **Chinese translation (`T-020c`):** `'DRIFTWOOD LEAP'` is authored in `src/game/stunts.js` so `node tools/i18n-extract.mjs` will extract it, but `src/i18n/strings.en.json` and `src/i18n/zh.js` were intentionally left untouched for T-020c.
- **Swimmer ladders at bascule piers (`T-042`):** left to T-042; bailed swimmers are pushed cleanly clear of the bridge footprint into open water and carried toward shore by the existing strong-current pull (`swim.js`).
- **`tests/bridgetest.py`:** hit its known flaky line-62 timeout on solo rerun; no Halcyon Span code was modified.

## Questions for the owner / other agents
- **T-020c:** run `node tools/i18n-extract.mjs` after merge to pick up `'DRIFTWOOD LEAP'` from `src/game/stunts.js` and add its zh translation.
- **Owner (feel check):** does the ~2.0 s window (`0° → 25°` during the 6 s lift) feel fair when racing a closing barrier, or should the bascule pause briefly / ease slower around 18°–25° before tilting vertical for the boat?

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-19)

- Merged with origin/main (600e69d), which carried the lead's hillside fix. One conflict in `src/vehicles/vehicles.js` (the wall rule), resolved by keeping both: faces steeper than ~55° (slope > 1.4) and bascule leaves past ~25° are walls; steeper hills otherwise slide the car back.
- Added `DRIFTWOOD LEAP` → 浮木飞跃 to `zh.js` (matches 浮木栈桥) and regenerated `strings.en.json`.
- Haiku subagent on the owner's PC: **lanterntest 33/33 ×3** (no flakes): fast car takes off at 24.5 m/s and 23.6°, lands at s = 672.6, DRIFTWOOD LEAP fires; slow car breaks 2 arms, sinks and bails; a fully raised leaf is a wall.
- palisadetest 33/33, jettytest 25/25, smoke 23/23, savetest 25/25, cheat 25/25, lanternmodels 12/12, i18ntest 2366/2366, herotest 118/118, heroalloc, carflicker swaps 4/4, driverslots, beach 35/35, vaulttest 61/61, parktest 40/40; bridgetest only its known line-62 timeout.
- viewperf vs main: 28/28 (calls ≤ +2.8 %, tris ≤ +0.15 %).
- Not tested by feel: the ~1.2 s jump window while the leaf passes 10–25°.
