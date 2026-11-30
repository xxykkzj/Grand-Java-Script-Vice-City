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
  const api = {
    k: 0,                     // the current strength 0..1 (the blob shadows fade by 1 - k)
    stats: { maps: 0, half: 25 },
    get on() { return on; },
    set(v) {
      on = !!v;
      renderer.shadowMap.enabled = on; sun.castShadow = on;
      api.k = 0; S.intensity = 0;          // fades in from the next frame (an empty map must never darken anything)
      if (!on) { sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); api.k = 0; if (S.map) { S.map.dispose(); S.map = null; } }
    },
    // flag every mesh whose material is tagged (call once the world is built, and again for late additions)
    tagScene(root = scene) {
      root.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const t = (Array.isArray(o.material) ? o.material[0] : o.material).userData.shadow;
        if (t) { o.castShadow = t[0]; o.receiveShadow = t[1]; }
      });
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
      sun.target.position.copy(c); sun.target.updateMatrixWorld();
      sun.position.copy(c).addScaledVector(dir, 160); sun.updateMatrixWorld();
      // off (night, indoors): the map is not redrawn and S.intensity 0 ignores whatever it still holds
      if (api.k > 0) { renderer.shadowMap.needsUpdate = true; api.stats.maps++; }
    },
  };
  return api;
}
