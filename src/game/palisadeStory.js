// NEON COAST — PALISADE HEIGHTS: story data, cast, landmarks, counter lines and perks.
// Follows src/game/story2.js and src/game/story.js shapes exactly so T-027 can wire it with minimal glue.
// Not yet imported by the game; T-027 merges CAST_PALISADE, PALISADE_LANDMARKS, PALISADE_FOLLOW_PATHS,
// PALISADE_JOBS, PALISADE_PERKS, PALISADE_OUTFITS, PALISADE_BARKS, PALISADE_COUNTER_LINES and PALISADE_BARK_AFTER.
//
// Synopsis. Picks up right after Act II's Sunbowl finale (sunbowl_encore). With the Lumina East Viaduct open east
// of Lumina Boulevard, DJ Kilowatt sends Skye up the switchbacks of Palisade Heights to deliver his Sunbowl remix
// to DJ Roxy at Wave 86 FM's cliffside observatory. Marty Glitz tries to hijack Roxy's sunset frequency with a
// pirate repeater van parked by Cascada Cliffside Villas; Skye snaps the scoop and tails his van to South Cove
// Jetty so Roxy can expose him live on air. Next, Starlite Drive-In projectionist Milo loses Reel 2 of Neon Drifter
// down the cliff road into the cove; Skye chases the floating canister on a jet ski under the viaduct boat arch and
// picks up a quartz cinema bulb from Zizi. Then director Vex Navarro and BEEP-86 fly into the summit helipad to
// shoot a sunset bumper with retired stunt driver Carmen Crest, putting Skye behind the rotors and on Carmen's stunt
// scooter down every hairpin. Finally, Old Town and the headland unite for the Starlite Drive-In and Wave 86 FM
// simulcast premiere, complete with Dee's Starlite Fizz and a night-time poster shot from the observatory balcony.
//
// New cast (CAST2 shape)
//   ROXY    DJ Roxy, host of Wave 86 FM at the Palisade Observatory: silver-rimmed neon visor, oversized studio
//           headphones, coral bomber jacket, brass hoops. Velvety radio voice, fierce defender of clean FM airwaves,
//           friendly rival of DJ Kilowatt.
//   MILO    Milo, projectionist and snack-kiosk romantic at the Starlite Drive-In: striped bowling shirt, round
//           horn-rim glasses, film splicer on his belt. Encyclopaedic about 80s B-movies; treats every 35mm reel
//           like crown jewels.
//   CARMEN  Carmen Crest, retired 1970s stunt driver living at Cascada Cliffside Villas: silver aviator shades,
//           white driving gloves, coral silk scarf. Dry wit; clocks every car and scooter climbing the switchbacks.
//
// New place keys (for T-027 to register as givers / counters alongside existing places):
//   'drivein'      Starlite Drive-In Kiosk (Milo)
//   'observatory'  Wave 86 FM Observatory (DJ Roxy)
//
// Coordinate note:
//   Fixed from docs/collab/briefs/PALISADE.md:
//     - Lumina East Viaduct: x +300..+460, z 44..62 (centreline z = 53, 6.5 m boat arch around x = 380)
//     - South Cove Jetty: (+540, +170)
//     - Observatory Summit Helipad: (+735, -15)
//     - District headland footprint: x +460..+820, z -150..+170, three tiers y 0 / 14 / 28-32 m.
//   Landmarks marked `provisional: true` (Drive-In, Observatory, switchback hairpins, Cascada Villas, cove buoys)
//   use sensible points inside the brief's bounds and should be snapped to T-024's final layout when wired.

export const CAST_PALISADE = {
  ROXY: { name: 'DJ ROXY', color: '#ff6ae0', voice: 1.12 },
  MILO: { name: 'MILO', color: '#78e6ff', voice: 0.92 },
  CARMEN: { name: 'CARMEN CREST', color: '#ffd466', voice: 0.88 },
};

// Every Palisade Heights place referenced by a job step, in story2.js LANDMARKS shape.
// `s`: 'foot' | 'roof' | 'air' | 'water'. Entries with `provisional: true` await T-024's exact terrain coordinates.
export const PALISADE_LANDMARKS = {
  // Lumina East Viaduct (brief: x +300..+460, z 44..62)
  'LUMINA VIADUCT WEST': { at: [315, 53], y: 0, s: 'foot' },
  'LUMINA VIADUCT ARCH': { at: [380, 53], y: 6.5, s: 'foot' },
  'VIADUCT BOAT ARCH': { at: [380, 53], s: 'water' },
  'VIADUCT SKY ARCH': { at: [380, 53], y: 34, s: 'air' },
  // Switchbacks and overlooks (provisional inside x +460..+820, z -150..+170)
  'PALISADE LOWER HAIRPIN': { at: [495, 53], y: 7, s: 'foot', provisional: true },
  'PALISADE UPPER HAIRPIN': { at: [650, -5], y: 22, s: 'foot', provisional: true },
  'PALISADE TERRACE OVERLOOK': { at: [625, 92], y: 14, s: 'foot', provisional: true },
  // Starlite Drive-In (mid-terrace y = 14 m, provisional)
  'STARLITE DRIVE-IN SCREEN': { at: [580, 40], y: 20, s: 'foot', provisional: true },
  'STARLITE DRIVE-IN APRON': { at: [580, 62], y: 14, s: 'foot', provisional: true },
  'STARLITE DRIVE-IN KIOSK': { at: [580, 78], y: 14, s: 'foot', provisional: true },
  // Wave 86 FM Observatory & Summit Helipad (summit y = 30 m; helipad fixed at +735, -15)
  'WAVE 86 OBSERVATORY': { at: [710, -40], y: 30, s: 'foot', provisional: true },
  'OBSERVATORY BALCONY': { at: [696, -34], y: 30, s: 'foot', provisional: true },
  'OBSERVATORY HELIPAD': { at: [735, -15], y: 30, s: 'roof' },
  'OBSERVATORY HELIPAD (AIR)': { at: [735, -15], y: 36, s: 'air' },
  'SUMMIT SKY MARK': { at: [755, -75], y: 52, s: 'air', provisional: true },
  // Cascada Cliffside Villas (south bluff, provisional)
  'CASCADA VILLA OVERLOOK': { at: [660, 118], y: 22, s: 'foot', provisional: true },
  'CASCADA VILLA SOL': { at: [690, 128], y: 22, s: 'foot', provisional: true },
  'PIRATE REPEATER DISH': { at: [648, 134], y: 25, s: 'foot', provisional: true },
  'VILLA CLIFF AIR': { at: [670, 138], y: 46, s: 'air', provisional: true },
  // South Cove Jetty (fixed at +540, +170) and open cove / channel waters
  'SOUTH COVE JETTY': { at: [540, 170], y: 0, s: 'foot' },
  'SOUTH COVE JETTY WATER': { at: [540, 186], s: 'water' },
  'PALISADE COVE BUOY': { at: [440, 165], s: 'water', provisional: true },
  'STARLIGHT CHANNEL MARKER': { at: [380, 118], s: 'water', provisional: true },
  'CHANNEL RETURN BUOY': { at: [435, 115], s: 'water', provisional: true },
};

// Follow path for Job 1 (story2.js FOLLOW_PATHS shape; provisional spline until T-024's switchbacks land)
export const PALISADE_FOLLOW_PATHS = {
  "GLITZ'S SIGNAL VAN": {
    pts: [[648, 134], [625, 92], [580, 62], [495, 53], [490, 120], [540, 162]],
    speed: 11.5,
    color: '#7a3fd0',
    type: 'van',
    provisional: true,
  },
};

// ============================================================================
// PALISADE HEIGHTS CAPER JOBS (4 chained jobs, SIDE_JOBS / ACT2_JOBS shape)
// Opens after Act II's Sunbowl finale (`after: 'sunbowl_encore'`).
// Uses only existing story2.js step kinds (route, photo, follow, drop, boat_route, buy, mount, wait_until, visit).
// ============================================================================

export const PALISADE_JOBS = [
  // --- Job 1: Dead Air on the Cliff
  {
    id: 'palisade_signal', title: 'DEAD AIR ON THE CLIFF', giver: 'club', reward: 1000, after: 'sunbowl_encore',
    blurb: "Run Kilowatt's Sunbowl remix across the viaduct and unmask a cliffside signal hijacker.",
    perk: 'Unlocked: Wave 86 FM Sunset Preset', perkId: 'wave86_sunset',
    intro: [
      ['KILO', 'Skye! Lumina East Viaduct just dropped its cones—Palisade Heights is open!', 'cu', 'wave'],
      ['SKYE', 'Thirty meters of cliffside neon? My skates are already itchy.', 'ots', 'nod'],
      ['KILO', 'DJ Roxy at Wave 86 FM wants my live Sunbowl remix before golden hour.', 'two', 'point'],
      ['KILO', 'Tell her my fades beat hers by half a bar. Take the viaduct and climb!', 'cu', 'talk'],
      ['SKYE', 'One hot tape, one tall cliff. Tell the booth I will be right back.', 'ots', 'wave'],
    ],
    steps: [
      {
        type: 'route',
        points: ['LUMINA VIADUCT WEST', 'LUMINA VIADUCT ARCH', 'PALISADE LOWER HAIRPIN', 'PALISADE UPPER HAIRPIN', 'WAVE 86 OBSERVATORY'],
        text: 'Cross the Lumina East Viaduct and climb the switchbacks to Wave 86 Observatory',
        time: 95, bonus: 12, checkpoint: true,
        talk: [
          ['ROXY', 'Skye on eight wheels! Welcome to thirty meters above the surf, superstar.', 'wide', 'wave'],
          ['SKYE', 'Special delivery from Kilowatt. He says his fades are sharper than yours.', 'ots', 'shrug'],
          ['ROXY', 'Ha! Tell Kilo—wait. Hear that static? Someone is stepping on my frequency!', 'cu', 'think'],
          ['ROXY', 'A pirate repeater down by Cascada Villas is looping "Glitz FM" over my show!', 'two', 'point'],
          ['SKYE', 'Purple blazer, terrible taste in call signs? I will snap proof right now.', 'ots', 'nod'],
        ],
      },
      {
        type: 'photo', at: 'CASCADA VILLA OVERLOOK', target: 'PIRATE REPEATER DISH', dist: 85,
        text: 'Photograph the pirate repeater dish parked by Cascada Cliffside Villas', checkpoint: true,
        talk: [
          ['CARMEN', 'Nice shutter speed, kid. Carmen Crest—I live two pools down.', 'two', 'wave'],
          ['SKYE', 'Did you see who bolted a silver soup dish onto that purple van?', 'ots', 'talk'],
          ['CARMEN', 'Flashy fellow in mirrored shades. Your flash spooked his driver right off!', 'cu', 'point'],
          ['CARMEN', 'Van is rolling down the cliff road now. Keep back and see where he docks.', 'wide', 'nod'],
        ],
      },
      {
        type: 'follow', target: "GLITZ'S SIGNAL VAN", to: 'SOUTH COVE JETTY', gap: [10, 80],
        text: "Tail Marty's pirate broadcast van down the headland to South Cove Jetty", checkpoint: true,
        talk: [
          ['SKYE', 'Roxy, he parked at South Cove Jetty and waved a signal lamp at a buoy!', 'cu', 'point'],
          ['ROXY', 'A floating relay in the cove? Classic Marty. Hurry back to the rotunda!', 'wide', 'talk'],
          ['ROXY', 'I am airing your photo scoop live before he can re-tune his wok!', 'cu', 'wave'],
        ],
      },
      {
        type: 'drop', at: 'WAVE 86 OBSERVATORY',
        text: 'Report back to DJ Roxy at the Wave 86 FM Observatory',
        talk: [
          ['ROXY', 'Breaking coast news: "Glitz FM" just folded—broadcasting from a kitchen pan!', 'wide', 'wave'],
          ['SKYE', 'Clean signal, zero purple static. How does Kilo sound at thirty meters?', 'ots', 'nod'],
          ['ROXY', 'Like sunset gold. I tuned a cruiser preset in your name on my deck.', 'cu', 'point'],
          ['ROXY', 'Oh—swing by the Starlite Drive-In. Milo says his feature reel ran away!', 'two', 'think'],
        ],
      },
    ],
    passed: 'FREQUENCY CLEAR AT 30 METERS',
  },

  // --- Job 2: Reel Runaway
  {
    id: 'reel_runaway', title: 'REEL RUNAWAY', giver: 'drivein', reward: 1100, after: 'palisade_signal',
    blurb: "Chase Milo's runaway 35mm movie reel through the cove and save opening night.",
    perk: 'Free Popcorn & Slush at the Starlite Drive-In', perkId: 'drivein_snacks',
    intro: [
      ['MILO', 'Skye! Crisis at twenty-four frames a second! Reel Two of Neon Drifter is gone!', 'cu', 'shrug'],
      ['SKYE', 'Gone like borrowed, or gone like rolling downhill at forty miles an hour?', 'ots', 'talk'],
      ['MILO', 'The second one! It slipped off the villa wall, hopped the stairs, and hit the sea!', 'two', 'point'],
      ['MILO', 'Carmen has my waterproof case at Villa Sol, and there is a water scooter by the jetty.', 'cu', 'think'],
      ['SKYE', 'Dry box, water scooter, runaway car-chase reel. Say less, Milo—I am on it.', 'ots', 'wave'],
    ],
    steps: [
      {
        type: 'drop', at: 'CASCADA VILLA SOL',
        text: "Pick up Milo's waterproof film case from Carmen at Cascada Villa Sol", checkpoint: true,
        talk: [
          ['CARMEN', 'Here is Milo\'s dry-box. That tin took the lower hairpin like a pro!', 'cu', 'wave'],
          ['SKYE', 'Where did the runaway climax end up?', 'ots', 'talk'],
          ['CARMEN', 'Bobbing on a driftwood raft out toward the Lumina Viaduct boat arch.', 'two', 'point'],
          ['CARMEN', 'Marisol left a spare water scooter down at South Cove Jetty. Go fish it out!', 'cu', 'nod'],
        ],
      },
      {
        // Note for T-027: lend the jet ski off SOUTH COVE JETTY for this job rather than Starboard Marina.
        type: 'boat_route', boat: 'jetski',
        points: ['PALISADE COVE BUOY', 'STARLIGHT CHANNEL MARKER', 'VIADUCT BOAT ARCH', 'CHANNEL RETURN BUOY', 'SOUTH COVE JETTY WATER'],
        text: 'Ride the water scooter under the viaduct boat arch and snag the drifting film reel',
        time: 85, bonus: 12, checkpoint: true, ashore: 'SOUTH COVE JETTY',
        talk: [
          ['SKYE', 'Scooped it dry right under the viaduct arch! Even the cove dolphins cheered!', 'cu', 'wave'],
          ['MILO', 'You are a cinema saint—wait! My projector lamp just popped with a sad squeak!', 'wide', 'shrug'],
          ['SKYE', 'Who carries a bulb bright enough for a twenty-six-meter screen?', 'ots', 'think'],
          ['MILO', 'Only Zizi at Volt and Spark! Grab a quartz cinema bulb and fly back up!', 'cu', 'point'],
        ],
      },
      {
        type: 'buy', place: 'arms', item: 'QUARTZ CINEMA BULB', price: 40,
        text: 'Buy a Quartz Cinema Bulb from Zizi at Volt & Spark Supply', checkpoint: true,
        talk: [
          ['ZIZI', 'One quartz arc bulb! Bright enough to tan a billboard, certified theater-safe!', 'cu', 'point'],
          ['SKYE', 'Zero scorched popcorn guaranteed?', 'ots', 'shrug'],
          ['ZIZI', 'Cross my goggles! Now get it back to Milo before the intermission jingle ends!', 'two', 'wave'],
        ],
      },
      {
        type: 'drop', at: 'STARLITE DRIVE-IN KIOSK',
        text: 'Rush the film reel and quartz bulb back to Milo at the Starlite Drive-In', time: 80,
        talk: [
          ['MILO', 'Lens clear, bulb glowing, Reel Two threaded! Look at that neon chrome shine!', 'wide', 'wave'],
          ['SKYE', 'Not a drop of salt water on the chase scene. How is the buttered popcorn?', 'ots', 'nod'],
          ['MILO', 'Free for you forever—slushes too! The Starlite owes you its whole season.', 'cu', 'point'],
          ['MILO', 'Also, DJ Roxy buzzed from the observatory: Vex Navarro just booked the helipad!', 'two', 'think'],
        ],
      },
    ],
    passed: 'SAVED BEFORE THE SECOND REEL',
  },

  // --- Job 3: Hairpin Express
  {
    id: 'cliffside_rush', title: 'HAIRPIN EXPRESS', giver: 'observatory', reward: 1300, after: 'reel_runaway',
    blurb: 'Fly an aerial pass for Vex and carve the switchbacks on Carmen\'s stunt scooter.',
    perk: 'Discount: 15% off Cliffside Villa Sol', perkId: 'villasol15',
    intro: [
      ['ROXY', 'Skye, Vex Navarro and BEEP-86 just touched down on our summit helipad!', 'cu', 'wave'],
      ['SKYE', 'Let me guess: sunset lighting, slow zooms, and zero regard for schedules?', 'ots', 'shrug'],
      ['ROXY', 'All three. They are shooting a promo reel for Wave 86 and the Drive-In.', 'two', 'point'],
      ['ROXY', 'Marty told everyone he is the stunt coach, so Carmen offered her tuned scooter.', 'cu', 'nod'],
      ['SKYE', 'Chopper shot up top, hairpins down below. Watch me steal his thunder.', 'ots', 'wave'],
    ],
    steps: [
      {
        type: 'drop', at: 'OBSERVATORY HELIPAD',
        text: 'Meet Vex Navarro and BEEP-86 on the Observatory Summit Helipad', checkpoint: true,
        talk: [
          ['VEX', 'Skye! Thirty meters of white limestone and turquoise sea—it sings to my lens!', 'wide', 'wave'],
          ['BEEP', '*happy whir* I mounted my wide-angle glass! Zero lens tears today, promise!', 'cu', 'nod'],
          ['SKYE', 'Where do you want the opening sweep, Vex?', 'ots', 'talk'],
          ['VEX', 'Over the mast, past the cliff pools, across the viaduct—give me pure 1986!', 'two', 'point'],
        ],
      },
      {
        type: 'route',
        points: ['SUMMIT SKY MARK', 'VILLA CLIFF AIR', 'VIADUCT SKY ARCH', 'OBSERVATORY HELIPAD (AIR)'],
        text: "Fly a chopper from the Summit Helipad through Vex's 4 aerial camera marks",
        time: 85, bonus: 12, checkpoint: true,
        talk: [
          ['BEEP', 'Got every frame in focus! An osprey even posed right beside the radio mast!', 'cu', 'wave'],
          ['VEX', 'Magnificent! Now drop to the tarmac—Carmen has your two-wheel mark ready!', 'wide', 'point'],
          ['CARMEN', 'My stunt scooter is idling by the observatory gate, Skye. Show \'em clean lines!', 'cu', 'nod'],
        ],
      },
      {
        type: 'mount', vehicle: "CARMEN'S STUNT SCOOTER",
        text: "Hop on Carmen's tuned stunt scooter outside the Observatory (E)", checkpoint: true,
      },
      {
        type: 'route',
        points: ['PALISADE UPPER HAIRPIN', 'STARLITE DRIVE-IN APRON', 'PALISADE LOWER HAIRPIN', 'PALISADE TERRACE OVERLOOK', 'CASCADA VILLA SOL'],
        text: 'Carve the Palisade switchbacks through all 5 stunt marks to Villa Sol',
        time: 75, bonus: 10, checkpoint: true,
        talk: [
          ['CARMEN', 'Textbook apexes! Marty tried to wave a flag and dropped his clipboard in the pool!', 'wide', 'wave'],
          ['VAUGHN', 'Extraordinary free marketing for Villa Sol. Fifteen percent off the listing, Skye.', 'two', 'nod'],
          ['SKYE', 'Keep the view polished, Vaughn. When does Vex cut the promo together?', 'ots', 'talk'],
          ['CARMEN', 'Tonight! Milo and Roxy are premiering it live at the Starlite Drive-In!', 'cu', 'point'],
        ],
      },
    ],
    passed: 'OWNED EVERY HAIRPIN',
  },

  // --- Job 4: Starlite Premiere
  {
    id: 'starlite_premiere', title: 'STARLITE PREMIERE', giver: 'drivein', reward: 1600, after: 'cliffside_rush',
    blurb: 'Deliver Starlite Fizz for opening night and snap the premiere from the summit.',
    perk: 'Outfit: Starlite Premiere Jacket', perkId: 'starlite_jacket',
    intro: [
      ['MILO', 'Every speaker bay is booked from Old Town to Solano Key! Tonight is the night!', 'wide', 'wave'],
      ['ROXY', 'Wave 86 FM is wired straight into the Drive-In for a coast-wide simulcast.', 'two', 'nod'],
      ['SKYE', 'Sounds flawless. So what still needs eight wheels before showtime?', 'ots', 'shrug'],
      ['MILO', 'Dee brewed a special Starlite Fizz cooler at the Flamingo—wait for night and run it up!', 'cu', 'point'],
      ['ROXY', 'Then climb to my balcony and snap our official opening-night poster shot!', 'cu', 'wave'],
    ],
    steps: [
      {
        type: 'wait_until', state: 'NIGHT',
        text: 'Wait until nightfall for the Starlite Drive-In premiere', checkpoint: true,
      },
      {
        type: 'visit', place: 'bar',
        text: "Pick up Dee's premiere cooler of Starlite Fizz at the Velvet Flamingo", checkpoint: true,
        talk: [
          ['DEE', 'One glowing cooler of Starlite Fizz—extra cherry, zero spills on the viaduct!', 'cu', 'wave'],
          ['KILO', 'I am bringing two crates of wax up to Roxy\'s booth for the after-party.', 'two', 'nod'],
          ['SKYE', 'Wait—did DJ Kilowatt just admit DJ Roxy runs a great station?', 'ots', 'shrug'],
          ['KILO', 'Strictly off the record, Skye. Now roll—that ice is ticking!', 'cu', 'point'],
        ],
      },
      {
        type: 'route',
        points: ['LUMINA VIADUCT WEST', 'LUMINA VIADUCT ARCH', 'PALISADE LOWER HAIRPIN', 'STARLITE DRIVE-IN APRON'],
        text: 'Rush the Starlite Fizz across the viaduct and up to the Drive-In apron',
        time: 75, bonus: 10, checkpoint: true,
        talk: [
          ['MILO', 'Cold fizz on the counter and every headlamp aimed at the screen! We are rolling!', 'wide', 'wave'],
          ['ROXY', 'Simulcast is live on 86 FM! Head up to the Observatory Balcony for the poster shot!', 'cu', 'point'],
          ['SKYE', 'See you at thirty meters—save me a front-row cup of Starlite Fizz!', 'ots', 'nod'],
        ],
      },
      {
        type: 'photo', at: 'OBSERVATORY BALCONY', target: 'STARLITE DRIVE-IN SCREEN', dist: 240,
        text: 'Photograph the lit Starlite Drive-In screen from the Observatory Balcony', checkpoint: true,
        talk: [
          ['VEX', 'Look at that frame! Neon switchbacks, glowing pools, and twenty-six meters of magic!', 'wide', 'wave'],
          ['BEEP', '*happy chime* My credits are taller than a palm tree! Best summer ever!', 'cu', 'nod'],
          ['ROXY', 'Neon Coast, this sunset simulcast goes out to Skye—fastest wheels on the headland!', 'two', 'point'],
          ['KILO', 'And Mimi Zig tucked a Starlite Premiere Jacket behind her counter with your name on it.', 'cu', 'talk'],
          ['SKYE', 'Old Town, Solano Key, Palisade Heights. Best skyline in 1986.', 'ots', 'wave'],
        ],
      },
    ],
    passed: 'LIGHTS, CLICKS, PALISADE',
  },
];

// Perk descriptions (story2.js PERKS shape)
export const PALISADE_PERKS = {
  wave86_sunset: "DJ Roxy's Sunset Cruiser radio mood is unlocked at the Wave 86 FM Observatory",
  drivein_snacks: 'Popcorn, slushes and snacks at the Starlite Drive-In Kiosk are free',
  villasol15: 'Cliffside Villa Sol is 15% off at Coral Keys Realty and Skyline Estates',
  starlite_jacket: 'The Starlite Premiere jacket is yours at Zigzag Threads',
};

// Palisade outfit reward (story2.js ACT2_OUTFITS shape; merged into OUTFITS by T-027)
export const PALISADE_OUTFITS = [
  {
    id: 'starlite',
    name: 'STARLITE PREMIERE',
    note: 'Coral satin bomber with chrome piping and a gold Wave 86 crest. Opening night on the cliffs.',
    price: 460,
    jacket: '#ff6f61',
    trim: '#ffe14a',
    light: '#f6f1e7',
    bag: '#27e8ff',
    sequin: true,
    gift: 'Finish Starlite Premiere and it is yours',
  },
];

// ============================================================================
// COUNTER LINES, SHOP MENU & RADIO BUMPERS
// ============================================================================

// Baseline counter barks (story.js BARKS shape: placeKey -> [SPEAKER, [lines]])
export const PALISADE_BARKS = {
  drivein: ['MILO', [
    'Welcome to the Starlite! Clip a speaker to your window and leave the high beams off.',
    'Tonight is a double feature: Neon Drifter followed by Laser Reef. Buttered popcorn is hot.',
    'Keep one eye on the screen and one on the ospreys—they love a free kernel.',
    'Thirty-five millimeter magic under a real sky. No cable box can touch this.',
  ]],
  observatory: ['ROXY', [
    'You are tuned to Wave 86 FM—thirty meters up, broadcasting clean from Sawgrass to the surf.',
    'Mind the console faders, Skye. One bump and we accidentally play Marty\'s jingle.',
    'Best sunset desk on the coast. Grab the balcony rail when the skyline lights up.',
    'Requests are open! Anything with gated snare, chorus keys and salt air.',
  ]],
};

// Post-job counter one-liners (story2.js COUNTER_LINES_ACT2 shape)
export const PALISADE_COUNTER_LINES = {
  ROXY: [
    'Signal is crystal clear from Coral Beach to the outer buoys—zero frying-pan interference!',
    'Kilowatt keeps sending mixtapes up the viaduct. Don\'t tell him, I spin two a night.',
    'Sunset Cruiser preset is live on the console whenever you want to change the coast\'s mood.',
  ],
  MILO: [
    'Quartz bulb is humming like a dream! Even the folks on the viaduct can read the credits!',
    'Your popcorn and Starlite Slush are always on the house, Skye. Reel Two is bolted down.',
    'BEEP-86 visits the projection booth every Thursday to talk lenses. Sweetest robot in cinema.',
  ],
  CARMEN: [
    'Still admiring your line through the upper hairpin, kid. Hardly brushed a curb.',
    'Villa Sol looks sharper every sunset. If Vaughn raises the price, tell him Carmen said no.',
  ],
  KILO: [
    'Okay, fine—Roxy\'s sunset segue up on the cliff is almost as smooth as mine.',
    'Co-hosting the Starlite after-party? Best gig since the Sunbowl fireworks!',
  ],
  BEEP: [
    '*happy whir* Milo let me thread the trailer reel! My lens was practically sparkling!',
    'The osprey on the Wave 86 mast is my new favorite co-star. Very punctual!',
  ],
  VEX: [
    'Palisade Heights at dusk! Limestone, neon, rotor wash—cinema has peaked in 1986!',
  ],
  GLITZ: [
    'For the record, "Glitz FM" was a limited-edition conceptual art broadcast!',
    'And I did NOT drop my clipboard in Carmen\'s pool—I was testing its buoyancy!',
  ],
};

// Job id after which each speaker's Palisade lines join their pool (story2.js BARK_AFTER shape)
export const PALISADE_BARK_AFTER = {
  ROXY: 'palisade_signal',
  MILO: 'reel_runaway',
  CARMEN: 'cliffside_rush',
  KILO: 'starlite_premiere',
  BEEP: 'starlite_premiere',
  VEX: 'starlite_premiere',
  GLITZ: 'cliffside_rush',
};

// Starlite Drive-In Kiosk snack menu (story.js PIER_MENU / KIOSK_MENU shape)
export const DRIVE_IN_MENU = [
  { id: 'popcorn', name: 'BUTTERED POPCORN', note: 'Striped tub, real salt, warm from Milo\'s popper. +18 health', price: 4, heal: 18 },
  { id: 'slush', name: 'STARLITE SLUSH', note: 'Electric cyan and sunset pink, brain-freeze guaranteed. +14 health', price: 4, heal: 14 },
  { id: 'nachos', name: 'CLIFFSIDE NACHOS', note: 'Crisp chips under a neon-orange cheese cascade. +28 health', price: 7, heal: 28 },
  { id: 'sfizz', name: 'STARLITE FIZZ', note: 'Dee\'s premiere cherry-lime blend over crushed ice. +20 health', price: 5, heal: 20 },
];

// Wave 86 FM on-air station liners (for DJ Roxy's observatory radio switcher / toasts)
export const WAVE86_RADIO_LINES = [
  'WAVE 86 FM: You\'re riding high with DJ Roxy—thirty meters above the Neon Coast surf.',
  'WAVE 86 FM: Viaduct traffic is breezy, cove dolphins are active, and sunset is right on cue.',
  'WAVE 86 FM: Double feature starts at dusk at the Starlite Drive-In—save a speaker bay for Skye.',
  'WAVE 86 FM: Turning up the sunset cruiser mix from Cascada Villas to Solano Key.',
];
