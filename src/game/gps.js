// The GPS: a waypoint (a pink pin set on the full-screen map, ui/bigmap.js, or the current objective with J) and
// the route to it (game/nav.js: on the roads when you drive, on the sidewalks on foot, over the water at a boat's
// helm, over the marsh too in an airboat, a straight line in the helicopter).
//   - the route is drawn on the minimap (ui/hud.js reads gps.mini) and on the full map, and on the ground ahead of
//     you as a short line of glowing chevrons (one instanced mesh, the next ~60 m, sliding forwards)
//   - a chip under the objective: the next instruction (TURN LEFT IN 80 M, CONTINUE 300 M, ARRIVING), the distance
//     left and a rough ETA
//   - stray more than ~25 m from the line (40 m on the water) and it works the route out again (at most every 2.5 s);
//     a change of mode (you get in a car, out of a boat) does too
//   - within 12 m of the waypoint: a chime and it clears
//   - an objective waypoint follows the objective as the job moves on
// The waypoint is kept with the save (save.wp); the route is worked out again after a reload.
import * as THREE from 'three';
import { route as findRoute, polyLen, onRoadShare, waterShare, navGrid, navStats } from './nav.js';
import { WL } from '../world/sea.js';
import { spanY } from '../world/causewaySpan.js';
import { palisadeY } from '../world/palisade.js';
import { linkY } from '../world/links.js';
import { BERTHS, RENTAL_SITES, rentalLabel, siteType } from '../vehicles/boatmodels.js';
import { BUSY } from './playerState.js';
import { localText } from '../i18n/i18n.js';

const $ = (id) => document.getElementById(id);
const SPEED = { walk: 7, drive: 17, boat: 13, air: 12, fly: 28 };
const N = 22, GAP = 2.8;
const KM_THRESHOLD = 950;
const metres = (m) => Math.max(10, Math.round(m / 10) * 10);
const kilometres = (m) => (m / 1000).toFixed(1);

function distanceLabel(m) {
  const label = m >= KM_THRESHOLD ? `${kilometres(m)} KM` : `${metres(m)} M`;
  return label;
}

function restoredLabel(label) {
  // Match old generated labels exactly so unrelated saved destinations keep their names.
  for (const b of Object.values(BERTHS)) if (label === `YOUR ${b.id.toUpperCase()} · BERTH`) return b.label;
  for (const s of RENTAL_SITES) if (siteType(s) === 'jetski' && label === `JET SKI RENTAL · ${s.name}`) return rentalLabel(s);
  return label;
}

export function createGps(game, scene) {
  const { L, hud, audio, save } = game;
  const S = { wp: null, r: null, cum: null, mode: null, t: 0, calcT: -99, seg: 0, along: 0, off: 0, left: 0, text: '', sub: '', reroutes: 0, arrived: 0, objT: 0, uiT: 0 };
  const el = { box: $('gps'), i: $('gpsi'), d: $('gpsd'), a: $('gpsa') };

  // ---- the chevrons on the ground ahead: one instanced mesh, additive, fading in and out at the ends
  const sh = new THREE.Shape();
  sh.moveTo(-0.95, 0.5); sh.lineTo(0, -0.45); sh.lineTo(0.95, 0.5); sh.lineTo(0.55, 0.5); sh.lineTo(0, -0.05); sh.lineTo(-0.55, 0.5); sh.closePath();
  const geo = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);      // lies flat, points +z
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const chev = new THREE.InstancedMesh(geo, mat, N);
  chev.frustumCulled = false; chev.renderOrder = 3; chev.visible = false; chev.name = 'gps-chevrons';
  const col = new THREE.Color(), BASE = new THREE.Color('#ff3fd0'), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) chev.setColorAt(i, BASE);
  scene.add(chev);

  const modeNow = () => {
    const v = game.vehicle;
    if (!v) return 'walk';
    if (v.boat) return v.spec && v.spec.kind === 'airboat' ? 'air' : 'boat';
    if (v.kind === 'heli') return 'fly';
    return 'drive';
  };
  // where you are on the map (indoors: the place's street door)
  const here = () => {
    if (game.inside) { const p = game.places.byKey(game.inside.key); const d = p && p.up ? game.places.byKey(p.up) : p; if (d) return { x: d.x, z: d.z, y: 0 }; }
    const f = game.focus(); return { x: f.x, z: f.z, y: f.y || 0 };
  };
  // a point and heading at arc length s along the route's line
  function at(s, out) {
    const p = S.r.pts, c = S.cum;
    let i = 1;
    while (i < p.length - 1 && c[i] < s) i++;
    const a = p[i - 1], b = p[i], L0 = c[i] - c[i - 1] || 1, t = Math.min(1, Math.max(0, (s - c[i - 1]) / L0));
    out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    return out;
  }
  function calc(force) {
    if (!S.wp) return;
    const p = here();
    S.mode = modeNow();
    S.r = findRoute(L, S.mode, p.x, p.z, S.wp.x, S.wp.z);
    const pts = S.r.pts;
    if (pts.length < 2) pts.push([pts[0][0] + 0.01, pts[0][1]]);
    S.cum = [0]; for (let i = 1; i < pts.length; i++) S.cum.push(S.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    S.seg = 1; S.along = 0; S.calcT = performance.now() / 1000; S.uiT = 0;
    if (!force) S.reroutes++;
  }
  function set(x, z, label = 'WAYPOINT', kind = 'pin') {
    S.wp = { x, z, label: String(label).slice(0, 40), kind };
    save.wp = { x: +x.toFixed(1), z: +z.toFixed(1), label: S.wp.label, obj: kind === 'obj' ? 1 : 0 };
    S.objT = 1; calc(true);
    return api.state();
  }
  function clear() { S.wp = null; S.r = null; S.cum = null; save.wp = null; chev.visible = false; if (el.box) el.box.hidden = true; S.text = ''; }
  // the current objective: the story's star, else the nearest open side job's door
  function objective() {
    const st = game.story.starState();
    if (st.target) return { x: st.target[0], z: st.target[1], label: (game.mission && game.mission.title) || 'OBJECTIVE' };
    const J = game.story.J, p = here();
    let best = null, bd = Infinity;
    if (J) for (const q of J.sideOpen()) {
      const d0 = game.places.byKey(q.giver), d = d0 && d0.up ? game.places.byKey(d0.up) : d0;
      if (!d) continue;
      const k = Math.hypot(d.x - p.x, d.z - p.z);
      if (k < bd) { bd = k; best = { x: d.x, z: d.z, label: 'SIDE JOB · ' + q.title }; }
    }
    return best;
  }
  function toObjective() {
    const o = objective();
    if (!o) { hud.toast('NO OBJECTIVE RIGHT NOW', 'OPEN THE MAP (M) AND TAP A SPOT FOR A WAYPOINT'); return null; }
    set(o.x, o.z, o.label, 'obj');
    hud.toast('ROUTE SET', o.label);
    audio.blip(true);
    return api.state();
  }
  function update(dt) {
    if (!S.wp || !game.started) { chev.visible = false; return; }
    S.t += dt;
    // an objective waypoint follows the objective
    if (S.wp.kind === 'obj' && (S.objT -= dt) <= 0) {
      S.objT = 1;
      const st = game.story.starState().target;
      if (st && Math.hypot(st[0] - S.wp.x, st[1] - S.wp.z) > 15) { S.wp.x = st[0]; S.wp.z = st[1]; S.wp.label = (game.mission && game.mission.title) || S.wp.label; save.wp = { x: st[0], z: st[1], label: S.wp.label, obj: 1 }; calc(true); }
    }
    const p = here();
    if (Math.hypot(p.x - S.wp.x, p.z - S.wp.z) < 12) {
      S.arrived++; audio.pickup(); hud.toast('YOU HAVE ARRIVED', S.wp.label); clear(); return;
    }
    if (!S.r || modeNow() !== S.mode) calc(true);
    // where along the line you are (a window round the last segment), and how far off it
    const pts = S.r.pts, c = S.cum;
    let bd = Infinity, bs = S.along, bi = S.seg;
    const i0 = Math.max(1, S.seg - 2), i1 = Math.min(pts.length - 1, S.seg + 12);
    for (let i = i0; i <= i1; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / L2)), qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(p.x - qx, p.z - qz);
      if (d < bd) { bd = d; bi = i; bs = c[i - 1] + Math.sqrt(L2) * t; }
    }
    S.seg = bi; S.along = bs; S.off = bd;
    const lim = S.mode === 'boat' || S.mode === 'air' ? 40 : 25;
    const now = performance.now() / 1000;
    if (S.mode === 'fly' ? now - S.calcT > 1 : bd > lim && now - S.calcT > 2.5 && !game.inside) { calc(S.mode === 'fly'); return; }
    const end = c[c.length - 1], last = pts[pts.length - 1], tailL = S.r.tail ? Math.hypot(S.r.tail[0] - last[0], S.r.tail[1] - last[1]) : 0;
    S.left = Math.max(0, end - bs) + tailL;
    // the next real turn ahead
    let turn = null;
    for (let k = bi; k < pts.length - 1; k++) {
      if (c[k] < bs + 1) continue;
      const a = pts[k - 1], b = pts[k], d = pts[k + 1];
      const a1 = Math.atan2(b[1] - a[1], b[0] - a[0]), a2 = Math.atan2(d[1] - b[1], d[0] - b[0]);
      let da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      if (Math.abs(da) > 0.5) { turn = { d: c[k] - bs, right: da > 0, slight: Math.abs(da) < 0.95 }; break; }
    }
    let text;
    if (S.left < 45) text = 'ARRIVING';
    else if (turn && turn.d < 300) {
      const direction = turn.right ? 'RIGHT' : 'LEFT';
      if (turn.d < 14) text = turn.slight ? `BEAR ${direction} NOW` : `TURN ${direction} NOW`;
      else text = turn.slight ? `BEAR ${direction} IN ${metres(turn.d)} M` : `TURN ${direction} IN ${metres(turn.d)} M`;
    }
    // A direct flight stores its destination in the tail, just like an off-road leg.
    else if (S.mode === 'fly') text = S.left >= KM_THRESHOLD ? `FLY ${kilometres(S.left)} KM` : `FLY ${metres(S.left)} M`;
    else if (S.r.tail && end - bs < 40) text = S.mode === 'drive' ? 'LEAVE THE ROAD · ON FOOT FROM HERE' : 'STRAIGHT ON, OFF THE PATH';
    else {
      const distance = turn ? turn.d : end - bs;
      text = distance >= KM_THRESHOLD ? `CONTINUE ${kilometres(distance)} KM` : `CONTINUE ${metres(distance)} M`;
    }
    S.turn = turn;
    if ((S.uiT -= dt) <= 0 || text !== S.text) {
      S.uiT = 0.3;
      const secs = S.left / SPEED[S.mode];
      const label = secs < 50 ? '<1 MIN' : `${Math.round(secs / 60)} MIN`;
      const sub = `${distanceLabel(S.left)} · ${label}${S.r.ok ? '' : ' · NO ROUTE, AS THE CROW FLIES'}`;
      if (el.box && (text !== S.text || sub !== S.sub)) {
        el.i.replaceChildren(localText(text));
        // Translate the units separately so their patterns cannot consume the whole detail line.
        el.d.replaceChildren(...sub.split(/( · )/).map(localText));
        el.a.textContent = text === 'ARRIVING' ? '◎' : turn && turn.d < 300 ? (turn.right ? '↱' : '↰') : '↑';
        el.box.classList.toggle('obj', S.wp.kind === 'obj');
      }
      S.text = text; S.sub = sub;
      if (el.box && el.box.hidden) el.box.hidden = false;
    }
    chevrons(p);
  }
  // the chevrons: the next ~60 m of the line, sliding forwards
  const _o = { x: 0, z: 0, yaw: 0 };
  function chevrons(p) {
    const show = !game.inside && S.mode !== 'fly' && game.busy !== BUSY.CUT && !game.cine.active && S.r.pts.length > 1;
    chev.visible = show;
    if (!show) return;
    const end = S.cum[S.cum.length - 1], ph = (S.t * 5) % GAP, water = S.mode === 'boat' || S.mode === 'air';
    const fy = p.y, s0 = S.along + 3 - ph;
    let n = 0;
    for (let k = 0; k < N; k++) {
      const s = s0 + k * GAP + GAP;
      if (s > end - 0.5) break;
      at(s, _o);
      // (looking up to the arched span and Palisade switchbacks too, so the arrows climb them ahead of you)
      const y = water ? WL + 0.12 : L.surf.at(_o.x, _o.z, Math.max(fy + 1.6, spanY(_o.x, _o.z) + 0.5, palisadeY(_o.x, _o.z) + 0.5, (linkY(_o.x, _o.z) || 0) + 0.5)) + 0.07;
      const a = Math.min(1, (s - S.along - 2) / 5) * Math.min(1, (S.along + 62 - s) / 14) * Math.min(1, (end - s) / 4);
      if (a <= 0.01) continue;
      Q.setFromAxisAngle(UP, _o.yaw);
      V.set(_o.x, y, _o.z);
      SC.setScalar(water ? 1.6 : 1.35);
      M4.compose(V, Q, SC);
      chev.setMatrixAt(n, M4);
      col.copy(BASE).multiplyScalar(a * 0.85);
      chev.setColorAt(n, col);
      n++;
    }
    chev.count = n;
    chev.instanceMatrix.needsUpdate = true;
    if (chev.instanceColor) chev.instanceColor.needsUpdate = true;
  }

  const api = {
    S, set, clear, toObjective, objective, update, calc: () => { calc(true); return api.state(); }, modeNow, here,
    get wp() { return S.wp; },
    get route() { return S.r; },
    // what the minimap draws
    get mini() { return S.wp && S.r ? S : null; },
    // a waypoint from the save (after CONTINUE)
    restore() {
      const w = save.wp;
      if (w && Number.isFinite(w.x) && Number.isFinite(w.z)) set(w.x, w.z, restoredLabel(w.label) || 'WAYPOINT', w.obj ? 'obj' : 'pin');
    },
    state() {
      const r = S.r;
      return { wp: S.wp && { ...S.wp }, mode: S.mode, ok: r ? r.ok : null, why: r && r.why || null, len: r ? Math.round(r.len) : null, pts: r ? r.pts.length : 0, tail: r ? r.tail : null,
        text: S.text, sub: S.sub, left: Math.round(S.left), off: +S.off.toFixed(1), reroutes: S.reroutes, arrived: S.arrived, chevrons: chev.visible ? chev.count : 0, ms: r ? r.ms : null };
    },
    polyLen,
    // automated checks: a route between two points without touching the waypoint
    test(mode, sx, sz, ex, ez) {
      const r = findRoute(L, mode, sx, sz, ex, ez), sl = Math.hypot(ex - sx, ez - sz);
      return { ok: r.ok, why: r.why || null, len: Math.round(r.len), straight: Math.round(sl), ratio: +(r.len / Math.max(1, sl)).toFixed(2), pts: r.pts.length, tail: !!r.tail, ms: r.ms,
        road: +onRoadShare(r.pts).toFixed(2), wet: mode === 'boat' || mode === 'air' ? +waterShare(r.pts, mode === 'air').toFixed(3) : null, line: r.pts.map((q) => [Math.round(q[0]), Math.round(q[1])]) };
    },
    navStats,
    // Explicit diagnostics only. Unlike navStats(), this builds any missing grids.
    gridMs: () => Object.fromEntries(['drive', 'walk', 'boat', 'air'].map((k) => [k, navGrid(L, k).ms])),
  };
  return api;
}
