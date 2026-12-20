
## Cake delivery

Run `python tests/caketest.py` to verify the repeatable diner delivery. The check
replays the same vehicle contact at 30 and 120 simulation fps and compares the
grade and payout. It also covers a wreck and replacement car, the postcard
ending, and the Simplified Chinese touch controls.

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

GitHub Actions builds the game and runs each headless regression check in its own
job on every pull request targeting `main`. The owner's PC is no longer needed
for the regression run. A failed check uploads its log and any screenshots it
wrote. The bridge check remains visible and can fail without blocking the run
because it can time out on slow runners.

Open **Actions → Headless tests**. Select an existing run and choose **Re-run
jobs**, or choose **Run workflow** and select a branch. Leave **test** blank
for the full matrix or enter one exact name without `.py`, such as `parktest`.
The latter runs the shared build and just that test. Unknown names fail the build.
Pull requests always run the full matrix.

The build job discovers runnable files directly under `tests/*.py`. CI picks up
new test files automatically. The workflow documents each excluded helper or
benchmark. Its per-test overrides include `npm_dependencies: true` for checks
whose Node subprocesses import project packages, including through tools like the
string extractor. Each test job starts with a fresh checkout and the built HTML.
