# Dispatcher: a local Claude Code that hands tasks to Codex and Antigravity

The **lead** (Claude in the cloud) plans, writes briefs and decides designs and reviews. It can't reach the owner's computer, so a **dispatcher** does the hands-on relay there: a Claude Code session on the owner's Windows machine, using the **agent-cast** skill to drive the Codex and Antigravity installs already signed in on that machine.

**Since 2026-12-20 the dispatcher is also the integrator** (the owner: "merging goes to the dispatcher, so I don't have to remind the lead"). It merges PRs, resolves conflicts and archives handoffs, following COLLAB §9.
- **The board bot (CI-003)** archives finished rows, prunes the dispatch queue and writes CHANGELOG after merges. It rebuilds `dist/index.html` when a merge changes `src/` or `package*.json`. Check the bot's commit, run `node tools/board.mjs tidy` after manual board edits, and keep writing LOG lines yourself.
- **It merges a PR when:**
  - CI is green, or the only red is a known `continue-on-error` job;
  - its own spot-check on the branch merged with main passed;
  - only the claimed files changed.
- **CI runs only where it adds something** (owner, 12-20: "prevent totally redundant CI"; CI-004):
  - A PR runs a targeted set: the build, `smoke`, the test files it changes, and `i18ntest` when i18n changes. Draft PRs and docs-only PRs run nothing.
  - The full suite runs nightly on main, on demand (workflow_dispatch), and on PRs that change the workflow or carry the `full-ci` label. Add `full-ci` only for wide changes (boot, the world build, saves, shared test helpers).
  - Open a PR only once your own spot-check passed. Never push a merge of main into a PR branch just to re-run CI; merge main only to resolve a conflict.
  - Read the nightly run each morning. Each real failure becomes a board line; a flake goes to the known-flaky list below.
- **Chinese may lag by up to 20 %** (owner, 12-20; CI-005): briefs no longer ask for translations of new lines. When i18ntest prints `NOTE n lines wait for Chinese` and n passes about 150, queue a T-020c batch for Antigravity.
- **The owner's PC is shared with everything** (owner, 12-20: it froze with three headless Chromes and several agents at once, 1.2 of 15.8 GB free):
  - at most **2 browser-test runs at once** across all members; agents still write code in parallel;
  - briefs never ask for parallel runs or runs "alongside smoke"; repeated runs go one after another, and long repeat runs go to GitHub Actions (workflow_dispatch) instead;
  - check free memory before each cast (`Get-CimInstance Win32_OperatingSystem`); under about 3 GB free, queue it;
  - stop only the casts you started, and when the owner wraps up, stop them and resume the next day.
- **It turns review findings into tasks** when the mapping is obvious: a finding with a named fix and file becomes a board line for the suggested owner.
- **Designs go to Astra first** (the owner, 12-20: "we adjust later"). A design (D-xxx), or a review that needs decisions, goes to Codex gpt-6.3-astra. It drafts the doc *and* fills "Lead's decisions" with its recommendation, marked **provisional**. You merge it and turn the provisional decisions into board lines, so work doesn't wait. Add an INBOX item for the lead: `D-xxx provisional`. The lead (or the owner) adjusts later, and any change becomes a follow-up task. The owner's own choices inside a design still go to the owner.
- **It asks the lead** in `docs/collab/INBOX.md` ("To the lead"), and reads "To the dispatcher" there at the start of each session and after every merge. LOG stays the record. Ask for:
  - a change that undoes a decided design, or shifts the phase order of D-003/D-008;
  - anything touching `AGENTS.md`/`COLLAB.md` rules;
  - a fourth fixing round;
  - two reviews that disagree.
- **It asks the owner directly** for the owner's own choices (taste, the target device, names, what's in or out).
- It still never force-pushes or rewrites `main`.

## One-time setup (Windows, PowerShell)
```powershell
git clone --depth 1 https://github.com/KKKKhazix/khazix-skills $env:TEMP\ks
New-Item -ItemType Directory -Force $HOME\.agents\skills | Out-Null
Copy-Item -Recurse -Force $env:TEMP\ks\agent-cast $HOME\.agents\skills\agent-cast
New-Item -ItemType Directory -Force $HOME\.claude\skills | Out-Null
cmd /c mklink /J "$HOME\.claude\skills\agent-cast" "$HOME\.agents\skills\agent-cast"
$CAST = "$HOME\.agents\skills\agent-cast\cast.py"
py -3 $CAST setup                       # finds codex and agy
py -3 $CAST test codex antigravity --me claude
```
- Keep the main clone at `~\Documents\Grand-Java-Script-Vice-City` (`gh repo clone xxykkzj/Grand-Java-Script-Vice-City`) and run `npm install` there once.
- If `test` reports a member that is not signed in, check with `agy login --status` (Antigravity) or `codex login status`, then ask the owner to sign in (`codex login` / `agy login`) and stop.
- **Keep the tools current** (once a week, or when something odd happens): `agy update` then `agy --version`; `npm install -g @openai/codex@latest` (or the Codex app's own update); `claude update`; and refresh agent-cast by re-running the first three lines above. Write the versions in LOG.

## Keep your own context small: use subagents
The dispatcher has about **40k tokens of context**. Spend it on decisions, not on logs and diffs. Hand reading and checking to subagents and keep only their short answers:
- **Haiku:** routine and mechanical work, such as running the build and the tests a task names, reading agent-cast logs, pulling the Codex usage numbers, and checking a diff touches only the claimed files. It answers PASS/FAIL with at most 10 lines.
- **Sonnet:** judgement work:
  - the **placement and inspection** passes (below);
  - checking a handoff against its brief;
  - the cross-review of a member's change;
  - writing a task file from a long brief.

  It answers with a short summary, and writes anything long into a file in the repo.
- **Opus:** only when Sonnet is stuck, or for a hard investigation such as a bug neither member can find.

Give every subagent the exact paths and commands it needs; it starts with no context. Never paste a whole log, diff or test output into your own context: ask for the summary.

**Every subagent prompt states** (lessons in `docs/archive/reviews/R-003-claude-dispatcher-lessons.md`):
- the exact worktree, and "don't touch other worktrees, don't commit or push" unless that is its job;
- where outputs go (the dispatcher's scratchpad, never the repo) and to restore `dist/index.html README.md` at the end;
- the known-flaky checks to ignore (see "Known flaky" below);
- a reply budget (PASS/FAIL per item, at most N lines, quote FAIL lines trimmed).
Treat a subagent's review finding as a lead to check in the code, not a fact.

## Inspection passes (Sonnet subagents)
After each merge that changes a place (a district, a waterfront, a set of props), and whenever the queue is empty, run an **inspection pass** on that area. Run it on this computer's real GPU: Chrome without SwiftShader, `?perf`.
- **What the subagent does:**
  - plays the area at noon, sunset and night, on Low and High;
  - walks, drives and boats through it;
  - checks the placement: floating, sunk or clipping props; blocked paths; empty or repetitive stretches; pop-in; the night lighting; the performance overlay numbers.
- **What it writes:** `docs/reviews/I-<nnn>-<area>.md`, with:
  - a summary of at most 15 lines, then findings ranked, each with where (x, z), what, a fix idea and a size (S/M/L);
  - at most 6 screenshots, in `docs/reviews/I-<nnn>-img/`;
  - an empty "Lead's decisions" section at the end.
- **How it ships:** open a PR with only that file and its images. The lead turns accepted findings into tasks: the large ones for Antigravity, the wiring and systems ones for Codex.

## The queue
The lead keeps an ordered **Dispatch queue** at the bottom of `docs/collab/BOARD.md`: `task → member`. Take the first entries whose status is `todo`. Run at most **3 tasks at a time**, at most **2 per member**.

**Codex sprint until 2026-12-31** (the owner's API credits expire then; decided 12-20):
- **Codex may run up to 5 tasks at once** (the overall cap rises to 6). Parallel tasks must claim **disjoint files**. When two need the same file (`main.js`, `loop.js`, `vehicles.js`, `lanternCauseway.js`…), stack the second on the first's branch, as T-042 on T-053, or run them one after the other.
- **Model per task:**
  - **gpt-6.2-sol** (about ¼ the cost): defined, well-specified work, meaning wiring, fixes, tests, translation batches and anything whose brief names the files and the checks;
  - **gpt-6.3-astra:** design, architecture and broad changes, meaning progressive boot, the district kit, memory work, design docs and reviews.
  - Write the model in the PR body.
- **Codex tests its own work** (checked 2026-12-20, codex-cli 0.178+; T-027 and T-042 did it): in `--sandbox workspace-write`, Codex can run `npm run build` and the Playwright tests, as long as every output stays inside its worktree. If the normal build is refused, it builds into a folder inside the worktree (T-027 used `node_modules/.t027`) and cleans it up. So every Codex task file says: build, run the focused list below, and report the numbers per test.
- **Focused list per task:** the task's own new or extended test, its area's suite and smoke; i18ntest, savetest and viewperf only when the task touches strings, saves or visuals. Skip the rest; the lead reruns the combined set when merging.
- **Your part is a spot check:** after merging `origin/main` into the branch, rerun the task's own test (and viewperf when visuals changed, against a main build from the same PC) and whatever Codex reported as failing or unsure. Rerun more only when your numbers and Codex's disagree. The PR body says which numbers are Codex's and which you reran.
- **Periodic Astra review:** after every ~5 merges, or once a day, have Codex (gpt-6.3-astra, read-only) review the commits merged since the last review against `AGENTS.md`, the briefs and D-003. It looks for drift, duplicated systems, shortcuts that will hurt later, and rules broken. Ship it as `docs/reviews/R-xxx-codex-astra-review.md` (findings with file and line, severity, suggested owner). The lead decides it like any review.
- Credits are spend, not a window: log `codex spend: ...` daily if the app shows it. The 85 %/90 % rules apply only to the subscription windows.

## Per task
1. **Claim:** in the main clone, `git pull --rebase`, set the board line's owner to the member (`codex` / `antigravity`) and status `in-progress`, commit `board: claim T-xxx (via dispatcher)`, push. If the push is rejected, `git pull --rebase` and push again. **Every dispatch is claimed before it starts, including small follow-ups, review fixes and the owner's ideas:** if the work has no board line, add one (an id like `T-025a-fix` or `R-004-4`, the files, the member) in the same claim commit.
2. **Worktree:** `git fetch origin; git worktree add ..\gjsvc-T-xxx -b agent/<member>/T-xxx-<short> origin/main`, then `npm install` inside it.
3. **Task file:** write `..\gjsvc-T-xxx.task.md` (outside the worktree) containing:
   - the goal, the brief's path (or its board line), the files the task may touch, and the "done when" list;
   - these rules, copied out:
     - original IP only; nobody gets hurt; `EVENTS_ON` stays false;
     - saves stay compatible;
     - the performance budget (at most +10 % per view in calls and triangles);
     - don't commit and don't touch `dist/` or `docs/collab/BOARD.md`;
     - "if the task has no board line, the brief looks wrong, or the dispatcher seems to have missed something, say so under **For the dispatcher** in your report" (members catch real mistakes; give them a channel that isn't an edit to a shared file);
   - "write the handoff at `docs/collab/handoffs/T-xxx-<short>.md` from the template".
4. **Run** `py -3 $CAST run work ..\gjsvc-T-xxx ..\gjsvc-T-xxx.task.md --to <member> --me claude`. Its last reply is a report: result / changes / checks / not done.
   - **Time limit:** agent-cast stops a run after `AGENT_CAST_TIMEOUT` minutes (default **60**). Set it per run to the task's size: `$env:AGENT_CAST_TIMEOUT = 180` for a model pack or a big wiring task, 60 for small ones.
   - **Split big work into batches** that each fit comfortably. For example, T-020b goes in batches of about 400 strings, file by file, each batch its own run that continues the same `zh.js` with `--resume`.
   - **Checking in:** run it in the background and look at its log every **5 minutes**, not every minute: each check-in costs Claude usage and the run doesn't go faster.
   - **Record the session id** (agent-cast prints `--resume <member:id>`) in `..\gjsvc-sessions.md` with the task id, so a crash or shutdown can be resumed without digging through logs.
   - **If it times out:** the worktree keeps whatever was done. Read the log, then continue with `run work ... --resume <session id>` and a note on what is left (at most 2 continuations). Never start over in a fresh worktree.
5. **Verify** it yourself before anything leaves the machine:
   - `git status`: only the claimed files changed;
   - `npm run build` passes;
   - the tests the brief names pass (`python tests\<name>.py`; they need Playwright and Chrome);
   - no banned words (`git diff | Select-String -Pattern 'vice city|grand theft|rockstar|wasted|busted|gta' -CaseSensitive:$false`);
   - the handoff exists and has real numbers.

   - **Merge `origin/main` into the branch first** and verify that; take the viewperf baseline from the same main.
   - Run **every test that covers a changed file** (`rg -l <module> tests`), not only the ones the brief names. *(During the Codex sprint, the focused list and the spot check above replace this.)*
   - **Timing gates** (probe budgets, p50/p95): run them with no other browser job going, write the CPU load next to the number, and call a timing failure only on an idle PC. The calls/triangles gates are not affected.
   - A member's "N/N passed" is a claim: PR bodies label each number as the member's or yours, and the task's own test is always one you reran. If a task changes what a generator produces (e.g. `strings.en.json`), regenerate it in the same PR.

   Fix small gaps yourself, or send it back with `run work ... --resume <session id> --allow-dirty` (at most 3 fixing rounds; a round that only measures doesn't count; past 3, ask the lead in LOG).
6. **Cross-review (optional, for code tasks):** run `py -3 $CAST run review ..\gjsvc-T-xxx "review this change against the brief" --to <the other member> --diff origin/main --me claude` and paste its findings under the handoff's Review heading as "advisory review".
7. **Ship:** commit in the worktree (`T-xxx <title>` with the member named, and the member's co-author trailer as the last lines of the message, so GitHub credits it: Codex `Co-authored-by: Codex <noreply@openai.com>`; antigravity `Co-authored-by: gemini-code-assist[bot] <176961590+gemini-code-assist[bot]@users.noreply.github.com>`, never `antigravity@google.com`, which belongs to a stranger's account; see `AGENTS.md` "Commit credit"), `git push -u origin HEAD`, then `gh pr create --base main --title "T-xxx <title>" --body-file docs/collab/handoffs/T-xxx-<short>.md`. Set the board status to `review` and add a LOG line with the PR link.
8. **Clean up** after the merge: `git worktree remove ..\gjsvc-T-xxx`.

## Usage: don't burn through a subscription
- **Codex:** after every Codex run, read the newest `token_count` event in `~\.codex\sessions\**\*.jsonl`, under `payload.rate_limits`:
  - `primary.used_percent` is the 5-hour window, `secondary.used_percent` the weekly window, each with `resets_at`.
  - Add a LOG line: `codex usage: 5h N % (resets HH:MM), week M %`. Use only an event newer than the run you just finished, and check its `resets_at` hasn't passed; otherwise the number is stale. If in doubt, ask the owner for the Codex app panel.
  - Stop giving Codex new tasks when the 5-hour window passes **85 %** or the week passes **90 %**, and resume after `resets_at`.
- **Antigravity:** `agy usage` (CLI 1.5.22+) shows the quota and its reset time without starting a chat. Run it before giving Antigravity a task, and after each run, and add a LOG line `antigravity usage: ...`. Stop giving it tasks at **85 %**, or when a run ends in a quota or rate-limit error, and resume after the reset.
- When the owner asks "how much is left?", answer from the latest Codex numbers and the latest `agy usage`.

## Tool notes (checked 2026-12-19)
- **Antigravity's terms allow this setup.** Since 2026-12-02, running a signed-in `agy` from Claude Code or Codex is officially permitted. What stays forbidden is taking Antigravity's credentials or entitlements into other software, or using `agy` as a bare model backend. agent-cast runs `agy` as a full agent in its own worktree, which is the allowed kind; never read or copy its tokens.
- **Antigravity headless runs (`-p`):** a PreToolUse hook that answers `ask` is treated as `deny`, and a hook that crashes fails *open*. Don't rely on hooks as a safety gate; the worktree and the review are the gate. If `agy` signs out mid-run with "Authentication expired", update it (fixed in the CLI around 1.6.0) and resume.
- **Codex in a fresh worktree:** every task's worktree is a new, untrusted directory. Since CLI 0.169, `codex exec` keeps the project configuration and MCP servers off there, even with `--sandbox workspace-write`. If a run should use project settings, pass `--trust` (it saves the trust), or trust the main clone's parent folder once. AGENTS.md is plain text the member reads either way.
- **Codex can lead its own subagents** (checked 2026-12-20, codex-cli 0.178+): headless `codex exec` has `collaboration.spawn_agent` (task_name, message, `model`, reasoning_effort, `fork_turns`), plus send_message, followup_task and wait_agent. For a big task, give it to gpt-6.3-astra and say in the task file: split the work into pieces with disjoint files, spawn one subagent per piece with `model: "gpt-6.2-sol"` and `fork_turns: "none"` and a self-contained brief, integrate, review the whole diff, write one handoff. It is still one task, one worktree and one PR, so it uses one slot.
- **Codex app updates move `codex.exe`** (the path has the version in it). When agent-cast says it can't find codex, re-register: `py -3 $CAST member codex codex <new path> --model gpt-6.2-sol`.
- **Codex hangs:** before CLI 0.175, a `codex exec` whose output pipe filled could hang until agent-cast's timeout. On 0.175+ it doesn't, and Ctrl+C stops it. If runs hang, check `codex --version` first.
- **Your own subagents (Claude Code):**
  - they run in the background by default;
  - up to 64 run at once;
  - a session may spawn at most **200** in total (`CLAUDE_CODE_MAX_SUBAGENTS_PER_SESSION`; `/clear` resets the count). A long day of verification can reach that: `/clear` between tasks; your state lives in BOARD, LOG and `gjsvc-sessions.md` anyway;
  - subagents can spawn their own subagents (up to 5 levels). Every subagent prompt says **"do not spawn further agents"**, so verification stays cheap and traceable.

## When something goes wrong
- **Caught mistakes become rules here.** When anyone catches a dispatcher mistake (a member's report, the lead, the owner, or the dispatcher itself), add a one-line rule to this section in the dispatcher's next PR, with the date and who caught it, and fix the instance. A lesson kept only in one dispatcher's private memory is lost when the dispatcher changes; this file is what the next one reads.
- **Codex "program not found":** the Codex app updated and moved `codex.exe`. Find it with `(Get-AppxPackage -Name "OpenAI.Codex").InstallLocation + "\app\resources\codex.exe"` and re-register with `py -3 $CAST member codex codex <path>`. Check the path before each Codex run.
- **Resuming in a worktree with the member's uncommitted work** needs `--allow-dirty`, or agent-cast refuses.
- **Getting a PR number:** `gh pr create` prints the URL twice in some outputs; take `| grep -o "pull/[0-9]*" | head -1` and check it is digits before writing it into BOARD.md.
- **Your own context:** use `git diff --stat`, never a bare `git diff`, in the dispatcher's shell, and never `git show <commit>` without a path (`-- <path>` or `--stat`): lead commits carry the minified `dist/index.html`.
- **BOARD.md and LOG.md edits are byte-safe** (12-20, caught by the dispatcher: two LOG commits turned every line ending into CR CR CR LF and a third silently added nothing): read and write the file as bytes, keep its line ending, assert the anchor matches exactly once, and check `git diff --cached --stat` shows only the lines you meant before pushing.
- **Codex speed tiers** (12-20, caught by the dispatcher: a run meant to be "ultrafast" ran slower than normal): `service_tier = "priority"` in `~/.codex/config.toml` is fast mode, and every run already uses it. `ultrafast` is accepted but silently recorded as `default`; `flex` is rejected. Check the tier in the session log (`"service_tier":"…"` in `~/.codex/sessions/…jsonl`), not by the run succeeding.
- **A member edits BOARD.md on its branch** (12-20, Codex added its own row because the dispatcher hadn't claimed the task): drop the branch's board change, claim on `main`, and treat it as the dispatcher's miss: see step 1.
- **Sound off:** every browser started for a test, a measurement or an inspection pass runs with `--mute-audio` (it's in `tests/common.py` `ARGS`; add it to any browser you launch yourself), so nothing plays out of the owner's speakers.
- **Known flaky (ignore when it is the only failure, note it in the PR):** `tests/bridgetest.py` timing out at line 62 (`!__neon.saves.unsafe()`), and parktest's "airboat engine sound profile".
- **A member fails twice:** set the task to `blocked` with the reason in LOG, and move on to the next entry.
- **Anything that needs the owner** (a sign-in, a design choice, a cost decision): write it in LOG with `@owner` and stop that task.
- **Never** force-push, never rewrite `main`. Merge only as the integrator rules above allow.
