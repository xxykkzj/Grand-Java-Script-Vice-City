// ============================================================================
// ACT II — CHROME & THUNDER (7 Main Jobs)
// ============================================================================

export const ACT2_JOBS = [
  {
    id: 'cat_burglar',
    title: 'WHISKER WITNESS',
    giver: 'bar',
    blurb: 'Dee\'s Dance-Off trophy vanished. Bribe the only witness on the block.',
    reward: 500,
    perk: 'Unlocked: Marmalade Alley Rooftop Shortcut',
    intro: [
      ['DEE', 'Skye, look behind the taps. My Golden Roller Trophy is gone!', 'cu', 'point'],
      ['SKYE', 'Tell me you didn\'t lend it to Gus as a paperweight.', 'ots', 'shrug'],
      ['DEE', 'Locked up at midnight. Only Marmalade saw who popped the latch.', 'two', 'think'],
      ['SKYE', 'Great. A witness who only testifies for canned fish.', 'ots', 'nod'],
      ['DEE', 'Hit Pelican Pantry for sardines, then check Marmalade\'s sill.', 'cu', 'point'],
    ],
    steps: [
      {
        type: 'visit',
        place: 'mart',
        text: 'Pick up deluxe sardines from Gus at Pelican Pantry 24',
        checkpoint: true,
        talk: [
          ['GUS', 'Before you ask, I didn\'t touch the trophy! My alibi is solid!', 'cu', 'wave'],
          ['SKYE', 'Relax, Gus. I just need your stinkiest tin of sardines.', 'ots', 'talk'],
          ['GUS', 'Whoa—also, a silver van tore past here toward Halcyon Causeway.', 'two', 'point'],
          ['GUS', 'Guy inside had a purple cufflink shining like a disco ball.', 'cu', 'think'],
          ['SKYE', 'Classic Marty. Toss the tin—I\'ve got a cat to interview.', 'ots', 'nod'],
        ],
      },
      {
        type: 'drop',
        at: 'MARMALADE\'S WINDOWSILL',
        text: 'Bring the sardines to Marmalade on the alley windowsill',
        checkpoint: true,
        talk: [
          ['MARMALADE', 'Mrrp. (Slow blink. Sniffs tin. Approves.)', 'cu', 'nod'],
          ['SKYE', 'Trade you lunch for clues, boss. What did purple-suit drop?', 'two', 'talk'],
          ['MARMALADE', 'Prrr-t! (Paws a shiny studio call sheet off the ledge.)', 'cu', 'point'],
          ['SKYE', '"Sunbowl Shoot — Exec Producer M. Glitz. Report to Solstice Spire."', 'ots', 'think'],
          ['SKYE', 'Bridge time. Let\'s see what Marty\'s cooking on Solano Key.', 'wide', 'point'],
        ],
      },
      {
        type: 'route',
        points: ['HALCYON CAUSEWAY ARCH', 'CAUSEWAY MIDSPAN', 'SOLANO TOLL GATE', 'SOLSTICE SPIRE FORECOURT'],
        text: 'Skate or drive across Halcyon Causeway to Solstice Spire',
        time: 75,
        bonus: 10,
      },
    ],
    passed: 'FOLLOW THE PURPLE THREAD',
  },

  {
    id: 'tin_heart',
    title: 'CAMERA SHY',
    giver: 'spire',
    blurb: 'Rescue Marty\'s discarded studio camera-bot from Tradewind Docks.',
    reward: 700,
    perk: 'Companion: BEEP-86 parked at the Velvet Flamingo',
    intro: [
      ['LEO', 'Ah, Miss Skye. Looking for a gentleman in an aggressively purple suit?', 'cu', 'nod'],
      ['SKYE', 'Depends. Did he check in with a stolen roller-skate trophy?', 'ots', 'talk'],
      ['LEO', 'He booked the terrace with director Vex Navarro—and fired his camera-bot.', 'two', 'shrug'],
      ['LEO', 'Said the poor machine wept during rehearsal. Dumped it at Tradewind Docks.', 'cu', 'think'],
      ['SKYE', 'He threw out a robot with feelings? Watch me rescue a new best friend.', 'ots', 'point'],
    ],
    steps: [
      {
        type: 'drop',
        at: 'TRADEWIND DOCKS, CRANE 3',
        text: 'Search Tradewind Docks near Crane 3 for the discarded bot',
        checkpoint: true,
        talk: [
          ['BEEP', '*whirrr-sniff* Please don\'t scrap me. My focus motor gets nervous!', 'cu', 'shrug'],
          ['SKYE', 'Hey, easy, little lens. Nobody\'s scrapping you on my shift.', 'two', 'wave'],
          ['BEEP', 'Mr. Glitz locked the crane gate so I couldn\'t leak his backstage tape!', 'cu', 'point'],
          ['SKYE', 'Backstage tape? Oh, Marty messed up. Back up—I\'ve got a blaster.', 'ots', 'nod'],
          ['BEEP', 'Zap the three red dock latches! Careful, I\'m ticklish on channel four!', 'wide', 'point'],
        ],
      },
      {
        type: 'zap',
        at: 'TRADEWIND DOCKS, CONTAINER GATE',
        targets: ['NORTH LATCH', 'CENTER LATCH', 'SOUTH LATCH'],
        text: 'Zap the 3 magnetic gate latches with your neon blaster',
        time: 45,
        checkpoint: true,
      },
      {
        type: 'drop',
        at: 'VELVET FLAMINGO ALLEY',
        text: 'Escort BEEP-86 back to Dee\'s bar before Marty\'s crew notices',
        time: 85,
        talk: [
          ['DEE', 'Skye, why is there a tripod on rollers hiding behind my jukebox?', 'two', 'shrug'],
          ['BEEP', 'Hello! I am BEEP-86! Your neon lighting is very flattering!', 'cu', 'wave'],
          ['SKYE', 'Dee, meet our star witness. Marty stole your trophy on his tape.', 'ots', 'nod'],
          ['BEEP', 'Bad news: Mr. Glitz scrambled my reel with his Glasswater relays.', 'cu', 'think'],
          ['DEE', 'Get that tape unscrambled, Skye. I\'ll get Beepy a fresh polish.', 'two', 'point'],
        ],
      },
    ],
    passed: 'EVERY BOT DESERVES A CREW',
  },

  {
    id: 'velvet_signal',
    title: 'SKYLINE STATIC',
    giver: 'bar',
    blurb: 'Grab a signal booster at the mall and knock out Marty\'s rooftop dishes.',
    reward: 900,
    perk: 'Outfit: Broadcast Bomber Jacket',
    intro: [
      ['BEEP', '*bzzzt* My playback is all snow! Marty\'s Glasswater dishes jam me!', 'cu', 'shrug'],
      ['SKYE', 'Kilo can decode anything if we clear the airwaves first.', 'ots', 'think'],
      ['DEE', 'Word is Coraline at Seafoam Galleria seized Marty\'s spare booster.', 'two', 'point'],
      ['SKYE', 'Unpaid wardrobe tab? Sounds like vintage Glitz.', 'ots', 'nod'],
      ['DEE', 'Swing by Velvet Rope Couture, then let Kilo tune it at Club Prism.', 'cu', 'point'],
    ],
    steps: [
      {
        type: 'visit',
        place: 'mall',
        text: 'Visit Coraline at Velvet Rope Couture in Seafoam Galleria',
        checkpoint: true,
        talk: [
          ['CORALINE', 'Darling, those skates are tragic, yet somehow structurally daring.', 'cu', 'think'],
          ['SKYE', 'Flattery gets you everywhere. Got a studio booster Marty forgot to pay for?', 'ots', 'talk'],
          ['CORALINE', 'Take the ghastly box. He tried to pay me in "Sunbowl exposure."', 'two', 'shrug'],
          ['SKYE', 'You\'re a lifesaver, Coraline. I\'ll leave your velvet ropes intact.', 'ots', 'wave'],
          ['CORALINE', 'Run it to DJ Kilowatt. Tell him his bassline rattled my mannequins.', 'cu', 'point'],
        ],
      },
      {
        type: 'visit',
        place: 'club',
        text: 'Bring the booster to DJ Kilowatt at Club Prism',
        checkpoint: true,
        talk: [
          ['KILO', 'Marty\'s jamming frequencies? After the smoke-machine crime?!', 'cu', 'point'],
          ['SKYE', 'Give it a tune, Kilo. Where are his relays parked?', 'ots', 'talk'],
          ['KILO', 'Three Glasswater rooftops. Hit the stunt ramps and clip their dishes!', 'two', 'point'],
          ['KILO', 'When you hit the helipad, snap a photo of whatever he\'s building.', 'cu', 'nod'],
          ['SKYE', 'Big air and industrial espionage. My favorite Tuesday.', 'ots', 'wave'],
        ],
      },
      {
        type: 'route',
        points: ['GLASSWATER GARAGE RAMP', 'TURQUOISE ROOF DISH', 'SOLANO TOWER JUMP', 'GLASSWATER TOWER HELIPAD'],
        text: 'Hit the Glasswater rooftop jumps to knock out Marty\'s 3 relay dishes',
        time: 90,
        bonus: 12,
        checkpoint: true,
      },
      {
        type: 'photo',
        at: 'GLASSWATER TOWER HELIPAD',
        target: 'SUNBOWL GLITZWALK BANNER',
        text: 'Photograph Marty\'s secret "Glitzwalk" banner across the Sunbowl field',
        talk: [
          ['SKYE', 'Whoa. "GLITZWALK LIVE: REPLACING OLD TOWN PIER THIS FALL?!"', 'cu', 'point'],
          ['SKYE', 'Marty isn\'t just filming a video—he\'s pitching to pave Driftwood Pier!', 'wide', 'think'],
          ['SKYE', 'Wait till Dee and Kilo see this shot. Let\'s roll back to Prism.', 'ots', 'nod'],
        ],
      },
    ],
    passed: 'SIGNAL LOUD AND CLEAR',
  },

  {
    id: 'ferris_focus',
    title: 'HIGH ANGLE',
    giver: 'club',
    blurb: 'Scout Marty\'s trophy barge from the Ferris wheel and tail his car.',
    reward: 1000,
    perk: 'Free VIP Ride Pass: Starlight Pier',
    intro: [
      ['KILO', 'BEEP-86\'s tape is crystal clear! Marty hid the trophy on a sound barge!', 'cu', 'point'],
      ['BEEP', 'Inside a hollow speaker! He patted it and called himself a genius!', 'two', 'wave'],
      ['SKYE', 'Where\'s the barge anchored? I\'ll swim out right now.', 'ots', 'talk'],
      ['KILO', 'Moving between Starlight Pier and Starboard Marina under cover.', 'cu', 'think'],
      ['KILO', 'Hop the Starlight Ferris wheel for high ground, then tail Marty\'s car!', 'two', 'point'],
    ],
    steps: [
      {
        type: 'wheel',
        at: 'STARLIGHT PIER FERRIS WHEEL',
        text: 'Ride the Ferris wheel at Starlight Pier to spot the trophy barge',
        checkpoint: true,
        talk: [
          ['SKYE', 'Nice view up here. Neon bay, pastel sky—and one tacky glitter barge.', 'wide', 'think'],
          ['SKYE', 'Bingo! There\'s Marty\'s purple convertible pulling off the pier road.', 'cu', 'point'],
          ['SKYE', 'Time to drop down and play shadow all the way to the marina.', 'ots', 'nod'],
        ],
      },
      {
        type: 'follow',
        target: 'MARTY\'S CONVERTIBLE',
        to: 'STARBOARD MARINA',
        text: 'Tail Marty\'s convertible across the causeway without being spotted',
        checkpoint: true,
      },
      {
        type: 'visit',
        place: 'boats',
        text: 'Check in with Marisol at Seaglass Marine about the barge',
        talk: [
          ['MARISOL', 'Saw purple-shades barking orders at a barge crew ten minutes ago.', 'cu', 'nod'],
          ['SKYE', 'He\'s moving Dee\'s trophy to the Sunbowl before tomorrow\'s shoot.', 'ots', 'talk'],
          ['MARISOL', 'Weather radio says a squall hits tonight. Perfect cover for a snatch.', 'two', 'think'],
          ['SKYE', 'Think your fastest runabout likes choppy water?', 'ots', 'shrug'],
          ['MARISOL', 'She lives for it. Meet me on the dock when the storm rolls in.', 'cu', 'point'],
        ],
      },
    ],
    passed: 'EYES ON THE HORIZON',
  },

  {
    id: 'squall_line',
    title: 'STORM CHASER',
    giver: 'boats',
    blurb: 'Intercept Marty\'s prop barge in a storm and bring the trophy home.',
    reward: 1250,
    perk: 'Boat Skin: Neon Flash Runabout',
    intro: [
      ['MARISOL', 'Sky\'s turning bruised purple—and not the Marty kind. Ready to get wet?', 'two', 'wave'],
      ['SKYE', 'Born waterproof. How fast is that glitter barge moving?', 'ots', 'talk'],
      ['MARISOL', 'Slow as a sofa, but Coast Patrol is sweeping the bay for storm runners.', 'cu', 'think'],
      ['SKYE', 'Good thing Officer Duarte loves a polite chase. I\'ll grab the trophy.', 'ots', 'nod'],
      ['MARISOL', 'Wait for the squall to break, then carve through the bay buoys!', 'wide', 'point'],
    ],
    steps: [
      {
        type: 'wait_until',
        state: 'STORM NIGHT',
        text: 'Wait at Starboard Marina for the summer squall to roll in',
        checkpoint: true,
      },
      {
        type: 'boat_route',
        points: ['MARINA MOUTH', 'CHANNEL BUOY 4', 'CORAL REEF MARKER', 'PROP BARGE STERN'],
        text: 'Race through the storm buoys to catch Marty\'s prop barge',
        time: 70,
        bonus: 10,
        checkpoint: true,
        talk: [
          ['SKYE', 'Got it! One hollow speaker, one genuine Golden Roller Trophy!', 'cu', 'point'],
          ['OFFICER', 'Attention speedboat! Kindly pull over, the rain is ruining my wax!', 'wide', 'talk'],
          ['SKYE', 'Raincheck, Officer Duarte! Driftwood Pier, here we come!', 'ots', 'wave'],
        ],
      },
      {
        type: 'drop',
        at: 'DRIFTWOOD PIER KIOSK',
        text: 'Shake Coast Patrol and beach the runabout at Driftwood Pier',
        time: 65,
        checkpoint: true,
      },
      {
        type: 'visit',
        place: 'bar',
        text: 'Deliver the trophy to Dee at the Velvet Flamingo',
        talk: [
          ['DEE', 'My baby! Not even a scratch on the chrome wheel!', 'cu', 'wave'],
          ['ZIZI', 'And I packed Marty\'s empty crate with my confetti-popper decoy!', 'two', 'point'],
          ['SKYE', 'Wait—if he opens that on live TV, he\'ll still spin it as a stunt.', 'ots', 'think'],
          ['BEEP', 'Not if we swap Vex\'s broadcast tape with my Marty blooper reel!', 'cu', 'nod'],
          ['ZIZI', 'Ooh, I like this robot! Come by my shop when you\'re ready to climb.', 'two', 'point'],
        ],
      },
    ],
    passed: 'TROPHY BACK IN SAFE HANDS',
  },

  {
    id: 'rooftop_reel',
    title: 'CUT AND RUN',
    giver: 'arms',
    blurb: 'Swap Vex\'s master broadcast reel atop Solstice Spire and flee the roofs.',
    reward: 1500,
    perk: 'Discount: 20% off Skyline Estates Penthouse',
    intro: [
      ['ZIZI', 'Here\'s Beepy\'s edited master tape. Three minutes of Marty tripping on cones.', 'cu', 'point'],
      ['SKYE', 'Pure cinema. Where\'s Vex keeping the real broadcast reel?', 'ots', 'talk'],
      ['ZIZI', 'Inside the camera chopper parked on Solstice Terrace—113 meters up!', 'two', 'think'],
      ['ZIZI', 'June promised to distract Vex at Afterglow Bar with a flaming mocktail.', 'cu', 'nod'],
      ['SKYE', 'Ride the glass lift, swap the reel, jump the rooftops. Easy.', 'ots', 'wave'],
    ],
    steps: [
      {
        type: 'visit',
        place: 'spire',
        text: 'Take the Solstice Spire lift up to Afterglow Bar and cue June',
        checkpoint: true,
        talk: [
          ['JUNE', 'One "Volcano Sunrise" for the visionary director—hold the eyebrows!', 'two', 'wave'],
          ['VEX', 'Magnificent flame! Give me a slow zoom on that pineapple, darling!', 'cu', 'point'],
          ['JUNE', 'He\'s hooked, Skye. The broadcast chopper is right on the terrace pad.', 'ots', 'nod'],
          ['SKYE', 'Owe you a huge tip, June. Time for a little reel diplomacy.', 'ots', 'talk'],
        ],
      },
      {
        type: 'drop',
        at: 'SOLSTICE TERRACE HELIPAD',
        text: 'Swap the broadcast tape inside Vex\'s chopper',
        time: 35,
        checkpoint: true,
        talk: [
          ['GLITZ', 'Hey! Roller-girl! Step away from my Emmy-winning videotape!', 'wide', 'point'],
          ['SKYE', 'Relax, Marty, I just improved your lighting. Catch me if you can!', 'cu', 'wave'],
          ['GLITZ', 'Security! Grab the rental scooters—block the glass elevator!', 'cu', 'point'],
          ['SKYE', 'Good thing I never take the stairs. Rooftop express, go!', 'ots', 'nod'],
        ],
      },
      {
        type: 'route',
        points: ['SOLSTICE SKYBRIDGE', 'GLASSWATER DECK', 'SUNBOWL PARKING RAMP', 'MOONLITE ROOF JUMP'],
        text: 'Escape Marty\'s scooter crew across the Solano Key rooftops',
        time: 75,
        bonus: 10,
        checkpoint: true,
      },
      {
        type: 'visit',
        place: 'motel',
        text: 'Duck into Moonlite Motor Inn to let the buzz cool down',
        talk: [
          ['HAZEL', 'Honey, you just landed on my carport! My lilac perm nearly jumped!', 'cu', 'shrug'],
          ['SKYE', 'Sorry, Hazel! Tell me the ice machine still works—I\'m melting.', 'two', 'wave'],
          ['HAZEL', 'Sit tight till the sirens fade. Marty\'s big Sunbowl show is tonight.', 'cu', 'nod'],
          ['SKYE', 'Oh, I wouldn\'t miss the premiere for the world. Back to Dee\'s!', 'ots', 'point'],
        ],
      },
    ],
    passed: 'THAT IS A WRAP, MARTY',
  },

  {
    id: 'sunbowl_encore',
    title: 'LIVE AT THE SUNBOWL',
    giver: 'bar',
    blurb: 'Crash Marty\'s fireworks broadcast and win the Sunbowl for Old Town.',
    reward: 2000,
    perk: 'Unlocked: Sunbowl VIP Skate Rink & Chrome Roller Outfit',
    intro: [
      ['DEE', 'Whole town\'s packed into the Sunbowl. Marty\'s going live at fireworks.', 'two', 'think'],
      ['BEEP', 'My tape is queued on the jumbotron! I even wore my lucky sunglasses!', 'cu', 'wave'],
      ['SKYE', 'Looking sharp, Beepy. One confetti pop, one blooper reel, zero Glitzwalk.', 'ots', 'nod'],
      ['DEE', 'Grab Kilo\'s mobile synth rig at Club Prism when the fireworks start!', 'cu', 'point'],
      ['SKYE', 'Let\'s give Neon Coast a broadcast they\'ll talk about till 1996.', 'wide', 'point'],
    ],
    steps: [
      {
        type: 'wait_until',
        state: 'FIREWORKS',
        text: 'Wait for the third-night fireworks to light up the bay',
        checkpoint: true,
      },
      {
        type: 'visit',
        place: 'club',
        text: 'Pick up DJ Kilowatt and BEEP-86 at Club Prism for the entrance',
        checkpoint: true,
        talk: [
          ['KILO', 'Portable decks loaded! Marty\'s speakers are about to feel real bass!', 'cu', 'point'],
          ['BEEP', 'No stage fright tonight! Roll camera on Old Town, Skye!', 'two', 'nod'],
          ['SKYE', 'Next stop: Sunbowl center stage. Hang on to your cables!', 'ots', 'wave'],
        ],
      },
      {
        type: 'tiles',
        at: 'SUNBOWL CENTER STAGE',
        text: 'Light up the Sunbowl stadium floor tiles during the live feed',
        checkpoint: true,
        talk: [
          ['GLITZ', 'Behold my Golden Roller—*POP!* Why is my suit full of pink glitter?!', 'cu', 'shrug'],
          ['VEX', 'CUT—no, WAIT! The blooper reel is gold! Keep rolling on the skater!', 'wide', 'point'],
          ['GLITZ', 'Fine! You want airtime, Skye?! Dance-Off! Right here, right now!', 'cu', 'point'],
          ['SKYE', 'Careful, Marty. You\'re already 0-for-1 in front of this crowd.', 'two', 'nod'],
        ],
      },
      {
        type: 'dance',
        at: 'SUNBOWL CENTER STAGE',
        rival: 'GLITZ',
        text: 'Out-dance Marty Glitz live under the Sunbowl fireworks',
        checkpoint: true,
        talk: [
          ['VEX', 'Sensational! Marty, you\'re fired—skater girl and the crying bot are stars!', 'wide', 'wave'],
          ['BEEP', '*happy chime* Did you hear that, Skye?! I\'m Lead Camera!', 'cu', 'nod'],
          ['GLITZ', 'My mirrored shades! My brand! ...At least keep my good side in frame.', 'two', 'shrug'],
          ['SKYE', 'Driftwood Pier stays untouched, Marty. Come on—drinks are on Dee!', 'ots', 'point'],
        ],
      },
      {
        type: 'visit',
        place: 'bar',
        text: 'Return to the Velvet Flamingo for Old Town\'s victory toast',
        talk: [
          ['DEE', 'To Old Town, to Solano Key, and to the fastest skates on the coast!', 'wide', 'wave'],
          ['KILO', 'Crowd\'s still chanting! Even Officer Duarte asked for a vinyl copy!', 'two', 'nod'],
          ['BEEP', 'I saved the whole night in hi-fi! Nobody\'s ever erasing this tape!', 'cu', 'point'],
          ['SKYE', 'Summer \'86 just hit its stride. Who needs a favour next?', 'ots', 'wave'],
        ],
      },
    ],
    passed: 'NEON COAST BELONGS TO THE NIGHT',
  },
];

// ============================================================================
// SIDE STORIES (5 Resident Arcs — 11 Jobs)
// ============================================================================

export const SIDE_JOBS = [
  // --- SIDE STORY 1: Cap'n Rudy & Marisol (The Sunken Regatta) ---
  {
    id: 'brass_bell',
    title: 'BELL OF THE BAY',
    giver: 'bait',
    blurb: 'Dive Coral Beach reef to settle Cap\'n Rudy\'s 30-year bet with Marisol.',
    reward: 650,
    perk: 'Unlocked: Gold Fin Snorkel Vest',
    intro: [
      ['RUDY', 'The Coral Queen\'s brass bell sits off Coral Reef! Dropped in \'54!', 'cu', 'point'],
      ['MARISOL', 'Old man, you\'ve been pointing at a rusty hubcap since I was ten.', 'two', 'shrug'],
      ['RUDY', 'Skye! Fetch that bell and Marisol owes me a year of free dock slips!', 'cu', 'nod'],
      ['SKYE', 'Sounds like a job for a snorkel vest. Grab me a marker buoy, Marisol.', 'ots', 'wave'],
    ],
    steps: [
      {
        type: 'visit',
        place: 'boats',
        text: 'Pick up a dive buoy from Marisol at Seaglass Marine',
        checkpoint: true,
        talk: [
          ['MARISOL', 'Here\'s the buoy—and a towel for when you surface with a hubcap.', 'cu', 'talk'],
          ['SKYE', 'Never bet against Rudy\'s sea trivia. Coral Beach reef, right?', 'ots', 'shrug'],
          ['MARISOL', 'Just past the lifeguard huts. Watch out for nosy parrotfish.', 'two', 'point'],
        ],
      },
      {
        type: 'dive',
        at: 'CORAL BEACH REEF',
        item: 'CORAL QUEEN BRASS BELL',
        text: 'Put on the snorkel vest and dive Coral Beach reef for the bell',
        checkpoint: true,
      },
      {
        type: 'drop',
        at: 'STARBOARD BAIT & TACKLE',
        text: 'Haul the brass bell back to Cap\'n Rudy\'s counter',
        talk: [
          ['RUDY', 'Hah! Solid naval brass! Hear that ring, Marisol?!', 'cu', 'wave'],
          ['MARISOL', 'Unbelievable. Fine—dock slip\'s yours, and I\'m using that bell tomorrow.', 'two', 'nod'],
          ['SKYE', 'Using it for what?', 'ots', 'think'],
          ['MARISOL', 'Starting gong for the Solano Bay Jet Ski Scramble. You\'re entered!', 'cu', 'point'],
        ],
      },
    ],
    passed: 'RUDY WAS RIGHT ALL ALONG',
  },

  {
    id: 'bay_dash',
    title: 'SOLANO REGATTA',
    giver: 'boats',
    blurb: 'Race a jet ski around the bay buoys to win the harbor pennant.',
    reward: 1100,
    perk: 'Boat Skin: Flamingo Stripe Jet Ski',
    intro: [
      ['MARISOL', 'Vaughn\'s yacht-club crowd thinks nobody from Old Town can hold a wake.', 'cu', 'shrug'],
      ['SKYE', 'Let me guess—they wear sweaters tied around their necks on jet skis?', 'ots', 'talk'],
      ['MARISOL', 'Worse. Monogrammed visors. Beat their clock and the pink paint\'s yours.', 'two', 'point'],
      ['SKYE', 'Tell Rudy to ring that bell. Let\'s soak some visors.', 'ots', 'nod'],
    ],
    steps: [
      {
        type: 'visit',
        place: 'bait',
        text: 'Signal Cap\'n Rudy to ring the starting bell at the marina',
        checkpoint: true,
        talk: [
          ['RUDY', 'Wind\'s east-southeast at eight knots! Hug the Halcyon pillars tight!', 'cu', 'point'],
          ['RUDY', '*CLANG!* That\'s the gun, Skye! Tear up the tide!', 'wide', 'wave'],
        ],
      },
      {
        type: 'boat_route',
        points: ['STARBOARD MARINA', 'HALCYON PILLAR 2', 'DRIFTWOOD POINT', 'STARLIGHT PIER BUOY', 'MARINA FINISH'],
        text: 'Hit every bay buoy on a jet ski before the regatta clock expires',
        time: 65,
        bonus: 10,
        checkpoint: true,
      },
      {
        type: 'visit',
        place: 'boats',
        text: 'Dock at Seaglass Marine to claim the harbor pennant',
        talk: [
          ['MARISOL', 'Shattered the course record by nine seconds! Vaughn just dropped his tea!', 'cu', 'wave'],
          ['RUDY', 'Best wake I\'ve seen since the hurricane of \'68!', 'two', 'nod'],
          ['SKYE', 'Flamingo stripes do make everything faster. See you on the water!', 'ots', 'wave'],
        ],
      },
    ],
    passed: 'QUEEN OF THE WAKE',
  },

  // --- SIDE STORY 2: Birdie & Dolly (Velvet & Volume) ---
  {
    id: 'big_hair',
    title: 'TEASE AND PLEASE',
    giver: 'barber',
    blurb: 'Track down the last tin of Cloud Nine hairspray before Birdie\'s gig.',
    reward: 450,
    perk: 'Free Haircuts at Fade & Fringe',
    intro: [
      ['DOLLY', 'Code red, honey! Birdie\'s beehive is sinking and my spray can is dry!', 'cu', 'point'],
      ['SKYE', 'On a scale of one to hurricane, how bad are we talking?', 'ots', 'shrug'],
      ['DOLLY', 'She\'s got a jazz-country headline at nine! Check Pelican Pantry first!', 'two', 'talk'],
      ['SKYE', 'Hold the bobby pins, Dolly. I\'ll find your rocket fuel.', 'ots', 'nod'],
    ],
    steps: [
      {
        type: 'visit',
        place: 'mart',
        text: 'Ask Gus at Pelican Pantry 24 for Cloud Nine hairspray',
        checkpoint: true,
        talk: [
          ['GUS', 'Cloud Nine? Mimi Zig just bought my last can two minutes ago!', 'cu', 'shrug'],
          ['SKYE', 'What does Mimi need mega-hold lacquer for?', 'ots', 'think'],
          ['GUS', 'She said her mannequin bangs were "lacking attitude." Try Zigzag Threads!', 'two', 'point'],
        ],
      },
      {
        type: 'visit',
        place: 'wear',
        text: 'Convince Mimi at Zigzag Threads to spare the hairspray',
        checkpoint: true,
        talk: [
          ['MIMI', 'Those shorts again, Skye? Brave. No, you can\'t have my Cloud Nine.', 'cu', 'shrug'],
          ['SKYE', 'It\'s for Birdie\'s stage hair, Mimi! Think of the neon silhouette!', 'two', 'point'],
          ['MIMI', 'Hmph. Birdie does tip well. Take it—and tell Dolly I want front row.', 'cu', 'nod'],
          ['SKYE', 'Deal! Don\'t blink, Dolly, reinforcement is inbound!', 'ots', 'wave'],
        ],
      },
      {
        type: 'drop',
        at: 'FADE & FRINGE',
        text: 'Rush the hairspray back to Dolly before Birdie\'s curl drops',
        time: 50,
        talk: [
          ['DOLLY', '*psssshhh!* Oh, bless your wheels! That crown could stop a seagull!', 'cu', 'wave'],
          ['BIRDIE', 'Mighty obliged, darlin\'. Any cut on Dolly\'s chart is on my tab.', 'two', 'nod'],
          ['BIRDIE', 'Swing by Blue Pelican Lounge after—my bass player\'s gone missing.', 'cu', 'point'],
        ],
      },
    ],
    passed: 'GRAVITY NEVER STOOD A CHANCE',
  },

  {
    id: 'blue_notes',
    title: 'LAST CALL SERENADE',
    giver: 'lounge',
    blurb: 'Recruit a retired studio bassist from Coral Beach in time for showtime.',
    reward: 850,
    perk: 'Outfit: Rhinestone Cowboy Vest',
    intro: [
      ['BIRDIE', 'Bass player missed the bridge bus and the room\'s already packed, sugar.', 'cu', 'think'],
      ['SKYE', 'Need me to slap an upright bass? Because I mostly slap curb rails.', 'ots', 'shrug'],
      ['BIRDIE', 'Dot at Sunset Strip Diner knows a retired pro down by Coral Beach.', 'two', 'point'],
      ['BIRDIE', 'Grab a slice of her cherry pie as bait and haul him here fast!', 'cu', 'nod'],
    ],
    steps: [
      {
        type: 'visit',
        place: 'diner',
        text: 'Pick up a cherry pie bribe from Dot at Sunset Strip Diner',
        checkpoint: true,
        talk: [
          ['DOT', 'Hon, nobody says no to warm cherry pie—especially not Sal on bass.', 'cu', 'wave'],
          ['SKYE', 'Where\'s Sal hanging out tonight?', 'ots', 'talk'],
          ['DOT', 'Coral Beach fire pit, humming chords to the surf. Keep the box level!', 'two', 'point'],
        ],
      },
      {
        type: 'drop',
        at: 'CORAL BEACH FIRE PIT',
        text: 'Deliver Dot\'s cherry pie to the bassist at Coral Beach fire pit',
        checkpoint: true,
        talk: [
          ['SKYE', 'One warm cherry pie—price is one four-song set at Blue Pelican.', 'two', 'wave'],
          ['SKYE', 'He\'s already loading his bass into the cab! Clear the avenue!', 'wide', 'point'],
        ],
      },
      {
        type: 'route',
        points: ['CORAL BEACH ROAD', 'LUMINA BOULEVARD', 'DRIFTWOOD CORNER', 'BLUE PELICAN ALLEY'],
        text: 'Lead the bassist\'s taxi back to Blue Pelican Lounge before downbeat',
        time: 65,
        bonus: 8,
        talk: [
          ['BIRDIE', 'Right on the four-count! Hear that bassline purr, Skye?', 'wide', 'wave'],
          ['SKYE', 'Cherry pie and cowboy hats. Old Town never misses a beat.', 'two', 'nod'],
          ['BIRDIE', 'Grab this rhinestone vest off the rack—you earned your spotlight.', 'cu', 'point'],
        ],
      },
    ],
    passed: 'SWINGING PAST MIDNIGHT',
  },

  // --- SIDE STORY 3: Hazel & Kiki (The Neon Pretzel Caper) ---
  {
    id: 'room_nine',
    title: 'VACANCY SIGN',
    giver: 'motel',
    blurb: 'Catch whatever keeps blinking Hazel\'s neon sign into "FANCY" at night.',
    reward: 600,
    perk: 'Free Save & Rest at Moonlite Motor Inn',
    intro: [
      ['HAZEL', 'Every midnight my neon sign drops two letters and blinks "FANCY"!', 'cu', 'point'],
      ['SKYE', 'Honestly, Hazel, "FANCY" sounds like you can charge double.', 'ots', 'shrug'],
      ['HAZEL', 'Yacht folks keep asking for truffle pillows! Catch the culprit tonight!', 'two', 'talk'],
      ['SKYE', 'Stakeout in the Moonlite lot. Wait for dark and snap the saboteur.', 'ots', 'nod'],
    ],
    steps: [
      {
        type: 'wait_until',
        state: 'NIGHT',
        text: 'Wait until nightfall outside Moonlite Motor Inn',
        checkpoint: true,
      },
      {
        type: 'photo',
        at: 'MOONLITE SIGN',
        target: 'NEON SIGN SABOTEUR',
        text: 'Photograph whatever is messing with Hazel\'s neon transformer',
        checkpoint: true,
        talk: [
          ['MARMALADE', 'Meow? (Dangling from a garlic-pretzel bag tied to the sign wire.)', 'cu', 'shrug'],
          ['SKYE', 'Marmalade! And a Seafoam Galleria pretzel bag? Kiki has explaining to do.', 'two', 'point'],
        ],
      },
      {
        type: 'visit',
        place: 'mall',
        text: 'Show the photo to Kiki at her Seafoam Galleria pretzel cart',
        talk: [
          ['KIKI', 'Oops! My delivery hook snagged Hazel\'s sign box during the lunch rush!', 'cu', 'shrug'],
          ['SKYE', 'And a very pleased ginger cat turned it into a midnight trapeze.', 'two', 'talk'],
          ['KIKI', 'I\'ll fix the wire—and bake a peace-offering batch if you\'ll deliver it!', 'cu', 'point'],
        ],
      },
    ],
    passed: 'NEON FIXED, MYSTERY SOLVED',
  },

  {
    id: 'salty_sprint',
    title: 'PRETZEL EXPRESS',
    giver: 'mall',
    blurb: 'Deliver Kiki\'s piping-hot pretzel route across both islands by scooter.',
    reward: 750,
    perk: 'Unlimited Free Pretzels at Kiki\'s Cart',
    intro: [
      ['KIKI', 'Four VIP orders plus Hazel\'s apology box—and the mustard dip is hot!', 'cu', 'point'],
      ['SKYE', 'Let me guess: if it cools down, the cheese turns into surf wax?', 'ots', 'shrug'],
      ['KIKI', 'Worse. Take my yellow scooter out front and hit every drop fast!', 'two', 'nod'],
      ['SKYE', 'Hot dough, tight turns. Point me at the causeway.', 'ots', 'wave'],
    ],
    steps: [
      {
        type: 'mount',
        vehicle: 'KIKI\'S SCOOTER',
        text: 'Hop on Kiki\'s mustard-yellow scooter outside Seafoam Galleria',
        checkpoint: true,
      },
      {
        type: 'route',
        points: ['SKYLINE ESTATES', 'CORAL BEACH LIFEGUARD HUT', 'DRIFTWOOD PIER KIOSK', 'MOONLITE MOTOR INN'],
        text: 'Deliver the hot pretzels to all 4 stops before they cool',
        time: 85,
        bonus: 12,
        checkpoint: true,
      },
      {
        type: 'visit',
        place: 'motel',
        text: 'Hand Hazel the peace-offering pretzel box at Moonlite Motor Inn',
        talk: [
          ['HAZEL', 'Garlic knots with extra salt? Tell Kiki all is forgiven, sugar!', 'cu', 'wave'],
          ['SKYE', 'Plus your sign says "VACANCY" again. No more truffle pillow requests.', 'two', 'nod'],
          ['HAZEL', 'Room 4 is yours whenever you need a nap, Skye. Stay breezy!', 'cu', 'talk'],
        ],
      },
    ],
    passed: 'HOT, SALTY, ON TIME',
  },

  // --- SIDE STORY 4: Zizi Sparks (Certified Toy-Grade) ---
  {
    id: 'spark_test',
    title: 'GLITTER CALIBRATION',
    giver: 'arms',
    blurb: 'Prove Zizi\'s new toy-grade blaster coil is safe in front of Coast Patrol.',
    reward: 800,
    perk: 'Upgrade: Turbo Neon Blaster Capacitor',
    intro: [
      ['ZIZI', 'Officer Duarte won\'t stamp my new blaster coil without a live prop test!', 'cu', 'point'],
      ['SKYE', 'Tell him it\'s certified toy-grade. Barely pops a beach ball.', 'ots', 'shrug'],
      ['ZIZI', 'He wants proof! Grab Brenda\'s inflatable palms and zap \'em on Coral Beach.', 'two', 'nod'],
      ['SKYE', 'Target practice in the sun? I\'ll pick up the inflatables from Brenda.', 'ots', 'wave'],
    ],
    steps: [
      {
        type: 'visit',
        place: 'realty',
        text: 'Borrow 5 inflatable palm trees from Brenda at Coral Keys Realty',
        checkpoint: true,
        talk: [
          ['BRENDA', 'Take all five, sugar! They blew over during my last bungalow showing.', 'cu', 'wave'],
          ['SKYE', 'Just need \'em for a certified sparkle demo on the volleyball sand.', 'ots', 'talk'],
          ['BRENDA', 'Tell Officer Duarte I\'ve got a lovely fixer-upper near the precinct!', 'two', 'point'],
        ],
      },
      {
        type: 'zap',
        at: 'CORAL BEACH VOLLEYBALL COURT',
        targets: ['PALM 1', 'PALM 2', 'PALM 3', 'PALM 4', 'PALM 5'],
        text: 'Zap all 5 inflatable palms while Officer Duarte observes',
        time: 45,
        checkpoint: true,
        talk: [
          ['OFFICER', 'Five clean pops, zero singed sandcastles! Permit approved!', 'wide', 'nod'],
          ['SKYE', 'Told you—strictly toy-grade! Back to Volt & Spark for the upgrade.', 'cu', 'wave'],
        ],
      },
      {
        type: 'visit',
        place: 'arms',
        text: 'Return to Zizi at Volt & Spark Supply for your blaster upgrade',
        talk: [
          ['ZIZI', 'Stamped and sealed! Slapped my turbo capacitor right into your blaster.', 'cu', 'point'],
          ['SKYE', 'Ooh, it hums in C-major now. What\'s next on your workbench?', 'ots', 'think'],
          ['ZIZI', 'The bay fireworks barge! Swing back when you\'re ready to fly.', 'two', 'nod'],
        ],
      },
    ],
    passed: 'CERTIFIED SPARKLE SAFE',
  },

  {
    id: 'sky_bloom',
    title: 'PYRO EXPRESS',
    giver: 'arms',
    blurb: 'Fly wireless spark fuses to the bay buoys before the fireworks show.',
    reward: 1100,
    perk: 'Unlocked: Custom Pink & Teal Bay Fireworks',
    intro: [
      ['ZIZI', 'Panic alert! The fireworks barge relays shorted out before showtime!', 'cu', 'point'],
      ['SKYE', 'Can\'t we boat the new relays out?', 'ots', 'talk'],
      ['ZIZI', 'Too slow! Grab my borrowed chopper on Glasswater helipad and air-drop \'em!', 'two', 'point'],
      ['SKYE', 'Helicopter delivery over Neon Bay? Now you\'re talking my language.', 'ots', 'nod'],
    ],
    steps: [
      {
        type: 'drop',
        at: 'GLASSWATER TOWER HELIPAD',
        text: 'Board Zizi\'s rented helicopter on Glasswater Tower helipad',
        checkpoint: true,
      },
      {
        type: 'route',
        points: ['BUOY ALPHA', 'BUOY BRAVO', 'FIREWORKS BARGE DECK'],
        text: 'Fly low over the 3 bay markers to drop Zizi\'s wireless spark fuses',
        time: 70,
        bonus: 12,
        checkpoint: true,
      },
      {
        type: 'wait_until',
        state: 'FIREWORKS',
        text: 'Watch your custom pink-and-teal finale burst over Neon Bay',
        talk: [
          ['ZIZI', '*over radio* Pink palm bursts! Teal comets! Skye, you\'re a genius!', 'wide', 'wave'],
          ['SKYE', 'Best seat in town is right up here in the rotors, Zizi!', 'cu', 'nod'],
        ],
      },
    ],
    passed: 'THE SKY OWES YOU ONE',
  },

  // --- SIDE STORY 5: Leo & June (113 Meters Up) ---
  {
    id: 'penthouse_key',
    title: 'VIEWS WITH WALLS',
    giver: 'spire',
    blurb: 'Retrieve Afterglow Bar\'s ice crusher from a mistakenly locked penthouse.',
    reward: 900,
    perk: 'VIP Lift Key: Instant Solstice Terrace Access',
    intro: [
      ['LEO', 'A minor catastrophe, Miss Skye. June\'s chrome ice crusher is locked away.', 'cu', 'think'],
      ['SKYE', 'Locked where? Don\'t tell me Marty rented a vault.', 'ots', 'shrug'],
      ['LEO', 'Worse. Vaughn Castellane gave the wrong penthouse fob to a synth trio.', 'two', 'point'],
      ['LEO', 'Fetch the master fob from Skyline Estates and rescue our ice machine.', 'cu', 'nod'],
    ],
    steps: [
      {
        type: 'visit',
        place: 'estates',
        text: 'Get the penthouse master fob from Vaughn at Skyline Estates',
        checkpoint: true,
        talk: [
          ['VAUGHN', 'I don\'t make errors, Skye. I curate unexpected spatial experiences.', 'cu', 'shrug'],
          ['SKYE', 'Sure, Vaughn. Hand over the fob before June serves lukewarm soda.', 'ots', 'talk'],
          ['VAUGHN', 'Fine. Admire the ocean-facing glass while you\'re in the penthouse.', 'two', 'point'],
        ],
      },
      {
        type: 'visit',
        place: 'penthouse',
        text: 'Unlock the Solano Key penthouse and grab June\'s ice crusher',
        checkpoint: true,
      },
      {
        type: 'visit',
        place: 'spire',
        text: 'Return the ice crusher to Leo in the Solstice Spire lobby',
        talk: [
          ['LEO', 'Impeccable timing. June can hear the crushed ice singing from here.', 'cu', 'wave'],
          ['SKYE', 'Also found a stray neon keytar under the sofa. Yours?', 'ots', 'shrug'],
          ['LEO', 'Keep the VIP lift key, Skye—June wants your help up on the terrace.', 'two', 'point'],
        ],
      },
    ],
    passed: 'LOBBY CRISIS AVERTED',
  },

  {
    id: 'sunset_shaker',
    title: 'LAST GARNISH',
    giver: 'spire',
    blurb: 'Source starfruit and neon swizzle sticks for June\'s rooftop mocktail.',
    reward: 950,
    perk: 'Free Rooftop Mocktails at Afterglow Bar',
    intro: [
      ['JUNE', 'Skyline gala starts at sundown and my "Halcyon Sunset" is missing sparkle.', 'cu', 'think'],
      ['SKYE', 'Point me at the ingredients. I skate faster than any delivery van.', 'ots', 'nod'],
      ['JUNE', 'Fresh starfruit from Driftwood Pier kiosk, plus Token\'s neon swizzles.', 'two', 'point'],
      ['SKYE', 'Fair warning: Token never hands over swag without an arcade challenge.', 'ots', 'shrug'],
      ['JUNE', 'Show him who owns the scoreboard, then rocket back up to 113 meters!', 'cu', 'wave'],
    ],
    steps: [
      {
        type: 'drop',
        at: 'DRIFTWOOD PIER KIOSK',
        text: 'Pick up the last crate of starfruit at Driftwood Pier kiosk',
        checkpoint: true,
      },
      {
        type: 'arcade',
        place: 'arcade',
        targetScore: 1500,
        text: 'Beat Token\'s 1,500-point Skate Surge score at Seahorse Arcade',
        checkpoint: true,
        talk: [
          ['TOKEN', 'Whoa, clean combo! Take the glow-swizzles—my cabinet is smoking!', 'cu', 'wave'],
          ['SKYE', 'Tell June the secret garnish is half starfruit, half wrist reflex.', 'ots', 'nod'],
        ],
      },
      {
        type: 'visit',
        place: 'spire',
        text: 'Deliver the starfruit and glow-swizzles to June at Afterglow Bar',
        talk: [
          ['JUNE', 'Look at that coral gradient! Tastes like a postcard in a glass!', 'cu', 'wave'],
          ['SKYE', 'Save me a sip—wait, why is Leo sprinting across the terrace?', 'two', 'think'],
          ['LEO', 'The wind just stole my gold VIP guest ledger off the balcony!', 'wide', 'point'],
        ],
      },
    ],
    passed: 'SHAKEN AT ALTITUDE',
  },

  {
    id: 'starlight_toast',
    title: 'SKYLINE ENCORE',
    giver: 'spire',
    blurb: 'Chase Leo\'s windblown VIP ledger pages across the Glasswater roofs.',
    reward: 1400,
    perk: 'Discount: 15% off Houseboat & Villa',
    intro: [
      ['LEO', 'Four pages of the Solstice guest ledger just sailed toward Glasswater!', 'cu', 'point'],
      ['SKYE', 'How much trouble if the VIPs find out?', 'ots', 'talk'],
      ['LEO', 'Enough to wrinkle my lapels permanently. Please, catch the pages!', 'two', 'shrug'],
      ['JUNE', 'Grab a fresh satin ribbon at the mall to rebind it on your way back!', 'cu', 'point'],
    ],
    steps: [
      {
        type: 'route',
        points: ['SOLSTICE LOWER LEDGE', 'GLASSWATER ATRIUM ROOF', 'TRADEWIND OVERPASS', 'SOLSTICE FORECOURT'],
        text: 'Snag all 4 fluttering gold ledger pages before the breeze takes them',
        time: 75,
        bonus: 10,
        checkpoint: true,
      },
      {
        type: 'buy',
        place: 'mall',
        item: 'SATIN LEDGER RIBBON',
        text: 'Buy a gold satin ribbon at Velvet Rope Couture in Seafoam Galleria',
        checkpoint: true,
        talk: [
          ['CORALINE', 'Gold satin? Finally, someone in this town respects stationery.', 'cu', 'nod'],
          ['SKYE', 'Saving Leo\'s reputation at 113 meters. Keep the change!', 'ots', 'wave'],
        ],
      },
      {
        type: 'visit',
        place: 'spire',
        text: 'Return the rebound guest ledger to Leo and June at Solstice Spire',
        talk: [
          ['LEO', 'Not a smudge on the gold leaf! Miss Skye, you are a coastal treasure.', 'cu', 'wave'],
          ['JUNE', 'Toast to the skyline—and Vaughn even threw in a real-estate discount.', 'two', 'nod'],
          ['SKYE', 'Cheers to 113 meters. Best breeze on Neon Coast.', 'wide', 'wave'],
        ],
      },
    ],
    passed: 'CLASS AT 113 METERS',
  },
];

// ============================================================================
// NEW COUNTER ONE-LINERS (Post-Dance-Off & Act II World Chatter)
// ============================================================================

export const COUNTER_LINES_ACT2 = {
  DEE: [
    'Trophy\'s bolted down now—and BEEP-86 blinks red if anyone sneezes near it.',
    'Still can\'t balance a ledger, Skye, but business hasn\'t been this bright since \'82.',
    'If Marty asks for a tab, hand him a mop and point at the dance floor.',
  ],
  BEEP: [
    '*happy whir* Good lighting today, Skye! Shall I shoot you in slow motion?',
    'Dee gave me a coaster for my wheels! I have never felt so included!',
    'My lens is dry now! Only happy tears when the jukebox plays slow jams.',
  ],
  GLITZ: [
    'I didn\'t lose the Sunbowl—I pivoted to avant-garde confetti theatre!',
    'Don\'t touch the purple lapel. It\'s still drying from the fireworks show.',
    'Wait till you see my autumn concept: floating roller rink. Totally legal.',
  ],
  GUS: [
    'Comet\'s tuned up and the freezer\'s empty of secrets. Mostly popsicles now.',
    'Saw that little robot rolling past—waved at me! Polite, unlike Marty.',
  ],
  KILO: [
    'Sunbowl remix is already spinning on three bay stations! Zero smoke machines!',
    'Need a beat? My turntables are hotter than the causeway at noon.',
  ],
  MIMI: [
    'Still wearing those shorts? Fine—you made them iconic at the Sunbowl.',
    'Chrome bomber jackets just sold out. You owe me a modeling fee, Skye.',
  ],
  ZIZI: [
    'Everything on this counter is certified toy-grade and 110 percent fabulous!',
    'Saw your pink comets over the bay—even Coast Patrol clapped!',
  ],
  DOT: [
    'Cherry pie\'s fresh out of the oven, hon. Sit down before your skates melt.',
    'Sal plays at Birdie\'s every Friday now. Never underestimate good pastry.',
  ],
  TOKEN: [
    'Your Skate Surge initials are still top of the cabinet. Kids are furious!',
    'Quarter up, Skye—unless you\'re busy saving another pier.',
  ],
  HAZEL: [
    'Sign\'s been steady all week—not a single "FANCY" blink since the pretzel peace!',
    'My lilac perm survived a rooftop landing, honey. Nothing shakes the Moonlite.',
  ],
  KIKI: [
    'Fresh garlic knots! And I triple-tied the bags so Marmalade stays grounded.',
    'People keep asking for the "Skye Special"—extra mustard, zero chill.',
  ],
  RUDY: [
    'Coral Queen bell rings sweeter than a harbour foghorn! Tide\'s high at six.',
    'Fun fact: pelicans know when a storm\'s coming two hours before the radio.',
  ],
  MARISOL: [
    'Yacht club boys still ask how you cleared Pillar 2 on a jet ski.',
    'Water\'s glassy today—take a runabout out before the afternoon chop hits.',
  ],
  BIRDIE: [
    'Come on in, sugar—band\'s tight and my beehive\'s holding steady at ten inches.',
    'Old Town sounds better when nobody\'s trying to pave the waterfront.',
  ],
  LEO: [
    'Lift\'s polished and the guest ledger is firmly indoors, Miss Skye.',
    'A quiet lobby is a triumph. Though your visits are always a welcome breeze.',
  ],
  JUNE: [
    'Halcyon Sunsets are flying off the bar—every tourist wants the glow-swizzle.',
    'Best view of the fireworks is right here at 113 meters. Pull up a stool.',
  ],
  DOLLY: [
    'Need a trim, a tease, or a wind-tunnel test? Chair\'s always open for you!',
    'Mimi finally admitted Birdie\'s hair stole the show. Worth every ounce of spray.',
  ],
  BRENDA: [
    'Houseboat market\'s sizzling, sugar! Buy now before the flamingos raise rent!',
    'Five inflatable palms returned without a single tear—you\'re a dream tenant.',
  ],
  VAUGHN: [
    'Glass, skyline, altitude. I don\'t sell walls, Skye—I sell horizon.',
    'If you\'re looking at the penthouse, kindly wipe your skate wheels first.',
  ],
  CORALINE: [
    'Marty\'s cheque bounced higher than your rooftop jumps, darling.',
    'Satin ribbon, shoulder pads, sharp wit—three things that never go out of style.',
  ],
  VEX: [
    'Give me movement! Give me neon! Give me that adorable camera-bot on track two!',
    'Skye, sweetheart, call me when you want a sequel. Sunset lighting only.',
  ],
  MARMALADE: [
    'Prrr. (Inspects your skates. Grants one regal head-bonk.)',
    'Mrrp! (Stares meaningfully toward Pelican Pantry\'s sardine aisle.)',
  ],
  OFFICER: [
    'Keep it under mach one on Lumina Boulevard, Skye! Waxed the cruiser today!',
    'Great show at the Sunbowl—just remember boats yield right of way to buoys!',
  ],
};
