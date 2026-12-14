# T-007 The glowing lagoon: Sawgrass nights

Sawgrass Key has a lagoon (`LAGOON` in `src/world/park.js`; reeds around it in `parkWorld.js`). At night its water should glow cyan-blue where something moves through it: a boat's wake, a kayak paddle, a swimmer, jumping fish. Faint motes drift above the reeds, and a ranger line or album entry rewards finding it.

## Do
- **The glow:** an additive glow layer on the lagoon only (the sea elsewhere stays as it is). It brightens along recent wake points (boats: `src/vehicles/boats.js` wakes; the swimmer: `src/player/swim.js`), fades over a few seconds, and is visible from about 21:00 to 04:30 game time.
- **Ambient life:** about 200 motes (one InstancedMesh or Points) over the reeds at night, plus a few fish jumping with a ripple.
- **Low budget:** none of it may cost anything by day; at night it stays within +10 % per view on Low.
- **Reward:** an album entry or a Sunny line (`src/game/parkAlbum.js`, `src/game/parkLines.js`) the first time you paddle through it at night.

## Done when
- A new `tests/lagoontest.py` checks that by day the layer is hidden with no extra draw calls, and at night it is visible and a kayak run brightens it.
- `parktest.py` 35/35; viewperf numbers in the handoff.
- At most 2 night screenshots.

## Files
New: `src/world/lagoonGlow.js`, `tests/lagoontest.py`. Hooks: `src/world/parkWorld.js` (one import and one update line), `src/game/parkAlbum.js` or `parkLines.js` (one entry).
