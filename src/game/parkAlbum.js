// The wildlife photo album. PLACEHOLDER entries: the finished file (18-20 entries) is written separately (see
// docs/PARK_BRIEF.md, Part 2) and replaces this one as it is. Keep the export name and the entry shape exactly as
// below; game/park.js takes any number of entries, ignores fields it does not know and skips entries whose subject
// or action no animal in the park can show yet (they stay as silhouettes with their hint).
//   subject  gator | spoonbill | heron | pelican | manatee | panther | raccoon | dolphin | turtle | crab | ibis | fish
//   action   idle | takeoff | flying | dive | swim | roll | basking | sliding | leaping | feeding | silhouette | group
//   where    flats | mangroves | boardwalk | spring | sandbar | bay | outpost
//   when     any | day | sunrise | sunset | dusk | night | storm | rain
//   reward   { cash } | { outfit } | { filter } | { badge }

export const ALBUM = [
  {
    id: 'gator_basking', title: 'Sun Lounger', subject: 'gator', action: 'basking', where: 'flats', when: 'day',
    hint: 'Gators bask on the mudbanks. Come in slow and quiet.',
    note: 'An alligator can lie still for hours. Professional nappers.',
    reward: { cash: 250 }, rarity: 1,
  },
  {
    id: 'gator_slide', title: 'Slip Away', subject: 'gator', action: 'sliding', where: 'flats', when: 'any',
    hint: 'Get a little too close and a gator slides into the water.',
    note: 'Gators would rather leave than meet you. Same, honestly.',
    reward: { cash: 300 }, rarity: 2,
  },
  {
    id: 'spoonbill_liftoff', title: 'Pink Liftoff', subject: 'spoonbill', action: 'takeoff', where: 'flats', when: 'any',
    hint: 'Spoonbills lift off when something passes by. Be ready.',
    note: 'They swing that spoon-shaped bill side to side to catch shrimp.',
    reward: { filter: 'vhs' }, rarity: 2,
  },
  {
    id: 'spoonbill_group', title: 'Pink Committee', subject: 'spoonbill', action: 'group', where: 'flats', when: 'sunset',
    hint: 'The whole flock, feeding together at sunset.',
    note: 'A group of spoonbills is a bowl. Probably.',
    reward: { outfit: 'safari' }, rarity: 2,
  },
  {
    id: 'heron_rail', title: 'Railing Inspector', subject: 'heron', action: 'idle', where: 'boardwalk', when: 'any',
    hint: 'Herons stand guard on the boardwalk railings.',
    note: 'A great blue heron can stand still longer than a ranger on her break.',
    reward: { cash: 200 }, rarity: 1,
  },
  {
    id: 'pelican_dive', title: 'Bombs Away', subject: 'pelican', action: 'dive', where: 'bay', when: 'day',
    hint: 'Pelicans fold up and plunge for fish out in the bay.',
    note: 'Brown pelicans dive from up to twenty metres. Belly flop champions.',
    reward: { badge: 'Sharp Shooter' }, rarity: 2,
  },
  {
    id: 'manatee_swim', title: 'Sea Cow Cruise', subject: 'manatee', action: 'swim', where: 'mangroves', when: 'any',
    hint: 'Manatees graze slowly in the quiet mangrove channel.',
    note: 'Manatees munch about a tenth of their weight in greens a day.',
    reward: { outfit: 'ranger' }, rarity: 2,
  },
  {
    id: 'panther_silhouette', title: 'Ghost of the Marsh', subject: 'panther', action: 'silhouette', where: 'boardwalk', when: 'dusk',
    hint: 'Rarely seen. Watch the clearing by the tower as the light goes.',
    note: 'The rarest cat on the coast. You were lucky, and quiet.',
    reward: { filter: 'sepia' }, rarity: 3,
  },
];
