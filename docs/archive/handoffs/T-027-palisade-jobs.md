# T-027 Palisade jobs and cast handoff
Agent: codex · Branch: agent/codex/T-027-palisade-jobs · Status: review

## What changed
- Registered the four jobs as sequential side jobs after `sunbowl_encore`. Chapter 11 remains the end of Act II. Continue restores completed jobs and perks through the existing profile. An unfinished job returns to its giver.
- Walk into Club Prism, then Milo's kiosk, Roxy's observatory and Milo's kiosk again. The outdoor counter rings work on foot with keyboard or touch. Carmen is by Villa Sol. Vex and BEEP-86 meet Skye at the pad. Returning to Roxy toggles the existing rooftop sunset theme for street music. The other perks give free snacks, the existing Villa Sol discount and the jacket at Zigzag.
- Corrected P6 coordinates using the viaduct crown, both hairpins, terrace road, outdoor counters, balcony approach, screen centre, Villa Sol and the van's dish. The van follows actual roads down to the jetty at terrain height. The screen's own support box no longer occludes its photo. The premiere uses the existing dialogue and screen, leaving film playback to T-025b.
- Added a South Cove loan origin and made the ride return Skye to shore after dialogue. Added a projector-specific bulb note and exit from the shop. The return leg has its own checkpoint so retrying never charges twice. Marked the helicopter and scooter routes with their vehicle requirements. The stunt retry starts on the mount step to recover Carmen's scooter.
- Merged the 83 parked translations and covered non-extracted dialogue, labels and perk text. The 2026-12-17 lead decision in `docs/collab/LOG.md` retired the historical Chinese size cap. No cap is present in this checkout's i18n test.

## How to check
- Run `node tools/i18n-extract.mjs`, `npm run build`, then `python tests/palisadejobs.py`. The new test moves the player, vehicles and camera to objectives, drives the follow timer, buys the bulb and reloads between jobs two and three. It skips dialogue, never mission steps.
- Run `python tests/smoke.py`, `python tests/savetest.py`, `python tests/i18ntest.py`, `python tests/palisadetest.py`, `python tests/palisadeplay.py`, `python tests/herotest.py` and any host-only Act I/II story tests. Set CHROME to the local executable. For full performance checks run `python tests/viewperf.py --html <original-build> --seed 27 --out before.json` and `python tests/viewperf.py --seed 27 --baseline before.json`.
- Local offline results on the temporary bundle were palisadejobs 61/61, smoke 23/23 including placement, savetest 29/29, palisadetest 34/34, palisadeplay 14/14, herotest 118/118, i18ntest desktop and phone 2/2. The extracted table covered 2,391/2,391. A separate check including the P6 dialogue and rewards covered 2,482/2,482. All 26 job definitions resolved. The browser also started, advanced and paid all 22 pre-existing jobs via debug start and story.advance, leaving only palisade_signal available.

## Numbers
- The checked-in HTML is 3,223,320 bytes. The local equivalent build is 3,253,575 bytes (+30,255 bytes). The bundled Chinese module grew from 186,653 to 201,342 bytes (+14,689).
- SwiftShader, seed 27, 960×540, 5 warmup and 5 sampled frames per view. All 28 geometry checks passed. Calls stayed flat. Largest triangle increase was 0.05%. Frame timings are advisory on these short runs.

| View | Low calls before → after | Low triangles before → after | High calls before → after | High triangles before → after |
| --- | --- | --- | --- | --- |
| street | 75 → 75 | 612930 → 613086 | 108 → 108 | 707348 → 706812 |
| bridge | 107 → 107 | 620689 → 620689 | 121 → 121 | 697958 → 697958 |
| rain | 80 → 80 | 620106 → 620346 | 85 → 85 | 634656 → 634320 |
| quiet | 77 → 77 | 617886 → 618042 | 83 → 83 | 632352 → 632148 |
| key-east | 107 → 107 | 851961 → 852117 | 139 → 139 | 967266 → 967726 |
| crown | 99 → 99 | 832676 → 832832 | 113 → 113 | 907445 → 907565 |
| west-wall | 108 → 108 | 822483 → 821875 | 133 → 133 | 894425 → 894473 |

Extra headland views at 480×270, 4 warmup and 4 sampled frames, same seed. All 12 checks passed, with a maximum increase of 2.99% in calls and 0.36% in triangles. The first few frames include lazy actor construction. Low JS medians at the three counters ranged from 21.85–65.25 ms before and 46.70–188.15 ms after. High ranged from 47.00–66.20 ms before and 33.85–156.05 ms after. These short samples do not establish steady-state timing.

| View | Low calls before → after | Low triangles before → after | High calls before → after | High triangles before → after |
| --- | --- | --- | --- | --- |
| kiosk | 67 → 69 | 510626 → 512188 | 100 → 102 | 592167 → 593729 |
| observatory | 115 → 117 | 468634 → 470316 | 144 → 142 | 543176 → 543282 |
| Villa Sol | 61 → 62 | 508514 → 510104 | 75 → 76 | 563903 → 565493 |

## Not done / risky
- Standard npm build blocked by esbuild's parent-directory lookup. The escalation request failed. For offline verification a temporary esbuild resolver read only project files, using the same production settings, baked models and HTML inlining. All local browser runs used this temporary HTML. The tracked dist file is unchanged. Verify the official build and full-duration performance on the host.
- No dedicated Act I/II story scripts were present in this checkout. The debug regression covers step initialization, unlocks and rewards. It skips playing each older objective. Check route timing and camera angles during a manual playthrough, especially the screen seen from the rear on the summit.

## Questions for the owner / other agents
- None.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-20)

Built and run on the owner's PC, merged with main, first round:
- **palisadejobs 61/61**, smoke 23/23, savetest 29/29, i18ntest pass, palisadetest 34/34, palisadeplay 14/14, herotest 118/118.
- viewperf vs main, 14 views: worst calls +1.23 %, tris +0.49 %. Bundle 3177 KB (+33 KB).
