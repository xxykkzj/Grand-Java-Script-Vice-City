// High graphics: a tiny procedural environment (image-based lighting and reflections).
// Two 32 px cubes, redrawn only when the light has changed noticeably (checked every couple of seconds, never per
// frame; each rebuild is 12 tiny renders plus one PMREM prefilter):
//   SKY  the sky as it looks: zenith, mid sky and horizon colours from environment.js, the sun's glow, a dark
//        ground, and by night a few neon-coloured smudges low on the horizon (the town's glow). The car paint
//        (Lambert, a cheap Fresnel term patched in, vehicles.js) and the wet ground and puddles (city.js
//        groundMaterial) reflect it, both behind `#ifdef NC_ENV`.
//   AMB  the same light as the hemisphere light (its sky and ground colours), with the sun's warm side and the
//        neon tints at night added. Prefiltered by PMREMGenerator into scene.environment. three.js r187 lights
//        Lambert and Standard materials with scene.environment (diffuse IBL), so half of the hemisphere light's
//        intensity is handed over to it (ambient() below, every frame): the total ambient matches what it was,
//        but now it has direction (walls facing the sunset warmer, a pink and cyan cast from the neon at night).
//        The cockpits' chrome and mirrors (MeshStandardMaterial) reflect it too.
// Low: nothing is allocated or drawn, scene.environment stays null and the patched shaders compile without NC_ENV.
import * as THREE from 'three';

export const envU = { uEnvCube: { value: null } };
const mats = new Set();
// a material that samples the sky cube on High (its onBeforeCompile checks `#ifdef NC_ENV`)
export function envMaterial(m) { mats.add(m); return m; }
// chrome and mirrors (MeshStandardMaterial): their own envMap = the prefiltered environment, so their envMapIntensity
// counts (with only scene.environment, three.js uses scene.environmentIntensity, the small ambient share)
const chrome = new Set();
export function chromeMaterial(m) { chrome.add(m); return m; }
function setChrome(tex) { for (const m of chrome) if (m.envMap !== tex) { m.envMap = tex; m.needsUpdate = true; } }

const NEON = [[0.4, '#ff2f8a'], [1.5, '#2ff3ff'], [2.4, '#b04aff'], [3.4, '#ff7a2a'], [4.5, '#ff2f8a'], [5.5, '#4a8bff']];
const SHARE = 0.5;     // the part of the hemisphere light's ambient that the IBL takes over

const FRAG = /* glsl */`
  uniform vec3 uTop, uMid, uHor, uGround, uSunCol, uSunDir; uniform float uNight, uNeonK, uAmb; uniform float uNeonA[${NEON.length}]; uniform vec3 uNeonC[${NEON.length}];
  varying vec3 vD;
  void main(){
    vec3 d = normalize(vD); float y = d.y;
    vec3 c;
    if (uAmb > 0.5) c = y > 0.0 ? uTop * (0.85 + 0.3 * y) : mix(mix(uTop, uGround, 0.5), uGround, smoothstep(0.0, -0.3, y));
    else c = y > 0.0 ? mix(uHor, mix(uMid, uTop, smoothstep(0.3, 1.0, y)), smoothstep(0.0, 0.35, y)) : mix(uHor * 0.7, uGround, smoothstep(0.0, -0.2, y));
    float s = max(dot(d, uSunDir), 0.0);
    c += uSunCol * (uAmb > 0.5 ? pow(s, 3.0) * 0.5 : pow(s, 48.0) * 3.0 + pow(s, 5.0) * 0.35);
    if (uNight > 0.0) {
      float az = atan(d.z, d.x) + 3.14159265, band = uAmb > 0.5 ? smoothstep(-0.3, 0.1, y) * smoothstep(0.7, 0.1, y) : exp(-pow((y - 0.05) / 0.09, 2.0));
      for (int i = 0; i < ${NEON.length}; i++) { float da = abs(az - uNeonA[i]); da = min(da, 6.2831853 - da); c += uNeonC[i] * exp(-da * da * 6.0) * band * uNight * uNeonK; }
    }
    gl_FragColor = vec4(c, 1.0);
  }`;

export function createEnvLight(renderer, scene) {
  const ext = renderer.extensions;
  const type = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const mkCube = (mips) => new THREE.WebGLCubeRenderTarget(32, { type, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const skyRT = mkCube(true), ambRT = mkCube(false);
  envU.uEnvCube.value = skyRT.texture;
  const mkU = (amb) => ({
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
    uSunCol: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 }, uNeonK: { value: amb ? 0.3 : 0.55 }, uAmb: { value: amb ? 1 : 0 },
    uNeonA: { value: NEON.map((n) => n[0]) }, uNeonC: { value: NEON.map((n) => new THREE.Color(n[1])) },
  });
  const US = mkU(false), UA = mkU(true);
  const geo = new THREE.SphereGeometry(5, 24, 12);
  const mkScene = (U) => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: U, fragmentShader: FRAG,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }' }));
    m.frustumCulled = false;
    const s = new THREE.Scene(); s.add(m); return s;
  };
  const skyScene = mkScene(US), ambScene = mkScene(UA);
  const skyCam = new THREE.CubeCamera(0.1, 20, skyRT), ambCam = new THREE.CubeCamera(0.1, 20, ambRT);
  let pmrem = null, pmremRT = null, on = false, dirty = true, checkT = 0, outdoor = false;
  const last = new Float32Array(16), now = new Float32Array(16);
  function apply() {
    for (const m of mats) {
      m.defines = m.defines || {};
      const has = 'NC_ENV' in m.defines;
      if (on && !has) { m.defines.NC_ENV = ''; m.needsUpdate = true; }
      if (!on && has) { delete m.defines.NC_ENV; m.needsUpdate = true; }
    }
  }
  const api = {
    stats: { builds: 0 },
    get on() { return on; },
    set(v) {
      on = !!v; dirty = true;
      if (!on) { setChrome(null); scene.environment = null; if (pmremRT) pmremRT.dispose(); pmremRT = null; if (pmrem) pmrem.dispose(); pmrem = null; skyRT.dispose(); ambRT.dispose(); }
      apply();
    },
    // the context came back: the cubes and the PMREM are empty again
    lost() { dirty = true; },
    // once a frame, after env.update (cheap): every ~2 s compare the light with the last build, rebuild if it moved
    update(dt, env, sunDir, night, indoor) {
      if (!on) return;
      outdoor = !indoor && !!pmremRT;
      scene.environment = outdoor ? pmremRT.texture : null;
      checkT -= dt;
      if (checkT > 0 && !dirty) return;
      checkT = 2;
      const c = env.cur;
      now.set([c.top.r, c.top.g, c.top.b, c.hor.r, c.hor.g, c.hor.b, c.mid.r, c.mid.g, c.mid.b, c.hemiS.r, c.hemiS.g, c.hemiS.b, c.hemiG.r, sunDir.x, sunDir.y, night]);
      let d = 0; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(now[i] - last[i]));
      if (!dirty && d < 0.025) return;
      last.set(now); dirty = false;
      const sunK = Math.max(0, Math.min(1, sunDir.y * 6 + 0.3)) * (1 - 0.8 * (env.w ? env.w.cloud : 0));
      US.uTop.value.copy(c.top); US.uMid.value.copy(c.mid); US.uHor.value.copy(c.hor);
      US.uGround.value.copy(c.hemiG).multiplyScalar(0.12);
      US.uSunCol.value.copy(c.glow).multiplyScalar(sunK);
      // the ambient cube: the hemisphere light's own colours (ambient() sets the intensity); the neon tint is relative
      // to how bright that sky is, so it reads at night and is lost in daylight
      UA.uTop.value.copy(c.hemiS); UA.uGround.value.copy(c.hemiG);
      UA.uSunCol.value.copy(c.sun).multiplyScalar(sunK * 0.6);
      UA.uNeonK.value = 0.3 * (c.hemiS.r * 0.3 + c.hemiS.g * 0.59 + c.hemiS.b * 0.11) / 0.25;
      for (const U of [US, UA]) { U.uSunDir.value.copy(sunDir); U.uNight.value = night; }
      skyCam.update(renderer, skyScene);
      ambCam.update(renderer, ambScene);
      if (!pmrem) { pmrem = new THREE.PMREMGenerator(renderer); pmrem.compileCubemapShader(); }
      pmremRT = pmrem.fromCubemap(ambRT.texture, pmremRT);
      outdoor = !indoor;
      scene.environment = outdoor ? pmremRT.texture : null;
      setChrome(pmremRT.texture);
      api.stats.builds++;
    },
    // every frame after env.update: hand SHARE of the hemisphere light's ambient to the IBL (outdoors only; indoors
    // and on Low the hemisphere light keeps all of it). getIBLIrradiance is PI * radiance, hence the 1 / PI.
    ambient(hemi, base) {
      if (!on || !outdoor) return;
      hemi.intensity -= SHARE * base;
      scene.environmentIntensity = SHARE * base / Math.PI;
    },
  };
  return api;
}
