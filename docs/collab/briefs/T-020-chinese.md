# T-020 Simplified Chinese (中文版)

The owner wants a Chinese version. Translate **what is on `main` now**; features added later ship in English first and get translated in later batches. So the design must never block English work.

## Decisions (by the lead)
- **The English text is the key** (gettext style). Code keeps writing English; output points translate through `t()`. An untranslated string simply shows in English, so new features need no i18n work up front.
- **Translate at the output points**, not at every literal:
  - `hud.toast`, the speech bubbles, the dialogue and subtitle boxes;
  - mission and job titles and objectives, the menus (title, pause, settings, shop, estate, salon, album, map legend);
  - the help and controls overlay, the loading and intro texts.
  Wrapping those few functions covers most of the 180+ `toast()` calls without touching them.
- **Strings built from parts** (`'ABOARD THE ' + name`, `$` amounts, times) use pattern entries with placeholders: `'ABOARD THE {0}': '登上 {0}'`, matched by a compiled regex, with numbers and names passed through. Names are translated too when they are in the table.
- **In-world signage stays English** (the neon signs, shopfronts and billboards drawn into textures): the coast is an English-speaking 80s town, and canvas-textured signs would need new art.
- **Language choice:**
  - on first run, follow `navigator.language` (`zh*` → Chinese);
  - a switch in the settings/pause menu;
  - kept in `localStorage` (`neon-lang`), outside the save file, so no save-schema change.
- **Fonts:** a CJK fallback in the CSS font stack (`"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif` after the current mono). Embed no font file: the single-file size matters.
- **Tone guide:** warm, funny 80s caper, short punchy UI lines. Keep English names of places, people and vehicles where they are brand-like (Neon Coast, Solano Key, Sunny), and give a Chinese gloss at first mention in the story only. Original IP still applies in Chinese: none of the banned titles or their Chinese names (e.g. 罪恶都市, 侠盗猎车) anywhere.

## Split (claim separately)
- **T-020a, infrastructure (Codex):**
  - `src/i18n/i18n.js`: `t()`, patterns, the language switch, `document.documentElement.lang`.
  - Wrap the output points listed above, add the settings switch and the CSS font stack.
  - `tools/i18n-extract.mjs`: scans `src/` for English strings that reach the output points and writes `src/i18n/strings.en.json` (key → file:line, with patterns marked).
  - `tests/i18ntest.py`: switching to zh changes the visible texts; untranslated keys fall back to English; coverage is printed (translated / total).
  - Touches shared files (`hud.js`, menus): claim them.
- **T-020b, translation (Antigravity/Gemini):**
  - `src/i18n/zh.js`, which exports one object of `english → 中文`, built from `strings.en.json`, following the tone guide.
  - Story and dialogue files (`story.js`, `story2.js`, `parkLines.js`, the jobs) can be done in a second pass if long.
  - New file only. It can start now from a quick inventory: use `strings.en.json` once T-020a lands, or extract the strings yourself meanwhile.
- **T-020c, later batches (any agent):** run the extractor, translate what's new, and keep coverage near 100 % for releases.

## Done when
- With zh, the opening scene, the HUD, the menus, the map, three jobs and the park ranger all read in Chinese, and nothing overflows its box. Check at 1280×720 and on a 390-wide phone view; 2–3 screenshots in the handoff.
- smoke and savetest pass in both languages; the bundle grows by less than 150 KB.
