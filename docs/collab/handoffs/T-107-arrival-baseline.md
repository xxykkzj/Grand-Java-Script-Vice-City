# T-107 forced-arrival baseline on main

Measured 2026-12-21 on local main at `118bdd447ba627401ba98f7861dbb47a9a22cd63`, without T-107.

| Starting tier | First lap max ms | Second lap max ms | Post-lap switch sequence max ms | ≤1,000 ms |
|---|---:|---:|---:|---:|
| Low | 1,905 | 1,685 | 2,698 | 10/13 |
| High | 838 | 2,180 | 1,393 | 9/13 |

Main's arrival maxima are broadly comparable to T-107's, with four of six phase maxima higher and an overall peak of 2,698 ms versus 2,273 ms. [T-107 measurement](T-107-canvas-lifetimes.md#verification)

Main exceeded 1,000 ms on 7 of 26 forced holds. On the Low-start page, Palisade exceeded it on both laps and Key exceeded it after the switch. On the High-start page, Tidewell and Palisade exceeded it on lap two, and Palisade (1,055 ms) and Key exceeded it during the switch sequence.

## Method and verification

- Ran the existing `tests/memtest.py` tour once via Python `runpy`, with local headless Chrome 159.0.8154.110, confirmed SwiftShader, precise memory info, a 960 × 540 viewport and seed 42. One browser ran separate Low then High pages through the same 14 camera views, two laps and post-lap tier-switch sequence. The tour, first-frame completeness checks and collection schedule came from the existing script.
- An in-memory property observer recorded each continuous interval from setting `game.arrivalHold` to clearing it, using `performance.now()`. The interval includes scheduling delays and ends before the curtain fade and presentation. Both pages completed all 40 scripted visits with no open holds at the end. Neither page recorded a hold before the laps. Table entries are rounded to whole milliseconds and the threshold was applied before rounding.
- Other sessions were active. Whole-machine Windows CPU use was sampled about once per second during each tier. Low averaged 71.7% (22.4–97.4%, 72 samples). High averaged 90.9% (54.0–100.0%, 84 samples). These figures include the benchmark. The T-107 handoff provides no matched CPU samples, so this single comparison cannot isolate the effect of T-107.
- Offline `npm.cmd run build` passed once. The rebuilt HTML was 3,694,144 B, 5,840 B smaller than the checked-out HTML. Title and full-world times were 3,661 and 7,336 ms on Low, and 5,515 and 12,110 ms on High.
- The memtest run passed 2/2 starting tiers with zero failures. The subsequent `python -B -u tests/smoke.py` passed 23/23 with zero failures. All five placement checks were clean and no page errors were reported.

## For the dispatcher

- This measurement covers arrival holds on desktop SwiftShader. Native renderer working set and physical phone timing were outside this run.
- The build temporarily regenerated `dist/index.html`, `README.md` and the ignored English string index. The original HTML and README were restored and checked by SHA-256, and the generated index was removed. This handoff is the only deliverable. No source or test edits, dependency installation or network verification.
