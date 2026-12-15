import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PI = Math.PI;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
export function angleDelta(a, b) {
  let d = (b - a) % (PI * 2);
  if (d > PI) d -= PI * 2;
  if (d < -PI) d += PI * 2;
  return d;
}

// Small seeded PRNG so the island is identical on every load.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const _c = new THREE.Color();
// Normalise a geometry to non-indexed position+normal+color so anything can be merged.
export function tint(geom, hex) {
  const g = geom.index ? geom.toNonIndexed() : geom;
  if (g !== geom) geom.dispose();
  g.deleteAttribute('uv');
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  _c.set(hex);
  for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
export function box(w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return tint(g, hex);
}
export function cyl(rt, rb, h, seg, x, y, z, hex, rx = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return tint(g, hex);
}
export function merge(list) {
  const g = mergeGeometries(list, false);
  list.forEach((x) => x.dispose());
  return g;
}

// Uniform objects shared by every custom shader.
export const timeU = { value: 0 };
// how far the view reaches: 1 normally; the Solstice Terrace (game/spire.js) pushes the tree and lamp
// cut-offs (far) and the fog (fog) further out while you are up there
export const VIEW = { far: 1, fog: 1 };
export const fogU = {
  uFogColor: { value: new THREE.Color() },
  uFogNear: { value: 80 },
  uFogFar: { value: 520 },
};
export const pointScaleU = { value: 600 };
export const nightU = { value: 0 };
// 0..1 while the sky is still bright around sunset (environment.js); street light pools fade in under it
export const glareU = { value: 0 };

export const FOG_PARS = 'uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar;';

export const reducedMotion =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const pause = (ms = 16) => new Promise((r) => setTimeout(r, ms));

// Circle vs axis-aligned box in the XZ plane. Moves p out of b, returns the contact normal.
export function pushOut(p, r, b) {
  const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1);
  const dx = p.x - cx, dz = p.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return null;
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2), k = (r - d) / d;
    p.x += dx * k; p.z += dz * k;
    return { nx: dx / d, nz: dz / d };
  }
  const l = p.x - b.x0, rr = b.x1 - p.x, n = p.z - b.z0, f = b.z1 - p.z;
  const m = Math.min(l, rr, n, f);
  if (m === l) { p.x = b.x0 - r; return { nx: -1, nz: 0 }; }
  if (m === rr) { p.x = b.x1 + r; return { nx: 1, nz: 0 }; }
  if (m === n) { p.z = b.z0 - r; return { nx: 0, nz: -1 }; }
  p.z = b.z1 + r; return { nx: 0, nz: 1 };
}

// Shared by the wet-road shader and anything else that wants to look rained on.
export const wetU = { value: 0 };
export const rainU = { value: 0 };
export const reflU = { sky: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) } };

// ---- the static solids (L.solids: buildings, walls, huts, decks ...) in a uniform grid of 16 m cells, so a line of
// sight or a push-out only tests the boxes near it instead of all of them. Built on first use for a given array and
// rebuilt when its length changes; call invalidateSolids(solids) after moving a box in place. A box with a
// coordinate that is not finite would cover every cell, so it is kept on a list every query checks.
const SOLID_CELL = 16, solidGrids = new WeakMap();
const cellKey = (i, j) => (i + 32768) * 65536 + (j + 32768);
function solidGrid(solids) {
  let g = solidGrids.get(solids);
  if (g && g.n === solids.length) return g;
  const cells = new Map(), always = [];
  for (let k = 0; k < solids.length; k++) {
    const b = solids[k];
    if (!(Number.isFinite(b.x0) && Number.isFinite(b.x1) && Number.isFinite(b.z0) && Number.isFinite(b.z1))) { always.push(k); continue; }
    const i1 = Math.floor(b.x1 / SOLID_CELL), j0 = Math.floor(b.z0 / SOLID_CELL), j1 = Math.floor(b.z1 / SOLID_CELL);
    for (let i = Math.floor(b.x0 / SOLID_CELL); i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const key = cellKey(i, j); let a = cells.get(key);
      if (!a) cells.set(key, a = []);
      a.push(k);
    }
  }
  g = { n: solids.length, cells, always, mark: new Uint32Array(solids.length), stamp: 0 };
  solidGrids.set(solids, g);
  return g;
}
export function invalidateSolids(solids) { solidGrids.delete(solids); }
const nextStamp = (g) => { if (++g.stamp >= 0xffffffff) { g.mark.fill(0); g.stamp = 1; } return g.stamp; };

// does the segment from (x0, z0) with direction (dx, dz) (t in 0..1) touch box b?
function segHits(x0, z0, dx, dz, b) {
  let t0 = 0, t1 = 1;
  if (Math.abs(dx) < 1e-6) { if (x0 < b.x0 || x0 > b.x1) return false; } else {
    let a = (b.x0 - x0) / dx, c = (b.x1 - x0) / dx;
    if (a > c) { const s = a; a = c; c = s; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, c);
    if (t0 > t1) return false;
  }
  if (Math.abs(dz) < 1e-6) { if (z0 < b.z0 || z0 > b.z1) return false; } else {
    let a = (b.z0 - z0) / dz, c = (b.z1 - z0) / dz;
    if (a > c) { const s = a; a = c; c = s; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, c);
    if (t0 > t1) return false;
  }
  return true;
}

// Does the segment (x0,z0)-(x1,z1) pass through any solid box? Used for police line of sight. Walks the grid's
// columns the segment crosses and, in each, the cells over the stretch of z it covers there (with a millimetre to
// spare), testing each box once; the answer is the same as testing every box.
export function segBlocked(x0, z0, x1, z1, solids) {
  const dx = x1 - x0, dz = z1 - z0;
  if (!(Number.isFinite(x0) && Number.isFinite(z0) && Number.isFinite(x1) && Number.isFinite(z1))) {
    for (const b of solids) if (segHits(x0, z0, dx, dz, b)) return true;
    return false;
  }
  const g = solidGrid(solids), st = nextStamp(g), C = SOLID_CELL, mark = g.mark;
  for (const k of g.always) if (segHits(x0, z0, dx, dz, solids[k])) return true;
  const xa = Math.min(x0, x1), xb = Math.max(x0, x1), i1 = Math.floor(xb / C), slope = dx !== 0 ? dz / dx : 0;
  for (let i = Math.floor(xa / C); i <= i1; i++) {
    let za, zb;
    if (dx === 0) { za = z0; zb = z1; }
    else { const ca = Math.max(xa, i * C), cb = Math.min(xb, (i + 1) * C); za = z0 + (ca - x0) * slope; zb = z0 + (cb - x0) * slope; }
    const j1 = Math.floor((Math.max(za, zb) + 1e-3) / C);
    for (let j = Math.floor((Math.min(za, zb) - 1e-3) / C); j <= j1; j++) {
      const a = g.cells.get(cellKey(i, j));
      if (a) for (const k of a) { if (mark[k] === st) continue; mark[k] = st; if (segHits(x0, z0, dx, dz, solids[k])) return true; }
    }
  }
  return false;
}

// Return the first possible contact after this index in the original box order. A push can move
// the circle into another cell, so query again with its current centre, never revisiting old indices.
export function nextSolidIndex(solids, p, r, after = -1) {
  if (after + 1 >= solids.length) return -1;
  if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || !Number.isFinite(r)) return after + 1;
  const g = solidGrid(solids), C = SOLID_CELL;
  let best = solids.length;
  // Buckets are populated in ascending order, including the fallback list for unbounded boxes.
  for (const k of g.always) if (k > after) { best = k; break; }
  const i1 = Math.floor((p.x + r) / C), j0 = Math.floor((p.z - r) / C), j1 = Math.floor((p.z + r) / C);
  for (let i = Math.floor((p.x - r) / C); i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const a = g.cells.get(cellKey(i, j));
    if (a) for (const k of a) {
      if (k >= best) break;
      if (k > after) { best = k; break; }
    }
  }
  return best === solids.length ? -1 : best;
}

// Push a circle out of nearby boxes in array order, restarting the scan for each pass.
export function pushOutSolids(p, r, solids, passes = 1) {
  for (let n = 0; n < passes; n++) {
    for (let k = nextSolidIndex(solids, p, r); k >= 0; k = nextSolidIndex(solids, p, r, k)) pushOut(p, r, solids[k]);
  }
}

// Uniform spatial hash for neighbour queries (cars, pedestrians, the player). Rebuilt every frame.
export function createGrid(cell = 14) {
  const map = new Map();
  const K = (x) => Math.floor(x / cell) + 512;
  return {
    clear() { for (const a of map.values()) a.length = 0; },
    add(o) {
      const k = K(o.x) * 1024 + K(o.z);
      let a = map.get(k);
      if (!a) map.set(k, a = []);
      a.push(o);
    },
    query(x, z, r, fn) {
      const i0 = K(x - r), i1 = K(x + r), j0 = K(z - r), j1 = K(z + r);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const a = map.get(i * 1024 + j);
        if (a) for (let k = 0; k < a.length; k++) fn(a[k]);
      }
    },
  };
}

// A daily curve: keys are [hour, value] pairs from 0 to 24; smooth (eased) between keys.
export function dailyCurve(keys, h) {
  h = ((h % 24) + 24) % 24;
  let i = 0;
  while (i < keys.length - 2 && h >= keys[i + 1][0]) i++;
  const [h0, a] = keys[i], [h1, b] = keys[i + 1];
  let k = clamp((h - h0) / Math.max(h1 - h0, 1e-6), 0, 1);
  k = k * k * (3 - 2 * k);
  return a + (b - a) * k;
}

// Is the ground point (x, z) out of the player's sight? Far away, or well outside the view cone.
// Used to park / bring back cars and people without popping them in view.
const _fwd = new THREE.Vector3(), _sightFrustum = new THREE.Frustum(), _sightMatrix = new THREE.Matrix4();
const _sightSphere = new THREE.Sphere();
export function unseen(camera, x, z, near = 60, far = 330, y = null, radius = 12) {
  const p = camera.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
  if (d < near) return false;
  if (d > far + (y === null ? 0 : radius)) return true;
  // Existing point callers (including terrace guests) keep their own range/height policy.
  // Traffic supplies a world height to opt into the full body/frustum test.
  if (y === null) {
    camera.getWorldDirection(_fwd);
    const f = Math.hypot(_fwd.x, _fwd.z) || 1;
    return (dx * _fwd.x + dz * _fwd.z) / (d * f) < 0.4;
  }
  // A cone in XZ misses wide/asymmetric views and elevated roads. Keep the whole body out of the real frustum.
  camera.updateMatrixWorld();
  _sightFrustum.setFromProjectionMatrix(_sightMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  _sightSphere.center.set(x, y + 4, z); _sightSphere.radius = radius;
  return !_sightFrustum.intersectsSphere(_sightSphere);
}
// unseen(), or tucked behind a building as seen from a street-level camera
export function outOfSight(camera, x, z, solids, near = 60) {
  if (unseen(camera, x, z, near, Math.max(camera.far, 420 * VIEW.far))) return true;
  const p = camera.position;
  return p.y < 9 && Math.hypot(x - p.x, z - p.z) > near * 0.6 && segBlocked(p.x, p.z, x, z, solids);
}

// One musical clock for everything that moves to the music (the club lights, floor, crowd and the
// courier's dancing). beatU.value is the song position in beats, kept locked to the synth's scheduler.
export const BPM = 104;
export const BEAT_LEN = 60 / BPM;
export const beatU = { value: 0, t: 0 };
// beats since the start of the song, right now (between frames too: used to judge key presses)
export const beatNow = () => beatU.value + (performance.now() / 1000 - beatU.t) / BEAT_LEN;
// The club track is built in 16-bar phrases: 12 bars of groove, 2 bars of breakdown, 2 bars of build.
export function section(beat) {
  const pb = Math.floor(beat / 4) % 16;
  return pb >= 14 ? 'build' : pb >= 12 ? 'break' : 'drop';
}

// ctx.roundRect arrived in Safari 15.4 / Chrome 99: a tiny arcTo fallback so older browsers do not throw
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const k = Math.max(0, Math.min(Array.isArray(r) ? (r[0] || 0) : (r || 0), Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + k, y);
    this.arcTo(x + w, y, x + w, y + h, k); this.arcTo(x + w, y + h, x, y + h, k);
    this.arcTo(x, y + h, x, y, k); this.arcTo(x, y, x + w, y, k);
    this.closePath();
  };
}
