# TW11 · Tidewell story handoff

Codex · `agent/codex/TW11-tidewell-story`

## Changes

- `src/game/story.js` registers the Tidewell cast, landmarks, barks and the three sequential side jobs after Solano Regatta. The bow and tide-mark aims match the built landmarks.
- `src/game/story2.js` gives the TW4 steps their runtime options for the handheld camera, First Light dawn wait and reload checkpoints.
- `src/game/jobs2.js` stages Kit Keel, Dot Pike and Nell Dial at the existing counters and adds the Penny Whistle bow lettering. It plays the baseline, completion-gated and local ambient lines. The two framed shots use the shared shutter and advance independently of album progress.
- `src/game/missions.js` restores the active Tidewell leg and completed route rings when continuing after a tab reload. The timer resumes from the last recorded ring. The existing retry returns Skye to First Light after the completed dawn wait. Completed jobs and cash use the existing save and reward path.
- `tests/tidewellstory.py` exercises the three jobs through the indoor doors, outdoor keyboard and touch counters, route rings, camera shutter and wake-up call.

## Verification

- `npm.cmd run build` passed locally. Generated HTML was 3,438,807 bytes, up 8,381 bytes from the original worktree file. That comparison includes any earlier source changes already on the branch.
- `python -B -u tests/tidewellstory.py` passed 54/54 on local Chrome with SwiftShader. The first run passed 32 assertions before timing out on a repeated touch input. The test now waits for the virtual key to release before another tap.
- `python -B -u tests/smoke.py` passed 23/23 in one run. All five placement checks were clean. Both completed suites recorded zero page errors.
- The feature test rendered the same camera and scene with the three Tidewell actors and the bow lettering hidden and visible. Each view passed on both graphics settings. Draw calls increased by at most 3.70% and triangles by at most 0.36%.

| View | Low calls / triangles before → after | High calls / triangles before → after |
| --- | --- | --- |
| Yard | 123 / 1,056,904 → 125 / 1,058,292 | 123 / 1,056,904 → 125 / 1,058,292 |
| Inlet | 81 / 762,400 → 84 / 765,174 | 81 / 762,400 → 84 / 765,174 |
| Exchange | 110 / 1,036,352 → 111 / 1,037,738 | 110 / 1,037,522 → 111 / 1,038,908 |
| Court | 67 / 629,241 → 68 / 630,627 | 67 / 629,241 → 68 / 630,627 |

## Open questions

- The road test samples all three rings in order and forces a timer failure. The full drive with a Lagoon lift delay still needs a timed playthrough.
- The TW4 theme is an instrumental brief. The delivered story uses the existing soundtrack.

## For the dispatcher

- Verified in the TW11 worktree with the existing camera. Combined TW10 album behavior remains outside this run. The Chinese dialogue uses TW4's existing translations. TW12 can refresh the generated English source references.
- The active job record uses tab session storage. Completed jobs persist through the existing version-7 profile and save export.
- This handoff is the only additional delivery file. The build rewrote the generated HTML and refreshed README. Both original files were restored byte for byte.
