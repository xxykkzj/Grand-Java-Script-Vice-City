# TW12 · Tidewell acceptance handoff

Codex · `agent/codex/TW12-tidewell-accept` · base `9a2148d` · review with open findings

## Changes

- `src/i18n/zh.js` adds 198 entries. They cover all 102 previously missing indexed keys and 96 further strings and patterns including case variants, map pins, album fields, counter speech and seat prompts. TW4's cast, boat name and job titles are retained. Address labels use 潮井岛 and the T1–T5 Chinese names.
- `src/i18n/strings.en.json` was regenerated. The tracked key set and source locations were already current, leaving no content diff.
- `README.md` adds the working waterfront, route from Sawgrass, services, jobs and photo chapter. The opening overview no longer gives stale district and side-job counts.
- `tests/README.md` maps features to local checks, separates the milestone sequence from ordinary member work and replaces the old duplicate language runs.
- `docs/reviews/TW12-tidewell-acceptance.md` compares the implementation to TW1 and D-006, records both measured and unverified items and supplies proposed board lines.
- `docs/collab/handoffs/TW12-tidewell-acceptance.md` records this delivery.

## Checks and numbers

Used installed dependencies only. `node tools/i18n-extract.mjs` reported 2,772 keys and 146 patterns. Coverage went from 2,670/2,772 to 2,772/2,772 (100.0%), with zero pending indexed keys. The build passed via `npm.cmd run build`. Tracked starting HTML on disk 3,455,779 bytes → test build 3,466,704 bytes (+10,925 B). This compares against the starting artifact, which predates TW10's rebuild. It includes any differences already present between source and artifact.

One serial pass of `python tests/<name>.py` using `CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe` with SwiftShader. No retries.

| Script | Passed | Failed | Exit |
| --- | ---: | ---: | ---: |
| tidewelltest | 19 | 0 | 0 |
| tidewellplay | 31 | 0 | 0 |
| tidewellfauna | 70 | 1 | 1 |
| tidewellstory | 54 | 0 | 0 |
| tidewellboats | 26 | 0 | 0 |
| tidewellmodels | 69 | 0 | 0 |
| i18ntest | 47 | 0 | 0 |
| smoke | 23 | 0 | 0 |
| **Total** | **339** | **1** | **7 of 8 scripts passed** |

No page errors were reported. Smoke returned empty arrays for `footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()` and `parkedCheck().bad`. The language checks covered English and Chinese place names, old boat pins, the 1280 × 720 desktop flow and the 390 × 844 touch flow.

See the [acceptance report](../../reviews/TW12-tidewell-acceptance.md) for all 24 boat cases, the model and night budgets, the 18 Low/High feature comparisons and the historical TW1 overruns. TW12's own source delta is 0 calls and 0 triangles for every Low and High view. Only text and documentation changed. No new viewperf run under the geometry-only rule.

## Open questions

- Does the lead want to retain TW9's public tower lift despite D-006's deferral? The West Wall shot works with either decision.
- Are the Market Road posts temporary within the north reserve? The street light plan needs to remain within the 20 m coverage limit after any move.

## For the dispatcher

- The milestone is on hold. In `tidewellfauna.py:203`, the s 1306 sedan qualified to honk but the combined camera/bridge predicate was false immediately after B. Separate the observations and check request delivery across an update before attributing the failure. The later forced bridge opening and repeat photo passed. No game or test edits, and no rerun.
- The brief describes TW13 as complete. Local history confirms its separate round 2 pass at `fdd0bc8` (128/128). This branch predates that merge and the T-091 return-traffic claim. No branch switch or merge was made. Attach matched cumulative and floor-device evidence for the full release candidate. The actual scope was the eight named scripts, with no other suites. Broader D-006 gaps, including legacy saves on fill, are listed in the review.
- The extractor omits computed album fields and counter greetings. The catalogue covers those strings. The remaining shared-key and joined-badge issues require game-side changes outside this claim.
- The requested handoff is the only extra delivery path beyond the five files in the brief. The build touched the generated music section and HTML temporarily. Original README bytes were restored before the intended edits. The original HTML was restored byte for byte and verified by SHA-256 (`d5006b38f1d1bc1991e7679b16491e9748475649c703f37f0923e18e5468d788`). No board or log edits, dependency installation, network validation, commits or publication.
