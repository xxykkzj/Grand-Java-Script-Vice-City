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
-
