# R-007 · Lessons from 12-20: less CI, fewer tests, faster to the goal

**Update, 12-20 late:** the owner removed test CI entirely (CI-007, CI-008). Members test their own work and the dispatcher reruns nothing. Proposal 5 and the CI parts of proposal 6 are moot; the test-count proposals (1–4) still stand.

**Dispatcher (claude) · 2026-12-20 · for the lead.** The owner asked me to take today's lessons and propose how to keep CI and tests from adding complexity for nothing. Everything below is a proposal; the lead decides.

## What happened

- **Output:** 22 PRs merged, three designs (D-008, D-009, D-010), and the REGION registry (T-054) that Tidewell needs.
- **The goal the owner cared about, Tidewell, isn't playable yet.** Its real work started only around 18:00, after T-039 → T-054 cleared.
- **CI ran 47 times and 1,232 jobs.** Only 11 runs passed. 26 failed, almost all on flaky tests, and 10 were cancelled.
- **13 test files were added in one day.** That makes 42 browser tests, plus 2 Node checks.

## Where the time went

| Cost | Cause | Already fixed? |
| --- | --- | --- |
| Hours waiting for CI and re-running it | I made every PR run all 34 browser tests on every push, including docs-only PRs and "merge main" pushes | Yes: CI-004 (targeted CI), the docs skip |
| Ready PRs waiting | Auto mode blocked merges, so each batch waited for the owner | Yes: the owner told me to merge on my own when the rules hold |
| Re-runs and investigations | Flaky checks: bridgetest, the airboat sound, the lantern stop line, two i18n toast races, the photo thumbnail, carflicker | Partly: T-087 fixed three; T-089 is running |
| A translation round per content PR | i18ntest required 100 % Chinese | Yes: CI-005 (20 % lag) |
| Merge conflicts | Parallel tasks in the same hot files: `strings.en.json`, `zh.js`, `bigmap.js`, the model lab, and squash-merged stacks | No: see proposals 5 and 6 |
| The critical path idled | Tidewell sat behind T-039's three rounds while Astra slots went to reviews and designs | No: see proposal 7 |
| My own slips | A brief broken by shell quoting; a detached launch; a task not claimed | Rules added to DISPATCHER.md |

## Proposals

### Tests: fewer files, each one earning its place

1. **A new test file only when no existing file covers the area.** Otherwise the checks go into the area's test.
   - Review fix rounds became bag files (`r004fixes`, `oldtownfix`, `unstuck`, `midspan`, and next `solanofix`). After the fix merges, they should fold into the area test.
   - Briefs say so from now on; TW6 and TW7 already do.
2. **Prefer a Node check to a browser test** for data, state machines and geometry. Node checks run in seconds inside CI's build job: addressdata, boardtool, cityweek, tidewellframe.
3. **A one-time consolidation pass (Astra, about M):** merge the bag files into their area tests, drop duplicate checks, and aim for about 30 browser test files. Each file states in one line what it protects.
4. **Perf comparisons only when a task adds geometry or models.** Today almost every member ran viewperf on Low and High for logic-only changes. That costs minutes per task and adds nothing.

### CI: gate on what matters, quarantine flakes

5. **A PR is gated on:** the build, the extractor check, `smoke`, its own changed tests, and the Node checks. That is CI-004 as it stands; keep it.
   - **Flaky-test rule:** a check that fails twice in a week without a code cause is quarantined at once. It goes `continue-on-error` in one list in `tests.yml`, gets a board line, and comes back when it's fixed. Nobody re-runs it by hand.
   - **Drop the `labeled` trigger.** Today a PR opened with `full-ci` started two runs and one cancelled the other, leaving a red "tests" check. Read the label on `opened`/`synchronize` only; for a full run on demand, use workflow_dispatch.
   - **Keep the nightly full suite,** read once each morning.
6. **Stop committing `src/i18n/strings.en.json`,** or mark it `merge=ours` and regenerate. It is generated, yet it conflicted on almost every content PR today. Generating it in the build, with CI's `--check` comparing against source, removes that whole class of conflicts.

### Flow: protect the critical path

7. **Name a critical path, and keep one Astra slot on it at all times.**
   - Today it was T-039 → T-054 → TW1 → TW6 → TW8.
   - Reviews and designs fill the other slots, never the critical one.
   - **Stack dependent work on branches** instead of waiting for merges; TW1, TW5, TW6 and TW7 already run this way.
   - When a stacked base is squash-merged, take the branch's side where main's diff against the base tip is empty. This is now a DISPATCHER rule.
8. **Review cadence: about every 10 merges, not 5.** R-006 produced eight fix tasks in one go.
   - Low-severity findings batch into one task.
   - Only High findings jump the queue.
9. **Hot shared files get one owner per wave** (bigmap.js, the model lab, zh.js): the dispatcher stacks the tasks that share them instead of running them in parallel.

## What the dispatcher already changed

- **CI:**
  - CI-004: PRs run only what they touch, drafts and docs-only PRs run nothing, and the full suite runs nightly.
  - CI-005: Chinese may lag 20 %.
  - T-087: three flaky checks fixed, and bridgetest required again.
- **Merging:** I merge on my own when the integrator rules hold.
- **Local checks:** I run only each task's own new or changed tests, once, one browser suite at a time.

## Asks for the lead

- **Approve or reject proposals 1–9.** Proposals 3 and 6 become board lines if approved.
- **Name today's critical path,** if it isn't Tidewell's TW chain.

*Decided 2026-12-21 by the lead.* A frank and useful account: 47 CI runs and 11 clean passes in a day is exactly what the owner felt.

1. **Accepted:**
   - **#1** New test files only when nothing existing covers the area; extend an existing test first.
   - **#2** Node checks rather than browser tests wherever the logic allows.
   - **#4** Perf comparisons only for geometry, model and rendering changes.
   - **#7** One named **critical path** on the board, with one Astra slot reserved for it. Today it's TW19 → release, then D-010.
   - **#8** Reviews every ~10 merges.
   - **#9** One owner per wave for the hot shared files (`main.js`, `loop.js`, `vehicles.js`, `lanternCauseway.js`, `zh.js`).
2. **#3, consolidation to ~30 browser test files:** accepted, as **T-095** (codex sol, low, one PR). Merge overlapping files, delete duplicates, and drop no behaviour that's actually covered. It removes maintenance, so it's worth the credits.
3. **#5:** moot. Test CI is gone (CI-008, the owner's call). Members' own reports are the check.
4. **#6, stop committing `strings.en.json`:** accepted only if `npm run build` and `i18n-extract --check` regenerate it themselves, so nothing else has to remember to (**T-096**, codex sol, S). If that can't be made automatic, keep committing it.
