// Address search boxes and neighbourhoods are available without loading any world builder.
// A boot hook binds the existing world data (or a new district module) once per game.
import { DISTRICTS, NEIGHBOURHOODS } from './addresses.js';
import { TIDEWELL_REGION } from './tidewell.js';
import { zoneFor } from './addressZones.js';

const budgets = {
  S: { calls: 4, triangles: 30000, geometryBytes: 2000000, buildMs: 40 },
  M: { calls: 7, triangles: 80000, geometryBytes: 5000000, buildMs: 100 },
  L: { calls: 10, triangles: 160000, geometryBytes: 9000000, buildMs: 200 },
};
const grids = Object.freeze(['drive', 'walk', 'boat', 'air']);

function district(key, size, cull, boot, memory = key) {
  const address = DISTRICTS.find(a => a.district === key);
  if (!address) throw Error('Missing district address: ' + key);
  return Object.freeze({
    ...address, zone: zoneFor(address), neighbourhoods: Object.freeze(NEIGHBOURHOODS.filter(n => n.parentId === address.id)),
    bootName: key === 'old' ? 'town' : key, boot, memory, nav: grids,
    size, budget: Object.freeze(budgets[size]), cull: Object.freeze(cull),
  });
}

// Keep scene and registration order independent of the atlas order. Show/hide use
// the original hysteresis. Finish the fade before detail can disappear on either leg.
export const REGION = Object.freeze([
  district('old', 'L', { show: 380, hide: 420, start: 360, end: 380 }, c => c.town(), 'oldTown'),
  district('key', 'L', { show: 380, hide: 420, start: 360, end: 380 }, c => c.key(), 'solano'),
  district('park', 'L', { show: 300, hide: 330, start: 270, end: 300 }, c => c.park(), 'sawgrass'),
  district('palisade', 'L', { show: 355, hide: 365, start: 290, end: 350 }, c => c.palisade()),
  district('lantern', 'M', { show: 300, hide: 300, start: 260, end: 300 }, c => c.lantern()),
  district(TIDEWELL_REGION.district, TIDEWELL_REGION.size, TIDEWELL_REGION.cull, c => c.tidewell()),
]);
