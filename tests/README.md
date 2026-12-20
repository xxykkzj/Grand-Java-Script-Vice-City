# Local checks by area

From the repository root, use the installed npm dependencies, Python Playwright
and Chrome. After English UI edits, run `node tools/i18n-extract.mjs` before
`npm run build`. The browser checks open the local `dist/index.html`.

Pick the check for the change and run it and `smoke.py` once each, one at a
time. The table lists alternatives. Run `viewperf.py` only for added geometry
or models. If a check fails, rerun it once after fixing the cause. Include
pass and failure counts in the handoff. For example, on Windows a change to
Tidewell's counters uses the following PowerShell commands.

```powershell
$env:CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm run build
python tests/tidewellplay.py
python tests/smoke.py
```

Use `python tests/<name>.py` for the entries below. Set `CHROME` to your
executable if it differs from the default `/usr/bin/google-chrome`.

| Area | Local check by feature |
| --- | --- |
| Boot and placement | `smoke` for startup, controls, placement and Fizz Run. `bootprog` for progressive loading, `boottimes` for cold-start profiling |
| Saves, UI and input | `savetest` for slots, imports and migrations, `i18ntest` for language, `cheat` for the console, `camfollow` for camera follow |
| World, map and directions | `regiontest` for registration, `wheretest` for addresses, `navtest` for GPS, `shopsigns` for shop routing, `signstest` for placed signs, `wayfindingmodels` for sign models |
| Old Town and Coral Beach | `backrowtest` for Back Avenue 2, `oldtownfix` for collision and lighting, `beach` for beach life, `propstest` for street fixtures |
| Solano and Halcyon | `solanofix` for island regressions, `bridgetest` for the span, `midspan` for Act II bridge heights, `halcyontest` for the reclaimed waterfront |
| Sawgrass | `parktest` for the park and album, `lagoontest` for the park lagoon, `r004fixes` for crossing regressions |
| Palisade Heights | `palisadetest` for terrain and routes, `palisadeplay` for activities and shops, `palisadefauna` for wildlife and photos, `palisadejobs` for side jobs, `unstuck` for recovery |
| Lantern Causeway | `lanterntest` for road, lifts and swim exits, `lanternmodels` for the model kit, `marigold` for the evening crossing and keeper's log |
| Tidewell Key · ground and water | `tidewelltest` for live registration, road joins, GPS, ladders and Lagoon passage, `tidewellboats` for the four traffic loops and draft margins |
| Tidewell Key · town and jobs | `tidewellplay` for counters, repair, tower, seat and wildlife lifetime, `tidewellstory` for the three jobs, retry and reload |
| Tidewell Key · photos and models | `tidewellfauna` for camera, map pins, album, escapes and rewards, `tidewellmodels` for the kit, isolated district, lighting and disposal |
| Waterfront and movement | `waterfronttest` for waterfront models and lights, `jettytest` for water entry, `vaulttest` for vaults and climbs, `couriertest` for courier contacts, `scaletest` for dimensions |
| Traffic and street life | `routines` for pedestrians, `driverslots` for crowd and vehicle IDs, `services` for scheduled vehicle stops, `solidpairs` for collision pairs |
| Living city · schedules | `lifeclock` for tick order, jumps and reload, `lifeboats` for scheduled trips and holds, `lifeweek` for notices, Tidewell offers and the Thursday crowd |
| Living city · visits | `liferooms` for road hand-offs, doors, activities and eviction, `lifewalk` for a full Thursday and a timed walk through opening and close in English and Chinese with keys and touch |
| Vehicles and rendering | `herotest` for hero cars, `heroalloc` for allocations, `carflicker` for visibility, `popin` for causeway transitions, `postviews` for bloom, `shadowviews` for shadow proxies |

`lifewalk` reports known failures separately for each language and input
combination. Include the `XFAIL` lines in the handoff alongside the pass count.
See [LC10](../docs/collab/handoffs/LC10-life-accept.md) for the corresponding
board entries and the Low and High cost comparison.

The TW12 milestone runs a longer sequence once, in order. Run
`tidewelltest`, `tidewellplay`, `tidewellfauna`, `tidewellstory`, `tidewellboats`,
`tidewellmodels`, `i18ntest`, then `smoke`. The last entry covers the usual smoke run.

## Halcyon waterfront

Run `python tests/halcyontest.py` after building. It checks the new quays,
the road and foot crossings, pedestrian loops, both water modes, the
regatta turn, full ambient boat laps, and shoreline saves. It also checks
submerged wall joins, the district silhouette transitions and the geometry
budget. Add `--shots <directory>` for Low and High images of both water
approaches by daylight and in night rain, plus the submerged west wall.

For D-007 acceptance, save the `dist/index.html` blob from the pre-reclamation
build (`3641024` for HC6) to a separate HTML file. Run
`python tests/viewperf.py --halcyon-before <file>` to measure that build and
the current one in the same Chrome session. Both tiers use the standard
tour plus `halcyon-north` and `halcyon-south`, which are also available through
`--views`. The six near views enforce +4 calls and +15,000 triangles, with
the +10% ceiling applied to every sampled view.

## Cake delivery

Run `python tests/caketest.py` to verify the repeatable diner delivery. The check
replays the same vehicle contact at 30 and 120 simulation fps and compares the
grade and payout. It also covers a wreck and replacement car, the postcard
ending, and the Simplified Chinese touch controls.

## Language checks

`i18ntest.py` checks the generated index, coverage, desktop and touch layouts,
language switching and persistence. Its default coverage floor is 80%.
Add `--shots <directory>` to capture the desktop and phone views during that run.
For a locale-specific task, set `NEON_LOCALE` to `en-US` or `zh-CN` before
launching a check that uses `common.boot`.

The first visit follows the browser locale. Choose **Pause → Language → English / 简体中文**
to override it on this device. The preference lives in `neon-lang`, outside game saves.
After English UI changes, regenerate `src/i18n/strings.en.json`. Each entry points
to its first source location. Review candidates marked `[pattern]` against actual
output before translating. Preserve numbered slots such as `{0}`, even if the order
changes. The extractor sees literals and common string expressions, so computed labels
may need a manual check. Coverage counts nonempty dictionary entries for those keys.

The build uses the single exported object in `src/i18n/zh.js` when present. Until then
it bundles only `starter.js`, a small sample for testing. Missing entries show English.
No dictionary fetch or font download is needed.

## CI

The pull request [Build check](../.github/workflows/check.yml) runs the build,
the string-index check and the `tests/*.mjs` Node checks. These cover address
data and bounds, the board tool, city week, activity lines, Tidewell's frame
and its offline fauna. For an assigned Node check, use a command such as
`node --test tests/tidewellframe.mjs`. Browser checks run locally.
