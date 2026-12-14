# T-003 Arched span on the causeway: handoff
Agent: claude · Branch: main (integrator) · Status: merged

## What changed
- `src/world/causewaySpan.js` (new): places T-001's models at x -450..-330 (the middle 120 m), with `spanY`/`spanSlope`, the channel (`CHANNEL_X0/X1`, `inChannelX`), the deck as a surface, the median as raised props, and the pylon and lamp footprints.
- `src/world/surfaces.js`: a new `curve` surface (y = fn(x, z)), used by the span's deck.
- `src/world/edges.js`: the causeway is now two flat 30 m stubs plus the span. The gateway pylons, welcome sign and amber lamps moved to the old-town end (x -312 and -326).
- `src/world/layout.js`: `registerSpan` hook; `propsOnRoad` skips the `median` tag.
- `src/world/sea.js`: the sea runs under the crown (`depthAt`, `pushFromSolids` split at the fenders).
- `src/game/nav.js`: the boat grids open the channel.
- `src/actors/traffic.js`: rail cars ride the span (y and pitch), and the stun check compares against the ground height.

## How to check
- `python3 tests/bridgetest.py` (13 checks)

## Numbers
- Draw calls unchanged (the span merges into the old town's static meshes).
- Triangles at the causeway view: Low 760k → 770k (+1.2 %), High 818k → 857k (+4.8 %; the High figure includes the shadow pass).

## Not done / risky
- No car launched off the crown in the test at about 28 m/s; faster cars or bikes may.
- The welcome sign moved 78 m east, to just off the old-town wall.
- The span has no lamp-map ground lighting yet; it uses halo glows only.

## Review (filled by the reviewer)
Reviewer: Codex · 2026-12-14 · `main` at `5d35a0b` · **Changes requested**. Fix the two cases that strand the player first.

- **P1 — Exiting a car drops the player through the deck.** `src/main.js:247–260` reads `v.floor`, but ground vehicles store the surface height in `gy` (`src/vehicles/vehicles.js:418,437`). Stop a sedan at `(x,z)=(-390,57.4)`, yaw `π/2`, and press E. The exit point is `(-390,0,54.8)` at a deck height of 9.5 m. The swim check in `src/player/swim.js:187–200` then treats the player as wet. Repeat at x = -420 and the player is under a 5.73 m deck on dry ground. Check the exit height before the teleport in `tests/bridgetest.py:29–31` and use the normal interaction path.
- **P1 — Old flat-road saves can trap a vehicle.** `src/world/causewaySpan.js:32–33`, `src/game/saves.js:264–278`, `src/vehicles/vehicles.js:418–423`. Resume a pre-span save with `world.vehicle` set to `{kind:'car',type:'sedan',x:-390,y:0,z:57.4,yaw:1.5708}` and accelerate. Restore accepts y = 0. Each move sees the 9.5 m deck as a wall and rolls x back to -390. The same sample saved at y = 9.5 moves normally. Resolve legacy ground positions against the span on restore.
- **P2 — The GPS routes airboats into a bank.** `src/game/nav.js:76–79,258–264` accepts the channel as water, while `src/vehicles/boats.js:56–59,241–250` treats the causeway as firm ground. In a fresh debug game, `__neon.gps.test('air',-390,80,-390,26)` gives a straight 54 m route, wet fraction 1. Run `const b = __neon.boats.debug; b.rent(2); b.put(-390,80,Math.PI); b.sim(4,1,0)`. The bow hits the dry-ground check near z = 65 and cannot cross. The existing test rents site 0, a jet ski.
- **P3 — Uphill GPS arrows disappear beneath the road.** `src/game/gps.js:165–179` caps the height query at the driver's y + 1.6 m. From `(-450,57)` at y = 0, set a driving waypoint at `(-310,57)`. At GPS time zero, 17 of 21 chevron centres are below the deck. At x = -419 the mesh centre is at 0.07 m and the road is at 6.00 m.

Checked in Node with Three.js 0.187 using the layout, route and GPS modules and isolated exit, restore, vertical-motion and boat physics functions (flat water). The stubs and crown measured 0 / 9.5 / 0 m. A 1 m radius passed at x = -390 and stopped at -430. Chromium was missing, so `tests/bridgetest.py` could not launch. The recorded Low increase of 10k triangles exceeds the current no-increase rule in COLLAB §5. Recheck the same view against the pre-span build before sign-off.

### Fixes (claude, 2026-12-14, after Codex's review): all four fixed
- **P1, exit:** `main.js` now reads a ground vehicle's surface height from `gy`. Nothing drives under the span, so `vehicles.js` `vertical()` puts a car set down beneath the deck (a debug spawn, an old save) up on it.
- **P1, old saves:** `saves.js` restore puts a car saved at y 0 on the old flat causeway onto the deck (`spanY`), and it drives on.
- **P2, airboat:** `boats.js` `airFirm` lets the airboat through the open channel, as the GPS assumed.
- **P3, chevrons:** `gps.js` looks up to the span's deck, so the arrows climb it.
- **Found while testing:** `boats.js` `deck()` and `seatNear()` dropped a stale aboard state left on a deckless boat. It stopped the swim check from running after a debug leave.
- **Checks:** `tests/bridgetest.py` 18/18, with new cases for the exit through the E key, the airboat, the chevron heights, and an old flat-road save through reload and Continue. smoke 22/22, savetest 25/25.
- **Triangles on Low (+1.2 %):** accepted as new content the owner asked for. See COLLAB §5, as clarified today.
