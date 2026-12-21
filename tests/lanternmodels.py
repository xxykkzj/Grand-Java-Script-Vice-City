"""Protect the Lantern Causeway kit geometry, lift pivots, and browser rendering.

Checks:
  1. Node parity & geometry check: every export in src/world/lanternStubs.js exists in
     src/world/lanternModels.js with compatible signature & return shape
     ({ solid, neon, colliders, glows, anchors } + bascule().leaves), non-indexed
     position/normal/color BufferGeometry, no uv, no NaN/Infinity, zero pure #ffffff,
     determinism across seeds, bascule leaf pivot lift math, and full causeway merge.
  2. Headless browser check (Chrome + SwiftShader): bundles lanternModels.js with Three.js
     and glow.js, renders all 9 pieces in day & night scenes, verifies bascule leaves
     rotate about their heel pivots in-scene, zero page errors, and optionally saves the
     6 handoff JPEG screenshots (`--shots`).

Usage:
  python tests/lanternmodels.py           # run all checks (no files written)
  python tests/lanternmodels.py --shots   # run checks + write docs/collab/handoffs/A8-img/*.jpg
"""
import json
import os
import subprocess
import sys
import tempfile

from common import ARGS, CHROME, ROOT, sync_playwright

IMG_DIR = os.path.join(ROOT, 'docs', 'collab', 'handoffs', 'A8-img')

NODE_CHECK = r"""
import * as THREE from 'three';
import * as Stubs from './src/world/lanternStubs.js';
import * as Models from './src/world/lanternModels.js';
import { merge } from './src/core/util.js';
import { LANTERN, LANTERN_KEY, pointAt, profileY } from './src/world/links.js';

const results = [];
const ok = (name, pass, detail = '') => results.push({ name, pass: !!pass, detail });

const stubNames = Object.keys(Stubs).sort();
const missing = stubNames.filter((k) => typeof Models[k] !== 'function');
ok('all stub exports exist in lanternModels.js', missing.length === 0,
   missing.length ? 'missing: ' + missing.join(', ') : `${stubNames.length}/${stubNames.length} matched`);

const arch = LANTERN.arches[0];
const cases = [
  ['deckSegment(48)', (s) => Models.deckSegment(s, 48), { maxSolid: 1200, maxNeon: 120 }],
  ['deckJoint',       (s) => Models.deckJoint(s),       { maxSolid: 500,  maxNeon: 50  }],
  ['archSpan(110)',   (s) => Models.archSpan(s, arch.s1 - arch.s0, (z) => profileY(LANTERN, arch.s + z), arch.open), { maxSolid: 3500, maxNeon: 750 }],
  ['lampPost',        (s) => Models.lampPost(s),        { maxSolid: 300,  maxNeon: 60  }],
  ['bascule(26)',     (s) => Models.bascule(s, 26),     { maxSolid: 3800, maxNeon: 600, hasLeaves: true }],
  ['bascule(22)',     (s) => Models.bascule(s, 22),     { maxSolid: 3800, maxNeon: 600, hasLeaves: true }],
  ['tollPlazaDiner',  (s) => Models.tollPlazaDiner(s),  { maxSolid: 2500, maxNeon: 400, reqAnchors: ['door', 'counter'], hasCollider: true }],
  ['lookout',         (s) => Models.lookout(s),         { maxSolid: 1500, maxNeon: 200, reqAnchors: ['scope'] }],
  ['eastGate',        (s) => Models.eastGate(s),        { maxSolid: 2000, maxNeon: 250 }],
  ['isletGround',     (s) => Models.isletGround(s, 34, 30), { maxSolid: 2200, maxNeon: 120 }],
];

const stats = [];
let geomErrors = [];

function checkGeom(g, h, label) {
  if (!(g instanceof THREE.BufferGeometry)) { geomErrors.push(label + ': not BufferGeometry'); return 0; }
  if (g.index) geomErrors.push(label + ': indexed');
  if (g.attributes.uv) geomErrors.push(label + ': has uv');
  for (const attr of ['position', 'normal', 'color']) {
    if (!g.attributes[attr]) { geomErrors.push(label + ': missing ' + attr); return 0; }
    const u = g.attributes[attr].array, v = h.attributes[attr].array;
    if (u.length !== v.length) geomErrors.push(label + ': nondeterministic length ' + attr);
    for (let i = 0; i < u.length; i++) {
      if (!Number.isFinite(u[i])) { geomErrors.push(label + ': non-finite ' + attr); break; }
      if (u[i] !== v[i]) { geomErrors.push(label + ': nondeterministic ' + attr); break; }
    }
  }
  const col = g.attributes.color.array;
  for (let i = 0; i < col.length; i += 3) {
    if (col[i] > 0.999 && col[i + 1] > 0.999 && col[i + 2] > 0.999) {
      geomErrors.push(label + ': pure #ffffff vertex');
      break;
    }
  }
  return g.attributes.position.count / 3;
}

for (const [name, fn, spec] of cases) {
  let maxS = 0, maxN = 0, leafTris = 0, glowsN = 0, sizeStr = '', yRange = '';
  for (let seed = 0; seed < 4; seed++) {
    const a = fn(seed), b = fn(seed);
    for (const k of ['solid', 'neon', 'colliders', 'glows', 'anchors']) {
      if (!(k in a)) geomErrors.push(`${name}: missing field ${k}`);
    }
    const sT = checkGeom(a.solid, b.solid, `${name}.solid`);
    const nT = checkGeom(a.neon, b.neon, `${name}.neon`);
    let lT = 0;
    if (spec.hasLeaves) {
      if (!Array.isArray(a.leaves) || a.leaves.length !== 2) {
        geomErrors.push(`${name}: expected 2 leaves`);
      } else {
        for (let i = 0; i < 2; i++) {
          const lf = a.leaves[i], lf2 = b.leaves[i];
          if (!Array.isArray(lf.pivot) || lf.pivot.length !== 3 || (lf.dir !== 1 && lf.dir !== -1)) {
            geomErrors.push(`${name}.leaves[${i}]: bad pivot/dir`);
          }
          lT += checkGeom(lf.solid, lf2.solid, `${name}.leaves[${i}].solid`);
        }
      }
    }
    if (JSON.stringify(a.colliders) !== JSON.stringify(b.colliders)) geomErrors.push(`${name}: nondet colliders`);
    if (JSON.stringify(a.glows) !== JSON.stringify(b.glows)) geomErrors.push(`${name}: nondet glows`);
    if (JSON.stringify(a.anchors) !== JSON.stringify(b.anchors)) geomErrors.push(`${name}: nondet anchors`);
    if (spec.hasCollider && !a.colliders.length) geomErrors.push(`${name}: missing collider`);
    if (!spec.hasCollider && a.colliders.length) geomErrors.push(`${name}: unexpected collider on road/walkable piece`);
    for (const req of (spec.reqAnchors || [])) {
      if (!(req in a.anchors)) geomErrors.push(`${name}: missing anchor ${req}`);
    }
    if (seed === 1) {
      const bx = new THREE.Box3();
      if (sT > 0) { a.solid.computeBoundingBox(); bx.union(a.solid.boundingBox); }
      if (nT > 0) { a.neon.computeBoundingBox(); bx.union(a.neon.boundingBox); }
      if (a.leaves) {
        for (const lf of a.leaves) {
          lf.solid.computeBoundingBox();
          const lb = lf.solid.boundingBox.clone();
          lb.translate(new THREE.Vector3(...lf.pivot));
          bx.union(lb);
        }
      }
      const sz = bx.getSize(new THREE.Vector3());
      sizeStr = `${sz.x.toFixed(1)}x${sz.y.toFixed(1)}x${sz.z.toFixed(1)}`;
      yRange = `[${bx.min.y.toFixed(1)}..${bx.max.y.toFixed(1)}]`;
      glowsN = a.glows.length;
    }
    maxS = Math.max(maxS, sT);
    maxN = Math.max(maxN, nT);
    leafTris = Math.max(leafTris, lT);
    a.solid.dispose(); a.neon.dispose(); b.solid.dispose(); b.neon.dispose();
    if (a.leaves) a.leaves.forEach((l) => l.solid.dispose());
    if (b.leaves) b.leaves.forEach((l) => l.solid.dispose());
    if (a.barriers) a.barriers.forEach((x) => { x.solid.dispose(); x.neon.dispose(); });
    if (b.barriers) b.barriers.forEach((x) => { x.solid.dispose(); x.neon.dispose(); });
  }
  const withinBudget = maxS <= spec.maxSolid && maxN <= spec.maxNeon;
  if (!withinBudget) geomErrors.push(`${name}: over budget (${maxS}/${maxN} vs ${spec.maxSolid}/${spec.maxNeon})`);
  stats.push({ name, solid: maxS, neon: maxN, leaves: leafTris, glows: glowsN, size: sizeStr, yRange, withinBudget });
}

ok('geometry, attributes, determinism, no pure white & budgets', geomErrors.length === 0,
   geomErrors.length ? geomErrors.slice(0, 5).join('; ') : `${cases.length} cases x 4 seeds clean`);

// Check bascule leaves rotate cleanly about their heel pivots (matching lanternCauseway.js)
let pivotOk = true;
const pivotReport = [];
for (const gap of [26, 22]) {
  const b = Models.bascule(1, gap);
  const dirs = b.leaves.map((l) => l.dir).sort((x, y) => x - y);
  if (dirs[0] !== -1 || dirs[1] !== 1) pivotOk = false;
  for (const lf of b.leaves) {
    const grp = new THREE.Group();
    grp.position.set(...lf.pivot);
    grp.rotation.order = 'YXZ';
    grp.add(new THREE.Mesh(lf.solid));
    grp.updateMatrixWorld(true);
    const closedBox = new THREE.Box3().setFromObject(grp);
    // Lift by MAX_LIFT = 1.3 rad (same formula as lanternCauseway.js line 201)
    grp.rotation.x = -lf.dir * 1.3;
    grp.updateMatrixWorld(true);
    // Transform actual vertices (avoiding AABB-of-AABB inflation on the tapered truss)
    const pos = lf.solid.attributes.position;
    const v = new THREE.Vector3();
    let maxY = -Infinity, minY = Infinity, nearestChannelZ = Infinity;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(grp.matrixWorld);
      if (v.y > maxY) maxY = v.y;
      if (v.y < minY) minY = v.y;
      if (v.y > -0.5) nearestChannelZ = Math.min(nearestChannelZ, Math.abs(v.z));
    }
    const channelClear = nearestChannelZ > gap * 0.5 - 4.2;
    const liftedHigh = maxY > (gap * 0.5 - 1) * Math.sin(1.3) - 0.5;
    const heelStayed = Math.abs(lf.pivot[2] - (-lf.dir * gap * 0.5)) < 1e-6;
    if (!channelClear || !liftedHigh || !heelStayed) pivotOk = false;
    pivotReport.push(`gap=${gap} dir=${lf.dir}: closed y[${closedBox.min.y.toFixed(2)}..${closedBox.max.y.toFixed(2)}] -> open y[${minY.toFixed(2)}..${maxY.toFixed(2)}] clearHalfW=${nearestChannelZ.toFixed(2)}m`);
  }
}
ok('bascule leaves hinge at pivot and clear channel when lifted', pivotOk, pivotReport.join(' | '));

// Simulate exact lanternCauseway.js assembly & chunk merges
const C = LANTERN;
const chunkOf = (s) => (s < C.bascules[0].s ? 0 : s < C.bascules[1].s ? 1 : 2);
const chunks = [0, 1, 2].map(() => ({ S: [], N: [] }));
const yawOf = (p) => Math.atan2(p.ux, p.uz);
let leafTotal = 0, glowTotal = 0, pieceCount = 0;
const place = (piece, x, y, z, yaw, k) => {
  pieceCount++;
  for (const [g, list] of [[piece.solid, chunks[k].S], [piece.neon, chunks[k].N]]) {
    if (!g) continue;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    list.push(g);
  }
  glowTotal += (piece.glows || []).length;
  return piece;
};
const cuts = [...C.arches.map((a) => [a.s0, a.s1]), ...C.bascules.map((b) => [b.s0, b.s1])].sort((a, b) => a[0] - b[0]);
const runs = []; let s0 = 0;
for (const [a, b] of cuts) { runs.push([s0, a]); s0 = b; }
runs.push([s0, C.len]);
for (const [a, b] of runs) for (const g of C.segs) {
  const lo = Math.max(a, g.s0), hi = Math.min(b, g.s0 + g.len);
  if (hi - lo < 0.5) continue;
  const m = (lo + hi) / 2, p = pointAt(C, m);
  place(Models.deckSegment(1, hi - lo + 0.02), p.x, 0, p.z, yawOf(p), chunkOf(m));
}
for (let i = 1; i < C.pts.length - 1; i++) {
  const s = C.vs[i];
  if (cuts.some(([a, b]) => s > a - 1 && s < b + 1)) continue;
  place(Models.deckJoint(1), C.pts[i][0], 0, C.pts[i][1], 0, chunkOf(s));
}
for (const a of C.arches) {
  const p = pointAt(C, a.s);
  place(Models.archSpan(1, a.s1 - a.s0, (z) => profileY(C, a.s + z), a.open), p.x, 0, p.z, yawOf(p), chunkOf(a.s));
}
for (const b of C.bascules) {
  const pa = pointAt(C, b.s0), pb = pointAt(C, b.s1), yaw = Math.atan2(pa.ux + pb.ux, pa.uz + pb.uz);
  const pc = place(Models.bascule(1, b.gap), b.x, 0, b.z, yaw, chunkOf(b.s0 - 1));
  for (const lf of pc.leaves) leafTotal += lf.solid.attributes.position.count / 3;
}
for (const sp of C.spans.filter((q) => q.kind === 'gate')) {
  const p = pointAt(C, sp.s);
  place(Models.eastGate(1), p.x, 0, p.z, yawOf(p), chunkOf(sp.s));
}
let side = 1;
for (let s = 12; s < C.len - 8; s += 40) {
  if (cuts.some(([a, b]) => s > a - 8 && s < b + 8) || C.vs.some((v) => Math.abs(v - s) < 12)) continue;
  const p = pointAt(C, s), lx = p.x - p.uz * side * (C.hw + 0.2), lz = p.z + p.ux * side * (C.hw + 0.2);
  place(Models.lampPost(1), lx, 0, lz, Math.atan2(side * p.ux, side * p.uz), chunkOf(s));
  side = -side;
}
place(Models.isletGround(1, LANTERN_KEY.rx, LANTERN_KEY.rz), LANTERN_KEY.x, 0, LANTERN_KEY.z, 0, 0);
place(Models.tollPlazaDiner(1), LANTERN_KEY.diner.x, 0, LANTERN_KEY.diner.z, LANTERN_KEY.diner.yaw, 0);
place(Models.lookout(1), LANTERN_KEY.lookout.x, 0, LANTERN_KEY.lookout.z, LANTERN_KEY.lookout.yaw, 0);

const chunkTris = chunks.map((ch) => {
  const sG = merge(ch.S), nG = merge(ch.N);
  const st = sG.attributes.position.count / 3, nt = nG.attributes.position.count / 3;
  sG.dispose(); nG.dispose();
  return { solid: st, neon: nt, total: st + nt };
});
const fullTotal = chunkTris.reduce((acc, c) => acc + c.total, 0) + leafTotal;
ok('full lanternCauseway.js chunk assembly merges cleanly', fullTotal > 10000 && fullTotal < 55000,
   `pieces=${pieceCount} total=${fullTotal} tris (chunks: ${chunkTris.map((c) => c.total).join('/')}, leaves=${leafTotal}, glows=${glowTotal})`);

console.log(JSON.stringify({ results, stats, chunkTris, leafTotal, fullTotal, glowTotal }));
if (results.some((r) => !r.pass)) process.exit(1);
"""

PREVIEW_JS = r"""
import * as THREE from 'three';
import * as M from './src/world/lanternModels.js';
import { box, cyl, merge, fogU, nightU, pointScaleU } from './src/core/util.js';
import { createGlow } from './src/world/glow.js';
import { LANTERN, LANTERN_KEY, profileY } from './src/world/links.js';

const W = 1280, H = 720;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, W / H, 0.2, 1200);

const hemi = new THREE.HemisphereLight('#d9eeff', '#4b5a68', 1.25);
const sun = new THREE.DirectionalLight('#fff0d4', 1.65);
sun.position.set(45, 70, 55);
const fill = new THREE.DirectionalLight('#8ec8f5', 0.45);
fill.position.set(-40, 30, -45);
scene.add(hemi, sun, fill);

const solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const waterMat = new THREE.MeshLambertMaterial({ vertexColors: true });

// Reusable 1.8 m human scale figure (pastel jacket + slacks)
function humanFigure(x, y, z, yaw = 0, shirt = '#ff6b9d') {
  const g = merge([
    box(0.42, 0.72, 0.24, 0, 0.36, 0, '#2a3652'),
    box(0.46, 0.62, 0.26, 0, 1.03, 0, shirt),
    box(0.28, 0.32, 0.26, 0, 1.56, 0, '#e8be98'),
    box(0.30, 0.14, 0.28, 0, 1.72, 0, '#2e2230'),
  ]);
  if (yaw) g.rotateY(yaw);
  g.translate(x, y, z);
  return new THREE.Mesh(g, solidMat);
}

let stage = new THREE.Group();
scene.add(stage);
let activeGlow = null;

function clearStage() {
  scene.remove(stage);
  stage.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  stage = new THREE.Group();
  scene.add(stage);
  if (activeGlow) {
    scene.remove(activeGlow.points);
    activeGlow.points.geometry.dispose();
    activeGlow.points.material.dispose();
    activeGlow = null;
  }
}

function setMood(mode) {
  pointScaleU.value = H * 0.9;
  if (mode === 'night') {
    scene.background = new THREE.Color('#0c1228');
    scene.fog = new THREE.Fog('#0c1228', 110, 420);
    fogU.uFogColor.value.set('#0c1228');
    fogU.uFogNear.value = 110;
    fogU.uFogFar.value = 420;
    nightU.value = 1.0;
    hemi.color.set('#354880');
    hemi.groundColor.set('#14172b');
    hemi.intensity = 0.65;
    sun.color.set('#5c7cc4');
    sun.intensity = 0.38;
    sun.position.set(-40, 45, 35);
    fill.intensity = 0.18;
    neonMat.color.setScalar(1.35);
  } else if (mode === 'sunset') {
    scene.background = new THREE.Color('#f4a87c');
    scene.fog = new THREE.Fog('#f4b48c', 160, 560);
    fogU.uFogColor.value.set('#f4b48c');
    fogU.uFogNear.value = 160;
    fogU.uFogFar.value = 560;
    nightU.value = 0.35;
    hemi.color.set('#ffd4a8');
    hemi.groundColor.set('#44526b');
    hemi.intensity = 1.15;
    sun.color.set('#ffbc7d');
    sun.intensity = 1.55;
    sun.position.set(70, 34, 45);
    fill.color.set('#8aa4e0');
    fill.intensity = 0.45;
    neonMat.color.setScalar(1.0);
  } else {
    scene.background = new THREE.Color('#8ecae8');
    scene.fog = new THREE.Fog('#a5d6ee', 180, 620);
    fogU.uFogColor.value.set('#a5d6ee');
    fogU.uFogNear.value = 180;
    fogU.uFogFar.value = 620;
    nightU.value = 0.0;
    hemi.color.set('#dff2ff');
    hemi.groundColor.set('#5a6b73');
    hemi.intensity = 1.25;
    sun.color.set('#fff2d6');
    sun.intensity = 1.65;
    sun.position.set(55, 72, 48);
    fill.color.set('#84c3ef');
    fill.intensity = 0.45;
    neonMat.color.setScalar(0.85);
  }
}

function addWater(mode) {
  const col = mode === 'night' ? '#0e2038' : mode === 'sunset' ? '#245873' : '#1b7da1';
  const water = new THREE.Mesh(box(600, 0.2, 600, 0, -0.7, 0, col), waterMat);
  stage.add(water);
}

function placePiece(piece, x, y, z, yaw, glowList) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  if (piece.solid && piece.solid.attributes.position.count > 0) g.add(new THREE.Mesh(piece.solid, solidMat));
  if (piece.neon && piece.neon.attributes.position.count > 0) g.add(new THREE.Mesh(piece.neon, neonMat));
  stage.add(g);
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  for (const gw of piece.glows || []) {
    glowList.push([x + gw[0] * c + gw[2] * sn, y + gw[1], z - gw[0] * sn + gw[2] * c, gw[3], gw[4], gw[5] || 0]);
  }
  return g;
}

function commitGlows(glowList) {
  if (!glowList.length) return;
  activeGlow = createGlow(scene, glowList.length + 2);
  for (const gw of glowList) activeGlow.add(gw[0], gw[1], gw[2], gw[3], gw[4], gw[5]);
  activeGlow.commit();
}

function renderShot(camPos, lookAt) {
  camera.position.set(...camPos);
  camera.lookAt(...lookAt);
  camera.updateMatrixWorld();
  renderer.render(scene, camera);
}

const arch = LANTERN.arches[0];
const archY = (z) => profileY(LANTERN, arch.s + z);

window.__render = (shot) => {
  clearStage();
  const glows = [];

  if (shot === '01-causeway-kit') {
    setMood('day'); addWater('day');
    // Left-to-right showcase along +Z (turned along X via yaw = PI/2):
    // approach deckSegment + bend deckJoint + deckSegment with lamps + Lantern Arch + East Gate
    placePiece(M.deckSegment(1, 30), -70, 0, 0, Math.PI / 2, glows);
    placePiece(M.deckJoint(1), -55, 0, 0, 0, glows);
    placePiece(M.lampPost(1), -67, 0, -6.2, Math.PI / 2, glows);
    placePiece(M.lampPost(1), -42, 0,  6.2, -Math.PI / 2, glows);
    placePiece(M.archSpan(1, arch.s1 - arch.s0, archY, arch.open), 0, 0, 0, Math.PI / 2, glows);
    placePiece(M.deckSegment(1, 30), 70, 0, 0, Math.PI / 2, glows);
    placePiece(M.lampPost(1), 62, 0, -6.2, Math.PI / 2, glows);
    placePiece(M.eastGate(1), 74, 0, 0, Math.PI / 2, glows);
    stage.add(humanFigure(-65, 0.16, -5.5, 0.2, '#ff6b9d'));
    stage.add(humanFigure(71, 0.16, 5.5, -0.4, '#18f0ff'));
    commitGlows(glows);
    renderShot([10, 26, 108], [6, 4.5, 0]);
  }

  else if (shot === '02-bascule-closed') {
    setMood('day'); addWater('day');
    // Approach runs flanking the Driftwood Bascule (gap 26 m, leaves closed, barriers raised)
    placePiece(M.deckSegment(1, 30), 0, 0, -28, 0, glows);
    placePiece(M.deckSegment(1, 30), 0, 0,  28, 0, glows);
    placePiece(M.lampPost(1), -6.2, 0, -34, 0, glows);
    placePiece(M.lampPost(1),  6.2, 0,  34, Math.PI, glows);
    const b = M.bascule(1, 26);
    placePiece(b, 0, 0, 0, 0, glows);
    for (const lf of b.leaves) {
      const piv = new THREE.Group();
      piv.position.set(...lf.pivot);
      piv.add(new THREE.Mesh(lf.solid, solidMat));
      stage.add(piv);
    }
    stage.add(humanFigure(5.5, 0.16, 17, -0.6, '#ff6b9d'));
    stage.add(humanFigure(-5.5, 0.16, -15, 0.5, '#ffd166'));
    commitGlows(glows);
    renderShot([28, 12.5, 36], [0, 5.2, 0]);
  }

  else if (shot === '03-bascule-open') {
    setMood('sunset'); addWater('sunset');
    placePiece(M.deckSegment(1, 30), 0, 0, -28, 0, glows);
    placePiece(M.deckSegment(1, 30), 0, 0,  28, 0, glows);
    placePiece(M.lampPost(1), -6.2, 0, -34, 0, glows);
    placePiece(M.lampPost(1),  6.2, 0,  34, Math.PI, glows);
    const b = M.bascule(1, 26, { staticBarriers: false });
    placePiece(b, 0, 0, 0, 0, glows);
    const leafHeights = [];
    for (const lf of b.leaves) {
      const piv = new THREE.Group();
      piv.position.set(...lf.pivot);
      piv.rotation.order = 'YXZ';
      piv.rotation.x = -lf.dir * 1.3; // exact lanternCauseway.js MAX_LIFT
      piv.add(new THREE.Mesh(lf.solid, solidMat));
      stage.add(piv);
      piv.updateMatrixWorld(true);
      const bx = new THREE.Box3().setFromObject(piv);
      leafHeights.push(+bx.max.y.toFixed(2));
    }
    // Lower the barrier arms horizontally across the road (angle = 0)
    for (const br of b.barriers) {
      const piv = new THREE.Group();
      piv.position.set(...br.pivot);
      piv.add(new THREE.Mesh(br.solid, solidMat));
      piv.add(new THREE.Mesh(br.neon, neonMat));
      stage.add(piv);
    }
    stage.add(humanFigure(4.5, 0.16, 20.5, -0.2, '#18f0ff'));
    commitGlows(glows);
    renderShot([34, 14.5, 34], [0, 6.8, 0]);
    return { leafHeights };
  }

  else if (shot === '04-diner-and-lookout-day' || shot === '05-diner-and-lookout-night') {
    const isNight = shot.endsWith('night');
    setMood(isNight ? 'night' : 'day');
    addWater(isNight ? 'night' : 'day');
    // Place isletGround offset behind so its coastal palms frame the background cleanly,
    // with the Lamplighter Diner and Sunset Lookout showcased side by side in the foreground
    placePiece(M.isletGround(1, LANTERN_KEY.rx, LANTERN_KEY.rz), 12, 0, -14, Math.PI, glows);
    placePiece(M.tollPlazaDiner(1), -5.0, 0, -3.5, 0.18, glows);
    placePiece(M.lookout(1), 9.2, 0, 2.2, -0.32, glows);
    stage.add(humanFigure(-9.2, 0.0, 2.2, 0.3, '#ff6b9d'));
    stage.add(humanFigure(8.8, 0.42, 3.6, -0.32, '#18f0ff'));
    commitGlows(glows);
    renderShot([4.0, 6.8, 22.5], [1.2, 2.4, -1.0]);
  }

  else if (shot === '06-causeway-bascule-night') {
    setMood('night'); addWater('night');
    // Dramatic coastal night panorama: Lantern Arch + Deck + Lamps + Open Bascule + East Gate
    placePiece(M.deckSegment(1, 22), -70, 0, 0, Math.PI / 2, glows);
    placePiece(M.lampPost(1), -72, 0, -6.2, Math.PI / 2, glows);
    placePiece(M.archSpan(1, 76, (z) => profileY(LANTERN, arch.s + z * (110 / 76)), 15), -22, 0, 0, Math.PI / 2, glows);
    placePiece(M.deckSegment(1, 20), 26, 0, 0, Math.PI / 2, glows);
    placePiece(M.lampPost(1), 26, 0,  6.2, -Math.PI / 2, glows);
    const b = M.bascule(1, 26, { staticBarriers: false });
    placePiece(b, 49, 0, 0, Math.PI / 2, glows);
    for (const lf of b.leaves) {
      const piv = new THREE.Group();
      const [px, py, pz] = lf.pivot;
      piv.position.set(49 + pz, py, -px);
      piv.rotation.order = 'YXZ';
      piv.rotation.y = Math.PI / 2;
      piv.rotation.x = -lf.dir * 0.95; // rising for a night boat!
      piv.add(new THREE.Mesh(lf.solid, solidMat));
      stage.add(piv);
    }
    for (const br of b.barriers) {
      const piv = new THREE.Group();
      const [px, py, pz] = br.pivot;
      piv.position.set(49 + pz, py, -px);
      piv.rotation.y = Math.PI / 2;
      piv.add(new THREE.Mesh(br.solid, solidMat));
      piv.add(new THREE.Mesh(br.neon, neonMat));
      stage.add(piv);
    }
    placePiece(M.deckSegment(1, 26), 75, 0, 0, Math.PI / 2, glows);
    placePiece(M.eastGate(1), 80, 0, 0, Math.PI / 2, glows);
    commitGlows(glows);
    renderShot([16, 22, 108], [16, 5.2, 0]);
  }

  return { ok: true };
};
window.__ready = true;
"""


def run_node_check():
    proc = subprocess.run(
        ['node', '--input-type=module', '-e', NODE_CHECK],
        cwd=ROOT,
        capture_output=True,
        text=True,
        encoding='utf-8',
    )
    if proc.returncode != 0:
        print(proc.stdout)
        print(proc.stderr, file=sys.stderr)
        raise SystemExit(proc.returncode)
    return json.loads(proc.stdout.strip().splitlines()[-1])


def bundle_preview(tmp_dir):
    entry = os.path.join(tmp_dir, 'preview.js')
    html = os.path.join(tmp_dir, 'index.html')
    with open(entry, 'w', encoding='utf-8') as f:
        f.write(PREVIEW_JS)
    bundler = (
        "import { build } from 'esbuild'; import fs from 'fs';"
        f"const res = await build({{ entryPoints: [{json.dumps(entry)}], bundle: true, write: false, format: 'iife', nodePaths: [{json.dumps(os.path.join(ROOT, 'node_modules'))}], alias: {{ './src': {json.dumps(os.path.join(ROOT, 'src'))} }} }});"
        f"fs.writeFileSync({json.dumps(html)}, '<!doctype html><html><body><script>' + res.outputFiles[0].text + '</script></body></html>');"
    )
    # Resolve relative ./src imports from ROOT by running esbuild with absWorkingDir = ROOT
    bundler = (
        "import { build } from 'esbuild'; import fs from 'fs';"
        f"const res = await build({{ stdin: {{ contents: fs.readFileSync({json.dumps(entry)}, 'utf8'), resolveDir: {json.dumps(ROOT)}, loader: 'js' }}, bundle: true, write: false, format: 'iife' }});"
        f"fs.writeFileSync({json.dumps(html)}, '<!doctype html><html><body><script>' + res.outputFiles[0].text + '</script></body></html>');"
    )
    proc = subprocess.run(
        ['node', '--input-type=module', '-e', bundler],
        cwd=ROOT,
        capture_output=True,
        text=True,
        encoding='utf-8',
    )
    if proc.returncode != 0:
        print(proc.stderr, file=sys.stderr)
        raise SystemExit(proc.returncode)
    return html


def main():
    save_shots = '--shots' in sys.argv
    results = []

    def check(label, passed, detail=''):
        results.append(bool(passed))
        suffix = f' ({detail})' if detail else ''
        print(('PASS ' if passed else 'FAIL ') + label + suffix, flush=True)

    # 1. Node parity, geometry, pivot & full-causeway assembly checks
    data = run_node_check()
    for r in data['results']:
        check(r['name'], r['pass'], r['detail'])

    print('\nPer-piece stats (seed 1):')
    for st in data['stats']:
        print(
            f"  {st['name']:18s} solid={st['solid']:4d} neon={st['neon']:3d} "
            f"leaves={st['leaves']:4d} glows={st['glows']:2d} size={st['size']} y={st['yRange']}"
        )
    print(
        f"  Assembled causeway: {data['fullTotal']} tris total "
        f"(chunks {[c['total'] for c in data['chunkTris']]}, leaves {data['leafTotal']}, glows {data['glowTotal']})\n"
    )

    # 2. Browser WebGL render & screenshot pass
    shots = [
        '01-causeway-kit',
        '02-bascule-closed',
        '03-bascule-open',
        '04-diner-and-lookout-day',
        '05-diner-and-lookout-night',
        '06-causeway-bascule-night',
    ]
    if save_shots:
        os.makedirs(IMG_DIR, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        html_path = bundle_preview(tmp)
        url = 'file:///' + html_path.replace('\\', '/')
        with sync_playwright() as p:
            kw = {'args': ARGS, 'headless': True}
            if os.path.exists(CHROME):
                kw['executable_path'] = CHROME
            browser = p.chromium.launch(**kw)
            page = browser.new_page(viewport={'width': 1280, 'height': 720})
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(url)
            page.wait_for_function('window.__ready === true', timeout=60000)

            for s in shots:
                info = page.evaluate('s => window.__render(s)', s)
                if s == '03-bascule-open':
                    lh = info.get('leafHeights', [])
                    check('browser bascule open leaf lift', len(lh) == 2 and all(h > 11.0 for h in lh), f'heights={lh}')
                if save_shots:
                    out_path = os.path.join(IMG_DIR, s + '.jpg')
                    page.screenshot(path=out_path, type='jpeg', quality=90)
                    sz = os.path.getsize(out_path)
                    check(f'screenshot {s}.jpg', sz > 15000, f'{sz // 1024} KB')
                else:
                    buf = page.screenshot(type='jpeg', quality=85)
                    check(f'render {s}', len(buf) > 15000, f'{len(buf) // 1024} KB')

            browser.close()
            check('no browser page errors', errors == [], str(errors) if errors else '0 errors')

    print(f'\n{sum(results)}/{len(results)} passed')
    if not all(results):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
