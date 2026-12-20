# CI-003 Board bot handoff

`node tools/board.mjs tidy` archives finished rows and removes queue entries whose task references are all finished. Mixed entries, unknown IDs and open tasks that have older archived rows stay in the queue. `merged` prefers exact branch matches and falls back to task IDs at the start of the PR title. A shared branch marks each task claiming it. An unmatched PR gets a changelog entry. `--dry-run` prints the diff and `--check` prints the same diff and exits 1 when changes are pending.

The workflow runs for merged PRs targeting `main` and on manual dispatch. It stages the board files and any rebuilt HTML. When `main` advances during a push, the retry regenerates the update from the new `main`.

## Files

- `tools/board.mjs` implements the CLI, preserving existing file bytes outside the intended edits and using each destination's line endings.
- `.github/workflows/board.yml` adds the merge and manual workflows, build selection, and push retries.
- `tests/boardtool.mjs` adds temporary fixture coverage and verifies tidy on a copy of the current board.
- `docs/collab/DISPATCHER.md` documents the bot and the integrator's remaining checks and LOG entries.
- `docs/collab/handoffs/CI-003-board-bot.md` records verification and integration notes.

## Verification

- `node tests/boardtool.mjs` passed 10 tests and failed 0, including a tidy run and a clean check on a copy of the real documents.
- Real `node tools/board.mjs tidy --dry-run` and `node tools/board.mjs tidy --check` both exited 0 and printed `No changes.` The dry run would move zero rows, remove zero queue lines, and edit zero files.
- Offline workflow checks passed 13 cases and failed 0. That covers two Bash syntax checks, six changed-file cases and five update cases with mocked commands, including push retries.
- `npm run build` failed before bundling because `esbuild` is missing and dependencies are absent. `python tests/smoke.py` with the specified Chrome passed 23 checks and failed 0 against the existing HTML, including all five placement checks and the page-error check.
- `python tests/viewperf.py --views street --frames 20 --warmup 10 --seed 85` ran twice on the same tracked HTML with the specified Chrome and SwiftShader. All four geometry gates passed. Low stayed at 76 calls and 621,778 triangles. High stayed at 109 calls and 725,136 triangles. These are baseline and repeat measurements of the existing HTML.
- The tracked `dist/index.html` is 3,284,691 bytes before and after, a local delta of 0 bytes. The change touches no game rendering code.

## Round 1

- Removed `queue: max` as requested in review. With `cancel-in-progress: false`, GitHub keeps one pending run for the concurrency group. A newer run can replace an older pending run, so the middle event from three quick merges can be dropped. [GitHub concurrency behavior](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)
- Every merge or manual run fetches up to 100 merged PRs targeting `main` and runs `sync` on the temporary JSON. Sync matches exact branch names and linked review PRs, archives rows even when a changelog entry already exists, and records missing PRs once using their merge dates. New descriptions omit leading task IDs and trailing model notes. The trigger still runs `merged` for its title fallback. The build checks for source or package changes since the last HTML update, which also picks up build inputs from missed runs.
- `node tests/boardtool.mjs` passed 14 tests and failed 0. Two Bash syntax checks and eight workflow cases with mocked commands passed. The mocks cover manual and merge sync, stale HTML recovery, a failed PR query, and push retries.
- The real board preview with locally recorded merge data for PRs #88 and #89 returned `No changes.` and exited 0. The board, archive and changelog matched their original bytes. No edits were needed for either PR.
- `npm run build` passed after the dispatcher installed dependencies. The regenerated HTML was 3,279,005 bytes versus 3,284,691 bytes tracked, a decrease of 5,686 bytes after the update from main. `python tests/smoke.py` passed 23 checks and failed 0 in the specified Chrome against the fresh build. The build rewrote the README music credits. Both README and HTML were restored to their original bytes.
- The fresh build passed all four `viewperf.py` street geometry gates in the specified Chrome and SwiftShader, compared with the initial baseline above. Low held at 76 calls and 621,778 triangles. High held at 109 calls and 725,136 triangles. Both tiers had a 0% draw-call and triangle delta.

## Round 2

- `sync` now considers only rows starting with `review`, `claimed`, `in progress`, or `in-progress`. An eligible row still needs a link to a merged PR in its status or an exact branch match. Partial and recurring rows stay open. `tidy` still moves rows already marked finished.
- `sync` records a missing CHANGELOG entry only when it archives rows for that PR. The merge-event `merged` command still records the triggering PR even when it has no board row. The tests cover reused branches, a linked claim, and a 100-PR list with unlogged history.
- `node tests/boardtool.mjs` passed 16 tests and failed 0. The supplied `../gjsvc-CI-003.merged.json` contained 85 PR records. The real dry run exited 0 and showed only two row moves, T-063 and T-080 to the archive as `merged (PR #90)`, and one new CHANGELOG entry for #90. Byte checks confirmed that the fixture, board, archive and changelog stayed intact.
- `npm run build` passed in a temporary workspace copy. The resulting HTML was 3,280,475 bytes versus 3,284,691 bytes tracked, a decrease of 4,216 bytes. The tracked HTML and README stayed intact. The fresh build passed 23 of 23 Chrome smoke checks and all four SwiftShader street geometry gates. Low held at 76 calls and 621,778 triangles. High held at 109 calls and 725,136 triangles. Both tiers had a 0% geometry delta against the Round 1 baseline.

## For the dispatcher

- GitHub-hosted execution, token permissions, branch rules and an actual push remain unverified. The merge-trigger token is read-only for fork PRs under the default settings. If Pages publishes from a branch, bot commits using `GITHUB_TOKEN` do not trigger a Pages build. [Pull request event permissions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request) · [GitHub token behavior](https://docs.github.com/en/actions/concepts/security/github_token)
- The sync window is limited to the PRs returned by the query, up to 100. A supplemental JSON fixture can recover older PRs with eligible rows still on the board.
- The requested handoff is the only file outside the board claim. `docs/COLLAB.md` §9 still describes the older manual board and rebuild steps.
