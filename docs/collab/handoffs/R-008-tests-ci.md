# R-008 · Tests and CI review handoff

Codex · `agent/codex/R-008-tests-ci-review` · base `c90d876` · review only

## What changed

- `docs/reviews/R-008-codex-tests-ci.md` inventories all 45 files and proposes a 39 → 30 browser matrix, specific migrations and deletions, failure ownership, gates, brief wording and sequenced board rows. R-007 read with git show at `c6d316b`.
- `docs/collab/handoffs/R-008-tests-ci.md` records my checks and the evidence limits.

## My verification

No dependency installation. Ran the two standalone scripts with Node, Python with bytecode disabled and local Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe` with the shared software-rendering flags. Browser runs were sequential. These are my results, separate from the source and handoff counts in the review.

| Command or check | Passed | Failed | Notes |
|---|---:|---:|---|
| npm run build | 0 | 1 | esbuild missing, no fresh HTML |
| Python syntax via ast.parse | 42 | 0 | Every Python file |
| Workflow selector, offline | 10 | 0 | Extracted the embedded Node program. Schedule, ordinary saves edit, test edit, language, common, workflow, full label, single Node, single Python and invalid stem. Excluded the shell redirection after an initial harness parsing error. |
| node tests/addressdata.mjs | 8 | 0 | 0.09 s |
| node tests/boardtool.mjs | 15 | 1 | Same failing fixture on two runs. Board copy rejects bare AR on line 66. |
| python tests/camfollow.py --logic | 40 | 0 | 0.23 s |
| python tests/vaulttest.py --node | 47 | 0 | 0.22 s |
| python tests/smoke.py | 23 | 0 | 41.1 s, five placement lists empty and zero page errors |
| python tests/midspan.py | 7 | 0 | 17.0 s |
| python tests/unstuck.py | 12 | 0 | 30.7 s |
| python tests/regiontest.py | — | 1 script error | 18.9 s to abort, missing entries at the first registry map |
| python tests/oldtownfix.py | 35 | 0 | 25.5 s |
| python tests/bridgetest.py | 20 | 0 | 35.2 s |
| python tests/r004fixes.py | 37 | 6 | 307.2 s, no page errors |

All seven Chrome suites used the **existing** tracked bundle from `15930d1`, before the registry in T-054 and slalom fix in T-085. These samples measure workload and cannot validate current game sources. Separate touch and keyboard replays using SLALOM_CAMERA on the same HTML each travelled 19.70 m with the timer stuck at 0.03 s, the next ring still 1 and an unwanted restart after leaving. This matches the pre-fix behaviour in the T-085 handoff. The full-run summary alone did not preserve the individual six labels.

No rendering changes or affected views. No paired Low/High benchmark, no measured calls or triangle deltas. Tracked HTML stayed at 3,299,225 bytes (+0 bytes). Root README and dist were clean, so no restoration was necessary.

## Open questions

Lead to decide on the impact-based perf rule and timing of the coordinated index migration. No changes to policy or gates take effect from this review.

## For the dispatcher

- Both requested gh queries were denied access to CLI configuration. Retrieve hosted attempts, logs and step medians while retained. The review distinguishes reported incidents, local-only evidence and estimates. The seven-day history is incomplete.
- Resolve the reproducible board ID failure before trusting a green build. With the locked dependencies installed, rebuild and check regiontest and r004fixes against current sources. The full browser suite and hosted workflow were not run here.
- Keep T-089 and T-090 ownership intact. Wait for T-084 and T-086 before splitting their destination file. Board rows are suggestions only.
- Only the claimed review and requested handoff are for delivery. No board, log, source, test or workflow edits. No commit, push, PR or deployment.
- Brief discrepancies include the Python versus browser count, absent local npm packages and out-of-date checked-in game. No external project edits needed.
