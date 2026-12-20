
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

Pull requests run one light "Build check" on GitHub (`.github/workflows/check.yml`): the build, the string-index check and every `tests/*.mjs` Node check. Browser tests don't run in CI; each member runs its task's own test and smoke once on the owner's PC. Run a Node check with e.g. `node tests/addressdata.mjs` and a browser check with `python tests/smoke.py`.
