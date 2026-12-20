// D-008 §3: address membership and anchors are available before detail attaches.
import * as catalog from 'i18n:zh';
import { getAddress } from './addresses.js';
import { resolveAddress } from './addressZones.js';
import { onRoad } from './layout.js';
import { CHERRY_TREE } from './key.js';
import { LANTERN, LANTERN_KEY, tidewellRoad } from './links.js';
import { LANDMARKS as HEADLAND } from './palisade.js';
import { OUTPOST, SPRING, TOWER } from './park.js';
import { WHEEL } from './pier.js';
import { surfaceAt } from './sea.js';
import { TIDEWELL } from './tidewell.js';

const crossingIds = new Set(['O9', 'P1', 'S1', 'L3', 'L4', 'L5', 'L6', 'L7']);
const deckIds = new Set(['O7', 'O8', 'K10', 'P5', ...crossingIds]);
const zh = Object.values(catalog)[0];
const streetAliases = {
  'Main Street': '主街',
  'Market Road': '市场路',
  'Shift Loop': '轮班环路',
};

// Only anchors with released counterparts belong here. An anchor is a bearing,
// even when the destination needs a different mode of travel.
const landmarks = [
  ['driftwood', 'Driftwood Pier', { x: 40, z: 233 }],
  ['wheel', 'Starlight Wheel', WHEEL],
  ['cherry', 'Cherry Dream Tree', CHERRY_TREE],
  ['outpost', 'Ranger Outpost', OUTPOST],
  ['firewatch', 'Firewatch Tower', TOWER],
  ['spring', 'Crystal Springs', SPRING],
  ['drive-in', 'Starlite Drive-In', HEADLAND.driveIn],
  ['observatory', 'Wave 86 FM Observatory', HEADLAND.observatory],
  ['lantern-diner', 'Lantern Diner', LANTERN_KEY.diner, 1, '灯湾餐厅'],
  ...[
    ['twYard', 'Tidewell Repair Yard', '潮井修船厂'],
    ['twMarket', 'Tidewell Fish Exchange', '潮井鱼市'],
    ['tank', 'Tidewell Water Tower', '潮井水塔'],
    ['twCourt', 'First Light Motor Court', '晨光里汽车旅馆'],
    ['twBurger', 'Tank Burger', '水塔汉堡'],
  ].map(([id, name, alias]) => {
    const [x, z] = TIDEWELL.anchors[id];
    return [id, name, { x, z }, 2, alias];
  }),
];

function nearest(x, z, entries) {
  let best = null;
  for (const [id, name, point, , aliasZh] of entries) {
    const dx = point.x - x, dz = point.z - z, m = Math.hypot(dx, dz);
    if (!best || m < best.m || (m === best.m && id < best.id)) {
      best = { id, name, aliasZh, m, bearing: m ? (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360 : null };
    }
  }
  return best;
}

function streetAt(x, z, address, surface) {
  if (surface === 'water') return null;
  const { district, neighbourhood, name } = address;
  if (crossingIds.has(neighbourhood)) return name;
  if (district === 'tidewell') {
    if (onRoad(x, z) === LANTERN) return 'Main Street';
    const road = tidewellRoad(x, z);
    if (road?.pts === TIDEWELL.streets.market.pts) return 'Market Road';
    if (road?.pts === TIDEWELL.streets.loop.pts) return 'Shift Loop';
    return road || onRoad(x, z, TIDEWELL.streets.main.walk) === LANTERN ? 'Main Street' : null;
  }
  // Include the sidewalk that serves the street doors.
  const road = onRoad(x, z) || onRoad(x, z, 4);
  if (!road || (surface === 'land' && road === LANTERN && district !== 'lantern')) return null;
  return road.name.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function where(game, x, z, options = {}) {
  const actor = x === undefined && z === undefined;
  const room = actor && game.inside;
  const entrance = room && (room.up ? game.places.byKey(room.up) : room);
  const point = entrance || game.focus();
  x ??= point.x;
  z ??= point.z;
  const entries = game.districts.entries;
  const released = Math.max(...entries.map(e => e.region.phase));
  const phase = Number.isFinite(options.phase) ? Math.max(1, Math.min(released, options.phase)) : released;
  const chinese = /^zh(?:-|$)/i.test(options.lang ?? document.documentElement.lang);
  const label = (name, alias) => chinese && name ? alias ?? zh[name] ?? zh[name.toUpperCase()] ?? name : name;
  const localized = item => item && { id: item.id, name: label(item.name, item.aliasZh), m: item.m, bearing: item.bearing };

  const wet = actor && !entrance && (game.vehicle?.boat || game.swim.wet || point.y <= surfaceAt());
  let surface = options.surface ?? (wet ? 'water' : undefined);
  let address = resolveAddress(x, z, surface);
  let district = entries.find(e => e.region.district === address.district && e.region.phase <= phase);
  if (address.district && !district) {
    surface = 'water';
    address = resolveAddress(x, z, surface);
    district = entries.find(e => e.region.district === address.district && e.region.phase <= phase);
  }
  surface ??= !district || address.neighbourhood === 'S9' || address.neighbourhood === 'S6' ? 'water'
    : deckIds.has(address.neighbourhood) && resolveAddress(x, z, 'land').neighbourhood !== address.neighbourhood ? 'deck' : 'land';

  const doors = surface === 'water' || !district ? [] : game.places.list.filter(p =>
    (!p.home || game.homes.owned(p.key) || game.story.opens?.(p.key)) &&
    resolveAddress(p.x, p.z).district === address.district);
  const door = entrance ? nearest(x, z, [[entrance.key, entrance.name, entrance]]) :
    nearest(x, z, doors.map(p => [p.key, p.name, p]));
  const sights = [...landmarks, ['sunbowl', 'Sunbowl Stadium', { x: game.L.key.stadium.cx, z: game.L.key.stadium.cz }],
    ['spire', game.L.venues.spire.name, game.L.venues.spire]];
  const enabled = sights.filter(([, , , since = 1]) => since <= phase);
  const sight = nearest(x, z, enabled);
  const localSight = nearest(x, z, enabled.filter(([id, , p]) =>
    (surface !== 'water' || id === 'spring') && address.neighbourhood &&
    resolveAddress(p.x, p.z, surface).neighbourhood === address.neighbourhood));
  const street = streetAt(x, z, address, surface);
  const place = room ? label(room.name) : door?.m <= 3 ? label(door.name) :
    localSight?.m <= 12 ? label(localSight.name, localSight.aliasZh) :
    deckIds.has(address.neighbourhood) && surface === 'deck' ? label(address.name, address.aliasZh) : null;
  const districtName = district && getAddress(district.region.id);
  return {
    ...address,
    name: label(address.name, address.aliasZh),
    districtName: districtName ? label(districtName.name, districtName.aliasZh) : null,
    street: label(street, streetAliases[street]),
    place,
    nearest: localized(sight),
    door: localized(door),
    surface,
    ready: district ? !!district.group.parent : true,
  };
}
