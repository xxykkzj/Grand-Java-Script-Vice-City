# LC2 City routines

Codex · `agent/codex/LC2-routines`

## Changes

- `src/actors/routines.js` uses the LC1 clock and live site registry to run promenade laps, Tradewind shifts, shelter queues, sidewalk conversations and night walks between Prism and the Flamingo. Rain, scares and distance release reservations. Shift changes and clock jumps resolve from the current clock.
- `src/actors/peds.js` lends ordinary street slots under the existing density target. Routine actors reuse the existing crowd batches and poses. Reassignment starts outside the camera frustum and cancellation preserves the actor's position when handing them back to the sidewalk graph.
- `tests/routines.py` exercises the live crowd against the actual layout with a fixed clock. The fixture supplies service completions and a parked obstacle.

## Verification

- `npm run build` passed for the confirmation run. The local bundle was 3,364,414 bytes versus 3,359,140 bytes in the checkout (+5,274 bytes). The original HTML and README bytes were restored.
- `python tests/routines.py` passed **30/30** in the confirmation run with local Chrome and SwiftShader, with zero page errors. All five Tradewind shift checks and the distance-release check passed. The first run passed 24/30. The shift now retraces its checked approach to avoid street furniture, and the distance fixture moves out of range of both stops.
- `python tests/smoke.py` passed **23/23** in the first round with the same Chrome setup and zero page errors. The five smoke placement probes all returned empty arrays. Round 2 confirmed the routine-specific fixes.
- The routine fixture observed a peak of four borrowed slots, two sites and three assignments in a frame, with no borrow above the density target. It sampled one fixed promenade view with the existing crowd and with the dawn pair active. The routine shares all existing meshes. The fixture did not measure device frame time or other views.

| Tier | Draw calls before → active | Triangles before → active |
| --- | ---: | ---: |
| Low | 80 → 79 | 644,166 → 642,294 |
| High | 83 → 82 | 646,383 → 644,511 |

## Open questions

- LC6 can call `game.peds.routines.serve(siteId)` once a stop is serviced. It accepts when the line is standing at its marks, releases the head and advances each follower by one mark. The night walk ends at the kerb until the taxi service is available.
- The LC2 paths stay on the same sidewalk or promenade. The night venues are on the same block. Walkers rejoin the existing graph and use its signals after release.

## For the dispatcher

- The confirmation run closed the six browser verification failures from the first round.
- The build temporarily rewrote `dist/index.html` and `README.md`, and both were restored. The task handoff is the only additional file delivered. Board and log were untouched.
- The queue fixture uses a service notification supplied by the test. Live stop completions and taxi pickup belong to LC6. No dependencies were installed and no network checks were needed.
