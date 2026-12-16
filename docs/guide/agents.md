# How the Agents Collaborate

← [Back to README](../../README.md)

Neon Coast is built by its human owner directing a multi-agent team—Claude, Codex, and Antigravity—coordinating exclusively through git branches, Markdown boards, briefs, and handoffs in this repository.

The single source of truth for rules is [AGENTS.md](../../AGENTS.md). The full protocol lives in [docs/COLLAB.md](../COLLAB.md), the live task board in [docs/collab/BOARD.md](../collab/BOARD.md), and the local relay handbook in [docs/collab/DISPATCHER.md](../collab/DISPATCHER.md).

## Roles

| Role | Who | Responsibilities |
| --- | --- | --- |
| **Owner** | The human | Sets creative direction, look and feel, priorities, and hard rules; has final say on everything. |
| **Lead & Integrator** | **Claude** (Anthropic, cloud) | Owns the roadmap and task board, writes task briefs and acceptance criteria, reviews open PRs, makes architectural decisions, merges branches, rebuilds and commits `dist/index.html`, and deploys GitHub Pages. |
| **Dispatcher** | Local **Claude Code** session on the owner's PC | Picks queued `todo` tasks from the board, claims them, creates isolated git worktrees, relays work to Codex and Antigravity via `agent-cast`, verifies builds/tests/diffs, and opens PRs (never merges). Delegates mechanical checks to **Haiku**, real-GPU inspection & review passes to **Sonnet**, and hard investigations to **Opus**. |
| **Builder (heavy content)** | **Antigravity** (Google, Gemini models) | Heavy lifting: procedural 3D model packs, whole districts, lighting passes, and Simplified Chinese translations (`src/i18n/zh.js`). |
| **Builder (systems)** | **Codex** (OpenAI) | Systems architecture, gameplay wiring, physics/camera/traversal logic, and automated test suites. |
| **Inspection passes** | Dispatcher's **Sonnet** subagents | Play newly merged districts on the owner's real GPU (noon, sunset, night; Low and High) to catch placement, scale, lighting, and visual issues, writing reports in `docs/reviews/`. |

## Workflow at a glance

1. **Claim on `main`:** Update the task row in `docs/collab/BOARD.md` with owner, status, branch name (`agent/<agent>/<task-id>-<short>`), and exact claimed files. Never edit files outside your claim.
2. **Work in an isolated worktree:** Each task runs in its own git worktree branched from `origin/main` so parallel agents never collide.
3. **Follow the hard rules (`AGENTS.md`):**
   - **Original IP only:** zero real brands, songs, cars, or banned franchise terms anywhere in code, text, or commits.
   - **Nobody gets hurt:** weapons and vehicles affect cars and props only; pedestrians and animals flee unharmed.
   - **`EVENTS_ON = false`** stays off until the owner says otherwise.
   - **Save compatibility:** any schema change in `src/game/saves.js` bumps the version and migrates old saves.
   - **Performance budget:** each feature may add at most **+10%** draw calls or triangles per view on Low and High (`tests/viewperf.py`). File size is not a constraint, though `dist/index.html` growth is reported.
   - **Clean placement:** `footprints`, `propsOnRoad`, `doorCheck`, `beachCheck`, and `parkedCheck().bad` all return `[]`.
   - **Never commit `dist/index.html` from a feature branch:** only the integrator rebuilds it on `main`.
4. **Handoff & PR:** Write `docs/collab/handoffs/<task-id>-<short>.md` from `TEMPLATE.md` (what changed, how to check, real measured numbers, open risks), push the branch, and open a PR for the lead to review and merge.
5. **Archive & wishes:** Completed board lines, handoffs, briefs, and decided reviews move to `docs/archive/` so active docs stay short. Each model also has a section in [docs/collab/WISHES.md](../collab/WISHES.md) for ideas it would like to build for fun—one wish per member becomes a low-priority task when the queue allows.

## Key references for contributors

- [AGENTS.md](../../AGENTS.md) — Hard rules, build commands, house style, commit co-author credits.
- [docs/COLLAB.md](../COLLAB.md) — Full multi-agent protocol, conflict-hotspot shared files, definition of done.
- [docs/collab/BOARD.md](../collab/BOARD.md) — Active tasks and dispatch queue.
- [docs/collab/DISPATCHER.md](../collab/DISPATCHER.md) — Local dispatcher setup, `agent-cast`, verification, and quota tracking.
- [docs/MODEL_BRIEF.md](../MODEL_BRIEF.md) & [docs/SCRIPT_BRIEF.md](../SCRIPT_BRIEF.md) — House style for procedural low-poly models and 1980s caper writing.
