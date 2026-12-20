# R-004 instant photo filter

Agent: codex sol · Status: review · Branch: `agent/codex/R-004-brand-filter`

## Changes

- `src/game/parkAlbum.js` awards `instant` for the Sawgrass heron photo.
- `src/game/palisadeAlbum.js` awards `instant` for completing the Palisade chapter.
- `src/game/park.js` uses the shared filter label and existing filter effect in the camera and album. The shared reward path announces the filter only on its first unlock.
- `src/game/homerooms.js` describes the listings pinboard as instant photos.
- `src/game/saves.js` aliases the old ID in the active filter, unlock list and album photo metadata. Duplicate IDs collapse before the unlock limit is applied. Local saves and imports share this loader. The current save version remains 7.
- `src/game/gps.js` gives turn and bear instructions distinct translation patterns.
- `src/ui/hud.js` translates each album reward component independently and retains the English source for live language switches.
- `src/i18n/zh.js` translates the filter as 即显 and covers the reward and navigation strings.
- `src/i18n/strings.en.json` records the re-extracted keys and source positions.
- `tests/savetest.py` loads an old slot with both spellings and checks the selected filter, unlocks, photo records, other progress and the next write.
- `tests/palisadefauna.py` checks first unlock and a chapter completion with the filter already owned.
- `tests/i18ntest.py` requires full catalogue coverage and checks rendered Chinese reward, album and direction text on desktop and phone.
- `docs/collab/BOARD.md` records the claim and review status.

## Verification

| Check | Passed | Failed |
| --- | ---: | ---: |
| `savetest.py` (en-US) | 32 | 0 |
| `savetest.py` (zh-CN) | 32 | 0 |
| `parktest.py` | 49 | 0 |
| `palisadefauna.py` | 48 | 0 |
| `i18ntest.py` (catalogue, desktop, phone) | 3 | 0 |
| `smoke.py` (en-US) | 23 | 0 |
| `smoke.py` (zh-CN) | 23 | 0 |
| Sawgrass heron captures with the filter locked and already owned | 2 | 0 |

`node tools/i18n-extract.mjs` extracted 2,400 keys, all covered by Chinese translations. `npm run build` passed. The placement checks returned empty lists. `grep -ri polaroid src tests` returned no matches. The legacy spelling is escaped in the save loader and its test fixture.

## Performance

Local Chrome and SwiftShader, 480 × 270, fixed views with seed 404, 12 warmup frames and 8 sampled frames per tier. Values are before → after medians.

| View | Tier | Draw calls | Triangles |
| --- | --- | ---: | ---: |
| Sawgrass | Low | 70 → 70 | 633,980 → 633,980 |
| Palisade | Low | 114 → 114 | 474,686 → 474,602 |
| Sawgrass | High | 97 → 100 | 796,554 → 797,258 |
| Palisade | High | 139 → 139 | 554,036 → 553,988 |

All eight budget checks passed. The largest increases were 3.09% in calls and 0.09% in triangles in the High Sawgrass view, where the median pedestrian count also varied from 43.5 to 44.5. The software-rendered frame times varied across runs.

`dist/index.html` grew from 3,222,826 to 3,223,556 bytes (+730 bytes). Builds and checks used the task worktree at `803008b`. The upstream branch advanced during verification.

The original `dist/index.html` was restored byte for byte. The command approval system rejected deletion of the untracked `.r004-checks/` directory with “approval request failed”. That directory contains the temporary build copies, scripts and test logs.

## Round 2 · player-facing text audit

Sunny now says, “Every nature editor on the coast is gonna ring my landline over this one, Skye.” The Chinese line keeps the same joke. The audit covered the English index and Chinese catalogue, the underlying dialogue, story and job data, radio and music labels, HUD and control hints, map entries, and painted signage outside the extractor.

The locations below refer to the start of round 2 (`92f72ba`).

| Reference | Player-facing locations | Replacement |
| --- | --- | --- |
| National Geographic | `src/game/parkLines.js:32` | Sunny's nature-editor line |
| Speed Racer | `src/game/parkLines.js:45` | Hotshot |
| Popsicle | `src/game/story.js:127`, `src/game/story2.js:865`, fallback `src/i18n/starter.js:57` | Ice pop |
| Jet Ski | `src/game/damage.js:245`; `src/game/palisadeStory.js:167`, `:168`, `:178`, `:185`; `src/game/story.js:234`; `src/game/story2.js:462`, `:470`, `:471`, `:474`, `:488`, `:825`, `:901`; `src/game/venuerooms.js:1076`; `src/ui/bigmap.js:52`, `:107`, `:114`; `src/vehicles/boatmodels.js:235`; `src/vehicles/boats.js:141`, `:1030`, `:1038`, `:1046`; `src/world/key.js:42` | Water scooter, with 摩托艇 in Chinese. The `jetski` type and saved ID retain compatibility. |
| Video Vortex and Pet Palace | `src/game/venuerooms.js:475`, `src/game/venuerooms.js:508` | Rewind Reef and Tails by the Tide on both the storefronts and the directory |
| Radvision and Laser Lanes Bowling | `src/world/key.js:41` | Video Tapes: Buy or Rent and Moonhook Bowling |

The old catalogue entries were at `src/i18n/strings.en.json:223`, `:390`, `:713`, `:789`, `:849`, `:860`, `:932`, `:1003`, `:1090`, `:1340`, `:1359`, `:1457`, `:1665`, `:1881`, `:2102`, `:2117`, `:2274` and `src/i18n/zh.js:319`, `:480`, `:791`, `:866`, `:924`, `:935`, `:1010`, `:1081`, `:1156`, `:1395`, `:1414`, `:1502`, `:1703`, `:1909`, `:2121`, `:2136`, `:2284`.

`tools/i18n-extract.mjs` uses the same `--check` implementation that landed on `main` via T-043. That flag was missing on this branch. Generation and the read-only check both found 2,400 keys and 132 patterns. Removing the new Sunny line from the index temporarily caused `--check` to report the missing key and exit 2.

### Round 2 verification

| Check | Passed | Failed |
| --- | ---: | ---: |
| `parktest.py` | 49 | 0 |
| `i18ntest.py` (catalogue, desktop, phone) | 3 | 0 |
| `smoke.py` | 23 | 0 |
| Draw-call and triangle budget | 8 | 0 |

Chinese coverage was 2,400/2,400. Placement checks returned empty lists. The targeted rescan found the old watercraft term only in source comments. The known stored type is still `jetski`.

Chrome and SwiftShader used the same two fixed views and settings as round 1. Sawgrass Low was 70 calls and 633,980 triangles across both rounds. Palisade Low was 114 calls with 474,602 → 474,938 triangles. Sawgrass High was 100 calls with 797,258 → 797,090 triangles. Palisade High was 139 calls with 553,988 → 553,736 triangles.

The local build passed and grew from 3,223,556 to 3,224,433 bytes (+877 bytes). The test runner restored the original build and README bytes.

### For the dispatcher

- `Starlite Drive-In` is an in-world venue name that resembles real drive-in names. Examples include the sign at `src/world/palisadeWorld.js:824`, the map at `src/ui/bigmap.js:124` and the radio mention at `src/game/palisadeStory.js:425`. Confirm whether the fictional venue needs a project-wide rename.
- `Sunset Strip Diner` at `src/world/layout.js:59` and `src/game/venuerooms.js:177` borrows a familiar place name. Confirm whether the diner name is intentional.
- `Tropic Tan Lotion` at `src/world/key.js:42` and `Snaxx 24` at `src/world/loose.js:51` with product names at `src/game/story.js:360` and `:362` are possible name overlaps. These were flagged by the local audit and were not independently checked against commercial names.
- `VHS` at `src/game/park.js:48` names the video format. Confirm whether to use a generic tape label for that filter.

## Dispatcher verification (claude, 2026-12-20)

- Codex's own runs: round 1 savetest, parktest 49/49, palisadefauna 48/48, i18ntest 3/3, smoke 23/23; round 2 parktest 49/49, i18ntest 3/3 (zh 2,400/2,400), smoke 23/23.
- Dropped Codex's copy of `--check` in `tools/i18n-extract.mjs` (this branch predated T-043; main's version kept). Merged main: `savetest.py` kept both main's `current_version` (#75) and this branch's legacy-filter checks; `strings.en.json` regenerated, `--check` clean.
- Internal ids are unchanged (`jetski` stays; only display text changed), so saves are unaffected.
- My spot check on the branch merged with main: savetest **32/32**, parktest **49/49**, i18ntest pass.
