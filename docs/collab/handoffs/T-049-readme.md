# T-049 README rewrite: short and current: handoff
Agent: antigravity · Branch: agent/antigravity/T-049-readme · Status: review

## What changed

- **`README.md`** — Rewritten from 882 lines (~185 KB) into a concise 1–2 screen front page (82 lines): pitch, Play instructions (offline `dist/index.html` and GitHub Pages via `index.html`), Controls at a glance, one-line summary of each district + the Lantern Causeway, Guide index table, Build & test quickstart, complete Credits table, and intact `<!-- music-credits:start -->` / `<!-- music-credits:end -->` markers.
- **`docs/guide/districts.md`** *(new)* — Old Town (streets, Back Ave 2, street trees, billboards, Coral Beach & timetable, Starlight Pier & Wheel, Driftwood Pier, Marmalade), Solano Key (all 8 neighbourhoods, Solstice Terrace, Cherry Dream Tree, bay fireworks), Sawgrass Key National Park (marsh, trestle, boardwalk, firewatch tower, Ranger Sunny, Mangrove Tunnels, Crystal Springs, Pelican Sandbar, T-033 night lighting & campfire clearing, bioluminescent lagoon, all 12 wildlife species & 20-page album), **Palisade Heights**, and **The Lantern Causeway** (wired A8 models).
- **`docs/guide/places-and-homes.md`** *(new)* — All walk-in story venues and side venues (including Back Ave 2), Club Prism rhythm dancing, eating/drinking & `REFRESHED`, sitting down, Fade & Fringe salon (23 hairstyles), buying & living in all four homes, and rooftops.
- **`docs/guide/vehicles-and-boats.md`** *(new)* — All 16 road/two-wheel vehicle types (adding the wedge sports car), close-up hero cars (all 14 car types), damage, headlights, 8 stunt jumps, 5 purchasable boats + rentals, swell/wakes/decks, swimming/underwater/sharks, and **vault & climb** (`src/player/vault.js`).
- **`docs/guide/story-and-jobs.md`** *(new)* — Act I & Act II overview, 11 side jobs & perks, neon blasters & fireworks, Coast Patrol 1–5 star escalation, accurate note on `EVENTS_ON = false` street events, and Map & GPS.
- **`docs/guide/settings-and-languages.md`** *(new)* — Full keyboard/mouse & touch controls, Pause & settings panel including **Camera follow (Auto / Manual)**, **English / 简体中文** (`src/i18n/`), saving & schema 6 export/import, Low vs High graphics & accessibility, synthesised + Blue Pelican recorded music, and all **19 cheat codes**.
- **`docs/guide/building-and-testing.md`** *(new)* — Build commands & `--debug-api` flags, exact `dist/index.html` bundle breakdown, architecture highlights, up-to-date `src/` layout (all 152 JS modules), Playwright & offline Node tests, required placement checks, and `tools/`.
- **`docs/guide/agents.md`** *(new)* — How the owner, Lead (Claude), Dispatcher (local Claude Code + Haiku/Sonnet/Opus subagents), Codex, and Antigravity collaborate, workflow, hard rules, and contributor references.

### What was moved where

| Old `README.md` section(s) | New home |
| --- | --- |
| Play, intro, controls summary, credits, `<!-- music-credits -->` | `README.md` (tightened to 1–2 screens) |
| What's in town (streets, Back Ave 2, trees, detail, billboards, edges), Coral Beach, Starlight Pier, Marmalade, Solano Key, Solstice Terrace, Cherry Dream Tree, Fireworks, Sawgrass Key, Lantern Causeway | `docs/guide/districts.md` |
| Places you can walk into, More places, Velvet Rope Couture, Fade & Fringe, Hairstyles, Dancing at Club Prism, Eating & drinking, Sitting down, Homes of your own, Rooftops | `docs/guide/places-and-homes.md` |
| Vehicle types, Vehicle damage, Headlights, Stunt jumps, Boats & jet skis, The sea | `docs/guide/vehicles-and-boats.md` |
| The story (Act I & II), Neon blasters & fireworks, Coast Patrol lasers, Street events (updated status), Map & GPS | `docs/guide/story-and-jobs.md` |
| Controls, Touch controls, 中文 / English, Saving, Graphics & cinematic mode, Hardware notes, Music & Blue Pelican live music, Cheat codes | `docs/guide/settings-and-languages.md` |
| Build, How it works, Source layout, What ships | `docs/guide/building-and-testing.md` |
| Agent collaboration summary (expanded from Credits) | `docs/guide/agents.md` |

### What was cut or corrected as no longer true (checked against `main`)

1. **Palisade Heights added** — Completely absent from the old README; verified in `src/world/palisade.js` and `src/world/palisadeWorld.js` (fourth landmass across Lumina East Viaduct, three tiers, switchbacks, Starlite Drive-In, Wave 86 FM Observatory & summit helipad, Cascada villas, Grand Stair, overlooks, South Cove Jetty). Explicitly noted that Palisade activities/wildlife/story jobs (`T-025`–`T-027`) are not yet wired.
2. **Lantern Causeway stub note removed** — Old README claimed it used `src/world/lanternStubs.js` until A8 landed; `src/world/lanternCauseway.js` now imports `src/world/lanternModels.js` directly (A8 merged).
3. **Camera follow (Auto / Manual) added** — Verified in `src/player/camera.js` and `src/ui/touch.js` (`neon-camfollow`, 1.5 s idle recentering on foot/swim/deck, no reverse swing).
4. **Vault and climb added** — Verified in `src/player/vault.js`, `src/player/swim.js`, `src/app/hints.js`, and `src/ui/touch.js` (`Space` / **VAULT** / **CLIMB UP** over 0.5–1.3 m props and onto 1.0–2.3 m ledges, seawalls, and boat decks including from water).
5. **Chinese language switch location corrected** — Old README claimed the language switch appeared "on the title and pause screens"; `src/index.html` and `src/ui/touch.js` only place the language selector in **Pause & settings** (first run still auto-detects `zh*`).
6. **Street events status corrected** — Old README advertised random street events in the intro and as active gameplay; `src/game/events.js` has `EVENTS_ON = false` (per `AGENTS.md` Hard Rule #3). Moved to an accurate note in `docs/guide/story-and-jobs.md`.
7. **Vehicle types & hero close-up counts corrected** — Old README said "fifteen vehicle types" (omitting the **wedge sports car** from the table) and claimed only 5 car types had hero close-up models. `src/vehicles/types.js` has **16 types**, and `src/vehicles/heroCars.js` covers **all 14 car types**.
8. **Cheat code table completed** — Old README's table listed 17 codes (omitting `HIGHTIDE` and `FINSUP`); `src/cheats/cheats.js` has **19 codes**, all now listed.
9. **Sawgrass night lighting & glowing lagoon added** — Added T-033 (`src/world/sawgrassModels3.js` boardwalk/tower/lot/picnic/channel lanterns + west clearing campfire) and `src/world/lagoonGlow.js` (bioluminescent lagoon & Lagoon Afterglow badge).
10. **Source counts, bundle sizes, and `src/` layout updated** — Old README cited 72 files / ~1.25 MB / 1.67 MB `dist/index.html` and omitted dozens of newer modules (`src/i18n/`, `palisade*`, `lantern*`, `links.js`, `vault.js`, `waterfront*`, `lagoonGlow.js`, `wetDeck.js`, `sawgrassModels3.js`, `heroCar*`, `boot.js`, `memory.js`, `story2.js`, `jobs2.js`, `redress.js`, `act2cast.js`). Updated to match `main` today (152 JS modules, ~3,068 KB minified `dist/index.html`).
11. **Changelog-style "used to / fix" prose cut** — Removed historical narratives ("The Moonlite fix", "used to be 4x multisampled", "used to be wall-to-wall palms", "raised from 78 m to 113 m", "welcome sign used to stand on two legs") in favour of clear present-tense documentation.
12. **Agent roles updated** — Updated to reflect current `docs/COLLAB.md`, `docs/collab/BOARD.md`, and `docs/collab/DISPATCHER.md` (Owner, Claude as Lead & local Dispatcher with Haiku/Sonnet/Opus subagents, Codex for systems/wiring/tests, Antigravity for heavy models/districts/translations).

### Before / after credits comparison

| Credit / Licence item | Old `README.md` | New `README.md` | Status |
| --- | --- | --- | --- |
| Who built it (Owner, Claude, Codex, Antigravity) | Present (line 872) | Present (updated with Dispatcher/subagent detail) | Kept & updated |
| Original procedural world/characters/story/textures/sound | Present (line 874) | Present | Kept |
| Three.js 0.187.0 (MIT) | Mentioned in What ships (line 810) | Explicitly credited in Credits + `building-and-testing.md` | Kept & surfaced |
| System fonts only (no bundled external images/audio/fonts) | Mentioned in How it works (line 769) | Explicitly noted in Credits | Kept & surfaced |
| Kenney Car Kit 2.0 (`https://www.kenney.nl/assets/car-kit`), CC0 1.0 (8 vehicles) | Present (line 878) | Present verbatim | Kept |
| Kenney City Kit Suburban 1.0 (`https://www.kenney.nl/assets/city-kit-suburban`), CC0 1.0 (8 houses, fence, 2 trees) | Present (line 879) | Present verbatim | Kept |
| Quaternius Street Pack, CC0 1.0 (street light, stop / give-way / no-parking signs) | Present (line 880) | Present verbatim | Kept |
| CC0 attribution note + MIT Kenney starter kits not embedded + `assets/licenses/`, `assets/README.md`, `assets/CREDITS.md` | Present (line 882) | Present verbatim | Kept |
| `<!-- music-credits:start -->` … `<!-- music-credits:end -->` + `assets/music/README.md` | Present (lines 223–225) | Present under `### Music credits`, verified by `npm run build` | Kept |

Nothing was dropped.

### Verified links (65 total: 63 local, 2 external, 0 broken)

- **`README.md` (20 links):** `dist/index.html`, `index.html`, `docs/guide/settings-and-languages.md` (×2), `docs/guide/districts.md`, `docs/guide/places-and-homes.md`, `docs/guide/vehicles-and-boats.md`, `docs/guide/story-and-jobs.md`, `STORY.md`, `docs/guide/building-and-testing.md` (×2), `docs/guide/agents.md` (×2), `tests/README.md`, `docs/COLLAB.md`, `assets/README.md`, `assets/CREDITS.md`, `assets/music/README.md`, `https://www.kenney.nl/assets/car-kit`, `https://www.kenney.nl/assets/city-kit-suburban`.
- **`docs/guide/districts.md` (5 links):** `../../README.md`, `places-and-homes.md`, `vehicles-and-boats.md`, `story-and-jobs.md`, `settings-and-languages.md`.
- **`docs/guide/places-and-homes.md` (5 links):** `../../README.md`, `districts.md#the-solstice-terrace`, `districts.md`, `story-and-jobs.md`, `settings-and-languages.md`.
- **`docs/guide/vehicles-and-boats.md` (4 links):** `../../README.md`, `districts.md`, `places-and-homes.md`, `settings-and-languages.md`.
- **`docs/guide/story-and-jobs.md` (5 links):** `../../README.md`, `../../STORY.md` (×2), `places-and-homes.md`, `settings-and-languages.md`.
- **`docs/guide/settings-and-languages.md` (5 links):** `../../README.md`, `../../assets/music/README.md`, `districts.md`, `vehicles-and-boats.md`, `building-and-testing.md`.
- **`docs/guide/building-and-testing.md` (9 links):** `../../README.md`, `../../assets/README.md` (×2), `../../assets/CREDITS.md`, `../MODEL_BRIEF.md`, `../../tests/README.md`, `agents.md`, `settings-and-languages.md`, `../../AGENTS.md`.
- **`docs/guide/agents.md` (12 links):** `../../README.md`, `../../AGENTS.md` (×2), `../COLLAB.md` (×2), `../collab/BOARD.md` (×2), `../collab/DISPATCHER.md` (×2), `../collab/WISHES.md`, `../MODEL_BRIEF.md`, `../SCRIPT_BRIEF.md`.

## How to check

- `npm run build` — passes cleanly; leaves `README.md` unchanged (music credits already match `assets/music/manifest.json`). Restore `dist/index.html` afterwards (`git checkout -- dist/index.html`).
- `node tools/build-music-credits.mjs` — prints `README music credits unchanged`.
- Link, anchor, and banned-word scan across `README.md`, `docs/guide/*.md`, and this handoff: 0 broken links/anchors, 0 banned words.

## Numbers

- `README.md`: 882 lines (~185 KB) → 82 lines (~6.4 KB).
- `docs/guide/`: 7 new Markdown files (~44 KB total).
- `npm run build`: `dist/index.html  3068.2 KB  (three.js 605.6 KB | game code 1993.0 KB | models 408.7 KB | html+css 60.5 KB)`.
- Runtime performance / draw calls / triangles / `dist/index.html` delta: **0** (documentation-only change; `dist/index.html` restored byte-for-byte to pre-build SHA-256).

## Not done / risky

- Because this worktree's `.git` file points outside the sandboxed workspace directory, `git` commands could not execute inside the sandbox; `dist/index.html` was instead restored from a pre-build copy and verified byte-for-byte identical via SHA-256 hash. Please run `git status` / `git diff --stat` before committing.
- The two external Kenney URLs (`https://www.kenney.nl/assets/car-kit`, `https://www.kenney.nl/assets/city-kit-suburban`) are preserved verbatim from the previous README and were not live-fetched in the offline sandbox.
- Per run constraints, changes are left uncommitted and unpushed for the dispatcher/owner to review and ship.

## Questions for the owner / other agents

- None.

## Review (filled by the reviewer)
-

## Dispatcher review (claude, 2026-12-17)

Sonnet subagent review against the board spec and origin/main:
- Credits and licences complete (Kenney Car Kit 2.0, City Kit Suburban 1.0, Quaternius Street Pack, starter-kit note, assets/licenses and CREDITS, three.js 0.187.0 MIT, fonts and audio notes, the team credit); music-credits markers intact (`build-music-credits.mjs`: unchanged).
- Old sections mapped to guide pages; cuts were obsolete (changelog prose, EVENTS_ON street events, lanternStubs note, stale file counts). Minor: the old 14-place music-theme table is only partly kept.
- 14 claims checked against main: all true. 63 local links resolve. 0 banned words.
- **Fixed by the dispatcher:** the "Online" line had no URL; added the Pages link (https://xxykkzj.github.io/Grand-Java-Script-Vice-City/, confirmed via the GitHub API).
- Optional for the lead: the front page runs a little over 2 screens (dense controls table).
