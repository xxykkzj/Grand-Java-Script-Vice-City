// High graphics: one real shadow map, from the sun (environment.js `sun`).
// The shadow camera is an orthographic box round the player (~50 x 50 m on foot, wider when driving fast or
// flying), snapped to whole shadow-map texels in light space so the edges do not crawl as you move.
// The strength follows the sun: full by day, long and warm at golden hour, fading out as the sun sets; by night
// (the moon, street lamps and neon light the town) and indoors (rooms have their own lights) it is off, the map
// is not redrawn and the old blob shadows under people and cars come back. Nothing here exists on Low: the
// renderer's shadow map stays disabled, so every shader compiles exactly as before.
//
// What casts and receives is chosen by material: tag a material with castShadow / receiveShadow in userData
// (shadowTag below) and every mesh using it is flagged once the world is built (tagScene).
import * as THREE from 'three';

export function shadowTag(mat, cast, receive) { mat.userData.shadow = [!!cast, !!receive]; return mat; }

// The shadow pass only draws what can fall inside the shadow box (~50 to 140 m round the player). The big merged
// meshes (each district's buildings, the park's boardwalks and huts) and the instanced trees, palms, umbrellas and
// lamps used to be drawn whole into the map every frame: about 0.45 M triangles, most of them hundreds of metres
// away. Instead they cast through stand-ins drawn only by the shadow camera (SHADOW_LAYER, which the view camera
// never enables):
//   shadowStatic(mesh)          a merged mesh: split into ~48 m tiles that share its vertex buffer (only a new
//                               index per tile), each with its own bounding sphere, so the shadow camera culls them
//   shadowStatic(instanced, g)  instanced trees and the like: a copy holding only the instances inside the shadow
//                               box (plus a margin), refreshed when the box has moved a few metres; g: an optional
//                               simpler geometry for the shadow (the trees' Low models)
// The original keeps drawing in the view and stops casting. Moving things (people, cars, loose props) cast as before.
export const SHADOW_LAYER = 7;
const statics = new Set();
export function shadowStatic(mesh, geo) { mesh.userData.shadowStatic = geo || true; statics.add(mesh); return mesh; }
// moving instanced casters (cars, people): the same copy, refilled every frame the map is drawn
export function shadowMoving(mesh) { mesh.userData.shadowMoving = true; return shadowStatic(mesh); }
const TILE = 48;
function finish(steps) { for (const _ of steps) { /* synchronous boot or quality switch */ } }

function* tileProxies(mesh) {
  const g = mesh.geometry, pos = g.attributes.position, idx = g.index;
  const n = idx ? idx.count / 3 : pos.count / 3;
  if (n < 3000) return null;                       // small: not worth it, keep casting as is
  mesh.updateMatrixWorld(true);
  // Count first. Growing JS arrays for a densely populated tile can copy an
  // entire bucket in one push, regardless of the generator's yield interval.
  const buckets = new Map(), tile = new Int32Array(n);
  for (let t = 0; t < n; t++) {
    if (!(t % 256)) yield 'shadow-buckets';
    const a = idx ? idx.getX(t * 3) : t * 3, b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const k = Math.floor(cx / TILE) * 4096 + Math.floor(cz / TILE);
    tile[t] = k;
    let bucket = buckets.get(k);
    if (!bucket) buckets.set(k, bucket = { size: 0, write: 0 });
    bucket.size += 3;
  }
  const Index = pos.count > 65535 ? Uint32Array : Uint16Array;
  const v = new THREE.Vector3();
  for (const bucket of buckets.values()) {
    yield 'shadow-index';
    bucket.index = new Index(bucket.size);
    bucket.bounds = new THREE.Box3();
  }
  for (let t = 0; t < n; t++) {
    if (!(t % 256)) yield;
    const bucket = buckets.get(tile[t]);
    for (let j = 0; j < 3; j++) {
      const i = idx ? idx.getX(t * 3 + j) : t * 3 + j;
      bucket.index[bucket.write++] = i;
      bucket.bounds.expandByPoint(v.fromBufferAttribute(pos, i));
    }
  }
  const out = [];
  for (const { index, bounds } of buckets.values()) {
    yield 'shadow-mesh';
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', pos);                // shared: the same GPU buffer as the visible mesh
    tg.setIndex(new THREE.BufferAttribute(index, 1));
    tg.boundingBox = bounds; tg.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(tg, mesh.material);
    m.matrixAutoUpdate = false; m.matrix.copy(mesh.matrix); m.matrixWorldNeedsUpdate = true;
    m.layers.set(SHADOW_LAYER); m.castShadow = true; m.receiveShadow = false;
    out.push(m);
  }
  return out;
}

export function createShadows(renderer, scene, sun, { touch = false } = {}) {
  const S = sun.shadow;
  const MAP = touch ? 1024 : 2048;
  S.mapSize.set(MAP, MAP);
  S.bias = -0.0004; S.normalBias = 0.045; S.radius = 2.5;
  const cam = S.camera;
  cam.near = 1; cam.far = 400;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const dir = new THREE.Vector3(), c = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m = new THREE.Matrix4();
  let on = false, half = 25;
  cam.layers.enable(SHADOW_LAYER);        // the shadow camera also sees the stand-ins (and still layer 0)
  // the stand-ins (shadowStatic above), made once when High is first enabled; inst: [{ src, proxy }] refreshed round the shadow box
  const inst = [];
  let instX = 1e9, instY = 1e9, instZ = 1e9, instHalf = 0, instT = 0;
  const instDir = new THREE.Vector3();
  function* buildProxies() {
    if (!on || !statics.size) return;
    let built = false;
    // Leave unstarted work in the set across yields. A different district
    // can retire, or High can be enabled again, between two tiles.
    for (const m of statics) {
      if (!m.parent) continue;
      if (!m.castShadow) {
        // Keep meshes whose material tags them as casters until tagScene() flags castShadow (High cold start calls set(true) first).
        const mat = Array.isArray(m.material) ? m.material[0] : m.material;
        if (!mat?.userData.shadow?.[0] || m.userData.shadowProxied) statics.delete(m);
        continue;
      }
      statics.delete(m);
      if (m.isInstancedMesh) {
        const g = m.userData.shadowStatic === true ? m.geometry : m.userData.shadowStatic;
        const proxy = new THREE.InstancedMesh(g, m.material, m.instanceMatrix.count);
        proxy.count = 0; proxy.frustumCulled = false; proxy.layers.set(SHADOW_LAYER); proxy.castShadow = true;
        proxy.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        if (!g.boundingSphere) g.computeBoundingSphere();
        m.parent.add(proxy); m.castShadow = false; m.userData.shadowProxied = true;
        inst.push({ src: m, proxy, moving: !!m.userData.shadowMoving, r: g.boundingSphere.radius + g.boundingSphere.center.length() });
        api.stats.instProxies = inst.length;
        built = true;
      } else {
        const tiles = yield* tileProxies(m);
        if (!tiles) continue;
        for (const t of tiles) m.parent.add(t);
        m.castShadow = false; m.userData.shadowProxied = true; api.stats.tiles += tiles.length;
        // the tiles follow the original's own visibility (the districts' parent groups hide them too)
        m.userData.shadowTiles = tiles;
        built = true;
      }
    }
    if (built) { instX = 1e9; instY = 1e9; instZ = 1e9; }
  }
  function refreshInstances(cx, cy, cz, hs, moving) {
    const margin = moving ? 4 : 14;
    for (const it of inst) {
      if (it.moving !== moving) continue;
      const { src, proxy } = it;
      if (!src.visible || !src.parent) { proxy.count = 0; continue; }
      let visible = true; for (let o = src.parent; o; o = o.parent) if (!o.visible) { visible = false; break; }
      if (!visible) { proxy.count = 0; continue; }
      const a = src.instanceMatrix.array, b = proxy.instanceMatrix.array, r = it.r + margin;
      let n = 0;
      for (let i = 0; i < src.count; i++) {
        const o = i * 16;
        // light space, relative to the box centre (including elevation for the arched bridge and tall roofs)
        const dx = a[o + 12] - cx, dy = a[o + 13] - cy, dz = a[o + 14] - cz;
        const px = dx * X.x + dy * X.y + dz * X.z, py = dx * Y.x + dy * Y.y + dz * Y.z;
        if (Math.abs(px) > hs + r || Math.abs(py) > hs + r) continue;
        for (let k = 0; k < 16; k++) b[n * 16 + k] = a[o + k];
        n++;
      }
      proxy.count = n; proxy.instanceMatrix.needsUpdate = true;
    }
    if (!moving) api.stats.proxyInst = inst.reduce((s, it) => s + it.proxy.count, 0);
  }
  const api = {
    k: 0,                     // the current strength 0..1 (the blob shadows fade by 1 - k)
    stats: { maps: 0, half: 25, tiles: 0, instProxies: 0, proxyInst: 0, refreshes: 0 },
    get on() { return on; },
    get pendingCount() { return statics.size; },
    unregister(root) {
      // Collect before removing siblings. The tile index and proxy instance
      // buffers are private, their source material and vertex data are shared.
      const sources = new Set();
      root.traverse(o => { if (o.userData.shadowStatic) sources.add(o); });
      for (const src of sources) {
        statics.delete(src);
        for (const tile of src.userData.shadowTiles || []) {
          tile.removeFromParent();
          tile.geometry.dispose();
          api.stats.tiles--;
        }
        delete src.userData.shadowTiles;
        delete src.userData.shadowProxied;
        src.castShadow = false;
      }
      for (let i = inst.length - 1; i >= 0; i--) {
        const { src, proxy } = inst[i];
        if (!sources.has(src)) continue;
        proxy.removeFromParent();
        proxy.dispose();
        inst.splice(i, 1);
      }
      api.stats.instProxies = inst.length;
      api.stats.proxyInst = inst.reduce((n, it) => n + it.proxy.count, 0);
    },
    // The progressive queue tags casters and builds proxies after this step.
    // Keep the original optional simplified geometry on the source.
    rebind(root) {
      root.traverse(o => {
        if (o.userData.shadowStatic && !o.userData.shadowProxied) statics.add(o);
      });
    },
    set(v) {
      on = !!v;
      renderer.shadowMap.enabled = on; sun.castShadow = on;
      api.k = 0; S.intensity = 0;          // fades in from the next frame (an empty map must never darken anything)
      if (on) {
        finish(buildProxies());
        instX = 1e9; instY = 1e9; instZ = 1e9;
      } else {
        sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld();
        if (S.map) { S.map.dispose(); S.map = null; }
      }
    },
    // flag every mesh whose material is tagged (call once the world is built, and again for late additions);
    // stand-in proxies are deferred until High is first enabled so Low avoids building and allocating them
    tagScene(root = scene) { finish(api.tagSteps(root)); },
    *tagSteps(root) {
      root.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const t = (Array.isArray(o.material) ? o.material[0] : o.material).userData.shadow;
        if (t) { o.castShadow = t[0] && !o.userData.shadowProxied; o.receiveShadow = t[1]; }
      });
      if (on) yield* buildProxies();
    },
    // after env.update, before rendering. at: the point to centre on; speed: m/s; air: flying; strength: 0..1
    update(aim, at, speed, air, strength, dtSec) {
      if (!on) return;
      api.k += (strength - api.k) * Math.min(1, dtSec * 3);
      if (api.k < 0.01 && strength === 0) api.k = 0;
      S.intensity = 0.72 * api.k;
      // aim: environment.js's light direction (sun or moon, lifted when low); move both ends of the light to the player
      dir.copy(aim).normalize();
      const want = air ? 70 : Math.min(60, 25 + Math.max(0, speed - 8) * 0.9);
      half += (want - half) * Math.min(1, dtSec * 1.5);
      const hs = Math.ceil(half / 5) * 5;          // in 5 m steps: the texel size changes rarely
      if (cam.right !== hs) { cam.left = -hs; cam.right = hs; cam.top = hs; cam.bottom = -hs; cam.updateProjectionMatrix(); }
      api.stats.half = hs;
      // light-space axes (as the shadow camera's lookAt builds them), snap the centre to whole texels
      m.lookAt(dir, Z.set(0, 0, 0), THREE.Object3D.DEFAULT_UP); X.setFromMatrixColumn(m, 0); Y.setFromMatrixColumn(m, 1);
      const tex = (2 * hs) / MAP;
      c.copy(at);
      const px = c.dot(X), py = c.dot(Y);
      c.addScaledVector(X, Math.round(px / tex) * tex - px).addScaledVector(Y, Math.round(py / tex) * tex - py);
      // the instanced stand-ins: refilled when the box has moved (or grown) a few metres, or every second or so (trees
      // come and go with the camera's own LOD)
      if (api.k > 0 && inst.length && (Math.hypot(c.x - instX, c.y - instY, c.z - instZ) > 5 || hs !== instHalf || dir.dot(instDir) < 0.995 || (instT -= dtSec) <= 0)) {
        instX = c.x; instY = c.y; instZ = c.z; instDir.copy(dir); instHalf = hs; instT = 1.2; api.stats.refreshes++;
        refreshInstances(c.x, c.y, c.z, hs, false);
      }
      if (api.k > 0 && inst.length) refreshInstances(c.x, c.y, c.z, hs, true);
      sun.target.position.copy(c); sun.target.updateMatrixWorld();
      sun.position.copy(c).addScaledVector(dir, 160); sun.updateMatrixWorld();
      // off (night, indoors): the map is not redrawn and S.intensity 0 ignores whatever it still holds
      if (api.k > 0) { renderer.shadowMap.needsUpdate = true; api.stats.maps++; }
    },
  };
  return api;
}
