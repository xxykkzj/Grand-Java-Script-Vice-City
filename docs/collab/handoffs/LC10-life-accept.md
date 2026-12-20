# LC10 · Living city acceptance

Branch `agent/codex/LC10-life-accept` at fb14531. **Hold for the cumulative draw and Sunburst memory limits.**

## Changes

- `src/i18n/zh.js` gives Sunburst and Mirabel success messages separate slots for place, hours and notice. The translator looks up a slot as a single token. A combined slot left the place and announcement in English.
- `node tools/i18n-extract.mjs` found 2,818 keys including 148 patterns. `src/i18n/strings.en.json` already matched. Its original line endings are preserved.
- `tests/lifewalk.py` adds a cross-feature day because the separate clock, room, service, boat and week fixtures do not exercise both languages with both control schemes. It reuses LC7’s approach and indoor walking helpers.
- `README.md` updates the feature map and playable timetable. `tests/README.md` lists the living-city fixtures by area.
- `docs/collab/handoffs/LC10-life-accept.md` records the measurements and follow-ups.

## Browser checks

All checks used the local build, Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe` and SwiftShader, one suite at a time. No game logic changed.

- `npm.cmd run build` passed. Checkout → final build 3,594,152 → 3,588,448 bytes on disk. With LF on both sides 3,587,724 → 3,587,780 (+56 bytes).
- First `python -B -u tests/lifewalk.py` run 333/344 passed with 11 failures plus four known return-walk misses. Three passenger assertions used a spare slot that need not be eligible to board. Four translated results caught question marks substituted for separators by the local shell. Four combined memory checks caught Sunburst’s overrun. The confirmation uses an eligible street walker, corrected separators and separate inventory gates. An increase beyond the observed Sunburst miss still fails.
- Confirmation `lifewalk` 352 passed, 0 unexpected failures, 8 known failures (two issues × English and Chinese × keyboard and touch). No page errors.
- `python -B -u tests/i18ntest.py` 52 PASS lines, 0 failures. Chinese coverage 2,818/2,818. Both the index and changed-dialogue fixture passed.
- `python -B -u tests/smoke.py` 23/23 passed. Footprints, props on roads, doors, beach and parked checks all returned empty arrays. No page errors.
- The performance run below preceded the browser walkthrough. Both the original and confirmation walks ran before the single language and smoke runs.

Each combination samples all seven notices and live offer hours, then runs Thursday 04:59–23:59 at 20 Hz without skipping a sailing. Observed three ferry trips at 06, 12 and 18 and two fishing trips at 05 and 15, all returned. Bidders moved from the auction steps to the covered counter and dispersed in a storm. Peak 4 borrowed actors, 2 sites, 3 assignments and 4 service plans per frame, within the 12/2/3/5 limits. The work counters report assignments and plans. Individual occupancy probes are internal.

The visit pass on the next Thursday skips travel between venues. It isolates the final lane approach, supplies a rider and a taxi wave, and checks visible walks, a parcel, the taxi roof light and the indoor guest. It uses W or a touch drag through the rings and keys or taps for the menus. Indoor footpaths use the room movement loop. The laundry activity finishes after closing. The evening bus boards an ordinary rider. The continuous replay and the service code show no reverse clerk walk. Both this and the memory miss below are quoted as known failures in `lifewalk`.

> LC follow-up · Sunburst closes at 21:00 without a visible clerk walking back to the 21:10 bus. Stage the return walk and boarding using the morning clerk’s colours.

## Cumulative cost

**D-009 P5 fails the street draw limit.** 73/80 metrics passed. Calls passed 33/40 and triangles 40/40. The general +10% test passed 80/80. Peak increases were 6.02% Low and 6.06% High for calls, 0.126% and 0.772% for triangles. The tighter limits are +4 calls and +20,000 triangles or +10%, whichever is lower. The seven known misses are covered by this board line.

> LC follow-up · Bring cumulative street draws within D-009’s +4 limit. Rain is +5 and TW auction and south are +6 on both tiers. Sunburst High is +6. Check sign culling and the service fleet with seed 19.

One paired run of `tests/viewperf.py` via its Python `measure` API. Local Chrome and SwiftShader, 960 × 540, seed 19, 4 warm-up and 6 measured frames after world completion. Each build ran Low and High once. The standard twelve views were followed by the five TW1 noon shots with Lagoon down and the three frontages. Frontages use 08:00 clear, focus 8 m outside the ring, camera 2.5 m high facing the ring at 1 m. Both builds use the same coordinates. All six placement arrays empty on each tier. No extra sweep.

The comparison build used the same worktree source with the LC runtime changes removed in memory through an esbuild loader. Reverse the JS changes in f10956f, d14a6d0, b207683, a03dc8b, 02f5a66, 74b5237, 09815b4, e2af61f, 2dfc886 and d3b6ac0, newest first. This retains unrelated district, vehicle and map work and the same translation table. The comparison ran before the final correction to two Chinese punctuation patterns. Neither pattern is used by the sampled street cameras. LC10 adds no renderable content.

Medians before → integrated. JS is whole-frame main-thread time in ms.

| Camera | Low calls | Low tris | Low JS | High calls | High tris | High JS |
|---|---:|---:|---:|---:|---:|---:|
| lagoon | 75.5 → 75.5 | 647973 → 647973 | 5.4 → 5.1 | 87.5 → 87.5 | 702834 → 702834 | 5.9 → 6.25 |
| driftwood | 61 → 61 | 606628 → 606628 | 4.15 → 4.75 | 69 → 69 | 654709 → 654709 | 5.05 → 6.35 |
| cove | 57 → 57 | 435882 → 435882 | 4.9 → 4.5 | 72 → 72 | 496487 → 496487 | 5.25 → 5.75 |
| marsh | 80.5 → 80.5 | 666420 → 666420 | 5.15 → 5 | 85.5 → 85 | 752592 → 752592 | 5.2 → 4.9 |
| hill | 64 → 65 | 469024 → 469228 | 4.75 → 4.75 | 83.5 → 81.5 | 586143 → 585963 | 5.05 → 5.55 |
| street | 78 → 82 | 657886 → 658006 | 4.35 → 4.6 | 110 → 114 | 754729 → 755793 | 4.5 → 5.15 |
| bridge | 103 → 105 | 548036 → 548276 | 4.35 → 4.35 | 117 → 119 | 625941 → 626181 | 4.5 → 5.5 |
| rain | 83 → 88 | 660166 → 659938 | 4.8 → 5 | 87 → 92 | 673557 → 674477 | 4.5 → 5.15 |
| quiet | 80 → 84 | 657946 → 657706 | 4.3 → 4.9 | 85 → 89 | 671427 → 672269 | 4.2 → 3.95 |
| key-east | 110 → 114 | 906929 → 907129 | 4.25 → 5.05 | 142 → 146 | 1025012 → 1025672 | 4.85 → 5.55 |
| crown | 102 → 106 | 887522 → 887722 | 4.45 → 4.45 | 116 → 120 | 962825 → 963593 | 4.4 → 5.45 |
| west-wall | 108 → 110 | 873718 → 873874 | 4.15 → 4.5 | 133 → 135 | 945151 → 946151 | 4.95 → 6 |
| tw-east | 100 → 100 | 558529 → 558529 | 4.1 → 4.9 | 108 → 108 | 607780 → 607780 | 4.7 → 4.75 |
| tw-auction | 106 → 112 | 1009807 → 1010299 | 4.15 → 4.4 | 114 → 120 | 1058586 → 1060170 | 5 → 5 |
| tw-lagoon | 116 → 120 | 1063047 → 1063787 | 4.35 → 4.75 | 126 → 130 | 1112372 → 1113136 | 4.75 → 5.2 |
| tw-south | 117 → 123 | 1040759 → 1041439 | 4.65 → 4.65 | 125 → 131 | 1088972 → 1090048 | 4.3 → 5.7 |
| tw-tower | 99 → 99 | 556924 → 557200 | 4 → 4.65 | 111 → 107 | 608165 → 606019 | 4.2 → 5.7 |
| sunburst | 67 → 70 | 650790 → 651118 | 3.95 → 4.5 | 99 → 105 | 748993 → 754773 | 3.95 → 5.05 |
| spinwash | 68 → 71 | 651094 → 651398 | 3.8 → 4.4 | 101 → 104 | 760182 → 760962 | 4.5 → 4.85 |
| mirabel | 75 → 78 | 766227 → 767191 | 4 → 4.3 | 121 → 124 | 906978 → 906445 | 4.9 → 5.05 |

The median of paired per-view JS changes was +0.275 ms Low and +0.575 ms High. 7 Low and 10 High views exceeded +0.50 ms. The separate life tick had a median of 0–0.10 ms per view and spikes to 0.60 / 2.90 ms. It excludes downstream traffic, boats and interiors. With six frames the per-view p95 is the maximum. Integrated JS p95 exceeded 10 ms for Low lagoon and rain and High lagoon (803.6, 1,119.1 and 996.6 ms). The control also had lagoon stalls of 794.0 and 755.8 ms. These software timings are advisory.

> LC follow-up · Profile the integrated day on the target phone. High median paired JS grew 0.575 ms on software rendering, above the provisional 0.50 ms allowance. Check frame p95 and routine memory separately.

Full-world geometry plus textures from `debug.mem()` grew 130.868 → 131.156 MiB Low and 171.952 → 172.240 MiB High (+302,008 bytes each). With all three rooms cached, removing each group synchronously and comparing the deduplicated inventory gives the figures below. The last row removes all three together.

| Room | Unique bytes | MiB / cap | Low calls / tris | High calls / tris |
|---|---:|---:|---:|---:|
| Sunburst | 1,480,880 | 1.412 / 1.25 | 5 / 4,964 | 5 / 4,964 |
| Spin Cycle | 1,276,928 | 1.218 / 1.75 | 6 / 4,950 | 7 / 5,014 |
| Mirabel | 1,783,504 | 1.701 / 2.00 | 5 / 4,818 | 6 / 4,850 |
| Cache | 4,541,312 | 4.331 / 5 | — | — |

Room geometry columns use [LC7’s matched-room checks](LC7-life-rooms.md), including staff and activity props. LC10 measured resource bytes separately. Combined inventory estimate 4.619 MiB against 6 MiB, excluding render targets, heap and browser overhead. Sunburst alone exceeds P3 by 170,160 bytes. The inventory cannot establish peak tab memory.

> LC follow-up · Reduce Sunburst’s unique cached room inventory from 1,480,880 bytes to the D-009 P3 limit of 1,310,720 bytes including staff and props.

## Open questions

Can the dispatcher schedule the draw and inventory fixes before acceptance? The cost caps above use D-009 as written.

## For the dispatcher

- Please queue the quoted follow-ups. Game fixes are outside LC10. No change to the board or log, no commit, push, review request or deployment.
- Device checks remain open for 512 MiB peak tab memory, 8 s to title, 1 s arrival hold, JS timing and the 256 KiB routine-state cap. These desktop runs did not measure phone behaviour. No network or dependency installation was needed.
- The fixtures cover staged hand-offs, so unscripted traffic over entire routes remains unverified. The TW1 sample covers the five noon cameras with Lagoon down. Other weather and lift permutations were outside this sample. No saved integrated parent was supplied, so the paired comparison reconstructs one as described above.
- The build temporarily wrote `dist/index.html` and the README credits. Both restored byte for byte. The requested handoff is the only additional delivered file outside the five-file list. No other brief gaps.
