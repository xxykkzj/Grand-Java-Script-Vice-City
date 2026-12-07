// Ranger Sunny's lines and the park's signboards. PLACEHOLDER text: the finished file is written separately (see
// docs/PARK_BRIEF.md, Part 1) and replaces this one as it is: keep the export names and shapes exactly as they are.
// game/park.js reads every list at random (any length works; an empty or missing list is skipped), SUNNY_LOOK
// builds her look (actors: game/park.js sunnyLook) and PARK_SIGNS goes on the trail signs (world/parkWorld.js).

export const SUNNY_LOOK = {
  hair: 'a long auburn braid under the hat', hairColour: 'auburn', skin: 'sun-tanned', shirt: 'khaki ranger shirt with a teal park patch',
  shorts: 'khaki shorts', hat: 'flat-brimmed ranger hat', extras: 'oversized gold aviator shades, a megaphone',
  personality: 'Sunny by name, loud by megaphone, soft on manatees.',
};

export const SUNNY_LINES = {
  greet: [
    'Welcome to Sawgrass Key! Leave nothing but footprints. Wet ones, mostly.',
    'Morning, courier! The gators are sunbathing, so walk soft out there.',
    'Need an airboat? Ear plugs are free. Hearing loss is not.',
    'Trail maps are on the wall. Snacks are in my pocket. Not for sharing.',
    'The firewatch tower has the best view in the county. Two hundred steps. Or one E.',
    'If you see a manatee, wave. If it waves back, call me immediately.',
    'Spoonbills are pink because of shrimp. I am pink because of sunburn.',
    'Album going well? Bring me pictures, not trophies.',
  ],
  photoGood: [
    'Oh, that is a keeper! Pin it on the board!',
    'Look at that focus! You could do postcards.',
    'Now THAT is wildlife appreciation. Nobody got chased!',
    'I have been here nine years and never got that shot. Jealous? Me? Very.',
    'Frame-worthy. Fridge-worthy, even.',
    'You waited for the moment. The marsh rewards patience.',
    'That one goes in the newsletter. Circulation: eleven.',
    'Beautiful! And the critter looks happy too. Ten out of ten.',
  ],
  scared: [
    'HEY! Throttle down near the gators, please!',
    'Birds are not bowling pins! Ease off!',
    'This is a park, not a racetrack! Slow it down out there!',
    'Let the spoonbills eat their lunch in peace!',
    'Camera, yes. Chasing, no. Thank you!',
    'Airboat operator, the wildlife has right of way!',
  ],
  storm: [
    'Storm rolling in. Stay off the tower and away from the open water!',
    'Lightning loves tall things and airboats. Come in under the porch.',
    'The gators do not mind the rain. You might.',
  ],
  night: [
    'Night shift. Keep an eye on the clearing by the tower... something big and tawny walks there after dusk.',
    'The raccoons are on the picnic bins again. Masked bandits, every one of them.',
    'Listen to those frogs. Best concert on the coast, and free.',
  ],
  albumDone: [
    'Every page filled? You are an honorary ranger now. Hat not included. Okay, hat included.',
    'The whole album! I am framing a copy for the outpost wall.',
    'You saw it all and scared none of it. That is the job, ranger.',
  ],
};

export const PARK_SIGNS = [
  'CYPRESS BOARDWALK LOOP · 0.3 MI · STAY ON THE BOARDS',
  'FIREWATCH TOWER · VIEW OF THE WHOLE KEY',
  'ALLIGATORS BASK HERE · KEEP 15 FT AWAY',
  'PARK HOURS: SUNRISE TO WHENEVER THE FROGS STOP',
  'RANGER OUTPOST · MAPS · AIRBOATS · ADVICE',
  'AIRBOAT DOCK · SLOW NEAR WILDLIFE',
  'PICNIC AREA · LOCK THE BINS (RACCOONS CAN READ)',
  'PANTHER COUNTRY · RARE · SHY · DUSK',
  'NO FEEDING THE WILDLIFE · THEY HAVE A DIET',
  'SAWGRASS FLATS · THE RIVER OF GRASS',
];
