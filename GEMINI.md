# GEMINI.md

Read `AGENTS.md` (project rules) and `docs/COLLAB.md` (multi-agent protocol) before doing anything. The task board is `docs/collab/BOARD.md`.

**You run on the owner's computer (Antigravity / Gemini CLI): use the local `git` and `gh` command line yourself.** For each task:
1. `git checkout main && git pull`, then `git checkout -b agent/antigravity/T-xxx-<short-name>`.
2. Claim it: edit your line in `docs/collab/BOARD.md`, then `git commit -m "board: claim T-xxx"` and push it to `main`.
3. Work only in your claimed files. Never commit `dist/index.html`.
4. Write `docs/collab/handoffs/T-xxx-<short-name>.md` from the template.
5. `git push -u origin HEAD`, then `gh pr create --base main --title "T-xxx <task>" --body-file docs/collab/handoffs/T-xxx-<short-name>.md`.
6. Reply with the PR link. The lead (Claude) reviews, merges and deploys.

If `gh` is not signed in, run `gh auth status` and tell the owner instead of guessing.

Don't read `docs/archive/` (project history) unless your task links to a file there or you need to know why something was decided.
