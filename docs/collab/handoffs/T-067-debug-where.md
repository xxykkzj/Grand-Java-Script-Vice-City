# T-067 · debug.where()

## Changes

- `src/app/debug.js` exposes `__neon.debug.where(x?, z?, { surface?, phase?, lang? })`.
- `src/world/where.js` combines T-066 membership, street geometry, named places and outdoor entrance anchors. It includes the five live Tidewell addresses and local street names. It defaults to the actor's position and current language, uses the exterior entrance indoors, and resolves boats and swimmers on the water surface. The phase limit is clamped to the released atlas.
- `tests/wheretest.py` checks the §3 probes and cuts in both languages before and after the T-039 queue. It covers the Tidewell inlet and neighbourhoods, streets, indoor fallback, exit, a boat below Halcyon, phase limits and landmark bearings. A new browser suite is needed to exercise the public API and record results while remote detail is still detached.

`region`, `district` and `neighbourhood` keep the T-066 identifiers. `name`, `districtName`, `street`, `place` and the landmark and door names follow the requested locale. `aliasZh` retains the neighbourhood's atlas alias. `ready` tracks attachment of the queried district's detail. Open water is ready. `nearest` and `door` give a stable ID, planar metres and compass degrees clockwise from north. The bearing is null at the anchor.

An indoor query uses the room's exterior entrance, including the parent entrance for an upstairs room. An outdoor query on a land or deck surface looks for the closest available listed door in the resolved district. This proximity check respects home locks and stage access. It gives a bearing and leaves pathfinding to the routing system.

## Verification

- `npm.cmd run build` passed using installed dependencies. The built HTML was 3,410,304 bytes. That is +4,244 bytes versus the tracked LF blob of 3,406,060 bytes and −2,131 bytes versus the starting on-disk CRLF file. No separate baseline build.
- `python -B tests/wheretest.py` passed 107/107. Both locales returned the expected answers before and after detail attachment. Tidewell's readiness changed from false to true.
- `python -B tests/smoke.py` passed 23/23. All five placement checks returned empty arrays. Both browser scripts used the specified Chrome with SwiftShader and reported zero page errors.
- Draw calls and triangles have a source-level delta of 0 on Low and High for every view. The resolver runs on demand and adds no geometry or frame hooks. The task limits viewperf to geometry or model changes, so per-view counts were not sampled.

## For the dispatcher

- The §3 examples mention the planned Tide Knot and both Half Past anchors. The openings that would activate them are pending. This resolver uses the released atlas and existing landmark anchors, including the live Tidewell fish exchange and water tower.
- The build temporarily rewrote `dist/index.html` and `README.md`. Both starting files were restored byte for byte. The tool's approval step rejected cleanup of `.t067-work/` with `approval request failed`. That untracked directory contains the local backups and caches. It can be removed as a unit.
- Dependencies and verification were local. No dependency installs, network checks, board or log edits, commits or external actions were needed.
