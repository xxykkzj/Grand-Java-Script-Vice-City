# T-101 Generated English string index

Codex · `agent/codex/T-101-strings-untracked`

## What changed

- `tools/i18n-extract.mjs` creates the index when `--check` starts without one. With an existing index, `--check` still reports missing, extra, or changed pattern keys with exit code 2 and leaves the file intact. Generation replaces the file atomically so coverage reads complete JSON.
- `build.mjs` runs the extractor before bundling in `npm run build` and propagates extraction failures.
- `.gitignore` ignores `/src/i18n/strings.en.json` once it is untracked.

## Consumer audit

- Build check already installs dependencies at `.github/workflows/check.yml:30` (`npm ci`), runs `node tools/i18n-extract.mjs --check` at line 32, and runs `npm run build` at line 33. The existing check now creates the index on fresh checkouts.
- The post-merge board bot already runs `npm ci` and `npm run build` at `.github/workflows/board.yml:81` and `:82` when it rebuilds. Line 84 stages only `dist/index.html` from the build. Both workflows can use their existing steps.
- The coverage check in `tests/i18ntest.py:47–52` invokes `--check` before reading the index. Its changed-dialogue fixture explicitly generates an index before checking whether a source edit makes it stale.
- `tests/cheat.py:39` reads the generated index while testing the built page. Its existing build prerequisite supplies the file. The source bundle and Node tests have no direct reads of the index.

## Verification

The branch started clean. Both entry points ran with the index removed immediately beforehand, using the installed dependencies offline.

- `npm run build` via `npm.cmd` passed 1/1. The build generated 2,855 keys and 167 patterns.
- `node tools/i18n-extract.mjs --check` ran through `tests/i18ntest.py`'s `coverage()` and passed 1/1. It generated the same bytes as the build. The coverage and `stale_dialogue()` checks passed 2/2. Simplified Chinese covered 2,855/2,855 keys (100%). The changed-dialogue fixture got exit code 2 and retained its original index bytes.
- Ran the nine `tests/*.mjs` scripts with `node` in sequence. All 9 scripts and 71 checks passed, with 0 failures.
- `python -B -u tests/smoke.py` with the requested Chrome executable passed 23/23 against the fresh build, including all five placement checks and the page-error check.
- The checked-out HTML was 3,690,528 B and the fresh build was 3,684,711 B. Both normalized to identical 3,684,043 B, for 0 B of content growth. Identical runtime content gives a 0 draw call and 0 triangle delta on Low and High. No geometry benchmark was run.
- Restored `README.md`, `dist/index.html`, and the tracked copy of `src/i18n/strings.en.json` byte-for-byte after verification.

## Open questions

None.

## For the dispatcher

- Run `git rm --cached -- src/i18n/strings.en.json` when preparing the commit. The local copy can stay available for translators.
- `tests/cheat.py` was the additional reader absent from the brief. Run the build first when using that test, as documented in `tests/README.md`.
- The handoff is the only added file outside the implementation claim. The build outputs and the tracked index were touched temporarily and restored.
- GitHub Actions and the full browser i18n and cheat suites were outside the local verification run. The local commands used by the workflows passed. No installation or network access was needed for the checks that ran.
