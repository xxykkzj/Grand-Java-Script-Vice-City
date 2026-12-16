# Places, Homes & Style

← [Back to README](../../README.md)

Every walk-in shop, bar, venue, estate agency, and home has a coloured ring outside its street door (and a square icon on the minimap). Walk into the ring to enter; walk into the white ring inside to step back out. Yellow rings mark counters and activities (`E` or touch **Use**). Indoors, the Coast Patrol cannot see you, so heat cools off.

## Story venues (Old Town)

| Place | Ring | What's inside |
| --- | --- | --- |
| **The Velvet Flamingo** | Pink | Dee's lounge bar. Story briefings, a fish tank, a cycling jukebox, and repeatable timed deliveries (`E` at the counter). |
| **Club Prism** | Violet | DJ Kilowatt's booth, a shader light-tile dance floor locked to the club beat, moving mirror-ball spots, lasers, a VIP corner, a coat check, **Taps** at the bar (five drinks, $3–$7), and an open **booth lounge** (`F` to sit) with a softer mix of the music. The crowd grows with story progress (7 → 29 → 45). |
| **Zigzag Threads** | Orange | Step onto the podium (`E`) to try on and buy **eleven outfits** (including skirts and dresses that swing as Skye skates, sits, and dances). Putting on a different outfit sheds one wanted star (45 s cooldown). |
| **Pelican Pantry 24** | Green | Gus's 24-hour corner store. `E` at the counter for Pelican Pop ($5, +15 HP), Boardwalk Hot Dog ($12, +35 HP), or Turbo Crunch Bar ($20, +60 HP). |
| **Volt & Spark Supply** | Blue | Zizi Sparks's neon blaster and firework shop. Buy all five toy-grade weapons and refill ammo (`E` at the counter). |

## More places you can walk into

| Place | Where | Ring | Inside |
| --- | --- | --- | --- |
| **Sunset Strip Diner** | Old Town, Lumina Blvd | Orange | Dot serves meals and milkshakes ($2 Bottomless Coffee to $24 Blue Plate full heal). `E` at the jukebox picks a song; `F` sits at the counter or in a booth. |
| **Seahorse Arcade** | Old Town, Cinema lobby | Yellow | Eight original cabinets, pinball, air hockey, and playable **Skate Surge** ($1 a go on the back cabinet; dodge traffic and grab stars, best score saved). |
| **Fade & Fringe** | Old Town, Back Ave 1 | Coral | Dolly's barber & salon with a real spinning barber pole. Change hairstyle, colour, facial hair, and backwards cap (`E` at the vanity; `F` sits). |
| **The Blue Pelican Lounge** | Old Town, under Tidewater Records | Blue | Birdie's jazz and country bar ($3–$9 drinks, `F` to sit). Plays recorded tracks from `assets/music/` when present (or synthesised jazz combo); `E` at the jukebox or stage skips tracks. |
| **Back Avenue 2 venues** | Old Town, Back Ave 2 | Coloured | West corner shop (snacks), central diner (meals), and east roller rink (Skate Surge cabinet, $1) with independent street exits. |
| **Moonlite Motor Inn, Room 7** | Solano Key, by Sunbowl | Pink | Hazel's safehouse. `E` by the bed to sleep till morning (8:00), nap till golden hour (18:30), sleep till night (22:00 with Act II Night Owl perk), or **Just save**. |
| **Seafoam Galleria** | Solano Key, Halcyon Ave | Teal | Skylit atrium with a wishing fountain (`E`, $1; every 5th wish earns a free pretzel from **Kiki's Knots**), five ground shopfronts, and an escalator (`E`) up to **Velvet Rope Couture**. |
| **Velvet Rope Couture** | Galleria upper level | — | Coraline's formal-wear boutique run by Laurent (`E` at the podium): seven luxury suits and gowns ($480–$900), kept in your wardrobe for good. |
| **Seaglass Marine** | Solano Key, Starboard Marina | Teal | Marisol's boat showroom. Browse listings, take free 75-second **Test Rides**, and buy five boats and jet skis (`E` at the desk). |
| **Starboard Bait & Tackle** | Solano Key, Starboard Marina | Green | Cap'n Rudy sells the **Buoy-O Snorkel Vest** ($90, +75% underwater breath), Saltwater Taffy ($4, +12 HP), and runs **Tackle Trivia** ($10 per right answer). |
| **The Solstice Spire** | Solano Key, Stadium Way | Amber | Marble-and-brass tower lobby with **Leo** at the concierge desk (`E`) and the middle lift (`E`) up to the 33rd-floor **Solstice Terrace** ([Districts](districts.md#the-solstice-terrace)). |

Every interior has bespoke painted signage, faux mirror reflections, rugs, fans, baked light pools, and animated details (`src/game/dress.js`, `src/game/redress.js`). Indoors, the third-person camera orbits Skye and pulls in cleanly against walls and furniture (`src/game/roomcam.js`), and first-person (`V`) works indoors too.

## Dancing at Club Prism

Step onto the dance floor at Club Prism and press `F` (touch: **Dance**) to lock into the beat (`src/game/activity.js`, `src/actors/moves.js`):

- **Eight moves:** `1` Step-Touch, `2` Shoulder Bounce, `3` Neon Wave, `4` Turntable Spin, `5` Boardwalk Glide, `6` Sky Point, `7` Low Tide, `8` Circuit Bot (`←`/`→` step moves, `↑`/`↓` repeat; on touch, a radial ring of 8 move buttons surrounds **Stop**).
- **Rhythm & combos:** Hit a move on the beat (`PERFECT` within ~60 ms, `GOOD` within ~125 ms) to chain combos and fill the **Vibe** meter. Repeating the same move earns less (`MIX IT UP`). Every 4 hits makes nearby dancers cheer and copy you; every 8 in a row earns a cash tip.
- Press `F` again or move with `W A S D` to stop dancing.

## Eating, drinking & sitting down

- **Eating and drinking** (`src/game/eat.js`): Every snack, meal, and drink from shops, bars, cafés, street vending machines (11 Coolwave & Snaxx 24 machines, `F`), Sugar Tide, and the Coconut Shack plays a 2-second animation with a custom low-poly prop in Skye's hand (soda cans, hot dogs, pancakes, burgers & fries, milkshakes, pretzels, cocktails with paper umbrellas, coconuts). Below 100 health it heals; at full health it grants a 40-second **REFRESHED** buff (~8% faster skating/walking and lower swim stamina drain).
- **Sitting down** (`F`, touch: **Sit**): Sit on street benches, promenade/pier edges, seawall coping, café chairs, beach loungers, towels, volleyball bleachers, fire-pit logs, bar stools, Club Prism lounge booths, sofas, and even directly on the beach sand when standing still. Press `F`, `E`, or move to stand up.

## Hairstyles & Fade & Fringe

Visit Dolly at **Fade & Fringe** on Back Avenue 1 (`src/game/salon.js`, `src/actors/blocky.js`) to customise Skye's look while the camera orbits her head and shoulders:

- **23 hairstyles** ($20–$80): buzz cut, crew cut, side part, slicked back, pompadour, mullet, curly top, afro, flat-top, long straight, big perm, high ponytail, side ponytail, bob, pixie cut, box braids, top bun, space buns, mohawk, shaved sides, clean shave, classic recede, and Skye's courier shag.
- **13 colours** ($35–$55), including three 1980s neon dyes (hot pink, lagoon teal, ultra purple).
- **Facial hair** ($10–$20): stubble, moustache, goatee, or full beard.
- **Backwards cap** (free toggle): wearing the cap tucks the crown of the cut underneath while ponytails, braids, and sides remain visible.
- Changes save with your profile, and a fresh cut sheds one wanted star (45 s cooldown).

## Homes of your own

Four homes are for sale through two estate agencies—**Coral Keys Realty** (peach ring, Lumina Boulevard, Brenda Shore) and **Skyline Estates** (ice-blue ring, Stadium Way, Vaughn Castellane). Both list all four properties with painted preview photos, a 10-second camera **View** tour (`X` skips), and instant **Buy** (`src/game/homes.js`, `src/game/homerooms.js`, `src/game/penthouse.js`).

| Home | Location | Tier | Price | Shower / soak buff |
| --- | --- | --- | --- | --- |
| **Seafront Studio 2B** | Old Town, Lumina Blvd | Starter | $1,800 | `REFRESHED` 30 s |
| **The Driftwood Dory** | Solano Key, Starboard Marina houseboat | Character | $9,500 | `REFRESHED` 60 s |
| **Villa Paloma** | Old Town, Back Ave 1 | Comfort | $14,500 | `REFRESHED` 60 s |
| **The Skyline Penthouse** | Solano Key, Glasswater Floor 27 | Luxury | $45,000 | `REFRESHED` 90 s & +15 HP |

*(Act II perks discount the penthouse by 20% and the houseboat and villa by 15%.)*

### What you can do at home

- **Real coastal views:** The studio balcony, houseboat portholes/deck, and penthouse floor-to-ceiling glass render the live town, weather, sunset, and bay fireworks right outside (`src/app/renderer.js`); Villa Paloma's open courtyard shows the real sky.
- **Sleep & manual save:** Wake at 8:00, 18:30, or 22:00 (+25 HP and manual save), or **Just save** (not while wanted). Continuing a game saved inside your own home wakes you right back inside.
- **TV, radio & wardrobe:** Watch up to six live-painted TV channels (*Coastal Weather*, *Sunrise Stretch*, *Captain Crab*, *Boardwalk Buddies*, *Neon Video Hour*, *Test Card*); play any of the game's themes on your radio or record player; change owned outfits at the wardrobe.
- **Signature home features:**
  - **Studio:** Narrow boulevard balcony facing the beach and Starlight Wheel.
  - **Houseboat:** Gently rocks on the water; fish off the stern rail (`E` to cast and reel in on the green zone for cash).
  - **Villa Paloma:** Swim in the courtyard pool, play **Tide Rider** free on the den console, soak in the clawfoot tub, and park a saved car in your garage bay.
  - **Skyline Penthouse:** Duplex layout with a sunken lounge, roll-down ceiling projector screen, playable grand piano (`E`), linear gas fireplace (`E`), automatic linen blinds (`E`), chef's kitchen island where Skye cooks four dishes (`E`), espresso bar, cocktail bar, floating oak stairs to the mezzanine spa bath, study, gym corner, hot-tub terrace, and a private street parking bay.
- **Safehouse & resident bays:** Entering a home with heat (when no patrol car is within ~45 m) clears a star every five seconds. Leaving any car in the Villa or Penthouse `RESIDENT` bay saves its type and colour across reloads.

## Rooftops

Every flat roof, helipad, and dock container top across the coast is solid (`src/world/surfaces.js`, `src/game/rooftops.js`). Land the helicopter on any roof (except the Solstice Terrace) and step out (`E`) to explore rooftop clutter. Watch the edge—tall drops hurt or knock you out—and use the lit stair hut door (`F`, touch: **Stairs down**) to return to the street below.

---

## Related guides

- [Districts & landmarks](districts.md)
- [Story, jobs & patrol](story-and-jobs.md)
- [Controls, settings, saves & languages](settings-and-languages.md)
