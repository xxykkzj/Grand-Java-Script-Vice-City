// Cars (one batch for everyday/hero bodies), bikes, the tank, helicopter and tank shells.
import { phases } from '../app/boot.js';
import * as THREE from 'three';
import { clamp, damp, angleDelta, pushOut, nextSolidIndex, PI, reducedMotion, nightU, wetU, rng } from '../core/util.js';
import { clampToWorld, HX, pastWestSeawall, seaPull } from '../world/layout.js';
import { carGeometry, carGlassGeometry, patrolKitGeometry, tankGeometry, heliGeometry, bikeGeometry } from './models.js';
import { kitGeometry, kitPaint } from '../world/kits.js';
import { createGlow } from '../world/glow.js';
import { VTYPES, BATCHED, shapeOf, pickWeighted, PARKED_WEIGHTS, proxyGeometry } from './types.js';
import { HERO, HERO_N, createHeroLayer, heroTemplate } from './heroCars.js';
import { mid } from './heroCarMid.js';
import { spanY } from '../world/causewaySpan.js';
import { onViaduct, viaductY, palisadeY } from '../world/palisade.js';
import { linkY, BASCULE_MAX_LIFT, BASCULE_RAMP_MAX } from '../world/links.js';
import { quality } from '../core/quality.js';
import { lampPatch } from '../world/lamplight.js';
import { shadowTag, shadowMoving } from '../world/shadows.js';
import { envMaterial, envU } from '../world/envlight.js';
import { headU, headSky, createBeams, HEAD_MAX } from '../world/headlamps.js';

// High: a cheap reflection on the paint from the environment cube (world/envlight.js): a faint gloss face-on,
// stronger at grazing angles (Fresnel), blurred by sampling a lower mip. Added before the lamp patch.
function envPaint(sh) {
  sh.uniforms.uEnvCube = envU.uEnvCube;
  sh.fragmentShader = '#ifdef NC_ENV\nuniform samplerCube uEnvCube;\n#endif\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
    #ifdef NC_ENV
    {
      vec3 vv = normalize(vViewPosition);
      vec3 rv = inverseTransformDirection(reflect(-vv, normal), viewMatrix);
      float fr = pow(1.0 - clamp(dot(normal, vv), 0.0, 1.0), 4.0);
      outgoingLight += textureCube(uEnvCube, rv, 1.2).rgb * (0.05 + 0.4 * fr) * clamp(dot(diffuseColor.rgb, vec3(0.6)) + 0.25, 0.0, 1.0);
    }
    #endif
    #include <opaque_fragment>`);
}

export const CAP = 110;
const POLICE = 6, BIKES = 16, HELIS = 2;
// Vehicle condition (see game/damage.js for the stages, smoke, fire and explosions)
export const MAXHP = { car: 100, bike: 60, tank: 420, heli: 140 };
export function resetDamage(v) {
  v.maxHp = (v.spec && v.spec.hp) || MAXHP[v.kind] || 100; v.hp = v.maxHp;
  Object.assign(v, { burn: 0, wreck: false, char: 0, dent: 0, perf: 1, cut: false, dead: false, landed: false, wreckT: 0, bailed: false, blame: -99, smokeT: 0, sputT: 1, stage: 0, sink: null });
}
const SOOT = new THREE.Color('#1c1517');
const BIKE_PAINT = ['#ff3f6a', '#27d8cf', '#ffd447', '#f6f1e7', '#9b7bff', '#ff8a3d'];
export const PATROL_TEAL = '#19b8b0';
// A car steered by the traffic AI along its lane (not by physics).
export const onRails = (c) => !!c.ai && !(c.ai.stun > 0) && !c.ai.pursuit;
const PAINT = ['#ffb3d1', '#9fe8dc', '#fff0a8', '#b9d4ff', '#ffc39a', '#d6bcff', '#f6f1e7', '#ff8fb0', '#7fe0ff'];
const HOT_PINK = '#ff1f9c';

// All hero types share the batch paint/dent path, including the sedan.
// A6 white panels take instance paint; glass, tyres, lamps and livery retain their own colours.
function everydayGeometry(id, template) {
  if (HERO[id]) {
    const g = mid(id), color = g.attributes.color, flags = new Float32Array(color.count);
    // Every type must match hero body length; width metadata exists only for the later A1 types.
    // Keep tyres at road level rather than fitting the tyre-less body's vertical bounds.
    if (template) {
      g.computeBoundingBox();
      const b = g.boundingBox, target = template.body.boundingBox;
      const sx = template.width ? template.width / (b.max.x - b.min.x) : 1, sz = template.length / (b.max.z - b.min.z);
      const ox = template.width ? target.min.x - b.min.x * sx : 0, oz = target.min.z - b.min.z * sz;
      g.scale(sx, 1, sz); g.translate(ox, 0, oz);
    }
    for (let i = 0; i < color.count; i++) flags[i] = +(color.getX(i) === 1 && color.getY(i) === 1 && color.getZ(i) === 1);
    g.setAttribute('aFlag', new THREE.BufferAttribute(flags, 1));
    return g;
  }
  const T = VTYPES[id];
  return T.geo ? T.geo(template) : kitGeometry(T.kit, { scale: T.s, flags: true });
}

// Collision shapes: a row of circles along the body, [offset along the heading, radius]. The car's
// front circle reaches the bumper, so the bonnet no longer slides into lamp posts and walls.
const SHAPES = {
  car: [[1.3, 1.0], [0, 1.0], [-1.3, 1.0]],
  truck: [[1.65, 1.05], [0, 1.05], [-1.65, 1.05]],
  bike: [[0.62, 0.45], [-0.72, 0.45]],
  tank: [[1.25, 2.1], [0, 2.1], [-1.25, 2.1]],
  heli: [[0.4, 1.6], [-3.6, 0.6]],
};
const REACH = { car: 2.3, truck: 2.75, bike: 1.17, tank: 3.35, heli: 4.2 };
// every vehicle type (vehicles/types.js) gets circles sized to its body; the sedan and the Comet keep theirs
for (const id in VTYPES) {
  if (id === 'sedan' || id === 'comet') { SHAPES[id] = SHAPES[VTYPES[id].kind]; REACH[id] = REACH[VTYPES[id].kind]; continue; }
  SHAPES[id] = shapeOf(VTYPES[id]); REACH[id] = Math.max(...SHAPES[id].map(([o, r]) => Math.abs(o) + r)) + 0.05;
}
export function circlesOf(v, out = []) {
  const sh = SHAPES[v.shape || v.kind] || SHAPES.car, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
  for (let i = 0; i < sh.length; i++) { const o = out[i] || (out[i] = [0, 0, 0]); o[0] = v.x + fx * sh[i][0]; o[1] = v.z + fz * sh[i][0]; o[2] = sh[i][1]; }
  out.length = sh.length;
  return out;
}
// distance from a point to the vehicle's body (negative inside it)
const _cs = [];
export function bodyDist(v, x, z) {
  let best = 1e9;
  for (const c of circlesOf(v, _cs)) best = Math.min(best, Math.hypot(x - c[0], z - c[1]) - c[2]);
  return best;
}

// Dents (game/damage.js c.dent, 0..1): the bonnet sags and crumples, the nose pushes in, the bumpers hang
// askew. Written for the everyday sedan (half length 2.26 m, 1.6 m tall); any other body is mapped onto it by
// its own half length hl and height ht, so every car (the batch's kit cars and the close-ups too) dents alike.
const DENT_GLSL = `
vec3 dentOffset(vec3 p, float dmg, float hl, float ht) {
  if (dmg <= 0.0) return vec3(0.0);
  vec3 q = vec3(p.x, p.y * 1.6 / ht, p.z * 2.26 / hl), d = vec3(0.0);
  float front = smoothstep(0.85, 2.2, q.z), top = smoothstep(0.55, 0.98, q.y);
  d.y -= dmg * front * top * (0.15 + 0.07 * sin(q.x * 9.0 + q.z * 5.0));
  d.z -= dmg * smoothstep(1.7, 2.3, q.z) * 0.16;
  float lowB = 1.0 - smoothstep(0.5, 0.62, q.y);
  d.y -= dmg * lowB * (step(2.1, q.z) * (q.x + 1.0) * 0.07 + step(q.z, -2.1) * (1.0 - q.x) * 0.06);
  d.x += dmg * lowB * step(2.1, abs(q.z)) * 0.08;
  return d * vec3(1.0, ht / 1.6, hl / 2.26);
}
`;
// WebGL2 can draw the visible fleet in one pass even without multi-draw. Keep the
// original batch as the source of instance state and as the shadow caster.
function fleetFallback(batch, dentData) {
  const rowSize = 256, { position, normal, color, aFlag } = batch.geometry.attributes;
  const atlasHeight = Math.ceil(position.count / rowSize);
  const atlasData = new Float32Array(rowSize * atlasHeight * 12);
  for (let i = 0; i < position.count; i++) {
    const p = i * 3, t = i * 12;
    for (let k = 0; k < 3; k++) {
      atlasData[t + k] = position.array[p + k];
      atlasData[t + 4 + k] = normal.array[p + k];
      atlasData[t + 8 + k] = color.array[p + k];
    }
    atlasData[t + 3] = aFlag.array[i];
  }
  const atlas = new THREE.DataTexture(atlasData, rowSize * 3, atlasHeight, THREE.RGBAFormat, THREE.FloatType);
  atlas.needsUpdate = true;
  const state = new Float32Array(batch.maxInstanceCount * 24);
  const instances = new THREE.DataTexture(state, 6, batch.maxInstanceCount, THREE.RGBAFormat, THREE.FloatType);
  // Pack the slot in the low bits. A uint keeps the atlas address exact.
  const stride = 2 ** Math.ceil(Math.log2(batch.maxInstanceCount));
  const mat = envMaterial(shadowTag(new THREE.MeshLambertMaterial({ vertexColors: true }), false, true));
  mat.customProgramCacheKey = () => 'vehicle-fleet-fallback';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFleetAtlas = { value: atlas };
    sh.uniforms.uFleetInstances = { value: instances };
    sh.vertexShader = `attribute uint aFleetVertex;
      uniform highp sampler2D uFleetAtlas, uFleetInstances;
      ${DENT_GLSL}` + sh.vertexShader.replace('#include <color_vertex>', `
      #include <color_vertex>
      int slot = int(aFleetVertex % ${stride}u), vertex = int(aFleetVertex / ${stride}u);
      ivec2 uv = ivec2(3 * (vertex % ${rowSize}), vertex / ${rowSize});
      vec4 local = texelFetch(uFleetAtlas, uv, 0);
      vec3 surface = texelFetch(uFleetAtlas, uv + ivec2(2, 0), 0).rgb;
      vec4 paint = texelFetch(uFleetInstances, ivec2(4, slot), 0);
      vColor.rgb = mix(surface, paint.rgb, step(0.5, mod(local.w, 2.0))) * paint.a;
      mat4 pose = mat4(texelFetch(uFleetInstances, ivec2(0, slot), 0),
                       texelFetch(uFleetInstances, ivec2(1, slot), 0),
                       texelFetch(uFleetInstances, ivec2(2, slot), 0),
                       texelFetch(uFleetInstances, ivec2(3, slot), 0));
    `).replace('#include <beginnormal_vertex>', `
      mat3 basis = mat3(pose);
      vec3 n = texelFetch(uFleetAtlas, uv + ivec2(1, 0), 0).xyz;
      vec3 objectNormal = basis * (n / vec3(dot(basis[0], basis[0]), dot(basis[1], basis[1]), dot(basis[2], basis[2])));
    `).replace('#include <begin_vertex>', `
      vec4 dd = texelFetch(uFleetInstances, ivec2(5, slot), 0);
      vec3 p = local.xyz;
      if (dd.r > 0.0) p += dentOffset(p, dd.r, dd.g, dd.b);
      vec3 transformed = (pose * vec4(p, 1.0)).xyz;
    `);
    envPaint(sh);
    lampPatch(sh);
  };
  const geometry = new THREE.BufferGeometry();
  const bounds = geometry.boundingBox = new THREE.Box3();
  const fleetSphere = geometry.boundingSphere = new THREE.Sphere();
  const mesh = new THREE.Mesh(geometry, mat);
  // Visibility is decided per instance below. Three still needs a center for render sorting.
  mesh.frustumCulled = false;
  mesh.receiveShadow = batch.receiveShadow;
  const view = new THREE.Matrix4(), frustum = new THREE.Frustum();
  const pose = new THREE.Matrix4(), sphere = new THREE.Sphere(), paint = new THREE.Vector4();
  const instanceBounds = new THREE.Box3();
  const ranges = [], visible = new Int32Array(batch.maxInstanceCount).fill(-1);

  function prepare(camera) {
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(batch.matrixWorld);
    frustum.setFromProjectionMatrix(view, camera.coordinateSystem, camera.reversedDepth);
    const count = batch.instanceCount;
    let vertices = 0, changed = false;
    bounds.makeEmpty();
    for (let i = 0; i < count; i++) {
      let id = -1;
      if (batch.getVisibleAt(i)) {
        const model = batch.getGeometryIdAt(i);
        batch.getMatrixAt(i, pose);
        batch.getBoundingSphereAt(model, sphere).applyMatrix4(pose);
        if (frustum.intersectsSphere(sphere)) {
          id = model;
          const range = ranges[id] ?? (ranges[id] = batch.getGeometryRangeAt(id));
          vertices += range.count;
          const offset = i * 24, d = i * 4;
          pose.toArray(state, offset);
          batch.getColorAt(i, paint).toArray(state, offset + 16);
          state[offset + 20] = dentData[d];
          state[offset + 21] = dentData[d + 1];
          state[offset + 22] = dentData[d + 2];
          if (dentData[d] > 0) {
            // Pad the rendered bounds by the maximum displacement in dentOffset.
            const displacement = Math.hypot(0.08, 0.22 * dentData[d + 2] / 1.6, 0.16 * dentData[d + 1] / 2.26);
            sphere.radius += dentData[d] * displacement * pose.getMaxScaleOnAxis();
          }
          bounds.union(sphere.getBoundingBox(instanceBounds));
        }
      }
      changed ||= visible[i] !== id;
      visible[i] = id;
    }
    mesh.visible = vertices > 0;
    if (!mesh.visible) {
      bounds.min.set(0, 0, 0);
      bounds.max.set(0, 0, 0);
    }
    // Poses change even when the vertex lookup stream can be reused.
    bounds.getBoundingSphere(fleetSphere);
    if (!vertices) return;
    instances.needsUpdate = true;
    if (!changed) return;
    // Only rebuild the stream when culling or an LOD transition changes its contents.
    let stream = geometry.getAttribute('aFleetVertex');
    if (!stream || stream.count < vertices) {
      geometry.dispose();
      stream = new THREE.BufferAttribute(new Uint32Array(2 ** Math.ceil(Math.log2(vertices))), 1);
      stream.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('aFleetVertex', stream);
      // Keep position.count for non-indexed draws and inventory. Bounds come from the posed models.
      geometry.setAttribute('position', stream);
    }
    let cursor = 0;
    for (let i = 0; i < count; i++) {
      const id = visible[i];
      if (id === -1) continue;
      const { start, count: length } = ranges[id];
      for (let k = 0, key = start * stride + i; k < length; k++, key += stride) stream.array[cursor++] = key;
    }
    stream.clearUpdateRanges();
    stream.addUpdateRange(0, vertices);
    stream.needsUpdate = true;
    geometry.setDrawRange(0, vertices);
  }
  return { mesh, prepare };
}

export function createVehicles(scene, L, fx, audio) {
  const partDone = phases('createVehicles');
  const solids = L.solids, surf = L.surf;
  const glowU = { value: 0 };
  const carMat = envMaterial(shadowTag(new THREE.MeshLambertMaterial({ vertexColors: true }), true, true));
  carMat.customProgramCacheKey = () => 'vehicle-car';
  carMat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glowU;
    // dents: a damaged car's bonnet sags and crumples, the nose pushes in and the bumpers hang askew
    sh.vertexShader = 'attribute float aDmg;\n' + DENT_GLSL + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed += dentOffset(position, aDmg, 2.26, 1.6);`);
    sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace(
      '#include <color_fragment>', '#include <color_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uGlow;');
    envPaint(sh);
    lampPatch(sh);
  };
  const carGeo = carGeometry(), dentCar = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1);
  carGeo.setAttribute('aDmg', dentCar);
  const carMesh = shadowMoving(new THREE.InstancedMesh(carGeo, carMat, CAP));   // casts through a copy holding the cars near you (world/shadows.js)
  carMesh.frustumCulled = false;
  scene.add(carMesh);
  const glass = new THREE.InstancedMesh(carGlassGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false }), CAP);
  glass.instanceMatrix = carMesh.instanceMatrix;
  glass.frustumCulled = false; glass.renderOrder = 3;
  for (let i = 0; i < CAP; i++) glass.setColorAt(i, new THREE.Color(1, 1, 1));
  scene.add(glass);
  const bikeGeo = bikeGeometry(), dentBike = new THREE.InstancedBufferAttribute(new Float32Array(BIKES), 1);
  bikeGeo.setAttribute('aDmg', dentBike);
  const bikeMesh = new THREE.InstancedMesh(bikeGeo, carMat, BIKES);
  bikeMesh.frustumCulled = false; bikeMesh.count = 0;
  scene.add(bikeMesh);
  let nBikes = 0;
  const kit = new THREE.InstancedMesh(patrolKitGeometry(), shadowTag(new THREE.MeshLambertMaterial({ vertexColors: true }), true, false), POLICE);
  kit.frustumCulled = false;
  for (let i = 0; i < POLICE; i++) kit.setColorAt(i, new THREE.Color(1, 1, 1));
  scene.add(kit);
  partDone('base');
  // Everyday cars (including the sedan) and the scooter share one BatchedMesh.
  // The base car/glass instances remain hidden for batched cars; no duplicate windows.
  // The body paint takes the instance colour (aFlag bit 1); the instance alpha chars the whole
  // vehicle when it burns, and every body dents like the sedan (DENT_GLSL, through a per-instance texture)
  const kitIds = [...new Set([...BATCHED, ...Object.keys(HERO)])], kitGeo = {}, templates = {};
  for (const id in HERO) templates[id] = heroTemplate(id);
  let kv = 0;
  const loGeo = {};
  for (const id of kitIds) {
    const T = VTYPES[id]; kitGeo[id] = everydayGeometry(id, templates[id]);
    // Build the far roof profile from the same matched everyday model, including its roof signs.
    kv += kitGeo[id].attributes.position.count;
    if (T.kind === 'car') { loGeo[id] = proxyGeometry(id, kitGeo[id]); kv += loGeo[id].attributes.position.count; }
  }
  const kitMat = envMaterial(shadowTag(new THREE.MeshLambertMaterial({ vertexColors: true }), true, true));
  kitMat.customProgramCacheKey = () => 'vehicle-kit';
  // per-instance dents for the batch: one RGBA texel per instance (dent, half length, height), read by its id
  const DENT_W = 64, DENT_N = CAP + BIKES + HERO_N * 5, dentData = new Float32Array(DENT_W * Math.ceil(DENT_N / DENT_W) * 4);
  const dentTex = new THREE.DataTexture(dentData, DENT_W, Math.ceil(DENT_N / DENT_W), THREE.RGBAFormat, THREE.FloatType);
  dentTex.needsUpdate = true;
  const dims = (g) => { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; return [Math.max(-b.min.z, b.max.z), b.max.y]; };
  const kitDims = {}, heroDims = {};
  for (const id of kitIds) kitDims[id] = dims(kitGeo[id]);
  for (const id in HERO) heroDims[id] = dims(templates[id].body);
  const setDent = (i, dent, d) => { const k = i * 4; dentData[k] = dent; dentData[k + 1] = d[0]; dentData[k + 2] = d[1]; };
  kitMat.onBeforeCompile = (sh) => {
    sh.uniforms.uDentTex = { value: dentTex };
    sh.vertexShader = 'attribute float aFlag;\nuniform highp sampler2D uDentTex;\n' + DENT_GLSL + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_BATCHING
        { int di = int(getIndirectIndex(gl_DrawID)), dw = textureSize(uDentTex, 0).x;
          vec4 dd = texelFetch(uDentTex, ivec2(di % dw, di / dw), 0);
          if (dd.r > 0.0) transformed += dentOffset(position, dd.r, dd.g, dd.b); }
      #endif`).replace('#include <color_vertex>', `#include <color_vertex>
      #ifdef USE_BATCHING_COLOR
        vec4 bc = getBatchingColor( getIndirectIndex( gl_DrawID ) );
        vColor.rgb = mix(color.rgb, bc.rgb, step(0.5, mod(aFlag, 2.0))) * bc.a;
      #endif`);
    envPaint(sh);
    lampPatch(sh);
  };
  for (const id in HERO) kv += templates[id].body.attributes.position.count + templates[id].wheel.attributes.position.count;
  const kitMesh = new THREE.BatchedMesh(CAP + BIKES + HERO_N * 5, kv + 16, 0, kitMat);
  const kitGid = {};
  for (const id of kitIds) kitGid[id] = kitMesh.addGeometry(kitGeo[id]);
  // far away a batched car is drawn as its simple stand-in (types.js proxyGeometry): LOD_LOW / LOD_HIGH metres
  const kitLo = {};
  for (const id in loGeo) kitLo[id] = kitMesh.addGeometry(loGeo[id]);
  const LOD_LOW = 55, LOD_HIGH = 90;
  kitMesh.sortObjects = false;
  // The object-level frustum test uses BatchedMesh.boundingSphere, which three.js computes ONCE (on the
  // first render, when every instance still sat at the origin) and never refreshes when instances move.
  // With it left on, the whole batch was culled whenever that stale sphere (radius ~3 m round the world
  // origin) was off screen, so taxis, vans and trucks blinked out and back in as the camera turned
  // ("see-through" cars: only their shadow, lights and driver left). Per-instance culling below still
  // uses each vehicle's own, up-to-date sphere, so nothing is drawn off screen.
  kitMesh.frustumCulled = false;
  kitMesh.perObjectFrustumCulled = true;
  scene.add(kitMesh);
  const heroes = createHeroLayer(kitMesh, templates);
  const beforeFleet = scene.onBeforeRender;
  let fallback;
  scene.onBeforeRender = function (renderer, world, camera, target) {
    beforeFleet.call(this, renderer, world, camera, target);
    if (renderer.extensions.has('WEBGL_multi_draw')) {
      if (fallback) fallback.mesh.visible = false;
      return;
    }
    if (!fallback) {
      fallback = fleetFallback(kitMesh, dentData);
      scene.add(fallback.mesh);
    }
    fallback.prepare(camera);
  };
  const beforeKit = kitMesh.onBeforeRender;
  kitMesh.onBeforeRender = function (renderer, world, camera, geometry, material, group) {
    if (renderer.extensions.has('WEBGL_multi_draw')) beforeKit.call(this, renderer, world, camera, geometry, material, group);
    // In Three's batch renderer a zero-length range still submits its draw list.
    else geometry.setDrawRange(0, -1);
  };
  kitMesh.onAfterRender = (renderer, world, camera, geometry) => {
    if (!renderer.extensions.has('WEBGL_multi_draw')) geometry.setDrawRange(0, Infinity);
  };
  // who may have a close-up: a car on the street (not the patrol cars, whose light-bar kit fits the everyday sedan)
  partDone('batchHeroes');
  const heroOk = (c) => !c.off && !c.sink && c.kind === 'car' && !c.police;
  const v4 = new THREE.Vector4();
  // headlight pools on the road: one additive instanced quad per car (traffic, kit vehicles, patrol, the
  // Comets and yours), faded in by the night uniform. The instance colour's red channel is the strength:
  // your own car throws a longer, brighter beam than the traffic. One draw call on Low and High alike.
  const poolGeo = new THREE.PlaneGeometry(6, 14); poolGeo.rotateX(-PI / 2); poolGeo.translate(0, 0.06, 9);
  const pools = new THREE.InstancedMesh(poolGeo, new THREE.ShaderMaterial({
    uniforms: { uNight: nightU, uWet: wetU }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `varying vec2 vUv; varying float vK;
      void main(){
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vK = instanceColor.r;
        #else
          vK = 1.0;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `uniform float uNight, uWet; varying vec2 vUv; varying float vK;
      void main(){
        float far = 1.0 - vUv.y, w = abs(vUv.x - 0.5) * 2.0;
        // two lamps: a bright hot spot a few metres ahead fading into a wide, soft throw
        float a = pow(1.0 - far, 1.15) * smoothstep(1.0, 0.1, w / (0.28 + far * 0.72)) * smoothstep(0.0, 0.05, far);
        a += 0.6 * exp(-pow((far - 0.2) * 5.0, 2.0)) * smoothstep(0.75, 0.0, w);
        gl_FragColor = vec4(vec3(1.0, 0.9, 0.7) * a * uNight * (0.5 + uWet * 0.3) * vK, 1.0);
      }`,
  }), CAP);
  for (let i = 0; i < CAP; i++) pools.setColorAt(i, new THREE.Color(1, 1, 1));
  pools.frustumCulled = false; pools.renderOrder = 2;
  scene.add(pools);
  const shGeo = new THREE.PlaneGeometry(2.7, 5.2); shGeo.rotateX(-PI / 2);
  const shadows = new THREE.InstancedMesh(shGeo, new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), CAP);
  shadows.frustumCulled = false; shadows.renderOrder = 1;
  shadows.material.userData.blob = 0.28;    // fades out while the real sun shadow is on (High, world/shadows.js)
  scene.add(shadows);

  // 5 sprites per car, then tank (2), helicopters (2 each), shells (4)
  // 7 sprites per car (tail L/R, head L/R, fire or neon, reversing L/R), then tank (2), helicopters (2 each), shells (4)
  const GPC = 7;
  const glow = createGlow(scene, CAP * GPC + 6 + HELIS * 2 + POLICE * 2);
  const G_TANK = CAP * GPC, G_HELI = G_TANK + 2, G_SHELL = G_HELI + HELIS * 2, G_BAR = G_SHELL + 4;

  // ---- headlights (world/headlamps.js): the nearest cars with their lights on light the road and the people, and on
  // High throw a soft beam; the others keep their lens glow and the cheap additive pool above
  const RED = new THREE.Color('#ff1830'), HEADC = new THREE.Color('#fff0c0'), REV = new THREE.Color('#f4f6ff'), _hc = new THREE.Color();
  const cands = [];
  let nc = 0;
  const BEAMS = 8;
  const beams = createBeams(scene, BEAMS * 2);
  const _bq = new THREE.Quaternion(), _be = new THREE.Euler(0, 0, 0, 'YXZ'), _bp = new THREE.Vector3(), _bs = new THREE.Vector3(), _bm = new THREE.Matrix4(), _z = new THREE.Matrix4().makeScale(0, 0, 0);
  const byD = (a, b) => a.d - b.d;
  function headlamps() {
    const n = Math.min(nc, quality.high ? HEAD_MAX : 4), lk = headSky.k;
    if (nc > 1) { const list = cands.slice(0, nc).sort(byD); for (let i = 0; i < nc; i++) cands[i] = list[i]; }
    let nb = 0;
    const beamOn = quality.high && headSky.haze * lk > 0.01;
    for (let i = 0; i < n; i++) {
      const { c, hl, hw, gy } = cands[i], fx_ = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      const hb = c.driven && api.highBeam ? 1 : 0, dip = c.tx + (hb ? 0.005 : 0.035), cp = Math.cos(dip);
      const k = lk * (c.driven ? 1.15 : 0.85) * (hb ? 1.25 : 1);
      headU.uHeadP.value[i].set(c.x + fx_ * hl, gy + 0.68, c.z + fz * hl, k);
      headU.uHeadD.value[i].set(fx_ * cp, -Math.sin(dip), fz * cp, hb);
      // this car's pool is now real light: hide its additive stand-in
      pools.setMatrixAt(c.idx, _z);
      if (beamOn && nb < BEAMS * 2 - 1 && i < BEAMS) {
        _be.set(dip, c.yaw, 0); _bq.setFromEuler(_be);
        const L = hb ? 26 : 13, sx = hb ? 4.2 : 3.4, sy = hb ? 1.9 : 1.05;
        for (const side of [-1, 1]) {
          _bp.set(c.x + fx_ * (hl - 0.1) + fz * hw * side, gy + 0.62 + (c.y - gy), c.z + fz * (hl - 0.1) - fx_ * hw * side);
          _bm.compose(_bp, _bq, _bs.set(sx, sy, L));
          beams.mesh.setMatrixAt(nb, _bm); beams.mesh.setColorAt(nb, col.setScalar(k * (c.driven ? 1 : 0.8)));
          nb++;
        }
      }
    }
    headU.uHeadN.value = n;
    beams.mesh.count = nb; beams.mesh.visible = nb > 0;
    beams.haze.value = headSky.haze;
    if (nb) { beams.mesh.instanceMatrix.needsUpdate = true; beams.mesh.instanceColor.needsUpdate = true; }
    api.headStats = { sources: n, beams: nb, k: +lk.toFixed(2) };
  }

  partDone('lights');
  const partMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const cars = [];
  const col = new THREE.Color();
  let neon = false;

  function addCar(x, z, yaw, color, extra) {
    if (cars.length >= CAP) return null;
    const c = {
      kind: 'car', label: 'car', x, y: 0, z, yaw, vx: 0, vy: 0, vz: 0, spin: 0, tx: 0, tz: 0, tvx: 0, tvz: 0,
      radius: 1.5, mass: 1, driven: false, color, slip: 0, idx: cars.length, park: { x, z, yaw }, ki: null,
    };
    Object.assign(c, extra);
    if (c.kind === 'bike') {
      if (nBikes >= BIKES) return null;
      Object.assign(c, { bi: nBikes++ });
      bikeMesh.count = nBikes;
    }
    cars.push(c);
    setType(c, c.type || (c.kind === 'bike' ? 'comet' : 'sedan'), c.color);
    return c;
  }
  // give a vehicle a type (vehicles/types.js): its body, handling, size, sound and condition. Cars only
  // become other cars and two-wheelers other two-wheelers. A batched type takes (or reuses) an instance in
  // the BatchedMesh; the Comet hides it and draws from its own instanced mesh.
  function setType(c, id, color, cause = 'setType elsewhere') {
    let T = VTYPES[id];
    if (!T || T.kind !== c.kind) { id = c.kind === 'bike' ? 'comet' : 'sedan'; T = VTYPES[id]; }
    const batched = kitIds.includes(id);
    Object.assign(c, { type: id, spec: T, label: c.police ? 'patrol car' : T.label, shape: id, mass: T.mass, len: T.len,
      radius: c.kind === 'bike' ? 0.95 : id === 'sedan' ? 1.5 : Math.max(1.5, T.w / 2 + 0.55), model: batched ? id : null });
    if (batched) { if (c.ki === null) c.ki = kitMesh.addInstance(kitGid[id]); else kitMesh.setGeometryIdAt(c.ki, kitGid[id]); c.lod = false; }
    else if (c.ki !== null) kitMesh.setVisibleAt(c.ki, false);
    if (T.kit && !T.paint) c.color = kitPaint(T.kit);
    else if (color) c.color = color;
    resetDamage(c);
    tintOf(c);
    c._carTrace?.(cause, ['type', 'model', 'lod'], 'setType');
    return c;
  }
  // paint, darkened with damage (a wreck is charred almost black); the glass smokes over too
  function tintOf(c) {
    if (c.model) {
      col.set(neon ? HOT_PINK : c.color);
      kitMesh.setColorAt(c.ki, v4.set(col.r, col.g, col.b, c.wreck ? 0.15 : 1 - Math.min(1, c.char || 0) * 0.8));
      return;
    }
    const m = c.kind === 'bike' ? bikeMesh : carMesh;
    col.set(neon ? HOT_PINK : c.color);
    if (c.char) col.lerp(SOOT, Math.min(1, c.char) * 0.9);
    m.setColorAt(c.kind === 'bike' ? c.bi : c.idx, col);
    m.instanceColor.needsUpdate = true;
    if (c.kind !== 'bike') { glass.setColorAt(c.idx, col.setScalar(c.wreck ? 0.12 : 1 - (c.char || 0) * 0.5)); glass.instanceColor.needsUpdate = true; }
  }
  // parked at the kerb: a seeded mix of the everyday types (the key's car park asks for vans, pickups and taxis)
  const pr = rng(1312), FROM_KIT = { truck: 'pickup' };
  L.parking.forEach((p, i) => addCar(p.x, p.z, p.yaw, PAINT[i % PAINT.length], { type: p.spawn ? 'sedan' : p.model ? FROM_KIT[p.model] || p.model : pickWeighted(PARKED_WEIGHTS, pr), spawnCar: !!p.spawn }));
  L.bikes.forEach((p, i) => addCar(p.x, p.z, p.yaw, BIKE_PAINT[i % BIKE_PAINT.length], { kind: 'bike', type: p.type, home: p.home, hx: p.x, hz: p.z, hyaw: p.yaw }));
  const PAINTS = PAINT;

  let tank = null;
  const helis = [];
  partDone('fleet');
  const heliNow = () => helis.find((h) => h.driven) || helis.find((h) => h.hi === 0) || helis[0] || null;
  const shells = [];
  const muzzle = new THREE.Vector3(), shotDir = new THREE.Vector3();
  function alignTank(t) {
    t.group.position.set(t.x, t.y, t.z); t.group.rotation.y = t.yaw;
    t.turret.rotation.y = t.turretYaw; t.barrel.rotation.x = -t.elev;
    t.barrel.position.z = 1.2 - t.recoil;
  }
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffe9a0' }));
    m.visible = false; scene.add(m);
    shells.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, mesh: m });
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const p3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1);

  // Push every body circle out of the buildings and the street furniture, moving the whole vehicle.
  const tp = { x: 0, z: 0 };
  function hitSolids(o, bounce) {
    let hit = false;
    o.impact = 0;
    const heli = o.kind === 'heli', sh = SHAPES[o.shape || o.kind] || SHAPES.car;
    for (const [off, r] of sh) {
      const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw);
      tp.x = o.x + fx * off; tp.z = o.z + fz * off;
      const x0 = tp.x, z0 = tp.z;
      for (let i = nextSolidIndex(solids, tp, r); i >= 0; i = nextSolidIndex(solids, tp, r, i)) {
        const b = solids[i];
        if (o.y > b.h) continue;
        const n = pushOut(tp, r, b);
        if (!n) continue;
        hit = true;
        const vn = o.vx * n.nx + o.vz * n.nz;
        if (vn < 0) { o.impact = Math.max(o.impact, -vn); o.vx -= (1 + bounce) * vn * n.nx; o.vz -= (1 + bounce) * vn * n.nz; }
      }
      // street furniture: lamps, palms, hydrants... a car stops dead against a pole (a soft bounce, a thud,
      // never any heat) unless it is going fast enough to flatten it (see world/loose.js); the helicopter
      // only minds the tall things, and only when low
      if (!heli || o.y - (o.floor || 0) < 8) {
        const k = L.props.collide(tp, r, o.y, o, heli ? 0.1 : 0.2, heli ? 3 : 0, o);
        if (k > 0) { hit = true; o.impact = Math.max(o.impact, k); if (k > 4 && (o.driven || !o.ai)) audio.thud(clamp(k / 25, 0.15, 0.8)); }
      }
      o.x += tp.x - x0; o.z += tp.z - z0;
    }
    return hit;
  }
  // keep every circle inside the world (seawall, beach, pier, causeway)
  function clampShape(c, px, pz) {
    let hit = false;
    // out of reach of the seawall unless you hit it very hard; the pier rail gives at modest speed; the beach runs on into the sea
    // (game/sinking.js takes over once something is in the water). Traffic stays on its lanes: it never goes in.
    const kind = c.shape || c.kind, shape = SHAPES[kind] || SHAPES.car;
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), sp = Math.hypot(c.vx, c.vz);
    // Once a circle is over the west wall, rolling drag must not make the trailing circles hit it again.
    const clearingWestWall = !c.ai && sp <= 22 && c.vx < 0 && Math.abs(px + HX) < (REACH[kind] || REACH.car) + 2
      && shape.some(([off]) => pastWestSeawall(px + fx * off, pz + fz * off));
    const wf = c.ai ? 0 : 1 | (sp > 8 ? 2 : 0) | (sp > 22 || clearingWestWall ? 4 : 0);
    for (const [off, r] of shape) {
      tp.x = c.x + fx * off; tp.z = c.z + fz * off;
      const x0 = tp.x, z0 = tp.z;
      if (clampToWorld(tp, Math.min(r, 1), wf)) {
        hit = true;
        const dx = tp.x - x0, dz = tp.z - z0;
        const into = c.vx * dx + c.vz * dz;
        // A diagonal parapet should bounce the inward component and keep
        // the speed along the rail, so a long vehicle can steer out of contact.
        if (into < 0) {
          const bounce = 1.3 * into / (dx * dx + dz * dz);
          c.vx -= dx * bounce;
          c.vz -= dz * bounce;
        }
        c.x += dx;
        c.z += dz;
      }
    }
    return hit;
  }

  const GRAV = 22;
  const _grad = { gx: 0, gz: 0 }, _prevGrad = { gx: 0, gz: 0 };

  // True surface gradient (dy/dx, dy/dz) at (x, z) without edge-drop artifacts.
  function surfaceGrad(sl, x, z, h0, out) {
    if (!sl || sl.rect) { out.gx = 0; out.gz = 0; return out; }
    if (sl.grad) return sl.grad(x, z, out);
    if (!sl.curve) { out.gx = sl.fx * sl.slope; out.gz = sl.fz * sl.slope; return out; }
    const d = 0.5;
    const xp = surf.heightOn(sl, x + d, z), xm = surf.heightOn(sl, x - d, z);
    const zp = surf.heightOn(sl, x, z + d), zm = surf.heightOn(sl, x, z - d);
    out.gx = xp > -1e8 && xm > -1e8 ? (xp - xm) / (2 * d)
      : xp > -1e8 ? (xp - h0) / d
      : xm > -1e8 ? (h0 - xm) / d : 0;
    out.gz = zp > -1e8 && zm > -1e8 ? (zp - zm) / (2 * d)
      : zp > -1e8 ? (zp - h0) / d
      : zm > -1e8 ? (h0 - zm) / d : 0;
    return out;
  }

  // Ground pitch and roll sampled under the front/rear axles (and track for four-wheelers).
  function sampleAttitude(c, gh, gx, gz) {
    const T = c.spec || VTYPES.sedan, B = c.kind === 'bike';
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lx = fz, lz = -fx;
    const wb = clamp((T.len || 4.4) * 0.32, 0.7, 3.6);
    const tw = B ? 0 : clamp((T.w || 1.9) * 0.42, 0.65, 1.2);
    const probe = (dx, dz) => {
      const exp = gh + gx * dx + gz * dz;
      const h = surf.at(c.x + dx, c.z + dz, Math.max(gh, exp) + 0.55);
      // Hold the surface plane when a wheel overhangs a kicker lip, roof edge, or sheer drop.
      return Math.abs(h - exp) > 0.55 ? exp : h;
    };
    let hF, hR, roll = 0;
    if (B) {
      hF = probe(fx * wb, fz * wb);
      hR = probe(-fx * wb, -fz * wb);
    } else {
      const hFL = probe(fx * wb + lx * tw, fz * wb + lz * tw);
      const hFR = probe(fx * wb - lx * tw, fz * wb - lz * tw);
      const hRL = probe(-fx * wb + lx * tw, -fz * wb + lz * tw);
      const hRR = probe(-fx * wb - lx * tw, -fz * wb - lz * tw);
      hF = (hFL + hFR) * 0.5; hR = (hRL + hRR) * 0.5;
      const hL = (hFL + hRL) * 0.5, hRt = (hFR + hRR) * 0.5;
      roll = clamp(Math.atan2(hL - hRt, 2 * tw), -0.35, 0.35);
    }
    c.tx0 = clamp(-Math.atan2(hF - hR, 2 * wb), -0.55, 0.55);
    c.tz0 = B && !c.ai && !c.driven ? 0.2 : roll;
  }

  // Up and down: cars and bikes follow the ground they are on (the street, a stunt ramp, a raised deck, a
  // roof); when it falls away under them (off a ramp, a raised drawbridge leaf, a deck edge) or a sharp crest
  // curves away faster than gravity, they launch from their real velocity along the surface (hs * slope), not
  // frame-to-frame dy/dt. Steep cliffs and faces too tall to climb stop them like a wall.
  function vertical(c, dt, px, pz) {
    const hs = Math.hypot(c.vx, c.vz);
    if (c.air) {
      const prevY = c.y;
      c.vy -= GRAV * dt; c.y += c.vy * dt; c.tx += c.tvx * dt; c.tz += c.tvz * dt;
      c.flipA = (c.flipA || 0) + Math.abs(c.tvz) * dt + Math.abs(c.tvx) * dt;
      if (!c.tvx && !c.tvz && !(c.kind === 'bike' && c.driven && c.tx < -0.2)) c.tx = damp(c.tx, clamp(-Math.atan2(c.vy, Math.max(hs, 5)) * 0.8, -0.7, 0.7), 4, dt);
      c.airT = (c.airT || 0) + dt; c.apex = Math.max(c.apex || 0, c.y);
      const gh = c.gy = surf.at(c.x, c.z, Math.max(c.y, prevY) + 0.3), sl = surf.last;
      if (c.y <= gh) {
        const impact = -c.vy, flip = Math.abs(c.flipA || 0);
        c.y = gh; c.air = false; c.surf = sl; c.tvx = c.tvz = 0;
        c.tx = angleDelta(0, c.tx); c.tz = angleDelta(0, c.tz);
        c.vy = impact > 7 && !sl && c.airT < 0.25 ? impact * 0.3 : 0;   // a hard bounce off the street after a short hop
        if (c.vy > 0) c.air = true;
        if (api.onLand) api.onLand(c, impact, sl, flip);
        // landing hard dents it a little (game/damage.js thresholds apply)
        if (api.onImpact && impact > 9) api.onImpact(c, impact * 0.6, null);
        c.airT = 0; c.apex = 0; c.flipA = 0; c.vyRamp = 0;
        const g = surfaceGrad(sl, c.x, c.z, gh, _grad);
        c.gx = g.gx; c.gz = g.gz;
        sampleAttitude(c, gh, g.gx, g.gz);
      }
      return;
    }
    // nothing drives under the causeway's arched span, viaduct, links, or Sawgrass trestle (there is only water
    // there): a car set down beneath them (a debug spawn, a save from before the span) belongs on the deck
    const sy = onViaduct(c.x, c.z) ? viaductY(c.x) : (linkY(c.x, c.z) || spanY(c.x, c.z));
    // Limit up-step by speed so cars never pop up 0.75 m ledges, while keeping 0.2-0.34 m curbs drivable.
    const stepCap = Math.max(0.42, hs * dt * 0.62 + 0.14);
    const top = surf.at(c.x, c.z), topSurf = surf.last;
    const bridgeSnap = (sy > 0 && c.y < sy - 0.5) || (!!(topSurf && topSurf.trestle) && c.y < top - 0.35);
    const gh = c.gy = bridgeSnap ? top : surf.at(c.x, c.z, c.y + stepCap), sl = bridgeSnap ? topSurf : surf.last;
    if (!bridgeSnap && top - c.y > stepCap && top > gh) {
      // a face too tall to climb: back to where we were, bounce off
      c.x = px; c.z = pz; c.impact = Math.max(c.impact || 0, hs); c.vx *= -0.25; c.vz *= -0.25;
      if (hs > 4 && (c.driven || !c.ai)) audio.thud(clamp(hs / 25, 0.2, 0.8));
      if (api.onImpact && hs > 7) api.onImpact(c, hs * 0.8, null);
      return;
    }
    const g = surfaceGrad(sl, c.x, c.z, gh, _grad);
    const gradMag = Math.hypot(g.gx, g.gz);
    // Only near-sheer faces (> ~55 deg, slope > 1.4: retaining walls) stop a car. A steep hillside is not a wall:
    // the car drives onto it, loses traction (see the drive step) and gravity rolls it back down, as it would
    // for real (the owner, 12-18: "too steep means not enough power, it slides back").
    // T-045: a bascule leaf raised past ~25 deg is a wall too; leaves up to ~25 deg are jump ramps.
    const steepBascule = !!(sl && sl.bascule && sl.bascule.lift * BASCULE_MAX_LIFT > BASCULE_RAMP_MAX && !(c.surf && c.surf.bascule === sl.bascule && c.y > 0.5));
    const cliff = !!(sl && !sl.kicker && !sl.median && gradMag > 1.4 && gh > c.y + 0.04);
    if (!bridgeSnap && sl && (steepBascule || cliff) && (c.vx * g.gx + c.vz * g.gz) > 0) {
      c.x = px; c.z = pz;
      const nx = g.gx / (gradMag || 1), nz = g.gz / (gradMag || 1), vn = c.vx * nx + c.vz * nz;
      if (vn > 0) {
        c.impact = Math.max(c.impact || 0, vn);
        c.vx -= 1.25 * vn * nx; c.vz -= 1.25 * vn * nz;
        if (vn > 4 && (c.driven || !c.ai)) audio.thud(clamp(vn / 25, 0.2, 0.8));
        if (api.onImpact && vn > 7) api.onImpact(c, vn * 0.8, null);
      }
      return;
    }
    const prev = c.surf;
    const pg = surfaceGrad(prev, px, pz, c.y, _prevGrad);
    const vySurf = c.vx * pg.gx + c.vz * pg.gz;
    const vyNew = c.vx * g.gx + c.vz * g.gz;
    const dy = gh - c.y;
    // Off a ramp/deck/drawbridge edge: launch from real velocity along the surface being left (not a curb).
    const basculeStep = !!(prev && prev.bascule && sl && sl.bascule === prev.bascule && sl !== prev && vySurf > 2.0);
    if (!bridgeSnap && sl !== prev && !(prev && prev.median) && (dy < -0.12 || basculeStep)) {
      c.air = true;
      c.vy = clamp(vySurf, 0, prev && prev.kicker ? 16 : 14);
      c.vyRamp = c.vy; c.airT = 0; c.apex = c.y; c.flipA = 0;
      const kickUp = !!(prev && prev.kicker && (!prev.bascule || vySurf > 0.5));
      if (kickUp && api.onTakeoff) api.onTakeoff(c, prev, hs);
      // a little twist off a kicker at speed: half the fun of the jump (never with reduced motion)
      if (kickUp && !reducedMotion && hs > 14 && c.kind !== 'bike' && Math.abs(c.steerLast || 0) > 0.5) c.tvz = -Math.sign(c.steerLast) * 6.6;
      c.surf = null; c.gx = 0; c.gz = 0;
      return;
    }
    // Continuous convex crest at very high speed: float briefly only when the road curves down faster than gravity.
    if (!bridgeSnap && dt > 0 && prev && !prev.median && sl === prev && vySurf > 2.0 && (vyNew - vySurf) / dt < -GRAV * 1.15) {
      c.air = true;
      c.vy = clamp(vySurf * 0.55, 0, 5.5);
      c.vyRamp = c.vy; c.airT = 0; c.apex = c.y; c.flipA = 0;
      c.surf = null; c.gx = 0; c.gz = 0;
      return;
    }
    c.vyRamp = clamp(vyNew, -16, 16);
    if (bridgeSnap) {
      c.y = gh;
    } else {
      const expDy = vyNew * dt;
      if (dy > 0) {
        // Track smooth slopes without tire sink; damp sudden upward curb steps (0.2-0.34 m).
        const slopeUp = Math.max(0, expDy) + 0.04;
        if (dy <= slopeUp) c.y = gh;
        else c.y = Math.min(gh, c.y + slopeUp + Math.min(dy - slopeUp, (4.5 + hs * 0.15) * dt));
      } else if (dy < 0) {
        const slopeDn = Math.min(0, expDy) - 0.04;
        if (dy >= slopeDn) c.y = gh;
        else c.y = Math.max(gh, c.y + slopeDn - Math.min(slopeDn - dy, (6.0 + hs * 0.15) * dt));
      }
    }
    c.vy = 0; c.surf = sl;
    c.gx = g.gx; c.gz = g.gz;
    sampleAttitude(c, gh, g.gx, g.gz);
  }

  function updateCar(c, dt, user, sample) {
    if (c.off || c.sink || onRails(c)) return;
    // a parked car at rest: nothing to integrate until something moves it (keep resting slope attitude)
    if (!c.driven && !c.ai && !c.air && c.vx * c.vx + c.vz * c.vz < 0.0004 && !c.vy && Math.abs(c.spin) < 0.01
      && Math.abs(c.tx - (c.tx0 || 0)) < 0.01 && Math.abs(c.tz - (c.tz0 ?? (c.kind === 'bike' ? 0.2 : 0))) < 0.01) {
      c.vx = c.vz = 0; c.impact = 0; return;
    }
    const inp = c.wreck ? null : c.driven ? user : c.ai && c.ai.pursuit && !(c.ai.stun > 0) ? c.ai.inp : null;
    const perf = c.perf || 1;
    const B = c.kind === 'bike', T = c.spec || VTYPES.sedan;
    if (!c.air && c.vy > 0.5) c.air = true;                 // thrown by a blast
    let vf = 0, vl = 0;
    const topSp = T.top * (0.55 + 0.45 * perf);
    if (inp && !c.air) {
      let fx_ = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      vf = c.vx * fx_ + c.vz * fz;
      const sf = clamp(Math.abs(vf) / 6, 0, 1) * (vf >= 0 ? 1 : -1);
      c.yaw += inp.steer * sf * (T.steer / (1 + Math.abs(vf) * 0.03)) * (inp.hand ? 1.4 : 1) * dt;
      c.steerLast = inp.steer;
      fx_ = Math.sin(c.yaw); fz = Math.cos(c.yaw);
      const rx = -fz, rz = fx_;
      vf = c.vx * fx_ + c.vz * fz;
      vl = c.vx * rx + c.vz * rz;
      const g = c.surf ? surfaceGrad(c.surf, c.x, c.z, c.y, _grad) : (_grad.gx = _grad.gz = 0, _grad);
      const gm = Math.hypot(g.gx, g.gz);
      const sinInv = gm > 1e-4 ? 1 / Math.sqrt(1 + gm * gm) : 0;
      const agx = -GRAV * g.gx * sinInv, agz = -GRAV * g.gz * sinInv;
      const gFwd = agx * fx_ + agz * fz, gLat = agx * rx + agz * rz;
      // steep ground (> ~30 deg): the tyres lose their bite, so throttle can't beat gravity and the car slides back
      const bite = gm > 0.58 ? clamp(1 - (gm - 0.58) / 0.45, 0.2, 1) : 1;
      if (inp.throttle > 0) { if (!c.cut) vf += T.acc * perf * bite * (1 - clamp(vf / topSp, 0, 1)) * dt; }
      else if (inp.throttle < 0) { vf -= (vf > 0.5 ? T.brake : 14 * Math.min(1, T.acc / 20)) * dt; if (vf < -14) vf = -14; }
      else {
        // Lower rolling resistance when coasting with gravity on a hill so cars genuinely gain speed downhill.
        const rollRes = Math.abs(gFwd) > 1.2 && (vf === 0 || Math.sign(vf) === Math.sign(gFwd)) ? 1.0 : 2.5;
        vf -= Math.sign(vf) * Math.min(Math.abs(vf), rollRes * dt);
      }
      if (gm > 1e-4) {
        if (inp.hand && Math.abs(vf) < 1.5 && Math.abs(gFwd) < 12) {
          vf = 0;
        } else {
          // Stunt ramps and their landing boxes were tuned before slope gravity; soften uphill drag under throttle
          // so designed jumps stay within 10% of their original arcs.
          const stuntUp = c.surf && c.surf.stunt && inp.throttle > 0 && gFwd < 0;
          const gScale = stuntUp ? 0.2 : 1.0;
          const effG = inp.throttle === 0 && Math.abs(vf) < 0.25 && Math.abs(gFwd) < 1.1 ? 0 : gFwd * gScale;
          vf += effG * dt;
        }
      }
      vf *= Math.exp(-(inp.hand ? 1.3 : 0.3) * dt);
      // lateral grip: lose it under handbrake or once already sliding => drift; tire grip resists cross-slope pull
      const grip = (B ? T.grip : inp.hand ? 1.1 : Math.abs(vl) > 7 ? T.grip * 0.4 : T.grip) * (B ? 1 : bite);
      if (gm > 1e-4 && !B) {
        const excess = Math.max(0, Math.abs(gLat) - grip * 0.6);
        if (excess > 0) vl += Math.sign(gLat) * excess * dt;
      }
      vl *= Math.exp(-grip * dt);
      c.vx = fx_ * vf + rx * vl; c.vz = fz * vf + rz * vl;
      c.slip = Math.abs(vl);
    } else {
      // Parked / coasting without a driver: handbrake holds it on slopes instead of rolling away.
      const k = Math.exp(-(c.air ? 0.2 : 2.4) * dt);
      c.vx *= k; c.vz *= k; c.yaw += c.spin * dt; c.spin *= Math.exp(-2.2 * dt); c.slip = 0;
    }
    const px = c.x, pz = c.z;
    // Later horizontal changes are contact impulses, including the terrain's cliff response.
    if (sample) { sample.vx = c.vx; sample.vz = c.vz; }
    c.x += c.vx * dt; c.z += c.vz * dt;
    vertical(c, dt, px, pz);
    if (!c.air) {
      const pitchG = c.tx0 || 0, rollG = c.tz0 || 0;
      if (inp) {
        if (B) {
          // lean into the turn; the front wheel comes up when you open the throttle from low speed
          c.tz = damp(c.tz, -inp.steer * clamp(Math.abs(vf) / 20, 0, 1) * 0.6, 7, dt);
          const wh = inp.throttle > 0 && vf > 2.5 && vf < 26 && !reducedMotion ? -0.5 : 0;
          c.tx = damp(c.tx, pitchG + wh, inp.throttle > 0 ? 4 : 9, dt);
        } else {
          // Light weight transfer: nose lifts under throttle (stronger uphill), dips braking (stronger downhill).
          let wt = 0;
          if (!reducedMotion) {
            if (inp.throttle > 0 && !c.cut) {
              wt = -0.032 * clamp(1 - vf / topSp, 0.15, 1) * (1 + clamp(-pitchG * 2.5, 0, 1.2));
            } else if ((inp.throttle < 0 && vf > 0.5) || (inp.hand && vf > 2)) {
              wt = 0.038 * clamp(vf / 12, 0.2, 1) * (1 + clamp(pitchG * 2.5, 0, 1.2));
            }
          }
          c.tx = damp(c.tx, pitchG + wt, 11, dt);
          c.tz = damp(c.tz, rollG + clamp(vl * 0.012, -0.12, 0.12), 10, dt);
        }
      } else if (c.vy <= 0) {
        c.tx = damp(c.tx, pitchG, 8, dt);
        c.tz = damp(c.tz, rollG, 8, dt);
      }
    }
    const sp0 = Math.hypot(c.vx, c.vz);
    hitSolids(c, 0.35);
    if (c.impact > 0 && api.onImpact) api.onImpact(c, c.impact, null);
    if (B && c.driven && sp0 - Math.hypot(c.vx, c.vz) > 11 && api.onThrow) api.onThrow(c, sp0);
    clampShape(c, px, pz);
    // a push-out (a retaining wall, the world's edge) must never leave the car buried in a bank higher than it
    // stands, out of reach of its own climb check (the owner, 12-18: stuck inside a Palisade hillside); go back
    // to where this frame started instead
    if (!c.air && surf.at(c.x, c.z, c.y + 40) - c.y > 0.75 && surf.at(px, pz, c.y + 40) - c.y <= 0.75) {
      c.x = px; c.z = pz; c.vx *= -0.3; c.vz *= -0.3;
    }
  }

  function updateTank(t, dt, inp, camYaw, camPitch) {
    if (t.sink) { t.group.position.set(t.x, t.y, t.z); t.group.rotation.set(t.tx || 0, t.yaw, 0); return; }
    if (t.driven && !t.wreck) {
      t.speed += inp.throttle * (inp.throttle > 0 ? 10 : 7) * dt;
      t.speed = clamp(t.speed * Math.exp(-1.0 * dt), -6, 13);
      t.yaw += inp.steer * 1.25 * dt * (t.speed < -0.5 ? -1 : 1);
      t.turretYaw += angleDelta(t.turretYaw, camYaw - t.yaw) * (1 - Math.exp(-7 * dt));
      t.elev = damp(t.elev, clamp(0.2 - camPitch * 0.35, 0.02, 0.3), 6, dt);
    } else t.speed *= Math.exp(-3 * dt);
    t.vx = Math.sin(t.yaw) * t.speed; t.vz = Math.cos(t.yaw) * t.speed;
    t.x += t.vx * dt; t.z += t.vz * dt;
    if (hitSolids(t, 0)) t.speed *= Math.exp(-4 * dt);
    if (t.impact > 0 && api.onImpact) api.onImpact(t, t.impact, null);
    clampToWorld(t, 2.8, 1 | (Math.abs(t.speed) > 6 ? 2 : 0));
    // ride the ground (Palisade's hills, decks): tracks climb up to 1.6 m a step, anything taller stops it
    const gh = surf.at(t.x, t.z, (t.y || 0) + 1.6);
    if (gh > (t.y || 0) - 3) t.y = t.gy = gh; else { t.x -= t.vx * dt; t.z -= t.vz * dt; t.speed *= 0.5; }
    t.cool -= dt; t.recoil = damp(t.recoil, 0, 9, dt);
    alignTank(t);
  }

  function updateHeli(h, dt, inp) {
    if (h.sink) {            // sunk: rotor spins down, the helicopter settles on the seabed (game/sinking.js moves it)
      h.spool = damp(h.spool, 0, 0.8, dt); h.rotA += h.spool * 30 * dt;
      h.group.position.set(h.x, h.y, h.z); h.group.rotation.set(h.pitchVis || 0, h.yaw, h.rollVis || 0, 'YXZ');
      h.rotor.rotation.y = h.rotA; h.tail.rotation.x = h.rotA * 1.7;
      return;
    }
    const dead = h.hp <= 0 || h.wreck;
    h.spool = damp(h.spool, h.driven && !dead ? 1 : 0, h.driven && !dead ? 1.4 : dead ? 0.35 : 0.5, dt);
    h.rotA += h.spool * 30 * dt;
    const fx_ = Math.sin(h.yaw), fz = Math.cos(h.yaw);
    if (dead && h.y > 0.2) {
      // no lift: it drops, spinning, and lands hard (game/damage.js sets it on fire)
      h.vy -= 13 * dt; h.yaw += 2.6 * dt;
      const k = Math.exp(-0.6 * dt); h.vx *= k; h.vz *= k;
    } else if (h.driven && h.spool > 0.6) {
      h.vy += ((inp.up ? 1 : 0) - (inp.down ? 1 : 0)) * 18 * dt;
      h.vy *= Math.exp(-1.7 * dt);
      if (h.y - h.floor > 0.25) {
        h.yaw += inp.steer * 1.6 * dt;
        h.vx += fx_ * inp.throttle * 22 * dt; h.vz += fz * inp.throttle * 22 * dt;
      }
      const k = Math.exp(-0.75 * dt); h.vx *= k; h.vz *= k;
    } else { h.vy -= 9 * dt; const k = Math.exp(-1 * dt); h.vx *= k; h.vz *= k; }
    h.y += h.vy * dt;
    // the ground under the skids: the street, or any flat roof, helipad or deck (world/surfaces.js)
    const floor = h.floor = surf.at(h.x, h.z, h.y + 0.6);
    // the Solstice Terrace is not a helipad: over it the helicopter is held up and eased off the edge
    const nl = surf.last && surf.last.noLand ? surf.last : null;
    if (nl && !dead && h.y < nl.y + 6) {
      const bb = nl.b, dx = h.x - bb.cx, dz = h.z - bb.cz, d = Math.hypot(dx, dz) || 1;
      h.vy = Math.max(h.vy, (nl.y + 6 - h.y) * 1.5);
      h.vx += dx / d * 7 * dt; h.vz += dz / d * 7 * dt;
      if (h.y < nl.y + 2.6) h.y = nl.y + 2.6;
      if (h.driven && api.onNoLand) api.onNoLand(h);
    }
    if (h.y <= floor) {
      if (dead && !h.landed) { h.landed = true; if (api.onCrash) api.onCrash(h, -h.vy); }
      h.y = floor; if (h.vy < 0) h.vy = 0; const k = Math.exp(-6 * dt); h.vx *= k; h.vz *= k;
    }
    if (h.y > 170) { h.y = 170; h.vy = Math.min(h.vy, 0); }
    h.x += h.vx * dt; h.z += h.vz * dt;
    hitSolids(h, 0.1);
    if (h.impact > 0 && api.onImpact) api.onImpact(h, h.impact, null);
    // soft boundary out at sea: past SEA_R the fuel warning turns the nose for home and a growing
    // push brings it back; there is no wall, just a firmer hand the further out you go
    // (measured from the line between the two islands' centres, so it hugs both)
    const sp = seaPull(h.x, h.z);
    h.turnBack = sp.over > 0;
    if (h.turnBack) {
      const nx = sp.nx, nz = sp.nz, over = sp.over, vout = h.vx * nx + h.vz * nz;
      if (vout > 0) { const k = Math.min(1, dt * (0.8 + over * 0.04)); h.vx -= nx * vout * k; h.vz -= nz * vout * k; }
      h.vx -= nx * Math.min(over, 60) * 0.25 * dt; h.vz -= nz * Math.min(over, 60) * 0.25 * dt;
      if (h.driven && h.y > 0.25) h.yaw += angleDelta(h.yaw, Math.atan2(-nx, -nz)) * (1 - Math.exp(-dt * clamp(over / 30, 0.3, 2)));
      if (over > 90) { h.x -= nx * (over - 90); h.z -= nz * (over - 90); }
    }
    const vf = h.vx * fx_ + h.vz * fz, air = clamp((h.y - h.floor) / 2, 0, 1);
    h.pitchVis = damp(h.pitchVis, clamp(vf * 0.016, -0.35, 0.35) * air, 4, dt);
    h.rollVis = damp(h.rollVis, (h.driven ? -inp.steer * 0.22 : 0) * air, 4, dt);
    h.group.position.set(h.x, h.y, h.z);
    h.group.rotation.set(h.pitchVis, h.yaw, h.rollVis, 'YXZ');
    h.rotor.rotation.y = h.rotA; h.tail.rotation.x = h.rotA * 1.7;
  }

  const CA = [], CB = [];
  function collidePairs(all) {
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      if (a.sink) continue;
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j];
        if (b.sink || Math.abs(a.y - b.y) > 2.2) continue;
        const ra = onRails(a), rb = onRails(b);
        if (ra && rb) continue;
        const reach = (REACH[a.shape || a.kind] || 2.3) + (REACH[b.shape || b.kind] || 2.3);
        if ((b.x - a.x) ** 2 + (b.z - a.z) ** 2 >= reach * reach) continue;
        // deepest overlap between any circle of a and any circle of b
        const slack = ra || rb ? 0.55 : 0;
        let ov = 0, nx = 0, nz = 0;
        for (const p of circlesOf(a, CA)) for (const q2 of circlesOf(b, CB)) {
          const dx = q2[0] - p[0], dz = q2[1] - p[1], d = Math.hypot(dx, dz), o = p[2] + q2[2] - slack - d;
          if (o > ov && d > 1e-4) { ov = o; nx = dx / d; nz = dz / d; }
        }
        if (ov <= 0) continue;
        const wa = b.mass / (a.mass + b.mass);
        a.x -= nx * ov * wa; a.z -= nz * ov * wa; b.x += nx * ov * (1 - wa); b.z += nz * ov * (1 - wa);
        const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (rel < 0) {
          const imp = -1.35 * rel / (1 / a.mass + 1 / b.mass);
          if (a.kind !== 'tank') { a.vx -= imp / a.mass * nx; a.vz -= imp / a.mass * nz; }
          if (b.kind !== 'tank') { b.vx += imp / b.mass * nx; b.vz += imp / b.mass * nz; }
          if (!a.driven && a.kind !== 'tank') a.spin += (Math.random() - 0.5) * imp * 0.25;
          if (!b.driven && b.kind !== 'tank') b.spin += (Math.random() - 0.5) * imp * 0.25;
          if (imp > 6) audio.thud(clamp(imp / 30, 0.2, 1));
          if (imp > 3.5) { if (a.ai) a.ai.stun = Math.max(a.ai.stun || 0, 2.2); if (b.ai) b.ai.stun = Math.max(b.ai.stun || 0, 2.2); }
          if (api.onCollide) api.onCollide(a, b, imp);
          if (api.onImpact) { api.onImpact(a, imp / a.mass, b); api.onImpact(b, imp / b.mass, a); }
          const rider = a.driven ? a : b.driven ? b : null;
          if (rider && rider.kind === 'bike' && -rel > 13 && api.onThrow) api.onThrow(rider, -rel);
        }
      }
    }
  }

  function boom(x, y, z, player, direct) {
    fx.explode(x, y, z);
    audio.boom();
    if (api.onBoom) api.onBoom(x, y, z);
    if (api.onBlast) api.onBlast(x, y, z, direct);
    for (const c of cars) {
      const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz);
      if (d > 13 || c.off) continue;
      if (c.ai) c.ai.stun = 4;
      const k = 1 - d / 13, inv = 1 / Math.max(d, 0.5);
      c.vx += dx * inv * k * 26; c.vz += dz * inv * k * 26; c.vy += 4 + k * 10;
      c.spin += (Math.random() - 0.5) * 10 * k;
      c.tvx = (Math.random() - 0.5) * 9 * k; c.tvz = (Math.random() - 0.5) * 9 * k;
    }
    if (player && !player.hidden) {
      const dx = player.pos.x - x, dz = player.pos.z - z, d = Math.hypot(dx, dz);
      if (d < 10) { const k = (1 - d / 10) / Math.max(d, 0.5); player.vel.x += dx * k * 18; player.vel.z += dz * k * 18; player.vy = 7; player.pos.y += 0.05; }
    }
  }

  const api = {
    highBeam: false, headStats: null,
    cars, glowU, addCar, PAINTS, BIKE_PAINT, onCollide: null, onBoom: null, onShot: null, onThrow: null, onImpact: null, onBlast: null, onCrash: null, circlesOf, bodyDist,
    paint(c, color) { c.color = color; tintOf(c); },
    setType, VTYPES, eye: null,            // eye: the camera position (main.js), for the far-away stand-ins
    heroStats: () => heroes.stats(),      // the close-up cars in use (vehicles/heroCars.js)
    // Recorder reads the actual rendered geometry and visibility, not just c.model (which excludes heroes).
    carVisual(c) {
      const mesh = c.hero || c.model ? kitMesh : c.kind === 'bike' ? bikeMesh : carMesh;
      const index = c.hero ? c.hero.body : c.model ? c.ki : c.kind === 'bike' ? c.bi : c.idx;
      const model = mesh === kitMesh ? `batch:${kitMesh.getGeometryIdAt(index)}` : c.kind === 'bike' ? 'base:comet' : 'base:sedan';
      return { mesh, index, model, parts: c.hero ? [c.hero.body, ...c.hero.wheels] : [index] };
    },
    retint(c) { if (c.kind === 'car' || c.kind === 'bike') tintOf(c); else if (c.mat) c.mat.color.setScalar(1 - Math.min(1, c.char || 0) * 0.8); },
    removeTank() { if (tank) { tank.group.visible = false; scene.remove(tank.group); tank = null; } },
    get tank() { return tank; }, get heli() { return heliNow(); }, helis,
    all() { const a = cars.filter((c) => !c.off); if (tank) a.push(tank); for (const h of helis) a.push(h); return a; },
    nearest(pos, reach = 2.4) {
      let best = null, bd = 1e9;
      for (const v of api.all()) {
        if (Math.abs(v.y - pos.y) > 2.5 || v.wreck || v.sink) continue;
        let d = Math.hypot(v.x - pos.x, v.z - pos.z) - v.radius;
        if (v.len > 5) d = Math.min(d, bodyDist(v, pos.x, pos.z) - 0.4);       // a bus or a truck: from its side, anywhere along it
        if (d < reach && d < bd) { bd = d; best = v; }
      }
      return best;
    },
    spawnTank(x, z, yaw, y = 0) {
      if (!tank) {
        const g = tankGeometry(), mat = partMat.clone();
        const group = new THREE.Group(), turret = new THREE.Group();
        group.add(new THREE.Mesh(g.hull, mat));
        turret.position.set(0, 1.72, -0.2);
        turret.add(new THREE.Mesh(g.turret, mat));
        const barrel = new THREE.Mesh(g.barrel, mat);
        barrel.position.set(0, 0.42, 1.2);
        turret.add(barrel); group.add(turret); scene.add(group);
        tank = { kind: 'tank', label: 'tank', group, turret, barrel, mat, x, y: 0, z, yaw, vx: 0, vz: 0, vy: 0, speed: 0, radius: 3.0, mass: 14, driven: false, turretYaw: 0, elev: 0.1, cool: 0, recoil: 0 };
      }
      Object.assign(tank, { x, z, yaw, y, gy: y, speed: 0 });
      tank.group.position.set(x, y, z);
      if (tank.wreck || !tank.maxHp || tank.hp < tank.maxHp) { resetDamage(tank); api.retint(tank); }
      return tank;
    },
    // which: 0 is the one the ROTORWASH code and the start bring you, 1 waits on a downtown helipad; y: the roof it stands on
    spawnHeli(x, z, yaw, which = 0, y = 0) {
      let heli = helis.find((h) => h.hi === which);
      if (!heli) {
        const g = heliGeometry(), mat = partMat.clone();
        const group = new THREE.Group();
        group.add(new THREE.Mesh(g.body, mat));
        const rotor = new THREE.Mesh(g.rotor, mat); rotor.position.set(0, 2.98, 0);
        const tail = new THREE.Mesh(g.tail, mat); tail.position.set(0.32, 2.3, -5.3);
        group.add(rotor, tail); scene.add(group);
        heli = { kind: 'heli', label: 'helicopter', hi: which, group, rotor, tail, mat, x, y, z, yaw, vx: 0, vy: 0, vz: 0, radius: 2.4, mass: 3, driven: false, spool: 0, rotA: 0, pitchVis: 0, rollVis: 0, floor: y, home: { x, z, yaw, y } };
        helis.push(heli);
      }
      Object.assign(heli, { x, z, yaw, y, floor: y, vx: 0, vy: 0, vz: 0, sink: null, pitchVis: 0, rollVis: 0 });
      if (heli.wreck || !heli.maxHp || heli.hp < heli.maxHp) { resetDamage(heli); api.retint(heli); }
      heli.group.position.set(x, y, z); heli.group.rotation.set(0, yaw, 0);
      return heli;
    },
    setNeon(on) {
      neon = on; glowU.value = on ? 0.85 : 0;
      for (const c of cars) tintOf(c);
    },
    get neon() { return neon; },
    fire() {
      if (!tank || tank.cool > 0 || tank.wreck) return false;
      const s = shells.find((k) => !k.on);
      if (!s) return false;
      // Firing can precede the first render after a spawn or a turret turn.
      alignTank(tank);
      if (!tank.barrel.geometry.boundingBox) tank.barrel.geometry.computeBoundingBox();
      tank.barrel.localToWorld(muzzle.set(0, 0, tank.barrel.geometry.boundingBox.max.z));
      const { x: dx, y: dy, z: dz } = tank.barrel.getWorldDirection(shotDir);
      s.on = true; s.life = 3.5;
      s.x = muzzle.x; s.y = muzzle.y; s.z = muzzle.z;
      s.vx = dx * 85; s.vy = dy * 85; s.vz = dz * 85;
      tank.cool = 0.55; tank.recoil = 0.7; tank.speed -= 1.5;
      fx.puff(s.x, s.y, s.z, dx, dy, dz);
      if (!reducedMotion) fx.shake = Math.max(fx.shake, 0.2);
      audio.shot();
      if (api.onShot) api.onShot(tank.x, tank.z);
      return true;
    },
    update(dt, inp, cam, player) {
      const watcher = dt > 0 ? api.roadMotion : null;
      const tracked = watcher?.car();
      const vx = tracked?.vx, vz = tracked?.vz;
      const smooth = tracked ? { vx, vz } : null;
      for (const c of cars) updateCar(c, dt, inp, c === tracked ? smooth : null);
      if (tank) updateTank(tank, dt, inp, cam.yaw, cam.pitch);
      for (const h of helis) updateHeli(h, dt, inp);
      collidePairs(api.all());
      if (tracked && api.roadMotion === watcher && watcher.car() === tracked) {
        watcher.sample(dt, tracked.yaw, tracked.vx - vx, tracked.vz - vz,
          tracked.vx - smooth.vx, tracked.vz - smooth.vz);
      }

      // shells
      shells.forEach((s, i) => {
        if (s.on) {
          const steps = Math.max(3, Math.ceil(dt * 85)), h = dt / steps;
          for (let k = 0; k < steps && s.on; k++) {
            s.vy -= 12 * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; s.life -= h;
            // The headland is solid. Raised decks only intercept a crossing from above.
            const terrain = s.x > 460 ? palisadeY(s.x, s.z) : 0;
            const floor = Math.max(terrain, surf.at(s.x, s.z, s.y - s.vy * h));
            let hit = s.y <= floor + 0.1 || s.life <= 0 || seaPull(s.x, s.z).over > -200;
            if (!hit) for (const b of solids) if (s.y < b.h && s.x > b.x0 && s.x < b.x1 && s.z > b.z0 && s.z < b.z1) { hit = true; break; }
            let direct = null;
            if (!hit) for (const c of cars) if (!c.driven && !c.off && Math.abs(s.y - c.y - 0.8) < 1.6 && Math.hypot(s.x - c.x, s.z - c.z) < 2.3) { hit = true; direct = c; break; }
            if (!hit) for (const heli of helis) if (!heli.driven && Math.abs(s.y - heli.y - 1.5) < 2 && Math.hypot(s.x - heli.x, s.z - heli.z) < 2.6) { hit = true; direct = heli; }
            if (hit) { s.on = false; boom(s.x, Math.max(s.y, 0.2), s.z, player, direct); }
          }
        }
        s.mesh.visible = s.on;
        if (s.on) { s.mesh.position.set(s.x, s.y, s.z); glow.set(G_SHELL + i, s.x, s.y, s.z, '#ffb45a', 3.2, 1); } else glow.hide(G_SHELL + i);
      });

      // write instance matrices + light sprites
      carMesh.count = shadows.count = cars.length;
      heroes.assign(cars, api.eye, heroOk);
      let nk = 0;
      nc = 0;
      const blink = reducedMotion ? 0.5 : (performance.now() / 180) % 2 < 1 ? 1 : 0;
      for (const c of cars) {
        const g = c.idx * GPC;
        if (c.off) {
          m4.makeScale(0, 0, 0);
          carMesh.setMatrixAt(c.idx, m4); shadows.setMatrixAt(c.idx, m4); pools.setMatrixAt(c.idx, m4);
          if (c.model) kitMesh.setVisibleAt(c.ki, false);
          if (c.kind === 'bike') bikeMesh.setMatrixAt(c.bi, m4);
          for (let k = 0; k < GPC; k++) glow.hide(g + k);
          if (c.police) { kit.setMatrixAt(nk, m4); glow.hide(G_BAR + nk * 2); glow.hide(G_BAR + nk * 2 + 1); nk++; }
          continue;
        }
        e.set(c.tx, c.yaw, c.tz);
        const fx_ = Math.sin(c.yaw), fz = Math.cos(c.yaw), y = c.y + 0.9;
        const dent = c.wreck ? 1 : c.dent || 0;
        if (c.kind === 'bike') dentBike.array[c.bi] = dent;
        else {
          dentCar.array[c.idx] = dent;
          if (c.model) setDent(c.ki, dent, kitDims[c.model]);
          if (c.hero) setDent(c.hero.body, dent, heroDims[c.type]);
        }
        const burning = c.burn > 0 || (c.wreck && c.wreckT < 7);
        if (c.kind === 'bike') {
          // pivot the wheelie on the rear axle
          const up = Math.sin(-Math.min(c.tx, 0));
          m4.compose(p3.set(c.x - fx_ * up * 0.3, c.y + up * 0.72, c.z - fz * up * 0.3), q.setFromEuler(e), s3);
          if (c.model) { kitMesh.setMatrixAt(c.ki, m4); kitMesh.setVisibleAt(c.ki, true); m4.makeScale(0, 0, 0); }
          bikeMesh.setMatrixAt(c.bi, m4);
          m4.makeScale(0, 0, 0); carMesh.setMatrixAt(c.idx, m4);
          q.setFromEuler(e.set(0, c.yaw, 0));
          m4.compose(p3.set(c.x, (c.gy || 0) + 0.03, c.z), q, s3.set(0.3, 1, 0.42)); shadows.setMatrixAt(c.idx, m4); s3.set(1, 1, 1);
          const lit = (c.driven || !!c.ai) && !c.wreck;
          if (lit && c.y - (c.gy || 0) < 0.5) m4.compose(p3.set(c.x, c.gy || 0, c.z), q, s3.set(0.6, 1, 0.8)); else m4.makeScale(0, 0, 0);
          pools.setMatrixAt(c.idx, m4); s3.set(1, 1, 1);
          pools.setColorAt(c.idx, col.setScalar(c.driven ? 0.7 : 0.5));
          if (c.sink) { m4.makeScale(0, 0, 0); shadows.setMatrixAt(c.idx, m4); pools.setMatrixAt(c.idx, m4); for (let k = 0; k < GPC; k++) glow.hide(g + k); continue; }
          glow.hide(g + 5); glow.hide(g + 6);
          const brk = c.driven ? inp.throttle < 0 : !!c.ai && c.ai.braking;
          glow.set(g, c.x - fx_ * 1.3, y + 0.16, c.z - fz * 1.3, '#ff1830', brk ? 2.4 : lit ? 1.5 : 0.9, brk ? 1 : lit ? 0.3 : 0);
          glow.set(g + 2, c.x + fx_ * 0.95, y, c.z + fz * 0.95, '#fff0c0', lit ? 2.4 : 0, 0.12);
          glow.hide(g + 1); glow.hide(g + 3);
          if (burning) glow.set(g + 4, c.x, c.y + 0.9, c.z, '#ff8a3d', 3.5 + Math.random() * 1.5, 0.7);
          else if (neon) glow.set(g + 4, c.x, c.y + 0.5, c.z, HOT_PINK, 5, 0.35); else glow.hide(g + 4);
          continue;
        }
        m4.compose(p3.set(c.x, c.y, c.z), q.setFromEuler(e), s3);
        if (c.hero) {
          // up close: the hero body and its four wheels stand in for the everyday model (vehicles/heroCars.js)
          col.set(neon ? HOT_PINK : c.color);
          const steer = c.driven ? inp.steer : c.ai && c.ai.pursuit ? c.ai.inp.steer : null;
          heroes.place(c, m4, col, c.wreck ? 0.15 : 1 - Math.min(1, c.char || 0) * 0.8, c.vx * fx_ + c.vz * fz, steer, dt, !(c.driven && api.firstPerson));
          if (c.model) kitMesh.setVisibleAt(c.ki, false);
          m4.makeScale(0, 0, 0);
        } else if (c.model) {
          // driving it in first person: the cockpit overlay stands in for the body, whose glass is opaque from inside
          kitMesh.setMatrixAt(c.ki, m4); kitMesh.setVisibleAt(c.ki, !(c.driven && api.firstPerson)); m4.makeScale(0, 0, 0);
          if (kitLo[c.model] !== undefined && api.eye) {
            // Widen on the promotion side, keeping the previous maximum detailed draw distance.
            const R = (quality.high ? LOD_HIGH : LOD_LOW) + (c.lod ? -12 : 4), lod = (c.x - api.eye.x) ** 2 + (c.z - api.eye.z) ** 2 > R * R && !c.driven;
            if (lod !== c.lod) { c.lod = lod; kitMesh.setGeometryIdAt(c.ki, lod ? kitLo[c.model] : kitGid[c.model]); c._carTrace?.('LOD', ['lod', 'model'], 'distance'); }
          }
        }
        carMesh.setMatrixAt(c.idx, m4);
        if (c.model || c.hero) m4.compose(p3, q, s3);
        if (c.sink) { m4.makeScale(0, 0, 0); shadows.setMatrixAt(c.idx, m4); pools.setMatrixAt(c.idx, m4); for (let k = 0; k < GPC; k++) glow.hide(g + k); continue; }
        if (c.police) {
          kit.setMatrixAt(nk, m4);
          kit.setColorAt(nk, col.setScalar(c.wreck ? 0.14 : 1 - (c.char || 0) * 0.6));
          const hot = c.ai && c.ai.siren ? 1 : 0;
          glow.set(G_BAR + nk * 2, c.x - fx_ * 0.5 - fz * 0.32, c.y + 1.85, c.z - fz * 0.5 + fx_ * 0.32, '#ff2a3a', hot ? 5 * (blink || 0.15) : 1, hot);
          glow.set(G_BAR + nk * 2 + 1, c.x - fx_ * 0.5 + fz * 0.32, c.y + 1.85, c.z - fz * 0.5 - fx_ * 0.32, '#3a7aff', hot ? 5 * (1 - blink || 0.15) : 1, hot);
          nk++;
        }
        e.set(0, c.yaw, 0);
        const gy = c.gy || 0, sk = 1 / (1 + (c.y - gy) * 0.25), on = (c.driven || !!c.ai) && !c.wreck;
        q.setFromEuler(e);
        const T = c.spec || VTYPES.sedan, hl = T.len / 2 + 0.05, hw = T.w * 0.33;
        m4.compose(p3.set(c.x, gy + 0.03, c.z), q, s3.set(sk * T.w / 1.9, 1, sk * T.len / 4.4));
        shadows.setMatrixAt(c.idx, m4); s3.set(1, 1, 1);
        if (on && c.y - gy < 0.5) m4.compose(p3.set(c.x, gy, c.z), q, c.driven ? s3.set(1.15, 1, 1.35) : s3); else m4.makeScale(0, 0, 0);
        pools.setMatrixAt(c.idx, m4); s3.set(1, 1, 1);
        pools.setColorAt(c.idx, col.setScalar(c.driven ? 0.8 : 0.55));
        // lights (world/headlamps.js headSky.k: on from dusk, and in fog or rain): brake lights brighter when braking,
        // white reversing lights, and the headlamp lenses' bright core when they face the camera
        const lk = headSky.k, vf = c.vx * fx_ + c.vz * fz;
        const reversing = c.driven && inp.throttle < 0 && vf < 0.3;
        const braking = c.driven ? inp.throttle < 0 && vf > 0.3 : !!c.ai && c.ai.braking;
        const ts = braking ? 2.6 : on ? 1.7 : 1.1, tb = braking ? 1 : on ? Math.max(0.3, lk * 0.6) : 0;
        const lamps = HERO[c.type]?.lights || null;
        for (let k = 0; k < 2; k++) {
          const lp = lamps && lamps.tail[k], x = lp ? lp[0] : (k ? -hw : hw), z = lp ? lp[2] : -hl;
          glow.set(g + k, c.x + fz * x + fx_ * z, c.y + (lp ? lp[1] : 0.9), c.z - fx_ * x + fz * z, RED, ts, tb);
        }
        let face = 0;
        if (on && api.eye) { const ex = api.eye.x - c.x, ez = api.eye.z - c.z, el = Math.hypot(ex, ez) || 1; face = Math.max(0, (fx_ * ex + fz * ez) / el); }
        const hb = c.driven && api.highBeam, f4 = face * face * face * face, hs = on ? (1.7 + 1.3 * f4) * (hb ? 1.15 : 1) : 0;
        // seen from in front the lens is a hot core (past 1.0: the bloom flares it on High); from the side a small point
        _hc.copy(HEADC).multiplyScalar((0.75 + 0.25 * face) * (1 + (lk > 0.05 ? 0.9 * f4 * f4 : 0) * (hb ? 1.4 : 1)));
        for (let k = 0; k < 2; k++) {
          const lp = lamps && lamps.head[k], x = lp ? lp[0] : (k ? -hw : hw), z = lp ? lp[2] : hl;
          glow.set(g + 2 + k, c.x + fz * x + fx_ * z, c.y + (lp ? lp[1] : 0.62), c.z - fx_ * x + fz * z, _hc, hs, Math.max(0.12, lk));
        }
        if (reversing) {
          glow.set(g + 5, c.x - fx_ * hl + fz * hw * 0.55, y - 0.12, c.z - fz * hl - fx_ * hw * 0.55, REV, 1.3, 0.6);
          glow.set(g + 6, c.x - fx_ * hl - fz * hw * 0.55, y - 0.12, c.z - fz * hl + fx_ * hw * 0.55, REV, 1.3, 0.6);
        } else { glow.hide(g + 5); glow.hide(g + 6); }
        // a light source for the ground and the people (the nearest few are picked after this loop)
        if (on && lk > 0.02 && c.y - gy < 0.5 && api.eye) {
          const cd = cands[nc] || (cands[nc] = { c: null, d: 0, hl: 0, hw: 0, gy: 0 });
          cd.c = c; cd.d = (c.x - api.eye.x) ** 2 + (c.z - api.eye.z) ** 2; cd.hl = hl; cd.hw = hw; cd.gy = gy; nc++;
        }
        if (burning) glow.set(g + 4, c.x + fx_ * (hl - 0.7), c.y + 1.3, c.z + fz * (hl - 0.7), '#ff8a3d', 6 + Math.random() * 2.5, 0.7);
        else if (neon) glow.set(g + 4, c.x, c.y + 0.5, c.z, HOT_PINK, 9, 0.35); else glow.hide(g + 4);
      }
      headlamps();
      glass.count = pools.count = cars.length; pools.instanceColor.needsUpdate = true;
      kit.count = nk; kit.instanceMatrix.needsUpdate = true; kit.instanceColor.needsUpdate = true; bikeMesh.instanceMatrix.needsUpdate = true; pools.instanceMatrix.needsUpdate = true;
      dentCar.needsUpdate = true; dentBike.needsUpdate = true; dentTex.needsUpdate = true;
      carMesh.instanceMatrix.needsUpdate = true; shadows.instanceMatrix.needsUpdate = true;
      if (tank) {
        const fx_ = Math.sin(tank.yaw), fz = Math.cos(tank.yaw);
        glow.set(G_TANK, tank.x - fx_ * 3.2 + fz * 1.2, tank.y + 1.5, tank.z - fz * 3.2 - fx_ * 1.2, '#ff1830', 1.8, 0.5);
        glow.set(G_TANK + 1, tank.x - fx_ * 3.2 - fz * 1.2, tank.y + 1.5, tank.z - fz * 3.2 + fx_ * 1.2, '#ff1830', 1.8, 0.5);
      }
      helis.forEach((heli, i) => {
        const fx_ = Math.sin(heli.yaw), fz = Math.cos(heli.yaw), G = G_HELI + i * 2;
        const blink = Math.sin(performance.now() / 160 + i) > 0.3 ? 1 : 0;
        glow.set(G, heli.x - fx_ * 5.3, heli.y + 3.1, heli.z - fz * 5.3, '#ff1830', 2.4 * blink * (reducedMotion ? 0 : 1) + (reducedMotion ? 1.6 : 0), 1);
        glow.set(G + 1, heli.x + fx_ * 2, heli.y + 1.1, heli.z + fz * 2, '#c8f4ff', heli.driven ? 3 : 0, 0.5);
      });
      glow.commit();
    },
  };
  return api;
}
