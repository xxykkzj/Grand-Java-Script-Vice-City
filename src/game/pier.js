// Starlight Pier as a place to be (world/pier.js builds it): the Starlight Wheel ride, Sugar Tide's counter,
// the pier crowd by the clock and the weather, its own carnival theme that fades in as you come near.
//   - E at the ticket booth's window or at the back of the rope line (touch: RIDE): $5. The queue boards ahead of
//     you, one gondola each, in a short scene (X skips it): you join at the back, follow them through the turnstile
//     and step into the next free gondola. Then one slow revolution
//     (~75 s) with the camera in the gondola looking out over the beach, the old town, the bay, the causeway and
//     Solano Key; a pause at the top. Drag to look round. 1 / 2: wait for the sunset / the night (the gondola
//     holds at the top until it is time). E / F steps out at the bottom; X skips the ride; either way you are let out
//     through the exit gate in the platform's east rail.
//   - the queue: a rope line behind the turnstile, as long as the crowd is busy (none in the rain or while the wheel is
//     shut). Its front walks through the turnstile and boards a gondola as one comes round (the attendant in the booth
//     watches); the rest move up; riders go round with their gondola; newcomers join at the back out of view.
//   - while riding, the view reaches further (core/util.js VIEW, the Solstice Terrace's boost).
//   - E at Sugar Tide: candy floss, popcorn, a corn dog, pink lemonade (game/eat.js).
import * as THREE from 'three';
import { clamp, lerp, damp, PI, reducedMotion, timeU, unseen, VIEW, rng } from '../core/util.js';
import { ease } from './cutscene.js';
import { kit, blockyMaterial, instExtras, crowdAtlas, mergeParts, hairPieces, pickHair, lookMask } from '../actors/blocky.js';
import { newPose, sitPose } from '../actors/moves.js';
import { quality } from '../core/quality.js';
import { setDeckLight } from '../world/lamplight.js';
import { APIER, WHEEL, BOARD, GATE, TBOOTH, TICKET_SPOT, QUEUE_END, EXIT, CANDY_SPOT, CAROUSEL, BOOTHS, BOOTH_X, FISH_SPOTS, PHOTO, createPierFx } from '../world/pier.js';
import { BUSY } from './playerState.js';

export const TICKET = 5;
const SUNSET = 19.5, NIGHT = 22;
const UP_S = 34, TOP_S = 6, DOWN_S = 34, RIDE_S = UP_S + TOP_S + DOWN_S;
// how many people are on the pier at hour h: families by day, busiest in the evening, a few late, empty in a storm
export function pierCrowd(h, weather, rain = 0) {
  if (weather === 'storm' || rain > 0.8) return 0;
  if (weather === 'rain' || rain > 0.25) return 2;                 // two hardy anglers in slickers
  const n = h < 1.5 ? 8 : h < 5 ? 1 : h < 9 ? 4 : h < 17 ? 16 : h < 23 ? 26 : 9;
  return weather === 'fog' ? Math.ceil(n / 2) : n;
}
const opens = (h) => h >= 9 || h < 2;              // the rides run 9:00 to 2:00
const standOpen = (h) => h >= 10 || h < 0.5;

export function createPier(game, scene) {
  // the Act II VIP pass (game/jobs2.js) makes the wheel free
  const ticket = () => (game.story && game.story.perk && game.story.perk('wheelpass') ? 0 : TICKET);
  const { L, player, hud, audio, env, cam, cut, camera, input } = game;
  const fx = createPierFx(scene, L);
  // the bulbs and lamps over the deck light the people on it, out over the sea too (world/lamplight.js)
  setDeckLight(1, APIER.x0, APIER.z0, APIER.x1, APIER.z1, 0, '#ffd0a0', 0.28);
  const W = WHEEL, N = W.N;
  const stats = { pushes: 0, rides: 0, revs: 0, skips: 0, exits: 0, boards: 0, tickets: 0, waits: 0, food: 0, topPause: 0, qBoards: 0, turns: 0 };
  const S = { phase: null, k: 0, t: 0, base: 0, wait: null, look: { yaw: 0, pitch: 0, idle: 0 }, music: 0, near: false, held: 0, topT: 0, toastT: 0 };

  // ---------------------------------------------------------------- the crowd (refined blocks, instanced: 4 draw calls)
  const spots = [];
  const sp = (x, z, yaw, kind, o = {}) => spots.push({ x, z, yaw, kind, ...o });
  for (const [x, z] of FISH_SPOTS) sp(x, z, 0, 'fish', { pri: 0 });
  const seats = (L.pierSeats || []).filter((s, i) => i % 2 === 0);
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const ring = (cx, cz, r, n, a0, kid) => { for (let i = 0; i < n; i++) { const a = a0 + i * 0.55; const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; sp(x, z, face(x, z, cx, cz), 'stand', { kid: kid && i % 2 === 1 }); } };
  // people in the order they turn up (a few of the spots are for kids, by day only)
  ring(CAROUSEL.x, CAROUSEL.z, 7.3, 3, 0.2, true);
  for (const b of BOOTHS) { sp(BOOTH_X + 2.6, b.z - 0.6, -PI / 2, 'stand'); sp(BOOTH_X + 2.9, b.z + 0.9, -PI / 2, 'stand', { kid: true }); }
  sp(CANDY_SPOT.x - 1.2, CANDY_SPOT.z + 0.5, PI / 2, 'stand'); sp(CANDY_SPOT.x - 2.2, CANDY_SPOT.z - 0.3, PI / 2, 'stand', { kid: true });
  for (const s of seats) sp(s.x, s.z, s.yaw, 'sit', { seat: s, y: s.y });
  sp(PHOTO.x, PHOTO.z - 3.2, 0, 'stand', { photo: true });
  sp(292.6, 192, PI / 2, 'lean'); sp(292.6, 199, PI / 2, 'lean'); sp(251.4, 192, -PI / 2, 'lean');
  ring(CAROUSEL.x, CAROUSEL.z, 7.6, 3, 2.4, false);
  // strollers: up one side of the promenade and down the other
  // (they turn short of the rope line's open end)
  const LOOP = [[269.5, 110], [269.5, GATE.back - 2], [274.5, GATE.back - 2], [274.5, 110]];
  const SEG = [GATE.back - 112, 5, GATE.back - 112, 5], loopLen = SEG[0] * 2 + 10;
  for (let i = 0; i < 6; i++) sp(0, 0, 0, 'walk', { s: i * loopLen / 6 + (i % 2) * 7, v: 0.95 + (i % 3) * 0.15, kid: i === 2 || i === 5 });
  // the wheel's own people (qp: they are not part of the crowd count): the attendant in the ticket booth, and a pool
  // the queue draws on (up to GATE.n in the line, the rest walking through the gate or riding a gondola)
  sp(TBOOTH.x + 0.05, TBOOTH.z + 0.2, PI, 'staff', { qp: true });
  for (let i = 0; i < 11; i++) sp(GATE.x, GATE.front, 0, 'queue', { qp: true, kid: i === 3 || i === 7 });
  const NG = spots.length;
  const CA = crowdAtlas(), CK = kit(CA), WH = '#ffffff', P0 = { b: 0 };
  const cMat = blockyMaterial({ atlas: CA, inst: true }), cHead = blockyMaterial({ atlas: CA, inst: true, face: true, hair: true });
  const mk = (geo, n, m = cMat) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; scene.add(o); return o; };
  const torso = mk(mergeParts([CK.B(0.4, 0.17, 0.25, 0, 0.93, 0, WH, 'denim', { alt: 1 }), CK.B(0.41, 0.035, 0.258, 0, 1.02, 0, '#3a3440', 'leather', { alt: 3, b: 0 }),
    CK.B(0.42, 0.2, 0.25, 0, 1.12, 0, WH, 'weave'), CK.B(0.45, 0.25, 0.27, 0, 1.33, 0, WH, 'weave'), CK.B(0.12, 0.09, 0.26, 0.215, 1.45, 0, WH, 'seam', P0), CK.B(0.12, 0.09, 0.26, -0.215, 1.45, 0, WH, 'seam', P0),
    CK.B(0.24, 0.045, 0.2, 0, 1.475, 0, WH, 'rib', { alt: 2, b: 0 })]), NG);
  const head = mk(mergeParts([CK.B(0.1, 0.08, 0.1, 0, 0, 0, WH, 'plain', P0), CK.B(0.27, 0.28, 0.26, 0, 0.17, 0, WH, 'plain', { b: 0.018 }), CK.face(0.234, 0.244, 0, 0.17, 0.1305, WH),
    CK.B(0.032, 0.036, 0.022, 0, 0.135, 0.139, '#e2e2e2', 'plain', P0), CK.B(0.026, 0.06, 0.05, 0.145, 0.16, 0, '#dcdcdc', 'plain', P0), CK.B(0.026, 0.06, 0.05, -0.145, 0.16, 0, '#dcdcdc', 'plain', P0),
    ...hairPieces(CK, { w: 0.27, h: 0.28, d: 0.26, y: 0.17 }, WH, { all: true, alt: 1 })]), NG, cHead);
  const arms = mk(mergeParts([CK.B(0.12, 0.24, 0.13, 0, -0.11, 0, WH, 'weave'), CK.B(0.105, 0.04, 0.115, 0, -0.25, 0, WH, 'plain', { alt: 1, b: 0 }),
    CK.B(0.112, 0.17, 0.122, 0, -0.35, 0, WH, 'weave', { alt: 1 }), CK.B(0.085, 0.08, 0.09, 0, -0.475, 0, WH, 'plain', { alt: 2, b: 0 })]), NG * 2);
  const legs = mk(mergeParts([CK.B(0.15, 0.4, 0.17, 0, -0.2, 0, WH, 'denim'), CK.B(0.135, 0.05, 0.155, 0, -0.42, 0, WH, 'plain', { alt: 1, b: 0 }),
    CK.B(0.14, 0.33, 0.16, 0, -0.6, 0, WH, 'denim', { alt: 1 }), CK.B(0.155, 0.1, 0.25, 0, -0.82, 0.04, WH, 'leather', { alt: 2, b: 0 })]), NG * 2);
  const xT = instExtras(torso), xH = instExtras(head, true, true), xA = instExtras(arms), xL = instExtras(legs);
  const TOPS = ['#ff8a6a', '#27a8a0', '#ffd447', '#f6f1e7', '#7a5cff', '#ff5fa8', '#2a3a5a', '#8dff9a', '#9fe8d0', '#c8622a', '#7fe0ff'];
  const BOTTOMS = ['#22203a', '#f6f1e7', '#2f4a6a', '#c9b38a', '#ff8fb0', '#3a5a4a'];
  const SKIN = ['#f1c9a5', '#e0a878', '#c98d62', '#a56b43', '#7a4a2e', '#5a3620'];
  const col = new THREE.Color(), hrnd = rng(61), hairs = [];
  const people = spots.map((s, i) => {
    const slick = s.kind === 'fish';
    const top = slick ? '#ffd21a' : TOPS[(i * 7 + 3) % TOPS.length], sk = SKIN[(i * 5 + 1) % SKIN.length], lg = slick ? '#2a3a5a' : BOTTOMS[(i * 3) % BOTTOMS.length];
    torso.setColorAt(i, col.set(top)); xT.b(i, lg); xT.c(i, i % 3 ? top : '#ffd166');
    head.setColorAt(i, col.set(sk)); { const hr = pickHair(hrnd, { age: s.kid ? 'young' : undefined }); xH.b(i, hr.hex); xH.face(i, hr.face); xH.hair(i, lookMask(hr)); hairs.push(hr); }
    for (const k of [0, 1]) {
      arms.setColorAt(i * 2 + k, col.set(i % 3 === 2 && !slick ? sk : top)); xA.b(i * 2 + k, i % 3 === 0 || slick ? top : sk); xA.c(i * 2 + k, sk);
      legs.setColorAt(i * 2 + k, col.set(lg)); xL.b(i * 2 + k, i % 4 === 1 ? sk : lg); xL.c(i * 2 + k, ['#22203a', '#f6f1e7', '#c0303a', '#c9a46a'][i % 4]);
    }
    return { i, s, on: false, h: s.kid ? 0.62 : 0.94 + ((i * 37) % 11) * 0.012, seed: i * 1.7, p: newPose(), x: s.x, z: s.z, yaw: s.yaw, y: 0, mv: 0, ph: 0 };
  });
  // the attendant wears the pier's teal and gold
  { const st = people.find((g) => g.s.kind === 'staff'); torso.setColorAt(st.i, col.set('#27d8cf')); xT.c(st.i, '#ffd447'); xT.b(st.i, '#22203a'); for (const k of [0, 1]) { arms.setColorAt(st.i * 2 + k, col.set('#27d8cf')); xA.b(st.i * 2 + k, '#27d8cf'); } }
  const Rt = new THREE.Matrix4(), Bm = new THREE.Matrix4(), Lm = new THREE.Matrix4(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), sv = new THREE.Vector3();
  const HIP = 0.92, Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
  const local = (x, y, z, rx, ry, rz) => Lm.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one);
  function loopAt(s) {
    s = ((s % loopLen) + loopLen) % loopLen;
    for (let i = 0; i < 4; i++) {
      if (s <= SEG[i]) { const a = LOOP[i], b = LOOP[(i + 1) % 4], k = s / SEG[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1])]; }
      s -= SEG[i];
    }
    return [LOOP[0][0], LOOP[0][1], 0];
  }
  function pose(g, t, dt) {
    const o = g.p, s = g.s, k = reducedMotion ? 0.3 : 1, w = Math.sin(t * 0.4 + g.seed);
    Object.assign(o, { y: 0, x: 0, rx: 0.04, ry: 0, rz: 0, spin: 0, hx: 0, hz: 0 });
    o.lL[0] = o.lR[0] = 0; o.lL[1] = 0.06; o.lR[1] = -0.06; o.aL[0] = -0.1; o.aL[1] = 0; o.aL[2] = 0.12; o.aR[0] = -0.1; o.aR[1] = 0; o.aR[2] = -0.12;
    g.turn = Math.sin(t * 0.23 + g.seed * 2) * 0.45 * k;
    if (s.kind === 'sit') { sitPose(s.y, 0, o, g.seed, true); o.hx = 0.05 * Math.sin(t * 0.3 + g.seed) * k; o.ry = 0; if (w > 0.65) { o.aR[0] = -1.6; o.aR[2] = -0.1; } }
    else if (s.kind === 'fish') { o.aL[0] = o.aR[0] = -0.9 + Math.sin(t * 0.8 + g.seed) * 0.08 * k; o.aL[2] = -0.2; o.aR[2] = 0.2; g.turn = 0; }
    else if (s.kind === 'lean') { o.rx = 0.14; o.aL[0] = -1.15; o.aL[2] = 0.18; o.aR[0] = -1.15; o.aR[2] = -0.18; }
    else if (s.kind === 'queue') {
      const q = g.q;
      if (q.st === 'ride' || (q.st === 'step' && q.t > 0.35)) { sitPose(0.36, 0, o, g.seed, true); o.hx = 0.05 * Math.sin(t * 0.3 + g.seed) * k; g.turn = Math.sin(t * 0.2 + g.seed) * 0.6 * k; }
      else if (g.mv > 0.05) { const ph = g.ph; o.lL[0] = Math.sin(ph) * 0.55; o.lR[0] = -o.lL[0]; o.aL[0] = -o.lL[0] * 0.7; o.aR[0] = o.lL[0] * 0.7; o.y = Math.abs(Math.cos(ph)) * 0.03; g.turn *= 0.3; }
      else if (g.i % 3 === 0 && w > 0.5) { o.aR[0] = -1.25; o.aR[2] = -0.55; g.turn = 0.3; }        // a look at the watch
    } else if (s.kind === 'staff') {
      g.turn = Q.look > 0 ? -0.9 : Math.sin(t * 0.25 + g.seed) * 0.35 * k;     // she watches the turnstile as someone goes through
      if (Q.serve > 0) { o.aR[0] = -1.45; o.aR[2] = -0.1; g.turn = 0; }               // and hands you your ticket
    } else if (s.kind === 'walk') {
      s.s += dt * s.v; const [x, z, yaw] = loopAt(s.s); g.x = x; g.z = z; g.yaw = yaw;
      const ph = s.s * 4.2; o.lL[0] = Math.sin(ph) * 0.55; o.lR[0] = -o.lL[0]; o.aL[0] = -o.lL[0] * 0.7; o.aR[0] = o.lL[0] * 0.7; o.y = Math.abs(Math.cos(ph)) * 0.03; g.turn *= 0.3;
    } else if (s.photo) { o.aL[0] = o.aR[0] = -1.4; o.aL[2] = 0.35; o.aR[2] = -0.35; g.turn = 0; }
    else if (s.kid && w > 0.3) { o.aR[0] = -2.6; o.aR[2] = -0.3 + Math.sin(t * 6 + g.seed) * 0.2 * k; }   // a kid waving at the rides
  }
  function draw(g) {
    const i = g.i;
    if (!g.on) { torso.setMatrixAt(i, Z0); head.setMatrixAt(i, Z0); for (const k of [0, 1]) { arms.setMatrixAt(i * 2 + k, Z0); legs.setMatrixAt(i * 2 + k, Z0); } return; }
    const o = g.p;
    Rt.compose(v.set(g.x, 0.02 + g.y, g.z), q.setFromEuler(e.set(0, g.yaw, 0)), sv.set(g.h, g.h, g.h));
    Bm.multiplyMatrices(Rt, local(0, o.y + HIP, 0, o.rx, o.ry, o.rz)); Bm.multiply(M.makeTranslation(0, -HIP, 0));
    torso.setMatrixAt(i, Bm);
    head.setMatrixAt(i, M.multiplyMatrices(Bm, local(0, 1.5, 0, o.hx, g.turn || 0, o.hz)));
    arms.setMatrixAt(i * 2, M.multiplyMatrices(Bm, local(0.29, 1.46, 0, o.aL[0], o.aL[1], o.aL[2])));
    arms.setMatrixAt(i * 2 + 1, M.multiplyMatrices(Bm, local(-0.29, 1.46, 0, o.aR[0], o.aR[1], o.aR[2])));
    legs.setMatrixAt(i * 2, M.multiplyMatrices(Bm, local(0.11, HIP, 0, o.lL[0], 0, o.lL[1])));
    legs.setMatrixAt(i * 2 + 1, M.multiplyMatrices(Bm, local(-0.11, HIP, 0, o.lR[0], 0, o.lR[1])));
  }
  // the order people turn up in: anglers first, then the rest; kids only by day
  const crowd = people.filter((g) => !g.s.qp);
  const order = () => { const h = env.tod, day = h >= 9 && h < 19.5; return crowd.filter((g) => day || !g.s.kid); };
  let want = 0, crowdT = 0;
  const setOn = (g, on) => { g.on = on; if (g.s.seat) g.s.seat.taken = on ? 'guest' : (g.s.seat.taken === 'guest' ? null : g.s.seat.taken); };
  function crowdTick(dt, near) {
    want = pierCrowd(env.tod, env.weather, env.w.rain);
    const list = order(), wanted = new Set(list.slice(0, want));
    crowdT -= dt;
    // near the pier people come and go only where you are not looking, one at a time; far away straight away
    const close = Math.hypot(player.pos.x - APIER.cx, player.pos.z - 160) < 140 && !game.inside;
    if (!close) { for (const g of crowd) { const w = wanted.has(g) && !(g.s.seat && g.s.seat.taken && g.s.seat.taken !== 'guest'); if (w !== g.on) setOn(g, w); } }
    else if (crowdT <= 0) {
      crowdT = 0.8;
      const add = list.find((g) => !g.on && wanted.has(g) && !(g.s.seat && g.s.seat.taken) && unseen(camera, g.x, g.z, 0, 999) && Math.hypot(g.x - player.pos.x, g.z - player.pos.z) > 1.4);
      const drop = crowd.find((g) => g.on && !wanted.has(g) && unseen(camera, g.x, g.z, 0, 999));
      if (add) setOn(add, true); else if (drop) setOn(drop, false);
    }
    qTick(dt, close);
    // the crowd is solid: the courier is pushed out of anyone she walks into (kids are smaller)
    if (onPier() && !game.busy) {
      const P = player.pos;
      for (const g of people) { if (!g.on || g.s.kind === 'staff' || (g.q && g.q.st !== 'line' && g.q.st !== 'gate')) continue; const dx = P.x - g.x, dz = P.z - g.z, d = Math.hypot(dx, dz), rr = (g.s.kid ? 0.22 : 0.3) + 0.42; if (d < rr && d > 1e-4) { P.x = g.x + dx / d * rr; P.z = g.z + dz / d * rr; stats.pushes++; } }
    }
    const show = near && people.some((g) => g.on);
    for (const m of [torso, head, arms, legs]) m.visible = show;
    if (!show) return;
    const t = timeU.value;
    for (const g of people) { if (g.on) pose(g, t, dt); draw(g); }
    for (const m of [torso, head, arms, legs]) m.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the queue at the ticket gate
  // q.st: off | line (standing in the rope line, Q.line order) | gate (through the turnstile, to the boarding spot, waits
  // for a gondola) | step (stepping into gondola q.k) | ride (round with it) | scene (moved by the boarding scene)
  const Q = { line: [], gate: null, cool: 0, spawnT: 0, n: 0, look: 0, serve: 0, want: 0 };
  const qp = people.filter((g) => g.s.kind === 'queue'), staff = people.find((g) => g.s.kind === 'staff');
  for (const g of qp) g.q = { st: 'off', k: -1, t: 0, a0: 0 };
  const slotZ = (i) => GATE.front - i * GATE.gap;
  const _pv = new THREE.Vector3(), _st = new THREE.Vector3();
  // the seat in gondola k (the bench on its west side, facing in): x, z and the cabin floor's height
  const seatAt = (k) => { const p = fx.pivot(k, _pv); return _st.set(p.x - 0.58, p.y - W.hang + 0.12, p.z + W.off); };
  const occupied = () => { const o = new Set(); for (const g of qp) if (g.q.k >= 0 && (g.q.st === 'ride' || g.q.st === 'step' || g.q.st === 'scene')) o.add(g.q.k); return o; };
  const qWant = () => (!opens(env.tod) || env.weather === 'storm' || env.weather === 'rain' || env.w.rain > 0.25 || want <= 2 ? 0 : clamp(Math.round(want / 5), 1, GATE.n));
  const wrap = (a) => { a = (a + PI) % (PI * 2); if (a < 0) a += PI * 2; return a - PI; };
  // the turnstile turns a third as someone crosses the gate line
  const cross = (z0, z1) => { if (z0 < GATE.z && z1 >= GATE.z) { fx.S.tsGo += PI * 2 / 3; Q.look = 1.4; stats.turns++; } };
  const step = (g, x, z, speed, dt) => {
    const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz), m = Math.min(d, speed * dt), z0 = g.z;
    if (d > 1e-4) { g.x += dx / d * m; g.z += dz / d * m; }
    cross(z0, g.z); g.mv = dt > 0 ? m / dt : 0; g.ph += m * 4.2;
    return d - m < 1e-3;
  };
  const qOff = (g) => { g.q.st = 'off'; g.q.k = -1; g.on = false; g.y = 0; };
  function qTick(dt, close) {
    Q.cool -= dt; Q.spawnT -= dt; Q.look -= dt; Q.serve -= dt;
    const day = env.tod >= 9 && env.tod < 19.5, scene = S.phase === 'board', nw = Q.want = qWant();
    const seen = (x, z) => close && !unseen(camera, x, z, 0, 999);
    // the attendant keeps the wheel's hours
    const so = fx.S.open > 0;
    if (staff.on !== so && !seen(staff.x, staff.z)) staff.on = so;
    // the line moves up
    Q.line = Q.line.filter((g) => g.q.st === 'line');
    Q.line.forEach((g, i) => { g.yaw = 0; if (close) step(g, GATE.x, slotZ(i), 1.1, dt); else { g.x = GATE.x; g.z = slotZ(i); g.mv = 0; } });
    const running = !S.phase && fx.S.open > 0 && !fx.S.held;
    // the front goes through the turnstile when the boarding spot is free (one every 7-11 s at most)
    const f = Q.line[0];
    if (running && close && f && !Q.gate && Q.cool <= 0 && Math.abs(f.z - slotZ(0)) < 0.05) { f.q.st = 'gate'; Q.gate = f; Q.line.shift(); Q.cool = 7 + (Q.n++ * 7) % 5; }
    // ... walks to the boarding spot and steps into the next free gondola that comes round to the bottom
    const gq = Q.gate;
    if (gq && gq.q.st === 'gate') {
      gq.yaw = 0;
      const there = close ? step(gq, BOARD.x, BOARD.z, 1.3, dt) : (gq.x = BOARD.x, gq.z = BOARD.z, gq.mv = 0, true);
      if (there && running) {
        const occ = occupied();
        for (let k = 0; k < N; k++) if (!occ.has(k) && Math.abs(wrap(fx.S.angle + k / N * PI * 2 + PI / 2)) < 0.03) { gq.q = { st: 'step', k, t: 0, a0: fx.S.angle }; Q.gate = null; stats.qBoards++; break; }
      }
    } else Q.gate = null;
    for (const g of qp) {
      const q = g.q;
      if (q.st === 'step') {
        q.t += dt; const m = ease(clamp(q.t / 0.6, 0, 1)), p = seatAt(q.k);
        g.x = lerp(BOARD.x, p.x, m); g.z = lerp(BOARD.z, p.z, m); g.y = lerp(0, p.y - 0.02, m); g.yaw = q.t > 0.35 ? PI / 2 : 0; g.mv = q.t < 0.35 ? 1 : 0; g.ph += dt * 4;
        if (q.t >= 0.6) q.st = 'ride';
      } else if (q.st === 'ride') {
        const p = seatAt(q.k); g.x = p.x; g.z = p.z; g.y = p.y - 0.02; g.yaw = PI / 2; g.mv = 0;
        // riders go round with their gondola and are gone once out of sight (or when it comes back to the bottom)
        const tr = fx.S.angle - q.a0;
        // (while you are on the wheel yourself they stay: you can see them in the other gondolas)
        if ((tr > 0.6 && !seen(g.x, g.z) && !S.phase) || tr > PI * 2 - 0.3) qOff(g);
      }
    }
    // newcomers join at the back where you are not looking; too many and the last one gives up (also out of sight)
    if (!scene && Q.line.length < nw && Q.spawnT <= 0) {
      const g = qp.find((o) => o.q.st === 'off' && (day || !o.s.kid)), z = slotZ(Q.line.length);
      if (g && !seen(GATE.x, z) && Math.hypot(player.pos.x - GATE.x, player.pos.z - z) > 1.4) {
        g.q = { st: 'line', k: -1, t: 0, a0: 0 }; g.x = GATE.x; g.z = z; g.y = 0; g.yaw = 0; g.mv = 0; Q.line.push(g); Q.spawnT = close ? 0.8 : 0;
      }
    }
    if (Q.line.length > nw) { const g = Q.line[Q.line.length - 1]; if (!seen(g.x, g.z)) { qOff(g); Q.line.pop(); } }
    for (const g of qp) g.on = g.q.st !== 'off';
  }
  // the attendant's booth window and the open end of the rope line (or anywhere in the line): E buys a ticket
  const inLane = () => Math.abs(player.pos.x - GATE.x) < GATE.ropeE - GATE.x && player.pos.z > GATE.back - 0.8 && player.pos.z < GATE.z;

  // ---------------------------------------------------------------- where you are, what E does
  const dist = (p) => Math.hypot(player.pos.x - p.x, player.pos.z - p.z);
  const onPier = () => !game.inside && !game.vehicle && player.pos.x > APIER.x0 && player.pos.x < APIER.x1 && player.pos.z > APIER.z0 - 2 && player.pos.z < APIER.z1;
  function nearUse() {
    if (game.busy || game.vehicle || game.inside || (game.act && game.act.mode) || S.phase) return null;
    if (dist(TICKET_SPOT) < 1.5) return { kind: 'board', label: 'RIDE', hint: ticket() ? `buy a ticket for the Starlight Wheel ($${ticket()})` : 'ride the Starlight Wheel (VIP PASS)' };
    if (dist(QUEUE_END) < 1.6 || inLane()) return { kind: 'board', label: 'RIDE', hint: `queue for the Starlight Wheel (${ticket() ? '$' + ticket() : 'VIP PASS'})` };
    if (dist(CANDY_SPOT) < 1.9) return { kind: 'candy', label: 'BUY', hint: 'buy candy floss and popcorn' };
    return null;
  }
  function setBoost(on) { VIEW.far = on ? (quality.high ? 2.6 : 1.8) : 1; VIEW.fog = on ? 1.9 : 1; }

  // ---------------------------------------------------------------- the ride
  const floorY = () => fx.pivot(S.k).y - W.hang + 0.12;
  // the gondola that will come round to the bottom next, and the wheel angle that puts it there
  function nextBottom() {
    let best = 0, bd = 1e9;
    for (let k = 0; k < N; k++) {
      const a = -PI / 2 - k / N * PI * 2;
      let d = (a - fx.S.angle) % (PI * 2); if (d < 0) d += PI * 2;
      if (d < bd) { bd = d; best = k; }
    }
    return { k: best, d: bd };
  }
  function board() {
    const h = env.tod;
    if (game.wanted > 0) { hud.toast('THE ATTENDANT SHAKES HIS HEAD', 'NOT WITH COAST PATROL ON YOUR TAIL'); audio.blip(false); return true; }
    if (env.weather === 'storm') { hud.toast('THE WHEEL IS CLOSED', 'NOT IN A THUNDERSTORM'); audio.blip(false); return true; }
    if (!opens(h)) { hud.toast('THE WHEEL IS CLOSED', 'RIDES FROM 9:00 TO 2:00'); audio.blip(false); return true; }
    const tk = ticket();
    if (game.money < tk) { hud.toast(`A RIDE IS $${tk}`, 'NOT ENOUGH CASH'); audio.blip(false); return true; }
    game.money -= tk; stats.tickets += tk; stats.boards++; if (tk) audio.cash();
    game.act.reset(); Q.serve = 1.6;
    // whoever is ahead of you boards first, one gondola each: the one walking through the gate, then the line front
    // to back. The gondolas in the order they come round to the bottom, skipping any with someone in already.
    const ahead = [];
    if (Q.gate) ahead.push(Q.gate);
    ahead.push(...Q.line.filter((g) => g.q.st === 'line'));
    Q.gate = null; Q.line = [];
    const occ = occupied(), nb = nextBottom(), seq = [];
    for (let k = nb.k, n = 0; seq.length <= ahead.length; k = (k - 1 + N) % N, n++) if (!occ.has(k)) seq.push({ k, a: nb.d + n * PI * 2 / N });
    const a0 = fx.S.angle, T0 = reducedMotion ? 1.3 : 2.3, STEP = reducedMotion ? 0.5 : 0.75, V = 2.2, TAIL = reducedMotion ? 0.7 : 1.0;
    // you join at the back of the line (in it already: where you are, if that is behind everyone)
    const zLast = ahead.length ? Math.min(...ahead.map((g) => g.z)) : GATE.front + 0.4;
    const zs = Math.max(GATE.back - 0.6, inLane() && player.pos.z < zLast - 1.2 ? player.pos.z : zLast - 1.2);
    const walkers = [...ahead.map((g) => ({ g, z0: g.z })), { me: true, z0: zs }];
    walkers.forEach((w, j) => {
      w.tau = T0 + j * STEP; w.k = seq[j].k; w.a = a0 + seq[j].a; w.z = w.z0;
      const d = BOARD.z - w.z0; w.s = Math.max(0, w.tau - 0.1 - d / V); w.v = d / Math.max(0.3, w.tau - 0.1 - w.s);
      if (w.g) { w.g.q = { st: 'scene', k: w.k, t: 0, a0: w.a }; w.g.x = GATE.x; w.g.y = 0; w.g.yaw = 0; }
    });
    const me = walkers[walkers.length - 1], T = me.tau;
    S.k = me.k; fx.S.held = true; S.phase = 'board';
    player.vel.set(0, 0, 0); player.pos.set(GATE.x, 0, zs); player.yaw = 0;
    // the wheel brings each one's gondola down to them in turn
    const angleAt = (t) => { let t0 = 0, a = a0; for (const w of walkers) { if (t < w.tau) return lerp(a, w.a, ease((t - t0) / (w.tau - t0))); t0 = w.tau; a = w.a; } return a; };
    const settle = () => { for (const w of walkers) if (w.g && w.g.q.st === 'scene') { w.g.q = { st: 'ride', k: w.k, t: 0, a0: w.a }; stats.qBoards++; } fx.S.angle = me.a; };
    const beats = [
      { dur: T + TAIL, start() { cut.setFov(50); },
        tick(k, dt, t) {
          fx.S.angle = angleAt(t);
          let front = 1e9;     // where the one ahead still is (nobody walks into anyone)
          for (const w of walkers) {
            const z = Math.min(t <= w.s ? w.z0 : Math.min(BOARD.z, w.z0 + (t - w.s) * w.v), front - 1.0);
            if (w.g) {
              if (w.g.q.st !== 'scene') { front = 1e9; continue; }
              if (t >= w.tau) { w.g.q = { st: 'step', k: w.k, t: 0, a0: w.a }; stats.qBoards++; front = 1e9; continue; }
              cross(w.g.z, z); w.g.mv = dt > 0 ? Math.max(0, z - w.g.z) / dt : 0; w.g.ph += Math.max(0, z - w.g.z) * 4.2; w.g.z = z; front = z;
            } else if (t < w.tau) {
              cross(w.z, z); const mv = dt > 0 ? Math.max(0, z - w.z) / dt : 0; w.z = z;
              player.pos.set(GATE.x, 0, z); player.yaw = 0; player.speed = mv > 0.2 ? 2.5 : 0; player.animate(dt, 0, null);
            } else {
              // her gondola is here: step in
              const m = ease(clamp((t - w.tau) / 0.6, 0, 1));
              player.pos.set(lerp(GATE.x, W.x, m), lerp(0, floorY(), m), lerp(BOARD.z, W.z + W.off, m)); player.yaw = 0; player.speed = m < 0.85 ? 2 : 0; player.animate(dt, 0, null);
            }
          }
          // a wide shot down the rope line to the platform, then in close as her gondola comes down
          if (t < T - 0.9) { camera.position.set(281, 3.6, 178.5); camera.lookAt(272, 1.4, 185.2); }
          else { camera.position.set(W.x + 4.2, 2.4, W.z - 7.4); camera.lookAt(W.x, 1.4, W.z + W.off); }
          if (t > T + TAIL * 0.75) cut.fade(true);
        },
        end: settle },
    ];
    cut.run(beats, startRide, true);
    return true;
  }
  function startRide() {
    const nb = nextBottom();
    if (nb.d > 1e-3 && nb.d < PI * 2 - 1e-3) { fx.S.angle = -PI / 2 - S.k / N * PI * 2; }
    S.base = fx.S.angle; S.t = 0; S.phase = 'ride'; S.wait = null; S.look.yaw = 0; S.look.pitch = 0; S.look.idle = 9; S.topT = 0;
    fx.S.held = true; game.busy = BUSY.RIDE; stats.rides++;
    player.setHidden(true); player.vel.set(0, 0, 0); player.speed = 0;
    player.pos.set(BOARD.x, 0, BOARD.z);
    setBoost(true); cut.fade(false);
    hud.toast('THE STARLIGHT WHEEL', game.input.touchMode ? 'DRAG TO LOOK · SUNSET / NIGHT TO WAIT AT THE TOP · SKIP' : 'DRAG TO LOOK · 1 SUNSET · 2 NIGHT · X SKIPS THE RIDE');
  }
  function rideAngle(t) {
    if (t < UP_S) return S.base + PI * ease(t / UP_S);
    if (t < UP_S + TOP_S) return S.base + PI;
    return S.base + PI + PI * ease(Math.min(1, (t - UP_S - TOP_S) / DOWN_S));
  }
  function exitRide(skipped) {
    if (S.phase !== 'ride' && S.phase !== 'done') return false;
    if (skipped) stats.skips++; else stats.exits++;
    if (S.wait) { S.wait = null; env.ffRate = null; env.target = null; }
    S.phase = 'exit';
    cut.fade(true);
    setTimeout(() => {
      // the wheel stops with this gondola at the bottom, the courier steps off and out through the exit gate
      fx.S.angle = S.base + PI * 2; fx.S.held = false; S.phase = null; game.busy = null;
      player.setHidden(false);
      game.places.putOutside(EXIT.x, EXIT.z, PI);
      player.pos.y = 0; player.onGround = true; player.fallFrom = 0;
      cam.yaw = PI + 0.9; cam.pitch = 0.22; cam.snap(player.pos);
      setBoost(false);
      if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); }
      setTimeout(() => cut.fade(false), 60);
      hud.toast(skipped ? 'BACK ON THE PLATFORM' : 'WHAT A VIEW', 'STARLIGHT PIER');
    }, 320);
    return true;
  }
  function wait(which) {
    if (S.phase !== 'ride') return false;
    const h = env.tod, to = which === 'sunset' ? SUNSET : NIGHT;
    if (which === 'sunset' && h >= SUNSET - 0.2 && h < 21) { hud.toast('THE SUN IS ALREADY GOING DOWN', 'ENJOY IT FROM UP HERE'); return true; }
    if (which === 'night' && (h >= NIGHT - 0.2 || h < 4.5)) { hud.toast('IT IS ALREADY NIGHT', 'THE WHOLE COAST IS LIT UP'); return true; }
    env.target = to; env.ffRate = (d) => clamp(d * 0.55, 0.3, 2.4);
    S.wait = which; stats.waits++;
    hud.toast(which === 'sunset' ? 'HOLDING AT THE TOP FOR THE SUNSET' : 'HOLDING AT THE TOP FOR THE NIGHT', 'X: SKIP THE RIDE');
    audio.blip(true);
    return true;
  }
  function rideTick(dt) {
    if (S.phase !== 'ride' && S.phase !== 'done') return;
    if (S.phase === 'ride') {
      // waiting for the sunset / the night: climb to the top and hold there until the clock gets there
      const holding = S.wait && env.target !== null;
      if (S.wait && env.target === null) { hud.toast(S.wait === 'sunset' ? 'SUNSET OVER CORAL BEACH' : 'NIGHT OVER THE BAY', 'THE WHEEL TURNS ON'); S.wait = null; env.ffRate = null; }
      if (holding && S.t >= UP_S) S.t = Math.min(S.t, UP_S + TOP_S * 0.5);
      else S.t += dt;
      if (S.t >= UP_S && S.t < UP_S + TOP_S) S.topT += dt;
      if (S.t >= RIDE_S) { S.t = RIDE_S; S.phase = 'done'; stats.revs++; hud.toast('BACK AT THE BOTTOM', game.input.touchMode ? 'STEP OUT' : 'E / F: STEP OUT'); }
      fx.S.angle = rideAngle(S.t);
    }
  }
  // the camera in the gondola: seated eye height, looking out; drag to look round, it eases back after a while
  const eye = new THREE.Vector3(), tgt = new THREE.Vector3();
  function autoYaw(u) {
    // west along the beach to the old town, round to the causeway and the key at the top, then over the town
    const keys = [[0, -1.45], [0.35, -1.62], [0.55, -1.76], [0.75, -2.15], [1, -1.7]];
    for (let i = 0; i < keys.length - 1; i++) if (u <= keys[i + 1][0]) { const k = (u - keys[i][0]) / (keys[i + 1][0] - keys[i][0]); return lerp(keys[i][1], keys[i + 1][1], ease(k)); }
    return keys[keys.length - 1][1];
  }
  function camUpdate(dt) {
    const p = fx.pivot(S.k);
    eye.set(p.x, p.y - W.hang + 0.12 + 1.32, p.z + W.off);
    const L2 = S.look;
    if (input.dragDX || input.dragDY) { L2.yaw -= input.dragDX * 0.005; L2.pitch = clamp(L2.pitch - input.dragDY * 0.004, -0.9, 0.7); L2.idle = 0; }
    else { L2.idle += dt; if (L2.idle > 5) { L2.yaw = damp(L2.yaw, 0, 0.6, dt); L2.pitch = damp(L2.pitch, 0, 0.6, dt); } }
    const u = S.t / RIDE_S, h = (p.y - W.y + W.R) / (2 * W.R);
    const yaw = autoYaw(u) + L2.yaw, pitch = -0.1 - 0.16 * h + L2.pitch;
    tgt.set(eye.x + Math.sin(yaw) * Math.cos(pitch), eye.y + Math.sin(pitch), eye.z + Math.cos(yaw) * Math.cos(pitch));
    camera.position.copy(eye); camera.lookAt(tgt);
    const fov = damp(camera.fov, 64, 2, dt);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  const api = {
    fx, stats, people, spots, pierCrowd,
    get riding() { return S.phase === 'ride' || S.phase === 'done' || S.phase === 'exit'; },
    get phase() { return S.phase; },
    get waiting() { return S.wait; },
    get on() { return onPier(); },
    get music() { return S.music; },
    get want() { return want; },
    nearUse,
    use() {
      if (S.phase === 'done') return exitRide(false);
      if (S.phase === 'ride') { hud.toast('NOT YET', game.input.touchMode ? 'SKIP TO GET OFF NOW' : 'WAIT FOR THE BOTTOM, OR X TO SKIP THE RIDE'); return true; }
      const u = nearUse();
      if (!u) return false;
      if (u.kind === 'board') return board();
      if (!standOpen(env.tod)) { hud.toast('SUGAR TIDE IS CLOSED', 'OPEN FROM 10:00 TILL HALF PAST MIDNIGHT'); audio.blip(false); return true; }
      player.vel.set(0, 0, 0); player.speed = 0; player.pos.x = CANDY_SPOT.x; player.pos.z = CANDY_SPOT.z; player.yaw = PI / 2;
      stats.food++; game.places.openShop('pier');
      return true;
    },
    // keys while riding (main.js passes them all here while game.busy is BUSY.RIDE)
    key(e) {
      const c = e.code;
      if (c === 'KeyX' || c === 'Escape') { if (S.phase === 'ride' || S.phase === 'done') exitRide(true); return; }
      if (c === 'KeyE' || c === 'KeyF') { api.use(); return; }
      if (c === 'Digit1' || c === 'Numpad1') { wait('sunset'); return; }
      if (c === 'Digit2' || c === 'Numpad2') { wait('night'); return; }
      if (c === 'KeyM' || c === 'KeyP' || c === 'BracketLeft' || c === 'BracketRight') return 'pass';
    },
    hint() {
      if (S.phase === 'done') return [['E / F', 'step out'], ['Drag', 'look around']];
      return [['Drag', 'look around'], ['1', 'wait for sunset (19:30)'], ['2', 'wait for night (22:00)'], ['X', 'skip the ride']];
    },
    touchButtons() { return S.phase === 'done' ? [['KeyE', 'STEP OUT']] : [['Digit1', 'SUNSET'], ['Digit2', 'NIGHT'], ['KeyX', 'SKIP']]; },
    camUpdate,
    get camOn() { return S.phase === 'ride' || S.phase === 'done'; },
    update(dt) {
      fx.S.open = opens(env.tod) && env.weather !== 'storm' ? 1 : 0;
      fx.S.lightsOn = env.tod >= 2 && env.tod < 5.5 ? 0 : 1;
      fx.update(dt, camera, game);
      rideTick(dt);
      const c = camera.position, near = fx.root.visible && Math.hypot(c.x - APIER.cx, c.z - 160) < 260;
      crowdTick(dt, near);
      // the pier's theme: full on the deck, fading out over ~70 m off it; softer up on the wheel
      const f = game.focus(), dx = Math.max(APIER.x0 - f.x, 0, f.x - APIER.x1), dz = Math.max(APIER.z0 - f.z, 0, f.z - APIER.z1);
      const d = Math.hypot(dx, dz), k = game.inside ? 0 : api.riding ? 0.75 : 1 - clamp((d - 6) / 70, 0, 1);
      S.music = damp(S.music, k * k, 3, dt);
    },
    // ---- automated checks
    state: () => {
      const p = fx.pivot(S.k);
      return { phase: S.phase, t: +S.t.toFixed(1), k: S.k, angle: +fx.S.angle.toFixed(3), held: fx.S.held, gondY: +(p.y - W.hang).toFixed(2), x: +player.pos.x.toFixed(2), y: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(2),
        busy: game.busy, hidden: player.hidden, money: game.money, view: { ...VIEW }, wait: S.wait, tod: +env.tod.toFixed(2), crowd: crowd.filter((g) => g.on).length, want, music: +S.music.toFixed(2),
        queue: { line: Q.line.length, want: Q.want, gate: !!Q.gate, riders: qp.filter((g) => g.q.st === 'ride' || g.q.st === 'step').length, staff: staff.on, people: qp.filter((g) => g.on).map((g) => ({ i: g.i, st: g.q.st, k: g.q.k, x: +g.x.toFixed(2), y: +g.y.toFixed(2), z: +g.z.toFixed(2) })) },
        cam: { x: +camera.position.x.toFixed(1), y: +camera.position.y.toFixed(1), z: +camera.position.z.toFixed(1) }, stats: { ...stats } };
    },
    // jump the ride clock (checks: software GL runs at a few frames a second)
    rideTo(t) { if (S.phase === 'ride') { S.t = clamp(t, 0, RIDE_S - 0.01); fx.S.angle = rideAngle(S.t); } return api.state(); },
    settle() {
      want = pierCrowd(env.tod, env.weather, env.w.rain); const list = order(), w = new Set(list.slice(0, want)); for (const g of crowd) setOn(g, w.has(g));
      // the queue fills straight away too (and the riders are gone)
      if (S.phase !== 'board') { for (const g of qp) qOff(g); Q.line = []; Q.gate = null; Q.spawnT = 0; for (let i = 0; i < GATE.n; i++) qTick(0, false); }
      return crowd.filter((g) => g.on).length;
    },
    RIDE_S,
  };
  return api;
}
