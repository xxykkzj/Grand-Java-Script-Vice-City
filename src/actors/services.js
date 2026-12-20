// Road services borrow live fleet slots. Only the short pull-in owns a bay;
// a car waiting at a signal or bridge has an itinerary but holds no kerb space.
import { clamp, segBlocked } from '../core/util.js';
import { shiftDay } from '../game/cityWeek.js';
import { disabled } from '../game/damage.js';
import { pathSite, resolveLifeSites } from '../world/lifeSites.js';

const PLANS = [
  { id: 'delivery', type: 'delivery', hours: [7, 10], sites: ['sunburst'], dwell: 6 },
  { id: 'bus', type: 'bus', hours: [5, 23], sites: ['sunburst', 'spinwash'], dwell: 5 },
  { id: 'taxi', type: 'taxi', hours: [19, 2], sites: ['prism', 'mirabel'], dwell: 4 },
  { id: 'patrol', type: 'sedan', hours: [12, 14], sites: ['starboard', 'tradewind'], dwell: 3 },
];

const along = (e, x, z) => (x - e.x0) * e.dx + (z - e.z0) * e.dz;
const smooth = x => x * x * (3 - 2 * x);

// A straight section at the stop leaves the doors parallel to the kerb.
// The same curve is used for clearance sampling and rail movement.
export function pullIn(bay, s) {
  const u = s < bay.s ? (s - bay.start) / (bay.s - bay.flat - bay.start)
    : (bay.end - s) / (bay.end - bay.s - bay.flat);
  return bay.offset * smooth(clamp(u, 0, 1));
}

function routes(bay) {
  const costs = new Map([[bay.edge, 0]]), exits = new Map(), pending = [bay.edge];
  while (pending.length) {
    pending.sort((a, b) => costs.get(b) - costs.get(a));
    const next = pending.pop();
    for (const edge of next.from.ins) {
      const reverse = edge.from === next.to;
      const cost = costs.get(next) + next.len + (reverse ? 160 : 0);
      if (cost >= (costs.get(edge) ?? Infinity)) continue;
      costs.set(edge, cost);
      exits.set(edge, next);
      if (!pending.includes(edge)) pending.push(edge);
    }
  }
  // A car already beyond the stop has to go round again.
  exits.set(bay.edge, bay.edge.to.exits.reduce((best, edge) => {
    const cost = e => (costs.get(e) ?? Infinity) + e.len + (e.to === bay.edge.from ? 160 : 0);
    return !best || cost(edge) < cost(best) ? edge : best;
  }, null));
  return exits;
}

function clearPath(bay, spec, L) {
  const e = bay.edge, radius = spec.w / 2 + 0.15;
  const p = { x: 0, z: 0 };
  for (let s = bay.start; s <= bay.end + 0.5; s += 0.5) {
    const lat = pullIn(bay, s);
    const slope = (pullIn(bay, s + 0.1) - pullIn(bay, s - 0.1)) / 0.2;
    const yaw = Math.atan2(e.dx - e.dz * slope, e.dz + e.dx * slope);
    for (const fore of [0, spec.len / 2 - radius, radius - spec.len / 2]) {
      const x = e.x0 + e.dx * s - e.dz * lat + Math.sin(yaw) * fore;
      const z = e.z0 + e.dz * s + e.dx * lat + Math.cos(yaw) * fore;
      p.x = x; p.z = z;
      if (segBlocked(x - radius, z, x + radius, z, L.solids) ||
          segBlocked(x, z - radius, x, z + radius, L.solids) ||
          L.props.collide(p, radius, 0.3)) return false;
    }
  }
  return true;
}

export function createServices(R, vehicles, grid, game) {
  const sites = resolveLifeSites(game.L);
  const plans = PLANS.map(p => ({ ...p, bays: new Map(), car: null, target: null, index: 0,
    completed: 0, pickups: 0, skipped: 0, interruptions: {}, retry: 0 }));
  let elapsed = 0, dispatchAt = 0;
  const reserved = new Map();

  function berth(plan, site) {
    if (plan.bays.has(site.id)) return plan.bays.get(site.id);
    const spec = vehicles.VTYPES[plan.type], shelter = plan.id === 'bus' ? site.stop : site.door;
    if (!shelter) { plan.bays.set(site.id, null); return null; }
    const lot = plan.id === 'delivery' ? game.L.backRow.find(b => b.type === 'bodega') : null;
    if (plan.id === 'delivery' && !lot) return null;
    const approaches = R.edges.filter(e => e.dz === 0 &&
      (shelter.z - e.z0) * e.dx > 0 && Math.abs(shelter.z - e.z0) < 90 &&
      along(e, shelter.x, shelter.z) > 0 && along(e, shelter.x, shelter.z) < e.len)
      .sort((a, b) => Math.abs(shelter.z - a.z0) - Math.abs(shelter.z - b.z0));
    for (const e of approaches.slice(0, 1)) {
      // Back Avenue 2's buses pull to the edge of the carriageway. The
      // boulevard already has an outer parking lane. The van uses the
      // roadside edge of the bodega apron, clear of the pump islands.
      const z = lot ? lot.z1 - 1.75 : e.z0 + e.dx * (e.hw - e.off - spec.w / 2 - 0.13);
      const offset = (z - e.z0) * e.dx;
      const flat = plan.id === 'bus' ? 1 : 0.8;
      const leads = lot ? [14, 12, 16] : [plan.id === 'bus' ? 13 : 9];
      const offsets = lot ? [-6, -7, -8, -5, -4, 0] : plan.id === 'bus' ? [2, 0, -2, 5, 8, 10, -5] : [0, 5, -5, 10, -10];
      for (const lead of leads) for (const dx of offsets) {
        const x = shelter.x + dx, s = along(e, x, z);
        const bay = { site: site.id, x, z, edge: e, s, offset, flat, start: s - lead, end: s + lead };
        if (lot && (x < lot.x0 + 4 || x > lot.x1 - 4)) continue;
        if (bay.start < spec.len / 2 + 0.5 || bay.end > e.len - spec.len / 2 - 0.5) continue;
        if (!clearPath(bay, spec, game.L)) continue;
        bay.exits = routes(bay);
        plan.bays.set(site.id, bay);
        return bay;
      }
    }
    plan.bays.set(site.id, null);
    return null;
  }

  function unreserve(plan) {
    if (reserved.get(plan.target) === plan) reserved.delete(plan.target);
    // A wave is an existing pedestrian routine. Keep its timer only while
    // the cab is stopped and return it to the routine on every exit.
    if (plan.rider?.member && plan.rider.member === plan.rider.ped.routine) {
      plan.rider.member.hold = plan.rider.hold;
    }
    plan.rider = null;
  }

  function leaveBay(car) {
    const ai = car.ai;
    if (!ai?.bay) return;
    if (ai.s <= ai.bay.start) ai.bay = null;
    else ai.bay.stop = false;
  }

  function finish(plan, reason) {
    const { car } = plan;
    unreserve(plan);
    leaveBay(car);
    if (reason) plan.interruptions[reason] = (plan.interruptions[reason] || 0) + 1;
    plan.target = null;
    if (car.roadService === plan) car.roadService = null;
    plan.car = null;
    plan.retry = elapsed + 1;
  }

  function release(c, reason) {
    if (c.roadService) finish(c.roadService, reason);
  }

  const nearby = site => Math.hypot(site.x - game.focus().x, site.z - game.focus().z) <= 155;
  const blockedByChase = c => game.wanted >= 2 || c?.ai?.chase && !c.ai.chase.off || c?.ai?.pursuit;
  const eligible = (c, plan) => c.type === plan.type && (plan.id === 'patrol' ? c.police : c.traffic && !c.police)
    && !c.off && !c.driven && !c.jacking && !c.sink && !c.evtCar && !disabled(c) &&
    c.ai && !c.ai.hold && !c.ai.getaway && !c.ai.recover && !c.ai.bay && !(c.ai.stun > 0) && !blockedByChase(c);

  function setTarget(plan, clock) {
    // Start the two commuter runs at Sunburst around the advertised times.
    if (plan.id === 'bus') {
      const minute = clock.hour * 60;
      const trip = [410, 1270].find(m => Math.abs(minute - m) < 5);
      if (trip && plan.trip !== clock.day * 1440 + trip) {
        plan.trip = clock.day * 1440 + trip;
        plan.index = 0;
      }
    }
    for (let i = 0; i < plan.sites.length; i++) {
      const id = plan.sites[(plan.index + i) % plan.sites.length];
      const site = pathSite(sites, game.districts, id);
      if (!site || !nearby(site.stop || site.door)) continue;
      const bay = berth(plan, site);
      if (bay) { plan.target = bay; return; }
    }
  }

  function update(dt) {
    elapsed += dt;
    const clock = { day: game.env.day, hour: game.env.tod };
    const dispatch = elapsed >= dispatchAt;
    if (dispatch) dispatchAt = elapsed + 0.5;
    for (const plan of plans) {
      const owner = shiftDay(clock, ...plan.hours), c = plan.car;
      if (dispatch) plan.demand = null;
      if (c) {
        if (!c.ai || c.off || c.driven || c.jacking || c.ai.hold) finish(plan, 'takeover');
        else if (disabled(c) || c.sink || c.ai.stun > 0 || c.ai.recover) finish(plan, 'damage');
        else if (blockedByChase(c) || c.evtCar || c.ai.getaway) finish(plan, 'chase');
        else if (owner !== plan.owner || game.inside || game.busy ||
            plan.target && (!nearby(plan.target) || !pathSite(sites, game.districts, plan.target.site))) finish(plan, 'closed');
        else if (dispatch && !plan.target && !c.ai.bay && elapsed >= plan.retry) {
          setTarget(plan, clock);
          if (!plan.target) finish(plan, 'closed');
        }
        continue;
      }
      if (!dispatch || owner === null || game.inside || game.busy || game.wanted >= 2 ||
          elapsed < plan.retry || plan.delivered === owner) continue;
      setTarget(plan, clock);
      if (!plan.target) continue;
      let best = 320;
      for (const candidate of vehicles.cars) {
        if (!eligible(candidate, plan) || candidate.roadService) continue;
        const d = Math.hypot(candidate.x - plan.target.x, candidate.z - plan.target.z);
        if (d < best) { best = d; plan.car = candidate; }
      }
      if (plan.car) {
        plan.owner = owner;
        plan.bridge = false;
        plan.demand = null;
        plan.car.roadService = plan;
      } else { plan.demand = plan.target; plan.target = null; }
    }
  }

  function occupied(c, bay) {
    const e = bay.edge;
    let blocked = false;
    grid.query(bay.x, bay.z, c.len / 2 + 8, o => {
      if (o === c || o.off || o.y > 2) return;
      const dx = o.x - bay.x, dz = o.z - bay.z;
      const forward = Math.abs(dx * e.dx + dz * e.dz), side = Math.abs(dz * e.dx - dx * e.dz);
      const cos = o.isPed ? 0 : Math.abs(Math.cos(o.yaw) * e.dz + Math.sin(o.yaw) * e.dx);
      const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
      const length = o.isPed ? 0.35 : (o.len || 4.4) / 2;
      const width = o.isPed ? 0.35 : (o.spec?.w || 2) / 2;
      if (forward < c.len / 2 + cos * length + sin * width + 0.4 &&
          side < c.spec.w / 2 + sin * length + cos * width + 0.12) blocked = true;
    });
    if (blocked) return true;
    for (const b of reserved.keys()) if (b !== bay && Math.hypot(b.x - bay.x, b.z - bay.z) < 8) return true;
    return false;
  }

  function wave(bay) {
    const crowd = game.peds;
    const ped = crowd?.peds.find(p => !p.off && p.routine?.group.plan.kind === 'night' &&
      p.routine.gesture === 'wave' && Math.abs(p.x - bay.x) < 10 && Math.abs(p.z - bay.z) < 26);
    return ped || (bay.site === 'mirabel' ? crowd?.walkers(bay.x, bay.z, 3, 17)[0]?.[1] : null);
  }

  function nextStop(plan, reason) {
    unreserve(plan);
    const { car, target } = plan;
    leaveBay(car);
    plan.index = (plan.sites.indexOf(target.site) + 1) % plan.sites.length;
    if (reason) {
      plan.skipped++;
      plan.interruptions[reason] = (plan.interruptions[reason] || 0) + 1;
    }
    plan.target = null;
    plan.retry = elapsed + (plan.id === 'delivery' ? 12 : 1);
  }

  function limit(c, dt, bridge) {
    const { ai, roadService: plan } = c;
    if (ai.bay && ai.s >= ai.bay.end) ai.bay = null;
    if (!plan?.target || ai.inConn) return Infinity;
    if (bridge !== null) {
      if (!plan.bridge) {
        plan.bridge = true;
        plan.interruptions.bridge = (plan.interruptions.bridge || 0) + 1;
        unreserve(plan);
        if (ai.bay?.stop) nextStop(plan);
      }
      return Infinity;
    }
    plan.bridge = false;
    const bay = plan.target;
    if (ai.edge !== bay.edge) return Infinity;
    if (!ai.bay && ai.s >= bay.start) return Infinity;
    if (!ai.bay && ai.s < bay.start - 8) return Infinity;
    if (elapsed >= plan.checkAt || !ai.bay) {
      plan.checkAt = elapsed + 0.25;
      if (occupied(c, bay)) { nextStop(plan, 'blocked'); return ai.bay ? 0 : Infinity; }
    }
    if (!ai.bay) {
      reserved.set(bay, plan);
      ai.bay = { ...bay, stop: true, remaining: plan.dwell };
    }
    const d = bay.s - ai.s;
    if (d > 0.001 || ai.speed > 0.05) return Math.min(5, Math.sqrt(Math.max(0, d) * 8));
    if (plan.id === 'taxi' && !plan.rider) {
      const ped = wave(bay);
      if (ped) {
        const member = ped.routine;
        plan.rider = { ped, member, hold: member?.hold };
        if (member) member.hold = Infinity;
      }
    }
    ai.bay.remaining -= dt;
    if (ai.bay.remaining > 0) return 0;

    plan.completed++;
    if (plan.id === 'bus') game.peds?.routines.serve(bay.site);
    if (plan.id === 'taxi' && plan.rider && !plan.rider.ped.off &&
        plan.rider.ped.routine === plan.rider.member && Math.abs(plan.rider.ped.x - bay.x) < 12 &&
        Math.abs(plan.rider.ped.z - bay.z) < 26) {
      plan.pickups++;
      plan.rider.hold = 0;
    }
    if (plan.id === 'delivery') {
      plan.delivered = plan.owner;
      finish(plan);
    } else nextStop(plan);
    return 0;
  }

  return {
    update, release, limit, exit: (c, e) => c.roadService?.target?.exits.get(e),
    requestedType: (x, weights) => plans.find(p => p.demand && !p.car && p.id !== 'patrol' &&
      weights[p.type] > 0 && Math.abs(p.demand.x - x) < 160 &&
      shiftDay({ day: game.env.day, hour: game.env.tod }, ...p.hours) !== null)?.type,
    snapshot: () => plans.map(p => ({ id: p.id, car: p.car?.idx ?? null, site: p.target?.site ?? null,
      held: reserved.get(p.target) === p, rider: p.rider?.ped.i ?? null, completed: p.completed,
      pickups: p.pickups, skipped: p.skipped, interruptions: { ...p.interruptions },
      bays: [...p.bays.values()].filter(Boolean).map(b => ({ site: b.site, x: b.x, z: b.z, s: b.s,
        start: b.start, end: b.end, edge: b.edge.id })),
    })),
  };
}
