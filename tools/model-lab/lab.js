// Model lab: inspects Sawgrass models by default and Tidewell fauna rigs/poses via ?set=tidewell
// or window.__showTidewellLineup() / window.__showTidewellPoses().
// Build: node tools/model-lab/build.mjs [--out <dir>], open index.html or index.html?set=tidewell
import * as THREE from 'three';
import * as M from '../../src/world/sawgrassModels.js';
import * as TW from '../../src/world/tidewellFaunaModels.js';
import { box, merge } from '../../src/core/util.js';
import { faunaMaterial } from '../../src/actors/parkfauna.js';

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight);
r.setPixelRatio(1);
r.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(r.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#b6dbf5');
scene.add(new THREE.HemisphereLight('#ffffff', '#6d735c', 1.45));
const sun = new THREE.DirectionalLight('#fff4e0', 1.55);
sun.position.set(22, 38, 30);
scene.add(sun);
const fill = new THREE.DirectionalLight('#8ac4f0', 0.45);
fill.position.set(-20, 18, -22);
scene.add(fill);

const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const faunaMat = faunaMaterial(true);
const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

const items = [];
const report = [];
for (const [name, v] of Object.entries(M)) {
  const grp = new THREE.Group();
  let t = 0;
  const add = (g, at, glow) => {
    const m = new THREE.Mesh(g, glow ? glowMat : mat);
    if (at) m.position.set(...at);
    grp.add(m);
    t += tri(g);
  };
  try {
    if (typeof v === 'function') add(v(), null, /Glow$/.test(name));
    else if (v && typeof v === 'object') for (const [k, f] of Object.entries(v)) if (typeof f === 'function') add(f(), v[k + 'At']);
  } catch (e) {
    report.push([name, 'ERROR ' + e.message]);
    continue;
  }
  const b = new THREE.Box3().setFromObject(grp), s = b.getSize(new THREE.Vector3());
  report.push([name, Math.round(t), s.x.toFixed(1) + '×' + s.y.toFixed(1) + '×' + s.z.toFixed(1)]);
  items.push({ name, grp, size: Math.max(s.x, s.z, s.y * 0.6) });
}
window.__report = report;
window.__items = items.map((i) => i.name);

// Overlay for banners and 3D-projected captions in Tidewell fauna lab views.
const hud = document.createElement('div');
hud.style.cssText = 'position:fixed;inset:0;pointer-events:none;font:12px/1.3 system-ui,Segoe UI,sans-serif;color:#f8fafc';
document.body.appendChild(hud);

let stage = new THREE.Group();
scene.add(stage);

function clearScene() {
  for (const c of [...scene.children]) if (c.isGroup) scene.remove(c);
  stage = new THREE.Group();
  scene.add(stage);
  hud.innerHTML = '';
}

function setBanner(title, sub) {
  const b = document.createElement('div');
  b.style.cssText = 'position:absolute;left:0;right:0;top:0;padding:10px 16px;background:rgba(24,36,52,0.92);border-bottom:1px solid rgba(255,255,255,0.12)';
  b.innerHTML = `<div style="font-weight:700;font-size:15px">${title}</div><div style="font-size:11px;color:#cbd5e1">${sub}</div>`;
  hud.appendChild(b);
}

function addLabel(cam, pos, title, sub, dx = 0, dy = -12) {
  const v = new THREE.Vector3(...pos).project(cam);
  const x = (v.x * 0.5 + 0.5) * innerWidth + dx;
  const y = (-v.y * 0.5 + 0.5) * innerHeight + dy;
  const el = document.createElement('div');
  el.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-100%);padding:4px 8px;background:rgba(24,36,52,0.88);border:1px solid rgba(148,163,184,0.35);border-radius:3px;white-space:nowrap`;
  el.innerHTML = `<div style="font-weight:700;font-size:11px">${title}</div><div style="font-size:10px;color:#93c5fd">${sub}</div>`;
  hud.appendChild(el);
}

function addFloor(w = 18, d = 14) {
  const floor = new THREE.Mesh(box(w, 0.04, d, 0, -0.02, 0, '#cfc3a7'), mat);
  stage.add(floor);
  for (let z = -6; z <= 6; z += 0.5) {
    stage.add(new THREE.Mesh(box(w, 0.004, 0.008, 0, 0.002, z, '#b9ab8d'), mat));
  }
}

// 1.80 m courier reference figure with a 0.2 m tick staff beside it.
function scaleFigure(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const fig = merge([
    box(0.16, 0.08, 0.24, -0.1, 0.04, 0.02, '#e2ddd2'),
    box(0.16, 0.08, 0.24, 0.1, 0.04, 0.02, '#e2ddd2'),
    box(0.15, 0.64, 0.15, -0.1, 0.4, 0, '#b58d6c'),
    box(0.15, 0.64, 0.15, 0.1, 0.4, 0, '#b58d6c'),
    box(0.38, 0.24, 0.22, 0, 0.84, 0, '#2c415e'),
    box(0.4, 0.48, 0.22, 0, 1.2, 0, '#c86042'),
    box(0.11, 0.46, 0.12, -0.26, 1.18, 0, '#b58d6c'),
    box(0.11, 0.46, 0.12, 0.26, 0.18 + 1.0, 0, '#b58d6c'),
    box(0.24, 0.26, 0.24, 0, 1.59, 0, '#c79e7c'),
    box(0.26, 0.08, 0.26, 0, 1.76, 0, '#1f1b18'),
  ]);
  g.add(new THREE.Mesh(fig, mat));
  const staff = [box(0.03, 1.8, 0.03, -0.4, 0.9, 0, '#1c2430')];
  for (let h = 0; h <= 1.801; h += 0.2) {
    staff.push(box(0.11, 0.014, 0.04, -0.4, h, 0, Math.abs(h % 1) < 0.01 || Math.abs(h - 1.8) < 0.01 ? '#d9483b' : '#2f3d4e'));
  }
  g.add(new THREE.Mesh(merge(staff), mat));
  stage.add(g);
}

function addRigInstance(sp, seed, x, y, z, yaw, pitch, roll, act) {
  const geo = TW.tidewellRigs(seed)[sp];
  const aAct = new THREE.InstancedBufferAttribute(new Float32Array(act), 4);
  geo.setAttribute('aAct', aAct);
  const mesh = new THREE.InstancedMesh(geo, faunaMat, 1);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
  mesh.setMatrixAt(0, m);
  mesh.frustumCulled = false;
  stage.add(mesh);
  return geo;
}

// Compute Tidewell report once.
const twReport = [];
{
  const rigs = TW.tidewellRigs(0);
  for (const sp of TW.SPECIES) {
    const g = rigs[sp];
    g.computeBoundingBox();
    const s = g.boundingBox.getSize(new THREE.Vector3());
    const t = Math.round(tri(g));
    twReport.push([sp, t, s.x.toFixed(2) + '×' + s.y.toFixed(2) + '×' + s.z.toFixed(2), TW.PIVOT_SAMPLES[sp].maxLive]);
    g.dispose();
  }
}
window.__tidewellReport = twReport;

// Original Sawgrass row helper (preserved unchanged in signature/behaviour).
window.__show = (names) => {
  clearScene();
  let x = 0;
  const sel = items.filter((i) => names.includes(i.name));
  let H = 0;
  for (const i of sel) {
    const w = Math.max(i.size, 1);
    i.grp.position.set(x + w / 2, 0, 0);
    scene.add(i.grp);
    x += w + 1.2;
    H = Math.max(H, new THREE.Box3().setFromObject(i.grp).getSize(new THREE.Vector3()).y);
  }
  const cam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 2000);
  const d = Math.max(x * 0.95, H * 2.2);
  cam.position.set(x / 2, H * 0.55 + d * 0.28, d);
  cam.lookAt(x / 2, H * 0.4, 0);
  r.render(scene, cam);
  return x;
};

// Tidewell view 1: Full cast lineup vs 1.80 m courier reference figure.
window.__showTidewellLineup = () => {
  clearScene();
  addFloor(16, 12);
  scaleFigure(-2.4, 0);

  // Pelican (reused Sawgrass): spread flying above + perched on pile below
  addRigInstance('pelican', 0, -0.6, 1.05, -0.3, 0.22, -0.18, 0, TW.PIVOT_SAMPLES.pelican.actions.lift.act);
  addRigInstance('pelican', 0, -0.6, 0.0, 0.45, 0.35, 0, 0, TW.PIVOT_SAMPLES.pelican.actions.pile.act);

  // Black Skimmer: skimming in air + roosting on rock level
  addRigInstance('skimmer', 0, 1.25, 0.72, -0.1, 0.55, 0.04, 0, TW.PIVOT_SAMPLES.skimmer.actions.skim.act);
  addRigInstance('skimmer', 2, 1.25, 0.0, 0.45, 0.55, 0, 0, TW.PIVOT_SAMPLES.skimmer.actions.roost.act);

  // Hermit Crab: three shell seeds — waving, scuttling, tucked/hidden
  addRigInstance('hermitCrab', 0, 2.32, 0.0, 0.5, 0.45, 0, 0, TW.PIVOT_SAMPLES.hermitCrab.actions.wave.act);
  addRigInstance('hermitCrab', 1, 2.74, 0.0, 0.48, 0.25, 0, 0, TW.PIVOT_SAMPLES.hermitCrab.actions.scuttle.act);
  addRigInstance('hermitCrab', 2, 3.14, TW.PIVOT_SAMPLES.hermitCrab.actions.hide.yOffset, 0.5, 0.35, 0, 0, TW.PIVOT_SAMPLES.hermitCrab.actions.hide.act);

  const cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.05, 100);
  cam.position.set(0.35, 1.38, 6.2);
  cam.lookAt(0.35, 0.72, 0.15);
  cam.updateMatrixWorld();
  r.render(scene, cam);

  setBanner(
    'TW3 Tidewell Key Wildlife — Full Lineup vs 1.80 m Scale Figure',
    'Grid = 0.5 m · Animated via parkfauna.js faunaMaterial(true) (aPart / aPivot / aAct) · 3 draws, 3,584 / 8,000 max live tris'
  );
  addLabel(cam, [-2.4, 1.9, 0], '1.80 m Figure', 'Scale ref');
  addLabel(cam, [-0.6, 2.02, -0.3], 'Brown Pelican (Sawgrass reuse)', '2.12 m span · 192 tris · max 2');
  addLabel(cam, [1.25, 1.15, -0.1], 'Black Skimmer (new)', '1.11 m span · 396 tris · max 4');
  addLabel(cam, [2.72, 0.36, 0.5], 'Hermit Crab (new · 3 seeds)', '0.30 m W · 404 tris · max 4');
  return twReport;
};

// Tidewell view 2: Close-up pivot pose matrix for all D-006 §5 album actions.
window.__showTidewellPoses = () => {
  clearScene();
  addFloor(18, 14);

  // Back row: Pelican poses (pile, preen, lift) spaced wide so mid-row skimmers stay clear
  const pA = TW.PIVOT_SAMPLES.pelican.actions;
  addRigInstance('pelican', 0, -2.5, 0, -2.2, 0.35, pA.pile.pitch, pA.pile.roll, pA.pile.act);
  addRigInstance('pelican', 0, -0.45, 0, -2.2, 0.68, pA.preen.pitch, pA.preen.roll, pA.preen.act);
  addRigInstance('pelican', 0, 1.95, 0.28, -2.3, 0.3, pA.lift.pitch, pA.lift.roll, pA.lift.act);

  // Mid row: Black Skimmer poses (skim, bank, roost) cleanly framed below the pelicans
  const sA = TW.PIVOT_SAMPLES.skimmer.actions;
  addRigInstance('skimmer', 0, -1.75, 0.24, 0.25, 0.92, sA.skim.pitch, sA.skim.roll, sA.skim.act);
  addRigInstance('skimmer', 1, 0.05, 0.3, 0.25, 0.56, sA.bank.pitch, sA.bank.roll, sA.bank.act);
  addRigInstance('skimmer', 2, 1.6, 0, 0.25, 0.72, sA.roost.pitch, sA.roost.roll, sA.roost.act);

  // Front row: Hermit Crab close-up poses (wave, scuttle, hide) at honest 1:1 metre scale
  const cA = TW.PIVOT_SAMPLES.hermitCrab.actions;
  addRigInstance('hermitCrab', 0, -0.82, 0, 2.05, -0.32, cA.wave.pitch, cA.wave.roll, cA.wave.act);
  addRigInstance('hermitCrab', 1, -0.05, 0, 2.05, -0.25, cA.scuttle.pitch, cA.scuttle.roll, cA.scuttle.act);
  addRigInstance('hermitCrab', 2, 0.72, cA.hide.yOffset, 2.05, -0.3, cA.hide.pitch, cA.hide.roll, cA.hide.act);

  const cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.05, 100);
  cam.position.set(-0.05, 2.05, 5.15);
  cam.lookAt(-0.05, 0.35, -0.15);
  cam.updateMatrixWorld();
  r.render(scene, cam);

  setBanner(
    'TW3 Tidewell Wildlife — Pivot Samples & Album Action Poses (1:1 m)',
    'All 8 D-006 §5 album actions + crab scuttle driven by PIVOT_SAMPLES via faunaMaterial(true)'
  );
  addLabel(cam, [-2.5, 0.98, -2.2], 'Pelican: pile', 'act=[-0.08, 0, 0, 1]');
  addLabel(cam, [-0.45, 0.98, -2.2], 'Pelican: preen', 'act=[0.64, 0, 0.14, 0.88]');
  addLabel(cam, [1.95, 1.32, -2.3], 'Pelican: lift', 'act=[-0.1, 0, 0.62, 0]');

  addLabel(cam, [-1.75, 0.62, 0.25], 'Skimmer: skim (day)', 'act=[0.44, 1.28, 0.42, 0]');
  addLabel(cam, [0.05, 0.7, 0.25], 'Skimmer: bank (dusk)', 'act=[0.06, 1.28, 0.16, 0.15]');
  addLabel(cam, [1.6, 0.38, 0.25], 'Skimmer: roost (any)', 'act=[-0.04, 0, 0, 1]');

  addLabel(cam, [-0.82, 0.26, 2.05], 'Hermit Crab: wave', 'act=[-0.62, 0, 0, 0]');
  addLabel(cam, [-0.05, 0.26, 2.05], 'Hermit Crab: scuttle', 'act=[-0.1, 0, 1.2, 0.42]');
  addLabel(cam, [0.72, 0.26, 2.05], 'Hermit Crab: hide (tuck)', 'act=[0, -2, 0, 0]');
  return twReport;
};

// Auto-render when opened directly with ?set=tidewell (defaulting to lineup, or ?view=poses).
const params = new URLSearchParams(location.search);
if (params.get('set') === 'tidewell') {
  if (params.get('view') === 'poses') window.__showTidewellPoses();
  else window.__showTidewellLineup();
}
window.__ready = true;
