// The Cherry Dream Tree: a landmark tree in Fernwood Park (Solano Key), built from a drawing by the game's
// creator: a short dark-brown trunk splitting into a few branches, a round crown of ten puffy pastel clusters
// (mint, lime, warm yellow, pink, teal) each with a thick bright-blue outline, orange crescents and pale-blue
// swooshes painted on, a scribbled cotton texture, pairs of glossy red cherries hanging from them, a warm golden
// halo round the crown at night and clumps of bright green grass round the base.
//
// Cost: the whole tree (trunk, branches, outlines, clusters, accents, cherries, grass, the plaque) is ONE mesh with
// one material (~7k triangles); the outlines are inverted hulls (a slightly larger shell with its winding flipped,
// so with ordinary back-face culling only its far side shows, as a rim round each lobe and branch). The halo (a
// billboard pushed behind the crown) and the light motes (a few points) are drawn only from dusk to dawn, so it is
// one draw call by day and three at night. The crown sways and the cherries swing in the vertex shader, only while
// the camera is within ~160 m; the picked pair shrinks away and grows back through a uniform (game: cherrytree
// part below, createCherryTree). Benches, a lusher lawn ring and a gravel path are part of the key's own meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, timeU, nightU, pointScaleU, fogU, FOG_PARS, reducedMotion, clamp } from '../core/util.js';
import { lampPatch } from './lamplight.js';
import { shadowTag } from './shadows.js';
import { footprint } from './layout.js';
import { texScale, quality } from '../core/quality.js';
import { CHERRY_TREE } from './key.js';

// where it stands (world/key.js CHERRY_TREE): the west lawn of Fernwood Park, between the main path and Halcyon
// Avenue's hedge. The crown's front (the side with most cherries) looks back down the spur path to the main path.
export { CHERRY_TREE };
export const CHERRY_PAIRS = 8;
const KIND = { trunk: 0, leaf: 1, line: 2, accent: 3, cherry: 4, stem: 5, grass: 6, plaque: 7 };
const BLUE = '#2f7bff', ORANGE = '#ffa62e', PALE = '#a8c8ff', BARK = '#4a2c1c', RED = '#d4162a', STEM = '#3a1c10';
// the clusters as drawn: [x, y, z, radius, colour] in the tree's frame (+z = its front)
const CLUSTERS = [
  [0.0, 7.0, -0.2, 1.85, '#9cefc8'],  // top: mint
  [-1.85, 6.25, 0.6, 1.6, '#f5d052'], // upper left: warm yellow
  [1.95, 6.15, 0.4, 1.65, '#f49ad4'], // upper right: pink
  [-3.0, 5.0, -0.3, 1.5, '#cdeb6e'],  // left: lime
  [3.1, 4.95, -0.4, 1.5, '#f7d35e'],  // right: yellow
  [-1.75, 4.35, 1.5, 1.55, '#f28ccc'], // lower left: pink
  [0.1, 5.15, 1.9, 1.5, '#c6e66a'],   // middle front: lime
  [1.85, 4.35, 1.4, 1.55, '#86e8e2'], // lower right: teal
  [-1.3, 5.25, -2.1, 1.55, '#8fe6d6'], // back left: teal
  [1.4, 5.45, -2.0, 1.55, '#f2a0d6'], // back right: pink
];
const CC = new THREE.Vector3(0, 5.4, 0);
// which clusters carry a pair of cherries (all round, most of them at the front)
const PAIR_ON = [1, 2, 3, 5, 6, 7, 8, 9];

// ---- geometry helpers: every piece ends up non-indexed with position, normal, color, aKind, aPh, aCh, aUv
const col = new THREE.Color();
function fin(geo, hex, kind, ph = 0, ch = null) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  const n = g.attributes.position.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  const c = new Float32Array(n * 3), k = new Float32Array(n).fill(kind), p = new Float32Array(n).fill(ph), h = new Float32Array(n * 4), uv = new Float32Array(n * 2);
  col.set(hex);
  for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; h[i * 4 + 3] = -1; }
  if (ch) for (let i = 0; i < n; i++) { h[i * 4] = ch[0]; h[i * 4 + 1] = ch[1]; h[i * 4 + 2] = ch[2]; h[i * 4 + 3] = ch[3]; }
  if (g.attributes.uv && kind === KIND.plaque) uv.set(g.attributes.uv.array);
  if (g.attributes.uv) g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('aKind', new THREE.BufferAttribute(k, 1));
  g.setAttribute('aPh', new THREE.BufferAttribute(p, 1));
  g.setAttribute('aCh', new THREE.BufferAttribute(h, 4));
  g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2));
  return g;
}
// turn a closed shape inside out (swap two corners of every triangle, flip the normals): the inverted hull
function flip(g) {
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name], s = a.itemSize, arr = a.array;
    for (let t = 0; t < a.count; t += 3) for (let j = 0; j < s; j++) { const i1 = (t + 1) * s + j, i2 = (t + 2) * s + j, v = arr[i1]; arr[i1] = arr[i2]; arr[i2] = v; }
  }
  const nr = g.attributes.normal.array;
  for (let i = 0; i < nr.length; i++) nr[i] = -nr[i];
  return g;
}
// a rod (cylinder) from a to b, radius r0 at a and r1 at b
const UPV = new THREE.Vector3(0, 1, 0);
function rod(a, b, r0, r1, seg = 6, open = true) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, open);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UPV, d.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}
// an orthonormal pair perpendicular to n
function basis(n) {
  const ref = Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UPV;
  const u = new THREE.Vector3().crossVectors(ref, n).normalize(), v = new THREE.Vector3().crossVectors(n, u).normalize();
  return [u, v];
}
// a painted stroke lying on a sphere (centre c, radius R): an arc of the small circle of angular radius rho round
// the direction m, from angle a0 over span, width w (tapered at both ends: a crescent), lifted a little off it
function stroke(c, R, m, rho, a0, span, w, N = 9, lift = 0.05) {
  const [u, v] = basis(m), pos = [], nor = [];
  const dir = (th, rr) => new THREE.Vector3().copy(m).multiplyScalar(Math.cos(rr)).addScaledVector(u, Math.cos(th) * Math.sin(rr)).addScaledVector(v, Math.sin(th) * Math.sin(rr)).normalize();
  const rows = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, th = a0 + span * t, hw = (w / 2) * Math.pow(Math.sin(PI * (0.04 + 0.92 * t)), 0.7) / R;
    rows.push([dir(th, rho - hw), dir(th, rho + hw)]);
  }
  const P = (d) => new THREE.Vector3().copy(d).multiplyScalar(R + lift).add(c);
  const tri = (d0, d1, d2) => {
    let p0 = P(d0), p1 = P(d1), p2 = P(d2);
    const nn = new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(p1, p0), new THREE.Vector3().subVectors(p2, p0));
    if (nn.dot(d0) < 0) { const q = p1; p1 = p2; p2 = q; const dd = d1; d1 = d2; d2 = dd; }
    for (const [p, d] of [[p0, d0], [p1, d1], [p2, d2]]) { pos.push(p.x, p.y, p.z); nor.push(d.x, d.y, d.z); }
  };
  for (let i = 0; i < N; i++) { const [a, b] = rows[i], [c2, d] = rows[i + 1]; tri(a, b, d); tri(a, d, c2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
// one chunky grass blade (a kinked, tapering strip), both faces
function blade(x, z, ang, h, lean, w, hex, out) {
  const fx = Math.cos(ang), fz = Math.sin(ang), sx = -fz, sz = fx;          // leaning towards (fx, fz), wide along (sx, sz)
  const p = (a, y, l) => [x + sx * a + fx * l, y, z + sz * a + fz * l];
  const BL = p(-w / 2, 0, 0), BR = p(w / 2, 0, 0), ML = p(-w * 0.32, h * 0.55, lean * 0.35), MR = p(w * 0.32, h * 0.55, lean * 0.35), T = p(0, h, lean);
  const tris = [[BL, BR, MR], [BL, MR, ML], [ML, MR, T]];
  const pos = [];
  for (const [a, b, c] of tris) pos.push(...a, ...b, ...c, ...a, ...c, ...b);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  out.push(fin(g, hex, KIND.grass));
}

// the plaque's face: painted once into a small canvas
function plaqueTexture() {
  const k = texScale(), cv = document.createElement('canvas');
  cv.width = 512 * k; cv.height = 256 * k;
  const g = cv.getContext('2d');
  g.scale(k, k);
  g.fillStyle = '#2a1640'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#e8c070'; g.lineWidth = 10; g.strokeRect(12, 12, 488, 232);
  g.strokeStyle = '#2f7bff'; g.lineWidth = 4; g.strokeRect(26, 26, 460, 204);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffe9b0'; g.font = 'italic 800 50px Georgia, "Times New Roman", serif';
  g.fillText('The Cherry Dream Tree', 256, 92, 440);
  g.fillStyle = '#f7b8e0'; g.font = 'italic 600 26px Georgia, "Times New Roman", serif';
  g.fillText("from a drawing by the game's creator", 256, 150, 440);
  // two little cherries
  for (const [x, c] of [[236, '#d4162a'], [276, '#e0203a']]) { g.fillStyle = c; g.beginPath(); g.arc(x, 200, 11, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 4, 196, 3, 0, 6.3); g.fill(); }
  g.strokeStyle = '#7a4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(236, 190); g.quadraticCurveTo(250, 170, 256, 166); g.quadraticCurveTo(262, 172, 276, 190); g.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// the tree's geometry in its own frame (base at the origin, +z its front); also the cherry pairs' pivots
function buildTreeGeometry(lo = false) {
  const G = [], pairs = [];
  // --- trunk: short, a little flared at the foot, an inverted-hull outline and a few blue strokes up it
  {
    const t = new THREE.CylinderGeometry(0.4, 0.56, 3.3, 10, 3, true); t.translate(0, 1.65, 0);
    const p = t.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.35 * Math.max(0, 1 - y / 0.9) ** 2; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    t.computeVertexNormals();
    const sh = t.clone();
    { const q = sh.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z) || 1; q.setX(i, x * (r + 0.075) / r); q.setZ(i, z * (r + 0.075) / r); } }
    G.push(fin(t, BARK, KIND.trunk), fin(flip(sh.toNonIndexed()), BLUE, KIND.line));
    // strokes up the bark (as the drawing has them inside the trunk)
    for (const [a, y0, y1, lean] of [[0.35, 0.05, 2.9, 0.1], [2.5, 0.1, 2.7, -0.12], [4.3, 0.2, 3.0, 0.06], [-0.5, 0.6, 2.4, 0.0]]) {
      const r = 0.47, ax = Math.sin(a), az = Math.cos(a);
      const k0 = 1 + 0.35 * Math.max(0, 1 - y0 / 0.9) ** 2;
      const s = rod(new THREE.Vector3(ax * r * k0 * 1.04, y0, az * r * k0 * 1.04), new THREE.Vector3(ax * 0.43 + lean * az, y1, az * 0.43 - lean * ax), 0.045, 0.035, 4);
      G.push(fin(s, BLUE, KIND.line));
    }
  }
  // --- branches: from the top of the trunk up into the crown (their tips vanish in the clusters)
  const B0 = new THREE.Vector3(0, 2.7, 0);
  for (const [x, y, z] of [[-1.6, 4.3, 1.1], [1.65, 4.3, 1.0], [0.1, 4.9, 1.4], [-0.7, 4.7, -1.5], [0.9, 4.8, -1.4], [-2.4, 4.6, -0.2], [2.5, 4.5, -0.3]]) {
    const b = new THREE.Vector3(x, y, z);
    const g = rod(B0, b, 0.26, 0.12, 6, true), s = rod(B0, b, 0.26 + 0.07, 0.12 + 0.07, 6, true);
    G.push(fin(g, BARK, KIND.trunk), fin(flip(s.toNonIndexed()), BLUE, KIND.line));
  }
  // --- the clusters: a core and five rim lobes, squashed a little; each lobe with its blue shell
  const SEG = lo ? [6, 4] : [6, 5], SSEG = lo ? [5, 4] : [5, 4], TH = 0.22, SY = 0.86;
  CLUSTERS.forEach(([x, y, z, R, hex], ci) => {
    const C = new THREE.Vector3(x, y, z), n = new THREE.Vector3().subVectors(C, CC);
    if (n.lengthSq() < 0.01) n.set(0, 1, 0);
    n.normalize();
    const [u, v] = basis(n), ph = ci * 1.37 + 0.4;
    const lobes = [[C.clone(), R * 0.74]];
    for (let k = 0; k < 5; k++) {
      const a = k * PI * 2 / 5 + ci * 0.7;
      lobes.push([C.clone().addScaledVector(u, Math.cos(a) * R * 0.6).addScaledVector(v, Math.sin(a) * R * 0.6).addScaledVector(n, -0.08 * R), R * (0.47 + 0.06 * ((k + ci) % 3))]);
    }
    for (const [p, r] of lobes) {
      G.push(fin(new THREE.SphereGeometry(1, SEG[0], SEG[1]).scale(r, r * SY, r).translate(p.x, p.y, p.z), hex, KIND.leaf, ph));
      G.push(fin(flip(new THREE.SphereGeometry(1, SSEG[0], SSEG[1]).scale(r + TH, r * SY + TH, r + TH).translate(p.x, p.y, p.z).toNonIndexed()), BLUE, KIND.line, ph));
    }
    // painted accents on the core's outer face: an orange crescent low along the edge, a pale-blue swoosh higher up
    const Rc = R * 0.74;
    const lift = (d, t) => new THREE.Vector3().copy(n).addScaledVector(d, t).normalize();
    // (the core is squashed: a stroke lies on a sphere of the core's mean radius, lifted enough to clear it)
    const cs = new THREE.Vector3(C.x, C.y, C.z);
    G.push(fin(stroke(cs, Rc * 0.93, lift(v, -0.2), 0.5, PI * 0.95 + (ci % 3) * 0.35, PI * 0.66, 0.34, 9, 0.13), ORANGE, KIND.accent, ph));
    G.push(fin(stroke(cs, Rc * 0.93, lift(v, 0.28).addScaledVector(u, (ci % 2 ? 0.15 : -0.15)).normalize(), 0.26, ci * 1.1, PI * 1.15, 0.22, 8, 0.13), PALE, KIND.accent, ph));
    // a pair of cherries: two stems from a pivot on the lower outer side, glossy red balls hanging below
    const pi = PAIR_ON.indexOf(ci);
    if (pi >= 0) {
      const d = new THREE.Vector3().copy(n).multiplyScalar(1.0).add(new THREE.Vector3(0, -0.75, 0)).normalize();
      const piv = C.clone().addScaledVector(d, Rc * 0.95 + 0.12);
      piv.y = Math.min(piv.y, C.y - 0.2);
      const out = new THREE.Vector3(n.x, 0, n.z).normalize(), side = new THREE.Vector3(-out.z, 0, out.x);
      const ch = [piv.x, piv.y, piv.z, pi];
      for (const s of [-1, 1]) {
        const b = piv.clone().addScaledVector(side, s * 0.16).addScaledVector(out, 0.1).add(new THREE.Vector3(0, -0.46 - (s > 0 ? 0.06 : 0), 0));
        G.push(fin(rod(piv, b.clone().add(new THREE.Vector3(0, 0.1, 0)), 0.022, 0.018, 3, true), STEM, KIND.stem, ph, ch));
        G.push(fin(new THREE.SphereGeometry(0.15, lo ? 5 : 6, 4).scale(1, 0.92, 1).translate(b.x, b.y, b.z), s > 0 ? RED : '#e01e34', KIND.cherry, ph, ch));
      }
      G.push(fin(new THREE.SphereGeometry(0.05, 4, 3).translate(piv.x, piv.y, piv.z), STEM, KIND.stem, ph, ch));
      pairs.push({ i: pi, cluster: ci, x: piv.x, y: piv.y, z: piv.z });
    }
  });
  // --- fairy lights: thin dark wires spiralling up the trunk and three main branches, and garlands draped in
  // loose loops between the clusters; the bulbs along them are a points object (addCherryTree), here only their spots
  const bulbs = [];
  {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const trunkR = (y) => (0.56 + (0.4 - 0.56) * y / 3.3) * (1 + 0.35 * Math.max(0, 1 - y / 0.9) ** 2);
    const strings = [];
    // round the trunk: four turns from knee height to the fork
    { const L = []; for (let i = 0; i <= 30; i++) { const t = i / 30, y = 0.45 + t * 2.3, a = t * PI * 8 + 0.4, r = trunkR(y) + 0.045; L.push(V(Math.sin(a) * r, y, Math.cos(a) * r)); } strings.push(L); }
    // up three branches (front left, front right, back): a looser spiral along each
    for (const [x, y, z, a0] of [[-1.6, 4.3, 1.1, 0], [1.65, 4.3, 1.0, 2], [-0.7, 4.7, -1.5, 4]]) {
      const A = V(0, 2.75, 0), B = V(x, y, z), d = B.clone().sub(A).normalize(), [u, v] = basis(d), L = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12, a = a0 + t * PI * 4, r = 0.26 + (0.12 - 0.26) * t + 0.05; L.push(A.clone().lerp(B, t * 0.92).addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r)); }
      strings.push(L);
    }
    // garlands: from the outer face of one cluster to the next, sagging in a loose loop and pushed out of the crown
    const face = (ci, side) => {
      const [x, y, z, R] = CLUSTERS[ci], C = V(x, y, z), n = C.clone().sub(CC).normalize();
      return C.addScaledVector(new THREE.Vector3(n.x, -0.35, n.z).normalize(), R * 0.78).addScaledVector(new THREE.Vector3(-n.z, 0, n.x).normalize(), side * R * 0.35);
    };
    for (const [i, j] of [[5, 6], [6, 7], [3, 5], [7, 4], [1, 2], [8, 3], [4, 9], [9, 8], [1, 3], [2, 4]]) {
      const a = face(i, 1), b = face(j, -1), L = [], N = 9, out = a.clone().add(b).multiplyScalar(0.5).sub(CC).setY(0).normalize();
      for (let k = 0; k <= N; k++) { const t = k / N, sg = Math.sin(PI * t); L.push(a.clone().lerp(b, t).add(V(0, -0.75 * sg, 0)).addScaledVector(out, 0.45 * sg)); }
      strings.push(L);
    }
    for (const L of strings) {
      let along = 0, acc = 0.15;
      for (let k = 0; k < L.length - 1; k++) {
        const a = L[k], b = L[k + 1], len = a.distanceTo(b);
        G.push(fin(rod(a, b, 0.016, 0.016, 3, true), '#2a2030', KIND.stem));
        for (acc -= len; acc <= 0; acc += 0.27) { const p = b.clone().lerp(a, -acc / len); bulbs.push([p.x, p.y, p.z, along + len + acc]); }
        along += len;
      }
    }
  }
  // --- grass: chunky blades in clumps round the base (thick near the trunk, as drawn) and a ring at the clearing's edge
  {
    const GR = ['#3fdc5a', '#2fb84a', '#5ae86e', '#1f9a3c'];
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const clump = (cx, cz, sc = 1) => {
      const n = 4 + Math.floor(rnd() * 2);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * PI * 2 + rnd() * 0.8;
        blade(cx + Math.cos(a) * 0.08, cz + Math.sin(a) * 0.08, a, (0.5 + rnd() * 0.35) * sc, (0.22 + rnd() * 0.2) * sc, 0.2 * sc, GR[(k + Math.floor(rnd() * 4)) % 4], G);
      }
    };
    for (let k = 0; k < 18; k++) { const a = k * 2.399 + 0.3, r = 0.85 + (k % 6) * 0.42 + rnd() * 0.3; clump(Math.cos(a) * r, Math.sin(a) * r, 1.05); }
    if (!lo) for (let k = 0; k < 14; k++) {
      const a = (k / 14) * PI * 2 + 0.2;
      if (Math.abs(Math.sin(a) - 1) < 0.08) continue;                   // the spur path comes in at the front
      const r = CHERRY_TREE.ring + 1.9 + rnd() * 0.5; clump(Math.cos(a) * r, Math.sin(a) * r, 0.9);
    }
  }
  return { geo: mergeGeometries(G, false), pairs, bulbs };
}

// the plaque on its post (in the tree's frame, at the front by the spur path, facing down it)
function plaqueGeometry() {
  const G = [], px = 1.3, pz = 8.4;
  G.push(fin(new THREE.BoxGeometry(0.1, 0.85, 0.1).translate(px, 0.42, pz), '#3b3350', KIND.trunk));
  const back = new THREE.BoxGeometry(1.05, 0.56, 0.06); back.rotateX(-0.6); back.translate(px, 0.98, pz + 0.02);
  G.push(fin(back, '#c9a46a', KIND.trunk));
  const face = new THREE.PlaneGeometry(0.96, 0.48); face.rotateX(-0.6); face.translate(px, 0.98, pz + 0.02);
  // the face looks up and along +z: lift it just off the brass plate
  face.translate(0, Math.cos(0.6) * 0.035, Math.sin(0.6) * 0.035);
  G.push(fin(face, '#ffffff', KIND.plaque));
  return G;
}

// ---------------------------------------------------------------- the world part (called by keyCity.buildKey)
// S: the key's solid parts (benches go there), bx: its box helper, P: the colliders, glows: glow sprites
export function addCherryTree({ S, P, glows, bx, group }) {
  const T = CHERRY_TREE, sy = Math.sin(T.yaw), cy = Math.cos(T.yaw);
  const toWorld = (lx, lz) => [T.x + cy * lx + sy * lz, T.z - sy * lx + cy * lz];
  const hi = buildTreeGeometry(false), loG = buildTreeGeometry(true);
  const plq = plaqueGeometry();
  const geoHi = mergeGeometries([hi.geo, ...plq.map((g) => g.clone())], false), geoLo = mergeGeometries([loG.geo, ...plq], false);
  hi.geo.dispose(); loG.geo.dispose();
  for (const g of [geoHi, geoLo]) g.computeBoundingSphere();

  // ---- the material: Lambert + lamp light, the sway, the cherries, outlines / scribbles / glow by kind
  const grow = new Array(CHERRY_PAIRS).fill(1);
  const U = { uTime: timeU, uNear: { value: 1 }, uGrow: { value: grow }, uPlq: { value: plaqueTexture() }, uMove: { value: reducedMotion ? 0.35 : 1 } };
  const mat = shadowTag(new THREE.MeshLambertMaterial({ vertexColors: true }), true, true);
  mat.customProgramCacheKey = () => 'cherry-tree';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    lampPatch(sh);
    sh.vertexShader = `attribute float aKind, aPh; attribute vec4 aCh; attribute vec2 aUv; uniform float uTime, uNear, uMove; uniform float uGrow[${CHERRY_PAIRS}];
      varying float vKind; varying vec3 vOP; varying vec2 vUv2;\n` + sh.vertexShader.replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
      vKind = aKind; vOP = position; vUv2 = aUv;
      float mv = uNear * uMove;
      if (aCh.w > -0.5) {
        vec3 pv = aCh.xyz; float g = uGrow[int(aCh.w + 0.5)];
        transformed = pv + (transformed - pv) * g;
        float hang = max(pv.y - transformed.y, 0.0);
        transformed.x += sin(uTime * 1.9 + aCh.w * 1.7) * 0.22 * hang * mv;
        transformed.z += cos(uTime * 1.45 + aCh.w * 2.3) * 0.14 * hang * mv;
      }
      if (aKind > 5.5 && aKind < 6.5) {
        float gy = max(position.y, 0.0);
        transformed.x += sin(uTime * 2.1 + position.x * 2.7 + position.z * 1.9) * 0.08 * gy * mv;
        transformed.z += cos(uTime * 1.7 + position.x * 1.3 - position.z * 2.2) * 0.06 * gy * mv;
      } else if (aKind < 6.5) {
        float s = smoothstep(2.4, 9.0, position.y) * mv;
        transformed.x += (sin(uTime * 0.75) * 0.16 + sin(uTime * 1.35 + aPh) * 0.05) * s;
        transformed.z += (cos(uTime * 0.6 + 0.7) * 0.11 + cos(uTime * 1.2 + aPh * 1.3) * 0.045) * s;
        transformed.y += sin(uTime * 1.1 + aPh) * 0.03 * s;
      }`);
    sh.fragmentShader = `uniform sampler2D uPlq; varying float vKind; varying vec3 vOP; varying vec2 vUv2;\n` + sh.fragmentShader.replace('#include <opaque_fragment>', /* glsl */`
      {
        float k = vKind;
        if (k > 0.5 && k < 1.5) {
          // the cotton scribble: two families of wobbly loops in a lighter shade of the cluster's colour
          vec3 p = vOP * 3.4;
          float s1 = sin(dot(p, vec3(4.1, 3.3, 3.7)) + 2.6 * sin(dot(p, vec3(-2.7, 4.3, 2.1))));
          float s2 = sin(dot(p, vec3(-3.3, 3.9, -3.1)) + 2.6 * sin(dot(p, vec3(2.9, -2.2, 4.4))));
          float sc = max(smoothstep(0.93, 0.995, abs(s1)), smoothstep(0.93, 0.995, abs(s2)));
          sc *= 1.0 - smoothstep(0.5, 1.4, fwidth(dot(p, vec3(4.1, 3.3, 3.7))));   // fade out where the loops get finer than a pixel
          vec3 base = diffuseColor.rgb;
          outgoingLight = mix(outgoingLight, outgoingLight * 1.2 + base * 0.1, sc * 0.45);
          outgoingLight += base * 0.12 + pow(base, vec3(1.7)) * 0.34 * uNight * (0.85 + 0.4 * sc);
        } else if (k < 2.5) {
          outgoingLight = diffuseColor.rgb * (0.95 + 0.6 * uNight);
        } else if (k < 3.5) {
          outgoingLight = diffuseColor.rgb * (1.0 + 0.45 * uNight);
        } else if (k < 4.5) {
          float sp = pow(max(dot(normal, normalize(vec3(-0.45, 0.6, 0.66))), 0.0), 16.0);
          outgoingLight += vec3(1.0, 0.95, 0.95) * sp * 0.9 + diffuseColor.rgb * (0.12 + 0.35 * uNight);
        } else if (k > 5.5 && k < 6.5) {
          outgoingLight += diffuseColor.rgb * (0.06 + 0.32 * uNight);
        } else if (k > 6.5) {
          vec3 tx = texture2D(uPlq, vUv2).rgb;
          outgoingLight = outgoingLight * tx + tx * 0.45 * uNight;
        }
      }
      #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(quality.high ? geoHi : geoLo, mat);
  mesh.position.set(T.x, 0, T.z); mesh.rotation.y = T.yaw;
  mesh.userData.geos = { hi: geoHi, lo: geoLo };
  group.add(mesh);
  quality.on(() => { mesh.geometry = quality.high ? geoHi : geoLo; });

  // ---- the halo: a billboard behind the crown, a soft golden ring of light (night only)
  const HU = { uNight: nightU, uK: { value: 0 }, ...fogU };
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: HU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: /* glsl */`varying vec2 vQ; varying float vD;
      void main(){
        vQ = position.xy;
        vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float d = max(-c.z, 0.5), push = 3.2, k = (d + push) / d;
        c.xyz *= k;
        c.xy += position.xy * 6.3 * k;
        vD = d;
        gl_Position = projectionMatrix * c;
      }`,
    fragmentShader: /* glsl */`${FOG_PARS} uniform float uK; varying vec2 vQ; varying float vD;
      void main(){
        vec2 q = vQ * vec2(1.0, 1.08);
        float r = length(q);
        float a = smoothstep(1.0, 0.62, r) * mix(0.25, 1.0, smoothstep(0.2, 0.68, r));
        a *= uK * (1.0 - smoothstep(uFogNear, uFogFar, vD));
        gl_FragColor = vec4(vec3(1.0, 0.78, 0.36) * a, 1.0);
      }`,
  }));
  halo.position.set(T.x, 5.6, T.z); halo.frustumCulled = false; halo.renderOrder = 4; halo.visible = false;
  group.add(halo);

  // ---- light motes drifting slowly round the crown (night only)
  const NM = 30, mp = new Float32Array(NM * 3), ms = new Float32Array(NM);
  for (let i = 0; i < NM; i++) {
    const a = i * 2.399, r = 2.2 + ((i * 37) % 11) / 11 * 3.6, y = 2.0 + ((i * 53) % 13) / 13 * 6.5;
    mp[i * 3] = T.x + Math.cos(a) * r; mp[i * 3 + 1] = y; mp[i * 3 + 2] = T.z + Math.sin(a) * r; ms[i] = (i * 0.618) % 1;
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('aSeed', new THREE.BufferAttribute(ms, 1));
  const MU = { uTime: timeU, uScale: pointScaleU, uK: { value: 0 }, uMove: U.uMove };
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({
    uniforms: MU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: /* glsl */`attribute float aSeed; uniform float uTime, uScale, uK, uMove; varying vec3 vC; varying float vA;
      void main(){
        float t = uTime * uMove, s = aSeed;
        vec3 p = position + vec3(sin(t * 0.23 + s * 31.0) * 0.9, sin(t * 0.17 + s * 17.0) * 0.7 + fract(t * 0.03 + s) * 0.8, cos(t * 0.19 + s * 23.0) * 0.9);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.55 + 0.45 * sin(uTime * (1.3 + s * 2.0) + s * 40.0);
        vA = uK * tw * smoothstep(1.5, 5.0, -mv.z);
        vC = mix(vec3(1.0, 0.85, 0.45), mix(vec3(0.75, 1.0, 0.9), vec3(1.0, 0.7, 0.9), step(0.5, fract(s * 7.0))), step(0.6, fract(s * 3.0)));
        gl_PointSize = min(0.42 * uScale / max(-mv.z, 0.5), 40.0);
      }`,
    fragmentShader: /* glsl */`varying vec3 vC; varying float vA;
      void main(){ float a = max(1.0 - length(gl_PointCoord - 0.5) * 2.0, 0.0); gl_FragColor = vec4(vC * vA * (a * a + pow(a, 8.0)), 1.0); }`,
  }));
  motes.frustumCulled = false; motes.renderOrder = 5; motes.visible = false;
  group.add(motes);

  // ---- the fairy-light bulbs: one points object in the tree's frame, swaying with the crown like the wires
  // (same formula as the tree's vertex shader, aPh 0), a slow chase along each string and a little twinkle
  const NB = hi.bulbs.length, bp = new Float32Array(NB * 3), ba = new Float32Array(NB * 2), bc = new Float32Array(NB * 3);
  const BC = ['#ffe2a8', '#ffe2a8', '#ffd890', '#fff0d0', '#ffe2a8', '#ffb6dc', '#a8f0d8', '#fff0a0', '#ffe2a8', '#c8b8ff'];
  hi.bulbs.forEach(([x, y, z, along], i) => {
    bp.set([x, y, z], i * 3); ba[i * 2] = along; ba[i * 2 + 1] = (i * 0.618034) % 1;
    col.set(BC[(i * 7) % BC.length]); bc.set([col.r, col.g, col.b], i * 3);
  });
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('aA', new THREE.BufferAttribute(ba, 2)); bg.setAttribute('aC', new THREE.BufferAttribute(bc, 3));
  const BU = { uTime: timeU, uScale: pointScaleU, uK: { value: 0 }, uNear: U.uNear, uMove: U.uMove, ...fogU };
  const lights = new THREE.Points(bg, new THREE.ShaderMaterial({
    uniforms: BU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: /* glsl */`attribute vec2 aA; attribute vec3 aC; uniform float uTime, uScale, uK, uNear, uMove; ${FOG_PARS}
      varying vec3 vC;
      void main(){
        vec3 p = position;
        float s = smoothstep(2.4, 9.0, p.y) * uNear * uMove;
        p.x += sin(uTime * 0.75) * 0.16 * s; p.z += cos(uTime * 0.6 + 0.7) * 0.11 * s;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float d = -mv.z;
        mv.z += min(0.12, d * 0.1);
        gl_Position = projectionMatrix * mv;
        float chase = 0.62 + 0.38 * sin(aA.x * 1.1 - uTime * 1.4 * uMove);
        float tw = 0.8 + 0.2 * sin(uTime * (2.0 + aA.y * 3.0) + aA.y * 50.0);
        vC = aC * uK * chase * tw * (1.0 - smoothstep(uFogNear, uFogFar, d));
        gl_PointSize = clamp(0.42 * uScale / max(d, 0.5), 1.5, 26.0);
      }`,
    fragmentShader: /* glsl */`varying vec3 vC;
      void main(){ float a = max(1.0 - length(gl_PointCoord - 0.5) * 2.0, 0.0); gl_FragColor = vec4(vC * (a * a * 0.55 + pow(a, 7.0) * 0.9), 1.0); }`,
  }));
  lights.position.set(T.x, 0, T.z); lights.rotation.y = T.yaw;
  lights.frustumCulled = false; lights.renderOrder = 5; lights.visible = false;
  group.add(lights);

  // ---- colliders and footprints: the trunk (player, peds via pedprops), the plaque post, the benches
  const trunk = P.circle(T.x, T.z, 0.66, 4); trunk.tag = 'tree';
  footprint('cherry dream tree', T.x, T.z, 0.66);
  { const [px, pz] = toWorld(1.3, 8.4); P.circle(px, pz, 0.12, 1.2).tag = 'plaque'; footprint('cherry tree plaque', px, pz, 0.12); }
  // two benches facing the tree from beyond the ring path, either side of the spur
  const benches = [];
  for (const sg of [-1, 1]) {
    const a = sg * 0.66, R = T.ring + 1.25, lx = Math.sin(a) * R, lz = Math.cos(a) * R;
    const [x, z] = toWorld(lx, lz), yaw = Math.atan2(T.x - x, T.z - z);
    S.push(bx(1.8, 0.1, 0.55, x, 0.48, z, '#c98a5e', 0, 0, yaw), bx(1.8, 0.5, 0.08, x - Math.sin(yaw) * 0.26, 0.8, z - Math.cos(yaw) * 0.26, '#c98a5e', 0, 0, yaw));
    for (const o of [-0.75, 0.75]) S.push(bx(0.08, 0.48, 0.5, x + Math.cos(yaw) * o, 0.24, z - Math.sin(yaw) * o, '#3b3350', 0, 0, yaw));
    P.box(x, z, 1.8, 0.6, 0.9, yaw); P.seat(x, z, yaw, 0.48, 'bench');
    footprint('cherry tree bench', x, z, 0.9);
    benches.push({ x, z, yaw });
  }
  // a warm pool of light on the lawn under the crown at night (painted into the key's lamp map like the neon)
  glows.push([T.x, 5.4, T.z, '#ffd27a', 9, 0]);

  // the cherry pairs in world space (for picking)
  const pairs = hi.pairs.map((p) => { const [x, z] = toWorld(p.x, p.z); return { ...p, wx: x, wz: z }; });
  const api = {
    mesh, halo, motes, lights, grow, pairs, bulbs: NB, benches, x: T.x, z: T.z,
    tris: () => mesh.geometry.attributes.position.count / 3,
    setQuality(high) { mesh.geometry = high ? geoHi : geoLo; },
    // every frame (keyCity.update): sway only near, the halo and the motes only at night and in range
    update(cam) {
      const d = Math.hypot(cam.position.x - T.x, cam.position.z - T.z);
      U.uNear.value = clamp((170 - d) / 40, 0, 1);
      const nk = nightU.value, show = nk > 0.03 && d < 420 && group.visible;
      halo.visible = show; motes.visible = show && d < 160; lights.visible = show && d < 300;
      HU.uK.value = 0.4 * nk; BU.uK.value = 1.6 * nk; MU.uK.value = 0.95 * nk;
    },
  };
  return api;
}

// ---------------------------------------------------------------- the game part: E near the trunk picks a pair
export const PICK_COOLDOWN = 60, REGROW_S = 60, PICK_R = 3.2;
export function createCherryTree(game) {
  const { player, hud, audio, env } = game;
  const W = game.L.key.cherryTree;
  const S = { cool: 0, picked: 0, regrow: new Array(CHERRY_PAIRS).fill(0), birdT: 3, chimeT: 4, lastPair: -1 };
  const nearTrunk = () => Math.hypot(player.pos.x - W.x, player.pos.z - W.z) < PICK_R && player.pos.y < 1.2;
  const able = () => !game.vehicle && !game.inside && !game.busy && !(game.swim && game.swim.wet) && !game.act.mode && !(game.eat && game.eat.active);
  const ripe = () => W.pairs.filter((p) => W.grow[p.i] >= 1);
  const api = {
    S,
    canPick: () => !!W && able() && nearTrunk(),
    hint: () => (api.canPick() ? ['E', S.cool > 0 ? 'cherries ripening' : 'pick cherries'] : null),
    pick() {
      if (!api.canPick()) return false;
      if (S.cool > 0) { hud.toast('STILL RIPENING', `THE NEXT CHERRIES ARE READY IN ${Math.ceil(S.cool)} S`); audio.empty(); return true; }
      const list = ripe();
      if (!list.length) { hud.toast('STILL RIPENING', 'COME BACK IN A LITTLE WHILE'); return true; }
      // the pair hanging nearest to you
      const p = list.sort((a, b) => Math.hypot(a.wx - player.pos.x, a.wz - player.pos.z) - Math.hypot(b.wx - player.pos.x, b.wz - player.pos.z))[0];
      W.grow[p.i] = 0; S.regrow[p.i] = REGROW_S; S.cool = PICK_COOLDOWN; S.picked++; S.lastPair = p.i;
      player.yaw = Math.atan2(W.x - player.pos.x, W.z - player.pos.z);
      audio.pickup();
      const line = game.eat.consume({ id: 'cherries', name: 'CHERRIES', heal: 15 });
      if (!game.eat.refreshed || line.indexOf('REFRESHED') < 0) hud.toast('CHERRY DREAM TREE', line);
      return true;
    },
    update(dt) {
      if (!W) return;
      S.cool = Math.max(0, S.cool - dt);
      for (let i = 0; i < CHERRY_PAIRS; i++) {
        if (S.regrow[i] <= 0) continue;
        S.regrow[i] = Math.max(0, S.regrow[i] - dt);
        // hidden for most of the wait, then it swells back over the last eight seconds
        const t = clamp(1 - S.regrow[i] / 8, 0, 1);
        W.grow[i] = t * t * (3 - 2 * t);
      }
      // a little ambience when you are close: birdsong by day, a soft chime at night
      if (game.inside || game.vehicle) return;
      const d = Math.hypot(player.pos.x - W.x, player.pos.z - W.z);
      if (d > 26) return;
      const vol = clamp(1 - d / 26, 0, 1), night = nightU.value > 0.5;
      if (!night && !(env.rainAmt > 0.2) && (S.birdT -= dt) <= 0) { audio.peep(0.8 * vol); S.birdT = 2.5 + Math.random() * 5; }
      if (night && (S.chimeT -= dt) <= 0) {
        const f = [1046.5, 1174.7, 1318.5, 1568, 1760][Math.floor(Math.random() * 5)];
        audio.tvTone(f, 0.9, 0.012 * vol); S.chimeT = 3 + Math.random() * 5;
      }
    },
    state: () => ({ cool: +S.cool.toFixed(1), picked: S.picked, grow: W.grow.map((g) => +g.toFixed(2)), regrow: S.regrow.map((r) => +r.toFixed(1)), near: nearTrunk(), can: api.canPick(), ripe: ripe().length, lastPair: S.lastPair, tris: W.tris(), bulbs: W.bulbs, x: W.x, z: W.z }),
  };
  return api;
}
