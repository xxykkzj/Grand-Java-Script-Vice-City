# T-044 Vehicle gravity on slopes: handoff
Agent: antigravity · Branch: agent/antigravity/T-044-slope-gravity · Status: review

## What changed
- `src/vehicles/vehicles.js`:
  - Added `surfaceGrad(sl, x, z, h0, out)` to evaluate the true surface gradient `(dy/dx, dy/dz)` for ramps (exact analytical `sl.fx * sl.slope, sl.fz * sl.slope`), curves (central/one-sided differences on `surf.heightOn(sl, ...)` without edge-drop artifacts), and flat rects/ground (`0, 0`). Works generally for T-045 drawbridge leaf ramps as well as stunt kickers and curved bridges.
  - Added **slope gravity** (`GRAV = 22 * sin(grade)`) along the vehicle heading and cross-slope in `updateCar()`: vehicles lose speed uphill and gain speed downhill (and accelerate when coasting downhill on grades); lateral tire grip holds against mild cross-slopes while drifting/handbrake lets steep cross-slopes pull sideways; handbrake and parked vehicles (`!c.driven && !c.ai`) hold put on slopes; uphill gravity drag on `surf.stunt` ramps under throttle is scaled (`0.2`) so all 8 designed stunt jumps remain within 10% of their baseline arcs.
  - Replaced frame-to-frame `dy/dt` launch velocity in `vertical()` with real velocity along the surface (`vySurf = c.vx * gx + c.vz * gz = hs * slope`), capped (`16` on kickers, `14` on non-kicker ramps/drawbridge leaves, `5.5` on continuous high-speed convex crest floats when `(vyNew - vySurf) / dt < -GRAV * 1.15`). Leaving the Halcyon median curb (`prev.median`) no longer launches the car.
  - Replaced the flat `0.75 m` up-step acceptance with a speed-scaled `stepCap = Math.max(0.42, hs * dt * 0.62 + 0.14)` plus smooth damping of upward/downward curb steps (keeping 0.2–0.34 m curbs such as the Halcyon median drivable without popping), steep-cliff rejection (`gradMag > 0.58`, ~30°, so cars bounce/slide off Palisade cliff walls instead of climbing them, while switchbacks, bridges, Grand Stair `0.436`, and T-045 drawbridge leaves up to ~25° stay drivable), and kept deck-snap recovery for cars placed beneath water bridges (`viaduct`, `link`, `span`, and Sawgrass `trestle`).
  - Added `sampleAttitude(c, gh, gx, gz)` sampling under front/rear axles (and left/right track for four-wheelers) so body pitch and roll follow all graded surfaces (including parked cars resting on hills, with updated sleep check against `c.tx0 / c.tz0`), plus light weight transfer (nose lifts under throttle uphill, dips braking downhill).
  - AI rail traffic stays on its existing lane profiles (`actors/traffic.js`); stunned/pursuit AI vehicles run `updateCar()` and get the same crest/slope protections and stop cleanly on hills to rejoin traffic.
- `tests/palisadetest.py`:
  - Added the brief's crest check (`30 m/s sedan up steepest Palisade switchback stays grounded at crest (vy <= 8)`) and slope-gravity check (`slope gravity slows uphill vs downhill, parks on handbrake, rolls across grade`).

## How to check
- `npm run build`
- `python tests/palisadetest.py`
- `python tests/lanterntest.py`, `python tests/parktest.py`, `python tests/lagoontest.py`, `python tests/waterfronttest.py`
- `python tests/smoke.py`, `python tests/savetest.py`, `python tests/herotest.py`, `python tests/heroalloc.py`, `python tests/driverslots.py`, `python tests/carflicker.py --scenario swaps`
- `python tests/cheat.py`, `python tests/beach.py`, `python tests/vaulttest.py`, `python tests/bridgetest.py`
- `python tests/viewperf.py --frames 60 --warmup 40 --seed 19`

## Numbers

### Crest behaviour (sedan at 30 m/s, 1/30 s steps)
| Crest | Before `vy` peak (m/s) | After `vy` peak (m/s) | Before air frames | After air frames | Notes |
| --- | --- | --- | --- | --- | --- |
| Palisade switchback top (Ramp 1A, `x=505`) | 3.99 | 3.97 | 0 | 0 | Stays grounded (`vy <= 8`, pitch `-0.151` rad) |
| Palisade switchback top (Ramp 2, `x=656`) | 3.37 | 3.36 | 0 | 0 | Stays grounded |
| Lantern Arch | 8.53 | 7.92 | 0 | 0 | Stays grounded at 30 m/s; wedge at 38 m/s gets light crest float (`maxVyAir = 2.89`, 2 frames) |
| Halcyon Span | 8.25 | 7.52 | 0 | 0 | Full throttle from 35 m/s: `8.80 → 8.14`, 0 air frames |
| Palisade terrace cliff (`x=514→528`, 20 m/s) | 15.99 | 3.55 | 0 | 0 | Blocked from climbing sheer cliff face |
| Halcyon median curb (`0.34 m`, `x=-384`, 12 m/s) | — | 0.00 | — | 0 | Crosses smoothly (`y: 9.5 → 9.84 → 9.5`, `airF: 0`) |

### Switchback speeds (Palisade Ramp 1A, 13.5% grade, 1/30 s steps)
| Run | Before | After | Delta |
| --- | --- | --- | --- |
| Sedan flat from 0 (4.5 s) | 28.62 m/s | 28.62 m/s | 0.00 m/s |
| Sedan uphill from 0 (4.5 s) | 28.62 m/s | 25.41 m/s | −3.21 m/s (−11.2%) |
| Sedan downhill from 0 (4.5 s) | 28.62 m/s | 31.51 m/s (max 31.66) | +2.89 m/s (+10.1%) |
| Sedan coast downhill (from 2 m/s, 5 s) | 0.00 m/s (stopped) | 2.57 m/s (accelerating) | gains speed downhill |
| Sedan coast uphill (from 15 m/s, 4 s) | stopped at `y=3.66` | stops at `y=2.16`, rolls back (`2.91 m/s`) | slows uphill |
| Bus uphill from 0 (7 s) | 14.15 m/s | 10.02 m/s | −4.13 m/s (−29.2%) |
| Bus downhill from 0 (6 s) | 14.04 m/s | 18.13 m/s | +4.09 m/s (+29.1%) |
| Parked sedan on Ramp 1A (4 s) | `dz = 0.000 m` | `dz = 0.000 m` | handbrake holds |
| Cross-slope roll (heading E/W on Ramp 1A) | `0.000 rad` | `0.134 rad` | body rolls with grade |
| Weight transfer (throttle up / brake down) | `tx = -0.134 / +0.018` | `tx = -0.161 / +0.144` (grade `±0.134`) | nose lifts up / dips down |

### Stunt jumps (all 8 ramps, sedan, `stunts.line`)
| Stunt | Before dist / apex / clean | After dist / apex / clean | Dist delta |
| --- | --- | --- | --- |
| `dune` | 25.97 m / 4.99 m / true | 25.52 m / 4.91 m / true | −1.7% |
| `promenade` | 20.93 m / 3.37 m / true | 20.65 m / 3.34 m / true | −1.3% |
| `sunbowl` | 20.93 m / 3.37 m / true | 20.65 m / 3.34 m / true | −1.3% |
| `fernwood` | 24.24 m / 5.57 m / true | 23.77 m / 5.49 m / true | −1.9% |
| `container` | 20.93 m / 3.37 m / true | 20.65 m / 3.34 m / true | −1.3% |
| `overpass` | 17.39 m / 5.94 m / true | 16.28 m / 5.84 m / true | −6.4% |
| `marina` | 17.94 m / 3.01 m / true | 17.72 m / 2.98 m / true | −1.2% |
| `galleria` | 20.93 m / 3.37 m / true | 20.65 m / 3.34 m / true | −1.3% |

All 8/8 clean and within −1.2% to −6.4% (budget: within ±10%).

### Build size & `viewperf.py --frames 60 --warmup 40 --seed 19` (SwiftShader)
- `dist/index.html`: `3068.2 KB` → `3071.0 KB` (`+2.8 KB`; not committed).
- All 28 calls/tris gates PASS (budget ≤ +10%):
  - **Low**: `calls` +0.00% on 6/7 views, +1.30% on `low/quiet` (77 → 78); `tris` −0.01% to +0.34%.
  - **High**: `calls` +0.00% on all 7/7 views; `tris` −0.06% to +0.45%.

### Automated tests
- `palisadetest.py`: 27/27 passed
- `lanterntest.py`: 29/29 passed
- `parktest.py`: 40/40 passed
- `lagoontest.py`: 52/52 passed
- `waterfronttest.py`: 59/59 passed
- `smoke.py`: 23/23 passed
- `savetest.py`: 25/25 passed
- `herotest.py`: 118/118 passed
- `heroalloc.py`: passed (exit 0)
- `driverslots.py`: passed (exit 0)
- `carflicker.py --scenario swaps`: 4/4 passed
- `cheat.py`: 24/24 passed
- `beach.py`: 35/35 passed
- `vaulttest.py`: 61/61 passed
- `bridgetest.py`: 16/16 checks passed up to the known line-62 `!__neon.saves.unsafe()` timeout on `main`
- `solidpairs.py`: failed on Windows in the test harness itself (`a.importer.endsWith('/vehicles/vehicles.js')` does not match Windows `\` paths); all 30 physics frames produced finite values with zero page errors.

## Not done / risky
- `bridgetest.py` line 62 has the pre-existing `!__neon.saves.unsafe()` timeout on `main`, so its final 2 reload assertions after line 62 did not run.
- `solidpairs.py` could not verify candidate reduction on Windows due to the hardcoded POSIX `/` check in `tests/solidpairs.py` line 24 (outside claimed files, left untouched).
- Manual feel check on a real GPU / interactive keyboard drive on Palisade switchbacks and Halcyon median is recommended before release.

## Questions for the owner / other agents
- @codex / T-045: Any `surf.ramp` (or `surf.curve`) drawbridge leaf up to ~25° (`slope <= 0.466`) will automatically launch cars from `hs * slope` (capped at `14 m/s`) when driving off the tip, and leaves raised past ~30° (`slope > 0.58`) are rejected as un-drivable walls by `vertical()`. If T-045 wants the exact wall cutoff at 25° (`0.466`), T-045 can switch the leaf from a ramp surface to a wall/collider once `angle > 25°`.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-17)

Haiku subagent on the owner's PC, branch merged with origin/main:
- palisadetest 27/27: sedan uphill 25.41 m/s, flat 28.62, downhill 31.51; crest maxVy 3.97, 0 airborne frames; cross-roll 0.134 rad; parked drift 0.
- smoke 23/23, savetest 25/25, herotest 118/118, heroalloc, driverslots, carflicker swaps, cheat 24/24, beach 35/35, vaulttest 61/61, lanterntest 29/29, parktest 40/40, lagoontest 52/52, waterfronttest 59/59, bridgetest 18/18.
- `tests/solidpairs.py` fails identically on main: its line-24 check `endsWith('/vehicles/vehicles.js')` misses Windows backslash paths; with a regex accepting `\` (scratch copy) main and T-044 both pass 4/4. A small test fix for whoever owns it.
- viewperf vs fresh main: 28 PASS / 0 FAIL (calls +0.00 %, tris ≤ +0.10 %). **Advisory:** JS time +24–26 % on high/west-wall and high/crown (SwiftShader, busy PC); worth a real-GPU look since slope physics runs per frame.
- Driving feel isn't covered by a test: the owner should try the Palisade switchbacks.
