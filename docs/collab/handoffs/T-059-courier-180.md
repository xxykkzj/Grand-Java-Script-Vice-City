# T-059 · Courier at 1.80 m

## What changed

- `src/player/player.js` owns the courier geometry. One uniform root scale converts the 2.1095-unit neutral rig to 1.80 m, wheels to cap button, including clothing and joint motion. No changes to shared actor geometry. Converted driver offsets to metres and kept the tilted bike hip over its saddle.
- `src/player/camera.js` preserves subject size and framing in both chase views. The first-person eye and photo eye already fit the new head.
- `src/player/swim.js` scales floating poses about the waterline and uses scaled hip and head offsets for breath. The beach depth rules stay in world metres (enter swim above 1.20 m, return to wading at 1.04 m or less). Keeping the simulation origin preserves water exits and ledge reach.
- `src/game/activity.js` converts bench and deck seat heights into rig units before blending poses.
- `tests/couriertest.py` measures posed, skinned vertices, excluding unused hair slots. Exercises a street door, both chase views, convertible seating and exit, a street bench vault, deck footing, seating, wading, swimming, diving and breath recovery.
- `AGENTS.md` records the scale standard from I-005 decisions 1 and 2.

## How to check

Build with `npm run build`, set `CHROME` to the local browser executable, then run `python tests/couriertest.py`. Run each regression script against that same build. For performance, save the first run with `--out` and pass it to the second with `--baseline`.

## Checks I ran

Local build and tests with existing dependencies, Chrome and SwiftShader. No changes to save data, vehicle exit logic, deck placement or traversal limits.

- `npm run build` passed before and after. HTML grew from 3,278,687 to 3,278,921 bytes (+234). Restored both generated files after testing.
- `couriertest.py` 16/16 on two consecutive runs. Neutral span 1.800000004 m. Chase distance / camera Y 6.400 / 2.551 m and 3.328 / 1.941 m. Waded at 1.10 m and swam at 1.36 m with eyes about 0.13 m above still water. The first deck check failed before simulating the newly spawned boat. With a 0.1 s simulation step the wheels were within 0.002 m of the deck.
- `vaulttest.py --node` 47/47 and browser 61/61, including the 1.30 m vault and 2.30 m mantle limits, seawall transfers and all five placement checks.
- `camfollow.py --logic` 40/40 and browser 45/45. `parktest.py` 49/49 including camera recognition, photo reward, thumbnail and album.
- `smoke.py` 23/23, `beach.py` 35/35, `cheat.py` 25/25, `savetest.py` 45/45.

## Performance

My `viewperf.py --views street rain bridge cove --seed 59 --warmup 8 --frames 15` runs at 960 × 540 passed all 16 geometry gates. Each cell gives calls / triangles. Timing on software rendering is advisory.

| View | Low before | Low after | High before | High after |
| --- | ---: | ---: | ---: | ---: |
| Street | 76 / 621846 | 76 / 621846 | 108 / 719624 | 108 / 719624 |
| Rain | 81 / 623586 | 81 / 623586 | 86 / 637668 | 86 / 637668 |
| Bridge | 108 / 634281 | 108 / 634281 | 122 / 712614 | 122 / 712614 |
| Cove | 60 / 515940 | 60 / 515892 | 74 / 576001 | 74 / 576049 |

No call increase. Largest triangle increase was 48 on High at the cove (about +0.0083%), within the +10% per-view limit on both tiers.

## For the dispatcher

- Outside the board's narrow player/checks claim, the brief requested `AGENTS.md` and this handoff. Camera, swim and activity needed the small coordinate conversions listed above. No board or log edits.
- I-005 sets kerb rise, floor pitch, eaves and canopy clearance. It gives no separate rail, stair riser or interior clear ceiling standard. Please confirm those three values before treating them as rules.
- No physical GPU timing or exhaustive vehicle, costume and doorway survey. No install or network access required.
