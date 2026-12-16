// Rain on the decks that aren't ground: the Halcyon Causeway (world/edges.js, its arched span) and the Lantern
// Causeway (world/lanternCauseway.js) are vertex-coloured meshes, not the painted ground (city.js groundMaterial),
// so in the rain they stayed dry while the streets beside them went dark and glossy. This patch gives them the
// ground's wet look: darker asphalt, puddles that grow and shrink with uWet, a sky sheen (the environment cube on
// High), the sun's glint, oncoming headlights mirrored in the road, and rain speckle. It only touches faces that
// look up and are dark (asphalt; not the pale parapets, pylons or walls), and costs nothing when it's dry
// (uWet is 0, one uniform branch). Call wetPatch(sh) from a Lambert material's onBeforeCompile (after any other
// patch), or make one with wetDeckMaterial().
import * as THREE from 'three';
import { wetU, rainU, reflU, timeU } from '../core/util.js';
import { headU, HEAD_GLSL } from './headlamps.js';
import { envU, envMaterial } from './envlight.js';
import { shadowTag } from './shadows.js';

const NOISE = /* glsl */`float wdHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wdNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wdHash(i), wdHash(i + vec2(1.0, 0.0)), f.x), mix(wdHash(i + vec2(0.0, 1.0)), wdHash(i + vec2(1.0, 1.0)), f.x), f.y); }
`;

export function wetPatch(sh) {
  Object.assign(sh.uniforms, headU, { uWet: wetU, uRain: rainU, uTime: timeU, uSkyC: reflU.sky, uSunC: reflU.sun, uSunD: reflU.dir, uEnvCube: envU.uEnvCube });
  sh.vertexShader = 'varying vec3 vWD;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWD = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  // (lampPatch also brings the headlight functions: declare them once)
  const head = sh.fragmentShader.includes('headGlare(') ? '' : HEAD_GLSL;
  sh.fragmentShader = 'uniform float uWet, uRain, uTime; uniform vec3 uSkyC, uSunC, uSunD; varying vec3 vWD;\n#ifdef NC_ENV\nuniform samplerCube uEnvCube;\n#endif\n' + head + NOISE + sh.fragmentShader
    .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      float wdK = 0.0, wdPud = 0.0;
      if (uWet > 0.01) {
        // flat faces that look up (the face normal from the screen derivatives), dark ones most (asphalt)
        float wdUp = smoothstep(0.86, 0.97, abs(normalize(cross(dFdx(vWD), dFdy(vWD))).y));
        float wdLum = dot(diffuseColor.rgb, vec3(0.333));
        wdK = uWet * wdUp * (0.5 + 0.5 * smoothstep(0.45, 0.12, wdLum));
        float pn = wdNoise(vWD.xz * 0.16) * 0.65 + wdNoise(vWD.xz * 0.53 + 7.3) * 0.35;
        wdPud = wdUp * smoothstep(0.74 - 0.2 * uWet, 0.79 - 0.2 * uWet, pn) * smoothstep(0.1, 0.45, uWet) * smoothstep(0.62, 0.3, wdLum);
        diffuseColor.rgb *= (1.0 - 0.4 * wdK) * (1.0 - 0.45 * wdPud);
      }`)
    .replace('#include <opaque_fragment>', /* glsl */`
      if (wdK > 0.001) {
        vec3 V = normalize(cameraPosition - vWD);
        vec3 N = normalize(vec3(sin(vWD.x * 3.1 + sin(vWD.z * 2.3)) * 0.03, 1.0, cos(vWD.x * 2.2 + vWD.z * 3.3) * 0.03));
        #ifdef NC_ENV
          vec3 envR = textureCube(uEnvCube, reflect(-V, N), 1.0).rgb * 0.85;
        #else
          vec3 envR = uSkyC;
        #endif
        vec3 refl = envR * pow(1.0 - max(dot(V, N), 0.0), 4.0) * 0.7;
        refl += uSunC * pow(max(dot(N, normalize(uSunD + V)), 0.0), 140.0);
        if (uHeadN > 0) refl += headGlare(vWD, V, N);
        if (wdPud > 0.01) refl += wdPud * envR * (0.25 + 0.55 * pow(1.0 - max(V.y, 0.0), 3.0)) / max(wdK, 0.35);
        vec2 cell = floor(vWD.xz * 2.5);
        refl += vec3(0.55, 0.6, 0.7) * step(0.991, fract(sin(dot(cell, vec2(12.9898, 78.233)) + floor(uTime * 9.0) * 3.7) * 43758.5453)) * uRain * 0.5;
        outgoingLight += refl * wdK;
      }
      #include <opaque_fragment>`);
}

// a vertex-coloured Lambert deck material with the patch (key: its own program per name; shadow: [cast, receive]
// for world/shadows.js, or null to leave it out of the shadows)
export function wetDeckMaterial(key, shadow = [true, true]) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (shadow) shadowTag(mat, shadow[0], shadow[1]);
  envMaterial(mat);
  mat.customProgramCacheKey = () => 'wetdeck:' + key;
  mat.onBeforeCompile = (sh) => wetPatch(sh);
  return mat;
}
