# Local checks by area

From the repository root, use the installed npm dependencies, Python Playwright
and Chrome. Run `npm run build` to generate the local `dist/index.html` and the
English string index. The browser checks open the built page or a local fixture.

Pick the check for the change and run it and `smoke.py` once each, one at a
time. A file with multiple cases runs them all in order by default. Each case
starts its own fixture. Use `--case <name>` before any case-specific options
when you need a single case. Use `--help` to list cases in a combined file.
Run `viewperf.py` only for added geometry or models. If a check fails, rerun it
once after fixing the cause. Include pass and failure counts in the handoff.
For a change to Tidewell's counters, use these PowerShell commands.

```powershell
$env:CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm run build
python tests/tidewellplay.py --case town
python tests/smoke.py
```

Use `python tests/<name>.py` for the entries below. Set `CHROME` to your
executable if it differs from the default `/usr/bin/google-chrome`.

| Area | Local check by feature |
| --- | --- |
| Boot and placement | `smoke` covers startup, controls, placement and Fizz Run. `bootprog` covers progressive loading and cold-start timings. `memtest` covers static stream lifetime and recovery. |
| Saves, language and console | `savetest` covers slots, imports and migrations. `i18ntest` covers language. `cheat` covers the console and tank impact probes. |
| Addresses, atlas and signs | `wheretest` covers registration, address resolution, the HUD seam and the bilingual walk. `bigmaptest` covers the atlas and GPS. `shopsigns` covers shop routes, installed signs and sign models. |
| Old Town and Coral Beach | `backrowtest` covers shops, waterfront collision and crossing lights. `beach` covers beach life. `propstest` covers street fixtures and dimensions. |
| Halcyon and Solano | `halcyontest` covers reclamation, the span, Act II heights and district transitions. `waterfronttest` covers coastal fixtures, Solano seawall clearance, boat lights and navigation halos. |
| Sawgrass | `parktest` covers park wildlife, the album, Lagoon travel, the slalom, campfire weather and Driftwood Leap rewards. |
| Palisade Heights | `palisadetest` covers terrain, dressing and recovery. `palisadeplay` covers shops, side jobs, hillclimb and wildlife photography. |
| Lantern Causeway | `lanterntest` covers road and water crossings, lift safety, deck lighting and the keeper's log. `lanternmodels` covers the model kit. |
| Tidewell Key travel | `tidewelltest` covers registration, road joins, GPS, landings, Lagoon passage and the four boat traffic loops. |
| Tidewell Key activities | `tidewellplay` covers counters, repairs, tower, seat, wildlife lifetime and the three jobs. |
| Tidewell Key wildlife and models | `tidewellfauna` covers camera, map pins, album, escapes and rewards. `tidewellmodels` covers the kit, isolated district, lighting and disposal. |
| Water access and courier movement | `jettytest` covers water entry, the Driftwood cruise and fireworks. `vaulttest` covers vaults, climbs, courier contacts and camera follow. |
| Vehicles and traffic | `herotest` covers hero cars, allocation, visibility and collision parity. `routines` covers pedestrians, driver IDs and scheduled service stops. |
| Living city schedules and visits | `lifeclock` covers tick order, jumps, reload, weekly offers and boat schedules. `liferooms` covers road hand-offs, doors, eviction and the bilingual Thursday visit. |
| Rendering | `shadowviews` covers shadow proxies and bloom. `viewperf` profiles fixed views on Low and High. |
| Side jobs and home | `caketest` covers diner delivery. `neonyard` covers the yard, repair and custom home signs. |

The `thursday` case of `liferooms` runs each language and input combination in
its own page. The acceptance handoff records the Low and High cost comparison.
[LC10 handoff](../docs/collab/handoffs/LC10-life-accept.md)

The TW12 milestone runs a longer sequence once, in order. Run
`tidewelltest --case landings`, `tidewellplay --case town`, `tidewellfauna`,
`tidewellplay --case story`, `tidewelltest --case boat-loops`, `tidewellmodels`,
`i18ntest`, then `smoke`. The last entry covers the usual smoke run.

## Halcyon waterfront

Run `python tests/halcyontest.py --case waterfront` after building. It checks the new quays,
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

## Focused modes

| Command | Options |
| --- | --- |
| `bootprog --case progressive` | `--resume` for a remote save, `--times` for repeated startup timing, `--hardware` to use the GPU |
| `bootprog --case timings` | `--runs <count>` to set the number of fresh browser launches per tier |
| `herotest --case hero-models` | `--node-only` for offline model and pool checks |
| `herotest --case allocation` | `--baseline` for allocation comparison |
| `palisadetest --case terrain` and `parktest --case lagoon` | `--viewperf` for fixed-camera profiles |
| `shopsigns --case models` | `--shots <directory>` for the wayfinding model kit |
| `vaulttest --case vaults` | `--node` for the offline physics fixtures |
| `vaulttest --case camera` | `--logic` for the offline camera logic |
| `waterfronttest --case shoreline` | `--geometry` for geometry without Chrome |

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

The Build check runs the build, the string-index check and each Node file.
Those files cover address data and bounds, the board tool, city week, activity
lines, Halcyon’s plan and models, and Tidewell’s frame and offline fauna. Browser
checks run locally. [Build workflow](../.github/workflows/check.yml)

Run each Node file with its own Node process, matching the Build check.

```powershell
Get-ChildItem tests/*.mjs | ForEach-Object { node $_.FullName }
```
