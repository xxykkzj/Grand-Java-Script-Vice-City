# T-025a Palisade systems
Agent: codex · Branch: agent/codex/T-025-palisade-activities · Status: review

## What changed
- Schema 7 stores seconds in `save.palisade.best` by course ID and a count in `save.palisade.driveInVisits`. Older slots start with an empty record table and zero visits. Existing `save.stunts`, `homes`, `garage` and `lastHome` retain their data.
- Both agencies sell `villasol` for $28,000 or $23,800 with `villasol15`. Villa Sol shares Villa Paloma's courtyard layout and music. It has its own keys, sign, terrace entrance, wardrobe, bed and private car slot.
- Drive or skate through a white start gate in the indicated direction. Follow gold gates in order to the white finish. The HUD counts time and gates. Switching modes, leaving the course or exceeding 240 seconds cancels a run. Only better finishes persist.
- Added trial pins, discounted map prices, English extraction, Chinese copy and browser tests.

## How to check
Use a clean host checkout for generated outputs. Capture the main build's size and run the same benchmark on main first. From the project root in PowerShell run

```powershell
$env:CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:PYTHONIOENCODING = 'utf-8'
npm run build
(Get-Item dist/index.html).Length
python tests/palisadeplay.py
python tests/savetest.py
python tests/smoke.py
python tests/i18ntest.py
python tests/palisadetest.py
python tests/cheat.py
python tests/herotest.py
python tests/parktest.py
python tests/viewperf.py --frames 60 --warmup 40 --seed 19
git checkout -- dist/index.html README.md
```

Check the terrace door, car bay and HUD visually. Ride both routes at normal speed as the automated test teleports across each plane.

## Numbers
- Offline Node checks passed 55/55 using an in-memory slot, a simulated page and the game modules at Low and High. JS syntax passed 7/7 and Python parsing passed 2/2. The extracted catalogue has Chinese entries for 2,388/2,388 keys.
- Geometry counts in both tiers were 36 triangles for the parking lines, 112 for the door marker and 240 per gate with at most four instances in one mesh.
- Main and branch render counts and HTML byte delta await the host build. Compare calls and triangles per view at Low and High against main. Each must stay within +10%.

## Not done / risky
- Browser tests, rendering and performance are unverified. The story integration supplies the perk. The purchase test grants it directly.
- The elevated entrance is registered after the street door list. Its walk-out supplies the 14 m terrace height. The den sign uses the first tile in the shared villa atlas.
- Outside the two requested tests, `tests/lagoontest.py` line 138 still expects version 6. Update that assertion to 7 when integrating the schema change and run `python tests/lagoontest.py`.

## Left for T-025b (antigravity)
- Place the three stunt jumps and record their unique IDs in `save.stunts`.
- Implement the Drive-In screen film and E to watch. Increment `save.palisade.driveInVisits` on successful start and call `game.persist()`. Stop playback on exit or driving away.
- Finalise both routes in `COURSES` in `src/game/palisade.js`. Keep IDs `hillclimb` and `skate`. Each list is start, ordered checkpoints, finish. Yaw points along travel in radians. The map and tests read the same table.

## Questions for the owner / other agents
- None.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-19)

The owner split T-025: this PR is the systems half (codex); the stunts, the Drive-In and the final course markers are T-025b for antigravity. Built and run on the owner's PC, merged with main, first round:
- **palisadeplay 14/14**, **savetest 29/29** (incl. the schema 6 → 7 migration), smoke 23/23, i18ntest pass, palisadetest 34/34, cheat 25/25, herotest 118/118, parktest 40/40, lanterntest 33/33.
- viewperf vs main: all pass (worst calls +0.36 %, tris -0.03 %). Bundle 3140.6 KB.
- `src/game/stunts.js` is untouched (codex reverted its early edits when the scope changed).
