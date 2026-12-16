# Story, Jobs & Patrol

← [Back to README](../../README.md)

The full cast, synopsis, and dialogue script live in [STORY.md](../../STORY.md) (data in `src/game/story.js` and `src/game/story2.js`).

## How jobs work

- A **pulsing yellow star** on the minimap—and a floating 3D star inside a light pillar on the street—marks the next story job's door. Skate into the ring to begin.
- Your current objective sits below the minimap; timers only appear on legs that need one.
- Fail a job (out of time, knocked out, or caught) and **JOB BLOWN** lets you press `Enter` to retry from the last checkpoint or `Esc` to drop it and try later.
- During cutscenes, `Space`, `Enter`, click, or tap finishes/advances a line (lines also auto-advance after reading time); `X` or `Esc` skips the whole scene.
- Active story jobs are not saved mid-run: continuing a save puts you back cleanly before the job starts.

## Act I: Saving the Velvet Flamingo

Dee Marlowe's bar owes $5,000 by Sunday, and Club Prism promoter Marty Glitz has rigged Saturday's $5,000 Dance-Off. Four jobs carry Act I:

1. **Fizz Run** — Fetch Flamingo Fizz syrup from Gus at Pelican Pantry 24 and rush it to Driftwood Pier.
2. **Paper Trail** — Flyer Old Town for Club Prism's Dance-Off (bringing the club's crowd to life).
3. **Cold Feet** — Snatch the pre-filled scorecards from Gus's freezer and outrun Marty's crew on his Comet.
4. **Last Dance** — Expose the rigged cards with DJ Kilowatt and out-dance Chip Glitz live on the Club Prism floor.

Finishing Act I unlocks the **Flamingo Royale** jacket at Zigzag Threads, higher pay on Dee's repeatable counter deliveries (`E` at the Velvet Flamingo), and opens **Act II**.

## Act II: Chrome & Thunder

A week after the Dance-Off, Dee's 1979 roller-disco trophy vanishes—and Marty Glitz is filming a broadcast at the Sunbowl while scheming to pave Driftwood Pier.

- **Seven main jobs:** **Whisker Witness**, **Camera Shy**, **Skyline Static**, **High Angle**, **Storm Chaser**, **Cut and Run**, and **Live at the Sunbowl**.
- **Eleven side jobs** (small cyan stars on the minimap at their givers' doors) for Cap'n Rudy & Marisol, Dolly & Birdie, Hazel & Kiki, Zizi Sparks, and Leo & June.
- **New faces:** BEEP-86 the nervous camera-bot (moves into the Velvet Flamingo), Coraline at Velvet Rope Couture, director Vex Navarro, and Marmalade (speaking in brackets).
- **New step types:** Boat routes, riding the Starlight Wheel, tailing cars, viewfinder photography, waiting for night / storms / fireworks (`N` skips time), counter purchases, reef diving, blaster target zapping, Skate Surge score targets, and the Sunbowl light-up stage finale.
- **Perks earned:** A fire-escape ladder up from Marmalade's alley (`F`), three new outfits (Broadcast Bomber, Rhinestone Cowboy, Chrome Roller), free Starlight Wheel rides, a free custom-painted runabout and jet ski, home discounts (20% off the penthouse, 15% off the houseboat and villa), the Gold Fin vest (breath ×2.5), free haircuts, pretzels, and Afterglow drinks, Hazel's Night Owl rate at the Moonlite, faster blasters, pink-and-teal bay fireworks, an express Spire lift, and the Sunbowl stage kept as a lit skating rink. Glasswater Tower's street door also takes stairs up to its helipad (`F`).

## Neon blasters & fireworks

Purchased at **Volt & Spark Supply** (blue ring on Lumina Boulevard; `src/game/combat.js`). All five are original toy-grade designs that **only damage vehicles and knock loose props about—nobody on foot is ever hurt** (bystanders flinch, shout, and run).

| # | Weapon | Price (ammo) | Refill | Behaviour |
| --- | --- | --- | --- | --- |
| 1 | **Zap Popper** | $150 (60) | +60 for $40 | Rapid pink bolts, short range (34 m), hold to fire |
| 2 | **Prism Rifle** | $480 (36) | +36 for $90 | Instant three-shot split-light bursts, accurate, long range (75 m) |
| 3 | **Arc Coil** | $620 (24) | +24 for $110 | Short-range lightning (16 m) that arcs to up to three nearby vehicles |
| 4 | **Firework Bangs** | $200 (5) | +5 for $120 | Arc-thrown fuse charge (also vehicle-triggered); 7 m blast scatters props & damages cars |
| 5 | **Starfall Candle** | $750 (20) | +20 for $150 | Five homing firework stars that curve toward the locked target |

- **Controls:** `Q`, mouse wheel, or `1`–`5` selects or holsters; click or `R` fires (on foot, the camera slides over Skye's shoulder with soft vehicle auto-aim; hold right-click to orbit while firing). `G` throws a firework bang (hold for distance) or drops one behind your car/bike. Weapons stay holstered indoors.

## Coast Patrol & heat escalation

Heat runs from **0 to 5 stars** (`src/game/rules.js`, `src/game/pursuit.js`). Carjacking, bumping pedestrians, tank fire, shooting patrol cars (or vehicles in front of patrol), and wrecking patrol cars raise heat; ordinary traffic bumps and red lights never do. Breaking line of sight cools stars off after ~25 seconds; walking indoors or into a safe home also cools heat.

- **1–2 stars:** Teal-and-white Coast Patrol cars pursue with lights and sirens.
- **3 stars:** Roadblocks, harder pursuit, and roof-mounted **pulse lasers** (0.6 s flickering telegraph aim line, then a three-beam burst that damages vehicles; buildings block it and weaving breaks aim; lasers never fire on pedestrians).
- **4 stars:** A **patrol helicopter** tracks you with a searchlight and fires laser bursts at vehicles.
- **5 stars:** A **patrol tank** hunts the streets firing arcing shells at vehicles (never harming anyone on foot).
- **Getting pinned or downed:** Caught on foot/stopped triggers **CAUGHT** (patrol station fine); zero health triggers **KNOCKED OUT** (Seabreeze Clinic bill). While wanted, a periodic side reminder shows the `LOWPROFILE` cheat code.

> **Street events note:** Random street events (bag snatcher, getaway car, suspect on foot) exist in `src/game/events.js`, but `EVENTS_ON = false` keeps them switched off by default per project rules until the owner enables them.

## Map & GPS

Press `M` or `Tab` (or click/tap the minimap or **Map** button) to open the full-screen street map (`src/ui/bigmap.js`). The game and audio pause while it is open.

- **Navigate:** Drag or `W A S D`/arrows to pan, scroll/pinch/`+`/`-` to zoom, `C` to centre on Skye, and toggle icon categories (Places, Homes, Boats, Services, Sights, Stunts & Roofs, Jobs, Patrol) in the bottom-left legend. Hover icons for descriptions and opening hours.
- **Waypoints & routing** (`src/game/nav.js`, `src/game/gps.js`): Click/tap anywhere to drop or clear a pink waypoint pin, press `X` to clear, or press `J` (on the map or in-game) to lock the route onto your current objective. Waypoints save with your profile.
- **Mode-aware GPS:** A* routing adapts automatically to how you travel—**roads** in vehicles (across all four districts, the causeways, viaduct, and trestle), **sidewalks/boardwalks** on foot, **deep water** by boat, **water + marsh** by airboat, and straight-line by helicopter—guiding you with glowing map lines, animated pink 3D chevrons on the ground/water, and a turn-by-turn HUD chip.

---

## Related guides

- [Full story script (STORY.md)](../../STORY.md)
- [Places, homes & style](places-and-homes.md)
- [Controls, settings, saves & languages](settings-and-languages.md)
