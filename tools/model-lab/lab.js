// Model lab: lays out every export of src/world/sawgrassModels.js on a grid, assembles animated parts at
// their *At offsets, prints triangle counts. Build: node tools/model-lab/build.mjs, open /tmp/lab/index.html
import * as THREE from 'three';
import * as M from '../../src/world/sawgrassModels.js';

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight); document.body.appendChild(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#9fc9e8');
scene.add(new THREE.HemisphereLight('#ffffff', '#556644', 1.6));
const sun = new THREE.DirectionalLight('#fff4e0', 1.6); sun.position.set(30, 50, 40); scene.add(sun);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const items = []; const report = [];
for (const [name, v] of Object.entries(M)) {
  const grp = new THREE.Group(); let t = 0;
  const add = (g, at, glow) => { const m = new THREE.Mesh(g, glow ? glowMat : mat); if (at) m.position.set(...at); grp.add(m); t += tri(g); };
  try {
    if (typeof v === 'function') add(v(), null, /Glow$/.test(name));
    else if (v && typeof v === 'object') for (const [k, f] of Object.entries(v)) if (typeof f === 'function') add(f(), v[k + 'At']);
  } catch (e) { report.push([name, 'ERROR ' + e.message]); continue; }
  const b = new THREE.Box3().setFromObject(grp), s = b.getSize(new THREE.Vector3());
  report.push([name, Math.round(t), s.x.toFixed(1) + '×' + s.y.toFixed(1) + '×' + s.z.toFixed(1)]);
  items.push({ name, grp, size: Math.max(s.x, s.z, s.y * 0.6) });
}
window.__report = report; window.__items = items.map((i) => i.name);
// layout helper callable from the test: show a subset in a row and frame it
window.__show = (names) => {
  for (const c of [...scene.children]) if (c.isGroup) scene.remove(c);
  let x = 0; const sel = items.filter((i) => names.includes(i.name)); let H = 0;
  for (const i of sel) { const w = Math.max(i.size, 1); i.grp.position.set(x + w / 2, 0, 0); scene.add(i.grp); x += w + 1.2; H = Math.max(H, new THREE.Box3().setFromObject(i.grp).getSize(new THREE.Vector3()).y); }
  const cam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 2000);
  const d = Math.max(x * 0.95, H * 2.2); cam.position.set(x / 2, H * 0.55 + d * 0.28, d); cam.lookAt(x / 2, H * 0.4, 0);
  r.render(scene, cam); return x;
};
