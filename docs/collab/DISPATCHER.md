# Dispatcher: a local Claude Code that hands tasks to Codex and Antigravity

The **lead** (Claude in the cloud) plans, writes briefs, reviews and merges. It can't reach the owner's computer, so a **dispatcher** does the hands-on relay there: a Claude Code session on the owner's Windows machine, using the **agent-cast** skill to drive the Codex and Antigravity installs already signed in on that machine.

The dispatcher **does not** set priorities, merge PRs, push code to `main`, or change `AGENTS.md`/`COLLAB.md`. It may push only board claims and LOG lines to `main`.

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
- If `test` reports a member that is not signed in, ask the owner to sign in (`codex login`, or open Antigravity once) and stop.

## The queue
The lead keeps an ordered **Dispatch queue** at the bottom of `docs/collab/BOARD.md`: `task → member`. Take the first entries whose status is `todo`. Run at most **3 tasks at a time**, at most **2 per member**.

## Per task
1. **Claim:** in the main clone, `git pull --rebase`, set the board line's owner to the member (`codex` / `antigravity`) and status `in-progress`, commit `board: claim T-xxx (via dispatcher)`, push. If the push is rejected, `git pull --rebase` and push again.
2. **Worktree:** `git fetch origin; git worktree add ..\gjsvc-T-xxx -b agent/<member>/T-xxx-<short> origin/main`, then `npm install` inside it.
3. **Task file:** write `..\gjsvc-T-xxx.task.md` (outside the worktree) containing:
   - the goal, the brief's path (or its board line), the files the task may touch, and the "done when" list;
   - these rules, copied out:
     - original IP only; nobody gets hurt; `EVENTS_ON` stays false;
     - saves stay compatible;
     - the performance budget (at most +10 % per view in calls and triangles);
     - don't commit and don't touch `dist/`;
   - "write the handoff at `docs/collab/handoffs/T-xxx-<short>.md` from the template".
4. **Run** `py -3 $CAST run work ..\gjsvc-T-xxx ..\gjsvc-T-xxx.task.md --to <member> --me claude`. Its last reply is a report: result / changes / checks / not done.
   - **Time limit:** agent-cast stops a run after `AGENT_CAST_TIMEOUT` minutes (default **60**). Set it per run to the task's size: `$env:AGENT_CAST_TIMEOUT = 180` for a model pack or a big wiring task, 60 for small ones.
   - **Split big work into batches** that each fit comfortably. For example, T-020b goes in batches of about 400 strings, file by file, each batch its own run that continues the same `zh.js` with `--resume`.
   - **Checking in:** run it in the background and look at its log every **5 minutes**, not every minute: each check-in costs Claude usage and the run doesn't go faster.
   - **If it times out:** the worktree keeps whatever was done. Read the log, then continue with `run work ... --resume <session id>` and a note on what is left (at most 2 continuations). Never start over in a fresh worktree.
5. **Verify** it yourself before anything leaves the machine:
   - `git status`: only the claimed files changed;
   - `npm run build` passes;
   - the tests the brief names pass (`python tests\<name>.py`; they need Playwright and Chrome);
   - no banned words (`git diff | Select-String -Pattern 'vice city|grand theft|rockstar|wasted|busted|gta' -CaseSensitive:$false`);
   - the handoff exists and has real numbers.

   Fix small gaps yourself, or send it back with `run work ... --resume <session id>` (at most 2 rounds).
6. **Cross-review (optional, for code tasks):** run `py -3 $CAST run review ..\gjsvc-T-xxx "review this change against the brief" --to <the other member> --diff origin/main --me claude` and paste its findings under the handoff's Review heading as "advisory review".
7. **Ship:** commit in the worktree (`T-xxx <title>` with the member named), `git push -u origin HEAD`, then `gh pr create --base main --title "T-xxx <title>" --body-file docs/collab/handoffs/T-xxx-<short>.md`. Set the board status to `review` and add a LOG line with the PR link.
8. **Clean up** after the lead merges: `git worktree remove ..\gjsvc-T-xxx`.

## Usage: don't burn through a subscription
- **Codex:** after every Codex run, read the newest `token_count` event in `~\.codex\sessions\**\*.jsonl`, under `payload.rate_limits`:
  - `primary.used_percent` is the 5-hour window, `secondary.used_percent` the weekly window, each with `resets_at`.
  - Add a LOG line: `codex usage: 5h N % (resets HH:MM), week M %`.
  - Stop giving Codex new tasks when the 5-hour window passes **85 %** or the week passes **90 %**, and resume after `resets_at`.
- **Antigravity:** its command line reports no quota that we know of. Treat a quota or rate-limit error from `agy` as "full": stop giving it tasks, write `@owner antigravity quota?` in LOG, and let the owner check the quota in the Antigravity app.
- When the owner asks "how much is left?", answer from the latest Codex numbers and the last Antigravity error, if any.

## When something goes wrong
- **A member fails twice:** set the task to `blocked` with the reason in LOG, and move on to the next entry.
- **Anything that needs the owner** (a sign-in, a design choice, a cost decision): write it in LOG with `@owner` and stop that task.
- **Never** force-push, never rewrite `main`, never merge.
