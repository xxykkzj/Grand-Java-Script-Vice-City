// Atlas IDs identify the owner even where district search bounds overlap.
// Site IDs are shared with cityWeek and the street routines.
import { REGION } from './region.js';
import { TIDEWELL } from './tidewell.js';

const sites = {
  O: {
    sunburst: { lot: 'bodega', stopX: -75 },
    spinwash: { lot: 'diner', stopX: 65 },
    prism: { place: 'club' },
    flamingo: { place: 'bar' },
    promenade: { neighbourhood: 'O5' },
  },
  K: {
    // Outward offsets in keyCity: deco doors, centre shutter, bait shop door marker.
    mirabel: { building: 'Hotel Mirabel', out: 1.46 },
    tradewind: { building: 'Tradewind Docks', out: 0.08 },
    starboard: { building: 'Starboard Marina', out: 0.35 },
  },
  T: {
    twYard: { counter: 'twYard', yaw: 0 },
    exchange: { counter: 'twMarket', yaw: 0, gathering: 'auctionSteps', cover: TIDEWELL.plots.market[3] + 0.65 },
    twCourt: { counter: 'twCourt', yaw: Math.PI },
    twWindow: { counter: 'twBurger', yaw: 0 },
  },
};

function point(x, z, yaw) {
  return [x, z, yaw].every(Number.isFinite) ? Object.freeze({ x, z, yaw }) : null;
}

// Streetscape can move a shelter up to 8 m along the avenue, or omit it.
// Never borrow a stop from the other avenue or invent one at the target.
function backStop(stops, target) {
  const stop = stops?.find(([x, z]) => z === -77.9 && Math.abs(x - target) <= 8);
  return stop ? point(...stop) : null;
}

function entrance(layout, spec) {
  if (spec.lot) {
    // The diner shares its lot with the laundry. Its 'venue' door stays separate.
    const lot = layout?.backRow?.find(b => b.type === spec.lot);
    const d = lot?.doors?.find(d => d.kind === 'door');
    return d && point(d.x, d.z, d.yaw);
  }
  if (spec.place) {
    const b = layout?.places?.[spec.place]?.b;
    return b && point(b.cx, b.z1, 0);
  }
  // keyCity uses the street exit's facing for the central bay. The door's
  // own x,z are on the roof and the exit is set back from the threshold.
  const b = layout?.buildings?.find(b => b.name === spec.building);
  const yaw = b?.door?.out?.yaw;
  if (!Number.isFinite(yaw)) return null;
  return point(b.cx + Math.round(Math.sin(yaw)) * (b.w / 2 + spec.out),
    b.cz + Math.round(Math.cos(yaw)) * (b.d / 2 + spec.out), yaw);
}

// Call once after district registration. Only copy coordinates, never buildings,
// scene handles or generators. A missing shelter still allows arrival on foot.
export function resolveLifeSites(L) {
  const resolved = {};
  for (const region of REGION) {
    const list = sites[region.id];
    if (!list) continue;
    const layout = region.district === 'old' ? L : L[region.district];
    for (const [id, spec] of Object.entries(list)) {
      const owner = { id, regionId: region.id, bootName: region.bootName };
      if (spec.counter) {
        const anchor = TIDEWELL.anchors[spec.counter];
        const [x, z] = anchor;
        const door = point(x, z, spec.yaw);
        resolved[id] = Object.freeze(spec.gathering
          ? { ...owner, door, stop: null, anchor: TIDEWELL.anchors[spec.gathering], coveredCounter: point(x, spec.cover, spec.yaw) }
          : { ...owner, door, stop: null, anchor });
        continue;
      }
      if (spec.neighbourhood) {
        // Locator only. The dawn routine owns the checked running line.
        const area = region.neighbourhoods.find(n => n.id === spec.neighbourhood);
        if (area) resolved[id] = Object.freeze({ ...owner, anchor: area.map.anchor });
        continue;
      }
      const door = entrance(layout, spec);
      if (!door) continue;
      const stop = spec.stopX == null ? null : backStop(layout.busStops, spec.stopX);
      resolved[id] = Object.freeze({ ...owner, door, stop });
    }
  }
  return Object.freeze(resolved);
}

// Query live T-039 state on each path request. Steps clear before shadows
// and buffer warming finish. Attachment and visibility can change independently.
export function pathSite(resolved, districts, id) {
  const site = resolved[id];
  if (!site) return null;
  const entry = districts?.byName?.[site.bootName];
  if (entry?.region?.id !== site.regionId || !entry.on || entry.steps || entry.work ||
      !entry.group?.parent || !entry.group.visible) return null;
  return site;
}
