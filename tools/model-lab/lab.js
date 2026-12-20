// Standalone previews. The game entry point does not import the lab or its kits.
import * as THREE from 'three';
import * as sawgrass from '../../src/world/sawgrassModels.js';
import { repairYard, yardHull, fishExchange, netShed, waterTank, quay, gateway, streetLamp, inletLamp } from '../../src/world/tidewellModels.js';
import { shiftHouse, motorCourt, burgerWindow } from '../../src/world/tidewellFronts.js';
import {
  doubleNotchArrowRight, doubleNotchArrowLeft, doubleNotchMarkRight, doubleNotchMarkLeft,
  destinationPanelRight, destinationPanelLeft, wayfindingTextMesh,
} from '../../src/world/wayfindingModels.js';
import { merge, fogU, nightU, pointScaleU } from '../../src/core/util.js';
import { createGlow } from '../../src/world/glow.js';

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
document.body.appendChild(r.domElement);
const scene = new THREE.Scene();
const sky = new THREE.HemisphereLight('#ffffff', '#62574c', 1.6);
const sun = new THREE.DirectionalLight('#fff4e0', 1.6);
sun.position.set(30, 50, 40);
scene.add(sky, sun);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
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
      glows: part.glows || [], panel: part.panel || null,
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
window.__report = report;
window.__items = [...items.keys()];

let preview, transient = [];
window.__show = (names, { night = false, quality = 'high', batch = false, rear = false } = {}) => {
  if (preview) scene.remove(preview);
  for (const resource of transient) resource.dispose();
  transient = [];
  preview = new THREE.Group();
  scene.add(preview);
  scene.background = new THREE.Color(night ? '#18263d' : '#9fc9e8');
  sky.intensity = night ? 0.46 : 1.6;
  sun.intensity = night ? 0.18 : 1.6;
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
    const posX = item.panel || /^doubleNotch/.test(name) ? width - item.minX : width + w / 2;
    item.group.position.set(posX, 0, 0);
    bounds.union(new THREE.Box3().setFromObject(item.group));
    if (batch) {
      for (const mesh of item.group.children) {
        if (mesh.userData.wayfindingFace) continue;
        const target = mesh.material === glowMat ? emissive : parts;
        target.push(mesh.geometry.clone().translate(item.group.position.x + mesh.position.x, mesh.position.y, mesh.position.z));
      }
      if (item.panel) panels.push({ panel: item.panel, x: item.group.position.x });
    } else preview.add(item.group);
    for (const [x, y, z, ...rest] of item.glows) glows.push([x + item.group.position.x, y, z, ...rest]);
    width += (item.panel || /^doubleNotch/.test(name) ? Math.max(item.spanX, 1) : w) + 1.2;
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
for (const [kit, names] of [['Tidewell', Object.keys(tidewell)], ['Sawgrass', Object.keys(sawgrass)], ['Wayfinding', Object.keys(wayfinding)]]) {
  const group = document.createElement('optgroup');
  group.label = kit;
  for (const name of names) group.appendChild(new Option(name, name));
  model.appendChild(group);
}
const refresh = () => {
  const names = {
    'all-tidewell': Object.keys(tidewell),
    'all-sawgrass': Object.keys(sawgrass),
    'all-wayfinding': Object.keys(wayfinding),
  }[model.value] || [model.value];
  window.__show(names, { night: menu.elements.night.checked, rear: menu.elements.rear.checked });
  const { calls, triangles } = window.__draw;
  menu.querySelector('output').textContent = `${calls} calls · ${triangles} triangles`;
};
menu.addEventListener('change', refresh);
addEventListener('resize', refresh);
refresh();
