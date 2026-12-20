// Tidewell contributes data to the shared photo album when the district is wired.
import { TIDEWELL } from '../world/tidewell.js';

const { anchors, groundY } = TIDEWELL;
const chapter = 'Tidewell';
const pin = (id, name, y = groundY) => {
  const [x, z] = anchors[id];
  return { id, name, x, y, z };
};

export const TIDEWELL_PHOTO_SPOTS = [
  pin('inletHead', 'Inlet Head'),
  pin('auctionSteps', 'Auction Steps'),
  pin('southWash', 'South Wash'),
  pin('breezeway', 'Court Breezeway'),
  { ...pin('gallery', 'Tower Gallery', anchors.galleryY), reserved: true },
];

export const TIDEWELL_VISTAS = [
  { spot: 'inletHead', species: 'vista_tw_hull', x: -520, y: 3, z: 370.5, size: 3 },
  { spot: 'southWash', species: 'vista_tw_sunset', x: -550, y: 2, z: 488, size: 16 },
  { spot: 'breezeway', species: 'vista_tw_tank', x: -356, y: 24, z: 396, size: 15 },
  { spot: 'gallery', species: 'vista_tw_lift', x: -650, y: 12, z: 360, size: 25 },
];

const page = (id, title, subject, action, where, when, hint, note) => ({
  id: 'tw_' + id, title, subject, action, where, when, hint, note, chapter,
  reward: { cash: 300 }, rarity: when === 'any' ? 1 : 2,
});
export const TIDEWELL_ALBUM = [
  page('pile', 'First on the Pile', 'pelican', 'pile', 'inletHead', 'any', 'From Inlet Head, look north at the green piles.', 'Best seat on the quay, if you can fit the bill.'),
  page('preen', 'Feathers in Order', 'pelican', 'preen', 'inletHead', 'day', 'Watch the inlet piles by day and give the birds room to preen.', 'Even the dock crew dresses for the auction.'),
  page('lift', 'Northbound', 'pelican', 'lift', 'inletHead', 'any', 'Follow a pelican as it lifts north over the inlet.', 'No timetable. Plenty of legroom.'),
  page('skim', 'Just a Sip', 'skimmer', 'skim', 'southWash', 'day', 'Look along the wash from shore for a skimmer flying low by day.', 'Lunch is whatever gets caught in the bill.'),
  page('bank', 'Out for a Turn', 'skimmer', 'bank', 'southWash', 'dusk', 'At dusk, follow a skimmer as it turns out to sea.', 'One last turn before the lights come on.'),
  page('roost', 'Rock Seats', 'skimmer', 'roost', 'southWash', 'any', 'Zoom in on the outer rocks beyond South Wash.', 'The sea keeps their seats warm.'),
  page('wave', 'A Small Hello', 'hermitCrab', 'wave', 'auctionSteps', 'day', 'Stand back at Auction Steps and zoom in by day.', 'That claw could put in a bid all on its own.'),
  page('hide', 'Shell Service', 'hermitCrab', 'hide', 'auctionSteps', 'any', 'Watch for a crab to tuck in before it slips below the boards.', 'The shop closes whenever the door feels like it.'),
  page('hull', 'On the Ways', 'vista_tw_hull', 'view', 'inletHead', 'any', 'Face south from Inlet Head and frame the bow on the ways.', 'The paint is halfway to sea.'),
  page('sunset', 'Last Load', 'vista_tw_sunset', 'view', 'southWash', 'sunset', 'Face west along the waterfront at sunset.', 'The last load goes home in gold.'),
  page('tank', 'Night Shift', 'vista_tw_tank', 'view', 'breezeway', 'night', 'Look north-east from the Court Breezeway after dark.', 'One amber light for everybody still on the clock.'),
  page('lift_view', 'Opening Time', 'vista_tw_lift', 'view', 'gallery', 'any', 'The tower gallery view toward the Lagoon lift is reserved.', 'The leaves can be up or down. The view holds either way.'),
];

export const TIDEWELL_REWARD = { cash: 1500, badge: 'Early Riser' };
export const TIDEWELL_CHAPTER = { pages: TIDEWELL_ALBUM, reward: TIDEWELL_REWARD };

// The shared camera still owns framing, zoom, occlusion and time checks. A small
// eye radius keeps the near hull sight on its approach and outside the ways.
export function tidewellVistas(game) {
  const p = game.camera.position;
  return TIDEWELL_VISTAS.filter(v => {
    const s = TIDEWELL_PHOTO_SPOTS.find(spot => spot.id === v.spot);
    const radius = s.id === 'inletHead' ? 2.5 : 5;
    return !s.reserved && Math.hypot(p.x - s.x, p.z - s.z) < radius && Math.abs(p.y - (s.y + 1.6)) < 2;
  }).map(v => ({ ...v, chapter, where: v.spot, tags: ['view'] }));
}
