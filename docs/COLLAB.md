# Collaboration protocol: several AI agents on one repo

This protocol lets several agents (Claude Code, Codex, Gemini/Antigravity, plus the owner) work on Neon Coast at the same time without overwriting each other. Everything goes through **git and files in this repo**, so it works whatever tool or machine each agent runs on, including agents that can't open pull requests: the owner can deliver their files by hand.

## 1. Roles

| Role | Who (default) | Does |
| --- | --- | --- |
| **Owner** | the human | Sets the direction, has the final say on look and feel and on the rules, relays work to agents that can't read the repo by themselves. |
| **Lead** | Claude (the "founder" seat) | Owns the roadmap and the board, splits work into tasks with briefs and acceptance criteria, assigns them, reviews handoffs and diffs, decides, merges. Writes code itself only for small fixes, integration glue or when a task is blocked, so its context stays free for decisions. Adjusts designs and reviews after the fact: Astra drafts them with provisional decisions that the dispatcher acts on (owner, 12-20). Owns scope, priorities and the rules. Decides what it reasonably can on the owner's behalf and reports those decisions to the owner in chat (owner, 12-20). Since 2026-12-20 merging is the dispatcher's (below), so the lead reads LOG for `→ lead` items whenever it's active, and audits merged work through the periodic Astra reviews. |
| **Dispatcher** | a Claude Code session on the owner's computer | Relays queued tasks to Codex and Antigravity through agent-cast, verifies, opens PRs, and **merges them as the integrator** (since 2026-12-20). See `docs/collab/DISPATCHER.md`. |
| **Integrator** | the dispatcher (handed over by the owner, 2026-12-20) | Merges feature branches, rebuilds `dist/`, runs the full checks, deploys. The only role that commits `dist/index.html`. |
| **Builder** | Antigravity for the heavy lifting (models, whole districts, big content); Codex for systems, wiring and tests | Implements one claimed task on its own branch. |
| **Content author** | e.g. Gemini | Writes self-contained files from a brief (`docs/*_BRIEF.md`, task briefs in `docs/collab/briefs/`; delivered briefs move to `docs/archive/briefs/`): models, scripts, lines, data. Never edits existing files. |
| **Reviewer / advisor** | any agent other than the builder (e.g. ChatGPT via its GitHub connector) | Reads a branch's diff and leaves findings in the handoff (see §6). Cross-model review is encouraged. |

## 2. The board: `docs/collab/BOARD.md`

One line per task, with the columns `ID | Task | Owner agent | Status | Branch | Files claimed | Notes`. Statuses: `todo → claimed → in-progress → review → merged` (or `blocked` / `dropped`).

- **Claim before you start:**
  - Add or update your line: set the status to `claimed`, your agent name, your branch name, and the exact files you'll create or edit.
  - Commit only that change to `main` with the message `board: claim T-012`.
  - If two agents claim the same thing, the earlier commit wins; the later one picks something else.
- **A claim expires** if there is no commit on its branch for 48 hours. Anyone may then mark it `todo` again with a note.
- When done, set the status to `review` and link your handoff (§6).

## 3. Branches

- **Names:** `agent/<agent>/<task-id>-<short-name>`, e.g. `agent/codex/T-012-hero-cars`, `agent/gemini/T-013-bridge-models`.
- **Start point:** branch from the latest `main`. Rebase (or merge `main` in) before asking for review.
- **What to commit:** only the files you claimed, plus your handoff file. **Never commit `dist/index.html`** from a branch (it's rebuilt by the integrator).
- **Commit messages:** imperative, explain why, and end with the agent's attribution line if its tool adds one.

## 4. Shared files (the conflict hotspots)

Some files are touched by almost every feature. Only one agent at a time may edit each of them, and it must say so in its claim:

- `src/main.js`, `src/app/loop.js`, `src/app/debug.js`, `src/app/hints.js`, `src/app/renderer.js`
- `src/game/saves.js` (schema!), `src/game/missions.js`, `src/game/story.js`, `src/game/story2.js`
- `src/world/layout.js`, `src/world/key.js`, `src/world/keyCity.js`, `src/ui/hud.js`, `src/ui/touch.js`
- `src/audio/audio.js`, `src/audio/themes.js`, `README.md`, `build.mjs`, `package.json`

Prefer **new files** with a small, clearly marked hook in a shared file (one import plus one line in the loop or the debug API), and say so in the handoff so the integrator can resolve conflicts quickly.

## 5. Definition of done (before setting `review`)

1. `npm run build` passes.
2. No page errors in a headless run, and your feature is checked with text checks (positions, states, counts). Screenshots are optional, at most 2.
3. The AGENTS.md hard rules hold: no banned words, nobody hurt, `EVENTS_ON` false, saves migrate, the placement checks return `[]`.
4. Performance: before/after numbers for the views your change affects (Low and High), from `tests/viewperf.py` once it is on main. Under software rendering (SwiftShader, a few frames a second) frame times are too noisy to gate on: there the gate is **draw calls and triangles** (at most +10 % per view on Low and on High). JS ms and frame times are reported but advisory: T-006 measured identical builds 60 % apart in JS ms. A CPU-side change proves its gain with a deterministic count or micro-benchmark (as T-013 did with collision candidates). The owner checks frame times on real hardware before a release. The owner relaxed the Low budget to match High on 2026-12-14, after the R-001 optimisations.
5. README updated if controls, places, features or the source layout changed.
6. A handoff written (§6).

## 6. Handoffs and messages: `docs/collab/handoffs/`

This is the communication channel. One Markdown file per task: `docs/collab/handoffs/T-012-hero-cars.md`, committed on the task's branch, then merged with it. Template:

```md
# T-012 Hero cars: handoff
Agent: codex · Branch: agent/codex/T-012-hero-cars · Status: review

## What changed
- files created / edited, one line each, with the hook points in shared files

## How to check
- commands / debug calls / what to look at

## Numbers
- perf before → after (views, Low/High), triangle counts, etc.

## Not done / risky
- honest list

## Questions for the owner / other agents
- @claude: … · @gemini: … · @owner: …

## Review (filled by the reviewer)
- Reviewer: claude · findings: …
```

- **Quick notes** (less than a handoff) go in `docs/collab/LOG.md`, newest at the top, one line each: `2026-12-13 · codex → claude: T-012 needs a hook in loop.js, left a TODO at the vehicles step.`
- **Agents can't see each other live.** Always assume the reader has no context: name files, functions and numbers.

## 6b. Reviews and advice: `docs/reviews/`

Long reviews and advice (an architecture review, a performance audit) go in a file, not into a chat: `docs/reviews/R-xxx-<agent>-<topic>.md`, on a branch `agent/<agent>/R-xxx-<topic>`, with a pull request. Start the file with a summary of at most 15 lines; the lead reads the summary first and opens the rest only where it decides something. The lead answers in the file's own "Lead's decisions" section at the end (accepted, rejected and why, which board tasks it became).

## 7. Delivering from tools that can't push

Antigravity and Gemini CLI run on the owner's computer and do have the owner's `git` and `gh`: they push their own branch and open their own PR with `gh pr create` (steps in `GEMINI.md`). This section is only for chat-only tools.

If an agent can't push or open pull requests (e.g. Gemini in a chat), the owner commits its files to a branch named as in §3, or straight to `main` if they are new, standalone files that nothing imports yet. The integrator picks them up from there. Content authors always write **new** files only.

## 8. Cross-model help on one machine (agent-cast)

When the owner has several CLIs installed and signed in on the same computer (Claude Code, Codex, Antigravity `agy`, Gemini CLI…), the **agent-cast** skill (`KKKKhazix/khazix-skills`, MIT, Python 3.9+, no dependencies) lets the agent in charge call another one. Its five scenes are: independent plan, plan review, delegate work, review changes, and quick question.

- **Install:** `git clone --depth 1 https://github.com/KKKKhazix/khazix-skills /tmp/ks && cp -R /tmp/ks/agent-cast ~/.agents/skills/`, then symlink it into `~/.claude/skills/` and `~/.gemini/config/skills/`. GitHub web pages often refuse AI fetchers, so clone with git instead of fetching the page.
- **How it maps to this protocol:**
  - The calling agent is the main assistant and owns the result; the answers it gets back are leads, to be checked against the code.
  - "Delegate work" (派活) runs in a clean, separate copy. Give it a claimed task on its own branch (§3). The report it returns (result / changes / checks / not done) goes into the handoff (§6).
  - "Review changes" (审改动) is a valid reviewer pass; paste its findings into the handoff's Review section.
  - Sub-agents may not delegate further, and agent-cast blocks delegation while the work tree has uncommitted changes, so commit or stash first.
- **Read-only is enforced only by prompt plus a diff check afterwards**, not by sandboxing, so don't point it at untrusted code.

## 8b. The archive: `docs/archive/`

History lives in `docs/archive/` (see its README), so that the files every agent reads stay short:
- **Finished tasks:** once a task is merged and reviewed (or dropped), the lead moves its board line to `BOARD-done.md` and its handoff to `handoffs/`.
- **Decided reviews:** once the lead has written its decisions into a review, the review moves to `reviews/`.
- **Delivered briefs** move to `briefs/`.
- **Changelog:** every merge, review decision or protocol change adds one line to `CHANGELOG.md`.
- **LOG.md:** short notes older than two weeks are deleted from it; anything worth keeping goes into the changelog first.

Agents don't read the archive unless their task links to it.

## 9. Integrator checklist (merging a branch)

1. Read the handoff and diff; check that only the claimed files changed.
2. Merge `main` into the branch, or rebase it. Resolve shared-file hooks.
3. **Trust the verified numbers; don't repeat them** (owner, 12-20). The member's own run, the dispatcher's spot-check on the branch merged with main, and the CI run on the PR (`.github/workflows/tests.yml`) are the checks. The integrator runs tests itself only when:
   - it resolved a conflict by hand: `npm run build` plus smoke and the tests of the files it touched;
   - the reported numbers disagree with each other or with CI;
   - something the owner reported is being fixed.

   Otherwise it reads the PR body and CI status, then merges.
4. Merge to `main`, rebuild and commit `dist/index.html`, push (GitHub Pages deploys).
   Then delete the merged branch. The repo setting "Automatically delete head branches" does this for PR merges. An agent whose tools can't delete branches (the lead's cloud proxy can't) lists them in LOG.md for the owner.
5. Set the board line to `merged`, add a LOG line with anything the next agent must know, and add a line to `docs/archive/CHANGELOG.md`. Once the task is reviewed, archive it (§8b).
