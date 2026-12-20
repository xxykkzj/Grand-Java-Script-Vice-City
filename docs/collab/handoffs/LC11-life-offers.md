# LC11 · Tidewell live offers

Branch `agent/codex/LC11-life-offers`.

## Changes

- `src/game/jobs2.js` applies `tidewellOfferOpen` to `J.sideOpen()`. The giver, minimap, big map and GPS objective selection all use that list. Continue uses `J.resumeSide(id)`, which shares the chapter, prerequisite and completion checks.
- `src/game/missions.js` restores the accepted job through `J.resumeSide(id)`. Active visits can still advance after hours.
- `src/actors/routines.js` borrows two street pedestrians for the Thursday 05:00–07:00 exchange gathering. The calendar selects the auction steps in clear weather or the covered counter in rain. The routine releases the group and uses the new location when the cue changes. Storms cancel the gathering.
- `tests/lifeweek.py` checks the live counter, map and GPS for all three offers and exercises the gathering at both locations, in a storm and outside its schedule.
- `tests/tidewellstory.py` reloads at 23:00 with a road ring already recorded, completes the accepted market visit after hours, and sets noon before taking the next offer.

## Verification

- `npm.cmd run build` passed 1/1.
- `python -B -u tests/lifeweek.py` passed 58/58.
- `python -B -u tests/tidewellstory.py` passed 73/73. Continue kept the checkpoint, next ring and time bonus after closing.
- `python -B -u tests/smoke.py` passed 23/23. All five placement probes returned `[]`.
- The browser runs used installed Chrome with SwiftShader and reported zero page errors.
- The new gathering uses slots in the existing fixed-size street crowd batches. The change adds 0 draw calls and 0 submitted triangles on Low and High by construction. No per-view comparison was run for LC11 under the geometry-only test rule. The eight existing TW11 staff and prop budget checks passed.
- The fresh HTML was 3,586,193 bytes versus 3,591,427 in the worktree copy. With LF on both sides, 3,584,999 → 3,585,525 bytes (+526). The build outputs were restored from byte-for-byte copies.

## Open questions

None.

## For the dispatcher

- The brief left active-visit hours open. LC11 applies service hours to new offers, so accepted visits can still finish at 23:00. The next offer appears during its own service hours.
- The big map and GPS already use the shared offer list. The build temporarily regenerated `dist/index.html` and `README.md`, and both originals were restored. All delivered changes are in the claimed files and this handoff.
- No unverified dependency or network work.
