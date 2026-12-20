# TW9 · Tidewell everyday play

Codex · `agent/codex/TW9-tidewell-play`

## Changes

- `src/game/tidewell.js` binds outdoor counters, the First Light dawn alarm, the two-way water tower lift, the South Wash seat and TW7's wildlife to the registered district.
- `src/game/places.js` exposes counter anchors to the shared place lookup, opens the outdoor menus and supports an elevated outdoor arrival.
- `src/game/venues.js` adds the repair quote, fish exchange, First Light desk and burger window menus. Food uses the shared charges, healing and refresh behavior.
- `src/vehicles/boats.js` repairs the active hull through the common condition reset and supplies the berth and quay touch actions through the existing context buttons.
- `src/main.js` wires the interaction and wait keys.
- `src/app/loop.js` ticks seat waits and updates wildlife after camera culling.
- `src/app/hints.js` presents Tidewell actions alongside the existing keyboard hints.
- `tests/tidewellplay.py` covers keyboard and touch interactions, service guards, the gallery, seat waits, wildlife and draw cost.

The current prices are $75 for repairs, $12 for the fish plate, $5 for lemonade, $14 for the burger meal and $7 for the shake. Stopping the active boat within the berth enables F or **Repair**. E retains its normal helm function. First Light sets the clock to 06:06 through the existing fade and leaves the player at the public desk. The South Wash seat uses a ground-sitting pose and the standard sunset and night hours of 19:30 and 22:00.

The TW9 task row explicitly includes gallery return. The E action takes the player to TW6's existing deck at 18 m and back to a ground point south of its footprint. No new world geometry or collider was authored for it.

Tidewell creates TW7's three batches at close range once district detail is attached. TW7's own distance checks pause individual routes. Outside the district cull and a 40 m margin, the lifecycle releases the batches and their resources. TW10 can read the current instance through `game.tidewell.fauna` and call `sightable()` when it exists.

## Verification

The local build completed using `npm.cmd run build`. The generated HTML was 3,403,017 bytes, up 42,449 bytes from the tracked worktree file. The build replaces the tracked bundle with a fresh build of the entire source tree, so this delta can include earlier source changes. The browser tests use Chrome with SwiftShader.

- `python -B -u tests/tidewellplay.py` passed 31/31 after fixing the test's touch helper. The first attempt reached 12 passes and stopped when the seat button disappeared between separately dispatched pointer events.
- `python -B -u tests/smoke.py` passed 23/23 in one run. All five placement checks were clean. Both completed browser runs had zero page errors.
- The feature test rendered the same scene with the resident wildlife batches hidden and visible at each of the five D-006 views. Each of the 10 tier/view combinations added 2 calls and 1,968 triangles. Peak growth was 1.89% in calls and 0.30% in triangles. TW7's full local batch count is 3 calls and 3,584 triangles.

| View | Low calls / triangles before → after | High calls / triangles before → after |
| --- | --- | --- |
| East | 107 / 659,385 → 109 / 661,353 | 107 / 660,555 → 109 / 662,523 |
| Auction | 110 / 1,028,476 → 112 / 1,030,444 | 110 / 1,029,646 → 112 / 1,031,614 |
| Lagoon | 123 / 1,055,365 → 125 / 1,057,333 | 123 / 1,055,365 → 125 / 1,057,333 |
| South | 130 / 1,053,441 → 132 / 1,055,409 | 130 / 1,053,441 → 132 / 1,055,409 |
| Tower | 106 / 658,961 → 108 / 660,929 | 106 / 660,131 → 108 / 662,099 |

## For the dispatcher

- TW10 owns camera, album, and map integration. TW11 owns story and jobs. The burger place lookup accepts both `twWindow` from TW4's visit and `twBurger` from the town anchors.
- TW12 owns English extraction and translation review. No generated string index was added to the TW9 file claim.
- The handoff is the only additional delivery file. The generated HTML and README were restored byte for byte after the browser checks.
- The draw sample isolates the wildlife increment. The cumulative TW1 gate and phone timing remain open for the later acceptance pass.
- The service prices and the use of a ground seat are TW9 choices. There are no blocking design questions.
