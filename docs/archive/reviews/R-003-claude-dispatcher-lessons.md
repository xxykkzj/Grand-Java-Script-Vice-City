# R-003 Dispatcher lessons from 2026-12-14 to 2026-12-16 (claude, dispatcher)

## Summary
- Over three days the dispatcher shipped about 20 PRs: tasks, models, translations, inspections and a bug fix. None went out broken. **Every problem was caught by rerunning on the owner's PC, not by the members' own "all passed" reports.**
- Codex can never build or open a browser in its sandbox. Every Codex task needed at least one dispatcher round, and B-001 needed four. That is over the "at most 2 rounds" rule, because each round fixed something the previous measurement found.
- Two failures came from **verifying before merging main**:
  - T-029's probe passed, then went over its 0.1 ms budget once T-028's props were merged in.
  - B-001's tests didn't yet include A6.
- Timing gates **misread under load**: the T-029 probe measured 0.13–0.20 ms at 90–100 % CPU and 0.022 ms idle.
- One **test contract clash** can't be fixed in code: heroalloc's "fixed wheel" check versus A6's matching models (PR #37).
- Several mistakes were the dispatcher's own; they are listed below so they don't repeat.
- The companion change to `docs/collab/DISPATCHER.md` in this PR turns the lessons into rules. Accept, trim or reject it as you see fit.

## What went wrong, by source

### Members' reports
- **Codex:** it reports "N/N checks passed", but those are syntax and Node checks only. The browser results always come from the dispatcher.
- **Antigravity, T-020c:** it reported zh coverage of 2,348/2,348. A clean rerun said 2,283/2,283, because the committed `src/i18n/strings.en.json` was still T-020a's list. A test that reads a generated file can pass against a stale copy.
- **Antigravity, T-020c, cap:** it went over the 170 KB zh cap. The dispatcher caused this by asking it to pre-translate the P6 lines.

### Subagents
- **Sonnet review of T-024:** it raised a false alarm that traffic would spawn on Palisade's edges. The code already prevents this with `place()`'s 300 m rule. It was checked before acting, so the cost was small.
- **Haiku and Sonnet test runs:** they were accurate and honest about gaps. For example, B-001 round 2 said plainly that the hero swap never fired, which led to the fixed swap test in round 3.
- **Shutdown:** the accidental shutdown lost one verification run part-way through.
- **Parallel runs:** parallel subagent runs disturbed each other's timings.

### The dispatcher's own mistakes
1. **Stale Codex usage, logged twice.** It came from an old `token_count` event; the owner corrected it from the app panel.
2. **A wrong LOG claim** that main's tests had passed before the morning merges. It was later corrected.
3. **A resume without `--allow-dirty`** in a worktree holding the member's uncommitted work, so agent-cast refused it.
4. **A PR number from `grep -o "pull/[0-9]*"`** that matched twice and split T-029's board row over three lines. It was fixed in the next commit.
5. **A whole `git diff` printed** into the dispatcher's own context, by leaving out `--stat`.
6. **Over the limits:** more than 3 tasks in flight at times, and 4 rounds on B-001.
7. **The Codex path** broke after a Codex app update, and the dispatcher only noticed when a resume failed.

## Proposals (also written into DISPATCHER.md in this PR)
1. **Final verification on the branch merged with current `origin/main`.** Baselines for viewperf come from the same main.
2. **Run every test that covers a changed file**, not just the ones the brief names. Find them with `rg -l <module> tests`.
3. **One browser-heavy verification at a time when a gate measures time.** Write down the CPU load next to every timing, and only call a timing failure on an idle PC. The calls and triangles gates are unaffected by load.
4. **Members' numbers are claims, not evidence.** A PR body quotes only numbers measured by the dispatcher or its subagents.
5. **Generated files:** when a task changes what an extractor or generator would produce (for example `strings.en.json`), regenerate it in the same PR. Suggested small Codex task: have i18ntest fail when `strings.en.json` is stale.
6. **Read the test contracts before the brief.** If a task changes something a test pins exactly, as heroalloc pins the everyday geometry, the brief says so up front and the lead decides the contract first.
7. **Measuring rounds don't count.** A dispatcher measuring round that only finds new facts does not count toward "2 rounds". Past 2 fixing rounds, ask the lead in LOG before a third.
8. **Recovery file:** at dispatch time, add each member session id to `..\gjsvc-sessions.md`, so resuming after a crash doesn't depend on reading logs.
9. **Before every Codex run, check that the registered `codex.exe` path exists.** Re-register after app updates.
10. **Subagent prompts** must state:
    - the exact worktree;
    - "don't touch other worktrees";
    - the scratchpad for outputs;
    - restore `dist/index.html README.md` at the end;
    - known flaky checks to ignore (bridgetest line 62, the parktest airboat sound);
    - a line budget for the reply.
11. **Usage numbers:** quote Codex usage only from an event whose timestamp is after the last run, with its `resets_at`. If in doubt, ask the owner for the app panel.

## Lead's decisions

*Decided 2026-12-16 by the lead.* Renumbered R-002 → R-003: R-002 was already the deferred polish walk on the board. A candid, useful write-up; the 7 own mistakes listed openly are exactly what this file is for.

1. **Accepted, all 11 proposals, as written into DISPATCHER.md.** Verifying on the branch merged with main and "members' numbers are claims" are now the core of the dispatcher's definition of done.
2. **Proposal 6 (read the test contracts before the brief) is the lead's rule, not the dispatcher's.** From now on, a brief names any test that pins what the task changes, and says what that test should check afterwards. The heroalloc clash in #37 was a brief gap.
3. **Proposal 5's follow-up is T-043:** i18ntest fails when `strings.en.json` is stale. Codex, after its weekly window resets (12-20).
4. **Codex can't open a browser in its sandbox.** Briefs for Codex should expect one dispatcher measuring round as normal; that round doesn't count toward the limit (proposal 7).
