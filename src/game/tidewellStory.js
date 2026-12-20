// NEON COAST — TIDEWELL KEY · The auction tape. Side jobs after Solano Regatta.
// TW11 appends these to SIDE_JOBS. The photographs stand alone, even with an empty album.

// DOT already pours coffee at Sunset Strip Diner. Pike keeps her own voice and counter pool.
export const CAST_TIDEWELL = {
  KIT: { name: 'KIT KEEL', color: '#65edbf', voice: 0.84 },
  PIKE: { name: 'DOT PIKE', color: '#ff9770', voice: 1.24 },
  NELL: { name: 'NELL DIAL', color: '#ffe288', voice: 1.02 },
};

// D-006 §§2, 3, 5. Approach from Sawgrass. Both aim points sit just off the painted face.
export const TIDEWELL_LANDMARKS = {
  'SAWGRASS LANTERN TURN': { at: [-880, 309], s: 'foot' },
  'TIDEWELL WEST GATE': { at: [-560, 400], s: 'foot' },
  'TIDEWELL YARD': { at: [-550, 392], s: 'foot' },
  'TIDEWELL INLET HEAD': { at: [-520, 367], s: 'foot' },
  'TIDEWELL HULL NAME': { at: [-520, 370.5], y: 3, s: 'foot' },
  'TIDEWELL FISH EXCHANGE': { at: [-474, 385], s: 'foot' },
  'FIRST LIGHT DESK': { at: [-401, 458], s: 'foot' },
  'TIDEWELL BURGER WINDOW': { at: [-336, 404], s: 'foot' },
  'FIRST LIGHT BREEZEWAY': { at: [-376, 457], s: 'foot' },
  'TIDEWELL TIDE MARK': { at: [-356, 396], y: 24, s: 'foot' },
};

export const TIDEWELL_JOBS = [
  {
    id: 'tw_reels', title: 'REELS ON WHEELS', giver: 'bait', reward: 900, after: 'bay_dash',
    blurb: "Match a mystery launch tape to the name on Kit Keel's hull.",
    intro: [
      ['RUDY', 'Skye! Marisol just played me an old launch tape over the phone.', 'cu', 'wave'],
      ['SKYE', 'Let me guess. Side A goes clang.', 'ots', 'nod'],
      ['RUDY', 'Side B goes fifty, fifty, do I hear a dollar? Then I sneeze.', 'two', 'think'],
      ['RUDY', 'My old pal Kit taped every launch at Tidewell. Take it back. Find out which boat!', 'cu', 'point'],
      ['SKYE', 'Off to Seaglass Marine. I want to hear you hit that high note.', 'ots', 'wave'],
    ],
    steps: [
      {
        type: 'visit', place: 'boats', text: "Pick up Kit's launch cassette from Marisol at Seaglass Marine",
        talk: [
          ['MARISOL', 'Here you go. Kit wrote the boat name on the label in green ink.', 'cu', 'wave'],
          ['SKYE', 'I see a green thumbprint.', 'ots', 'think'],
          ['MARISOL', 'Kit tried to see if it was dry. The boat just came in for paint.', 'two', 'shrug'],
          ['MARISOL', 'Take the Sawgrass turn onto Lantern. First yard past the Lagoon lift!', 'wide', 'point'],
        ],
      },
      {
        type: 'route', points: ['SAWGRASS LANTERN TURN', 'TIDEWELL WEST GATE', 'TIDEWELL YARD'],
        text: 'Follow Lantern from Sawgrass over the Lagoon lift to the Tidewell yard',
        time: 240, bonus: 15, checkpoint: true,
        talk: [
          ['KIT', 'Hear that? Two loose wheels and a squeak in B flat. You must be Skye.', 'cu', 'wave'],
          ['SKYE', 'Which skate?', 'ots', 'think'],
          ['KIT', 'Left. The squeak is me. New boots. Got the tape?', 'two', 'nod'],
          ['SKYE', 'Got everything but the name. Mind if I borrow it off the bow?', 'ots', 'point'],
          ['KIT', 'Be my guest. Stand at the head of the inlet and shoot south.', 'wide', 'point'],
        ],
      },
      {
        type: 'photo', at: 'TIDEWELL INLET HEAD', target: 'TIDEWELL HULL NAME', dist: 16,
        text: 'Photograph the name on the bow from the head of the inlet', checkpoint: true,
        talk: [
          ['SKYE', 'Penny Whistle. Look at that tiny penny over the i!', 'cu', 'point'],
          ['KIT', 'I did that with one hair off my best brush.', 'two', 'nod'],
          ['SKYE', 'Think the lady on Side B will recognize it?', 'ots', 'think'],
          ['KIT', 'Dot Pike could sell you that penny for a dime. Play it at the fish exchange.', 'wide', 'wave'],
        ],
      },
      {
        type: 'visit', place: 'twMarket', text: 'Play Side B for Dot Pike at the fish exchange',
        talk: [
          ['PIKE', 'Penny Whistle! My first auction. Punch PLAY, quick!', 'cu', 'point'],
          ['PIKE', 'Going once, going twice, a dollar for the lady in the straw hat—', 'two', 'talk'],
          ['RUDY', '*on tape* Ah-CHOO!', 'cu', 'shrug'],
          ['PIKE', "Two dollars to the lad with the hankie! SOLD to Cap'n Rudy!", 'wide', 'wave'],
          ['SKYE', 'He bought his first boat blowing his nose?', 'ots', 'think'],
          ['PIKE', 'I called him Captain. He stood up so straight his hat fell off.', 'cu', 'nod'],
          ['PIKE', 'Say, got time for one more tape? First Light just called. Again.', 'two', 'point'],
        ],
      },
    ],
    passed: 'SOLD TO THE CAPTAIN',
  },
  {
    id: 'tw_wake', title: 'WAKE-UP CALL', giver: 'twMarket', reward: 500, after: 'tw_reels',
    blurb: 'Find out why the guests at First Light keep bidding on ice in their sleep.',
    intro: [
      ['PIKE', 'Three rooms at First Light just bought half a ton of crushed ice.', 'cu', 'think'],
      ['SKYE', 'Big party?', 'ots', 'wave'],
      ['PIKE', 'Wake-up calls. Somebody put my ice auction on the house deck.', 'two', 'shrug'],
      ['PIKE', 'Take the Penny Whistle tape to Nell at the desk. She needs to hear my voice.', 'cu', 'point'],
      ['SKYE', 'One voice sample, coming up. Keep the ice on ice.', 'ots', 'nod'],
    ],
    steps: [
      {
        type: 'visit', place: 'twCourt', text: 'Take the auction cassette to the First Light Motor Court desk',
        talk: [
          ['NELL', 'Yep, same voice. Listen to the end of the ice tape.', 'cu', 'point'],
          ['PIKE', '*on tape* And a very good morning to the crew at First Light!', 'wide', 'wave'],
          ['SKYE', 'You cued it up to the greeting and the deck flipped sides!', 'ots', 'nod'],
          ['NELL', 'Auto-reverse. Cost me a week in tips. I switched it off.', 'two', 'shrug'],
          ['NELL', "I'll dub just the greeting. Hang on till dawn for the big test.", 'cu', 'wave'],
        ],
      },
      {
        type: 'wait_until', state: 'DAWN', text: 'Wait for dawn at First Light to hear the new wake-up call',
        talk: [
          ['PIKE', '*on tape* And a very good morning to the crew at First Light!', 'wide', 'wave'],
          ['SKYE', 'No bids. Just one very long yawn.', 'cu', 'nod'],
          ['NELL', 'Uh-oh. I put both tapes in the bag for the breakfast crew.', 'two', 'think'],
          ['NELL', 'Beat me to the burger window before they put ice on the jukebox!', 'wide', 'point'],
        ],
      },
      // advance() records the step being entered. A retry here must skip the dawn wait.
      {
        type: 'visit', place: 'twWindow', text: 'Find the launch tape in the breakfast bag at the burger window', checkpoint: true,
        talk: [
          ['NELL', 'Two tapes, two buns. Grease all over the labels. Which one goes to Rudy?', 'cu', 'think'],
          ['SKYE', 'See that green thumbprint? Penny Whistle. Lend me a pencil.', 'ots', 'point'],
          ['NELL', 'To rewind it?', 'two', 'shrug'],
          ['SKYE', 'To draw a penny on it. Back to Dot with both tapes!', 'wide', 'wave'],
        ],
      },
      {
        type: 'visit', place: 'twMarket', text: 'Return the ice tape and the marked launch tape to Dot Pike',
        talk: [
          ['PIKE', 'One ice auction for the files, one Penny Whistle for Rudy.', 'cu', 'nod'],
          ['SKYE', 'And a very good morning to the crew at First Light.', 'ots', 'wave'],
          ['PIKE', 'You do me better than I do! Want the Saturday shift?', 'two', 'point'],
          ['SKYE', 'Ask me after breakfast. Kit needs a hand at the yard.', 'ots', 'shrug'],
        ],
      },
    ],
    passed: 'GOING ONCE, SLEEPING TWICE',
  },
  {
    id: 'tw_coat', title: 'A FRESH COAT', giver: 'twYard', reward: 700, after: 'tw_wake',
    blurb: 'Help Kit mix the sea green Rudy remembers for Penny Whistle.',
    intro: [
      ['KIT', 'I paint by ear. Tap a tin, I can tell you the shade.', 'cu', 'nod'],
      ['SKYE', 'What does sea green sound like?', 'ots', 'think'],
      ['KIT', 'Usually? A dollar rattling around in an empty tin.', 'two', 'shrug'],
      ['KIT', "Dot keeps my color card in the auction book. Fetch it before it's sold.", 'wide', 'point'],
    ],
    steps: [
      {
        type: 'visit', place: 'twMarket', text: "Collect Kit's color card at the fish exchange",
        talk: [
          ['PIKE', 'Here. Sixteen greens, all named after soup.', 'cu', 'wave'],
          ['SKYE', 'Rudy circled one, but the ink ran. What does that say?', 'ots', 'think'],
          ['PIKE', 'It says LOOK UP. He matched her to the water tank years ago.', 'two', 'point'],
          ['PIKE', 'From the court breezeway, snap the green right along the tide mark.', 'wide', 'nod'],
        ],
      },
      {
        type: 'photo', at: 'FIRST LIGHT BREEZEWAY', target: 'TIDEWELL TIDE MARK', dist: 85,
        text: 'Photograph the green at the tank tide mark from the First Light breezeway', checkpoint: true,
        talk: [
          ['SKYE', 'There it is. Split pea with a little light coming through.', 'cu', 'nod'],
          ['KIT', '*over radio* Does that come with a little ham in it?', 'wide', 'talk'],
          ['SKYE', 'Just a thin pink stripe.', 'ots', 'point'],
          ['KIT', 'I know that tin! Roll back to the yard for the unveiling!', 'cu', 'wave'],
        ],
      },
      {
        type: 'visit', place: 'twYard', text: 'Meet Kit at the yard for the unveiling of Penny Whistle',
        talk: [
          ['KIT', 'Hear those wheels on the boards? Same sound Rudy made running down here.', 'wide', 'wave'],
          ['KIT', 'Off with the tarp! Penny Whistle in her very first green.', 'two', 'point'],
          ['SKYE', 'You put a second penny beside the first.', 'ots', 'think'],
          ['KIT', 'One for the boat. One for the first person who called him Captain.', 'cu', 'nod'],
          ['SKYE', 'And the parcel under the counter?', 'ots', 'point'],
          ['KIT', 'Two little green signs. Leave it here for the Night Market pickup.', 'two', 'wave'],
          ['SKYE', 'One says GOING ONCE. The other says GONE TO BREAKFAST.', 'cu', 'wave'],
        ],
      },
    ],
    passed: 'SHIPSHAPE IN SEA GREEN',
  },
];

export const TIDEWELL_BARKS = {
  twYard: ['KIT', [
    'Pick a colour. If you say ocean blue, point to the bit you mean.',
    'Listen to that outboard. Either she wants a tune or she knows one.',
  ]],
  twMarket: ['PIKE', [
    'One bag of ice, two bags of ice, three! Sorry, sweetheart. Were you waving?',
    'Auction at first light. Bring small bills and a very decisive elbow.',
  ]],
  twCourt: ['NELL', [
    'First Light Motor Court. Leave a message for the night shift after the yawn.',
    'Need a dawn call? Put your room number on the back of this breakfast menu.',
  ]],
};

export const TIDEWELL_COUNTER_LINES = {
  RUDY: [
    'Two dollars for my first boat. That hankie paid for itself.',
    'Dot called me Captain before I even had a hat that fit.',
  ],
  PIKE: [
    'I sold three alarm clocks before I found the volume knob.',
    'Room Six still calls in a bid on Fridays. I save them the good ice.',
  ],
  NELL: [
    'The deck plays one side now. So do I. Good morning, good morning, good morning.',
    'First quiet dawn in weeks. I could hear the butter melting.',
  ],
  KIT: [
    'Rudy came by to admire the paint. Brought his good hankie.',
    'That little parcel stays dry till the Night Market crew comes calling.',
  ],
};

export const TIDEWELL_BARK_AFTER = {
  RUDY: 'tw_reels', PIKE: 'tw_wake', NELL: 'tw_wake', KIT: 'tw_coat',
};

// Local chatter works before the first job and without opening the wildlife album.
export const TIDEWELL_AMBIENT_LINES = {
  inlet: [
    'Two green piles, two pelicans. How do they know which is theirs?',
    'Look north from the inlet. That fellow takes a whole tide to comb one wing.',
  ],
  steps: [
    'Tiny wave from the auction steps! Does a hermit crab count as a bidder?',
    'Give the little shells some room. They come with their own feet.',
  ],
  wash: [
    'Skimmers off the wash lines! Lowest flying school on the coast.',
    'At dusk they all bank together. Wish my socks would do that.',
  ],
};
