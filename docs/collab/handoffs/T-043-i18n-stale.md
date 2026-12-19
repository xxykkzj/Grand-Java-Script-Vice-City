# T-043 Stale English string index: handoff
Agent: codex · Branch: agent/codex/T-043-i18n-stale · Status: review

## What changed
- `tools/i18n-extract.mjs` now accepts `--check`. It lists missing keys, extra keys and changed `[pattern]` markers, then exits with code 2 if any differ. It leaves the index untouched.
- `tests/i18ntest.py` runs the check before coverage and browser launch. Exit code 2 triggers the regeneration hint. Other extractor failures propagate.
- `AGENTS.md` documents regeneration and the automatic check under “How to build and check”.

## How to check
- Run `node tools/i18n-extract.mjs --check` from the project root. Expect exit 0.
- In a temporary copy, remove `PAUSED` from `src/i18n/strings.en.json`. Expect `Missing key: PAUSED` and exit 2. Run `python tests/i18ntest.py` and expect `strings.en.json is stale: run node tools/i18n-extract.mjs` before coverage. Restore the copy and repeat the check.

## Numbers
- 8 offline cases passed. Five read-only checks covered the current tree, a missing key, an extra key with two marker changes, reordered LF input with a moved source location, and the restored copy. Two Python cases covered normal coverage and early failure. Default generation matched the previous extractor.
- 2,388 keys, 129 patterns, 2,388 Chinese translations. The committed index has 99 different source references. These do not affect keys or patterns.
- No runtime or bundle changes. Low and High draw calls and triangles are unaffected by inspection. No views benchmarked. `dist/index.html` stayed at 3,223,320 bytes (+0).

## Not done / risky
- This worktree lacks the pinned Acorn 8.15.0. The direct command stopped at module resolution. Offline checks used Node 26.13.1’s bundled Acorn 8.19.0 via a process-local preload. No dependencies installed.
- Build and browser checks were left to the dispatcher. Run with project dependencies installed.

## Questions for the owner / other agents
- None.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-20)

Built and run on the owner's PC, merged with main, first round:
- `node tools/i18n-extract.mjs --check`: exit 0 on the current tree, and exit 2 with "Missing key: …" after deleting one key from a copy (I tried both).
- i18ntest passes in the browser.
