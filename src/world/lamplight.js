// Street-light and neon pools on characters (and cars). The ground shader (city.js groundMaterial) adds the
// lamp map (1 px = 1 m canvases, one per district) to the asphalt at night; this patch makes people and
// vehicles standing in a pool pick up the same light, from the same textures and uniforms, so it costs two
// texture reads per fragment and nothing per character. It fades a little with height (legs catch a bit
// more than heads), is gone above ~5 m (rooftops), rolls off softly like the ground, and is switched off
// indoors (lampU.on, set every frame in app/loop.js). By day uNight is 0, so nothing changes.
import * as THREE from 'three';
import { nightU, glareU } from '../core/util.js';
import { headU, HEAD_GLSL } from './headlamps.js';

export const LAMP_GAIN_CHAR = 1.45;
// 1x1 black stand-ins until city.js / keyCity.js hand over the real lamp maps, so a material compiled earlier still
// gets the lamp patch (the uniform objects are shared, so swapping the texture later reaches every program)
const blackTex = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; };
export const lampU = {
  uLampOld: { value: blackTex() }, uLampKey: { value: blackTex() }, uLampPark: { value: blackTex() },
  uLampROld: { value: new THREE.Vector4(0, 0, 1, 1) }, uLampRKey: { value: new THREE.Vector4(0, 0, 1, 1) }, uLampRPark: { value: new THREE.Vector4(0, 0, 1, 1) },
  uLampOn: { value: 1 }, uNight: nightU, uGlare: glareU,
  // the soft roll-off of lamp-lit colours (and the ground's): knee and range. Low: 0.55 / 0.33 (the screen clips at
  // 1.0, so it has to roll off early); High (an HDR target with a tone curve after it) lets more through
  uKnee: { value: 0.55 }, uKneeR: { value: 0.33 },
  // raised decks with their own lights (the Solstice Terrace's string lights 114 m up, Starlight Pier's bulbs and
  // lamps out over the sea): x0, z0, x1, z1 of the deck, its floor height and a warm light colour * strength.
  // Characters on a deck pick it up relative to the floor they stand on (not to the street), plus a soft fill.
  uDeck: { value: [new THREE.Vector4(0, 0, -1, -1), new THREE.Vector4(0, 0, -1, -1)] }, uDeckY: { value: [0, 0] },
  uDeckC: { value: [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)] },
};
export function setDeckLight(i, x0, z0, x1, z1, y, hex, k) { lampU.uDeck.value[i].set(x0, z0, x1, z1); lampU.uDeckY.value[i] = y; lampU.uDeckC.value[i].set(hex).multiplyScalar(k); }
// called by city.js / keyCity.js once their lamp maps exist (x0, z0, width, depth of the canvas in metres)
// ('park': Sawgrass Key and its trestle, world/parkWorld.js)
export function setLampMap(which, tex, x0, z0, w, h) {
  const k = which === 'key' ? 'Key' : which === 'park' ? 'Park' : 'Old';
  lampU['uLamp' + k].value = tex;
  lampU['uLampR' + k].value.set(x0, z0, w, h);
}

// patch a Lambert material's onBeforeCompile shader (sh): call from inside the material's own hook
export function lampPatch(sh) {
  Object.assign(sh.uniforms, lampU, headU);
  sh.vertexShader = 'varying vec3 vLWP;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    {
      vec4 lw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        lw = instanceMatrix * lw;
      #endif
      #ifdef USE_BATCHING
        lw = batchingMatrix * lw;
      #endif
      vLWP = (modelMatrix * lw).xyz;
    }`);
  sh.fragmentShader = 'varying vec3 vLWP; uniform sampler2D uLampOld, uLampKey, uLampPark; uniform vec4 uLampROld, uLampRKey, uLampRPark; uniform float uLampOn, uNight, uGlare, uKnee, uKneeR; uniform vec4 uDeck[2]; uniform float uDeckY[2]; uniform vec3 uDeckC[2];\n' + HEAD_GLSL
    + sh.fragmentShader.replace('#include <opaque_fragment>', `
    // the nearest cars' headlights (world/headlamps.js), on the side facing the car; outdoors only
    if (uHeadN > 0 && uLampOn > 0.5) {
      vec3 hl = headLight(vLWP, normalize((vec4(normal, 0.0) * viewMatrix).xyz));
      vec3 before = outgoingLight;
      outgoingLight += diffuseColor.rgb * hl * 0.9;
      float pk = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), p0 = max(before.r, max(before.g, before.b));
      if (pk > uKnee && pk > p0) outgoingLight *= max(uKnee + uKneeR * (1.0 - exp(-(pk - uKnee) * 1.8)), p0) / pk;
    }
    {
      float lk = uLampOn * uNight * (1.0 - 0.85 * uGlare);
      if (lk > 0.001) {
        vec2 uo = (vLWP.xz - uLampROld.xy) / uLampROld.zw, uk = (vLWP.xz - uLampRKey.xy) / uLampRKey.zw;
        float io = step(0.0, uo.x) * step(uo.x, 1.0) * step(0.0, uo.y) * step(uo.y, 1.0);
        float ik = step(0.0, uk.x) * step(uk.x, 1.0) * step(0.0, uk.y) * step(uk.y, 1.0);
        vec3 lampL = texture2D(uLampOld, clamp(uo, 0.0, 1.0)).rgb * io * (1.0 - ik) + texture2D(uLampKey, clamp(uk, 0.0, 1.0)).rgb * ik;
        // Sawgrass Key and its trestle (world/parkWorld.js): only read out there
        vec2 up = (vLWP.xz - uLampRPark.xy) / uLampRPark.zw;
        if (io + ik < 0.5 && up.x > 0.0 && up.x < 1.0 && up.y > 0.0 && up.y < 1.0) lampL += texture2D(uLampPark, up).rgb;
        float hk = mix(1.0, 0.78, clamp(vLWP.y / 1.8, 0.0, 1.0)) * (1.0 - smoothstep(3.0, 5.5, vLWP.y));
        // on a raised, lit deck: its own light, by the height above that deck
        for (int d = 0; d < 2; d++) {
          vec4 R = uDeck[d]; float hy = vLWP.y - uDeckY[d];
          float inD = step(R.x, vLWP.x) * step(vLWP.x, R.z) * step(R.y, vLWP.z) * step(vLWP.z, R.w) * step(-0.4, hy) * (1.0 - smoothstep(3.2, 5.0, hy));
          lampL += uDeckC[d] * inD * mix(1.0, 0.85, clamp(hy / 1.8, 0.0, 1.0));
          hk = max(hk, inD * mix(1.0, 0.8, clamp(hy / 1.8, 0.0, 1.0)));
        }
        vec3 before = outgoingLight;
        float b0 = dot(before, vec3(0.299, 0.587, 0.114));
        outgoingLight += diffuseColor.rgb * lampL * lk * hk * (1.0 - 0.55 * clamp(b0, 0.0, 1.0)) * ${LAMP_GAIN_CHAR.toFixed(2)};
        float pk = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), p0 = max(before.r, max(before.g, before.b));
        if (pk > uKnee && pk > p0) outgoingLight *= max(uKnee + uKneeR * (1.0 - exp(-(pk - uKnee) * 1.8)), p0) / pk;
      }
    }
    #include <opaque_fragment>`);
}
