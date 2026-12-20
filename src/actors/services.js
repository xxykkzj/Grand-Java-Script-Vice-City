// Road services borrow live fleet slots. Only the short pull-in owns a bay;
// a car waiting at a signal or bridge has an itinerary but holds no kerb space.
import * as THREE from 'three';
import { angleDelta, box, clamp, merge, segBlocked } from '../core/util.js';
import { shiftDay } from '../game/cityWeek.js';
import { disabled } from '../game/damage.js';
import { pathSite, resolveLifeSites } from '../world/lifeSites.js';
import { lifeDoorOpen, sunburstClerk, sunburstClose, sunburstCustomer } from '../game/lifeRooms.js';

const EVENING_BUS = 1270, BUS_WINDOW = 5, CLERK_WAIT_UNTIL = 21.75;
const CLERK_DWELL_EXTENSION = 25;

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
  const walking = new Set(), arrivals = new Map();
  let parcel, roof;
  let lastClock;
  let clerkReturn, clerkDay;
  const roofOn = new THREE.Color('#ffe49b'), roofOff = new THREE.Color('#665548');
  const point = (x, z) => ({ x, z });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function solidFree(a, b) {
    if (segBlocked(a.x, a.z, b.x, b.z, game.L.solids)) return false;
    const n = Math.ceil(distance(a, b) / 0.65) || 1;
    for (let i = 0; i <= n; i++) {
      const k = i / n, p = point(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k);
      if (game.L.props.collide(p, 0.28, 0.25)) return false;
    }
    return true;
  }

  function footPath(a, b) {
    const direct = [b];
    if (solidFree(a, b)) return direct;
    const paths = [[point(b.x, a.z), b], [point(a.x, b.z), b]];
    for (const z of [a.z - 3, a.z + 3, a.z - 6, a.z + 6, b.z + 2]) {
      paths.push([point(a.x, z), point(b.x, z), b]);
    }
    return paths.find(path => path.every((p, i) => solidFree(i ? path[i - 1] : a, p)));
  }

  function startWalk(kind, ped, path, car, site) {
    const w = { kind, ped, path, car, site, index: 0, stalled: 0,
      gesture: kind === 'delivery' ? 'bag' : null };
    ped.serviceWalk = w;
    walking.add(w);
    return w;
  }

  function endWalk(w, arrived) {
    walking.delete(w);
    if (w === clerkReturn) clerkReturn = null;
    game.peds.endServiceWalk(w.ped, arrived);
    if (arrived) arrivals.set(w.kind, { day: game.env.day, hour: game.env.tod, site: w.site });
    if (w.kind === 'delivery' && parcel) parcel.visible = false;
  }

  function advanceWalk(w, dt) {
    const { ped: p, path, car } = w;
    if (p.off || p.flee > 0 || p.evtLock || (w.member && p.routine !== w.member) ||
        (car && (car.off || car.sink || car.driven || car.jacking || disabled(car)))) return 'blocked';
    const target = path[w.index];
    if (!target) return 'arrived';
    if (distance(p, target) < 0.06) return ++w.index === path.length ? 'arrived' : 'walking';
    const yaw = Math.atan2(target.x - p.x, target.z - p.z);
    const step = Math.min(distance(p, target), 2.35 * dt);
    const x = p.x + Math.sin(yaw) * step, z = p.z + Math.cos(yaw) * step;
    let blocked = !game.peds.roomFor(p, x, z);
    grid.query(x, z, 4, o => {
      if (o === car || o === p || o.off || o.y > 1.5) return;
      if (o.isPlayer ? distance(o, { x, z }) < 0.7 :
          !o.isPed && vehicles.bodyDist(o, x, z) < 0.34) blocked = true;
    });
    p.v = blocked ? 0 : 2.35;
    if (blocked) {
      w.stalled += dt;
      return w.stalled > 4 ? 'blocked' : 'walking';
    }
    w.stalled = 0;
    p.x = x; p.z = z;
    p.yaw += angleDelta(p.yaw, yaw) * Math.min(1, 9 * dt);
    p.phase += dt * 11;
    return 'walking';
  }

  function kerbDoor(plan, spec, bay) {
    // Stand outside the swept hull. The bus uses its front door and the
    // taxi its rear seat, both on the side of the reserved bay.
    const fore = plan.id === 'bus' ? spec.len * 0.34 : plan.id === 'taxi' ? -0.75 : -spec.len * 0.24;
    const x = bay.x + bay.edge.dx * fore;
    return point(x, bay.z + bay.edge.dx * (spec.w / 2 + 0.55));
  }

  function sunburstPath(start) {
    const d = sites.sunburst.door;
    const end = point(d.x + Math.sin(d.yaw) * 0.35, d.z + Math.cos(d.yaw) * 0.35);
    return footPath(start, end);
  }

  function dropOff(car, bay, start, kind) {
    if (bay.site !== 'sunburst' || arrivals.get(kind)?.day === game.env.day ||
        [...walking].some(w => w.kind === kind)) return;
    const path = bay.walk || sunburstPath(start);
    if (!path) return;
    const colors = kind === 'customer' ? sunburstCustomer : kind === 'clerk' ? sunburstClerk : null;
    const ped = game.peds.serviceActor(start, colors);
    if (!ped) return;
    ped.yaw = Math.atan2(path[0].x - ped.x, path[0].z - ped.z);
    startWalk(kind, ped, path, car, bay.site);
  }

  function stageClerk(clock, bus) {
    if (clerkDay === clock.day || clock.hour < sunburstClose ||
        clock.hour * 60 >= EVENING_BUS + BUS_WINDOW) return;
    const site = pathSite(sites, game.districts, 'sunburst');
    if (!site || !nearby(site.door)) return;
    const bay = berth(bus, site);
    if (!bay) return;
    if (bay.clerkPath === undefined) {
      const door = kerbDoor(bus, vehicles.VTYPES.bus, bay);
      // Wait behind the kerb where the clerk cannot obstruct the pull-in.
      const wait = point(door.x, door.z + bay.edge.dx * 1.25);
      const inbound = sunburstPath(wait);
      bay.clerkPath = inbound && solidFree(wait, door) ? [...inbound.reverse(), wait] : null;
    }
    if (!bay.clerkPath) return;
    const [start, ...path] = bay.clerkPath;
    const ped = game.peds?.serviceActor(start, sunburstClerk);
    if (!ped) return;
    ped.yaw = Math.atan2(path[0].x - ped.x, path[0].z - ped.z);
    clerkReturn = startWalk('clerkHome', ped, path, null, site.id);
    clerkDay = clock.day;
  }

  function presentWalks(dt, jumped) {
    for (const w of walking) {
      if (w.kind === 'boarding') continue;
      const home = w.kind === 'clerkHome';
      const interrupted = jumped || game.inside || game.busy || game.wanted >= 2 ||
        (home && (game.env.day !== clerkDay || game.env.tod >= CLERK_WAIT_UNTIL)) ||
        !nearby(w.ped) || !pathSite(sites, game.districts, w.site);
      const state = interrupted ? 'blocked' : advanceWalk(w, dt);
      if (home && state === 'arrived') {
        const p = w.ped, bus = arrivingBus(w.site);
        w.bus = !!bus;
        p.v = 0;
        if (bus) p.yaw += angleDelta(p.yaw, Math.atan2(bus.x - p.x, bus.z - p.z)) * Math.min(1, 6 * dt);
        continue;
      }
      if (state !== 'walking') { endWalk(w, state === 'arrived'); continue; }
      if (w.kind === 'delivery') {
        const p = w.ped;
        if (!parcel) {
          parcel = new THREE.Mesh(merge([
            box(0.36, 0.24, 0.29, 0, 0, 0, '#bb824e'),
            box(0.12, 0.005, 0.18, 0.04, 0.123, 0.02, '#fae8bc'),
          ]), new THREE.MeshBasicMaterial({ vertexColors: true }));
          game.scene.add(parcel);
        }
        parcel.position.set(p.x + Math.sin(p.yaw) * 0.31 + Math.cos(p.yaw) * 0.23,
          1.02 * p.h, p.z + Math.cos(p.yaw) * 0.31 - Math.sin(p.yaw) * 0.23);
        parcel.rotation.y = p.yaw;
        parcel.visible = true;
      }
    }
  }

  function showTaxi(plan) {
    const car = plan.car;
    if (!car) { if (roof) roof.visible = false; return; }
    // Cover the amber insert baked into the near and middle-distance cab.
    if (!roof) {
      roof = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.153, 0.235), new THREE.MeshBasicMaterial());
      game.scene.add(roof);
    }
    roof.material.color.copy(plan.occupied ? roofOff : roofOn);
    roof.position.set(car.x - Math.sin(car.yaw) * 0.08, car.y + 1.64, car.z - Math.cos(car.yaw) * 0.08);
    roof.rotation.y = car.yaw;
    roof.visible = true;
  }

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
        if (lot) {
          bay.walk = sunburstPath(kerbDoor(plan, spec, bay));
          if (!bay.walk) continue;
        }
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
    if (plan.boarding) { endWalk(plan.boarding, false); plan.boarding = null; }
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
    if (plan.id === 'taxi') { plan.occupied = false; showTaxi(plan); }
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
      const trip = [410, EVENING_BUS].find(m => Math.abs(minute - m) < BUS_WINDOW);
      if (trip && plan.trip !== clock.day * 1440 + trip) {
        plan.trip = clock.day * 1440 + trip;
        plan.index = 0;
      }
    }
    const index = plan.id === 'bus' && clerkReturn ? 0 : plan.index;
    for (let i = 0; i < plan.sites.length; i++) {
      const id = plan.sites[(index + i) % plan.sites.length];
      const site = pathSite(sites, game.districts, id);
      if (!site || !nearby(site.stop || site.door)) continue;
      const bay = berth(plan, site);
      if (bay) { plan.target = bay; return; }
    }
  }

  function update(dt) {
    elapsed += dt;
    const clock = { day: game.env.day, hour: game.env.tod };
    const now = clock.day * 24 + clock.hour;
    presentWalks(dt, lastClock !== undefined && Math.abs(now - lastClock) > 0.05 + dt / 60);
    lastClock = now;
    const dispatch = elapsed >= dispatchAt;
    if (dispatch) {
      dispatchAt = elapsed + 0.5;
      if (!game.inside && !game.busy && game.wanted < 2) stageClerk(clock, plans[1]);
    }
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
    return ped || (bay.site === 'mirabel' ? crowd?.walkers(bay.x, bay.z, 3, 17)[0] : null);
  }

  function board(plan, bay, end, remaining, walk = null) {
    const crowd = game.peds;
    const rider = walk?.ped ?? (plan.id === 'taxi' ? wave(bay) : crowd.walkers(end.x, end.z, 1, 7)[0]);
    if (!crowd.canBoard(rider, walk)) return;
    const path = footPath(rider, end);
    const meters = path?.reduce((total, p, i) => total + distance(i ? path[i - 1] : rider, p), 0);
    if (!path || meters > (remaining - 0.45) * 2.35) return;
    const member = rider.routine;
    plan.rider = { ped: rider, member, hold: member?.hold };
    if (member) member.hold = Infinity;
    plan.boarding = startWalk('boarding', rider, path, plan.car, bay.site);
    plan.boarding.member = member;
    if (walk) {
      walking.delete(walk);
      clerkReturn = plan.boarding;
    }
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
    const minute = game.env.tod * 60;
    const collectsClerk = plan.id === 'bus' && bay.site === 'sunburst' && clerkReturn?.kind === 'clerkHome' &&
      minute >= EVENING_BUS - BUS_WINDOW;
    const clerkAtStop = collectsClerk && clerkReturn.index === clerkReturn.path.length;
    if (collectsClerk && (minute < EVENING_BUS || !clerkAtStop) &&
        (ai.bay.commuterWait ?? 0) < CLERK_DWELL_EXTENSION) {
      // The walk can outlast the gap between closing and pickup. Keep the
      // boarding dwell available for when the clerk reaches the kerb.
      ai.bay.commuterWait = (ai.bay.commuterWait ?? 0) + dt;
      return 0;
    }
    if (!ai.bay.presentation && dt > 0 && game.peds && plan.id !== 'patrol') {
      ai.bay.presentation = true;
      const door = kerbDoor(plan, c.spec, bay);
      if (plan.id === 'bus') {
        const hour = game.env.tod;
        if (hour >= 6.6 && hour < 7) dropOff(c, bay, door, 'clerk');
        else if (lifeDoorOpen('sunburst', hour)) dropOff(c, bay, door, 'customer');
        if (!collectsClerk) board(plan, bay, door, ai.bay.remaining);
      }
      if (plan.id === 'delivery') dropOff(c, bay, door, 'delivery');
      if (plan.id === 'taxi') {
        plan.occupied = false;
        board(plan, bay, door, ai.bay.remaining);
      }
    }
    if (clerkAtStop && minute >= EVENING_BUS && dt > 0 && !plan.boarding) {
      board(plan, bay, kerbDoor(plan, c.spec, bay), ai.bay.remaining, clerkReturn);
    }
    if (plan.boarding && dt > 0) {
      const state = advanceWalk(plan.boarding, dt);
      if (state !== 'walking') {
        endWalk(plan.boarding, state === 'arrived');
        plan.boarding = null;
        if (state === 'arrived') {
          plan.pickups++;
          if (plan.id === 'taxi') plan.occupied = true;
          if (plan.rider) plan.rider.hold = 0;
        }
      }
    }
    ai.bay.remaining -= dt;
    if (ai.bay.remaining > 0) return 0;

    plan.completed++;
    if (plan.id === 'bus') game.peds?.routines.serve(bay.site);
    if (plan.id === 'delivery') {
      plan.delivered = plan.owner;
      finish(plan);
    } else nextStop(plan);
    return 0;
  }

  function arrivingBus(site) {
    const bus = plans[1];
    return bus.target?.site === site && reserved.get(bus.target) === bus ? bus.car : null;
  }

  return {
    update, release, limit, arrivingBus, exit: (c, e) => c.roadService?.target?.exits.get(e),
    arrival: kind => arrivals.get(kind),
    paint: () => showTaxi(plans[2]),
    requestedType: (x, weights) => plans.find(p => p.demand && !p.car && p.id !== 'patrol' &&
      weights[p.type] > 0 && Math.abs(p.demand.x - x) < 160 &&
      shiftDay({ day: game.env.day, hour: game.env.tod }, ...p.hours) !== null)?.type,
    snapshot: () => plans.map(p => ({ id: p.id, car: p.car?.idx ?? null, site: p.target?.site ?? null,
      held: reserved.get(p.target) === p, rider: p.rider?.ped.i ?? null, completed: p.completed,
      pickups: p.pickups, skipped: p.skipped, interruptions: { ...p.interruptions },
      occupied: !!p.occupied, walking: [...walking].filter(w => w.car === p.car).map(w => w.kind),
      bays: [...p.bays.values()].filter(Boolean).map(b => ({ site: b.site, x: b.x, z: b.z, s: b.s,
        start: b.start, end: b.end, edge: b.edge.id })),
    })),
  };
}
