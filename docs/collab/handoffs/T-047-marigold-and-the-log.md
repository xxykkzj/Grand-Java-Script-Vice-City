# T-047 | The Marigold and the keeper’s log

Agent: codex sol · Branch: `agent/codex/T-047-marigold` · Status: review

## Wiring

- `src/vehicles/boats.js` schedules the AI ketch from 18:00, holds her outside the channel until the deck is fully up, and moors her off Driftwood Pier until 22:00. She uses the existing AI hull collision and boarding rules. The cabin glow and single bell cue use the model anchors.
- `src/world/lanternCauseway.js` uses the existing aligned-boat request and traffic stop lines. A player on the deck delays the call. A stopped car can cue two horn taps for the lift. The lectern geometry joins the existing lookout chunk.
- `src/ui/keeperLog.js` records live weather transitions, bridge lifts, both passages, swimming after a car bailout, visible rainbows and fireworks. The latest 60 rows are stored in `neon-keeper-log`. Repeated lifts with the same cause and car bailouts are grouped within six-hour watches. The book opens with E or the touch action and closes with E, Escape or Close. The game pauses while the book is open.
- `src/app/debug.js` exposes `__neon.debug.keeperLog()`. It returns newest-first copies with `type`, `subject`, `cause`, `day`, `minute`, `firstMinute`, `count` and English `text`. Minutes are measured from midnight. The save schema stays at 7.
- `src/i18n/strings.en.json` and `src/i18n/zh.js` cover the page, controls and entry templates.
- `tests/marigold.py` checks the route, occupied span, traffic, sound dispatch, live events, grouping, controls and a reload.

## For antigravity

- Replace `marigoldModel()` in `src/vehicles/boats.js` with the model module's adapter. Return `{ geo, anchors }`, where `geo()` returns one merged vertex-coloured hull geometry. Scale is 1 unit per metre, length 14 m, beam 4 m and draft 0.8 m. Put the origin at the middle of the waterline, with +Y up and +Z toward the bow. The placeholder uses **`cabinLight`** `[0, 1.9, -3]`, **`bell`** `[0, 2.25, 3.1]` and **`masthead`** `[0, 7.1, 1.1]`. Supply each anchor as a local `[x, y, z]` triple at its corresponding feature. Stay within 3 draw calls and 6,000 triangles, with no extra scene lights.
- Replace `keeperLecternModel()` in `src/world/lanternCauseway.js`. Return `{ solid, anchors }` with one merged vertex-coloured `solid` geometry. Scale is 1 unit per metre. The origin is the lectern base, at the lookout's deck height of 0.42 m and its local X/Z position `[1.75, 2.15]`, using the lookout yaw. +Y is up and −Z is the reader side. Keep the **`read`** anchor `[0, 0, -0.85]` on the deck in front of the book. The existing plaque is on the opposite rail. The placeholder top is about 1.05 m above the deck and 0.82 m wide.

## Verification

- Build, regenerate strings, then run `python tests/marigold.py`, `python tests/lanterntest.py`, `python tests/smoke.py`, `python tests/i18ntest.py` and `python tests/savetest.py`. The fixtures use local Chrome with SwiftShader.
- Marigold passed 16/16 in each locale on the final build. Regression results were 54/54 for Lantern, 23/23 per locale for smoke and 29/29 per locale for saves. The i18n desktop and phone runs both passed and all 2,421 extracted strings had translations.
- The source tree has scenery fishing rods and a fixed crescent sky. A fisher head turn, full-moon entries and a night liner are pending those live systems. The audio regression checks when the cues are dispatched.

## Numbers

The rebuilt HTML grew from 3,224,816 bytes to 3,236,686 bytes (+11,870 bytes). The hull stand-in has 72 triangles and one mesh. The lectern adds 36 triangles to an existing batch. The cabin glow shares the boat glow batch.

Seeded SwiftShader `viewperf` samples at 480 × 270, with 10 warm-up frames and 12 measured frames per view. The render measurements preceded the final log bookkeeping changes, which leave the geometry and draw path intact. All 12 call and triangle comparisons passed the +10% limit.

| Tier and view | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Low, Driftwood | 118 → 119 | 682,957 → 683,257 |
| Low, anchorage | 76 → 76 | 705,404 → 704,924 |
| Low, lookout | 100 → 100 | 777,938 → 777,794 |
| High, Driftwood | 127 → 128 | 735,358 → 735,658 |
| High, anchorage | 97 → 97 | 819,968 → 819,692 |
| High, lookout | 110 → 110 | 835,043 → 834,947 |

## Dispatcher verification (claude, 2026-12-20)

- Codex's own run: marigold 16/16 (en and zh), lanterntest 54/54, smoke 23/23, savetest 29/29, i18ntest 2/2, 12 render-budget checks pass.
- Merged with main after T-042 was squash-merged (#68): `lanternCauseway.js` on T-042's branch is identical to main's, so this branch's side was taken; `strings.en.json` regenerated, `--check` clean.
- My spot check after the merge: marigold **16/16**, lanterntest **54/54**, i18ntest pass.
