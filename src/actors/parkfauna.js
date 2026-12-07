// Sawgrass Key's wildlife (world/sawgrassModels.js models): alligators basking on the mudbanks, spoonbill flocks in
// the flats, herons on the boardwalk railings, brown pelicans over the bay, raccoons at the picnic bins after dark, a
// rare panther crossing the tower clearing at dusk and at night, and manatees in the quiet mangrove channel.
//
// One InstancedMesh per species (seven draw calls, only while the park is drawn and an animal of that kind is near
// the camera). Each model's moving parts are merged into it with a part tag and their pivot, and the vertex shader
// turns them from a per-instance action vector (aAct: x tail / neck / bill, y jaw / legs, z flap or the walk phase,
// w the wing fold or the stride), so the CPU writes one matrix and four numbers per animal, and only near the camera.
// The delivered birds come with their wings spread: the fold (w = 1) sweeps them back along the body for a standing
// pose. Nothing here can be hurt: whatever comes too close, they leave (slide into the water, fly off, run away).
//
// Every animal says what it is doing as album actions (game/parkAlbum.js: idle, takeoff, flying, dive, swim, roll,
// basking, sliding, feeding, silhouette, group) so the camera (game/park.js) can tell what is in the frame.
import * as THREE from 'three';
import { clamp, damp, angleDelta, PI, timeU, rng } from '../core/util.js';
import * as SM from '../world/sawgrassModels.js';
import { FAUNA, BW, CLEARING, PICNIC, CHANNELS, parkBed, parkKind, parkWhere, K } from '../world/park.js';
import { depthAt } from '../world/sea.js';

const WL = -0.6;
// part tags (the vertex shader's switch)
const BODY = 0, TAIL = 1, JAW = 2, WING_L = 3, WING_R = 4, LEGS = 5, NECK = 6, LFL = 7, LFR = 8, LBL = 9, LBR = 10, TAILP = 11;

function rigged(parts) {
  const geos = [];
  for (const [g, part, at] of parts) {
    const n = g.attributes.position.count;
    if (at) g.translate(at[0], at[1], at[2]);
    g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1));
    const pv = new Float32Array(n * 3); if (at) for (let i = 0; i < n; i++) { pv[i * 3] = at[0]; pv[i * 3 + 1] = at[1]; pv[i * 3 + 2] = at[2]; }
    g.setAttribute('aPivot', new THREE.BufferAttribute(pv, 3));
    geos.push(g);
  }
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color', 'aPart', 'aPivot']) {
    const size = geos[0].attributes[k].itemSize, total = geos.reduce((s, g) => s + g.attributes[k].count, 0), arr = new Float32Array(total * size);
    let o = 0; for (const g of geos) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
    out.setAttribute(k, new THREE.BufferAttribute(arr, size));
  }
  return out;
}
const GLSL = /* glsl */`
  attribute float aPart; attribute vec3 aPivot; attribute vec4 aAct;
  vec3 rX(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
  vec3 rY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); }
  vec3 rZ(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
  vec3 animPart(vec3 q, bool nrm){
    float pt = aPart;
    if (pt < 0.5) return q;
    if (pt < 1.5) return rY(q, aAct.x);                                         // tail: sweep
    if (pt < 2.5) return rX(q, aAct.y);                                         // jaw: open
    if (pt < 4.5) {                                                             // wings: fold back, then flap
      float side = pt < 3.5 ? -1.0 : 1.0;
      if (!nrm) { q.x *= 1.0 - 0.32 * aAct.w; q.y -= 0.04 * aAct.w; }
      q = rY(q, side * aAct.w * 1.42);
      return rZ(q, side * aAct.z);
    }
    if (pt < 5.5) return rX(q, aAct.y);                                         // legs: tuck back in flight
    if (pt < 6.5) return rX(q, aAct.x);                                         // neck / bill
    if (pt < 10.5) { float off = (pt < 7.5 || pt > 9.5) ? 0.0 : 3.14159; return rX(q, sin(aAct.z + off) * aAct.w); }   // a cat's stride
    return rX(q, aAct.x);                                                       // the manatee's paddle
  }`;
function material() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.customProgramCacheKey = () => 'parkfauna';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = GLSL + '\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = animPart(objectNormal, true);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = aPivot + animPart(position - aPivot, false);');
  };
  return m;
}

// the species: their rigs (model parts with their part tags and pivots) and how many there are
function rigs() {
  const g = SM.gator, sp = SM.spoonbill, he = SM.heron, pe = SM.pelican, ma = SM.manatee, pa = SM.panther, ra = SM.raccoon;
  return {
    gator: rigged([[g.body(), BODY], [g.tail(), TAIL, g.tailAt], [g.jaw(), JAW, g.jawAt]]),
    spoonbill: rigged([[sp.body(), BODY], [sp.wingLeft(), WING_L, sp.wingLeftAt], [sp.wingRight(), WING_R, sp.wingRightAt], [sp.legs(), LEGS, sp.legsAt]]),
    heron: rigged([[he.body(), BODY], [he.neckHead(), NECK, he.neckHeadAt], [he.wingLeft(), WING_L, he.wingLeftAt], [he.wingRight(), WING_R, he.wingRightAt], [he.legs(), LEGS, he.legsAt]]),
    pelican: rigged([[pe.body(), BODY], [pe.bill(), NECK, pe.billAt], [pe.wingLeft(), WING_L, pe.wingLeftAt], [pe.wingRight(), WING_R, pe.wingRightAt]]),
    manatee: rigged([[ma.body(), BODY], [ma.tail(), TAILP, ma.tailAt], [ma.flipperLeft(), WING_L, ma.flipperLeftAt], [ma.flipperRight(), WING_R, ma.flipperRightAt]]),
    panther: rigged([[pa.body(), BODY], [pa.tail(), TAIL, pa.tailAt], [pa.legFL(), LFL, pa.legFLAt], [pa.legFR(), LFR, pa.legFRAt], [pa.legBL(), LBL, pa.legBLAt], [pa.legBR(), LBR, pa.legBRAt]]),
    raccoon: rigged([[ra.body(), BODY], [ra.tail(), TAIL, ra.tailAt]]),
  };
}
// how big each is drawn (the panther and the raccoon a little bigger than delivered, so they read at a distance)
const SCALE = { gator: 1, spoonbill: 1.05, heron: 1.15, pelican: 1.1, manatee: 1, panther: 1.2, raccoon: 1.35 };

export function createParkFauna(scene, game, parkWorld) {
  const { camera, env, audio } = game;
  const R = rng(9119), rnd = (a, b) => a + R() * (b - a);
  const mat = material(), RIG = rigs();
  const meshes = {}, animals = [];
  const stats = { slides: 0, takeoffs: 0, dives: 0, rolls: 0, heronFlights: 0, raids: 0, panther: 0, pantherSeen: 0, pantherFled: 0, scares: 0 };
  const add = (species, o) => { const a = { species, i: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, act: [0, 0, 0, 0], st: 'idle', t: 0, on: true, tags: ['idle'], ...o }; animals.push(a); return a; };

  // ---- who lives where
  for (const s of FAUNA.gators) { const bed = parkBed(s.x, s.z); add('gator', { home: s, x: s.x, z: s.z, y: bed + 0.02, yaw: s.yaw, st: 'bask', t: rnd(0, 6) }); }
  const flocks = [0, 1].map((k) => ({ ground: k === 0 ? 0 : 2, birds: [] }));
  for (const f of flocks) for (let i = 0; i < 6; i++) {
    const [gx, gz] = FAUNA.spoonGrounds[f.ground];
    f.birds.push(add('spoonbill', { flock: f, ox: rnd(-5, 5), oz: rnd(-5, 5), x: gx, z: gz, y: 0, yaw: rnd(0, 6.28), st: 'feed', t: rnd(0, 4), ph: rnd(0, 6) }));
  }
  const railTop = 2.225;
  const perches = FAUNA.heronPerches.map((p) => {
    const run = BW.runs[p.run], a = run.a0 + p.at * BW.S, out = run.along === 'z' ? (run.x === BW.xE ? 1 : -1) : (run.z === BW.zN ? -1 : 1);
    return run.along === 'z' ? { x: run.x + out * 1.2, z: a, yaw: out > 0 ? PI / 2 : -PI / 2 } : { x: a, z: run.z + out * 1.2, yaw: out > 0 ? 0 : PI };
  });
  for (const p of perches) add('heron', { perch: p, x: p.x, z: p.z, y: railTop, yaw: p.yaw, st: 'perch', t: rnd(0, 5) });
  for (const l of FAUNA.pelicanLoops) add('pelican', { loop: l, ang: rnd(0, 6.28), x: l.x, z: l.z, y: 10, st: 'glide', t: rnd(8, 20), alt: rnd(8, 13) });
  const mc = CHANNELS.find((c) => c.id === 'mangrove').pts;
  for (const [x, z] of FAUNA.manatees) add('manatee', { x, z, y: WL - 0.4, yaw: PI / 2, st: 'swim', t: rnd(5, 15), dir: R() < 0.5 ? 1 : -1, u: (x - mc[0][0]) / (mc[mc.length - 1][0] - mc[0][0]) });
  for (const d of FAUNA.raccoonDens) add('raccoon', { den: d, x: d[0], z: d[1], y: 0, st: 'hidden', on: false, t: rnd(0, 30) });
  const panther = add('panther', { x: CLEARING.path[0][0], z: CLEARING.path[0][1], y: 0, st: 'hidden', on: false, t: 60, seg: 0 });

  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S3 = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const sp in RIG) {
    const list = animals.filter((a) => a.species === sp);
    list.forEach((a, i) => { a.i = i; });
    const act = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4); act.setUsage(THREE.DynamicDrawUsage);
    RIG[sp].setAttribute('aAct', act);
    const m = new THREE.InstancedMesh(RIG[sp], mat, list.length);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false;
    parkWorld.group.add(m);
    meshes[sp] = { m, act, list };
  }

  // ---- threats: you (on foot, or whatever you drive and how fast), and any boat under way near them
  const T = { x: 0, z: 0, y: 0, v: 0, foot: true, air: false, ok: false };
  function threat() {
    const v = game.vehicle;
    T.ok = game.started && !game.inside;
    if (v) { T.x = v.x; T.z = v.z; T.y = v.y || 0; T.v = Math.hypot(v.vx || 0, v.vz || 0); T.foot = false; T.air = v.spec && v.spec.kind === 'airboat'; }
    else { const p = game.player.pos; T.x = p.x; T.z = p.z; T.y = p.y; T.v = game.player.speed || 0; T.foot = true; T.air = false; }
  }
  // how alarming you are at (x, z): within `near` always, further out when fast or in a loud airboat
  const alarm = (x, z, near) => { if (!T.ok) return false; const d = Math.hypot(T.x - x, T.z - z); return d < near * (T.foot ? 1 : 1.4) + (T.foot ? 0 : T.v * 0.9) + (T.air ? 8 : 0); };
  const tod = () => env.tod;
  const night = () => { const h = tod(); return h > 19.6 || h < 5.6; };
  const duskish = () => { const h = tod(); return h > 18.3 || h < 6.0; };
  const scared = (a, why) => { stats.scares++; if (api.onScare) api.onScare(a, why, T); };

  // ---- behaviours
  function gator(a, dt) {
    const h = a.home, bankY = parkBed(h.x, h.z) + 0.02;
    a.t += dt;
    if (a.st === 'bask') {
      a.x = damp(a.x, h.x, 2, dt); a.z = damp(a.z, h.z, 2, dt); a.y = bankY; a.pitch = 0;
      a.act[1] = Math.max(0, Math.sin(a.t * 0.35)) * 0.55;          // gaping in the sun, jaw slowly open and shut
      a.act[0] = Math.sin(a.t * 0.5) * 0.08;
      a.tags = ['basking', 'idle'];
      if (alarm(a.x, a.z, 9)) {
        // slide down the bank into the deepest water near it, away from you
        let bx = 0, bz = 0, best = -1;
        for (let k = 0; k < 12; k++) { const an = k / 12 * PI * 2, x = h.x + Math.cos(an) * 7, z = h.z + Math.sin(an) * 7, dep = WL - parkBed(x, z), away = Math.hypot(x - T.x, z - T.z); const sc = dep * 3 + away * 0.05; if (sc > best) { best = sc; bx = x; bz = z; } }
        a.tx = bx; a.tz = bz; a.st = 'slide'; a.t = 0; stats.slides++;
        a.yaw = Math.atan2(bx - a.x, bz - a.z);
        if (audio && Math.hypot(camera.position.x - a.x, camera.position.z - a.z) < 40) audio.splash(0.35);
        scared(a, 'gator');
      }
    } else if (a.st === 'slide') {
      const k = Math.min(1, a.t / 1.6);
      a.x += (a.tx - a.x) * Math.min(1, dt * 1.6); a.z += (a.tz - a.z) * Math.min(1, dt * 1.6);
      a.y = bankY + (WL - 0.32 - bankY) * k; a.pitch = 0.18 * (1 - k);
      a.act[0] = Math.sin(a.t * 9) * 0.4; a.act[1] = 0.1;
      a.tags = ['sliding'];
      if (a.t > 1.7) { a.st = 'swim'; a.t = 0; }
    } else if (a.st === 'swim') {
      // eyes and back at the surface, gliding away, then under
      const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
      if (WL - parkBed(a.x + fx * 2, a.z + fz * 2) > 0.5) { a.x += fx * 1.4 * dt; a.z += fz * 1.4 * dt; } else a.yaw += dt * 1.2;
      a.y = WL - 0.3; a.pitch = 0; a.act[0] = Math.sin(a.t * 3.5) * 0.35; a.act[1] = 0;
      a.tags = ['swim'];
      if (a.t > 3.5) { a.st = 'under'; a.t = 0; }
    } else if (a.st === 'under') {
      a.y = damp(a.y, WL - 1.4, 1.5, dt); a.tags = [];
      // back up on the bank once nobody has been near for a while (and never in front of you)
      if (a.t > 22 && !alarm(h.x, h.z, 22) && unseenFrom(h.x, h.z)) { a.st = 'bask'; a.t = 0; a.x = h.x; a.z = h.z; a.yaw = h.yaw; }
    }
  }
  function unseenFrom(x, z) {
    const c = camera.position, d = Math.hypot(x - c.x, z - c.z);
    if (d > 120) return true;
    V.set(x, 0, z).project(camera);
    return !(V.z < 1 && Math.abs(V.x) < 1.1 && Math.abs(V.y) < 1.1);
  }
  function flockStep(f, dt) {
    const lead = f.birds[0];
    if (f.moving) {
      f.mt += dt;
      if (f.birds.every((b) => b.st === 'feed')) f.moving = false;
      return;
    }
    // something alarming near the flock: everyone up (a burst of wings), off to another feeding ground
    const [gx, gz] = FAUNA.spoonGrounds[f.ground];
    const near = alarm(gx, gz, 16);
    f.idleT = (f.idleT || rnd(70, 140)) - dt;
    if (near || f.idleT <= 0) {
      let next = f.ground; while (next === f.ground) next = Math.floor(R() * FAUNA.spoonGrounds.length);
      if (near) { // away from you
        let best = -1; FAUNA.spoonGrounds.forEach(([x, z], k) => { if (k === f.ground) return; const d = Math.hypot(x - T.x, z - T.z); if (d > best) { best = d; next = k; } });
        scared(lead, 'spoonbill');
      }
      f.ground = next; f.moving = true; f.mt = 0; f.idleT = rnd(80, 160);
      f.birds.forEach((b, i) => { b.st = 'takeoff'; b.t = -i * 0.12 - R() * 0.15; b.ph = rnd(0, 6); stats.takeoffs++; });
      if (audio && Math.hypot(camera.position.x - gx, camera.position.z - gz) < 60) audio.flutter && audio.flutter();
    }
  }
  function spoonbill(a, dt) {
    const f = a.flock, [gx, gz] = FAUNA.spoonGrounds[f.ground], tx = gx + a.ox, tz = gz + a.oz;
    a.t += dt;
    const groundY = Math.max(parkBed(a.x, a.z), WL - 0.3);
    if (a.st === 'feed') {
      a.y = groundY; a.pitch = 0.35 + Math.sin(a.t * 2.2 + a.ph) * 0.18; a.roll = 0;   // head down, sweeping the bill
      a.yaw += Math.sin(a.t * 0.7 + a.ph) * dt * 0.4;
      a.act = [0, 0, 0, 1];
      a.tags = ['feeding', 'idle'];
      if (night()) a.pitch = 0.05;
    } else if (a.st === 'takeoff') {
      if (a.t < 0) { a.tags = ['feeding', 'idle']; return; }
      a.y += dt * (1.2 + a.t * 4); a.yaw = damp(a.yaw, a.yaw + angleDelta(a.yaw, Math.atan2(tx - a.x, tz - a.z)), 2, dt);
      a.x += Math.sin(a.yaw) * dt * (2 + a.t * 6); a.z += Math.cos(a.yaw) * dt * (2 + a.t * 6);
      a.pitch = -0.35; a.act = [0, Math.min(1.3, a.t * 2), Math.sin(a.t * 16 + a.ph) * 0.95, 0];
      a.tags = ['takeoff', 'flying'];
      if (a.t > 1.3) { a.st = 'fly'; a.t = 0; }
    } else if (a.st === 'fly') {
      const d = Math.hypot(tx - a.x, tz - a.z), want = Math.atan2(tx - a.x, tz - a.z);
      a.yaw += angleDelta(a.yaw, want) * Math.min(1, dt * 1.5);
      const sp = 9;
      a.x += Math.sin(a.yaw) * sp * dt; a.z += Math.cos(a.yaw) * sp * dt;
      a.y = damp(a.y, d > 25 ? 9 + Math.sin(a.ph) * 1.5 : groundY + d * 0.25, 1.2, dt);
      a.pitch = -0.08; a.act = [0, 1.3, Math.sin(a.t * 11 + a.ph) * 0.8 * (Math.sin(a.t * 0.9 + a.ph) > -0.3 ? 1 : 0.15), 0];
      a.tags = ['flying'];
      if (d < 2.5) { a.st = 'feed'; a.t = 0; }
    }
  }
  function heron(a, dt) {
    a.t += dt;
    const p = a.perch;
    if (a.st === 'perch') {
      a.x = p.x; a.z = p.z; a.y = railTop; a.yaw = p.yaw + Math.sin(a.t * 0.2) * 0.2; a.pitch = 0;
      a.act = [Math.sin(a.t * 0.6) * 0.12, 0, 0, 1];
      a.tags = ['idle'];
      if (alarm(a.x, a.z, T.foot && Math.abs(T.y - 1.2) < 0.5 ? 7 : 6)) {
        // off to the swamp's edge, out of the way
        const an = rnd(0, 6.28);
        a.tx = p.x + Math.cos(an) * 22; a.tz = p.z + Math.sin(an) * 22; a.st = 'takeoff'; a.t = 0; stats.heronFlights++;
        if (WL - parkBed(a.tx, a.tz) > 0.5 || parkKind(a.tx, a.tz) === K.FIRM) { a.tx = (BW.xE + BW.xW) / 2 + rnd(-8, 8); a.tz = (BW.zN + BW.zS) / 2 + rnd(-20, 20); }
        scared(a, 'heron');
      }
    } else if (a.st === 'takeoff' || a.st === 'fly') {
      const d = Math.hypot(a.tx - a.x, a.tz - a.z);
      a.yaw += angleDelta(a.yaw, Math.atan2(a.tx - a.x, a.tz - a.z)) * Math.min(1, dt * 3);
      a.x += Math.sin(a.yaw) * 7 * dt; a.z += Math.cos(a.yaw) * 7 * dt;
      const gy = Math.max(parkBed(a.tx, a.tz), WL - 0.35);
      a.y = damp(a.y, d > 6 ? 6.5 : gy, 1.5, dt); a.pitch = -0.1;
      a.act = [0.5, 1.2, Math.sin(a.t * 7) * 0.85, 0];
      a.tags = a.t < 1.4 ? ['takeoff', 'flying'] : ['flying'];
      if (d < 1) { a.st = 'wade'; a.t = 0; }
    } else if (a.st === 'wade') {
      a.y = Math.max(parkBed(a.x, a.z), WL - 0.35); a.pitch = 0; a.act = [Math.sin(a.t * 0.8) * 0.2, 0, 0, 1];
      a.tags = ['idle', 'feeding'];
      if (a.t > 40 && !alarm(p.x, p.z, 14) && unseenFrom(p.x, p.z)) { a.st = 'perch'; a.t = 0; }
    }
  }
  function pelican(a, dt) {
    const l = a.loop;
    a.t -= dt;
    if (a.st === 'glide') {
      a.ang += dt * 0.22; const x = l.x + Math.cos(a.ang) * l.r, z = l.z + Math.sin(a.ang) * l.r * 0.7;
      a.yaw = Math.atan2(x - a.x, z - a.z) || a.yaw; a.x = x; a.z = z; a.y = damp(a.y, a.alt, 0.8, dt);
      a.pitch = 0; a.roll = -0.25; const flap = (Math.sin(timeU.value * 0.5 + a.ang * 3) > 0.6) ? Math.sin(timeU.value * 6) * 0.6 : 0.08;
      a.act = [0, 0, flap, 0]; a.tags = ['flying'];
      if (a.t <= 0 && depthAt(a.x, a.z) > 0.8) { a.st = 'dive'; a.t = 1.1; a.vy = 0; stats.dives++; }
    } else if (a.st === 'dive') {
      a.vy = (a.vy || 0) - 14 * dt; a.y += a.vy * dt; a.x += Math.sin(a.yaw) * 6 * dt; a.z += Math.cos(a.yaw) * 6 * dt;
      a.pitch = 0.95; a.roll = 0; a.act = [0.3, 0, -0.2, 0.85]; a.tags = ['dive'];
      if (a.y <= WL) { a.y = WL; a.st = 'float'; a.t = rnd(4, 7); if (game.boats && game.boats.water && Math.hypot(camera.position.x - a.x, camera.position.z - a.z) < 120) game.boats.water.burst(a.x, a.z, 10, 1.5, 2.2, 0.5); if (audio && Math.hypot(camera.position.x - a.x, camera.position.z - a.z) < 50) audio.splash(0.4); }
    } else if (a.st === 'float') {
      a.y = WL - 0.05 + Math.sin(timeU.value * 2) * 0.03; a.pitch = 0; a.roll = 0; a.act = [Math.sin(timeU.value) * 0.2, 0, 0, 1]; a.tags = ['swim', 'idle', 'feeding'];
      if (a.t <= 0 || alarm(a.x, a.z, 8)) { a.st = 'climb'; a.t = 2.5; }
    } else if (a.st === 'climb') {
      a.ang += dt * 0.25; const x = l.x + Math.cos(a.ang) * l.r, z = l.z + Math.sin(a.ang) * l.r * 0.7;
      a.x = damp(a.x, x, 0.6, dt); a.z = damp(a.z, z, 0.6, dt); a.yaw = a.ang + PI / 2; a.y = damp(a.y, a.alt, 0.7, dt);
      a.pitch = -0.2; a.act = [0, 0, Math.sin(timeU.value * 7) * 0.8, 0]; a.tags = ['takeoff', 'flying'];
      if (a.t <= 0) { a.st = 'glide'; a.t = rnd(14, 30); }
    }
  }
  function manatee(a, dt) {
    a.t -= dt;
    // up and down the mangrove channel, slowly, turning at the ends
    a.u = clamp(a.u + a.dir * dt * 0.0045, 0.02, 0.98);
    if (a.u <= 0.02 || a.u >= 0.98) a.dir = -a.dir;
    const n = mc.length - 1, f = a.u * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, [ax, az] = mc[i], [bx, bz] = mc[i + 1];
    const x = ax + (bx - ax) * k, z = az + (bz - az) * k + Math.sin(timeU.value * 0.05 + a.i) * 1.2;
    const want = Math.atan2(x - a.x, z - a.z); if (Math.hypot(x - a.x, z - a.z) > 0.01) a.yaw += angleDelta(a.yaw, want) * Math.min(1, dt * 1.5);
    a.x = x; a.z = z;
    if (a.st === 'swim') {
      a.y = WL - 0.42 + Math.sin(timeU.value * 0.7 + a.i) * 0.05; a.roll = damp(a.roll, 0, 2, dt); a.pitch = 0;
      a.act = [Math.sin(timeU.value * 1.6 + a.i) * 0.3, 0, Math.sin(timeU.value * 0.8) * 0.2, 0]; a.tags = ['swim', 'idle'];
      if (a.t <= 0) { a.st = R() < 0.45 ? 'roll' : 'breathe'; a.t = a.st === 'roll' ? 3.2 : 2.5; if (a.st === 'roll') stats.rolls++; }
    } else if (a.st === 'roll') {
      a.roll = (1 - a.t / 3.2) * PI * 2; a.y = WL - 0.5; a.act = [0.2, 0, 0.5, 0]; a.tags = ['roll', 'swim'];
      if (a.t <= 0) { a.st = 'swim'; a.roll = 0; a.t = rnd(14, 30); }
    } else if (a.st === 'breathe') {
      a.pitch = -0.25 * Math.sin((1 - a.t / 2.5) * PI); a.y = WL - 0.32; a.tags = ['swim', 'idle'];
      if (a.t <= 0) { a.st = 'swim'; a.pitch = 0; a.t = rnd(12, 26); }
    }
  }
  function raccoon(a, dt) {
    a.t -= dt;
    const out = duskish();
    const bin = PICNIC.bins[a.i % PICNIC.bins.length];
    if (a.st === 'hidden') {
      a.on = false; a.tags = [];
      if (out && a.t <= 0 && unseenFrom(a.den[0], a.den[1])) { a.on = true; a.x = a.den[0]; a.z = a.den[1]; a.y = 0; a.st = 'walk'; a.tx = bin[0] + rnd(-0.8, 0.8); a.tz = bin[1] + rnd(-0.8, 0.8); }
      if (a.t <= 0) a.t = rnd(5, 20);
      return;
    }
    if (!out && a.st !== 'flee') { a.st = 'flee'; }
    if (a.st !== 'flee' && alarm(a.x, a.z, 7)) { a.st = 'flee'; scared(a, 'raccoon'); }
    const tx = a.st === 'flee' ? a.den[0] : a.tx, tz = a.st === 'flee' ? a.den[1] : a.tz, d = Math.hypot(tx - a.x, tz - a.z);
    if (a.st === 'walk' || a.st === 'flee') {
      const sp = a.st === 'flee' ? 4.2 : 1.1;
      a.yaw += angleDelta(a.yaw, Math.atan2(tx - a.x, tz - a.z)) * Math.min(1, dt * 6);
      if (d > 0.2) { a.x += Math.sin(a.yaw) * sp * dt; a.z += Math.cos(a.yaw) * sp * dt; }
      a.y = Math.max(0, parkBed(a.x, a.z) || 0); a.pitch = 0; a.act = [Math.sin(timeU.value * (a.st === 'flee' ? 14 : 6)) * 0.4, 0, 0, 0];
      a.tags = ['idle'];
      if (d < 0.4) { if (a.st === 'flee') { a.st = 'hidden'; a.t = rnd(40, 90); a.on = false; } else { a.st = 'raid'; a.t = rnd(10, 22); stats.raids++; } }
    } else if (a.st === 'raid') {
      // up on its hind legs, paws in the bin, tail swishing
      a.pitch = -0.7 + Math.sin(timeU.value * 3) * 0.08; a.y = 0.18; a.act = [Math.sin(timeU.value * 4) * 0.5, 0, 0, 0];
      a.yaw = Math.atan2(bin[0] - a.x, bin[1] - a.z);
      a.tags = ['feeding', 'idle'];
      if (a.t <= 0) { a.st = 'walk'; const b2 = PICNIC.bins[(a.i + 1) % PICNIC.bins.length]; a.tx = b2[0] + rnd(-0.8, 0.8); a.tz = b2[1] + rnd(-0.8, 0.8); }
    }
  }
  // the panther: a rare crossing of the clearing at dusk or at night, slinking along its path; seen close, it
  // turns and melts back into the trees
  function pantherStep(a, dt) {
    a.t -= dt;
    if (a.st === 'hidden') {
      a.on = false; a.tags = [];
      if (a.t <= 0) {
        a.t = rnd(70, 150);
        if (duskish() && R() < 0.55 && unseenFrom(CLEARING.path[0][0], CLEARING.path[0][1])) startCrossing(a);
      }
      return;
    }
    const P0 = CLEARING.path;
    if (a.st === 'walk' || a.st === 'retreat') {
      const tgt = a.st === 'retreat' ? a.exit : P0[a.seg + 1];
      const d = Math.hypot(tgt[0] - a.x, tgt[1] - a.z), sp = a.st === 'retreat' ? 6.5 : 1.6;
      a.yaw += angleDelta(a.yaw, Math.atan2(tgt[0] - a.x, tgt[1] - a.z)) * Math.min(1, dt * (a.st === 'retreat' ? 8 : 3));
      a.x += Math.sin(a.yaw) * sp * dt; a.z += Math.cos(a.yaw) * sp * dt; a.y = 0;
      a.stride = (a.stride || 0) + dt * sp * 4.2;
      a.act = [Math.sin(timeU.value * 1.4) * 0.3, 0, a.stride, 0.42];
      a.tags = ['silhouette', 'idle'];
      if (d < 0.6) {
        if (a.st === 'retreat') { a.st = 'hidden'; a.on = false; a.t = rnd(120, 240); return; }
        a.seg++;
        if (a.seg === 1 && R() < 0.8) { a.st = 'pause'; a.pt = rnd(3, 6); }
        if (a.seg >= P0.length - 1) { a.st = 'retreat'; a.exit = [P0[P0.length - 1][0] + 8, P0[P0.length - 1][1] - 2]; }
      }
      if (a.st === 'walk' && alarm(a.x, a.z, 22)) flee(a);
    } else if (a.st === 'pause') {
      a.pt -= dt; a.act = [Math.sin(timeU.value * 2) * 0.4, 0, a.stride || 0, 0];
      a.tags = ['silhouette', 'idle'];
      a.yaw += angleDelta(a.yaw, Math.atan2(T.x - a.x, T.z - a.z)) * Math.min(1, dt * 0.8) * (alarm(a.x, a.z, 45) ? 1 : 0);
      if (alarm(a.x, a.z, 22)) flee(a); else if (a.pt <= 0) a.st = 'walk';
    }
    if (!duskish() && a.st !== 'retreat') flee(a);
  }
  function startCrossing(a) {
    const P0 = CLEARING.path;
    Object.assign(a, { on: true, st: 'walk', seg: 0, x: P0[0][0], z: P0[0][1], yaw: Math.atan2(P0[1][0] - P0[0][0], P0[1][1] - P0[0][1]) });
    stats.panther++;
  }
  function flee(a) {
    if (a.st === 'retreat') return;
    a.st = 'retreat'; stats.pantherFled++;
    // away from you, back into the trees on the far side of the clearing
    const P0 = CLEARING.path, e0 = P0[0], e1 = P0[P0.length - 1];
    a.exit = Math.hypot(e0[0] - T.x, e0[1] - T.z) > Math.hypot(e1[0] - T.x, e1[1] - T.z) ? [e0[0] - 6, e0[1] + 2] : [e1[0] + 8, e1[1] - 2];
  }

  // ---- per frame
  function update(dt) {
    if (dt <= 0) return;
    threat();
    const vis = parkWorld.group.visible;
    for (const a of animals) {
      switch (a.species) {
        case 'gator': gator(a, dt); break;
        case 'spoonbill': spoonbill(a, dt); break;
        case 'heron': heron(a, dt); break;
        case 'pelican': pelican(a, dt); break;
        case 'manatee': manatee(a, dt); break;
        case 'raccoon': raccoon(a, dt); break;
        case 'panther': pantherStep(a, dt); break;
        default: break;
      }
    }
    for (const f of flocks) flockStep(f, dt);
    // the flock as a group: when four or more stand together, each counts as 'group' for the album
    for (const f of flocks) { const feeding = f.birds.filter((b) => b.st === 'feed').length; if (feeding >= 4) for (const b of f.birds) if (b.st === 'feed') b.tags = [...b.tags, 'group']; const flying = f.birds.filter((b) => b.st !== 'feed').length; if (flying >= 4) for (const b of f.birds) if (b.st !== 'feed') b.tags = [...b.tags, 'group']; }
    // panther sightings (for the stats and Sunny's lines)
    if (panther.on && T.ok) { const d = Math.hypot(T.x - panther.x, T.z - panther.z); if (d < 60 && !panther.seen) { panther.seen = true; stats.pantherSeen++; } } else panther.seen = false;
    // write the instances near the camera
    const cx = camera.position.x, cz = camera.position.z;
    for (const sp in meshes) {
      const { m, act, list } = meshes[sp];
      let any = false;
      for (const a of list) {
        const near = vis && a.on !== false && Math.hypot(a.x - cx, a.z - cz) < (sp === 'pelican' ? 320 : 220) && (a.y > WL - 1.2);
        if (!near) { m.setMatrixAt(a.i, ZERO); continue; }
        any = true;
        const s = SCALE[sp];
        m.setMatrixAt(a.i, M4.compose(V.set(a.x, a.y, a.z), Q.setFromEuler(E.set(a.pitch || 0, a.yaw, a.roll || 0)), S3.set(s, s, s)));
        act.setXYZW(a.i, a.act[0], a.act[1], a.act[2], a.act[3]);
      }
      m.visible = any;
      if (any) { m.instanceMatrix.needsUpdate = true; act.needsUpdate = true; }
    }
  }

  const api = {
    animals, stats, meshes,
    update,
    onScare: null,
    count: () => animals.filter((a) => a.on !== false && a.tags.length).length,
    // what the camera could photograph: every animal that is out, with where it is and what it is doing
    sightable() {
      return animals.filter((a) => a.on !== false && a.tags.length && a.y > WL - 0.8).map((a) => ({ a, species: a.species, x: a.x, y: a.y + (a.species === 'manatee' ? 0.5 : a.species === 'gator' ? 0.25 : 0.5), z: a.z, tags: a.tags, where: parkWhere(a.x, a.z) || 'bay' }));
    },
    // ---- debug (automated checks)
    state() {
      const by = {};
      for (const a of animals) (by[a.species] || (by[a.species] = [])).push({ st: a.st, on: a.on !== false, x: +a.x.toFixed(1), y: +a.y.toFixed(2), z: +a.z.toFixed(1), tags: a.tags.join(',') });
      return { by, stats: { ...stats }, drawn: Object.fromEntries(Object.entries(meshes).map(([k, v]) => [k, v.m.visible])) };
    },
    panther() { if (!duskish()) return 'not dusk'; startCrossing(panther); return 'crossing'; },
    pantherState: () => ({ st: panther.st, on: panther.on !== false, x: +panther.x.toFixed(1), z: +panther.z.toFixed(1) }),
    first: (sp, st) => animals.find((a) => a.species === sp && (!st || a.st === st)),
    gatorAt: (i) => animals.filter((a) => a.species === 'gator')[i],
  };
  return api;
}
