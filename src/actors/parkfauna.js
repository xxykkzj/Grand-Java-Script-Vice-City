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
import * as SM2 from '../world/sawgrassModels2.js';
import { box, merge } from '../core/util.js';
import { FAUNA, BW, CLEARING, PICNIC, CHANNELS, SPRING, inSpring, SANDBAR, sandbarE, TIDEPOOLS, CRAB_HOLES, PARK_C, parkBed, parkKind, parkWhere, K } from '../world/park.js';
import { depthAt } from '../world/sea.js';
import { LANTERN, linkHit } from '../world/links.js';

const WL = -0.6;
// part tags (the vertex shader's switch)
const BODY = 0, TAIL = 1, JAW = 2, WING_L = 3, WING_R = 4, LEGS = 5, NECK = 6, LFL = 7, LFR = 8, LBL = 9, LBR = 10, TAILP = 11, CLAW = 12, HAT = 13;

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
    if (pt < 11.5) return rX(q, aAct.x);                                        // the manatee's paddle, the dolphin's flukes
    if (pt < 12.5) return rZ(q, aAct.x);                                        // the fiddler crab's big claw: waving
    return nrm ? q : q * aAct.w;                                                // a hat (the raccoon's stolen one): w = 1 shows it
  }`;
export function faunaMaterial(tuck = false) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.customProgramCacheKey = () => tuck ? 'palisadefauna' : 'parkfauna';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = GLSL + '\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = animPart(objectNormal, true);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = aPivot + animPart(position - aPivot, false);' +
        (tuck ? ' if (aAct.y < -1.5 && aPart > 5.5) transformed = vec3(position.x * 0.2, 0.09, position.z * 0.2);' : ''));
  };
  return m;
}

// the species: their rigs (model parts with their part tags and pivots) and how many there are
function rigs() {
  const g = SM.gator, sp = SM.spoonbill, he = SM.heron, pe = SM.pelican, ma = SM.manatee, pa = SM.panther, ra = SM.raccoon, d = SM2.dolphin, tu = SM2.seaTurtle, ib = SM2.ibis;
  return {
    gator: rigged([[g.body(), BODY], [g.tail(), TAIL, g.tailAt], [g.jaw(), JAW, g.jawAt]]),
    spoonbill: rigged([[sp.body(), BODY], [sp.wingLeft(), WING_L, sp.wingLeftAt], [sp.wingRight(), WING_R, sp.wingRightAt], [sp.legs(), LEGS, sp.legsAt]]),
    heron: rigged([[he.body(), BODY], [he.neckHead(), NECK, he.neckHeadAt], [he.wingLeft(), WING_L, he.wingLeftAt], [he.wingRight(), WING_R, he.wingRightAt], [he.legs(), LEGS, he.legsAt]]),
    pelican: rigged([[pe.body(), BODY], [pe.bill(), NECK, pe.billAt], [pe.wingLeft(), WING_L, pe.wingLeftAt], [pe.wingRight(), WING_R, pe.wingRightAt]]),
    manatee: rigged([[ma.body(), BODY], [ma.tail(), TAILP, ma.tailAt], [ma.flipperLeft(), WING_L, ma.flipperLeftAt], [ma.flipperRight(), WING_R, ma.flipperRightAt]]),
    panther: rigged([[pa.body(), BODY], [pa.tail(), TAIL, pa.tailAt], [pa.legFL(), LFL, pa.legFLAt], [pa.legFR(), LFR, pa.legFRAt], [pa.legBL(), LBL, pa.legBLAt], [pa.legBR(), LBR, pa.legBRAt]]),
    raccoon: rigged([[ra.body(), BODY], [ra.tail(), TAIL, ra.tailAt], [hatGeo(), HAT, [0, 0.43, 0.33]]]),
    // phase 2 (sawgrassModels2.js)
    dolphin: rigged([[d.body(), BODY], [d.tail(), TAILP, d.tailAt], [d.flipperLeft(), WING_L, d.flipperLeftAt], [d.flipperRight(), WING_R, d.flipperRightAt]]),
    turtle: rigged([[tu.body(), BODY], [tu.flipperFL(), WING_L, tu.flipperFLAt], [tu.flipperFR(), WING_R, tu.flipperFRAt], [tu.flipperBL(), TAIL, tu.flipperBLAt], [tu.flipperBR(), TAIL, tu.flipperBRAt]]),
    ibis: rigged([[ib.body(), BODY], [ib.wingLeft(), WING_L, ib.wingLeftAt], [ib.wingRight(), WING_R, ib.wingRightAt]]),
    crab: rigged(crabParts()),
    fish: rigged([[SM2.mulletSchool(), BODY]]),
  };
}
// Sunny's campaign hat, raccoon-sized (a brim, a pinched crown, the green band)
function hatGeo() { const g = merge([box(0.3, 0.022, 0.28, 0, 0.011, 0, '#a8955e'), box(0.16, 0.085, 0.15, 0, 0.06, 0, '#a8955e'), box(0.165, 0.025, 0.155, 0, 0.035, 0, '#2f6b3a'), box(0.04, 0.03, 0.16, 0, 0.1, 0, '#a8955e')]); return g.index ? g.toNonIndexed() : g; }
// the fiddler crab is one piece: its big claw (the triangles out on the right, forward) becomes a part that waves
function crabParts() {
  const g = SM2.fiddlerCrab(), src = g.index ? g.toNonIndexed() : g, P0 = src.attributes.position, N0 = src.attributes.normal, C0 = src.attributes.color;
  const at = [0.07, 0.08, 0.06], body = { p: [], n: [], c: [] }, claw = { p: [], n: [], c: [] };
  for (let t = 0; t < P0.count; t += 3) {
    let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += P0.getX(t + k) / 3; cy += P0.getY(t + k) / 3; cz += P0.getZ(t + k) / 3; }
    const o = cx > 0.075 && cy > 0.05 && cz > 0.02 ? claw : body, sh = o === claw ? at : [0, 0, 0];
    for (let k = 0; k < 3; k++) { o.p.push(P0.getX(t + k) - sh[0], P0.getY(t + k) - sh[1], P0.getZ(t + k) - sh[2]); o.n.push(N0.getX(t + k), N0.getY(t + k), N0.getZ(t + k)); o.c.push(C0.getX(t + k), C0.getY(t + k), C0.getZ(t + k)); }
  }
  const mk = (o) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); return q; };
  return [[mk(body), BODY], [mk(claw), CLAW, at]];
}
// how big each is drawn (the panther and the raccoon a little bigger than delivered, so they read at a distance)
const SCALE = { gator: 1, spoonbill: 1.05, heron: 1.15, pelican: 1.1, manatee: 1, panther: 1.2, raccoon: 1.35, dolphin: 1.3, turtle: 1.0, ibis: 1.0, crab: 1.0, fish: 1.25 };
// how far off each is still drawn (small things not far)
const REACH = { pelican: 320, dolphin: 280, crab: 70, fish: 120, turtle: 110, ibis: 200 };
// how far under the surface each still shows (its back, fin or shell breaking the water)
const SUNK = { dolphin: 1.05, fish: 0.3, turtle: 0.75 };
// the middle of each for the camera (above its feet)
const MID = { manatee: 0.5, gator: 0.25, crab: 0.08, fish: 0.05, dolphin: 0.4, turtle: 0.2, ibis: 0.45 };

export function createParkFauna(scene, game, parkWorld) {
  const { camera, env, audio } = game;
  const R = rng(9119), rnd = (a, b) => a + R() * (b - a);
  const mat = faunaMaterial(), RIG = rigs();
  const meshes = {}, animals = [];
  const stats = { slides: 0, takeoffs: 0, dives: 0, rolls: 0, heronFlights: 0, raids: 0, panther: 0, pantherSeen: 0, pantherFled: 0, scares: 0, heronRides: 0, crabHides: 0, mulletLeaps: 0, dolphinLeaps: 0, dolphinRides: 0, boostT: 0, ibisFlights: 0, turtleBreaths: 0, hats: 0 };
  const wadeY = (x, z) => Math.max(parkBed(x, z), WL - 0.38);
  const sbAt = (u, v) => { const c = Math.cos(SANDBAR.yaw), s2 = Math.sin(SANDBAR.yaw), lx = u * SANDBAR.rx, lz = v * SANDBAR.rz; return [SANDBAR.x + lx * c + lz * s2, SANDBAR.z - lx * s2 + lz * c]; };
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
  const pathLen = (P0) => { let L = 0; for (let i = 1; i < P0.length; i++) L += Math.hypot(P0[i][0] - P0[i - 1][0], P0[i][1] - P0[i - 1][1]); return L; };
  for (const [x, z] of FAUNA.manatees) add('manatee', { path: mc, len: pathLen(mc), x, z, y: WL - 0.4, yaw: PI / 2, st: 'swim', t: rnd(5, 15), dir: R() < 0.5 ? 1 : -1, u: (x - mc[0][0]) / (mc[mc.length - 1][0] - mc[0][0]) });
  // phase 2: one manatee commutes through the spring-run tunnel into Crystal Springs and back, one lives in the spring
  { const run = CHANNELS.find((c) => c.id === 'springrun').pts, ring = (r, n, a0 = PI) => Array.from({ length: n + 1 }, (_, i) => [SPRING.x + Math.sin(a0 + i / n * PI * 2) * r, SPRING.z + Math.cos(a0 + i / n * PI * 2) * r]);
    const commute = [[-1018, 430.5], ...run, ...ring(8, 10).slice(1, 7)];
    add('manatee', { path: commute, len: pathLen(commute), x: run[0][0], z: run[0][1], y: WL - 0.4, yaw: PI, st: 'swim', t: rnd(5, 15), dir: 1, u: 0.3 });
    const loop = ring(7.5, 14); add('manatee', { path: loop, len: pathLen(loop), loop: true, spring: true, x: loop[0][0], z: loop[0][1], y: WL - 0.5, yaw: 0, st: 'swim', t: rnd(3, 8), dir: 1, u: 0.1 }); }
  for (const d of FAUNA.raccoonDens) add('raccoon', { den: d, x: d[0], z: d[1], y: 0, st: 'hidden', on: false, t: rnd(0, 30) });
  const panther = add('panther', { x: CLEARING.path[0][0], z: CLEARING.path[0][1], y: 0, st: 'hidden', on: false, t: 60, seg: 0 });
  // ---- phase 2
  // herons that wade the flats (now and then one rides a basking gator), and two that fish in the mangrove tunnels
  const fSpots = FAUNA.heronFlats.map(([x, z]) => ({ x, z })), tSpots = FAUNA.heronTunnel.map(([x, z, yaw]) => ({ x, z, yaw }));
  fSpots.slice(0, 3).forEach((sp, k) => add('heron', { wader: 'flats', spot: k, x: sp.x, z: sp.z, y: wadeY(sp.x, sp.z), yaw: rnd(0, 6.28), st: 'wade2', t: rnd(10, 50) }));
  tSpots.forEach((sp, k) => add('heron', { wader: 'tunnel', spot: k, x: sp.x, z: sp.z, y: wadeY(sp.x, sp.z), yaw: sp.yaw, st: 'wade2', t: rnd(30, 90) }));
  // pelicans: two on the outpost's pilings, three resting on the sandbar
  FAUNA.pelicanPilings.forEach(([x, z], k) => add('pelican', { roost: { x, z, y: 1.49, yaw: k ? 2.6 : 0.4 }, x, z, y: 1.49, yaw: k ? 2.6 : 0.4, st: 'roost', t: rnd(0, 9) }));
  [[-0.4, -0.1], [-0.33, 0.05], [0.45, -0.12]].forEach(([u, v], k) => { const [x, z] = sbAt(u, v); add('pelican', { roost: { x, z, y: parkBed(x, z), yaw: 1 + k * 1.7 }, x, z, y: parkBed(x, z), yaw: 1 + k * 1.7, st: 'roost', t: rnd(0, 9) }); });
  // white ibises probing the sandbar
  for (let k = 0; k < 6; k++) { const [x, z] = sbAt(-0.5 + k * 0.2 + rnd(-0.05, 0.05), rnd(-0.3, 0.3)); add('ibis', { x, z, y: parkBed(x, z), yaw: rnd(0, 6.28), st: 'probe', t: rnd(0, 6), ph: rnd(0, 6), tx: x, tz: z }); }
  // fiddler crabs: one per hole round the tide pools
  const colonies = TIDEPOOLS.map(() => ({ out: 0 }));
  for (const [hx, hz, k] of CRAB_HOLES) add('crab', { hole: [hx, hz], col: k, x: hx, z: hz, y: parkBed(hx, hz), yaw: rnd(0, 6.28), st: 'out', t: rnd(0, 4), tx: hx, tz: hz, ph: rnd(0, 6) });
  // mullet: a school circling in the spring (seen through the clear water), two in the channels that leap
  const schools = [{ kind: 'spring', x: SPRING.x, z: SPRING.z, n: 14, lt: 0 }, ...FAUNA.mulletFlats.map(([x, z]) => ({ kind: 'flats', x, z, n: 10, lt: rnd(2, 6) }))];
  for (const sc of schools) { sc.fish = []; for (let i = 0; i < sc.n; i++) sc.fish.push(add('fish', { school: sc, ph: i / sc.n * PI * 2 + rnd(-0.2, 0.2), rr: rnd(0.6, 1.4), dy: rnd(-0.8, 0.8), x: sc.x, z: sc.z, y: WL - 1, st: 'swim', t: 0, tags: sc.kind === 'spring' ? ['swim', 'group'] : [] })); }
  // sea turtles: two in the spring, two in the bay off the east shore
  for (let k = 0; k < 2; k++) add('turtle', { spring: true, ang: k * PI, x: SPRING.x, z: SPRING.z, y: WL - 2.5, yaw: 0, st: 'swim', t: rnd(8, 20), r: 5 + k * 3 });
  for (const [x, z] of FAUNA.turtlesBay) add('turtle', { home: { x, z }, ang: rnd(0, 6.28), x, z, y: WL - 1.6, yaw: 0, st: 'swim', t: rnd(4, 20), r: 9 });
  // a dolphin pod on its beat round the south of the park; it rides the bow wave of a fast boat
  // Turn east along the outside of the causeway instead of crossing the East Gate.
  // Start at the spawn end so the first target doesn't cut straight across the park.
  const DR = [...FAUNA.dolphinRoute.slice(0, -3), [-706, 391], [-670, 378]], DRL = pathLen(DR);
  const pod = { u: 2, dir: 1, ride: null, rideT: 0, slowT: 0, wantT: 0, leapT: rnd(5, 10), members: [] };
  const SLOTS = [[2.4, 1.0], [-2.5, 0.2], [3.8, -2.6], [-3.9, -3.4]];
  for (let k = 0; k < 4; k++) pod.members.push(add('dolphin', { k, ob: k * 3.2, ol: (k % 2 ? -1 : 1) * (1.5 + k * 0.7), x: DR[0][0], z: DR[0][1], y: WL - 1, yaw: 0, st: 'swim', t: 0, ph: rnd(0, 6), lp: 0 }));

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
      a.tags = a.rider && a.rider.st === 'ride' ? ['basking', 'idle', 'rider'] : ['basking', 'idle'];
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
    // along its path, slowly (up and down the mangrove channel, through the spring run, round the spring)
    const P0 = a.path, sp = (a.st === 'roll' ? 0.25 : 0.45) / a.len;
    a.u += a.dir * dt * sp;
    if (a.loop) a.u = ((a.u % 1) + 1) % 1;
    else { if (a.u <= 0.02 || a.u >= 0.98) a.dir = -a.dir; a.u = clamp(a.u, 0.02, 0.98); }
    let rem = a.u * a.len, x = P0[0][0], z = P0[0][1];
    for (let i = 1; i < P0.length; i++) {
      const [ax, az] = P0[i - 1], [bx, bz] = P0[i], L = Math.hypot(bx - ax, bz - az);
      if (rem <= L || i === P0.length - 1) { const k = clamp(rem / L, 0, 1); x = ax + (bx - ax) * k; z = az + (bz - az) * k; break; }
      rem -= L;
    }
    z += Math.sin(timeU.value * 0.05 + a.i) * (a.spring ? 0.4 : 1.2);
    const want = Math.atan2(x - a.x, z - a.z); if (Math.hypot(x - a.x, z - a.z) > 0.01) a.yaw += angleDelta(a.yaw, want) * Math.min(1, dt * 1.5);
    a.x = x; a.z = z;
    const deep = inSpring(a.x, a.z) ? 0.25 : 0;
    if (a.st === 'swim') {
      a.y = WL - 0.42 - deep + Math.sin(timeU.value * 0.7 + a.i) * 0.05; a.roll = damp(a.roll, 0, 2, dt); a.pitch = 0;
      a.act = [Math.sin(timeU.value * 1.6 + a.i) * 0.3, 0, Math.sin(timeU.value * 0.8) * 0.2, 0]; a.tags = ['swim', 'idle'];
      // in the warm spring they play: a slow barrel roll more often than not
      if (a.t <= 0) { a.st = R() < (inSpring(a.x, a.z) ? 0.75 : 0.45) ? 'roll' : 'breathe'; a.t = a.st === 'roll' ? 3.6 : 2.5; if (a.st === 'roll') stats.rolls++; }
    } else if (a.st === 'roll') {
      a.roll = (1 - a.t / 3.6) * PI * 2; a.y = WL - 0.5 - deep * 0.5; a.act = [0.2, 0, 0.5, 0]; a.tags = ['roll', 'swim'];
      if (a.t <= 0) { a.st = 'swim'; a.roll = 0; a.t = inSpring(a.x, a.z) ? rnd(8, 16) : rnd(14, 30); }
    } else if (a.st === 'breathe') {
      a.pitch = -0.25 * Math.sin((1 - a.t / 2.5) * PI); a.y = WL - 0.32; a.tags = ['swim', 'idle'];
      if (a.t <= 0) { a.st = 'swim'; a.pitch = 0; a.t = rnd(12, 26); }
    }
  }
  // the raccoons lift the bin lids (world/parkWorld.js draws them): which bin this raccoon has its paws in
  function lid(a, ang) {
    if (!parkWorld.setLid) return;
    if (ang > 0) { const k = PICNIC.bins.indexOf(PICNIC.bins[a.i % PICNIC.bins.length]); a.lidOpen = k; parkWorld.setLid(k, ang); }
    else if (a.lidOpen !== undefined) { parkWorld.setLid(a.lidOpen, 0); a.lidOpen = undefined; }
  }
  function raccoon(a, dt) {
    a.t -= dt;
    const out = duskish();
    const bin = PICNIC.bins[a.i % PICNIC.bins.length];
    if (a.st === 'hidden') {
      a.on = false; a.tags = [];
      if (out && a.t <= 0 && unseenFrom(a.den[0], a.den[1])) {
        a.on = true; a.x = a.den[0]; a.z = a.den[1]; a.y = 0; a.st = 'walk'; a.tx = bin[0] + rnd(-0.8, 0.8); a.tz = bin[1] + rnd(-0.8, 0.8);
        // Bandit (the first of them) comes out at dusk wearing Ranger Sunny's missing campaign hat
        a.hat = a.i === 0 && tod() > 18.2 && tod() < 21.2; if (a.hat) stats.hats++;
      }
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
      if (a.st !== 'raid') lid(a, 0);
    } else if (a.st === 'raid') {
      // up on its hind legs, paws in the bin, tail swishing
      a.pitch = -0.7 + Math.sin(timeU.value * 3) * 0.08; a.y = 0.18; a.act = [Math.sin(timeU.value * 4) * 0.5, 0, 0, 0];
      a.yaw = Math.atan2(bin[0] - a.x, bin[1] - a.z);
      a.tags = ['feeding', 'idle'];
      lid(a, 1.15 + Math.sin(timeU.value * 5) * 0.12);
      if (a.t <= 0) { lid(a, 0); a.st = 'walk'; const b2 = PICNIC.bins[(a.i + 1) % PICNIC.bins.length]; a.tx = b2[0] + rnd(-0.8, 0.8); a.tz = b2[1] + rnd(-0.8, 0.8); }
    }
    if (a.hat) { if (!(tod() > 18.2 && tod() < 21.2) && a.st === 'hidden') a.hat = false; a.act[3] = 1; a.tags = [...a.tags, 'hat']; }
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

  // ================================================================ phase 2 behaviours
  // a bird flying to (tx, ty, tz): returns the distance left (flat)
  function flyTo(a, tx, ty, tz, sp, dt, turn = 3) {
    const d = Math.hypot(tx - a.x, tz - a.z);
    a.yaw += angleDelta(a.yaw, Math.atan2(tx - a.x, tz - a.z)) * Math.min(1, dt * turn);
    const v = Math.min(sp, d * 2 + 1);
    a.x += Math.sin(a.yaw) * v * dt; a.z += Math.cos(a.yaw) * v * dt;
    a.y = damp(a.y, d > 8 ? Math.max(ty, 5.5) : ty, d > 8 ? 1.2 : 3, dt);
    return d;
  }
  // herons that wade (the flats, the tunnels): stand and fish; now and then fly to another spot over the flats, or, by
  // day, onto the back of a basking gator ("Swamp Taxi") and stand there until it moves
  function heron2(a, dt) {
    a.t -= dt;
    const spots = a.wader === 'flats' ? fSpots : tSpots;
    if (a.st === 'wade2' || a.st === 'ride') {
      const g = a.st === 'ride' ? a.gator : null;
      if (g) { const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw); a.x = g.x - fx * 0.15; a.z = g.z - fz * 0.15; a.y = g.y + 0.42; a.yaw = g.yaw + Math.sin(a.t * 0.3) * 0.5; }
      else a.y = wadeY(a.x, a.z);
      const strike = Math.sin(a.t * 0.9 + a.i) > 0.85;
      a.pitch = 0; a.act = [strike ? 0.9 : Math.sin(a.t * 0.6) * 0.15, 0, 0, 1];
      a.tags = g ? ['idle'] : strike ? ['feeding', 'idle'] : ['idle', 'feeding'];
      const spooked = alarm(a.x, a.z, a.wader === 'tunnel' ? 9 : 11);
      if (spooked || a.t <= 0 || (g && g.st !== 'bask')) {
        if (a.gator) { if (a.gator.rider === a) a.gator.rider = null; a.gator = null; }
        // where to: another spot (away from you when spooked), or by day a basking gator in the flats with nobody on it
        let tgt = null;
        if (!spooked && a.wader === 'flats' && env.tod > 7 && env.tod < 18.5 && R() < 0.45) { const free = animals.filter((q) => q.species === 'gator' && q.st === 'bask' && !q.rider && parkWhere(q.x, q.z) === 'flats'); if (free.length) tgt = free[Math.floor(R() * free.length)]; }
        if (tgt) { a.gator = tgt; tgt.rider = a; a.tx = tgt.x; a.tz = tgt.z; }
        else { let k = a.spot, best = -1; spots.forEach((p, j) => { if (j === a.spot) return; const sc = spooked ? Math.hypot(p.x - T.x, p.z - T.z) : R(); if (sc > best) { best = sc; k = j; } }); a.spot = k; a.tx = spots[k].x + rnd(-1.5, 1.5); a.tz = spots[k].z + rnd(-1.5, 1.5); }
        a.st = 'fly2'; a.ft = 0; stats.heronFlights++;
        if (spooked) scared(a, 'heron');
      }
    } else if (a.st === 'fly2') {
      a.ft += dt;
      const g = a.gator, ty = g ? g.y + 0.42 : wadeY(a.tx, a.tz);
      if (g) { a.tx = g.x; a.tz = g.z; if (g.st !== 'bask') { g.rider = null; a.gator = null; } }
      const d = flyTo(a, a.tx, ty, a.tz, a.wader === 'tunnel' ? 6 : 7.5, dt);
      if (a.wader === 'tunnel') a.y = Math.min(a.y, ty + 2.2);
      a.pitch = -0.1; a.act = [0.5, 1.2, Math.sin(a.ft * 7) * 0.85, 0];
      a.tags = a.ft < 1.4 ? ['takeoff', 'flying'] : ['flying'];
      if (d < 0.6) { a.st = a.gator ? 'ride' : 'wade2'; a.t = a.gator ? rnd(40, 80) : rnd(35, 80); if (a.gator) stats.heronRides++; }
    }
  }
  // pelicans at rest: on the outpost's pilings, on the sandbar; up and away for a while when you come close
  function roost(a, dt) {
    a.t -= dt;
    const r = a.roost;
    if (a.st === 'roost') {
      a.x = r.x; a.z = r.z; a.y = r.y; a.yaw = r.yaw + Math.sin(a.t * 0.17) * 0.3; a.pitch = 0; a.roll = 0;
      a.act = [Math.sin(a.t * 0.5) * 0.15 - 0.1, 0, 0, 1]; a.tags = ['idle'];
      // (they put up with a boat idling at the dock beside them: only you on foot close by, or something fast)
      const d = T.ok ? Math.hypot(T.x - a.x, T.z - a.z) : 1e9;
      if (d < 5 || (!T.foot && T.v > 6 && d < 6 + T.v * 0.6)) { a.st = 'away'; a.t = rnd(18, 30); a.ang = rnd(0, 6.28); if (T.v > 6) scared(a, 'pelican'); }
    } else if (a.st === 'away') {
      // a wide circle out over the water, then back to the same post
      const back = a.t <= 0 && !alarm(r.x, r.z, 14);
      const tx = back ? r.x : r.x + Math.cos(a.ang) * 30, tz = back ? r.z : r.z + Math.sin(a.ang) * 30;
      a.ang += dt * 0.25;
      const d = flyTo(a, tx, back ? r.y : 9, tz, 8, dt, 2);
      a.pitch = 0; a.roll = -0.2; a.act = [0, 0, Math.sin(timeU.value * 6) * 0.6, 0]; a.tags = ['flying'];
      if (back && d < 0.5) { a.st = 'roost'; a.y = r.y; }
    }
  }
  // white ibises probing the sandbar: walk a step, bill down in the sand, again; flushed, they hop to the other end
  function ibis(a, dt) {
    a.t -= dt;
    if (a.st === 'probe') {
      const d = Math.hypot(a.tx - a.x, a.tz - a.z);
      if (d > 0.15) { a.yaw += angleDelta(a.yaw, Math.atan2(a.tx - a.x, a.tz - a.z)) * Math.min(1, dt * 4); a.x += Math.sin(a.yaw) * 0.35 * dt; a.z += Math.cos(a.yaw) * 0.35 * dt; }
      else if (a.t <= 0) { a.t = rnd(2, 5); for (let k = 0; k < 6; k++) { const x = a.x + rnd(-2.5, 2.5), z = a.z + rnd(-1.5, 1.5); if (sandbarE(x, z) < 0.8) { a.tx = x; a.tz = z; break; } } }
      a.y = Math.max(parkBed(a.x, a.z), WL - 0.12);
      const dip = Math.max(0, Math.sin(timeU.value * 2.4 + a.ph));
      a.pitch = 0.2 + dip * 0.55; a.act = [0, 0, 0, 1]; a.tags = ['feeding', 'idle'];
      if (alarm(a.x, a.z, 7)) {
        let best = -1; for (let k = 0; k < 8; k++) { const u = rnd(-0.6, 0.6), [x, z] = sbAt(u, rnd(-0.3, 0.3)), sc = Math.hypot(x - T.x, z - T.z); if (sc > best) { best = sc; a.tx = x; a.tz = z; } }
        a.st = 'fly'; a.ft = 0; stats.ibisFlights++; scared(a, 'ibis');
      }
    } else if (a.st === 'fly') {
      a.ft += dt;
      const d = flyTo(a, a.tx, Math.max(parkBed(a.tx, a.tz), WL - 0.12), a.tz, 7, dt);
      a.y = Math.min(a.y, parkBed(a.tx, a.tz) + 4);
      a.pitch = -0.15; a.act = [0, 0, Math.sin(a.ft * 12 + a.ph) * 0.9, 0]; a.tags = a.ft < 1.2 ? ['takeoff', 'flying'] : ['flying'];
      if (d < 0.4) { a.st = 'probe'; a.t = rnd(1, 3); }
    }
  }
  // fiddler crabs: out by their holes, scuttling sideways and waving the big claw; anything close and they are down
  // their holes in a blink, peeking out again once all is quiet
  let crabNear = false;
  function crab(a, dt) {
    a.t -= dt;
    const [hx, hz] = a.hole, gy = parkBed(hx, hz);
    const near = alarm(a.x, a.z, 5.5) || (T.ok && Math.hypot(T.x - a.x, T.z - a.z) < 4);
    if (a.st === 'out') {
      const d = Math.hypot(a.tx - a.x, a.tz - a.z);
      if (d > 0.05) { const mv = Math.atan2(a.tx - a.x, a.tz - a.z); a.x += Math.sin(mv) * 0.5 * dt; a.z += Math.cos(mv) * 0.5 * dt; a.yaw += angleDelta(a.yaw, mv + PI / 2) * Math.min(1, dt * 8); }
      else if (a.t <= 0) { a.t = rnd(1, 4); const an = rnd(0, 6.28), r = rnd(0.3, 1.3); a.tx = hx + Math.cos(an) * r; a.tz = hz + Math.sin(an) * r; }
      a.y = parkBed(a.x, a.z); a.pitch = 0;
      a.act = [Math.max(0, Math.sin(timeU.value * 5 + a.ph)) * 0.7, 0, 0, 0];
      a.tags = ['idle'];
      if (near || (night() && R() < dt * 0.02)) { a.st = 'run'; a.tx = hx; a.tz = hz; stats.crabHides++; }
    } else if (a.st === 'run') {
      const d = Math.hypot(hx - a.x, hz - a.z), mv = Math.atan2(hx - a.x, hz - a.z);
      if (d > 0.05) { a.x += Math.sin(mv) * Math.min(d / dt, 3.2) * dt; a.z += Math.cos(mv) * Math.min(d / dt, 3.2) * dt; a.yaw = mv + PI / 2; }
      a.y = parkBed(a.x, a.z); a.act = [0.9, 0, 0, 0]; a.tags = ['idle'];
      if (d < 0.08) { a.st = 'hidden'; a.t = rnd(6, 14); a.sink = 0; }
    } else if (a.st === 'hidden') {
      a.sink = Math.min(1, (a.sink || 0) + dt * 4); a.y = gy - a.sink * 0.3; a.tags = [];
      if (a.t <= 0 && !near && !alarm(hx, hz, 8) && !(night() && R() < 0.6)) { a.st = 'out'; a.t = rnd(0.5, 2); a.tx = hx; a.tz = hz; }
      else if (a.t <= 0) a.t = rnd(3, 6);
    }
  }
  // mullet: the spring's school circles in the clear water; the flats' schools stay under, and one leaps now and then
  function school(sc, dt) {
    const t = timeU.value;
    if (sc.kind === 'flats') { sc.lt -= dt; if (sc.lt <= 0) { sc.lt = rnd(2.5, 6); const f = sc.fish[Math.floor(R() * sc.fish.length)]; if (f.st === 'swim') { f.st = 'leap'; f.t = 0; f.lyaw = rnd(0, 6.28); f.lx = f.x; f.lz = f.z; stats.mulletLeaps++; } } }
    for (const f of sc.fish) {
      if (f.st === 'leap') {
        f.t += dt; const k = f.t / 0.9;
        f.x = f.lx + Math.sin(f.lyaw) * 2.6 * k; f.z = f.lz + Math.cos(f.lyaw) * 2.6 * k; f.y = WL - 0.25 + 1.15 * 4 * k * (1 - k);
        f.yaw = f.lyaw; f.pitch = -(1 - 2 * k) * 1.0; f.roll = 0; f.tags = ['leaping'];
        if (k >= 1) { f.st = 'swim'; f.tags = []; if (game.boats && game.boats.water && Math.hypot(camera.position.x - f.x, camera.position.z - f.z) < 80) game.boats.water.burst(f.x, f.z, 4, 0.6, 1.2, 0.3); }
        continue;
      }
      const R0 = sc.kind === 'spring' ? 6.5 : 3.2, w = sc.kind === 'spring' ? 0.16 : 0.22, an = t * w + f.ph;
      const x = sc.x + Math.sin(an) * R0 * f.rr, z = sc.z + Math.cos(an) * R0 * f.rr * 0.8;
      f.yaw = Math.atan2(x - f.x, z - f.z) || f.yaw; f.x = x; f.z = z; f.pitch = 0; f.roll = 0;
      f.y = sc.kind === 'spring' ? WL - 2.6 + f.dy + Math.sin(t * 0.5 + f.ph) * 0.3 : WL - 0.55;
    }
  }
  // sea turtles: slow circles (the spring's two in its clear water), up to the surface for a breath now and then
  function turtle(a, dt) {
    a.t -= dt;
    const c = a.spring ? SPRING : a.home;
    a.ang += dt * (a.spring ? 0.09 : 0.05);
    const x = c.x + Math.sin(a.ang) * a.r, z = c.z + Math.cos(a.ang) * a.r * 0.85;
    a.yaw = Math.atan2(x - a.x, z - a.z) || a.yaw; a.x = x; a.z = z;
    const floor = parkBed(a.x, a.z) + 0.6;
    if (a.st === 'swim') {
      a.y = damp(a.y, Math.max(floor, a.spring ? WL - 2.4 : WL - 1.7), 0.8, dt); a.pitch = 0;
      a.act = [Math.sin(timeU.value * 1.2 + a.i) * 0.25, 0, Math.sin(timeU.value * 1.6 + a.i) * 0.55, 0]; a.tags = ['swim', 'idle'];
      if (a.t <= 0) { a.st = 'breathe'; a.t = 5; stats.turtleBreaths++; }
    } else {
      a.y = damp(a.y, WL - 0.12, 1.4, dt); a.pitch = -0.15; a.act = [0, 0, Math.sin(timeU.value * 0.9) * 0.3, 0]; a.tags = ['swim', 'idle'];
      if (a.t <= 0) { a.st = 'swim'; a.t = rnd(14, 28); }
    }
  }
  // the dolphin pod: along its beat in open water, surfacing in turn, a leap now and then; with a fast boat near it
  // comes alongside and rides the bow wave (and the boat gets a little extra speed for it: vehicles/boats.js boost)
  const routeAt = (u) => { let rem = clamp(u, 0, DRL); for (let i = 1; i < DR.length; i++) { const [ax, az] = DR[i - 1], [bx, bz] = DR[i], L = Math.hypot(bx - ax, bz - az); if (rem <= L || i === DR.length - 1) { const k = clamp(rem / L, 0, 1); return [ax + (bx - ax) * k, az + (bz - az) * k, (bx - ax) / L, (bz - az) / L]; } rem -= L; } return [DR[0][0], DR[0][1], 1, 0]; };
  const nearestU = (x, z) => { let best = 1e9, bu = 0; for (let u = 0; u < DRL; u += 5) { const [px, pz] = routeAt(u), d = Math.hypot(px - x, pz - z); if (d < best) { best = d; bu = u; } } return bu; };
  function podStep(dt) {
    const v = game.vehicle, b = v && v.boat && !v.down ? v : null, bsp = b ? Math.max(0, b.speed || 0) : 0;
    const M0 = pod.members, cx = M0.reduce((q, m) => q + m.x, 0) / M0.length, cz = M0.reduce((q, m) => q + m.z, 0) / M0.length;
    const deep = b && depthAt(b.x, b.z) > 2.2 && Math.hypot(b.x - PARK_C.x, b.z - PARK_C.z) < 650 && !linkHit(LANTERN, b.x, b.z, 16);
    if (!pod.ride) {
      if (b && deep && bsp > 10) {
        const dd = Math.hypot(b.x - cx, b.z - cz);
        pod.wantT += dt;
        if (dd < 150) startRide(b);
        else if (pod.wantT > 5) {
          // they arrive: from behind and off to the side, somewhere you are not looking
          for (let k = 0; k < 8; k++) {
            const an = b.yaw + PI + rnd(-1.2, 1.2), x = b.x + Math.sin(an) * 70, z = b.z + Math.cos(an) * 70;
            if (depthAt(x, z) > 2.5 && !linkHit(LANTERN, x, z, 10) && unseenFrom(x, z)) {
              M0.forEach((m, j) => { m.x = x + j; m.z = z + j * 0.7; m.y = WL - 1.2; });
              startRide(b); break;
            }
          }
        }
      } else pod.wantT = 0;
    }
    if (pod.ride) {
      const rb = pod.ride, sp = Math.max(0, rb.speed || 0);
      pod.rideT += dt;
      if (sp < 7) pod.slowT += dt; else pod.slowT = 0;
      if (game.vehicle !== rb || pod.slowT > 3 || depthAt(rb.x, rb.z) < 1.6 || Math.hypot(rb.x - PARK_C.x, rb.z - PARK_C.z) > 750 || pod.rideT > 150 || linkHit(LANTERN, rb.x, rb.z, 12)) endRide();
    }
    if (!pod.ride) { pod.u += pod.dir * 4.5 * dt; if (pod.u > DRL - 2 || pod.u < 2) { pod.dir = -pod.dir; pod.u = clamp(pod.u, 2, DRL - 2); } }
    pod.leapT -= dt;
    let close = 0;
    for (const m of M0) {
      let tx, tz, spd;
      if (pod.ride) {
        const rb = pod.ride, fx = Math.sin(rb.yaw), fz = Math.cos(rb.yaw), [ol, of] = SLOTS[m.k], L2 = rb.spec.L * 0.5;
        tx = rb.x + fx * (L2 + of) + fz * ol; tz = rb.z + fz * (L2 + of) - fx * ol; spd = Math.max(0, rb.speed || 0) + 9;
      } else {
        const [px, pz, ux, uz] = routeAt(pod.u - pod.dir * m.ob);
        tx = px + uz * m.ol; tz = pz - ux * m.ol; spd = 7;
      }
      const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz);
      if (pod.ride && d < 6) close++;
      const mv = Math.min(d, spd * dt);
      if (d > 0.01) { m.x += dx / d * mv; m.z += dz / d * mv; }
      // A wake or the return to the patrol route can approach from either side.
      const h = linkHit(LANTERN, m.x, m.z, 5);
      if (h) {
        const g = LANTERN.segs[h.seg], dl = (h.lat < 0 ? -1 : 1) * (LANTERN.hw + 5) - h.lat;
        m.x -= g.uz * dl; m.z += g.ux * dl;
      }
      const want = pod.ride && d < 3 ? pod.ride.yaw : Math.atan2(dx, dz);
      if (d > 0.05 || pod.ride) m.yaw += angleDelta(m.yaw, want) * Math.min(1, dt * 4);
      m.ph += dt * (pod.ride ? 1.9 : 1.3);
      if (m.st === 'leap') {
        m.lp += dt; const k = m.lp / 1.25;
        m.y = WL - 0.4 + 2.1 * 4 * k * (1 - k); m.pitch = -(1 - 2 * k) * 0.85; m.act = [Math.sin(m.lp * 9) * 0.25, 0, 0.3, 0];
        m.tags = ['leaping', 'swim'];
        if (k >= 1) { m.st = 'swim'; splashAt(m.x, m.z, 0.5); }
        continue;
      }
      // porpoising: the back and fin break the surface once a cycle
      const c = Math.sin(m.ph), sy = WL - 0.95 + 0.9 * Math.max(0, c);
      m.y = damp(m.y, sy, 4, dt); m.pitch = -Math.cos(m.ph) * 0.35 * (c > -0.2 ? 1 : 0.2); m.roll = 0;
      m.act = [Math.sin(m.ph * 3.2) * 0.4, 0, Math.sin(m.ph * 1.6) * 0.2, 0];
      m.tags = m.y > WL - 0.55 ? ['swim', 'idle'] : [];
    }
    // a leap: one of them clears the water (often, alongside a boat)
    if (pod.leapT <= 0) {
      pod.leapT = pod.ride ? rnd(2.2, 4.2) : rnd(7, 14);
      const m = M0[Math.floor(R() * M0.length)];
      if (m.st !== 'leap' && depthAt(m.x, m.z) > 1.5) { m.st = 'leap'; m.lp = 0; stats.dolphinLeaps++; splashAt(m.x, m.z, 0.4); }
    }
    // the bow-wave boost: two or more riding alongside
    if (pod.ride) {
      const on = close >= 2 && Math.max(0, pod.ride.speed || 0) > 9;
      pod.ride.boost = on ? 1.14 : 1; pod.ride.boostT = on ? 0.4 : 0;
      if (on) { stats.boostT += dt; if (!pod.told) { pod.told = true; if (game.hud) game.hud.toast('DOLPHINS ON YOUR BOW WAVE!', 'THEY ARE SURFING YOUR WAKE · A LITTLE EXTRA SPEED'); if (api.onDolphins) api.onDolphins(pod.ride); } }
    }
  }
  function startRide(b) { pod.ride = b; pod.rideT = 0; pod.slowT = 0; pod.wantT = 0; pod.told = false; stats.dolphinRides++; }
  function endRide() { if (pod.ride) { pod.ride.boost = 1; pod.ride.boostT = 0; } pod.ride = null; const M0 = pod.members; pod.u = nearestU(M0[0].x, M0[0].z); }
  function splashAt(x, z, k) {
    const d = Math.hypot(camera.position.x - x, camera.position.z - z);
    if (d < 140 && game.boats && game.boats.water) game.boats.water.burst(x, z, 8, 1.2, 2.0, 0.45);
    if (audio && d < 60) audio.splash(k * (1 - d / 60));
  }

  // ---- per frame
  let nearSandbar = false;
  function simulate(dt) {
    threat();
    const cx0 = camera.position.x, cz0 = camera.position.z;
    nearSandbar = Math.hypot(cx0 - SANDBAR.x, cz0 - SANDBAR.z) < 260 || Math.hypot(T.x - SANDBAR.x, T.z - SANDBAR.z) < 120;
    for (const sc of schools) if (Math.hypot(cx0 - sc.x, cz0 - sc.z) < 200) school(sc, dt);
    podStep(dt);
    for (const a of animals) {
      switch (a.species) {
        case 'gator': gator(a, dt); break;
        case 'spoonbill': spoonbill(a, dt); break;
        case 'heron': if (a.wader) heron2(a, dt); else heron(a, dt); break;
        case 'pelican': if (a.roost) roost(a, dt); else pelican(a, dt); break;
        case 'ibis': if (nearSandbar) ibis(a, dt); break;
        case 'crab': if (nearSandbar) crab(a, dt); break;
        case 'turtle': turtle(a, dt); break;
        case 'manatee': manatee(a, dt); break;
        case 'raccoon': raccoon(a, dt); break;
        case 'panther': pantherStep(a, dt); break;
        default: break;
      }
    }
    for (const f of flocks) flockStep(f, dt);
    // the crab colonies: five or more out together and each counts as a 'group'
    if (nearSandbar) { for (const c of colonies) c.out = 0; for (const a of animals) if (a.species === 'crab' && a.st === 'out') colonies[a.col].out++; for (const a of animals) if (a.species === 'crab' && a.st === 'out' && colonies[a.col].out >= 5) a.tags = ['idle', 'group']; }
    // the flock as a group: when four or more stand together, each counts as 'group' for the album
    for (const f of flocks) { const feeding = f.birds.filter((b) => b.st === 'feed').length; if (feeding >= 4) for (const b of f.birds) if (b.st === 'feed') b.tags = [...b.tags, 'group']; const flying = f.birds.filter((b) => b.st !== 'feed').length; if (flying >= 4) for (const b of f.birds) if (b.st !== 'feed') b.tags = [...b.tags, 'group']; }
    // panther sightings (for the stats and Sunny's lines)
    if (panther.on && T.ok) { const d = Math.hypot(T.x - panther.x, T.z - panther.z); if (d < 60 && !panther.seen) { panther.seen = true; stats.pantherSeen++; } } else panther.seen = false;
  }
  function update(dt) {
    if (dt <= 0) return;
    const steps = Math.ceil(dt * 30);
    for (let i = 0; i < steps; i++) simulate(dt / steps);
    const vis = parkWorld.group.visible;
    // write the instances near the camera
    const cx = camera.position.x, cz = camera.position.z, under = !!(game.sea && game.sea.under);
    for (const sp in meshes) {
      const { m, act, list } = meshes[sp];
      let any = false;
      for (const a of list) {
        // (under the opaque sea nothing shows: only what is at the surface, in the spring's clear water, or seen from below)
        const near = vis && a.on !== false && Math.hypot(a.x - cx, a.z - cz) < (REACH[sp] || 220) && (a.y > WL - (SUNK[sp] || 1.2) || inSpring(a.x, a.z, 1) || under) && !(sp === 'crab' && a.st === 'hidden' && a.sink >= 1);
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
      // (in Crystal Springs' clear water you can see, and photograph, them right down on the bottom)
      return animals.filter((a) => a.on !== false && a.tags.length && (a.y > WL - 0.8 || inSpring(a.x, a.z))).map((a) => ({ a, species: a.species, x: a.x, y: a.y + (MID[a.species] ?? 0.5), z: a.z, tags: a.tags, size: a.species === 'crab' && a.tags.includes('group') ? 2.4 : a.species === 'fish' && a.tags.includes('group') ? 3 : undefined, where: parkWhere(a.x, a.z) || 'bay' }));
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
    pod, schools, colonies,
    // debug: put the pod beside the boat you are driving (it rides if you are fast enough), a heron onto a gator
    podTo(b) { b = b || game.vehicle; if (!b) return 'no boat'; pod.members.forEach((m, j) => { m.x = b.x + 6 + j; m.z = b.z + j; }); startRide(b); return 'riding'; },
    leap(k = 0) { const m = pod.members[k]; m.st = 'leap'; m.lp = 0; return [m.x, m.z]; },
    heronRide(gi = 0) { const g = animals.filter((q) => q.species === 'gator')[gi], h = animals.find((q) => q.species === 'heron' && q.wader === 'flats'); if (!g || !h) return null; if (g.rider) g.rider.gator = null; g.rider = h; h.gator = g; h.st = 'ride'; h.t = 60; return [g.x, g.z]; },
    heronFly(k = 0) { const h = animals.filter((q) => q.species === 'heron' && q.wader === 'flats')[k]; h.t = 0; h.st = 'wade2'; return [h.x, h.z]; },
    mulletLeap(si = 1) { const sc = schools[si]; sc.lt = 0; return [sc.x, sc.z]; },
  };
  return api;
}
