# LC6 · Road services

Codex · branch agent/codex/LC6-road-services

## Changes

- `src/actors/services.js` assigns one existing vehicle per service. The delivery van uses the Sunburst apron from 07:00 to 10:00. The bus loops between LC1's two Back Avenue 2 shelters from 05:00 to 23:00, with the Sunburst stop preferred around 06:50 and 21:10. The taxi serves the Prism and Mirabel kerbs from 19:00 to 02:00. Patrols work the Starboard and Tradewind beats from 12:00 to 14:00.
- `src/actors/traffic.js` routes through the lane graph, checks pull-ins, brakes for the existing lift bridges and releases service ownership on interruption. The carjack animation releases reservations as it starts. The service can leave the existing fleet and pedestrian caps in place because every assignment borrows existing slots. `game.traffic.services.snapshot()` exposes service cars, checked bays, holds, completions and interruption counts.
- `tests/services.py` advances the real traffic step and bridge controls at a fixed timestep. Each service is exercised at a clear bay and a blocked bay, during a chase, during player takeover and while a bridge lifts. The taxi fixture also checks a waiting wave and restoration of its timer.

## Verification

- `npm run build` passed with the installed dependencies. The local HTML grew from 3,412,435 to 3,414,343 bytes (+1,908).
- `python -B tests/services.py` passed 27/27, with zero page errors, using local Chrome with SwiftShader. The first run passed 13/25 and exposed two pull-ins too close to a junction. The first confirmation hit a fixture error when the carjack animation alarmed the mocked taxi rider. The final run confirmed the berth and fixture fixes.
- `python -B tests/smoke.py` passed 23/23 in one run with local Chrome and SwiftShader. All five placement checks returned empty arrays and there were zero page errors.
- Added models and geometry are both zero. The service checks use the existing spatial grid and at most one bay occupancy query per service step. Dispatch checks run every 0.5 simulation seconds and cache static pull-in clearance. Low and High view deltas for the changed fleet mix were unmeasured under the brief's geometry-only viewperf rule.

## For the dispatcher

- Bus dwell completion calls LC2's `routines.serve(siteId)`. Taxi dwell accepts a nearby night-routine wave at Prism and can use a nearby ordinary walker at Mirabel. The fixture covers the Prism wave. The full Mirabel pickup, complete bus loop and the end-to-end clerk transfer were outside the fixture.
- The completed dwell records delivery. A visible slip exchange needs a driver presentation hook. Bus and taxi completion advance the existing pedestrian routine or release its waiting timer. Visible boarding, transporting the rider and toggling the baked taxi roof light need crowd and vehicle hooks outside the claim. LC5 can read the traffic snapshot for its counters and LC7 can use its delivery and stop completions. The traffic update provides the runtime entry point.
- Build temporarily rewrote the HTML and music credits. Both files were restored byte for byte. The three claimed implementation and test files and this handoff are ready for integration. Dependencies and Chrome were already installed. All checks ran offline.
- The untracked `.lc6-runtime/` directory contains the local build cache and the original HTML and README backups. Command approval rejected its cleanup, so the directory can be discarded separately after the handoff.
