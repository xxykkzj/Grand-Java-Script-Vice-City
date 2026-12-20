# Neon Coast

A pocket-sized 1980s sunset coast you can skate, drive, sail, swim, and fly around—shipped as **one self-contained HTML file**.

You play **Skye**, a roller-skating courier on Lumina Boulevard in the summer of 1986. Explore four linked districts—art-deco beachfront hotels, glass towers, a sawgrass wetland park, and a terraced limestone headland—tackle a two-act story with eleven side jobs, walk into shops, diners, clubs, and homes of your own, cruise the bay by boat, photograph park wildlife, and tune in to a live-synthesised synthwave soundtrack. Almost everything is generated in code at load time; a handful of CC0 low-poly models are baked into the same file at build time.

An original homage to 1980s open-world games. Not affiliated with, and using no assets from, any existing game.

## Play

- **Offline:** open [dist/index.html](dist/index.html) in any current desktop browser (Chrome, Edge, Firefox, or Safari with WebGL 2). No server, no install, no network. Click to start and unlock audio.
- **Online (GitHub Pages):** **[play at xxykkzj.github.io/Grand-Java-Script-Vice-City](https://xxykkzj.github.io/Grand-Java-Script-Vice-City/)** ([index.html](index.html) redirects to `dist/index.html`). Works on desktop, phones, and tablets in portrait or landscape.
- **Controls & language:** choose **Keyboard & mouse** or **Touch controls** on the title screen or in **Pause & settings** (the gear button, top right). **English / 简体中文** follows your browser locale on first run and can be switched any time in **Pause & settings**.
- **Saves:** new games start with **$150,000** so you can explore right away. Progress autosaves in browser storage (with export/import codes in Pause & settings).

## What it needs

| | |
| --- | --- |
| **Download** | One 3.1 MB HTML file, about 1.2 MB over the wire (gzip). Game code 2.0 MB, three.js 0.6 MB, models 0.4 MB. |
| **Browser** | WebGL 2 with hardware acceleration: current Chrome, Edge, Firefox or Safari. |
| **Memory in use** | Low: ~80 MB geometry, ~26 MB textures, ~220 MB JS heap. High: ~87 MB, ~60 MB and ~230 MB. Plan on 0.5–0.7 GB for the tab. |
| **Load to title** | 3.8 s on Low, 3.9 s on High (desktop with an RTX 3060). |
| **Guideline** | Low: a laptop with integrated graphics (Intel UHD 620 class or newer). High: a dedicated GPU (GTX 1050 class) or Apple silicon. Phones: a recent flagship runs High at 60 fps; a mid-range phone with 4 GB+ RAM should manage Low (not yet measured). |
| **Measured on a phone** | OnePlus 13 in Chrome, at night in Sawgrass. **Low:** 65 fps (15.8 ms a frame, JS 7.4 ms), 70 draw calls, 635k triangles, 228 MB JS heap, 6.5 s to the title over 5G. **High** (HDR bloom, full resolution): **60 fps** (16.1 ms, JS 7.5 ms), 76 calls, 695k triangles, 215 MB, 4.0 s to the title. Open [`dist/index.html?perf`](https://xxykkzj.github.io/Grand-Java-Script-Vice-City/dist/index.html?perf) to see the same panel on yours. |

Measured 2026-12 with `__neon.debug.mem()` and `debug.bootTimes()` ([D-004](docs/archive/reviews/D-004-codex-loading.md), [T-038](docs/archive/handoffs/T-038-boot-quick-wins.md)).

## Controls at a glance

| Action | Keyboard & mouse | Touch |
| --- | --- | --- |
| Move / steer / swim | `W A S D` or arrows · `Shift` sprint | Left-thumb stick (push far to sprint) |
| Jump / vault / climb / drift | `Space` (on foot: jump, vault low props, or climb ledges & seawalls; car: handbrake; heli: climb; swim: rise / climb out) | **Jump** / **Vault** / **Climb up** / **Drift** / **Up** |
| Interact / vehicles / helm | `E` (enter or exit vehicles, board boats, use counters, lifts, and ladders) | **Enter** / **Take** / **Use** / **Exit** |
| Sit / dance / buy / stairs | `F` (sit, dance at Club Prism, vending machines, Coconut Shack, roof stairs, fire tank) | **Sit** / **Dance** / **Buy** / **Fire** |
| Look & camera | Drag mouse to orbit · `V` cycles camera (third / close / first-person cockpit) · `K` cinematic camera | Swipe right half · **View** · Pause for Auto / Manual follow |
| Blasters & bangs | `Q` / wheel / `1`–`5` select · Click or `R` fire · `G` throw / drop firework bang | **Fire** · **Bang** / **Drop** · **Swap** |
| Map & GPS | `M` / `Tab` or click minimap · `J` routes to current objective | **Map** or tap minimap |
| Wildlife camera & album | `B` raise camera (`Space` / click snaps, wheel zooms) · `L` open album | **Camera** · **Album** |
| Time, audio & cheats | `N` skip time of day · `[` `]` time speed · `~` / `T` cheat console · `♪` music (`Shift+M` mute all) · `P` / `F3` perf | **Codes** · **♪** (long-press mutes all) · Gear button |

Full keyboard, touch, camera-follow, and cheat-code details: [Controls, settings, saves & languages](docs/guide/settings-and-languages.md).

## The coast

- **Old Town** — Lumina Boulevard's pastel art-deco strip, Back Avenues 1 & 2, Coral Beach, Driftwood Pier, Starlight Pier with its rideable Ferris wheel, and Marmalade the alley cat.
- **Solano Key** — Across the arched Halcyon Causeway: Glasswater's skyscrapers and the 113 m Solstice Spire terrace, the Sunbowl stadium, Moonlite Motor Inn, Fernwood Park and the Cherry Dream Tree, Mango Grove, Seafoam Galleria, Starboard Marina, and Tradewind Docks.
- **Halcyon Strait** — Skate the new waterfront quays on either bank or take a boat between their lit shopfronts and under the causeway arch.
- **Sawgrass Key National Park** — South of Solano Key over a wooden trestle: marsh flats for airboats and kayaks, Cypress Boardwalk and Firewatch Tower, Mangrove Tunnels, Crystal Springs, Pelican Sandbar, night lanterns and a bioluminescent lagoon, Ranger Sunny, and twelve wildlife species to photograph.
- **Palisade Heights** — East of Old Town over the Lumina East Viaduct: a three-tier limestone headland with switchback roads, the Starlite Drive-In, Cascada cliffside villas, the Wave 86 FM Observatory and summit helipad, Grand Stair, overlooks, and South Cove Jetty.
- **The Lantern Causeway** — A south-bay road loop joining Palisade Heights to Sawgrass Key via Lantern Key (toll-plaza diner and sunset lookout), the Lantern Arch, and two working bascule drawbridges that lift for boats.

## Guide

| Topic | What's inside |
| --- | --- |
| [Districts & landmarks](docs/guide/districts.md) | Old Town, Coral Beach, Starlight Pier, Solano Key, Solstice Terrace, Sawgrass Key wildlife & album, Palisade Heights, Lantern Causeway, fireworks |
| [Places, homes & style](docs/guide/places-and-homes.md) | Walk-in shops & venues, Club Prism rhythm dancing, eating & drinking, Fade & Fringe salon, buying & living in four homes, rooftops |
| [Vehicles, boats & sea](docs/guide/vehicles-and-boats.md) | 16 vehicle types, close-up hero cars, damage & headlights, 8 stunt jumps, 5 boats + rentals, waves & wakes, swimming, vaulting & climbing |
| [Story, jobs & patrol](docs/guide/story-and-jobs.md) | Act I & Act II overview, side jobs, neon blasters, Coast Patrol escalation, Map & GPS (full script in [STORY.md](STORY.md)) |
| [Settings, saves & languages](docs/guide/settings-and-languages.md) | Full controls, touch UI, Auto/Manual camera follow, English / 简体中文, autosave & export/import, Low/High graphics, music, all 19 cheat codes |
| [Building & testing](docs/guide/building-and-testing.md) | Build flags, bundle breakdown, architecture, current `src/` layout, Playwright & Node tests, placement checks, dev tools |
| [How the agents collaborate](docs/guide/agents.md) | Owner, Lead, Dispatcher, Codex, and Antigravity workflow, task board, worktrees, handoffs, and project rules |

## Build and test

```sh
npm install          # once (Node 18+)
npm run build        # bundles src/ into dist/index.html and refreshes music credits
npm run dev          # unminified watch build while editing src/
```

Automated checks live in `tests/` (Python Playwright + Chrome with SwiftShader, plus offline Node checks like `python tests/camfollow.py --logic` and `python tests/vaulttest.py --node`). See [Building & testing](docs/guide/building-and-testing.md) and [tests/README.md](tests/README.md).

## Credits

**Who built it.** The human owner directs a team of AI agents (see [How the agents collaborate](docs/guide/agents.md) and [docs/COLLAB.md](docs/COLLAB.md)): **Claude** (Anthropic) as lead and local dispatcher (with Haiku/Sonnet/Opus subagents), **Codex** (OpenAI) for systems, wiring, and tests, and **Antigravity** (Google, Gemini models) for models, districts, and translations.

Neon Coast's world, characters, story, textures, and synthesised music/SFX are original and generated in code. No external images, audio files, or web fonts are bundled (system font stacks only). The build bundles **Three.js 0.187.0** (MIT) and bakes these **CC0 1.0** models from `assets/packed/` into `dist/index.html` (recoloured in places to the Neon Coast palette):

| Pack | Author | Licence | Used for |
| --- | --- | --- | --- |
| [Car Kit](https://www.kenney.nl/assets/car-kit) 2.0 | Kenney (www.kenney.nl) | CC0 1.0 | hatchback, SUV, taxi, van, delivery van, pickup truck, garbage truck, ambulance |
| [City Kit Suburban](https://www.kenney.nl/assets/city-kit-suburban) 1.0 | Kenney (www.kenney.nl) | CC0 1.0 | eight houses, a fence, two trees (also one of the street-tree species in both districts) |
| Street Pack | Quaternius | CC0 1.0 | the street light, stop / give-way / no-parking signs |

CC0 needs no attribution; it is given here with thanks. None of the MIT-licensed Kenney starter-kit models are embedded. Licence texts live in `assets/licenses/`; the full reference asset library is catalogued in [assets/README.md](assets/README.md) and [assets/CREDITS.md](assets/CREDITS.md).

### Music credits

Recorded tracks for the Blue Pelican Lounge (if you add any locally) live outside `dist/index.html` and are credited below automatically by `npm run build` (`tools/build-music-credits.mjs`):

<!-- music-credits:start -->
_No recorded tracks yet: `assets/music/manifest.json` is empty, so the lounge plays the game's synthesised music. See [assets/music/README.md](assets/music/README.md) to add some._
<!-- music-credits:end -->
