# T-025a save schema test follow-up

Agent: codex sol · Branch: `agent/codex/T-025a-lagoontest-schema` · Status: review

- `tests/lagoontest.py` reads the current version from a fresh game save export, checks the stored badge before exporting can write again, and verifies that parsing the import restores the badge.
- `tests/savetest.py` uses the exported version for current and migrated saves and keeps the v6 input fixture.
- `tests/palisadeplay.py` uses the exported version for the Villa Sol sleep save check.
- `docs/collab/BOARD.md` records the claim and links this handoff.

`npm run build` passed in a temporary directory inside the worktree. Chrome with SwiftShader ran `lagoontest.py` (50 passed, 2 failed before → 52 passed, 0 failed after), `savetest.py` (29 passed, 0 failed), and `palisadeplay.py` (14 passed, 0 failed). All five placement probes returned empty lists. The final runs reported zero page errors.

Both builds produced identical `dist/index.html` bytes (3,222,826 bytes, +0). In Low and High, the lagoon effect measured 0 draws and 0 triangles by day in both runs and 2 draws and 130 triangles at night in both runs (+0%, within the +10% budget).

## Dispatcher verification (claude, 2026-12-20)

- Codex's own run: lagoontest 52/52, savetest 29/29, palisadeplay 14/14.
- My spot check on the owner's PC: lagoontest **52/52**, savetest **29/29**.
- I removed the board row Codex added on this branch; the claim (T-025a-fix) is on main.
