# CI-001 Headless tests on pull requests

Agent: codex sol · Branch: `agent/codex/CI-001-actions-tests` · Status: review

## What changed

- `.github/workflows/tests.yml` builds once on `ubuntu-latest` and shares `dist/index.html` with the 28 isolated test jobs. Pull requests to `main` and manual runs use the same workflow. A newer run for the same ref cancels the older run.
- `tests/README.md` documents automatic runs, manual runs, reruns and failure diagnostics.
- The workflow pins Node to major 24, within the repository's Node 18+ requirement, and uses Python 3.12. The repository specifies no Playwright version. The five test jobs that need npm packages are `heroalloc`, `herotest`, `lanternmodels`, `solidpairs` and `waterfronttest`.
- The build runs the string index check when `tools/i18n-extract.mjs` declares `--check`. The current extractor predates that option.

## Matrix

Each script runs in its own job using the default invocation.

- `backrowtest`, `beach`, `bridgetest`, `camfollow`, `carflicker`, `cheat`, `driverslots`
- `heroalloc`, `herotest`, `i18ntest`, `jettytest`, `lagoontest`, `lanternmodels`, `lanterntest`
- `navtest`, `palisadefauna`, `palisadeplay`, `palisadetest`, `parktest`, `popin`, `postviews`
- `propstest`, `savetest`, `shadowviews`, `smoke`, `solidpairs`, `vaulttest`, `waterfronttest`

The matrix excludes `common.py` (shared browser boot code), `boottimes.py` (cold boot profiling on a real GPU) and `viewperf.py` (regression gating requires a same-machine baseline). Checks that import their helpers still run.

## Timing

- Estimate 15–20 minutes for the workflow with runners available promptly. Most jobs should finish in a few minutes. `carflicker.py` records 12 one-minute samples before setup overhead and has a 25-minute job timeout. Other test jobs have a 15-minute timeout.
- `bridgetest.py:62` can time out in `wait_for_function` on slow machines. Its job uses `continue-on-error`. The workflow also treats its printed `FAIL` lines as failures because the script can exit zero after a failed assertion.
- `carflicker.py` uses wall-clock recording windows, and `parktest.py` samples live state after fixed sleeps. Their behavior under the runner's SwiftShader still needs the first PR run.

## Local verification

- Parsed the workflow as YAML and checked the trigger, matrix coverage, artifact paths and Chrome setting.
- Exercised the i18n skip and failure paths and verified that the Bash logging pipeline preserves the test exit status.
- `python tests/smoke.py` passed 23/23 checks, `python tests/beach.py` passed 35/35 checks, and `python tests/navtest.py` passed (exit 0). These runs used the checked-in `dist/index.html`, Windows Chrome with SwiftShader and installed Playwright 1.66.0. The fresh npm build and the GitHub runner jobs still need verification.
- This change leaves the build inputs intact. Expected delta in `dist/index.html` is 0 bytes, and expected delta in Low and High draw calls and triangles is 0. No renderer benchmark was run.
