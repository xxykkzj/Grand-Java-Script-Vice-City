// Headlights that light the world (vehicles/vehicles.js fills them every frame):
//   - the HEAD_N nearest cars with their lights on (High: 10, Low: 4) are light sources, passed as uniforms. The
//     ground shader (world/city.js groundMaterial) and the characters' and cars' lamp-light patch (lamplight.js) add
//     a real pool of light from each: an elongated, brighter-near / fading-far patch shaped by a low-beam cut-off
//     (a high beam reaches further and higher), lit by the angle it hits at, so pedestrians, props and other cars
//     catch it on the side facing the car. In the rain the wet road also mirrors each lamp that faces the camera
//     (a stretched glare streak).
//   - High: a soft volumetric beam (an additive cone per lamp, no depth write) in front of the nearest cars; it fades
//     along its length, towards its edges and near the ground, has a little drifting dust in it, and is much stronger
//     in fog and rain (almost invisible in clear air close up).
// Lights come on at dusk, and by day in fog or rain (headK below); they are off by day in clear weather.
import * as THREE from 'three';
import { nightU, timeU, fogU, FOG_PARS } from '../core/util.js';

export const HEAD_MAX = 10;
export const headU = {
  uHeadN: { value: 0 },
  uHeadP: { value: Array.from({ length: HEAD_MAX }, () => new THREE.Vector4()) },   // lamp centre xyz, strength
  uHeadD: { value: Array.from({ length: HEAD_MAX }, () => new THREE.Vector4(0, 0, 1, 0)) },   // beam direction xyz, high beam 0/1
};
// the sky's part: fog and rain (set every frame from app/loop.js)
export const headSky = { fog: 0, rain: 0, k: 0, haze: 0 };
export function setHeadSky(w) {
  headSky.fog = w.fog || 0; headSky.rain = w.rain || 0;
  const n = nightU.value, dusk = Math.min(1, Math.max(0, (n - 0.12) / 0.4));
  // lights on: dusk to dawn, and by day in fog or rain
  headSky.k = Math.max(dusk * dusk * (3 - 2 * dusk), Math.min(1, headSky.fog * 1.4), Math.min(1, headSky.rain * 1.3));
  headSky.haze = 0.12 + headSky.fog * 1.1 + headSky.rain * 0.7;
}

// GLSL: the light from all the sources at world point p with world normal n (n = 0: no facing term). Shared by the
// ground and the characters. Returns a colour to multiply by the albedo.
export const HEAD_GLSL = /* glsl */`
uniform int uHeadN; uniform vec4 uHeadP[${HEAD_MAX}]; uniform vec4 uHeadD[${HEAD_MAX}];
vec3 headLight(vec3 p, vec3 n) {
  float sum = 0.0;
  for (int i = 0; i < ${HEAD_MAX}; i++) {
    if (i >= uHeadN) break;
    vec4 P = uHeadP[i], D = uHeadD[i];
    vec3 v = p - P.xyz; float d2 = dot(v, v);
    if (d2 > 4900.0) continue;
    float along = dot(v, D.xyz);
    if (along < 0.3) continue;
    vec3 R = normalize(vec3(D.z, 0.0, -D.x));
    float lat = abs(dot(v, R)) / along, vert = (v.y - D.y * along) / along;
    // two lamps side by side: a wide, soft-edged throw; a low beam's sharp cut-off just above the lamps' own height,
    // a high beam's higher and further
    float hb = D.w;
    float cone = smoothstep(0.62, 0.18, lat + 0.25 * max(-vert - 0.25, 0.0)) * smoothstep(0.05 + 0.12 * hb, -0.01 + 0.06 * hb, vert);
    float r0 = mix(7.0, 15.0, hb), reach = mix(34.0, 68.0, hb);
    float d = sqrt(d2);
    float fall = r0 * r0 / (r0 * r0 + d2) * (1.0 - smoothstep(reach * 0.55, reach, d)) * smoothstep(0.3, 2.0, along);
    float face = 1.0;
    if (dot(n, n) > 0.01) face = max(dot(n, -v / d), 0.0);
    sum += P.w * cone * fall * (0.35 + 0.65 * face) * 6.0;
  }
  return vec3(1.0, 0.93, 0.82) * sum;
}
// rain: each lamp facing the camera mirrored in the wet road (V: to the camera, N: the rippled normal)
vec3 headGlare(vec3 p, vec3 V, vec3 N) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < ${HEAD_MAX}; i++) {
    if (i >= uHeadN) break;
    vec4 P = uHeadP[i], D = uHeadD[i];
    vec3 Ld = P.xyz - p; float d2 = dot(Ld, Ld);
    if (d2 > 3600.0) continue;
    vec3 Lc = normalize(cameraPosition - P.xyz);
    float facing = smoothstep(0.2, 0.85, dot(D.xyz, Lc));
    vec3 Hh = normalize(Ld * inversesqrt(d2) + V);
    s += vec3(1.0, 0.92, 0.8) * P.w * facing * (pow(max(dot(N, Hh), 0.0), 180.0) * 14.0 + pow(max(dot(N, Hh), 0.0), 24.0) * 0.25) / (1.0 + d2 * 0.01);
  }
  return s;
}
`;

// the beams (High): an instanced cone per lamp, apex at the lamp, along +z (0..1), unit radius at the far end
export function createBeams(scene, cap) {
  const geo = new THREE.CylinderGeometry(1, 0.04, 1, 18, 8, true);
  geo.translate(0, -0.5, 0); geo.rotateX(-Math.PI / 2);          // apex (radius 0.04) at z = 0, wide end at z = 1
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: timeU, uHaze: { value: 0.2 }, ...fogU },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: /* glsl */`
      varying float vT; varying vec3 vWP; varying vec3 vN; varying float vK;
      void main(){
        vT = clamp(position.z, 0.0, 1.0);
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWP = w.xyz;
        vN = normalize(mat3(modelMatrix * instanceMatrix) * vec3(position.xy, 0.0));
        #ifdef USE_INSTANCING_COLOR
          vK = instanceColor.r;
        #else
          vK = 1.0;
        #endif
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uHaze; ${FOG_PARS}
      varying float vT; varying vec3 vWP; varying vec3 vN; varying float vK;
      float hh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){
        vec3 V = cameraPosition - vWP; float dc = length(V); V /= dc;
        // thickest where we look through the middle of the cone, nothing at its silhouette
        // (clamped: a dot product a hair over 1.0 made pow() of a negative number, NaN, a black speck under the bloom)
        float edge = 1.0 - pow(clamp(1.0 - abs(dot(normalize(vN), V)), 0.0, 1.0), 1.6);
        float along = pow(clamp(1.0 - vT, 0.0, 1.0), 1.7) * smoothstep(0.0, 0.06, vT);
        float ground = smoothstep(0.02, 0.55, vWP.y);
        float near = smoothstep(0.6, 3.5, dc);
        float dust = 0.7 + 0.3 * vn(vWP * 0.8 + vec3(0.0, uTime * 0.15, uTime * 0.25)) + 0.25 * vn(vWP * 3.1 - vec3(uTime * 0.3));
        float fogK = 1.0 - smoothstep(uFogNear, uFogFar * 1.2, dc);
        float a = vK * edge * along * ground * near * dust * fogK * uHaze * 0.11;
        gl_FragColor = vec4(vec3(1.0, 0.92, 0.78) * a, 1.0);
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, cap);
  for (let i = 0; i < cap; i++) mesh.setColorAt(i, new THREE.Color(1, 1, 1));
  mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 4;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  return { mesh, haze: mat.uniforms.uHaze };
}
