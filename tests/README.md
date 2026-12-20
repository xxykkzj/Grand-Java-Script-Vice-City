
## Language checks

Run `npm install`, `node tools/i18n-extract.mjs`, `npm run build` and
`python3 tests/i18ntest.py`. Add `--shots /tmp/zh` to save the desktop and phone views.
Run both `smoke.py` and `savetest.py` with `NEON_LOCALE=en-US` and again with
`NEON_LOCALE=zh-CN`. Set `CHROME` as above.

The first visit follows the browser locale. Choose **Pause → Language → English / 简体中文**
to override it on this device. The preference lives in `neon-lang`, outside game saves.
After English UI changes, regenerate `src/i18n/strings.en.json`. Each entry points
to its first source location. Review candidates marked `[pattern]` against actual
output before translating. Preserve numbered slots such as `{0}`, even if the order
changes. The extractor sees literals and common string expressions, so computed labels
may need a manual check. Coverage counts nonempty dictionary entries for those keys.

The build uses the single exported object in `src/i18n/zh.js` when present. Until then
it bundles only `starter.js`, a small sample for testing. Missing entries show English.
No dictionary fetch or font download is needed.

## CI

GitHub Actions skips documentation-only pull requests to `main`. Other pull
requests build the game once and run every standalone `tests/*.mjs` with Node
in the build job, using the project's installed dependencies. Each script must
exit nonzero on failure. Keep imported helpers in a subdirectory. Run a single
check locally with e.g. `node tests/addressdata.mjs`.

Each Python regression runs in its own job and uploads its log and screenshots
on failure. All checks block on failure. `bridgetest` requires an ordinary
traffic car to cross both ramps and the crown at deck height. `midspan`
separately checks the story marker and scripted convertible.

Open **Actions → Headless tests**. Select an existing run and choose **Re-run
jobs**, or choose **Run workflow** and select a branch. Leave **test** blank
for the full run or enter one exact name without `.py` or `.mjs`, such as
`parktest` or `addressdata`. Only matching tests run after the shared build.
A Node-only selection skips the browser setup and matrix. Unknown names fail
the build.

The build job discovers runnable files directly under `tests/*.py`. CI picks up
new test files automatically. The workflow documents each excluded helper or
benchmark. Its per-test overrides include `npm_dependencies: true` for checks
whose Node subprocesses import project packages, including through tools like the
string extractor. Each test job starts with a fresh checkout and the built HTML.
