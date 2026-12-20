// Deterministic traversal queries. No renderer, clock, input, or mutation in probe().
// L.vault supplies read-only terrain queries and a spatial query built at world startup;
// small Node fixtures can instead pass props.cols, solids, surf.list and terrain functions.
import { BUSY } from '../game/playerState.js';
const EPS = 0.025, R = 0.46, FOOT = 0.3, HEAD = 2.05;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => t * t * (3 - 2 * t);
const point = p => ({ x: p.x, y: p.y, z: p.z });

export function contains(o, x, z, inset = 0) {
  if (o.c) return Math.hypot(x - o.x, z - o.z) <= o.r - inset;
  return x >= o.x0 + inset && x <= o.x1 - inset && z >= o.z0 + inset && z <= o.z1 - inset;
}

function overlaps(o, p, r) {
  if (o.c) return Math.hypot(p.x - o.x, p.z - o.z) < o.r + r;
  return Math.hypot(p.x - clamp(p.x, o.x0, o.x1), p.z - clamp(p.z, o.z0, o.z1)) < r;
}

// Exact entry/exit distances along the facing ray (including circular furniture).
function ray(o, p, dx, dz) {
  if (o.c) {
    const x = o.x - p.x, z = o.z - p.z, t = x * dx + z * dz;
    const q = o.r * o.r - (x * x + z * z - t * t);
    return q < 0 ? null : [t - Math.sqrt(q), t + Math.sqrt(q)];
  }
  let lo = -Infinity, hi = Infinity;
  for (const [v, d, a, b] of [[p.x, dx, o.x0, o.x1], [p.z, dz, o.z0, o.z1]]) {
    if (Math.abs(d) < 1e-8) { if (v < a || v > b) return null; }
    else { const t0 = (a - v) / d, t1 = (b - v) / d; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); }
  }
  return lo <= hi ? [lo, hi] : null;
}

function nearby(L, x, z, r = 5) {
  return L.vault?.near ? L.vault.near(x, z, r) : [
    ...(L.props?.cols || []), ...(L.solids || []), ...(L.surf?.list || []), ...(L.vault?.edges || []),
  ];
}

function height(o, x, z, L) {
  if (o.off || !contains(o, x, z)) return -Infinity;
  if (o.rect) return o.y;
  if (o.curve || o.slope !== undefined) return L.surf.heightOn(o, x, z);
  return o.h;
}

function surface(L, objects, x, z, below) {
  const w = L.vault || {}, deck = w.onDeck?.(x, z), land = w.onLand ? w.onLand(x, z) : true;
  const depth = w.depthAt?.(x, z) || 0;
  let y = land || deck || depth < 1.14 ? (w.groundAt?.(x, z) ?? 0) : (w.floatY ?? -1.74);
  let water = !land && !deck && depth >= 1.14, support = null;
  for (const o of objects) {
    if (o.rail || o.noStand) continue;
    const h = height(o, x, z, L);
    if (h <= below && h >= y && contains(o, x, z, FOOT)) { y = h; support = o; water = false; }
  }
  return { x, y: y + (support ? EPS : 0), z, water, support };
}

function blocked(p, objects, ignore = null) {
  for (const o of objects) {
    if (o.off || o === ignore || o.h === undefined || p.y > o.h + 0.005 || p.y + HEAD < (o.y0 ?? -Infinity)) continue;
    if (overlaps(o, p, o.shore ? FOOT : R)) return true;
  }
  return false;
}

function safe(L, p) {
  const w = L.vault || {};
  if (w.inBounds && !w.inBounds(p.x, p.z)) return false;
  if (w.sealed?.(p.x, p.z)) return false;
  if (w.vehicleBlocked?.(p)) return false;
  if (w.onRoad?.(p.x, p.z, R) && (w.cars?.() || []).some(c => !c.off && !c.boat &&
      Math.abs((c.y || 0) - p.y) < 2 && Math.hypot(c.x - p.x, c.z - p.z) < 6)) return false;
  return !(w.people?.() || []).some(c => !c.off && Math.abs((c.y || 0) - p.y) < 2 && Math.hypot(c.x - p.x, c.z - p.z) < 0.9);
}

// Raise, transfer, lower: feet clear the entire obstacle before moving across it.
// The camera already damps the courier's position; this path has zero-speed joins.
export function positionAt(move, t) {
  const a = move.from, b = move.to;
  const u = smooth(clamp((t - 0.3) / 0.4, 0, 1));
  const y = t < 0.3 ? a.y + (move.apexY - a.y) * smooth(t / 0.3)
    : t > 0.7 ? move.apexY + (b.y - move.apexY) * smooth((t - 0.7) / 0.3) : move.apexY;
  return { x: a.x + (b.x - a.x) * u, y, z: a.z + (b.z - a.z) * u };
}

export function landingClear(move, L) {
  if (move.support && (move.support.off || Math.abs(height(move.support, move.to.x, move.to.z, L) + EPS - move.to.y) > 0.1)) return false;
  if (move.boat) {
    const b = move.boat, q = L.vault.boatPoint(b, move.local);
    if (b.off || b.down || Math.hypot(b.vx || 0, b.vz || 0) > 0.4 || Math.hypot(q.x - move.to.x, q.z - move.to.z) > 0.25 || Math.abs(q.y - move.to.y) > 0.25) return false;
  }
  return safe(L, move.to) && !blocked(move.to, nearby(L, move.to.x, move.to.z));
}

function boatProbe(P, L) {
  const w = L.vault || {};
  for (const b of w.boats?.() || []) {
    if (!b.spec?.deck || b.off || b.down || b.driven || Math.hypot(b.vx || 0, b.vz || 0) > 0.4 ||
        Math.abs(b.yawRate || 0) > 0.05 || Math.abs(b.tx || 0) + Math.abs(b.tz || 0) > 0.12 ||
        Math.hypot(b.x - P.pos.x, b.z - P.pos.z) > b.spec.L + 2) continue;
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), x = P.pos.x - b.x, z = P.pos.z - b.z;
    const local = { pos: { x: c * x - s * z, y: P.pos.y - b.y, z: s * x + c * z }, yaw: P.yaw - b.yaw, swimming: true };
    const deck = b.spec.deck.filter(d => d.y1 === undefined).map(d => ({ ...d, rect: true }));
    const fixture = { surf: { list: deck }, props: { cols: (b.spec.blocks || []).map(o => ({ ...o, h: o.y1 ?? 8, noStand: true })) },
      vault: { onLand: () => false, depthAt: () => 3, floatY: -2, swimReachOffset: w.swimReachOffset } };
    const m = probe(local, fixture);
    if (!m) continue;
    const q = w.boatPoint(b, m.to), from = point(P.pos);
    const move = { ...m, from, to: point(q), apexY: b.y + m.apexY, support: null, boat: b, local: { ...m.to, y: m.to.y - EPS } };
    const objects = nearby(L, from.x, from.z);
    if (!safe(L, q)) continue;
    let clear = true;
    for (let i = 1; i <= 24; i++) if (blocked(positionAt(move, i / 24), objects)) { clear = false; break; }
    if (clear) return move;
  }
  return null;
}

export function probe(P, L) {
  const w = L.vault || {}, p = P.pos;
  if (P.hidden || P.climbing || (!P.onGround && !P.swimming) || w.disabled?.() || w.sealed?.(p.x, p.z)) return null;
  const dx = Math.sin(P.yaw), dz = Math.cos(P.yaw), objects = nearby(L, p.x, p.z);
  const hits = [];
  for (const o of objects) {
    if (o.off || o.noTraverse) continue;
    const hit = ray(o, p, dx, dz);
    const contactReach = o.loose ? 0.05 : P.swimming && o.shore ? 0.2 : 0.28;
    if (!hit || hit[0] < contactReach || hit[0] > 1.2 || hit[1] <= 0) continue;
    const h = height(o, p.x + dx * (hit[0] + 0.01), p.z + dz * (hit[0] + 0.01), L);
    if (!Number.isFinite(h) || h < p.y + 0.45 || (o.y0 !== undefined && o.y0 > p.y + HEAD)) continue;
    hits.push({ o, hit, h });
  }
  hits.sort((a, b) => a.hit[0] - b.hit[0] || b.h - a.h);
  for (const { o, hit, h } of hits) {
    const rise = h - p.y, depth = hit[1] - hit[0];
    let to, kind;
    if (!P.swimming && (!o.shore || o.rail) && rise >= 0.5 && rise <= 1.3 && depth <= 1.2 + 1e-6) {
      let far = hit[1] + R + 0.06;
      // Clear the coping and the swimmer exclusion margin below the central rail.
      if (o.shore && o.rail) for (const edge of objects) {
        if (!edge.shore || edge.rail) continue;
        const r = ray(edge, p, dx, dz);
        if (r && r[0] < hit[1] + 0.2 && r[1] > hit[1]) far = Math.max(far, r[1] + 0.8);
      }
      to = surface(L, objects, p.x + dx * far, p.z + dz * far, p.y + 0.3);
      if (p.y - to.y > (to.water ? 10 : 3) || to.y > p.y + 0.3) to = null;
      else kind = 'vault';
    }
    if (!to) {
      // A swimmer's model origin is below the water, not planted feet. Measure the
      // reach from the surface posture, but animate from the actual model position.
      const feet = P.swimming ? p.y + (w.swimReachOffset || 0) : p.y;
      const min = o.shore ? 0.98 : 1;
      if (o.rail || o.noStand || h - p.y < min || h - feet > 2.3) continue;
      const t = hit[0] + FOOT + 0.04, x = p.x + dx * t, z = p.z + dz * t;
      if (!contains(o, x, z, FOOT)) continue;
      // Leave a clear line for the next move over the rail before committing a swimmer to the coping.
      if (P.swimming && o.shore && objects.some(post => {
        if (!post.shorePost || post.off) return false;
        const a = (post.x - x) * dx + (post.z - z) * dz;
        return a >= 0 && a <= 2 && overlaps(post, { x: x + a * dx, z: z + a * dz }, R);
      })) continue;
      to = { x, y: h + EPS, z, water: false, support: o }; kind = 'mantle';
    }
    const move = { kind, from: point(p), to: point(to), apexY: Math.max(h, p.y, to.y) + 0.12,
      water: to.water, support: to.support };
    if (!safe(L, move.to) || blocked(move.to, objects)) continue;
    let clear = true;
    for (let i = 1; i <= 24; i++) {
      const at = positionAt(move, i / 24);
      // The kit coping projects 6 cm past the old swimmer collision margin on
      // the key. Allow that existing contact only during the vertical lift.
      const contact = ((P.swimming && o.shore && hit[0] < FOOT) || (o.loose && hit[0] < R)) && i / 24 <= 0.3 ? o : null;
      if (blocked(at, objects, contact) || w.sealed?.(at.x, at.z) || (w.inBounds && !w.inBounds(at.x, at.z))) { clear = false; break; }
    }
    if (clear) return move;
  }
  return P.swimming ? boatProbe(P, L) : null;
}

// Index stores references, so off flags from breakable furniture remain live. The
// query itself never stamps colliders or changes surf.last (unlike collide()/at()).
export function createQuery(objects) {
  const grid = new Map(), cell = 8;
  const add = o => {
    const x0 = o.c ? o.x - o.r : o.x0, x1 = o.c ? o.x + o.r : o.x1;
    const z0 = o.c ? o.z - o.r : o.z0, z1 = o.c ? o.z + o.r : o.z1;
    for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++) for (let j = Math.floor(z0 / cell); j <= Math.floor(z1 / cell); j++) {
      const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o);
    }
  };
  for (const o of objects) add(o);
  const query = (x, z, r = 5) => {
    const out = new Set();
    for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) for (let j = Math.floor((z - r) / cell); j <= Math.floor((z + r) / cell); j++) {
      for (const o of grid.get(i + ',' + j) || []) out.add(o);
    }
    return [...out];
  };
  query.add = add;
  return query;
}

// Static additions are indexed once, not appended to every nearby result. Loose
// bodies have no public grid query, so refresh their small moving index at the
// movement/hint boundary; repeated pure probes only visit nearby cells.
export function createWorldQuery(L, edges, bodies) {
  const lists = [L.props.cols, L.solids, L.surf.list], counts = lists.map(a => a.length);
  const loose = looseObstacles(bodies), tails = lists.map(a => a[a.length - 1]);
  let fixed = createQuery([...lists.flat(), ...edges, ...loose]);
  let moving = createQuery([]);
  let lastAwake = null;
  function refresh(awake = null) {
    // Debug fixtures can remove/replace a tail entry. Do not leave a ghost wall
    // in the index after that fixture is restored; normal appends remain O(new).
    if (lists.some((a, k) => a.length < counts[k] || (counts[k] && a[counts[k] - 1] !== tails[k]))) {
      fixed = createQuery([...lists.flat(), ...edges, ...loose]);
      lists.forEach((a, k) => { counts[k] = a.length; tails[k] = a[a.length - 1]; });
    }
    for (let k = 0; k < lists.length; k++) {
      const a = lists[k];
      while (counts[k] < a.length) fixed.add(a[counts[k]++]);
      tails[k] = a[a.length - 1];
    }
    // Sleeping furniture cannot change cells. A transition to zero still gets
    // one final refresh; live flags also invalidate bodies reset to their home.
    if (awake === 0 && lastAwake === 0) return;
    lastAwake = awake;
    const positions = [];
    for (const b of bodies) if (!b.hidden && (b.moved || b.awake)) positions.push({ x0: b.x, x1: b.x, z0: b.z, z1: b.z, body: b });
    moving = createQuery(positions);
  }
  refresh();
  return {
    refresh,
    near(x, z, r = 5) {
      const local = moving(x, z, 6).map(o => o.body).filter(b => Math.abs(b.x - x) < 6 && Math.abs(b.z - z) < 6);
      return [...fixed(x, z, r), ...looseObstacles(local, true)];
    },
  };
}

// Street benches belong to loose.bodies, not props.cols. Keep sleeping furniture
// indexed, with live invalidation if a car moves it; awake bodies are blockers.
export function looseObstacles(bodies, moving = false) {
  return bodies.filter(b => !b.hidden && !!(b.moved || b.awake) === moving).map(b => {
    const [hx, hy, hz] = b.K.he, c = Math.abs(Math.cos(b.yaw)), s = Math.abs(Math.sin(b.yaw));
    const x = c * hx + s * hz, z = s * hx + c * hz;
    if (moving) return { c: true, x: b.x, z: b.z, r: Math.hypot(hx, hz), h: b.y + hy, y0: b.y - hy, noTraverse: true };
    return { x0: b.x - x, x1: b.x + x, z0: b.z - z, z1: b.z + z, h: b.y + hy, y0: b.y - hy, loose: true,
      get off() { return b.hidden || b.moved || b.awake; } };
  });
}

// One owner for both dry and swim moves. swim.sleep advances it while BUSY.CLIMB
// suspends the ordinary movement branches in app/loop.js.
export function createTraversal(game) {
  const P = game.player, L = game.L;
  let move = null, elapsed = 0, support = null, hintFrame = 0, hint = null, released = true;
  let hintPose = null;
  const api = {
    get active() { return !!move; },
    get ready() { return released; },
    get move() { return move; },
    get label() { return hint?.kind === 'vault' ? 'VAULT' : hint ? 'CLIMB UP' : null; },
    probe: () => probe(P, L),
    refreshHint() {
      if (L.vault.disabled() || (!P.onGround && !P.swimming)) { hint = null; hintPose = null; return; }
      if (hintFrame++ % 10 !== 0) return;
      const p = P.pos, down = game.input?.isDown('Space');
      if (!down && hintPose && p.x === hintPose.x && p.y === hintPose.y && p.z === hintPose.z && P.yaw === hintPose.yaw) return;
      L.vault.refresh?.();
      hint = probe(P, L); hintPose = { ...point(p), yaw: P.yaw };
    },
    release(down) { if (!down && !game.input?.isDown('Space')) released = true; },
    start(plan) {
      if (!released || move || L.vault.disabled()) return false;
      const next = plan || probe(P, L);
      if (!next) return false;
      move = next; elapsed = 0; hint = null; released = false;
      P.climbing = true; P.onGround = false; P.leap = false; P.fallFrom = P.pos.y;
      P.vel.set(0, 0, 0); P.vy = 0; P.speed = 0; game.busy = BUSY.CLIMB;
      return true;
    },
    cancel() {
      if (!move) return;
      move = null; P.climbing = false; hint = null;
      if (game.busy === BUSY.CLIMB) game.busy = null;
      P.resetPose();
    },
    step(dt) {
      if (!move) return;
      if (game.busy !== BUSY.CLIMB || game.vehicle || game.inside || P.hidden) { api.cancel(); return; }
      // A car or pedestrian can enter the destination during the short animation.
      // Return to the starting side rather than pushing anyone out of the way.
      if (!landingClear(move, L)) {
        P.pos.set(move.from.x, move.from.y, move.from.z); P.vy = 0;
        P.onGround = !move.water && !P.swimming; api.cancel(); return;
      }
      elapsed += dt;
      const t = Math.min(1, elapsed / (move.kind === 'vault' ? 0.45 : 0.7));
      const q = positionAt(move, t); P.pos.set(q.x, q.y, q.z);
      P.poseTraversal(move.kind, t);
      if (t >= 1) {
        const done = move; support = done.support; api.cancel();
        P.onGround = !done.water; P.vy = 0; P.fallFrom = P.pos.y;
        P.sy = P.pos.y; P.shadow.visible = !done.water && !P.hidden;
        if (done.boat && game.boats) {
          // The deck driver owns moving-boat coordinates after the mantle.
          game.boats.S.aboard = { boat: done.boat, lx: done.local.x, lz: done.local.z, ly: done.local.y, vx: 0, vz: 0, seat: null };
          game.input?.clearKeys();
        }
        if (!done.water) game.audio.step(0.45);
        P.animate(0, 0, null);
      }
    },
    floorAt(x, z) {
      if (!support || support.off || !contains(support, x, z)) return -Infinity;
      const h = height(support, x, z, L) + EPS;
      return P.pos.y >= h - 0.35 ? h : -Infinity;
    },
    onCoping() { return !!support?.shore && contains(support, P.pos.x, P.pos.z) && P.pos.y >= support.h; },
    // Seawalls used to exist only as a world clamp. Keep their central rail solid
    // while standing on the newly reachable coping, without altering world props.
    edgeCollision(ox, oz) {
      if (!support?.shore) return;
      const edges = L.vault.near(P.pos.x, P.pos.z, 1).filter(o => o.shore && o.rail);
      if (blocked(P.pos, edges)) { P.pos.x = ox; P.pos.z = oz; P.vel.x = P.vel.z = 0; }
    },
    reset() { api.cancel(); support = null; hint = null; hintPose = null; hintFrame = 0; released = true; },
  };
  return api;
}
