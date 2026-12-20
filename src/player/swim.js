// Swimming. Walk off the beach: the sand slopes away (world/sea.js), you wade (slower the deeper it gets,
// no skates), then swim once the water is deeper than ~1.14 m. At the surface WASD swims a front crawl
// (Shift = faster stroke, spends stamina); C dives, Space rises; underwater you swim in 3D along the
// camera's pitch. A breath meter drains while the head is under; empty and you lose health (and at 0 the
// usual KNOCKED OUT). Breath refills at the surface. Climb out on the beach (wading), at a ledge (Space), or a ladder (E).
// The pier's edge is a leap: jump at the rail. A strong current pushes swimmers back past SAFE_D.
//
// POSES: every pose is data ("pivot name -> [rx, ry, rz]") returned by the functions in POSES and applied by
// applyPose() to the pivots the character model exposes (body, head, armL, armR, legL, legR + legX.shin).
// Nothing else touches the courier's joints while swimming, so porting to another character model means
// mapping these names, nothing more.
import { clamp, damp, angleDelta, PI, reducedMotion, timeU } from '../core/util.js';
import { waveAt } from '../world/waves.js';
import { HZ, HX, PIER, KEY, MPIER, CAUSEWAY, APIER, HALCYON_COPING, onLand, onRoad } from '../world/layout.js';
import { HALCYON } from '../world/halcyon.js';
import { onTidewell } from '../world/tidewell.js';
import { onLinkLand, lanternShelter, lanternLadderAt, clearSwimmer } from '../world/links.js';
import { WL, FLOAT_Y, WADE_MAX, SAFE_D, LIMIT_D, bedAt, depthAt, islandDist, onDeck, pushFromSolids, nearLadder, nearestLand } from '../world/sea.js';
import { inParkGrid, parkBed, BW_BOXES, BRIDGE } from '../world/park.js';
import { SPAN_X0, SPAN_X1 } from '../world/causewaySpan.js';
import { BUSY } from '../game/playerState.js';
import { createWorldQuery, createTraversal } from './vault.js';

const BREATH_S = 24;               // seconds of air
const HIP = 0.96;                  // rig units above the feet

// The legacy seawalls have no prop colliders: skating uses clampToWorld instead.
// Describe their two coping strips and central rail here, keeping world placement
// read-only. Kit bays use the actual placed bounds from waterfrontBuilder.
function traversalWorld(game) {
  const { L, player: P } = game, edges = [...HALCYON_COPING];
  function wall(alongX, fixed, a0, a1, top = 0.99, half = 0.725, railHalf = 0.045, railTop = 1.85) {
    if (a1 <= a0) return;
    const part = (lo, hi, h, rail = false) => edges.push(alongX
      ? { x0: a0, x1: a1, z0: fixed + lo, z1: fixed + hi, h, y0: rail ? top : -3, shore: true, rail }
      : { x0: fixed + lo, x1: fixed + hi, z0: a0, z1: a1, h, y0: rail ? top : -3, shore: true, rail });
    part(-half, -railHalf, top); part(railHalf, half, top); part(-railHalf, railHalf, railTop, true);
  }
  const [west, east] = HALCYON.banks;
  const runs = [
    [false, HX - 0.2, -HZ - 0.4, 78, 'old'],
    [false, east.cut.fixed, -HZ - 0.4, east.cut.a0, 'old'],
    [false, east.cut.fixed, east.cut.a1, 78, 'old'],
    [true, -HZ + 0.2, -HX - 0.4, HX + 0.4, 'old'],
    [false, west.cut.fixed, KEY.z0, west.cut.a0, 'key'],
    [false, west.cut.fixed, west.cut.a1, KEY.z1, 'key'],
    [false, KEY.x0 - 0.2, KEY.z0, KEY.z1, 'key'],
    [true, KEY.z0 - 0.2, KEY.x0, KEY.x1, 'key'],
    [true, KEY.z1 + 0.2, KEY.x0, BRIDGE.x - BRIDGE.w / 2 - 0.3, 'key'],
    [true, KEY.z1 + 0.2, BRIDGE.x + BRIDGE.w / 2 + 0.3, MPIER.x0 - 0.2, 'key'],
    [true, KEY.z1 + 0.2, MPIER.x1 + 0.2, KEY.x1, 'key'],
  ];
  for (const [along, fixed, lo, hi, district] of runs) {
    const bays = (L.waterfront?.[district]?.pieces || []).filter(p => p.model === 'seawallStraight' &&
      Math.abs((along ? p.z : p.x) - fixed) < 0.02 && (along ? p.x : p.z) > lo && (along ? p.x : p.z) < hi)
      .sort((a, b) => (along ? a.x - b.x : a.z - b.z));
    let at = lo;
    for (const bay of bays) {
      const b = bay.bounds, a0 = Math.max(lo, along ? b[0] : b[4]), a1 = Math.min(hi, along ? b[1] : b[5]);
      wall(along, fixed, at, a0);
      wall(along, fixed, a0, a1, b[3], 0.86, 0.12, b[3] + 1.12);
      at = a1;
    }
    wall(along, fixed, at, hi);
  }
  // The dry pier decks are not registered in surf (their height is zero).
  for (const d of [PIER, MPIER]) edges.push({ ...d, h: 0, y0: -3 });
  // Boardwalk tops are already surfaces; BW_BOXES supplies their water-side walls.
  for (const b of BW_BOXES) {
    const x = (b[0] + b[1]) / 2, z = (b[2] + b[3]) / 2;
    const top = L.surf.list.find(o => o.rect && x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && o.y < 2);
    if (top) edges.push({ x0: b[0], x1: b[1], z0: b[2], z1: b[3], h: top.y, y0: -3 });
  }
  const spatial = createWorldQuery(L, edges, game.loose?.bodies || []), near = spatial.near;
  const refresh = () => spatial.refresh(game.loose?.awake);
  return {
    edges, near, refresh, onLand, onDeck, depthAt, onRoad, floatY: FLOAT_Y, swimReachOffset: WL - FLOAT_Y,
    groundAt: (x, z) => P.groundAt(x, z),
    inBounds: (x, z) => islandDist(x, z) < LIMIT_D - 1 || lanternShelter(x, z),
    sealed: (x, z) => (x > APIER.x0 - 1 && x < APIER.x1 + 1 && z > APIER.z0 - 1 && z < APIER.z1 + 1) ||
      (x > SPAN_X0 - 1 && x < SPAN_X1 + 1 && z > CAUSEWAY.z0 - 3 && z < CAUSEWAY.z1 + 3) ||
      (Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 + 1 && z > BRIDGE.z0 && z < BRIDGE.z1),
    disabled: () => !!(game.busy || game.inside || game.vehicle || game.act?.mode || game.spire?.on || game.cine?.active || P.stagger > 0),
    cars: () => game.vehicles.all(), people: () => game.peds?.peds || [],
    vehicleBlocked: p => game.vehicles.all().some(v => !v.off && Math.abs(v.y - p.y) < 1.6 &&
      Math.abs(v.x - p.x) < 6 && Math.abs(v.z - p.z) < 6 &&
      game.vehicles.circlesOf(v, []).some(c => Math.hypot(c[0] - p.x, c[1] - p.z) < c[2] + 0.46)),
    boats: () => (game.boats?.boats || []).filter(b => b.role === 'own' || b === game.boats.S.rent || b === game.boats.S.test),
    boatPoint: (b, p) => game.boats.toWorld(b, p.x, p.y, p.z, {}),
  };
}

// ---------------------------------------------------------------- poses (data, in one place)
// pose: { y: body offset, rx/ry/rz: body rotation about the hips, head: [x,y,z], armL/armR: [x,y,z], legL/legR: [x,z] (thigh swing, spread), kneeL, kneeR }
export const POSES = {
  // upright, sculling with the hands, bicycling with the legs; the water is at the chin
  tread(t) {
    const s = Math.sin(t * 2.6), c = Math.cos(t * 2.6);
    return { y: -0.52 + Math.sin(t * 1.5) * 0.03, rx: 0.1, ry: 0, rz: 0, head: [-0.1, 0, 0], armL: [-0.7 + s * 0.25, 0, 0.95], armR: [-0.7 - s * 0.25, 0, -0.95], legL: [-0.5 + c * 0.45, 0.18], legR: [-0.5 - c * 0.45, -0.18], kneeL: 0.9 - c * 0.5, kneeR: 0.9 + c * 0.5 };
  },
  // front crawl: arms windmill (rotation about the shoulder), legs flutter, the head turns to breathe
  crawl(t, k) {
    const a = t * (1 + 0.5 * k), fl = Math.sin(t * 6.5);
    return { y: 0.06, rx: 1.42, ry: 0, rz: Math.sin(a) * 0.22, head: [-0.75, Math.sin(a + 1.2) * 0.5, 0], armL: [a, 0, 0.1], armR: [a + PI, 0, -0.1], legL: [fl * 0.3, 0.04], legR: [-fl * 0.3, -0.04], kneeL: 0.25 + Math.max(0, fl) * 0.35, kneeR: 0.25 + Math.max(0, -fl) * 0.35 };
  },
  // underwater: arms stretched ahead, long slow kicks; rx tilts with the direction of travel
  glide(t, k, rx) {
    const fl = Math.sin(t * 3.2) * (0.15 + 0.3 * k);
    return { y: 0, rx, ry: 0, rz: 0, head: [-0.2, 0, 0], armL: [PI * 0.93, 0, 0.14], armR: [PI * 0.93, 0, -0.14], legL: [fl, 0.04], legR: [-fl, -0.04], kneeL: 0.3 + Math.max(0, fl), kneeR: 0.3 + Math.max(0, -fl) };
  },
  // up a ladder: hands over head, knees alternately up
  climb(t) {
    const s = Math.sin(t * 5.2);
    return { y: 0, rx: 0.12, ry: 0, rz: 0, head: [-0.35, 0, 0], armL: [-2.75 + s * 0.55, 0, 0.18], armR: [-2.75 - s * 0.55, 0, -0.18], legL: [-0.2 - Math.max(0, s) * 0.9, 0.05], legR: [-0.2 - Math.max(0, -s) * 0.9, -0.05], kneeL: 0.3 + Math.max(0, s) * 1.1, kneeR: 0.3 + Math.max(0, -s) * 1.1 };
  },
  // wading: arms a little out for balance (only the arms; the legs come from the walking gait)
  wade(t) {
    const s = Math.sin(t);
    return { armL: [-0.25 - s * 0.25, 0, 0.75], armR: [-0.25 + s * 0.25, 0, -0.75] };
  },
};
// the pivots, by name; partial poses leave the others alone
const NUM = ['y', 'rx', 'ry', 'rz'];
function blend(cur, tgt, rate, dt) {
  const k = 1 - Math.exp(-rate * dt);
  for (const f of NUM) if (tgt[f] !== undefined) cur[f] = cur[f] === undefined ? tgt[f] : cur[f] + (tgt[f] - cur[f]) * k;
  for (const f of ['head', 'armL', 'armR']) if (tgt[f]) { const a = cur[f] || (cur[f] = tgt[f].slice()); for (let i = 0; i < 3; i++) a[i] += (tgt[f][i] - a[i]) * k; }
  for (const f of ['legL', 'legR']) if (tgt[f]) { const a = cur[f] || (cur[f] = tgt[f].slice()); for (let i = 0; i < 2; i++) a[i] += (tgt[f][i] - a[i]) * k; }
  for (const f of ['kneeL', 'kneeR']) if (tgt[f] !== undefined) cur[f] = cur[f] === undefined ? tgt[f] : cur[f] + (tgt[f] - cur[f]) * k;
  return cur;
}
// write a pose onto the model's pivots. The body turns about the hips (not the feet).
export function applyPose(model, o, rootY) {
  const m = model, h = HIP;
  if (o.rx !== undefined) {
    const cx = Math.cos(o.rx), sx = Math.sin(o.rx), cy = Math.cos(o.ry || 0), sy = Math.sin(o.ry || 0), cz = Math.cos(o.rz || 0), sz = Math.sin(o.rz || 0);
    m.root.position.y = rootY;
    m.body.position.set(h * sz * cy, (o.y || 0) + h - h * (cz * cx - sz * sy * sx), -h * (cz * sx + sz * sy * cx));
    m.body.rotation.set(o.rx, o.ry || 0, o.rz || 0);
  }
  if (o.head) m.head.rotation.set(o.head[0], o.head[1], o.head[2]);
  if (o.armL) m.armL.rotation.set(o.armL[0], o.armL[1], o.armL[2]);
  if (o.armR) m.armR.rotation.set(o.armR[0], o.armR[1], o.armR[2]);
  if (o.legL) { m.legL.rotation.set(o.legL[0], 0, o.legL[1]); m.legR.rotation.set(o.legR[0], 0, o.legR[1]); }
  if (o.kneeL !== undefined) { m.legL.shin.rotation.x = o.kneeL; m.legR.shin.rotation.x = o.kneeR; }
  if (o.legL && m.skirt && m.skirt.visible) m.skirt.drape(m.legL.rotation.x, m.legL.rotation.z, m.legR.rotation.x, m.legR.rotation.z);
}

export function createSwim(game) {
  const { player, hud, audio, fx, L } = game;
  const P = player, pos = P.pos;
  // Scale floating poses about the waterline. Keep the simulation origin for
  // wading, ledge reach and ladders, and blend the lift away on climbing out.
  const scale = P.model.root.scale.y, floatLift = (WL - FLOAT_Y) * (1 / scale - 1);
  const S = {
    wet: false, mode: 'dry', depth: 0, breath: 1, stamina: 1, submerged: false, current: 0, ladder: null, sprinting: false,
    sy: 0, vy: 0, speedXZ: 0, climb: null, pose: {}, phase: 0, drownT: 0, curToast: 0, lastPose: 'tread', free: false,
    splashes: 0, bubbleT: 0, strokeN: 0, ko: 0,
  };
  // the sand shelf under the courier's feet (see world/sea.js): lets the dry skating follow the slope
  // (and Sawgrass Key's mud banks and grassy hummocks, between the firm ground and the water: world/park.js)
  // (the Lantern Causeway's deck and Lantern Key are ground at y 0 over the sea and the marsh: world/links.js)
  P.groundAt = (x, z) => (onLinkLand(x, z) ? 0 : z > HZ - 0.5 && Math.abs(x) < HX + 12 && !onDeck(x, z) ? Math.min(0, bedAt(x, z)) : inParkGrid(x, z) && !onDeck(x, z) ? Math.min(0, parkBed(x, z)) : 0);
  L.vault = traversalWorld(game);
  P.vault = createTraversal(game);

  function splash(x, z, k = 1) {
    S.splashes++;
    fx.sparks(x, WL + 0.15, z, Math.round(10 + 22 * k), '#d8f6ff');
    audio.splash(k);
    if (k > 0.8 && !reducedMotion) fx.shake = Math.max(fx.shake, 0.12 * k);
    if (game.sea && game.sea.bubbles) game.sea.bubbles.burst(x, WL - 0.4, z, Math.round(6 + 10 * k));
  }

  function setCam(cam, on) {
    if (on) { cam.minY = -400; cam.minPitch = -1.15; cam.floorAt = (x, z) => (depthAt(x, z) > 0 ? bedAt(x, z) : -1e9); }
    else { cam.minY = 0.5; cam.minPitch = -0.12; cam.floorAt = null; cam.maxY = 1e9; }
  }

  function leave() {            // out of the water: hand the courier back to the skating code
    if (S.wet) { P.vy = Math.max(0, S.vy); P.swimming = false; P.shadow.visible = !P.hidden; P.resetPose(); P.onGround = true; }
    S.wet = false; S.mode = 'dry'; S.submerged = false; S.current = 0; S.ladder = null; S.climb = null; S.free = false;
  }

  // ---------------------------------------------------------------- climbing a pier or causeway ladder
  const ladderAt = () => nearLadder(pos.x, pos.z) || lanternLadderAt(pos.x, pos.z);
  const canClimb = l => (S.mode === 'swim' || (l.nx !== undefined && S.mode === 'wade')) && S.sy > FLOAT_Y - 0.9;
  function startClimb(l) {
    S.climb = { l, t: 0, x0: pos.x, z0: pos.z, y0: S.sy, base: S.mode === 'wade' ? S.sy : FLOAT_Y };
    S.mode = 'climb'; P.vel.set(0, 0, 0);
    audio.splash(0.4);
  }
  function stepClimb(dt, cam) {
    const c = S.climb, l = c.l;
    c.t += dt;
    const nx = l.nx ?? l.s, nz = l.nz ?? 0, yaw = Math.atan2(-nx, -nz);
    const hx = l.x + nx * 0.62, hz = l.z + nz * 0.62;
    const inset = l.inset ?? (l.rail ? 1.55 : 1.35), tx = l.x - nx * inset, tz = l.z - nz * inset;
    const y = l.y ?? 0, rail = l.rail ?? 0;
    const T0 = 0.55, T1 = T0 + 1.5 + (y + rail) * 0.65, T2 = T1 + 0.85;
    P.yaw += angleDelta(P.yaw, yaw) * (1 - Math.exp(-12 * dt));
    P.speed = 0;
    if (c.t < T0) {
      const k = c.t / T0, e = k * k * (3 - 2 * k);
      pos.x = c.x0 + (hx - c.x0) * e; pos.z = c.z0 + (hz - c.z0) * e; S.sy = c.y0 + (c.base - c.y0) * e;
      S.pose = blend(S.pose, POSES.tread(S.phase), 8, dt);
    } else if (c.t < T1) {
      const k = (c.t - T0) / (T1 - T0);
      pos.x = hx; pos.z = hz; S.sy = c.base + (y + rail - c.base) * k;
      S.phase += dt * 1.3;
      S.pose = blend(S.pose, POSES.climb(S.phase * 3.2), 12, dt);
      const step = Math.floor(k * (7 + (y + rail) * 3));
      if (step !== c.step) { c.step = step; audio.step(0.8); }
    } else if (c.t < T2) {
      const k = (c.t - T1) / (T2 - T1), e = k * k * (3 - 2 * k);
      pos.x = hx + (tx - hx) * e; pos.z = hz + (tz - hz) * e;
      S.sy = y + rail * Math.min(1, (1 - k) * 3) + Math.sin(k * PI) * 0.35;
      P.speed = 2.4;
    } else {
      pos.set(tx, y, tz); P.vel.set(-nx * 0.5, 0, -nz * 0.5); P.vy = S.vy = 0; S.sy = y;
      S.climb = null; leave(); setCam(cam, false);
      if (l.nx !== undefined) hud.toast('DRY LAND');
      else hud.toast('BACK ON THE PIER', 'DRY LAND');
      P.onGround = true; P.animate(dt, 0, null);
      return;
    }
    pos.y = S.sy;
    if (c.t >= T1) { P.resetPose(); P.onGround = true; P.animate(dt, 0, null); pos.y = S.sy; P.model.root.position.y = S.sy; }
    else {
      P.model.root.position.set(pos.x, S.sy, pos.z); P.model.root.rotation.set(0, P.yaw, 0);
      applyPose(P.model, S.pose, S.sy);
    }
    P.shadow.visible = false;
    cam.minY = -400; cam.minPitch = -1.15;
  }

  const api = {
    S,
    // ---- read by the HUD, touch controls and tests
    get wet() { return S.wet; },
    get mode() { return S.mode; },
    state() { return { wet: S.wet, mode: S.mode, depth: +S.depth.toFixed(2), breath: +S.breath.toFixed(2), stamina: +S.stamina.toFixed(2), submerged: S.submerged, current: S.current, x: +pos.x.toFixed(1), y: +pos.y.toFixed(2), z: +pos.z.toFixed(1), ladder: !!S.ladder, splashes: S.splashes }; },
    interact() {
      if (!S.wet || S.climb) return false;
      const l = ladderAt();
      if (l && canClimb(l)) { startClimb(l); return true; }
      if (l) { hud.toast('SWIM UP TO THE LADDER', 'COME UP FOR AIR FIRST'); return true; }
      return false;
    },
    touchButtons() {
      if (!S.wet || S.climb) return [];
      return [...(S.ladder ? [['KeyE', 'CLIMB']] : []), ['KeyC', 'DIVE'], ['Space', P.vault.label || 'UP']];
    },
    hint() {
      if (S.climb) return [];
      const out = [];
      if (S.ladder) out.push(['E', 'climb the ladder']);
      if (S.mode === 'swim') out.push(['WASD', 'swim'], ['Shift', 'faster stroke'], ['C', 'dive'], ['Space', P.vault.label || 'rise']);
      else out.push(['WASD', 'wade'], ['Shift', 'push on']);
      out.push(['V', 'camera view']);
      return out;
    },
    // not in play (indoors, in a scene, in a vehicle): drop the swimming state
    sleep(cam) {
      L.vault.refresh?.();
      if (P.vault.active) {
        P.vault.step(game.dt || 0);
        if (game.busy === BUSY.CLIMB) return;
      }
      if (S.wet || S.climb) { leave(); setCam(cam, false); } S.breath = Math.min(1, S.breath + 0.02);
    },
    splash,
    // put the courier into the water at (x, z) on the surface (vehicles that sink, the helicopter, tests)
    drop(x, z, vx = 0, vz = 0, y = WL + 0.2) {
      pos.set(x, y - HIP * 0, z); P.vel.set(vx, 0, vz); P.vy = -1; P.onGround = false; P.leap = false;
      clearSwimmer(pos, true);
      // A bail at a landfall can still be over dry ground or the islet.
      if (pos.y < 0 && (onLinkLand(pos.x, pos.z) || onTidewell(pos.x, pos.z))) pos.y = 0;
    },
    // advance one frame. Returns true when it moved the courier (so player.update is skipped).
    update(dt, ctl, cam) {
      L.vault.refresh?.();
      P.vault.release(ctl.up || ctl.jump);
      if (S.climb) { S.wet = true; stepClimb(dt, cam); return true; }
      if (S.wet) clearSwimmer(pos);
      const x = pos.x, z = pos.z, depth = depthAt(x, z);
      const onPierDeck = onDeck(x, z) && pos.y > -0.3;
      // (a deck or stairs over the marsh: the boardwalk, the outpost's porch ... world/surfaces.js: she stands on it, dry)
      const sh = Math.max(P.vault.floorAt(x, z), depth > 0.04 && !onPierDeck ? L.surf.at(x, z, pos.y + 0.6) : 0), onSurf = sh > 0.3 && pos.y > sh - 0.35;
      const wet = depth > 0.04 && !onPierDeck && !onSurf;
      if (!wet) {
        if (S.wet) { leave(); setCam(cam, false); }
        S.depth = 0; S.submerged = false; S.current = 0; S.ladder = null;
        S.breath = Math.min(1, S.breath + dt * 0.6); S.stamina = Math.min(1, S.stamina + dt * 0.3);
        return false;
      }
      if (!S.wet) {                       // just went in
        S.wet = true; S.sy = pos.y; S.vy = P.vy; S.phase = 0; S.pose = {};
        P.swimming = true; P.leap = false;
        setCam(cam, true);
        if (pos.y < WL + 0.3 && P.vy < -2.5) splash(x, z, 0.5);
        else if (pos.y > FLOAT_Y + 0.2 && depth > WADE_MAX) { /* falls in: splashes when it lands */ }
        else audio.splash(0.3);
      }
      S.depth = depth;
      const bed = bedAt(x, z);
      S.mode = S.mode === 'swim' ? (depth > WADE_MAX - 0.1 ? 'swim' : 'wade') : (depth > WADE_MAX + 0.06 ? 'swim' : 'wade');
      if (S.mode === 'swim' && S.lastPose === 'wade') S.pose = {};
      if ((ctl.jump || ctl.up) && !(S.ko > 0)) {
        const plan = P.vault.probe();
        if (plan && P.vault.start(plan)) { leave(); setCam(cam, false); P.onGround = false; P.vy = 0; return true; }
      }

      // ---- movement intent, camera-relative
      const fx_ = Math.sin(cam.yaw), fz = Math.cos(cam.yaw);
      let ix = fx_ * ctl.move - fz * ctl.strafe, iz = fz * ctl.move + fx_ * ctl.strafe;
      const len = Math.hypot(ix, iz), mag = Math.min(1, len);
      if (len > 0) { ix /= len; iz /= len; }
      const wantSprint = ctl.sprint && mag > 0.3 && S.stamina > 0.04 && !(S.ko > 0);
      S.sprinting = wantSprint;
      let top, rate = 3.2;
      if (S.mode === 'wade') {
        top = (wantSprint ? 5.2 : 3.4) * (1 - 0.55 * clamp(depth / WADE_MAX, 0, 1)); rate = 5;
      } else top = (wantSprint ? 5.0 : 2.9) * (S.submerged ? 0.92 : 1);
      top *= mag;
      if (wantSprint && S.mode === 'swim') S.stamina = Math.max(0, S.stamina - dt * 0.22 * (game.eat && game.eat.refreshed ? 0.6 : 1)); else S.stamina = Math.min(1, S.stamina + dt * (len > 0 ? 0.12 : 0.28));

      // ---- the strong current beyond the safe radius: a drift towards the island, never a wall
      const d = islandDist(x, z), shelter = game.boats?.sheltered(x, z);
      const byDeck = lanternShelter(x, z);
      let pushX = 0, pushZ = 0;
      if (d > SAFE_D && !shelter && !byDeck) {
        const over = d - SAFE_D, [cx, cz] = nearestLand(x, z);
        let nx = cx - x, nz = cz - z; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
        const s = Math.min(1.2 + over * 0.12, 6.5);
        pushX = nx * s; pushZ = nz * s; S.current = Math.min(1, over / 12 + 0.25);
        S.curToast -= dt;
        if (S.curToast <= 0) { hud.toast('STRONG CURRENT', 'IT IS PUSHING YOU BACK TOWARDS THE ISLAND'); S.curToast = 4; }
      } else { S.current = 0; S.curToast = 0; }
      const tvx = ix * top + pushX, tvz = iz * top + pushZ;
      P.vel.x = damp(P.vel.x, tvx, rate, dt); P.vel.z = damp(P.vel.z, tvz, rate, dt);
      pos.x += P.vel.x * dt; pos.z += P.vel.z * dt;
      pushFromSolids(pos, 0.5, S.sy);
      if (islandDist(pos.x, pos.z) > LIMIT_D && !shelter && !lanternShelter(pos.x, pos.z)) {
        // Stepping out of the corridor offshore mustn't teleport the swimmer to the island limit.
        if (byDeck) { pos.x = x; pos.z = z; }
        else {
          const [cx, cz] = nearestLand(pos.x, pos.z), ddx = pos.x - cx, ddz = pos.z - cz, dl = Math.hypot(ddx, ddz) || 1;
          pos.x = cx + ddx / dl * LIMIT_D; pos.z = cz + ddz / dl * LIMIT_D;
        }
      }
      clearSwimmer(pos);
      S.speedXZ = Math.hypot(P.vel.x, P.vel.z);
      P.speed = S.speedXZ;
      let turn = 0;
      if (S.speedXZ > 0.35) { turn = angleDelta(P.yaw, Math.atan2(P.vel.x, P.vel.z)); P.yaw += turn * (1 - Math.exp(-8 * dt)); }
      const bed2 = bedAt(pos.x, pos.z);

      if (S.mode === 'wade') {
        // feet on the bed; falling in lands on it
        S.vy -= 23 * dt; S.sy += S.vy * dt;
        if (S.sy <= bed2) { if (S.vy < -4) splash(pos.x, pos.z, 0.5); S.sy = bed2; S.vy = 0; }
        else if (S.sy - bed2 < 0.4 && S.vy <= 0) S.sy = bed2;
        S.submerged = false; S.lastPose = 'wade';
        pos.y = S.sy; P.onGround = true; P.vy = 0;
        S.phase += dt * (1.2 + S.speedXZ * 0.9);
        const prev = S.strokeN; S.strokeN = Math.floor(S.phase / PI);
        if (S.strokeN !== prev && S.speedXZ > 0.8) audio.wadeStep(clamp(S.speedXZ / 4, 0.3, 1));
        P.phase = S.phase;
        P.animate(dt, turn, null);
        // knees up high through the water, arms out
        const m = P.model, kk = 0.5 + clamp(depth / WADE_MAX, 0, 1) * 0.5;
        m.legL.shin.rotation.x += 0.35 * kk * Math.max(0, Math.sin(S.phase)); m.legR.shin.rotation.x += 0.35 * kk * Math.max(0, -Math.sin(S.phase));
        applyPose(P.model, POSES.wade(S.phase), 0);
        P.shadow.visible = false;
        S.breath = Math.min(1, S.breath + dt * 0.6);
      } else {
        // ---- vertical: float, dive (C), rise (Space), and in 3D along the camera's pitch underwater
        // the swell lifts a swimmer out at sea (world/waves.js; flat inshore)
        const wv = waveAt(pos.x, pos.z, timeU.value), top_ = FLOAT_Y + wv, floor = bed2 - 0.62;
        const airborne = S.sy > top_ + 0.06;
        if (airborne) {
          S.vy -= 23 * dt; S.sy += S.vy * dt;
          if (S.sy <= top_) { splash(pos.x, pos.z, clamp(-S.vy / 8, 0.3, 1.2)); S.vy *= 0.35; S.sy = top_; }
        } else {
          const look = -Math.sin(cam.pitch - 0.2);                        // + up, - down
          let tv = 0;
          const forward = ctl.move > 0.05 ? ctl.move : 0, deep = S.sy < top_ - 0.55;
          if (deep || look < -0.5) tv += look * top * forward;            // 3D swimming (at the surface only a steep look-down dives)
          if (ctl.down) tv -= 2.3;
          if (ctl.up) tv += 2.4;
          if (!ctl.down && !ctl.up && Math.abs(tv) < 0.3) tv += S.sy < top_ - 0.1 ? 0.55 : 0;       // buoyancy
          S.vy = damp(S.vy, tv, 4, dt);
          S.sy += S.vy * dt;
          if (S.sy >= top_) { S.sy = top_; if (S.vy > 0) S.vy = 0; }
        }
        if (S.sy < floor) { S.sy = floor; if (S.vy < 0) S.vy = 0; }
        pos.y = S.sy; P.onGround = false; P.vy = S.vy;
        // ---- breath
        const rxNow = S.pose.rx === undefined ? 1.4 : S.pose.rx;
        const hip = S.sy + scale * (HIP + (S.pose.y ?? floatLift));
        const headTop = hip + scale * (0.74 * Math.cos(rxNow) + 0.15);
        const sub = headTop < WL + wv - 0.03 && !airborne;
        if (sub !== S.submerged) { S.submerged = sub; if (sub) audio.splash(0.15); }
        if (sub) {
          S.breath = Math.max(0, S.breath - dt / (BREATH_S * (game.save && game.save.vest ? (game.story && game.story.perk && game.story.perk('goldfin') ? 2.5 : 1.75) : 1)));   // the Buoy-O vest (Starboard Bait & Tackle)
          S.bubbleT -= dt;
          if (S.bubbleT <= 0) { S.bubbleT = 0.9 + Math.random() * 1.2; if (game.sea) game.sea.bubbles.emit(pos.x, hip + 0.2, pos.z); audio.bubble(); }
          if (S.breath <= 0) {
            S.drownT -= dt;
            if (S.drownT <= 0) { S.drownT = 0.7; game.rules.hurt(4); hud.toast('OUT OF BREATH', 'SWIM UP FOR AIR'); }
          }
        } else { S.breath = Math.min(1, S.breath + dt * 0.45); S.drownT = 0; }
        // ---- pose
        let name = 'tread';
        const moving = S.speedXZ > 0.55;
        const elev = Math.atan2(S.vy, Math.max(S.speedXZ, 0.3));
        if (S.submerged || S.sy < top_ - 0.45 || Math.abs(S.vy) > 1.2) name = 'glide';
        else if (moving) name = 'crawl';
        S.lastPose = name;
        const k = clamp(S.speedXZ / 3, 0, 1.6);
        S.phase += dt * (name === 'crawl' ? 2.6 + S.speedXZ * 1.3 : name === 'glide' ? 2 + S.speedXZ * 0.8 : 1);
        const prev = S.strokeN; S.strokeN = Math.floor(S.phase / PI);
        if (name === 'crawl' && S.strokeN !== prev) audio.stroke(0.5 + k * 0.4);
        const tgt = name === 'tread' ? POSES.tread(S.phase) : name === 'crawl' ? POSES.crawl(S.phase, k) : POSES.glide(S.phase, k, clamp(PI / 2 - elev * 0.85, 0.5, 2.65));
        tgt.y += floatLift;
        S.pose = blend(S.pose, tgt, name === 'glide' ? 6 : 8, dt);
        if (reducedMotion) { S.pose.rz *= 0.4; }
        P.model.root.position.set(pos.x, S.sy, pos.z); P.model.root.rotation.set(0, P.yaw, 0);
        applyPose(P.model, S.pose, S.sy);
        P.shadow.visible = false;
      }
      cam.maxY = S.submerged ? WL - 0.3 : 1e9;
      // a ladder in reach?
      const ladder = ladderAt();
      S.ladder = ladder && canClimb(ladder) ? ladder : null;
      if (S.ko > 0) S.ko -= dt;
      return true;
    },
  };
  return api;
}
