// The Lantern Causeway in the world (T-036): its meshes, Lantern Key, the drawbridges that lift for boats, and the
// far silhouette. The road itself (where it runs, its height, who may stand where) is world/links.js.
//   - one culled district (world/districts.js `more`): detail dissolves into the one-call horizon silhouette
//     over the last 40 m before the cutoff, its lamps lit at night in the silhouette's window colour
//   - detail: three chunks along it (east, middle, west), each a solid and a neon mesh, frustum culled; the four
//     bascule leaves; one glow set
//   - the bascules (Driftwood, and a temporary one where the Lagoon Drawbridge will be): a boat lined up with a gap and
//     heading for it, or sounding its horn within 90 m, asks for the bridge. Drivers can call from either approach
//     when the channel is clear. Traffic stops at the stop lines
//     (actors/traffic.js reads links.js bridgeStop), the barriers hold everyone back (links.js clampLink), the leaves
//     lift once the deck between the barriers is clear, stay up while a boat is near, and come down five seconds after
//     the last one has gone.
// Models: A8's world/lanternModels.js (world/lanternStubs.js is the plain stand-in with the same interface, kept for tests/lanternmodels.py).
import * as THREE from 'three';
import { box, merge, nightU, glareU, VIEW } from '../core/util.js';
import { hdr } from '../core/quality.js';
import { createGlow } from './glow.js';
import { footprint, onLand } from './layout.js';
import { wetDeckMaterial } from './wetDeck.js';
import { LANTERN, LANTERN_KEY, LANTERN_LADDERS, LANTERN_LANDFALLS, LINKS, BASCULE_MAX_LIFT, BASCULE_STUNT_MIN, BASCULE_RAMP_MAX, pointAt, profileY, linkHit, linkDist, linkWet, bridgeStop } from './links.js';
import { TIDEWELL } from './tidewell.js';
import { createKeeperLog } from '../ui/keeperLog.js';
import * as LM from './lanternModels.js';
import * as LMD from './lanternModelsDressing.js';

const LIFT_T = 6, WARN_T = 2.5, HOLD_T = 5, HORN_T = 8, BOAT_RANGE = 70;
const GATE_T = 1.1, GATE_UP = 1.40;      // barrier arm lowering/raising time (s) and upright angle (~80 deg)
const CALL_RANGE = 40;
// End at the old approach cutoff so the dissolve never brings the whole detail group into a far view.
const SIL_IN = 260, SIL_OUT = 300;

// Model swap point: metres, deck-level origin at the lectern base, reader on -Z.
function keeperLecternModel() {
  return { solid: merge([
    box(0.24, 0.95, 0.24, 0, 0.475, 0, '#704532'),
    box(0.82, 0.10, 0.55, 0, 0.95, 0, '#9e6646', -0.28),
    box(0.59, 0.055, 0.38, 0, 1.025, 0, '#f4dfae', -0.28),
  ]), anchors: { read: [0, 0, -0.85] } };
}

// Complementary 4x4 masks keep the depth buffer opaque against the sea. Fade both ways so even the
// parts of the towers that stick out of their horizon boxes disappear gradually.
function dissolve(mat, fade, far) {
  const compile = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, renderer) => {
    compile.call(mat, sh, renderer);
    sh.uniforms.uLanternFade = fade;
    sh.fragmentShader = 'uniform float uLanternFade;\n' + sh.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `
      float lanternBayer(vec2 p) { p = floor(p); return fract(dot(p, vec2(0.5, p.y * 0.75))); }
      void main() {
        float threshold = lanternBayer(gl_FragCoord.xy) + 0.25 * lanternBayer(gl_FragCoord.xy * 0.5) + 0.03125;
        if (threshold ${far ? '>=' : '<'} uLanternFade) discard;`);
  };
}

// The deck extends beyond the island lamp maps. Bake the same radial falloff at 1 m per texel,
// with one channel for the common amber colour. Fill between posts, across special spans and onto pull-outs.
function deckLights(C, materials, extraPools = []) {
  const pools = [], radius = 16, strength = 0.7;
  const { x0, x1, z0, z1 } = C.box, w = x1 - x0, h = z1 - z0;
  const data = new Uint8Array(w * h);
  const stamp = (wx, wz, r, str) => {
    const cx = wx - x0, cz = wz - z0;
    pools.push([wx, wz, r, str]);
    for (let z = Math.floor(cz - r); z < cz + r; z++) {
      if (z < 0 || z >= h) continue;
      for (let x = Math.floor(cx - r); x < cx + r; x++) {
        if (x < 0 || x >= w) continue;
        const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz) / r;
        if (d >= 1) continue;
        const k = d < 0.45 ? 1 - 0.58 * d / 0.45 : 0.42 * (1 - d) / 0.55;
        const i = z * w + x;
        data[i] = Math.min(255, data[i] + Math.round(255 * str * k));
      }
    }
  };
  for (let s = 12; s < C.len + 10; s += 20) {
    const p = pointAt(C, s);
    stamp(p.x, p.z, radius, strength);
  }
  for (const [wx, wz, r, str] of extraPools) stamp(wx, wz, r, str);
  const tex = new THREE.DataTexture(data, w, h, THREE.RedFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  for (const mat of materials) {
    const wet = mat.onBeforeCompile;
    mat.onBeforeCompile = sh => {
      wet(sh);
      Object.assign(sh.uniforms, { uPools: { value: tex }, uNight: nightU, uGlare: glareU });
      sh.fragmentShader = 'uniform sampler2D uPools; uniform float uNight, uGlare;\n' + sh.fragmentShader
        .replace('#include <opaque_fragment>', `
          if (uNight > 0.001 && (vec4(normal, 0.0) * viewMatrix).y > 0.85) {
            vec2 uvPool = (vWD.xz - vec2(${x0}.0, ${z0}.0)) / vec2(${w}.0, ${h}.0);
            float light = texture2D(uPools, uvPool).r * uNight * (1.0 - 0.85 * uGlare);
            outgoingLight += diffuseColor.rgb * vec3(1.0, 0.78, 0.51) * light * 1.7;
          }
          #include <opaque_fragment>`);
    };
  }
  return pools;
}

// Keep raised bascule leaves readable at dusk and night (I-006 #7): retro-reflective boost on
// high-chroma hazard chevrons/edge bands plus a gentle fill on the structural steelwork (+0 calls).
function leafNightGlow(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, renderer) => {
    prev.call(mat, sh, renderer);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      if (uNight > 0.001) {
        float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        float lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
        float reflectK = smoothstep(0.28, 0.52, hi - lo);
        outgoingLight += diffuseColor.rgb * (0.14 + 0.92 * reflectK) * uNight;
      }
      #include <opaque_fragment>`);
  };
}

export function buildLantern(scene, L) {
  let game = null;                       // (attach() hands it over once the boats and the cars exist)
  const group = new THREE.Group(); group.name = 'lantern';
  scene.add(group);
  const C = LANTERN, stats = { pieces: 0, tris: 0, lamps: 0 };
  const chunkOf = (s) => (s < C.bascules[0].s ? 0 : s < C.bascules[1].s ? 1 : 2);
  const chunks = [0, 1, 2].map(() => ({ S: [], N: [] }));
  const glows = [], signFaces = [], extraPools = [];
  // place a piece's geometry (local frame) at (x, y, z) turned by yaw, in chunk k
  const place = (piece, x, y, z, yaw, k) => {
    stats.pieces++;
    for (const [g, list] of [[piece.solid, chunks[k].S], [piece.neon, chunks[k].N]]) {
      if (!g) continue;
      if (yaw) g.rotateY(yaw);
      g.translate(x, y, z); list.push(g);
    }
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    for (const gw of piece.glows || []) glows.push([x + gw[0] * c + gw[2] * sn, y + gw[1], z - gw[0] * sn + gw[2] * c, gw[3], gw[4], gw[5] || 0]);
    for (const sf of piece.signs || []) signFaces.push({ ...sf, wx: x, wy: y, wz: z, wyaw: yaw });
    for (const cl of piece.colliders || []) {
      const pts = [[cl.x0, cl.z0], [cl.x1, cl.z0], [cl.x1, cl.z1], [cl.x0, cl.z1]].map(([lx, lz]) => [x + lx * c + lz * sn, z - lx * sn + lz * c]);
      L.solids.push({ x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), z0: Math.min(...pts.map((p) => p[1])), z1: Math.max(...pts.map((p) => p[1])), h: y + cl.h, lantern: true });
    }
    return piece;
  };
  const yawOf = (p) => Math.atan2(p.ux, p.uz);

  // ---- the deck: plain runs between the special spans, split at the bends
  const [east, west] = TIDEWELL.stations.joins;
  const spans = [...C.arches.map((a) => [a.s0, a.s1]), ...C.bascules.map((b) => [b.s0, b.s1])];
  const cuts = [...spans, [east, west]].sort((a, b) => a[0] - b[0]);
  const runs = [];
  const { cove, park } = LANTERN_LANDFALLS;
  let s0 = cove.s;
  for (const [a, b] of cuts) { runs.push([s0, a]); s0 = b; }
  runs.push([s0, park.s]);
  for (const [a, b] of runs) for (const g of C.segs) {
    const lo = Math.max(a, g.s0), hi = Math.min(b, g.s0 + g.len);
    if (hi - lo < 0.5) continue;
    const m = (lo + hi) / 2, p = pointAt(C, m);
    const piece = LM.deckSegment(1, hi - lo);
    const half = (hi - lo) / 2;
    // The two strips meet on the angle bisector. A cap would put its walk
    // across the lane and leave two surfaces at road height.
    const mitre = other => other ?
      (g.ux * other.uz - g.uz * other.ux) / (1 + g.ux * other.ux + g.uz * other.uz) : 0;
    const start = mitre(lo === g.s0 && lo > a ? C.segs[g.i - 1] : null);
    const end = mitre(hi === g.s0 + g.len && hi < b ? C.segs[g.i + 1] : null);
    for (const geo of [piece.solid, piece.neon]) {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i);
        if (Math.abs(z + half) < 0.0001) pos.setZ(i, -half + pos.getX(i) * start);
        if (Math.abs(z - half) < 0.0001) pos.setZ(i, half + pos.getX(i) * end);
      }
      if (start || end) geo.computeVertexNormals();
    }
    place(piece, p.x, 0, p.z, yawOf(p), chunkOf(m));
  }
  // ---- the arch
  for (const a of C.arches) {
    const p = pointAt(C, a.s), len = a.s1 - a.s0;
    place(LM.archSpan(1, len, (z) => profileY(C, a.s + z), a.open), p.x, 0, p.z, yawOf(p), chunkOf(a.s));
  }
  // ---- the bascules: fixed parts in the chunk, a mesh per leaf that turns about its heel, and instanced animated
  // barrier arms (lower on warning, break/swing away when a player vehicle drives through them)
  const leafMat = wetDeckMaterial('lantern-leaf', null);
  const beacon = '#ff283c', red = new THREE.Color(beacon), green = new THREE.Color('#38f288');
  const [rr, rg, rb] = red.toArray().map(Math.fround);
  let barSolidGeo = null, barNeonGeo = null;
  const barrierArms = [];
  for (const b of C.bascules) {
    // (at a bend the two runs' headings average: the leaves line up with both within half a metre)
    const pa = pointAt(C, b.s0), pb = pointAt(C, b.s1), yaw = Math.atan2(pa.ux + pb.ux, pa.uz + pb.uz);
    const k = chunkOf(b.s0 - 1);
    const firstVertex = chunks[k].N.reduce((n, g) => n + g.attributes.position.count, 0);
    const firstGlow = glows.length;
    const piece = place(LM.bascule(1, b.gap, { staticBarriers: false }), b.x, 0, b.z, yaw, k);
    // Keep the red mast lenses and tower beacons in their batches. Below 3 m the red lights are marine
    // markers and must keep their channel colours. merge() preserves the order of the piece's vertices.
    const signal = b.signal = { chunk: chunks[k], vertices: [], halos: [], green: false };
    const { position, color } = piece.neon.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) > 3 && color.getX(i) === rr && color.getY(i) === rg && color.getZ(i) === rb)
        signal.vertices.push(firstVertex + i);
    }
    piece.glows.forEach((gw, i) => { if (gw[1] > 3 && gw[3] === beacon) signal.halos.push(firstGlow + i); });
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    b.leaves = piece.leaves.map((lf) => {
      const pivot = new THREE.Group(), [px, py, pz] = lf.pivot;
      pivot.position.set(b.x + px * c + pz * sn, py, b.z - px * sn + pz * c); pivot.rotation.order = 'YXZ'; pivot.rotation.y = yaw;
      const mesh = new THREE.Mesh(lf.solid, leafMat); pivot.add(mesh); group.add(pivot);
      stats.tris += lf.solid.attributes.position.count / 3;
      return { pivot, dir: lf.dir };
    });
    b.gate = 0;
    b.barriers = (piece.barriers || []).map((br) => {
      if (!barSolidGeo && br.side > 0) { barSolidGeo = br.solid; barNeonGeo = br.neon; }
      else { br.solid.dispose(); br.neon.dispose(); }
      const [px, py, pz] = br.pivot;
      const arm = {
        idx: barrierArms.length,
        wx: b.x + px * c + pz * sn, wy: py, wz: b.z - px * sn + pz * c,
        baseYaw: yaw + (br.side < 0 ? Math.PI : 0),
        side: br.side, end: br.end, gateS: br.end < 0 ? b.gates[0] : b.gates[1],
        broken: false, breakT: 0, swing: 0, swingDir: 1, droop: 0,
      };
      barrierArms.push(arm);
      return arm;
    });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = pointAt(C, b.s + sz * (b.gap / 2 + 2));
      footprint('bascule tower', p.x - p.uz * sx * (C.hw + 1.7), p.z + p.ux * sx * (C.hw + 1.7), 1.3);
    }
  }
  // Amber handholds stay visible from sea level at night. Merge into the existing
  // solid and neon batches, with short landing platforms over the Key's rocky lip.
  for (const l of LANTERN_LADDERS) {
    const top = l.y + l.rail, solid = [], neon = [];
    if (!l.rail) solid.push(box(1.6, 0.22, 4.6, 0, -0.1, -2.4, '#b58a65'));
    for (const x of [-0.47, 0.47]) {
      solid.push(box(0.09, top + 2.5, 0.09, x, top / 2 - 0.55, 0, '#ffb63e'));
      neon.push(box(0.11, 0.58, 0.11, x, top + 0.45, 0, '#ffcf55'));
      solid.push(box(0.09, 0.1, 0.65, x, top, -0.28, '#ffb63e'));
    }
    for (let y = top - 0.15; y > -1.8; y -= 0.34)
      solid.push(box(0.9, 0.07, 0.13, 0, y, 0, '#ffe1a2'));
    place({ solid: merge(solid), neon: merge(neon) }, l.x, 0, l.z, Math.atan2(l.nx, l.nz), chunkOf(l.s ?? 0));
  }
  // ---- the Sawgrass East Gate
  for (const sp of C.spans.filter((q) => q.kind === 'gate')) {
    const p = pointAt(C, sp.s);
    // The booth is on the park side of the bend. Align its spur to the
    // outgoing walkway so its platform stays outside the mitred deck.
    const approach = pointAt(C, sp.s + 1);
    place(LM.eastGate(1), p.x, 0, p.z, yawOf(approach), chunkOf(sp.s));
    for (const sx of [-1, 1]) footprint('east gate pylon',
      p.x - approach.uz * sx * (C.hw + 0.9), p.z + approach.ux * sx * (C.hw + 0.9), 0.5);
  }
  // ---- lamps: every 40 m, alternating sides, not on the arch, a bascule's gap or a bend
  {
    let side = 1;
    for (let s = 12; s < C.len - 8; s += 40) {
      if (spans.some(([a, b]) => s > a - 8 && s < b + 8) || C.vs.some((v) => Math.abs(v - s) < 12)) continue;
      // Count removed posts so every surviving lamp stays on its original side.
      if (s > east && s < west) { side = -side; continue; }
      const p = pointAt(C, s), lx = p.x - p.uz * side * (C.hw + 0.2), lz = p.z + p.ux * side * (C.hw + 0.2);
      // the lamp's arm (+X) points across the deck, at the road
      place(LM.lampPost(1), lx, 0, lz, Math.atan2(side * p.ux, side * p.uz), chunkOf(s));
      footprint('lantern lamp', lx, lz, 0.13);
      stats.lamps++; side = -side;
    }
  }
  // ---- A11 dressing along the 1 km from Lantern Arch to Lagoon Bascule (clear of Tidewell's landing)
  // Pull-out bays cantilevered outside the parapet: Bait & Brew kiosk, Driftwood Fishing Bay, Bayview Tackle.
  const pullouts = [
    { s: 472, side:  1, kind: 'kiosk',   seed: 1, title: 'ARCHWAY BAIT & BREW',     sub: 'COLD DRINKS · FRESH TACKLE' },
    { s: 732, side: -1, kind: 'fishing', seed: 2, title: 'DRIFTWOOD FISHING BAY',   sub: 'CAST LINES · NO WAKE ZONE' },
    { s: 862, side:  1, kind: 'kiosk',   seed: 2, title: 'BAYVIEW TACKLE & COFFEE', sub: 'OPEN LATE · SUNSET OVERLOOK' },
  ];
  for (const po of pullouts) {
    const p = pointAt(C, po.s), edge = C.hw + 0.54;
    const bx = p.x - p.uz * po.side * edge, bz = p.z + p.ux * po.side * edge;
    const yaw = Math.atan2(po.side * p.ux, po.side * p.uz);
    const piece = po.kind === 'fishing'
      ? LMD.fishingPullout(po.seed, { title: po.title, sub: po.sub })
      : LMD.kioskPullout(po.seed, { title: po.title, sub: po.sub });
    place(piece, bx, 0, bz, yaw, chunkOf(po.s));
    const px = p.x - p.uz * po.side * (edge + 3.1), pz = p.z + p.ux * po.side * (edge + 3.1);
    extraPools.push([px, pz, 14, 0.78]);
    footprint('causeway pullout', px, pz, 2.2);
  }
  // Lit cantilevered English destination signs + backlit mile markers (all clear of lamps, ladders, and Tidewell).
  const roadSigns = [
    { s: 426,  side:  1, accent: '#18f0ff', west: ['DRIFTWOOD BASCULE 220 M', 'TIDEWELL KEY 580 M'],     east: ['LANTERN ARCH AHEAD', 'LANTERN KEY DINER'] },
    { s: 588,  side: -1, accent: '#ffe152', west: ['DRIFTWOOD BASCULE', 'HORN [B] TO CALL BRIDGE'],      east: ['LANTERN ARCH 300 M', 'PALISADE HEIGHTS'] },
    { s: 706,  side:  1, accent: '#18f0ff', west: ['TIDEWELL KEY 300 M', 'SAWGRASS KEY 770 M'],          east: ['DRIFTWOOD BASCULE', 'HORN [B] TO CALL BRIDGE'] },
    { s: 958,  side: -1, accent: '#1ec4b8', west: ['TIDEWELL KEY AHEAD', 'HARBOUR & MARKET'],            east: ['DRIFTWOOD BASCULE 310 M', 'LANTERN KEY 770 M'] },
    { s: 1300, side:  1, accent: '#8dff5a', west: ['LAGOON BASCULE AHEAD', 'SAWGRASS KEY PARK'],         east: ['TIDEWELL KEY AHEAD', 'LANTERN CAUSEWAY'] },
  ];
  roadSigns.forEach((sd, i) => {
    const p = pointAt(C, sd.s), sx = p.x - p.uz * sd.side * (C.hw + 0.36), sz = p.z + p.ux * sd.side * (C.hw + 0.36);
    const yaw = Math.atan2(sd.side * p.ux, sd.side * p.uz);
    // side = +1 aligns local +Z westward (front -Z faces westbound); side = -1 rotates by PI.
    const piece = LMD.causewaySign(i + 1, {
      accent: sd.accent,
      frontTitle: sd.side > 0 ? sd.west[0] : sd.east[0],
      frontSub:   sd.side > 0 ? sd.west[1] : sd.east[1],
      backTitle:  sd.side > 0 ? sd.east[0] : sd.west[0],
      backSub:    sd.side > 0 ? sd.east[1] : sd.west[1],
    });
    place(piece, sx, 0, sz, yaw, chunkOf(sd.s));
    footprint('causeway sign', sx, sz, 0.16);
  });
  const mileMarkers = [
    { s: 516, side: -1, title: 'MILE 1 · CAUSEWAY', sub: 'KEY 0.3 KM · SAWGRASS 1.0 KM' },
    { s: 758, side:  1, title: 'MILE 2 · CAUSEWAY', sub: 'TIDEWELL 0.2 KM · KEY 0.6 KM' },
    { s: 912, side: -1, title: 'MILE 3 · CAUSEWAY', sub: 'TIDEWELL 0.1 KM · PARK 0.6 KM' },
  ];
  mileMarkers.forEach((mk, i) => {
    const p = pointAt(C, mk.s), mx = p.x - p.uz * mk.side * (C.hw + 0.36), mz = p.z + p.ux * mk.side * (C.hw + 0.36);
    place(LMD.mileMarker(i + 1, mk), mx, 0, mz, Math.atan2(mk.side * p.ux, mk.side * p.uz), chunkOf(mk.s));
    footprint('causeway marker', mx, mz, 0.15);
  });
  // Coastal channel & hazard marker buoys flanking the arch, bascule fairways and open spans.
  const archS = C.arches[0].s, driftS = C.bascules[0].s, lagoonS = C.bascules[1].s;
  const buoys = [
    // Lantern Arch navigable channel gate (48 m wide fairway)
    [archS - 24,  38, 'green'], [archS + 24,  38, 'red'],
    [archS - 24, -38, 'green'], [archS + 24, -38, 'red'],
    // East open span (Arch -> Driftwood)
    [435, -28, 'amber'], [480, -28, 'red'], [515,  28, 'green'], [565, -28, 'amber'], [575,  28, 'red'],
    // Driftwood Bascule fairway (44 m wide clear lane for Marigold & boats)
    [driftS - 22,  36, 'green'], [driftS + 22,  36, 'red'],
    [driftS - 22, -36, 'green'], [driftS + 22, -36, 'red'],
    [driftS - 22, -72, 'green'], [driftS + 22, -72, 'red'],
    // West open span (Driftwood -> Tidewell east shore)
    [710,  28, 'green'], [760,  28, 'amber'], [835, -28, 'red'], [915, -28, 'green'], [925,  28, 'amber'], [965, -28, 'amber'],
    // Lagoon Bascule channel gate (clear of Tidewell's landing and the Lagoon approach bend)
    [lagoonS - 22,  38, 'green'], [lagoonS + 22,  38, 'red'],
    [lagoonS - 22, -46, 'green'], [lagoonS + 28, -56, 'red'],
  ];
  buoys.forEach(([s, lat, kind], i) => {
    const p = pointAt(C, s), bx = p.x - p.uz * lat, bz = p.z + p.ux * lat;
    place(LMD.markerBuoy(i + 1, kind), bx, TIDEWELL.waterY, bz, yawOf(p), chunkOf(s));
  });

  // ---- Lantern Key: the islet, the diner, the lookout
  let logSpot, isletGround;
  {
    const K = LANTERN_KEY;
    const islet = LM.isletGround(1, K.rx, K.rz, { separateGround: true });
    isletGround = islet.ground.translate(K.x, 0, K.z);
    place(islet, K.x, 0, K.z, 0, 0);
    place(LM.tollPlazaDiner(1), K.diner.x, 0, K.diner.z, K.diner.yaw, 0);
    const { x, z, yaw } = K.lookout, lookout = LM.lookout(1);
    place(lookout, x, 0, z, yaw, 0);
    // The west rail already has a plaque; the matching east bay has space to stand at the book.
    const c = Math.cos(yaw), s = Math.sin(yaw), deckY = lookout.anchors.deckY;
    const lectern = keeperLecternModel(), px = x + 1.75 * c + 2.15 * s, pz = z - 1.75 * s + 2.15 * c;
    place(lectern, px, deckY, pz, yaw, 0);
    const [rx, ry, rz] = lectern.anchors.read;
    logSpot = { x: px + rx * c + rz * s, y: deckY + ry, z: pz - rx * s + rz * c };
  }

  // ---- the meshes
  const solidMat = wetDeckMaterial('lantern', null);   // wet in the rain like the streets (world/wetDeck.js)
  const groundMat = wetDeckMaterial('lantern-ground', null);
  Object.assign(groundMat, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const poolLamps = deckLights(C, [solidMat, groundMat, leafMat], extraPools);
  group.add(new THREE.Mesh(isletGround, groundMat));
  stats.tris += isletGround.attributes.position.count / 3;
  leafNightGlow(leafMat);
  const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const ch of chunks) {
    for (const [list, mat] of [[ch.S, solidMat], [ch.N, neonMat]]) {
      if (!list.length) continue;
      const g = merge(list); g.computeBoundingSphere();
      if (list === ch.N) ch.colors = g.attributes.color;
      list.length = 0;
      stats.tris += g.attributes.position.count / 3;
      group.add(new THREE.Mesh(g, mat));
    }
  }
  const signBatch = LMD.causewaySignMesh(signFaces);
  if (signBatch) {
    stats.tris += signBatch.mesh.geometry.attributes.position.count / 3;
    group.add(signBatch.mesh);
  }
  let barsDirty = false;
  let barSolidMesh = null, barNeonMesh = null;
  const _bm = new THREE.Matrix4(), _bp = new THREE.Vector3(), _bq = new THREE.Quaternion(), _be = new THREE.Euler(0, 0, 0, 'YXZ'), _bs = new THREE.Vector3(1, 1, 1);
  const setBarMatrix = (arm, gate) => {
    if (!barSolidMesh) return;
    const ry = arm.broken ? arm.baseYaw + arm.swingDir * arm.swing : arm.baseYaw;
    const rz = arm.broken ? arm.droop : -(1 - gate) * GATE_UP;
    if (arm.ry === ry && arm.rz === rz) return;
    _be.set(0, ry, rz); _bq.setFromEuler(_be);
    arm.ry = ry; arm.rz = rz;
    barsDirty = true;
    _bm.compose(_bp.set(arm.wx, arm.wy, arm.wz), _bq, _bs);
    barSolidMesh.setMatrixAt(arm.idx, _bm);
    barNeonMesh.setMatrixAt(arm.idx, _bm);
  };
  if (barSolidGeo && barrierArms.length) {
    barSolidMesh = new THREE.InstancedMesh(barSolidGeo, solidMat, barrierArms.length);
    barNeonMesh = new THREE.InstancedMesh(barNeonGeo, neonMat, barrierArms.length);
    barSolidMesh.frustumCulled = barNeonMesh.frustumCulled = false;
    for (const arm of barrierArms) setBarMatrix(arm, 0);
    barSolidMesh.instanceMatrix.needsUpdate = barNeonMesh.instanceMatrix.needsUpdate = true;
    barsDirty = false;
    group.add(barSolidMesh, barNeonMesh);
    stats.tris += (barSolidGeo.attributes.position.count + barNeonGeo.attributes.position.count) / 3 * barrierArms.length;
  }
  stats.tris = Math.round(stats.tris);
  const glow = createGlow(group, glows.length + 4);
  for (const gw of glows) glow.add(gw[0], gw[1], gw[2], gw[3], gw[4], gw[5]);
  glow.commit();
  const silFade = { value: 0 };
  let transition;
  const dissolveMats = [solidMat, groundMat, leafMat, neonMat, glow.points.material];
  if (signBatch) dissolveMats.push(signBatch.material);
  for (const mat of dissolveMats) dissolve(mat, silFade, false);

  function updateSignal(b, angle) {
    const s = b.signal, go = angle >= BASCULE_STUNT_MIN && angle <= BASCULE_RAMP_MAX;
    if (go === s.green) return;
    s.green = go;
    const c = go ? green : red, colors = s.chunk.colors, halos = glow.points.geometry.attributes.aColor;
    for (const i of s.vertices) colors.setXYZ(i, c.r, c.g, c.b);
    for (const i of s.halos) halos.setXYZ(i, c.r, c.g, c.b);
    colors.needsUpdate = halos.needsUpdate = true;
  }

  // ---- the far silhouette: [x0, x1, z0, z1, h, hex, win, y0] boxes every 10 m along the deck over the water, the
  // bascules' towers, the islet and the diner, and a small lit box on each lamp (night windows: a string of lights)
  const silBoxes = [];
  for (let s = 5; s < C.len; s += 10) {
    if (s < cove.s || s > park.s || !linkWet(C, s)) continue;
    const p = pointAt(C, s), y = profileY(C, s), h = 5.4;
    silBoxes.push([p.x - h, p.x + h, p.z - h, p.z + h, 1.4, '#cfc4b6', 0, y - 1.2]);
  }
  for (const b of C.bascules) for (const sz of [-1, 1]) { const p = pointAt(C, b.s + sz * (b.gap / 2 + 2)); silBoxes.push([p.x - 9, p.x + 9, p.z - 1.5, p.z + 1.5, 14, '#efe6da', 0, 0]); }
  for (let s = 12; s < C.len - 8; s += 40) {
    if (s > east && s < west) continue;
    const p = pointAt(C, s); silBoxes.push([p.x - 0.5, p.x + 0.5, p.z - 0.5, p.z + 0.5, 0.8, '#fff2c0', 1, 6]);
  }
  { const K = LANTERN_KEY; silBoxes.push([K.x - K.rx * 0.8, K.x + K.rx * 0.8, K.z - K.rz * 0.8, K.z + K.rz * 0.8, 0.6, '#c9b48a', 0, -0.5], [K.diner.x - 4, K.diner.x + 4, K.diner.z - 6, K.diner.z + 6, 4.6, '#f3e1c7', 1, 0]); }

  // ---- the drawbridges
  let toastT = 0;
  // a boat lined up with the gap and coming at the deck (or already waiting by it) wants the bridge; one sailing past
  // along the causeway does not
  const boatNear = (b, r) => {
    const B = game && game.boats;
    if (!B) return null;
    const nx = -b.uz, nz = b.ux;
    let found = null;
    for (const bt of B.boats) {
      if (bt.off || bt.down) continue;
      const dx = bt.x - b.x, dz = bt.z - b.z, along = dx * b.ux + dz * b.uz, across = dx * nx + dz * nz;
      if (Math.abs(along) > b.gap / 2 + 10 || Math.abs(across) > r) continue;
      const toward = -(bt.vx * nx + bt.vz * nz) * Math.sign(across || 1);
      if (Math.abs(across) >= 30 && toward <= 0.6) continue;
      if (bt.type === 'marigold') {
        if (b.state === 'closed' && playerOnDeck(b)) continue;
        return bt;
      }
      found ||= bt;
    }
    return found;
  };
  const betweenGates = (b, x, z, margin = 2) => {
    const h = linkHit(C, x, z, 2);
    return h && h.s > b.gates[0] - margin && h.s < b.gates[1] + margin;
  };
  const playerOnDeck = (b) => {
    const v = game.vehicle, p = game.player.pos;
    // Swimmers and craft can be inside the horizontal buffer, below the deck.
    if (v) return !v.boat && !v.sink && v.y > -0.3 && v.y < 5 && betweenGates(b, v.x, v.z);
    return p.y > -0.3 && betweenGates(b, p.x, p.z);
  };
  // All lift requests wait here for the deck between the barriers to clear.
  const clearOf = (b) => {
    if (game) {
      // A swimmer beside a pier is within the traffic buffer but below the deck.
      if (!game.vehicle && playerOnDeck(b)) return false;
      // The tank is stored separately from the car pool, even when parked.
      const tank = game.vehicles.tank;
      if (tank && !tank.off && !tank.sink && tank.y > -0.3 && betweenGates(b, tank.x, tank.z)) return false;
      for (const c of game.vehicles.cars) {
        if (c.off || c.sink) continue;
        // A driver can pull right up to the gate, still six metres short of the hinge.
        // Keep the normal buffer for traffic and long vehicles.
        const atGate = b.driverCall && c === game.vehicle && c.len / 2 < b.s0 - b.gates[0];
        if (betweenGates(b, c.x, c.z, atGate ? 0 : 2)) return false;
      }
    }
    return true;
  };
  const near = (b, r) => { if (!game) return false; const f = game.focus(); return Math.hypot(f.x - b.x, f.z - b.z) < r; };
  function waitingHorn(b) {
    if (b.liftCause !== 'marigold' || b.taps === 2 || b.state === 'closed' || b.state === 'closing' || !near(b, 130) || game.inside) return;
    if (b.taps === 0) {
      const stopped = game.vehicles.cars.some((car) => {
        if (car.off || !car.ai || car.ai.speed > 0.35 || Math.hypot(car.x - b.x, car.z - b.z) > 40) return false;
        const d = bridgeStop(car.x, car.z, Math.sin(car.yaw), Math.cos(car.yaw));
        return d !== null && d <= 1.5;
      });
      if (!stopped) return;
      b.tapAt = b.clock + 0.38;
    } else if (b.clock < b.tapAt) return;
    game.audio.horn(0.42);
    b.taps++;
  }
  function stepBridge(b, dt) {
    b.clock = (b.clock || 0) + dt;
    b.t = (b.t || 0) + dt; b.req = Math.max(0, (b.req || 0) - dt); b.cool = Math.max(0, (b.cool || 0) - dt);
    const boat = boatNear(b, BOAT_RANGE), want = b.req > 0 || b.force > 0 || boat;
    if (b.force > 0) b.force -= dt;
    const to = (st) => {
      if (st === 'closed') { b.driverCall = false; b.boatCall = false; b.liftCause = null; }
      b.state = st; b.t = 0; stats[st] = (stats[st] || 0) + 1;
    };
    switch (b.state) {
      case 'closed':
        if (want && b.cool <= 0) {
          b.liftCause = boat?.type === 'marigold' ? 'marigold' : boat || (b.req > 0 && b.boatCall) ? 'boat' : b.driverCall ? 'driver' : 'other';
          b.taps = 0;
          to('warning');
          if (near(b, 160) && game.hud && toastT <= 0) {
            game.hud.toast(b.name + ' · BRIDGE UP', b.driverCall && b.req > 0 ? 'GREEN LIGHT FOR THE LEAP' : 'A BOAT IS COMING THROUGH · WAIT AT THE BARRIER');
            toastT = 6;
          }
        }
        break;
      case 'warning':
        if (boat?.type === 'marigold') b.liftCause = 'marigold';
        if (b.t > WARN_T && clearOf(b)) {
          to('opening');
          api.keeperLog?.record('bridge', b.name, b.liftCause);
        }
        else if (b.t > 20) { to('closed'); b.cool = 6; stats.cancelled = (stats.cancelled || 0) + 1; }
        break;
      case 'opening':
        b.lift = Math.min(1, b.lift + dt / LIFT_T);
        if (b.lift >= 1) to('open');
        break;
      case 'open':
        if (want) b.t = 0;
        else if (b.t > HOLD_T) to('closing');
        break;
      case 'closing':
        b.lift = Math.max(0, b.lift - dt / LIFT_T);
        if (b.lift <= 0) { to('closed'); b.cool = 3; }
        break;
    }
    waitingHorn(b);
    const angle = b.lift * BASCULE_MAX_LIFT;
    for (const lf of b.leaves) lf.pivot.rotation.x = -lf.dir * angle;
    updateSignal(b, angle);
    // Animate barrier arms (lower on warning/open, raise when closed) and break them when a player vehicle drives through.
    const gateWant = b.state === 'closed' ? 0 : 1;
    b.gate = b.gate || 0;
    if (b.gate < gateWant) b.gate = Math.min(gateWant, b.gate + dt / GATE_T);
    else if (b.gate > gateWant) b.gate = Math.max(gateWant, b.gate - dt / GATE_T);
    if (b.state === 'closed' && b.gate < 0.05) {
      for (const arm of b.barriers) if (arm.broken) { arm.broken = false; arm.breakT = 0; arm.swing = 0; arm.droop = 0; }
    }
  }
  function hitArms(c) {
    if (c.off || c.ai || c.sink || (c.y || 0) > 2.2) return;
    const sp = c.kind === 'tank' ? Math.abs(c.speed || 0) : Math.hypot(c.vx || 0, c.vz || 0);
    if (sp < 1.5) return;
    const h = linkHit(C, c.x, c.z, 2);
    if (!h || Math.abs(h.lat) > C.hw) return;
    const hl = (c.len || 4.4) * 0.5, g = C.segs[h.seg];
    const vs = (c.vx || 0) * g.ux + (c.vz || 0) * g.uz;
    const travelDir = vs >= 0 ? 1 : -1;
    const b = C.bascules.find(q => q.gate > 0.35 && h.s >= q.gates[0] - hl - 1 && h.s <= q.gates[1] + hl + 1);
    if (!b) return;
    let hit = false;
    for (const arm of b.barriers) {
      if (arm.broken || Math.abs(h.s - arm.gateS) > hl + 0.6 || arm.side * (-h.lat) <= -1.8) continue;
      arm.broken = true; arm.breakT = 0; arm.swing = 0; arm.droop = 0; arm.swingDir = arm.side * travelDir;
      stats.barriersBroken = (stats.barriersBroken || 0) + 1;
      if (!hit) {
        hit = true;
        if (game.audio) game.audio.thud(Math.min(0.75, Math.max(0.25, sp / 25)));
        if (game.fx) game.fx.sparks(arm.wx, 1.1, arm.wz, 12, '#ffd166');
        if (game.damage) game.damage.hit(c, 2, 'world');
        if (c.kind !== 'tank') { c.vx *= 0.96; c.vz *= 0.96; }
      }
    }
  }
  function updateArms(dt) {
    if (game && C.bascules.some(b => b.gate > 0.35)) {
      for (const c of game.vehicles.cars) hitArms(c);
      if (game.vehicles.tank) hitArms(game.vehicles.tank);
    }
    for (const b of C.bascules) {
      if (b.gate === b.drawnGate && b.state === 'closed' && !b.gate) continue;
      b.drawnGate = b.gate;
      for (const arm of b.barriers) {
        if (arm.broken) {
          arm.breakT += dt;
          const k = Math.min(1, arm.breakT / 0.28);
          arm.swing = (1 - Math.pow(1 - k, 3)) * 1.72 + Math.sin(k * Math.PI) * 0.18;
          arm.droop = Math.min(0.28, arm.breakT * 1.2);
        }
        setBarMatrix(arm, b.gate);
      }
    }
    if (barsDirty) {
      barSolidMesh.instanceMatrix.needsUpdate = barNeonMesh.instanceMatrix.needsUpdate = true;
      barsDirty = false;
    }
  }
  // One pulse covers the warning and most of the lift. With a clear channel the normal hold and descent
  // put the deck back down about 20 s after either horn.
  function request(b, driver) {
    b.req = HORN_T;
    b.driverCall = driver;
    b.boatCall = !driver;
    stats.horns = (stats.horns || 0) + 1;
  }
  let prompted = null;
  function hornSpan() {
    const car = game.vehicle;
    if (car?.kind !== 'car' || car.off || car.sink || car.air || !game.started || game.busy || game.cheats.open || game.cine.active) {
      return null;
    }
    const h = linkHit(C, car.x, car.z);
    return h && C.bascules.find(q => (h.s >= q.stops[0] - CALL_RANGE && h.s <= q.gates[0]) ||
                                      (h.s <= q.stops[1] + CALL_RANGE && h.s >= q.gates[1]));
  }
  function carHorn() {
    const b = hornSpan();
    if (!b) { prompted = null; return; }
    const input = game.input;
    const honk = input.wasPressed('KeyB');
    if (!honk && prompted === b) return;
    if (honk) game.audio.horn(1);
    if (b.state !== 'closed' || b.req > 0 || boatNear(b, BOAT_RANGE)) return;
    if (honk) request(b, true);
    else if (prompted !== b && game.hud) {
      game.hud.toast(b.name, input.touchMode ? 'TAP HORN TO CALL THE BRIDGE' : 'B · HONK TO CALL THE BRIDGE');
    }
    prompted = b;
  }

  const api = {
    canHonk: () => !!hornSpan(),
    group, silBoxes, silFade, stats, poolLamps, name: 'lantern',
    show: SIL_OUT, hide: SIL_OUT,
    dist(x, z) {
      const d = Math.min(...LINKS.map((Lk) => linkDist(Lk, x, z)));
      silFade.value = THREE.MathUtils.smoothstep(d / VIEW.far, SIL_IN, SIL_OUT);
      if (transition) transition.visible = silFade.value > 0 && silFade.value < 1;
      return d;
    },
    attach(g) {
      game = g;
      api.keeperLog = createKeeperLog(g, logSpot);
      // districts swaps the whole group for the horizon mesh. Reuse its geometry inside the group
      // only during the overlap, sharing the live horizon uniforms without changing other districts.
      const sil = g.districts.extra.find(e => e.d === api).sil;
      transition = sil.clone();
      transition.material = sil.material.clone();
      transition.material.uniforms = { ...sil.material.uniforms };
      dissolve(transition.material, silFade, true);
      group.add(transition);
      if (g.boats) {
        const prev = g.boats.onHorn;
        g.boats.onHorn = (bt) => {
          if (prev) prev(bt);
          for (const b of C.bascules) if (Math.hypot(bt.x - b.x, bt.z - b.z) < 90) request(b, false);
        };
      }
    },
    update(dt) {
      toastT -= dt;
      if (game) carHorn();
      // Integrate the clocks in bounded steps, but sample vehicles and upload arms once.
      const steps = Math.max(1, Math.ceil(dt * 30));
      for (let i = 0; i < steps; i++) for (const b of C.bascules) stepBridge(b, dt / steps);
      updateArms(dt);
      api.keeperLog?.update();
    },
    setLights(neonK) { neonMat.color.setScalar((0.5 + neonK * 0.9) * (1 + hdr.neon * neonK)); },
    debug: {
      state: () => C.bascules.map((b) => ({
        id: b.id, state: b.state, lift: +b.lift.toFixed(2), request: b.req || 0,
        angleDeg: +(b.lift * BASCULE_MAX_LIFT * 180 / Math.PI).toFixed(1),
        gate: +(b.gate || 0).toFixed(2),
        broken: (b.barriers || []).filter((a) => a.broken).length,
        x: +b.x.toFixed(1), z: +b.z.toFixed(1), s: +b.s.toFixed(1), gates: b.gates.map((v) => +v.toFixed(1)), stops: b.stops.slice(),
      })),
      // ask a bascule to open (as a horn would) for sec seconds
      ask(id, sec = HORN_T) { const b = C.bascules.find((q) => q.id === id); if (b) b.force = sec; return !!b; },
      // run the drawbridges' logic for sec seconds of game time (the checks: software GL runs at a few fps)
      tick(sec, step = 1 / 30) { for (let t = 0; t < sec; t += step) api.update(step); return api.debug.state(); },
      spans: () => C.spans.map((sp) => ({ id: sp.id, kind: sp.kind, s: +sp.s.toFixed(1), x: +sp.x.toFixed(1), z: +sp.z.toFixed(1), ux: +sp.ux.toFixed(3), uz: +sp.uz.toFixed(3), s0: sp.s0 && +sp.s0.toFixed(1), s1: sp.s1 && +sp.s1.toFixed(1) })),
      point: (s) => { const p = pointAt(C, s); return { x: +p.x.toFixed(2), z: +p.z.toFixed(2), ux: p.ux, uz: p.uz, y: profileY(C, s) }; },
      len: () => C.len,
      ladders: () => LANTERN_LADDERS.map(l => ({ ...l })),
      hit: (x, z) => { const h = linkHit(C, x, z, 4); return h && { s: +h.s.toFixed(2), lat: +h.lat.toFixed(2) }; },
      wet: (s) => linkWet(C, s),
      onLand: (x, z) => onLand(x, z),
    },
  };
  return api;
}
