// Street-only schedules. Services can complete a queue stop through serve();
// the people and their reservations are owned here until then.
import { angleDelta, rng } from '../core/util.js';
import { cityWeek, shiftDay } from '../game/cityWeek.js';
import { PIER } from '../world/layout.js';
import { pathSite, resolveLifeSites } from '../world/lifeSites.js';

const PLAN = 0.25, MAX_ACTORS = 12, MAX_ASSIGN = 3;
const AWAY = 100, NEAR = 80, BLOCKED = 5;
const at = (x, z) => ({ x, z });
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const stop = (point, hold = 0, gesture = null, face = null) => ({ ...point, hold, gesture, face });
const sitePoint = (door, side, front) => at(
  door.x + Math.cos(door.yaw) * side + Math.sin(door.yaw) * front,
  door.z - Math.sin(door.yaw) * side + Math.cos(door.yaw) * front,
);

function dawnPaths() {
  const x = (PIER.x0 + PIER.x1) / 2;
  // Turn on the promenade in line with the pier approach. The sand has its own cast.
  return [0, 1].map(i => [65, 65.8, 67.5, 72.3, 73.8, 75].map(z => {
    const start = at(x - 31 + i * 1.5, z + i * 0.9);
    const turn = at(x - 1 + i * 1.5, start.z);
    return [start, stop(start, 3, 'stretch', turn), stop(turn),
      stop(at(turn.x, 77 + i * 0.8), 3, 'stretch', start), stop(turn), stop(start)];
  }));
}

function shiftPaths(door) {
  return [0, 1].map(i => [5.2, 4.3, 3.6].map(front => {
    const start = sitePoint(door, (i ? 1 : -1) * 16, front);
    const mark = sitePoint(door, (i ? 1 : -1) * 1.4, 1.8);
    // The departure retraces this elbow to keep clear of the street furniture.
    return [start, stop(sitePoint(door, (i ? 1 : -1) * 1.4, front)), stop(mark, Infinity, null, door)];
  }));
}

function queuePaths({ stop: shelter }) {
  // Keep a continuous 1.5 m bypass on the kerb side of the line, including at the head.
  return [1, -1].map(dir => {
    const mark = i => sitePoint(shelter, (2.7 + i * 1.3) * dir, 1.65);
    const exit = [stop(sitePoint(shelter, 1.9 * dir, 2.12)), stop(sitePoint(shelter, -4 * dir, 2.12))];
    return [0, 1, 2].map(i => {
      const wait = stop(mark(i), Infinity, null, at(mark(i).x - dir, mark(i).z));
      return {
        path: [mark(i + 3), wait],
        advance: markIndex => stop(mark(markIndex), Infinity, null, at(mark(markIndex).x - dir, mark(markIndex).z)),
        exit,
      };
    });
  });
}

function chatPaths(door) {
  return [0, 1].map(i => [3.3, 4.3, 5.1].map(front => {
    const side = i ? 1 : -1;
    const start = sitePoint(door, side * 8, front);
    const mark = sitePoint(door, side * 2.1, front);
    return [start, stop(mark, Infinity, null, sitePoint(door, -side * 2.1, front)), stop(start)];
  }));
}

function exchangePaths(point, laneSpacing) {
  return [-1, 1].map(side => [0, 1, 2].map(i => {
    const z = point.z + laneSpacing * i;
    // Approach along the quay or canopy frontage, outside the counter footprint.
    return [at(point.x + side * (5.5 + 2 * i), z),
      stop(at(point.x + side * 1.35, z), Infinity, null, point)];
  }));
}

function nightPaths(from, to) {
  const dir = Math.sign(to.x - from.x);
  return [0, 1].map(i => [5.4, 4.8, 6.2, 3.8, 6.9, 2.8, 2.1].map(front => {
    const z = from.z + front;
    const start = at(from.x - dir * (8 + i * 1.4), z);
    const kerb = at(to.x - dir * i * 1.4, z);
    return [start, stop(at(from.x - dir * i * 1.4, z), 2, 'wave', from),
      stop(kerb, 3, 'wave', at(kerb.x, 44)), stop(at(kerb.x + dir * 6, z))];
  }));
}

export function createRoutines(game, street) {
  const sites = resolveLifeSites(game.L);
  const { promenade, tradewind, sunburst, spinwash, prism, flamingo, exchange } = sites;
  const plans = [];
  const add = (kind, site, anchor, paths, start, end, other = null, windowCue) => {
    if (!site) return;
    plans.push({ kind, site: site.id, other: other?.id, anchor, paths, start, end, windowCue, group: null, retry: 0, checked: [] });
  };
  if (tradewind) add('shift', tradewind, tradewind.door, shiftPaths(tradewind.door), 6, 22);
  for (const site of [sunburst, spinwash]) if (site?.stop) {
    add('queue', site, site.stop, queuePaths(site), 5, 23);
  }
  add('dawn', promenade, at((PIER.x0 + PIER.x1) / 2, promenade?.anchor[1]), dawnPaths(), 5.5, 7.5);
  if (exchange) {
    const steps = at(...exchange.anchor), cover = exchange.coveredCounter;
    add('exchange', exchange, steps, exchangePaths(steps, -0.5), null, null, null, null);
    add('exchange', exchange, cover, exchangePaths(cover, 0.12), null, null, null, 'coveredCounter');
  }
  if (prism && flamingo) {
    add('chat', prism, prism.door, chatPaths(prism.door), 9, 20);
    add('night', prism, prism.door, nightPaths(prism.door, flamingo.door), 20, 1, flamingo);
    add('night', flamingo, flamingo.door, nightPaths(flamingo.door, prism.door), 20, 1, prism);
  }

  const groups = new Set(), completed = { dawn: 0, shift: 0, queue: 0, chat: 0, night: 0, exchange: 0 };
  let elapsed = 0, next = 0, lastSample = null, wet = false, borrowed = 0, assignments = 0;

  function detach(member, far = false) {
    const p = member.ped;
    if (p.routine !== member) return;
    p.routine = null;
    borrowed--;
    street.release(p, far);
  }

  function end(group, { far = false, scare = false, done = false } = {}) {
    for (const member of group.members) {
      if (member.ped.routine !== member) continue;
      detach(member, far);
      if (!scare || member.ped.off) continue;
      const p = member.ped;
      p.flee = Math.max(p.flee, 5);
      p.tx = group.threat.x;
      p.tz = group.threat.z;
    }
    groups.delete(group);
    group.plan.group = null;
    group.plan.retry = elapsed + (done && group.plan.kind !== 'shift' ? 18 : scare ? 9 : 2);
    if (done) completed[group.plan.kind]++;
  }

  function interrupt(p, x, z) {
    if (!p.routine) return;
    const group = p.routine.group;
    group.threat = at(x, z);
    end(group, { scare: true });
  }

  const ready = plan => pathSite(sites, game.districts, plan.site) &&
    (!plan.other || pathSite(sites, game.districts, plan.other));
  const planOwner = (plan, clock) => {
    if (plan.kind !== 'exchange') return shiftDay(clock, plan.start, plan.end);
    return clock.window?.site === plan.site && clock.windowCue === plan.windowCue ? clock.day : null;
  };
  const valid = path => path.every((point, i) => street.pathClear(i ? path[i - 1] : point, point));

  function start(plan, owner, clock) {
    const queue = plan.kind === 'queue';
    const count = queue ? 3 : plan.paths.length;
    if (assignments + count > MAX_ASSIGN || borrowed + count > Math.min(MAX_ACTORS, street.target())) return;
    const slots = street.borrow(count);
    if (slots.length < count) return;
    let paths, specs;
    const variants = queue ? plan.paths.length : plan.paths[0].length;
    for (let i = 0; i < variants; i++) {
      if (plan.checked[i] === false) continue;
      specs = queue ? plan.paths[i] : null;
      const candidate = queue ? specs.map(spec => spec.path) : plan.paths.map(options => options[i]);
      if (!candidate.every(path => street.hidden(path[0]))) continue;
      // Opposite pairs can share the block while using distinct walking lines.
      if (plan.kind === 'night' && Array.from(groups).some(g => g.plan.kind === 'night' &&
          Math.abs(g.members[0].path[0].z - candidate[0][0].z) < 0.7)) continue;
      plan.checked[i] ??= queue ? specs.every(({ path, advance, exit }) => valid([...path, advance(0), ...exit]))
        : candidate.every(valid);
      if (plan.checked[i]) { paths = candidate; break; }
    }
    if (!paths) return;
    const group = { plan, owner, shift: clock.hour < 14 ? 0 : 1, talk: 0, serving: false, members: [] };
    for (let i = 0; i < count; i++) {
      const path = paths[i], ped = slots[i];
      const member = { ped, group, path, index: 1, hold: 0, arrived: false, done: false, blocked: 0, mark: i, queue: queue ? specs[i] : null, gesture: null };
      const id = `${plan.site}/${plan.kind}/${plan.kind === 'shift' ? group.shift : 0}/${i}`;
      let seed = 2166136261;
      for (let k = 0; k < id.length; k++) seed = Math.imul(seed ^ id.charCodeAt(k), 16777619);
      street.take(ped, path[0], rng(seed));
      ped.routine = member;
      group.members.push(member);
    }
    plan.group = group;
    groups.add(group);
    borrowed += count;
    assignments += count;
  }

  function departShift(group, handover) {
    if (group.members.some(member => member.index !== 2 || !member.arrived)) { end(group); return; }
    group.departing = true;
    for (const member of group.members) {
      const path = member.path;
      // Walk the checked approach in reverse after pointing along the quay.
      member.path = [path[2], stop(path[2], handover ? 3 : 0, handover ? 'point' : null, path[0]), path[1], stop(path[0])];
      member.index = 1;
      member.arrived = false;
    }
  }

  function planFrame() {
    const clock = cityWeek(game.env);
    const now = clock.day * 24 + clock.hour;
    const jump = lastSample && Math.abs(now - lastSample.now) > 0.05 + (elapsed - lastSample.elapsed) / 60;
    lastSample = { now, elapsed };
    const focus = game.focus();
    // Only the two nearest eligible sites can hold the ordinary street pool.
    const eligible = plans.filter(plan => ready(plan) && distance(plan.anchor, focus) <= NEAR &&
      planOwner(plan, clock) !== null).sort((a, b) => distance(a.anchor, focus) - distance(b.anchor, focus));
    const nearby = new Set([...new Set(eligible.map(plan => plan.site))].slice(0, 2));
    for (const group of groups) {
      const { plan } = group, owner = planOwner(plan, clock);
      if (!ready(plan) || jump || (owner !== null && group.owner !== owner)) end(group);
      else if (plan.kind === 'shift') {
        if (!group.departing && (owner === null || group.shift === 0 && clock.hour >= 14)) departShift(group, owner !== null);
      } else if (owner === null) end(group);
    }
    for (const group of Array.from(groups).reverse()) {
      if (borrowed <= street.target() && new Set([...nearby, ...Array.from(groups, g => g.plan.site)]).size <= 2) break;
      if (borrowed > street.target() || !nearby.has(group.plan.site)) end(group);
    }
    if (jump) return;
    // Keep staff ahead of the line, then use remaining capacity for the pairs.
    for (const plan of plans) {
      if (!nearby.has(plan.site) || !eligible.includes(plan) || plan.group || elapsed < plan.retry) continue;
      if (wet && plan.kind !== 'exchange') continue;
      if (plan.kind === 'queue' && Array.from(groups).some(g => g.plan.kind === 'queue')) continue;
      start(plan, planOwner(plan, clock), clock);
      if (assignments === MAX_ASSIGN) break;
    }
  }

  function move(member, dt) {
    const { ped: p, group } = member;
    // Boarding owns both the walk and the pose until the service releases it.
    if (member.done || p.serviceWalk) return member.done;
    const goal = member.path[member.index];
    p.v = 0;
    member.gesture = null;
    const face = (x, z) => {
      if (Math.hypot(x - p.x, z - p.z) > 0.05) {
        p.yaw += angleDelta(p.yaw, Math.atan2(x - p.x, z - p.z)) * Math.min(1, 8 * dt);
      }
    };
    if (member.arrived) {
      const bus = member.queue && game.traffic?.services.arrivingBus(group.plan.site);
      member.bus = !!bus;
      const look = bus || goal.face;
      if (look) face(look.x, look.z);
      member.gesture = goal.gesture;
      member.hold -= dt;
      if (member.hold <= 0) {
        if (++member.index === member.path.length) member.done = true;
        member.arrived = false;
      }
    } else {
      const d = distance(p, goal);
      const speed = group.plan.kind === 'dawn' ? 4.1 : 1.75;
      const m = Math.min(d, speed * dt), k = m / (d || 1);
      const x = p.x + (goal.x - p.x) * k, z = p.z + (goal.z - p.z) * k;
      // A neighbour may be yielding across the route. Keep both reservations.
      if (m > 0 && !game.peds.roomFor(p, x, z)) return false;
      if (!street.stepClear(p, x, z)) {
        member.blocked += dt;
        if (member.blocked >= BLOCKED) end(group);
        return false;
      }
      member.blocked = 0;
      face(goal.x, goal.z);
      p.x = x; p.z = z; p.v = m > 0 ? speed : 0;
      if (m === d) { member.arrived = true; member.hold = goal.hold; }
    }
    p.phase += dt * (2 + p.v * 3.2);
    return member.done;
  }

  function reroute(member, goals) {
    member.path = [at(member.ped.x, member.ped.z), ...goals];
    member.index = 1;
    member.arrived = false;
  }

  function tick(dt) {
    assignments = 0;
    elapsed += dt;
    const focus = game.focus(), rain = game.env.w.rain, storm = game.env.weather === 'storm';
    wet = storm || (wet ? rain >= 0.15 : rain > 0.30);
    for (const group of groups) {
      const far = distance(group.plan.anchor, focus) > AWAY || group.members.some(m => !m.done && distance(m.ped, focus) > AWAY);
      if (far || (wet && group.plan.kind !== 'exchange') || game.inside ||
          group.members.some(m => !m.done && (m.ped.evt || m.ped.evtLock))) end(group, { far });
    }
    if (game.inside) return;
    if (elapsed >= next) {
      next = elapsed + PLAN;
      planFrame();
    }
    for (const group of groups) {
      const { plan, members } = group;
      for (const member of members) {
        move(member, dt);
        if (!plan.group) break;
      }
      if (!plan.group) continue;
      if (plan.kind === 'chat' && members.every(m => m.arrived && m.index === 1)) {
        group.talk += dt;
        if (group.talk >= 6) {
          for (const member of members) member.hold = 0;
        } else {
          members[Math.floor(group.talk / 1.5) % 2].gesture = 'wave';
        }
      }
      if (group.serving && group.serving.done) {
        detach(group.serving);
        group.serving = false;
        for (const member of members) if (!member.done) reroute(member, [member.queue.advance(--member.mark)]);
      }
      if (members.every(m => m.done)) end(group, { done: true });
    }
  }

  return {
    tick, interrupt,
    serve(site) {
      const group = plans.find(plan => plan.kind === 'queue' && plan.site === site)?.group;
      if (!group || group.serving) return false;
      const waiting = group.members.filter(m => !m.done);
      if (!waiting.length || waiting.some(m => !m.arrived)) return false;
      group.serving = waiting[0];
      reroute(waiting[0], waiting[0].queue.exit);
      return true;
    },
    snapshot() {
      return { borrowed, assignments, wet, completed: { ...completed },
        groups: Array.from(groups, g => ({ kind: g.plan.kind, site: g.plan.site, day: g.owner, talk: g.talk,
          shift: g.shift, departing: !!g.departing, members: g.members.filter(m => !m.done)
            .map(m => ({ i: m.ped.i, x: m.ped.x, z: m.ped.z, arrived: m.arrived, index: m.index,
              mark: m.mark, gesture: m.gesture })) })),
      };
    },
  };
}
