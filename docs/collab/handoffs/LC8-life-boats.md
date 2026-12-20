# LC8 · Scheduled bay traffic

Codex · `agent/codex/LC8-life-boats` · ready for review

## What changed

- `src/vehicles/boats.js` reads the existing LC5 clock, jump count and skip flag during the boat pass. The ferry leaves its western waypoint at 06, 12 and 18. The fisher leaves at 05 and 15. Each sails one circuit, slows on approach and turns at its original berth to face outbound. The two sailboats, Marigold and the cruises retain their own loops. No new save fields.
- `tests/lifeboats.py` exercises two complete days at 20 Hz. The existing Tidewell test steps the four routes directly with the frame loop paused, so it cannot check dispatch, waiting or returns. The new replay also checks clock skips, a player in the way, a shallow bow with a deep keel and a closed leaf.
- `docs/collab/handoffs/LC8-life-boats.md` records the decisions and local results.

## Checks and numbers

Local Chrome with SwiftShader, one run each in sequence. All three browser suites reported zero page errors.

- `npm.cmd run build` passed 1/1. HTML on disk went from 3,579,981 to 3,576,574 bytes (−3,407). With LF on both sides it went from 3,573,553 to 3,575,906 bytes (+2,353).
- `python -B -u tests/lifeboats.py` passed 23/23. The player held the first departure for four seconds. Both boats returned every evening and neither called a lift on its usual course. The separate Driftwood approach issued one normal horn request through `onHorn`, held through warning and opening, and cleared the open span. The shallow-water fixture moved the ferry back to deep water to verify retry within the same slot.
- `python -B -u tests/tidewellboats.py` passed 26/26. All 24 five-lap scenarios passed at 20, 30 and 60 Hz with and without a player ahead. Minimum swept Tidewell clearance was 25.67 m. Minimum depths were 1.83 m for the ferry, 2.39 m for sailA, 2.17 m for sailB and 2.03 m for the fisher.
- `python -B -u tests/smoke.py` passed 23/23. All five placement probes returned empty arrays.

| Scheduled boat | Circuits in 48 h | Last return each day | Minimum sampled depth | Draft + 0.20 m | Peak speed |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ferry | 6 | 23:26 | 2.80 m | 1.60 m | 7.0 m/s |
| Fisher | 4 | 18:18 | 2.03 m | 1.10 m | 2.6 m/s |

The replay sampled each oriented footprint at up to 2 m spacing. Maximum corner travel stayed within 0.45 m per step. Runtime checks reuse a padded depth grid until translation plus the turn can take a corner past its edge.

The fleet still has four route boats (4 → 4). No meshes or draw batches added on Low or High. No viewperf under the geometry-only rule. Actual per-view draw calls, triangles, the 10% gate and the proposed 0.03 ms CPU cost were not measured.

## Open questions

None blocking. The brief leaves the retry window open. A blocked boat retries every 0.25 simulation seconds during its departure hour. A time jump or the end of that hour cancels a pending departure. Boats already sailing finish at normal speed and skip any intervening slots.

## For the dispatcher

- Both service routes run clear of the bascules. The bridge test temporarily gives the fisher an approach to the real Driftwood span. No production route changes or forced lifts were needed.
- No outstanding requested checks, dependency installs, network access or changes needed outside the claim. The build temporarily rewrote `dist/index.html` and `README.md`. Both original SHA-256 hashes were verified after restoration. Board and log untouched.
