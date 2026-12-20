// The chapter shares the camera, thumbnails and existing extensible park.album save dictionary.
import { LANDMARKS } from '../world/palisade.js';

export const PHOTO_SPOTS = [
  ...LANDMARKS.overlooks.map(p => ({ ...p })),
  { id: 'balcony', name: 'Observatory Balcony', x: 701.8, y: 33.2, z: -40 },
  { id: 'cove', name: 'South Cove', x: 540, y: 0, z: 170 },
  { id: 'garden', name: 'Villa Garden', x: 612, y: 14, z: 115 },
];
const page = (id, title, subject, action, where, when, hint, note) => ({
  id: 'pal_' + id, title, subject, action, where, when, hint, note,
  chapter: 'Palisade', reward: { cash: 300 }, rarity: when === 'any' ? 1 : 2,
});
export const PALISADE_ALBUM = [
  page('dive', 'Cove Express', 'osprey', 'dive', 'cove', 'day', 'Wait at South Cove for the osprey to dive.', 'Lunch comes with a sea view.'),
  page('nest', 'Radio Rooftop', 'osprey', 'nest', 'mast', 'any', 'Look up at the radio mast between fishing trips.', 'The highest address on the dial.'),
  page('stoop', 'Cliff Courier', 'falcon', 'stoop', 'bluff', 'any', 'Watch the north cliff from the overlook.', 'This courier takes the direct route.'),
  page('sun', 'Wall Warmer', 'iguana', 'sunbathing', 'terrace', 'day', 'Keep back from the sunny terrace wall.', 'A limestone lounge with no booking fee.'),
  page('tuck', 'Do Not Disturb', 'tortoise', 'tucked', 'lawn', 'any', 'Approach a lawn tortoise, then give it space.', 'Home is wherever the shell is.'),
  page('swirl', 'Garden Confetti', 'monarch', 'swirl', 'garden', 'day', 'Find the drifting cloud beside the villas.', 'The garden throws its own little parade.'),
  page('flock', 'Last Light Patrol', 'swallow', 'flock', 'bluff', 'dusk', 'The north bluff fills with swallows at dusk.', 'One last lap before lights out.'),
  page('pod', 'Cove Company', 'dolphin', 'swim', 'cove', 'any', 'Look out to sea from the South Cove jetty.', 'A familiar pod, a new stretch of coast.'),
  page('sunset', 'Balcony Gold', 'vista_sunset', 'view', 'balcony', 'sunset', 'Face west from the observatory balcony at sunset.', 'The evening broadcast is in gold.'),
  page('cinema', 'Midnight Matinee', 'vista_cinema', 'view', 'west', 'night', 'Look toward the Drive-In from Sunset Bluff after dark.', 'The best back row in town.'),
  page('bridge', 'Across the Channel', 'vista_bridge', 'view', 'north', 'any', 'Frame the viaduct and old town from the north deck.', 'Two shores, one long ribbon of light.'),
  page('skyline', 'Coast to Coast', 'vista_skyline', 'view', 'summit', 'any', 'Face the old town from South Summit Overlook.', 'Room for the whole coast in one frame.'),
];
export const PALISADE_REWARD = { cash: 1500, badge: 'Palisade Naturalist', filter: 'instant' };
export const PALISADE_CHAPTER = { pages: PALISADE_ALBUM, reward: PALISADE_REWARD };
export const VISTAS = [
  { spot: 'balcony', species: 'vista_sunset', x: 300, y: 32, z: -40 },
  { spot: 'west', species: 'vista_cinema', x: 585, y: 22, z: 14 },
  { spot: 'north', species: 'vista_bridge', x: 380, y: 8, z: 53 },
  { spot: 'summit', species: 'vista_skyline', x: 400, y: 45, z: 20 },
];
export function palisadeVistas(game) {
  const p = game.camera.position;
  return VISTAS.filter(v => {
    const s = PHOTO_SPOTS.find(s => s.id === v.spot);
    return Math.hypot(p.x - s.x, p.z - s.z) < 9 && Math.abs(p.y - s.y - 1.6) < 5;
  }).map(v => ({ ...v, chapter: 'Palisade', where: v.spot, tags: ['view'], size: 70 }));
}
