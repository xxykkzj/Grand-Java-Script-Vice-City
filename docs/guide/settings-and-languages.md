# Controls, Settings, Saves & Languages

← [Back to README](../../README.md)

## Keyboard & mouse controls

### Movement & vehicles

| Key | On skates | Car | Comet / scooter | Disco Tank | Helicopter | Boat / jet ski |
| --- | --- | --- | --- | --- | --- | --- |
| `W A S D` / arrows | Skate / walk | Throttle, brake/reverse, steer | Throttle (wheelie from slow), brake, lean | Drive, turn in place | Forward/back, yaw | Throttle, brake/reverse, steer |
| `Shift` | Sprint (swim: faster stroke) | — | — | — | — | Walk faster on deck |
| `Space` | Jump, **vault** low props, or **climb** ledges & seawalls (swim: rise / climb out) | Handbrake (drift) | — | — | Climb | Jet ski: jump · Airboat: horn · On deck: dive |
| `C` / `Ctrl` | Swim: dive | — | — | — | Descend *(prefer `C`; `Ctrl+W` closes browser tabs)* | — |
| `E` | Enter / take vehicle, board boat, use counter / lift / tower / telescope, pat Marmalade, pick cherries, pier ladder | Exit | Get off | Exit | Exit (land on ground or roof first) | Take / leave helm, step ashore, cabin / bar, stern ladder |
| `F` | Sit / stand, dance at Club Prism, vending machines, Coconut Shack, pat beach dog, roof stairs | — | — | Fire shell | — | Sit / stand on deck |
| Mouse drag | Orbit camera (works indoors too) | Orbit | Orbit | Aim turret | Orbit | Orbit |
| Click / `R` | Fire blaster (hold `R` for rapid fire) | Fire ahead (auto-aim) | Fire ahead (auto-aim) | Fire shell | — | — |
| `G` | Throw firework bang (hold for distance) | Drop bang behind | Drop bang behind | — | — | — |
| `Q` / wheel / `1`–`5` | Select or holster blaster (`1`/`2` on view seats: wait for sunset / night) | Select blaster | Select blaster | — | — | Select (`1`/`2` on view seats: sunset / night) |

### Camera, map, time & utilities

| Key | Action |
| --- | --- |
| `V` | Cycle camera: **Third person**, **Close third person**, **First person** (with live vehicle cockpits; works indoors too; remembered per device) |
| `K` | **Cinematic camera** — hides HUD, adds letterbox bars, flies a smooth orbit (outdoors only, including Solstice Terrace; any key, click, or tap exits) |
| `M` / `Tab` | Open / close the **full-screen map** (also clicking/tapping the minimap or **Map** button) |
| `J` | Set GPS route to the current objective (story star, or nearest side job) |
| `B` / `L` | Sawgrass Key **wildlife camera** (`Space`/click snaps, wheel/`W`/`S` zooms) and **wildlife album** (`F` cycles photo filters) |
| `H` | Toggle high beam / low beam headlights in your car |
| `N` | Fast-forward to the next time of day (dawn, day, golden hour, dusk, night) |
| `[` / `]` | Slow down or speed up the clock (frozen, ×0.25, ×0.5, ×1, ×2, ×5, ×15, ×60) |
| `~` or `T` | Open the **NEON-DOS** cheat console |
| `♪` (top right) | Toggle music on / off · Right-click `♪`, long-press `♪`, or press `Shift+M` to mute all sound including effects |
| `P` or `F3` | Toggle the performance overlay (FPS, draw calls, triangles, resolution scale, frame-time breakdown; `?perf` opens it at launch) |
| `Space` / `Enter` / `X` | Cutscenes: advance line / skip scene · JOB BLOWN card: `Enter` retry checkpoint, `Esc` drop job |
| `W`/`S` · `Enter` · `Esc` | Shop, salon, home, and venue menus: highlight, buy/select, close |

## Touch controls

Touch mode is pre-selected on phones and tablets and can be switched any time on the title screen or in **Pause & settings** (`src/ui/touch.js`):

- **Left thumb:** Touch anywhere on the left half for a floating stick (move, skate, drive, steer, swim; push all the way to sprint).
- **Right side:** Swipe to orbit the camera, look around in first person, or aim the tank turret.
- **Context buttons (bottom right):** Update automatically for whatever you are doing (**Jump** / **Vault** / **Climb up**, **Enter** / **Take** / **Use**, **Sit** / **Dance** / **Buy**, **Drift** / **Brake** / **Exit**, **Up** / **Down** / **Land**, **Fire** / **Bang** / **Swap**, **Dive** / **Climb**, **Camera** / **Album**, **Sunset** / **Night**). On the Club Prism dance floor, eight move buttons form a ring around **Stop**.
- **Top right bar:** **View** (`V`), **Codes** (tappable cheat buttons), **Map** (`M`), **♪** (music toggle; long-press mutes all audio), and the **gear** button (Pause & settings).

## Pause & settings panel

Click or tap the **gear button** (top right) to pause the game and configure device-local preferences (stored separately from your game save):

- **Language:** `English` / `简体中文` (`neon-lang`).
- **Controls:** `Keyboard & mouse` / `Touch controls` (`neon-controls`).
- **Subtitles:** `Normal` / `Large` (`neon-coast-subs`).
- **Graphics:** `Low` / `High` (`neon-coast-gfx`; defaults to High on desktop, Low on touch devices).
- **Resolution:** `Auto` / `Full` (`neon-coast-res`). Auto steps render scale down smoothly (floor 0.6×) if frames run slow and climbs back when headroom returns.
- **Camera follow:** `Auto` / `Manual` (`neon-camfollow`; `src/player/camera.js`):
  - **Auto** (default): After **1.5 s** without dragging, the camera gently eases back behind Skye while moving on foot, swimming, or standing on a moving boat deck (as long as you are moving within ~120° of the camera—walking straight toward the lens won't spin it). In forward-moving vehicles it eases behind your heading (never swinging while reversing), and pitch eases slowly back to level. Aiming a blaster keeps manual camera control.
  - **Manual:** The camera stays exactly where you point it.
- **Cinematic camera:** Button equivalent of `K`.
- **Stunt jumps:** Shows `STUNTS FOUND x/8`.
- **Saved game:** Export / Import save codes or `.json` files.

## 中文 / English (Languages)

Neon Coast ships with built-in **Simplified Chinese (简体中文)** alongside English (`src/i18n/i18n.js`, `src/i18n/zh.js`, `src/i18n/strings.en.json`)—still inside the single HTML file, with no external font or dictionary downloads:

- On first visit, the game automatically follows your browser's language (`zh*` selects Simplified Chinese).
- Switch between **English** and **简体中文** any time in **Pause & settings → Language**. The choice is remembered on that device (`neon-lang`).
- Any untranslated string falls back cleanly to English; signage painted directly onto buildings and world textures stays English.
- Contributors: run `node tools/i18n-extract.mjs` after changing English UI text to refresh `src/i18n/strings.en.json`, then translate new keys in `src/i18n/zh.js`.

## Saving & resuming

- **Starting bankroll:** Every new game begins with **$150,000** so you can explore, buy homes, and test boats immediately without grinding.
- **Autosave slot** (`neon-coast-save-2`, schema version **6**, `src/game/saves.js`): Saves automatically every 50 seconds, after entering/leaving places or vehicles, completing job steps, respawning, shopping, haircuts, and when hiding or closing the tab (a tiny floppy icon blinks by the minimap).
- **Manual save:** Sleep or choose **Just save** at the Moonlite Motor Inn, any owned home, or aboard the Coralyne 34 / Halcyon Grande 52 cabin.
- **Clean-moment protection:** World position is never overwritten while wanted, mid-cutscene, knocked out/caught/totalled, airborne, in water, or riding the Starlight Wheel (though purchases always persist). Active story jobs are not saved mid-run; **CONTINUE** starts you cleanly before the job.
- **What is saved:** Cash, health, position/facing (or parked car/bike/landed helicopter type and colour, or stationary owned boat on water, or inside your own home), clock, day counter, weather, waypoint, story chapter (Act I & II), side jobs, perks, outfits, hairstyle/colour/facial hair/cap, blasters & ammo, snorkel vest, Skate Surge best, stunts found, owned homes & resident garage cars, owned boats, and Sawgrass Key profile (album pages, best slalom time, rentals, badges, filters, spring relic). Album photo snapshots are stored separately in `neon-coast-album`.
- **Export / Import** (Pause & settings → **SAVED GAME**): Copy a checksummed `NEONCOAST2.<base64>.<checksum>` code or download a `.json` file; import validates the checksum and every field before applying. Older saves (schemas 1–5) migrate automatically.
- **New Game vs `REWIND`:** **NEW GAME** wipes the entire save; the `REWIND` cheat resets story, wardrobe, hair, blasters, vest, arcade best, and stunts while keeping your cash, clock, and current spot.

## Graphics, accessibility & hardware

Neon Coast requires **WebGL 2** (with browser hardware acceleration enabled). Rendering and audio pause automatically while the tab is hidden, and WebGL context loss is handled gracefully with autosave and automatic recovery.

| Feature | High (desktop default) | Low (touch default) |
| --- | --- | --- |
| **Lighting & post** | Single-sampled HDR target with selective ACES Filmic tone curve, half-res bloom, and FXAA (`src/world/post.js`) | Direct render, no bloom |
| **Sun shadows** | 2048 px sun shadow map (1024 px on touch) following the player with tiled static casters (`src/world/shadows.js`) | Blob shadows |
| **Environment light** | Procedural sky IBL for warm sunset fill, car paint Fresnel, and wet-road reflections (`src/world/envlight.js`) | Flat ambient |
| **Night light pools** | Street-lamp pools *and* coloured neon sign pools on roads, cars, and characters | Street-lamp pools only |
| **Headlights** | Up to 10 real car light pools + 8 volumetric beams | Up to 4 real car light pools |
| **Trees, steam & surf** | Full street trees (~230 m), full vent steam, animated shoreline foam wash, night moths & fireflies | Simpler trees (~160 m), half steam, plain surf line, no night motes |
| **Textures** | Full-resolution procedural ground & sign canvases | Half-resolution canvases to save memory |

- **Reduced motion (`prefers-reduced-motion`):** Disables lightning flashes, camera bob/shake, wheelies, and flickering alerts; slows cinematic and dance orbits; shows cutscene subtitles immediately without typing; calms underwater caustics and indoor animated props.
- **Performance tuning:** Pixel ratio is capped at 2× (1.5× on touch) with adaptive resolution scaling. Press `P` / `F3` to inspect live per-system JS timings vs GPU frame time; if GPU-bound, switch Graphics to **Low** or shrink the window.

## Music & audio

All default music and sound effects are synthesised live in Web Audio (`src/audio/audio.js`, `src/audio/themes.js`):

- **Adaptive street score:** Shifts between bright daytime grooves, moody night themes, rain percussion, calm lulls, and a faster chase beat when wanted. After ~2.5 minutes of play, street music fades gently off so you can hear the coast; tap **♪** (top right) to keep it on permanently or toggle all music off (sound effects stay on; `Shift+M` / right-click `♪` / long-press `♪` mutes everything).
- **Venue & district themes:** Every walk-in venue, home, and estate agency has its own original theme, plus distance-fading outdoor themes at **Starlight Pier** (carnival galop) and **Sawgrass Key** (swamp-folk).
- **Recorded tracks at the Blue Pelican Lounge** (`src/audio/music.js`): The lounge can stream local public-domain, CC0, or CC BY audio files listed in `assets/music/manifest.json` over HTTP(S). The repo ships with an empty manifest, so it plays its synthesised jazz combo by default. See [assets/music/README.md](../../assets/music/README.md) to add tracks.

## Cheat codes

Press `~` or `T` (touch: **Codes**), type a code (case-insensitive), and press `Enter` (`src/cheats/cheats.js`):

| Code | Effect |
| --- | --- |
| `HEAVYMETAL` | Spawn the **Disco Tank** ahead of you (click / `F` to fire) |
| `ROTORWASH` | Bring a **Helicopter** to you (`E` to board) |
| `TWOWHEELS` | Bring a parked **Comet** sport bike to you |
| `SPARKCRATE` | Give all five neon blasters and firework bangs, fully loaded |
| `PITSTOP` | Repair the vehicle you are in (or the nearest one), wrecks included |
| `LOWPROFILE` | Clear all Coast Patrol heat stars |
| `TIPJAR` | Add +$500 cash |
| `MOONBOOTS` | Toggle low-gravity jumps |
| `NEONRIDE` | Toggle glowing hot-pink paint on every car |
| `NIGHTSHIFT` | Toggle between night and golden hour |
| `STORMFRONT` | Toggle a thunderstorm (rain, lightning, thunder, wet roads) |
| `CLEARSKIES` | Set clear weather *(forced weather holds ~4 game hours)* |
| `GREYSKIES` | Set overcast weather |
| `DRIZZLE` | Set steady rain and wet roads |
| `PEASOUP` | Set thick fog |
| `HIGHTIDE` | Drop straight into the sea off Coral Beach to swim |
| `FINSUP` | Summon a shark in deep water |
| `REWIND` | Reset story, outfits, hair, blasters, vest, arcade best, and stunts (keeps cash, clock, and spot) |
| `HELP` | List all codes in the console |

---

## Related guides

- [Districts & landmarks](districts.md)
- [Vehicles, boats & sea](vehicles-and-boats.md)
- [Building & testing](building-and-testing.md)
