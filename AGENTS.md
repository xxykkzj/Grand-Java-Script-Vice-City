# AGENTS.md: rules for every AI agent working on Neon Coast

Read this first, whichever agent you are (Claude Code, Codex, Gemini/Antigravity, Cursor…). It is the single source of truth for working in this repo. `CLAUDE.md` and `GEMINI.md` only point here. The collaboration protocol (claiming tasks, branches, handoffs) is in **`docs/COLLAB.md`**; the task board is **`docs/collab/BOARD.md`**.

## What the project is

**Neon Coast** is an original 80s neon open-world browser game. It's a single HTML file built from `src/` with esbuild (`npm run build` → `dist/index.html`) and hosted on GitHub Pages. Three.js 0.187. Read `README.md` for the feature map and source layout. The story is in `STORY.md`; the house style for models is `docs/MODEL_BRIEF.md`, and the story rules are in `docs/SCRIPT_BRIEF.md`.

**Don't read `docs/archive/`** (history: finished tasks, old handoffs and briefs, decided reviews, the changelog) unless your task links to a file there or you need to know why something was decided.

## Hard rules (never break)

1. **Original IP only:**
   - Never write the words *Vice City, GTA, Grand Theft Auto, Rockstar, WASTED, BUSTED* anywhere (code, text, commits).
   - No real brands, logos, songs, films, people, or replicas of real cars or buildings.
   - Assets must be CC0/MIT and credited in README.
2. **Nobody gets hurt:** weapons and vehicles damage cars and props only, never pedestrians or animals; animals flee.
3. **`EVENTS_ON = false`** in `src/game/events.js` stays false until the owner says otherwise.
4. **Don't break saves:** change the save schema in `src/game/saves.js` only with a version bump and a migration; old saves must load.
5. **Performance budget:**
   - **Each change** may cost at most **+10 %** per view on Low and on High (draw calls and triangles; see COLLAB §5), and must say so in its handoff.
   - Fixes and optimisations should cost nothing. New content is what the budget is for.
   - **File size is not a constraint** (the owner, 2026-12-15: a few MB is fine on any current device). Report the `dist/index.html` growth in the handoff; nobody trims content for size.
   - Watch the total too: if several changes together pass the R-001 savings (wave 1 and 2, 2026-12-14), the lead schedules an optimisation pass before more content.
   - Measure with the perf overlay (`P`/`F3`, `?perf`) or a benchmark run, and report before/after numbers in your handoff.
6. **The placement checks stay clean:** `debug.footprints()`, `debug.propsOnRoad()`, `debug.doorCheck()`, `debug.beachCheck()` and `debug.parkedCheck().bad` must all return `[]`.
7. **Don't commit `dist/index.html` from a feature branch:** only the integrator rebuilds and commits it on `main`. This avoids merge conflicts in a 2.6 MB file. See COLLAB.md.
8. **Stay inside your claimed files:** touch only the files listed in your claim on the board. If you need another file, note it on the board first (see COLLAB.md, "Shared files").

## How to build and check

```bash
npm install          # once
npm run build        # → dist/index.html; must pass with no errors
```

- **Debug API:** `window.__neon` and `__neon.debug.*` are available in the built page. Headless checks use Python Playwright with Chrome and SwiftShader (`--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`).
- **Model lab:** `tools/model-lab/` renders model modules with triangle counts.
- **Z-fighting scan:** `tools/zfight-scan.py` checks interiors for flickering faces.
- **Headless checks:** `tests/` (see `tests/README.md`): the regression set is `smoke`, `beach`, `cheat`, `savetest`, `parktest`, plus the feature checks listed there.
- **i18n** — After English UI changes, run `node tools/i18n-extract.mjs` to refresh `src/i18n/strings.en.json`. `tests/i18ntest.py` runs the extractor with `--check` before measuring coverage. Chinese may lag English by up to 20 % (owner, 12-20): a PR that adds English lines doesn't have to translate them, because missing lines fall back to English and the recurring T-020c batches catch up. i18ntest fails only under 80 % coverage.
- **Every check in `tests/` should pass**; there are no known expected failures.
- **Test once, test only your task** (owner, 12-20): run your task's own test and smoke, once each, one at a time; viewperf only when you add geometry or models. No repeat runs, no parallel runs, no extra suites; if a test fails and you fix it, run it once more to confirm. GitHub's Build check covers the build and the Node checks after merging. Add a new test file only when no existing one covers the area, and say why in the handoff.

## Scale standard

One world unit is 1 m. Check new models against the standing 1.80 m courier (skate wheels to cap button) before repeating them. I-005 sets door leaves at 2.10–2.20 m with a 2.40 m surround, floor pitch at 3.2–3.4 m, kerb rise at 0.16 m, one-storey eaves at ≥ 3.0 m and canopy undersides at ≥ 2.6 m. Separate rail, stair riser and clear ceiling heights remain unspecified.

## House style

- **Models:** procedural low-poly in code using `box`/`cyl`/`shaped`/`merge`, with vertex colours and no textures (see `docs/MODEL_BRIEF.md`). Instance repeated things; merge static things.
- **UI text:** short, upper-case toasts; keyboard and touch both supported for every interaction.
- **Comments:** explain *why*, not *what*. Keep file headers accurate.
- **Tone of game text:** warm, funny 80s caper.

## Commit credit
End each commit message with the co-author line of the agent that did the work, so GitHub credits it:
- Claude: `Co-Authored-By: Claude <noreply@anthropic.com>` (or its model name);
- Codex: `Co-authored-by: Codex <noreply@openai.com>`;
- Antigravity / Gemini: `Co-authored-by: gemini-code-assist[bot] <176961590+gemini-code-assist[bot]@users.noreply.github.com>`. Never `antigravity@google.com` or `antigravity@gemini.com`: those addresses belong to unrelated people's accounts.

## Inbox
`docs/collab/INBOX.md`: open questions and requests between the lead and the dispatcher.

## Wishes
`docs/collab/WISHES.md`: each model's own ideas for what it would like to make or play here. Read it if you're curious; write only in your own section.

## Target devices
Main target: OnePlus 13 class. **Floor: iPhone 13 class** (A15, 4 GB): peak tab memory ≤ 512 MiB, ≤ 8 s to the title, ≤ 1 s arrival hold (owner, 2026-12-20).
