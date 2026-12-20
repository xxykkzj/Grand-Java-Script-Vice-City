# LC5 · One life tick

Codex · `agent/codex/LC5-life-tick` · ready for review

## Changes

- `src/main.js` creates one clock per world after the two actor pools exist.
- `src/app/loop.js` samples LC1 from the environment after player movement and before traffic. It advances LC2 then LC6 once with the same simulation delta. The two existing actor hooks stand down through the crowd pass and remain available for independent actor steps. Pause and arrival hold retain the last sample. Direct jumps release old service vehicles even within the same shift. Targeted fast-forward releases them once and suspends scheduling until arrival. No replay or save fields.
- `src/app/debug.js` adds `__neon.debug.life()` with the calendar, LC4 notices, ticks, jumps, role counts, rosters, service cars, holds, completions and work. Detailed snapshots allocate only on request. Work counts LC2 assignments and the number of plans LC6 visits per update, including off-duty plans. Bay occupancy probes are separate and internal to LC6.
- `tests/lifeclock.py` covers the integrated order and the actual save, page reload and Continue path. Earlier actor fixtures step each pool separately and cannot catch a second update in the same rendered frame. The fixture supplies a bus, points the camera away from the shelter and simulates the progressive guard for one held frame.
- `docs/collab/handoffs/LC5-life-tick.md` records the integration and checks.

## Checks and numbers

- `npm run build` passed 1/1 via npm.cmd. HTML measured 3,441,636 → 3,440,784 bytes on disk (−852). With LF on both sides, 3,435,261 → 3,440,784 (+5,523).
- Local headless Chrome with SwiftShader, one run each in sequence. `python tests/lifeclock.py` passed 24/24 with zero page errors. Observed 14 frames before reload and 47 afterwards. One clock sample before each positive-time traffic pass. Peak 3 assignments and 4 plan checks in both segments, within the 3/5 limits. One three-person queue and one bus at Sunburst, no duplicate owners. A jump within the shift dropped the trip and advancing across midnight completed no missed stops or routines.
- `python tests/smoke.py` passed 23/23 with zero page errors. Footprints, roads, doors, beach and parked vehicle checks all returned empty arrays.
- Before → after, role passes per ordinary frame 1 → 1 and service passes 1 → 1. Both now precede traffic. No new geometry or models. Low and High have zero added meshes or draw submissions from the clock. No viewperf under the geometry-only rule, so actual per-view calls and triangles and the 10% limit were not measured.

## Open questions

None. LC2 retains its 0.25 s planning cadence on return from a jump. LC6 retains its dispatch interval. The clock does not force an immediate refill.

## For the dispatcher

- No dependency install, network access, phone checks or changes to the save schema. Only the requested build and two suites ran. No other outstanding verification in scope.
- Build temporarily rewrote `README.md` and `dist/index.html`. Both restored byte for byte. No other tracked changes outside the claim and this handoff. Board and log untouched.
- Automatic approval rejected cleanup of the untracked project-local `.lc5-runtime/` directory. It holds two verified backups and build caches (4,528,931 bytes total). Exclude it from staging and discard it separately.
- Both actor modules already schedule themselves, and both are outside the LC5 claim. The frame guard in `createLifeClock` preserves their standalone entry points. If those hooks later move into the loop permanently, remove the guard at the same time. No other brief gaps.
