# Neon Coast: brief for a new story script

Paste this whole file to the writer (Gemini). Their output goes back into `src/game/story.js`, so the format at the end matters.

## 1. What already exists

- **Setting:** summer 1986. Neon Coast is a pastel art-deco beach town on a sandbar (the *old town*, along Lumina Boulevard, Coral Beach and Driftwood Pier). Over the Halcyon Causeway lies **Solano Key**, a newer, Manhattan-like district: glass towers in Glasswater, the Sunbowl stadium, Starboard Marina, Tradewind Docks.
- **The player:** **Skye**, a roller-skating courier with a smart answer for everything and a soft spot for robots with feelings. She delivers favours.
- **The current story** (4 jobs, already in the game; read `STORY.md` for the full lines):
  1. *Fizz Run:* deliver a crate for Dee.
  2. *Paper Trail:* flyer the town for Marty Glitz.
  3. *Cold Feet:* steal Marty's pre-filled Dance-Off scorecards from Gus's freezer.
  4. *Last Dance:* win the Dance-Off at Club Prism.

  Dee keeps her bar, the Velvet Flamingo. The new script should **continue after this** (a second act), not replace it.

### Cast (speaker keys)

| Key | Name | Where | Character |
| --- | --- | --- | --- |
| SKYE | Skye | everywhere | the player |
| DEE | Dee Marlowe | Velvet Flamingo | bar owner, ex roller-disco champ, good with people, bad at business |
| GLITZ | Marty Glitz | Club Prism | promoter, purple suit, mirrored shades, "very organised" |
| GUS | Gus Pibble | Pelican Pantry 24 | jumpy night clerk, owns a Comet sport bike |
| KILO | DJ Kilowatt | Club Prism | DJ, hates Marty since the smoke machine incident |
| MIMI | Mimi Zig | Zigzag Threads | sells jackets, opinions about your shorts |
| ZIZI | Zizi Sparks | Volt & Spark Supply | pyrotechnician, "certified toy-grade" blasters |
| DOT | Dot | Sunset Strip Diner | waitress |
| TOKEN | Token | Seahorse Arcade | runs the arcade |
| HAZEL | Hazel | Moonlite Motor Inn | motel owner, lilac perm |
| KIKI | Kiki | Seafoam Galleria | pretzel cart |
| RUDY | Cap'n Rudy | Starboard Bait & Tackle | old sea captain, trivia |
| MARISOL | Marisol | Seaglass Marine | boat dealer |
| BIRDIE | Birdie | Blue Pelican Lounge | jazz/country bar owner, cowboy hat |
| LEO | Leo | Solstice Spire lobby | concierge |
| JUNE | June | Afterglow Bar, Solstice Terrace | rooftop bartender |
| DOLLY | Dolly | Fade & Fringe | hairstylist |
| BRENDA | Brenda Shore | Coral Keys Realty | estate agent, calls everyone sugar |
| VAUGHN | Vaughn Castellane | Skyline Estates | estate agent, sells "views with walls" |
| OFFICER | Officer Duarte | patrol car loudspeaker | friendly Coast Patrol officer |
| DISPATCH | Patrol Dispatch | radio | |

New characters are welcome. Give each one a key, a name, a one-line look and personality, and where they live.

### Places (place keys, usable in `visit` steps)

- **Old town:**
  - `bar` Velvet Flamingo · `club` Club Prism · `wear` Zigzag Threads · `mart` Pelican Pantry 24 · `arms` Volt & Spark Supply
  - `diner` Sunset Strip Diner · `arcade` Seahorse Arcade · `lounge` Blue Pelican Lounge · `barber` Fade & Fringe
  - `realty` Coral Keys Realty · homes `studio` and `villa`
- **Solano Key:**
  - `motel` Moonlite Motor Inn · `mall` Seafoam Galleria (Velvet Rope Couture boutique upstairs) · `bait` Starboard Bait & Tackle
  - `boats` Seaglass Marine · `spire` Solstice Spire (lift to the rooftop terrace at 113 m) · `estates` Skyline Estates
  - homes `penthouse` and `houseboat`
- **Outdoor landmarks** (use as `drop`/`route` targets by name; coordinates get filled in when the script is built into the game):
  - old town: Driftwood Pier and its kiosk · Coral Beach (volleyball court, kiosk, fire pit, lifeguard huts) · Starlight Pier (Ferris wheel, carousel, booths) · Marmalade the alley cat's windowsill
  - in between: the Halcyon Causeway
  - Solano Key: the Sunbowl stadium · Glasswater Tower helipad · Starboard Marina · Tradewind Docks · rooftops with stunt jumps

### What the player can do (missions can use any of it)

- **Getting around:** skate, run, swim (and dive with the snorkel vest), drive 15 vehicle types (sedan, convertible, muscle car, taxi, bus, ice-cream truck, scooter, motorbike…), fly a helicopter, drive boats (jet ski, runabout, sport yacht, motor yacht).
- **Places and pastimes:** ride the Ferris wheel, dance at Club Prism (a rhythm minigame), play Skate Surge at the arcade, fish from the houseboat.
- **Shopping and homes:** buy and try on clothes, get a haircut, eat and drink, buy homes, sleep and save.
- **The town itself:** day/night, rain, storms, rainbows, fireworks over the bay every third night.
- **Trouble:** wanted levels with patrol cars, a helicopter and a tank. The "neon blasters" are toy-grade: they only zap cars and props, never people.

## 2. What we want

A **second act**: 6–8 new jobs that use the bigger city (Solano Key, the sea, the rooftops, the pier, the homes), plus 4–6 short **side stories** (2–3 jobs each) for venue residents (e.g. Cap'n Rudy, Birdie, Hazel, Dolly, Zizi, Marisol, Leo and June) and new **counter one-liners** for residents.

Ideas the writer may use or ignore:
- Marty Glitz's comeback on Solano Key.
- A boat race in the bay.
- A rooftop chase.
- A film crew shooting a music video at the Sunbowl.
- A heist of the Dance-Off trophy.
- A storm night.
- Something only the alley cat knows.

## 3. Rules (must follow)

- **Original only:**
  - No real people, brands, songs, films or games.
  - Never use the words *Vice City, GTA, Grand Theft Auto, Rockstar, WASTED, BUSTED*.
  - Don't copy characters or lines from any existing game.
- **Tone:** warm, funny, 80s neon caper. Light peril, no gore, no real crime against people.
  - Pedestrians are never hurt: blasters only hit cars and props, and police only chase.
  - Skye wins by wit, speed and friends.
- **Lines:**
  - Short: under about 90 characters, 4–8 lines per scene, rarely more than 10.
  - Every scene ends on a clear objective.
- **Jobs:**
  - Each job is 2–5 steps.
  - Each one needs a reward ($300–$2,000; the player starts rich, so rewards can also be outfits, a free haircut, a boat skin, a home discount, an unlocked place) and a short PASS CARD line in capitals.

## 4. Output format (exactly this, so it can be pasted into `src/game/story.js`)

A **line** is `[SPEAKER, 'text', shot, act]`:
- `shot` is one of `'ots'` (over the shoulder, the default), `'cu'` (close-up), `'two'` (two-shot) or `'wide'`.
- `act` is one of `'talk'` (the default), `'point'`, `'shrug'`, `'nod'`, `'wave'` or `'think'`.

A **job**:

```js
{
  id: 'tide_turn', title: 'TIDE TURN', giver: 'bait', blurb: 'One line for the job list.', reward: 800,
  intro: [ ['RUDY', 'Line…', 'cu', 'point'], ['SKYE', 'Line…'] ],
  steps: [
    { type: 'visit', place: 'boats', text: 'Objective shown under the minimap', talk: [ /* lines */ ], checkpoint: true },
    { type: 'drop', at: 'TRADEWIND DOCKS, CRANE 3', text: '…', time: 60 },
    { type: 'route', points: ['MARINA MOUTH', 'BUOY LINE', 'SUNBOWL QUAY'], text: '…', time: 40, bonus: 12 },
  ],
  passed: 'THE TIDE IS ON OUR SIDE',
}
```

Step types the game already has:
- **visit:** walk into a place.
- **drop:** reach a spot, optionally timed.
- **route:** hit rings in order, each adding bonus seconds.
- **mount:** get on a given bike.
- **tiles:** skate over lit dance-floor tiles.
- **dance:** a dance-off against a rival meter.

**New step types** are fine if the writer describes them in one line each. For example:
- `boat_route` (rings on water)
- `wheel` (ride the Ferris wheel)
- `follow` (tail a car without being seen)
- `photo` (frame a shot)
- `wait_until` (a time of day or the fireworks)
- `buy` (purchase something)

We'll build them.

At the top, add a cast table for any new characters, and a one-paragraph synopsis of the act.
