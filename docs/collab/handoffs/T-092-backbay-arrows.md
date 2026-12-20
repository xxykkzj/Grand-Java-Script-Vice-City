# T-092 Back Bay walk arrows

Codex · `agent/codex/T-092-backbay-arrows`

- `src/world/wayfinding.js` mounts the full T-072 pink arrow at 2.98 m, scales its face by 1.85 and turns it toward the rear-walk sightline. A west-pointing `BACK BAY` destination panel sits at 3.30 m on the same central-return lantern. Both use the existing light pool and render batches.
- `tests/addresswalk.py` requires both formerly expected failures to pass. The return leg checks the named `BACK BAY` panel, and the rear-walk pin keeps the original pink-pixel threshold.
- `tests/signstest.py` checks the west-pointing panel and its two faces in the shared text atlas. The existing support, clearance and light-pool checks include both blades.

## Verification

- `npm.cmd run build` succeeded for the baseline, first implementation and final implementation. The final HTML was 3,584,273 bytes, up 89 bytes from the 3,584,184-byte clean-source build and down 5,671 bytes from the checked-out artifact.
- `python -B tests/addresswalk.py` first passed 215 checks and failed 2. The 8.1-pixel arrow produced one pink pixel at noon from the rear-walk pin in both languages. After scaling the arrow further, the confirming run passed 217 checks with 0 failures. Both directions passed in English and Chinese at noon and 22:00.
- `python -B tests/signstest.py` passed 38 checks with 0 failures. `python -B tests/smoke.py` passed 23 checks with 0 failures. All five smoke placement checks returned `[]`, and the walk, signs and smoke runs reported zero page errors. The checks used the requested local Chrome executable with SwiftShader.

## Performance

The paired `viewperf.py` measurement used the same 960 × 540 SwiftShader viewport and seed 19 for both builds, with ten warmup frames and six measured frames per view. The eye-height cameras were at the rear-walk pin (−50, −136) and at the beach approach to the central return (−8.8, −136), each at noon and 22:00. Both were aimed at the central lantern (−7.6, −140.9), at heights 2.98 m and 3.30 m respectively.

The larger arrow uses the same number of triangles as the compact model. The destination panel adds 520 triangles across the existing solid, neon and text batches and one point to the existing glow batch, with no added draw calls from the sign geometry.

All 16 draw-call and triangle comparisons passed the +10% budget. Draw-call medians were identical and the largest measured triangle increase was 0.20%. All six placement checks were clean on both tiers and both builds. Frame gaps and JS timings are advisory under SwiftShader.

| Tier and view | Draw calls | Triangles | JS ms | p50 / p95 gap ms |
| --- | ---: | ---: | ---: | ---: |
| Low rear pin 12:00 | 72 → 72 | 654,506 → 655,662 | 4.45 → 4.75 | 245.05 / 272.30 → 305.60 / 351.20 |
| Low rear pin 22:00 | 72 → 72 | 653,734 → 655,046 | 4.30 → 4.35 | 254.20 / 260.40 → 293.55 / 363.10 |
| Low beach arrival 12:00 | 65 → 65 | 649,544 → 650,064 | 4.00 → 3.80 | 196.80 / 211.80 → 208.85 / 211.90 |
| Low beach arrival 22:00 | 67 → 67 | 649,604 → 650,124 | 3.65 → 3.95 | 211.85 / 217.80 → 202.70 / 205.90 |
| High rear pin 12:00 | 94 → 94 | 727,343 → 728,715 | 5.50 → 4.80 | 342.05 / 441.90 → 220.95 / 236.00 |
| High rear pin 22:00 | 78 → 78 | 666,068 → 667,272 | 4.95 → 3.85 | 275.40 / 290.60 → 217.85 / 218.00 |
| High beach arrival 12:00 | 86 → 86 | 721,036 → 722,184 | 4.35 → 4.55 | 187.70 / 720.10 → 169.45 / 169.50 |
| High beach arrival 22:00 | 72 → 72 | 661,744 → 662,264 | 3.60 → 3.55 | 175.50 / 187.50 → 163.45 / 677.80 |

## Open questions

None. The rendered pixel checks cover the route at the test resolution on Low. Timing on physical devices and human reading distance were outside this verification.

## For the dispatcher

- The build temporarily rewrote `dist/index.html` and `README.md`. Both were restored byte for byte. The local `.t092-work` directory contains temporary build and test files. The command runner rejected its cleanup because the approval request failed. Exclude the directory when collecting the changes.
- `src/world/streetscape.js` already supplies the shared render batches and the sign atlas. The placement change uses those through `src/world/wayfinding.js`.
- No dependency installation, network testing, changes outside the worktree or outstanding brief items.
