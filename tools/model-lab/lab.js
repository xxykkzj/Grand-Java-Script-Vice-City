// Standalone previews. The game entry point does not import the lab or its kits.
// Open index.html for Tidewell/Sawgrass kits, or ?set=tidewellfauna (&view=poses) for Tidewell fauna rigs.
import * as THREE from 'three';
import * as sawgrass from '../../src/world/sawgrassModels.js';
import { repairYard, yardHull, fishExchange, netShed, waterTank, quay, gateway, streetLamp, inletLamp } from '../../src/world/tidewellModels.js';
import { shiftHouse, motorCourt, burgerWindow } from '../../src/world/tidewellFronts.js';
import {
  doubleNotchArrowRight, doubleNotchArrowLeft, doubleNotchMarkRight, doubleNotchMarkLeft,
  destinationPanelRight, destinationPanelLeft, wayfindingTextMesh,
} from '../../src/world/wayfindingModels.js';
import {
  sunburstRoom, spinwashRoom, mirabelRoom, openSign, closedSign,
  lifeBoardsMesh, openClosedTextMesh,
} from '../../src/world/lifeModels.js';
import * as tidewellFauna from '../../src/world/tidewellFaunaModels.js';
import { strips, cruiseBoat } from '../../src/vehicles/boatLightModels.js';
import { BOAT_TYPES, AI_TYPES, RENT_TYPES } from '../../src/vehicles/boatmodels.js';
import {
  buildHalcyonLot, buildHalcyonQuay, buildHalcyonBank, halcyonCornerLight,
} from '../../src/world/halcyonModels.js';
import { HALCYON } from '../../src/world/halcyon.js';
import { SPAN_X0, SPAN_Z } from '../../src/world/causewaySpan.js';
import { spanDeck, spanBarriers, spanStructure, spanLamps, spanGlow } from '../../src/world/bridgeModels.js';
import { box, merge, fogU, nightU, pointScaleU } from '../../src/core/util.js';
import { createGlow } from '../../src/world/glow.js';
import { faunaMaterial } from '../../src/actors/parkfauna.js';

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
document.body.appendChild(r.domElement);
const scene = new THREE.Scene();
const sky = new THREE.HemisphereLight('#ffffff', '#62574c', 1.6);
const sun = new THREE.DirectionalLight('#fff4e0', 1.6);
sun.position.set(30, 50, 40);
const fill = new THREE.DirectionalLight('#8ac4f0', 0);
fill.position.set(-20, 18, -22);
scene.add(sky, sun, fill);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const faunaMat = faunaMaterial(true);
const cam = new THREE.PerspectiveCamera(35, 1, 0.05, 4000);
const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const items = new Map(), report = [];

function register(name, build) {
  const group = new THREE.Group();
  let triangles = 0;
  const add = (g, at, glow) => {
    if (!tri(g)) return;
    const mesh = new THREE.Mesh(g, glow ? glowMat : mat);
    if (at) mesh.position.set(...at);
    group.add(mesh);
    triangles += tri(g);
  };
  const addMesh = (mesh) => {
    if (!mesh || !mesh.geometry || !tri(mesh.geometry)) return;
    group.add(mesh);
    triangles += tri(mesh.geometry);
  };
  try {
    const part = build(add, addMesh) || {};
    const bounds = new THREE.Box3().setFromObject(group);
    const size = bounds.getSize(new THREE.Vector3());
    const sizeLabel = size.toArray().map((n) => n.toFixed(1)).join('×');
    report.push([name, Math.round(triangles), sizeLabel]);
    items.set(name, {
      name, group, size: Math.max(size.x, size.z, size.y * 0.6), minX: bounds.min.x, spanX: size.x,
      glows: part.glows || [], panel: part.panel || null, hz: part.hz || 0,
    });
  } catch (error) {
    report.push([name, 'ERROR ' + error.message]);
  }
}

for (const [name, value] of Object.entries(sawgrass)) {
  register(name, (add) => {
    if (typeof value === 'function') add(value(), null, /Glow$/.test(name));
    else for (const [key, build] of Object.entries(value)) {
      if (typeof build === 'function') add(build(), value[key + 'At']);
    }
  });
}

const tidewell = {
  repairYard, yardHull, fishExchange, netShed, waterTank, shiftHouse,
  'shiftHouse2': () => shiftHouse(1), 'shiftHouse3': () => shiftHouse(2), 'shiftHouse4': () => shiftHouse(3),
  motorCourt, burgerWindow, quay: () => quay(), quayLadder: () => quay({ ladder: true }), quayRiprap: () => quay({ riprap: true }),
  gateway, streetLamp, inletLamp,
};
for (const [name, build] of Object.entries(tidewell)) {
  register(name, (add) => {
    const part = build();
    add(part.solid);
    add(part.neon, null, true);
    return part;
  });
}

const wayfinding = {
  doubleNotchArrowRight,
  doubleNotchArrowLeft,
  doubleNotchMarkRight,
  doubleNotchMarkLeft,
  destinationPanelRight,
  destinationPanelLeft,
};
for (const [name, build] of Object.entries(wayfinding)) {
  register(name, (add, addMesh) => {
    const part = build();
    add(part.solid);
    add(part.neon, null, true);
    if (part.panel) {
      const face = wayfindingTextMesh([part.panel]);
      if (face) addMesh(face.mesh);
    }
    return part;
  });
}

const life = {
  sunburstRoom: () => sunburstRoom({ cutaway: true }),
  spinwashRoom: () => spinwashRoom({ cutaway: true }),
  mirabelRoom: () => mirabelRoom({ cutaway: true }),
  openSign,
  closedSign,
};
for (const [name, build] of Object.entries(life)) {
  register(name, (add, addMesh) => {
    const part = build();
    add(part.solid);
    add(part.neon, null, true);
    if (part.props) {
      for (const prop of Object.values(part.props)) add(prop.geometry, prop.at);
    }
    if (part.boards) {
      const board = lifeBoardsMesh(part.boards);
      if (board) addMesh(board.mesh);
    }
    if (part.panel?.kind === 'openClosed') {
      const face = openClosedTextMesh([part.panel]);
      if (face) addMesh(face.mesh);
    }
    return part;
  });
}

// Boat night light strips (A7) overlaid on their actual hulls, plus the 26 m two-deck cruise boat.
const marigoldHull = () => merge([
  box(4, 1.4, 14, 0, 0.1, 0, '#6b3929'), box(3.8, 0.18, 13.6, 0, 0.86, 0, '#bf8553'),
  box(2.6, 1.4, 4.4, 0, 1.60, -2.5, '#eece9f'), box(0.16, 6.3, 0.16, 0, 3.95, 1.1, '#784f35'),
  box(0.14, 4.6, 0.14, 0, 3.1, -5, '#784f35'), box(0.28, 0.30, 0.28, 0, 2.25, 3.1, '#daa551'),
]);
const boatHulls = {
  ...Object.fromEntries(Object.entries({ ...BOAT_TYPES, ...RENT_TYPES, ...AI_TYPES }).map(([k, v]) => [k, v.geo])),
  marigold: marigoldHull,
};
const boatLights = {
  ...Object.fromEntries(Object.keys(boatHulls).map((id) => [`boat_${id}`, () => ({ solid: boatHulls[id](), neon: strips(id) })])),
  cruiseBoatPink: () => { const c = cruiseBoat(0); return { solid: c.solid, neon: c.neon, glows: c.lights }; },
  cruiseBoatCyan: () => { const c = cruiseBoat(1); return { solid: c.solid, neon: c.neon, glows: c.lights }; },
  cruiseBoatAmber: () => { const c = cruiseBoat(2); return { solid: c.solid, neon: c.neon, glows: c.lights }; },
};
for (const [name, build] of Object.entries(boatLights)) {
  register(name, (add) => {
    const part = build();
    add(part.solid);
    add(part.neon, null, true);
    return part;
  });
}

// Halcyon landing models (HC2 / T-037 slice 2): 6 envelopes, corner lights, quays & banks.
const halcyon = {
  ...Object.fromEntries(HALCYON.lots.map((l) => [
    `halcyon_${l.id}`, () => buildHalcyonLot(l, { world: false, aWin: false }),
  ])),
  halcyon_cornerLightWest: () => halcyonCornerLight({ bank: 'west' }),
  halcyon_cornerLightEast: () => halcyonCornerLight({ bank: 'east' }),
  halcyon_westQuay: () => buildHalcyonQuay('west', { world: false, aWin: false }),
  halcyon_eastQuay: () => buildHalcyonQuay('east', { world: false, aWin: false }),
  halcyon_westBank: () => buildHalcyonBank('west', { world: false, aWin: false }),
  halcyon_eastBank: () => buildHalcyonBank('east', { world: false, aWin: false }),
};
for (const [name, build] of Object.entries(halcyon)) {
  register(name, (add) => {
    const part = build();
    add(part.solid);
    add(part.neon, null, true);
    return part;
  });
}
window.__report = report;
window.__items = [...items.keys()];

// Tidewell fauna report (pelican reuse, black skimmer, hermit crab).
const twFaunaReport = [];
{
  const rigs = tidewellFauna.tidewellRigs(0);
  for (const sp of tidewellFauna.SPECIES) {
    const g = rigs[sp];
    g.computeBoundingBox();
    const s = g.boundingBox.getSize(new THREE.Vector3());
    twFaunaReport.push([sp, Math.round(tri(g)), s.x.toFixed(2) + '×' + s.y.toFixed(2) + '×' + s.z.toFixed(2), tidewellFauna.PIVOT_SAMPLES[sp].maxLive]);
    g.dispose();
  }
}
window.__tidewellReport = twFaunaReport;

// Overlay for banners and 3D-projected captions in Tidewell fauna lab views.
const hud = document.createElement('div');
hud.style.cssText = 'position:fixed;inset:0;pointer-events:none;font:12px/1.3 system-ui,Segoe UI,sans-serif;color:#f8fafc';
document.body.appendChild(hud);

let preview, transient = [];
function clearPreview() {
  if (preview) scene.remove(preview);
  for (const resource of transient) resource.dispose();
  transient = [];
  preview = new THREE.Group();
  scene.add(preview);
  hud.innerHTML = '';
}

window.__show = (names, { night = false, quality = 'high', batch = false, rear = false, scaleRef = false } = {}) => {
  clearPreview();
  menu.style.top = '.8rem';
  menu.style.bottom = '';
  scene.background = new THREE.Color(night ? '#18263d' : '#9fc9e8');
  sky.intensity = night ? 0.46 : 1.6;
  sun.intensity = night ? 0.18 : 1.6;
  sun.position.set(30, 50, 40);
  fill.intensity = 0;
  nightU.value = night ? 1 : 0;
  fogU.uFogNear.value = 1000;
  fogU.uFogFar.value = 4000;
  r.setPixelRatio(quality === 'low' ? 0.8 : 1);
  r.setSize(innerWidth, innerHeight);
  pointScaleU.value = r.domElement.height * 0.9;

  let width = 0;
  const parts = [], emissive = [], glows = [], panels = [];
  const bounds = new THREE.Box3();
  for (const name of names) {
    const item = items.get(name);
    if (!item) continue;
    const w = Math.max(item.size, 1);
    const posX = (item.panel && item.panel.kind !== 'openClosed') || /^doubleNotch/.test(name) ? width - item.minX : width + w / 2;
    item.group.position.set(posX, 0, 0);
    bounds.union(new THREE.Box3().setFromObject(item.group));
    if (scaleRef && (item.hz || item.panel?.kind === 'openClosed')) {
      scaleFigure(posX + (item.hz ? 1.55 : 0.72), item.hz ? item.hz + 0.65 : 0);
    }
    if (batch) {
      for (const mesh of item.group.children) {
        if (mesh.userData.wayfindingFace || mesh.userData.lifeBoard || mesh.userData.lifeSignFace) continue;
        const target = mesh.material === glowMat ? emissive : parts;
        target.push(mesh.geometry.clone().translate(item.group.position.x + mesh.position.x, mesh.position.y, mesh.position.z));
      }
      if (item.panel && item.panel.kind !== 'openClosed') panels.push({ panel: item.panel, x: item.group.position.x });
    } else preview.add(item.group);
    for (const [x, y, z, ...rest] of item.glows) glows.push([x + item.group.position.x, y, z, ...rest]);
    width += ((item.panel && item.panel.kind !== 'openClosed') || /^doubleNotch/.test(name) ? Math.max(item.spanX, 1) : w) + 1.2;
  }
  for (const [list, material] of [[parts, mat], [emissive, glowMat]]) {
    if (!list.length) continue;
    const geometry = merge(list);
    transient.push(geometry);
    preview.add(new THREE.Mesh(geometry, material));
  }
  if (panels.length) {
    const textBatch = wayfindingTextMesh(panels);
    if (textBatch) {
      transient.push(textBatch);
      preview.add(textBatch.mesh);
    }
  }
  if (glows.length) {
    const glow = createGlow(preview, glows.length);
    for (const g of glows) glow.add(...g);
    glow.commit();
    transient.push(glow.points.geometry, glow.points.material);
  }
  const size = bounds.getSize(new THREE.Vector3()), centre = bounds.getCenter(new THREE.Vector3());
  cam.fov = 35;
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  const distance = (Math.max(size.x / cam.aspect, size.y, size.z * 0.55) + size.z * 0.35 + 1) * 2;
  const side = rear ? -1 : 1;
  cam.position.set(centre.x + distance * 0.17 * side, centre.y + distance * 0.32, distance * side);
  cam.lookAt(centre);
  r.render(scene, cam);
  window.__draw = { ...r.info.render };
  return width;
};

// ---- Tidewell fauna lineup & pivot-pose views (TW3) ----

function setBanner(title, sub) {
  const b = document.createElement('div');
  b.style.cssText = 'position:absolute;left:0;right:0;top:0;padding:10px 16px;background:rgba(24,36,52,0.92);border-bottom:1px solid rgba(255,255,255,0.12)';
  b.innerHTML = `<div style="font-weight:700;font-size:15px">${title}</div><div style="font-size:11px;color:#cbd5e1">${sub}</div>`;
  hud.appendChild(b);
}

function addLabel(camera, pos, title, sub, dx = 0, dy = -12) {
  const v = new THREE.Vector3(...pos).project(camera);
  const x = (v.x * 0.5 + 0.5) * innerWidth + dx;
  const y = (-v.y * 0.5 + 0.5) * innerHeight + dy;
  const el = document.createElement('div');
  el.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-100%);padding:4px 8px;background:rgba(24,36,52,0.88);border:1px solid rgba(148,163,184,0.35);border-radius:3px;white-space:nowrap`;
  el.innerHTML = `<div style="font-weight:700;font-size:11px">${title}</div><div style="font-size:10px;color:#93c5fd">${sub}</div>`;
  hud.appendChild(el);
}

function addFloor(w = 18, d = 14) {
  const parts = [box(w, 0.04, d, 0, -0.02, 0, '#cfc3a7')];
  for (let z = -6; z <= 6; z += 0.5) parts.push(box(w, 0.004, 0.008, 0, 0.002, z, '#b9ab8d'));
  const g = merge(parts);
  transient.push(g);
  preview.add(new THREE.Mesh(g, mat));
}

// 1.80 m courier reference figure with a 0.2 m tick staff beside it.
function scaleFigure(x, z) {
  const parts = [
    box(0.16, 0.08, 0.24, -0.1, 0.04, 0.02, '#e2ddd2'),
    box(0.16, 0.08, 0.24, 0.1, 0.04, 0.02, '#e2ddd2'),
    box(0.15, 0.64, 0.15, -0.1, 0.4, 0, '#b58d6c'),
    box(0.15, 0.64, 0.15, 0.1, 0.4, 0, '#b58d6c'),
    box(0.38, 0.24, 0.22, 0, 0.84, 0, '#2c415e'),
    box(0.4, 0.48, 0.22, 0, 1.2, 0, '#c86042'),
    box(0.11, 0.46, 0.12, -0.26, 1.18, 0, '#b58d6c'),
    box(0.11, 0.46, 0.12, 0.26, 1.18, 0, '#b58d6c'),
    box(0.24, 0.26, 0.24, 0, 1.59, 0, '#c79e7c'),
    box(0.26, 0.08, 0.26, 0, 1.76, 0, '#1f1b18'),
    box(0.03, 1.8, 0.03, -0.4, 0.9, 0, '#1c2430'),
  ];
  for (let h = 0; h <= 1.801; h += 0.2) {
    parts.push(box(0.11, 0.014, 0.04, -0.4, h, 0, Math.abs(h % 1) < 0.01 || Math.abs(h - 1.8) < 0.01 ? '#d9483b' : '#2f3d4e'));
  }
  const g = merge(parts);
  g.translate(x, 0, z);
  transient.push(g);
  preview.add(new THREE.Mesh(g, mat));
}

function addRigInstance(sp, seed, x, y, z, yaw, pitch, roll, act) {
  const rigs = tidewellFauna.tidewellRigs(seed);
  const geo = rigs[sp];
  for (const [k, g] of Object.entries(rigs)) if (k !== sp) g.dispose();
  geo.setAttribute('aAct', new THREE.InstancedBufferAttribute(new Float32Array(act), 4));
  const mesh = new THREE.InstancedMesh(geo, faunaMat, 1);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
  mesh.setMatrixAt(0, m);
  mesh.frustumCulled = false;
  transient.push(geo);
  preview.add(mesh);
}

function beginFaunaStage({ night = false } = {}) {
  clearPreview();
  menu.style.top = '';
  menu.style.bottom = '.8rem';
  scene.background = new THREE.Color(night ? '#18263d' : '#b6dbf5');
  sky.intensity = night ? 0.5 : 1.45;
  sun.intensity = night ? 0.22 : 1.55;
  sun.position.set(22, 38, 30);
  fill.intensity = night ? 0.15 : 0.45;
  nightU.value = night ? 1 : 0;
  r.setPixelRatio(1);
  r.setSize(innerWidth, innerHeight);
}

window.__showTidewellLineup = (opts = {}) => {
  beginFaunaStage(opts);
  addFloor(16, 12);
  scaleFigure(-2.4, 0);

  const P = tidewellFauna.PIVOT_SAMPLES;
  addRigInstance('pelican', 0, -0.6, 1.05, -0.3, 0.22, -0.18, 0, P.pelican.actions.lift.act);
  addRigInstance('pelican', 0, -0.6, 0.0, 0.45, 0.35, 0, 0, P.pelican.actions.pile.act);

  addRigInstance('skimmer', 0, 1.25, 0.72, -0.1, 0.55, 0.04, 0, P.skimmer.actions.skim.act);
  addRigInstance('skimmer', 2, 1.25, 0.0, 0.45, 0.55, 0, 0, P.skimmer.actions.roost.act);

  addRigInstance('hermitCrab', 0, 2.32, 0.0, 0.5, 0.45, 0, 0, P.hermitCrab.actions.wave.act);
  addRigInstance('hermitCrab', 1, 2.74, 0.0, 0.48, 0.25, 0, 0, P.hermitCrab.actions.scuttle.act);
  addRigInstance('hermitCrab', 2, 3.14, P.hermitCrab.actions.hide.yOffset, 0.5, 0.35, 0, 0, P.hermitCrab.actions.hide.act);

  const side = opts.rear ? -1 : 1;
  cam.fov = 34;
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  cam.position.set(0.35, 1.38, 6.2 * side);
  cam.lookAt(0.35, 0.72, 0.15);
  cam.updateMatrixWorld();
  r.render(scene, cam);
  window.__draw = { ...r.info.render };

  setBanner(
    'TW3 Tidewell Key Wildlife — Full Lineup vs 1.80 m Scale Figure',
    'Grid = 0.5 m · Animated via parkfauna.js faunaMaterial(true) (aPart / aPivot / aAct) · 3 draws, 3,584 / 8,000 max live tris'
  );
  addLabel(cam, [-2.4, 1.9, 0], '1.80 m Figure', 'Scale ref');
  addLabel(cam, [-0.6, 2.02, -0.3], 'Brown Pelican (Sawgrass reuse)', '2.12 m span · 192 tris · max 2');
  addLabel(cam, [1.25, 1.15, -0.1], 'Black Skimmer (new)', '1.11 m span · 396 tris · max 4');
  addLabel(cam, [2.72, 0.36, 0.5], 'Hermit Crab (new · 3 seeds)', '0.30 m W · 404 tris · max 4');
  return twFaunaReport;
};

window.__showTidewellPoses = (opts = {}) => {
  beginFaunaStage(opts);
  addFloor(18, 14);

  const pA = tidewellFauna.PIVOT_SAMPLES.pelican.actions;
  addRigInstance('pelican', 0, -2.5, 0, -2.2, 0.35, pA.pile.pitch, pA.pile.roll, pA.pile.act);
  addRigInstance('pelican', 0, -0.45, 0, -2.2, 0.68, pA.preen.pitch, pA.preen.roll, pA.preen.act);
  addRigInstance('pelican', 0, 1.95, 0.28, -2.3, 0.3, pA.lift.pitch, pA.lift.roll, pA.lift.act);

  const sA = tidewellFauna.PIVOT_SAMPLES.skimmer.actions;
  addRigInstance('skimmer', 0, -1.75, 0.24, 0.25, 0.92, sA.skim.pitch, sA.skim.roll, sA.skim.act);
  addRigInstance('skimmer', 1, 0.05, 0.3, 0.25, 0.56, sA.bank.pitch, sA.bank.roll, sA.bank.act);
  addRigInstance('skimmer', 2, 1.6, 0, 0.25, 0.72, sA.roost.pitch, sA.roost.roll, sA.roost.act);

  const cA = tidewellFauna.PIVOT_SAMPLES.hermitCrab.actions;
  addRigInstance('hermitCrab', 0, -0.82, 0, 1.6, -0.32, cA.wave.pitch, cA.wave.roll, cA.wave.act);
  addRigInstance('hermitCrab', 1, -0.05, 0, 1.6, -0.25, cA.scuttle.pitch, cA.scuttle.roll, cA.scuttle.act);
  addRigInstance('hermitCrab', 2, 0.72, cA.hide.yOffset, 1.6, -0.3, cA.hide.pitch, cA.hide.roll, cA.hide.act);

  const side = opts.rear ? -1 : 1;
  cam.fov = 34;
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  cam.position.set(-0.05, 2.08, 5.25 * side);
  cam.lookAt(-0.05, 0.24, -0.15);
  cam.updateMatrixWorld();
  r.render(scene, cam);
  window.__draw = { ...r.info.render };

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

  addLabel(cam, [-0.82, 0.26, 1.6], 'Hermit Crab: wave', 'act=[-0.62, 0, 0, 0]');
  addLabel(cam, [-0.05, 0.26, 1.6], 'Hermit Crab: scuttle', 'act=[-0.1, 0, 1.2, 0.42]');
  addLabel(cam, [0.72, 0.26, 1.6], 'Hermit Crab: hide (tuck)', 'act=[0, -2, 0, 0]');
  return twFaunaReport;
};

// ---- Halcyon full crossing vista (HC2): both banks in world spacing + arched span context ----
window.__showHalcyonCrossing = ({ night = false, rear = false, bridge = true } = {}) => {
  clearPreview();
  menu.style.top = '.8rem';
  menu.style.bottom = '';
  scene.background = new THREE.Color(night ? '#121e33' : '#9fc9e8');
  sky.intensity = night ? 0.46 : 1.6;
  sun.intensity = night ? 0.18 : 1.6;
  sun.position.set(40, 65, 55);
  fill.intensity = night ? 0.12 : 0.35;
  nightU.value = night ? 1 : 0;
  fogU.uFogNear.value = 1000;
  fogU.uFogFar.value = 4000;
  r.setPixelRatio(1);
  r.setSize(innerWidth, innerHeight);
  pointScaleU.value = r.domElement.height * 0.9;

  const ox = 390, oz = -42; // centre the 52 m canal (x = -390, z = 42) at origin
  const solidParts = [], neonParts = [], glows = [];
  for (const id of ['west', 'east']) {
    const bank = buildHalcyonBank(id, { world: true, aWin: false });
    solidParts.push(bank.solid.translate(ox, 0, oz));
    neonParts.push(bank.neon.translate(ox, 0, oz));
    for (const [gx, gy, gz, hex, size, base] of bank.glows) glows.push([gx + ox, gy, gz + oz, hex, size, base]);
  }
  // Sea surface at WL = -0.6 m + optional bridge arch context so cheek-wall joins read cleanly
  solidParts.push(box(240, 0.08, 160, 0, -0.64, 0, night ? '#10243a' : '#2f7fa3'));
  if (bridge) {
    for (const g of [spanDeck(), spanBarriers(), spanStructure(), spanLamps()]) {
      solidParts.push(g.translate(SPAN_X0 + ox, 0, SPAN_Z + oz));
    }
    neonParts.push(spanGlow().translate(SPAN_X0 + ox, 0, SPAN_Z + oz));
  }
  const sGeo = merge(solidParts), nGeo = merge(neonParts);
  transient.push(sGeo, nGeo);
  preview.add(new THREE.Mesh(sGeo, mat), new THREE.Mesh(nGeo, glowMat));
  if (glows.length) {
    const glow = createGlow(preview, glows.length);
    for (const g of glows) glow.add(...g);
    glow.commit();
    transient.push(glow.points.geometry, glow.points.material);
  }
  const side = rear ? -1 : 1;
  cam.fov = 38;
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  cam.position.set(rear ? 0 : 12, 48, (rear ? 162 : 148) * side);
  cam.lookAt(0, 14, -4);
  r.render(scene, cam);
  window.__draw = { ...r.info.render };
  return window.__draw;
};

const menu = document.createElement('form');
menu.style.cssText = 'position:fixed;top:.8rem;left:.8rem;padding:.7rem;background:#18263d;color:#f7eee2;font:14px system-ui;max-width:90vw';
menu.innerHTML = `<label>Model <select name="model"></select></label>
  <label><input name="night" type="checkbox"> Night</label>
  <label><input name="rear" type="checkbox"> Rear view</label>
  <output></output>`;
document.body.appendChild(menu);
const model = menu.elements.model;
model.add(new Option('Tidewell kit', 'all-tidewell'));
model.add(new Option('Sawgrass kit', 'all-sawgrass'));
model.add(new Option('Wayfinding kit', 'all-wayfinding'));
model.add(new Option('Life kit (LC3)', 'all-life'));
model.add(new Option('Boat lights · fleet', 'all-boats'));
model.add(new Option('Boat lights · cruise (3 seeds)', 'all-cruise'));
model.add(new Option('Tidewell fauna · lineup', 'fauna-lineup'));
model.add(new Option('Tidewell fauna · poses', 'fauna-poses'));
model.add(new Option('Halcyon kit · crossing (HC2)', 'halcyon-crossing'));
model.add(new Option('Halcyon kit · 6 lots', 'all-halcyon-lots'));
model.add(new Option('Halcyon kit · west & east banks', 'all-halcyon-banks'));
for (const [kit, names] of [['Tidewell', Object.keys(tidewell)], ['Sawgrass', Object.keys(sawgrass)], ['Wayfinding', Object.keys(wayfinding)], ['Life', Object.keys(life)], ['Boat lights', Object.keys(boatLights)], ['Halcyon', Object.keys(halcyon)]]) {
  const group = document.createElement('optgroup');
  group.label = kit;
  for (const name of names) group.appendChild(new Option(name, name));
  model.appendChild(group);
}
const refresh = () => {
  const opts = { night: menu.elements.night.checked, rear: menu.elements.rear.checked };
  if (model.value === 'fauna-lineup') window.__showTidewellLineup(opts);
  else if (model.value === 'fauna-poses') window.__showTidewellPoses(opts);
  else if (model.value === 'halcyon-crossing') window.__showHalcyonCrossing(opts);
  else {
    const names = {
      'all-tidewell': Object.keys(tidewell),
      'all-sawgrass': Object.keys(sawgrass),
      'all-wayfinding': Object.keys(wayfinding),
      'all-life': Object.keys(life),
      'all-boats': Object.keys(boatHulls).map((id) => `boat_${id}`),
      'all-cruise': ['cruiseBoatPink', 'cruiseBoatCyan', 'cruiseBoatAmber'],
      'all-halcyon-lots': HALCYON.lots.map((l) => `halcyon_${l.id}`),
      'all-halcyon-banks': ['halcyon_westBank', 'halcyon_eastBank'],
    }[model.value] || [model.value];
    window.__show(names, { ...opts, scaleRef: model.value === 'all-life' || model.value in life });
  }
  const { calls, triangles } = window.__draw;
  menu.querySelector('output').textContent = `${calls} calls · ${triangles} triangles`;
};
menu.addEventListener('change', refresh);
addEventListener('resize', refresh);

const params = new URLSearchParams(location.search);
if (params.get('set') === 'tidewellfauna') {
  model.value = params.get('view') === 'poses' ? 'fauna-poses' : 'fauna-lineup';
} else if (params.get('set') === 'life') {
  model.value = params.get('view') || 'all-life';
} else if (params.get('set') === 'boatlights') {
  model.value = params.get('view') === 'cruise' ? 'all-cruise' : 'all-boats';
  menu.elements.night.checked = true;
} else if (params.get('set') === 'halcyon') {
  model.value = params.get('view') || 'halcyon-crossing';
  if (params.get('night') === '1') menu.elements.night.checked = true;
  if (params.get('rear') === '1') menu.elements.rear.checked = true;
}
refresh();
window.__ready = true;
