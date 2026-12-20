# T-074 · Back Bay address walk

Codex · `agent/codex/T-074-address-walk`

## What changed

- `tests/addresswalk.py` walks from the Back Bay map pin through the west-side crossings and central boardwalk to the Coral Beach pin and back. It runs the round trip at noon and at 22:00 in English and Simplified Chinese. Each leg checks the observed O1–O6 order, the HUD sequence and settled names, and the search cards for all six neighbourhoods against the current actor's `debug.where()`. The endpoint cards also check the pins and the order of the localized directions. The map closes between inspections and the test keeps the waypoint clear.
- `tests/addresswalk.py` uses fixed-step courier movement through the game's collision code with traffic and pedestrians held in place. It samples the rendered pink arrow at eye height before each crossing, boardwalk turn and return, and also checks the western feeder. The pixel check samples the rendered mark on Low in Chrome with SwiftShader. It leaves human legibility and other cameras, graphics tiers and devices unverified.

## Verification

- `npm.cmd run build` passed with the installed dependencies. The fresh HTML was 3,581,655 bytes, 1,674 bytes above the starting artifact. The test and handoff add zero bytes to the build inputs. Draw calls and triangles have a source-level delta of zero for all Low and High views. No geometry or models changed, so the brief excluded `viewperf`.
- `python tests/addresswalk.py` first returned 203 passes and 6 failures. The confirming run returned 211 passes, 0 unexpected failures, 6 expected failures and 0 unexpected passes. Both runs had zero page errors. The confirmation added the near view of the central sign, the western feeder view and exact endpoint pin coordinate checks.
- `python tests/smoke.py` ran once after the walk confirmation and passed 23 of 23 checks. All five placement checks were clean and there were zero page errors. Both scripts used the specified local Chrome executable with SwiftShader.

## Board-ready follow-ups

- D-008 §3 · Make the central-return pink arrow visible at noon from the Back Bay rear-walk pin (−50, −136).
- D-008 §3 · Add a west-pointing Back Bay cue at the central return for walkers arriving from Coral Beach.

The first case was reproduced in both languages. The arrow spans about 5.6 horizontal pixels from the rear-walk pin at the tested resolution, with no pink pixels detected at noon. It passed at 22:00 and from the closer −15, −136 approach at both hours. The second case was reproduced in both languages at both hours. The map card says to turn west, and the central pole currently has only the southbound mark. Each expected failure quotes its board line. A repaired case makes the test exit with an unexpected pass until the corresponding entry is removed.

## Open questions

None.

## For the dispatcher

- The two game issues above are left for follow-up. The signed route checks cover the central boardwalk and the western rear-walk feeder. The three other boardwalks are outside this itinerary.
- The build temporarily rewrote `dist/index.html` and `README.md`. Both were restored and verified byte for byte. This handoff is the only additional deliverable beyond the claimed test file.
- No dependency installation, network testing or changes outside the worktree were needed.
