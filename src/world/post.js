// High graphics: the frame is drawn into an off-screen HDR target, then bloomed and tone mapped onto the screen.
// (Low draws straight to the screen as before: none of this exists there.)
//
//   scene  -> S   one render target, half float where the GPU can render to it (values above 1.0 survive, so neon,
//                 lamp bulbs, headlights and fireworks keep their real strength), multisampled on desktop High
//   pass 1 -> A   bright pixels only (soft threshold), averaged down to half resolution
//   pass 2 -> B   horizontal blur down to quarter resolution
//   pass 3 -> screen: S + the vertical blur of B, tone mapped (see TONE below) and written out
//
// Three full-screen passes, as before, but no copy of the screen (the old copyFramebufferToTexture out of the
// multisampled default framebuffer stalled tiled mobile GPUs). The targets are allocated once at the largest
// size the canvas can reach (CSS size x the base pixel ratio); the adaptive resolution only changes the
// viewport and a UV scale, so a resolution step never reallocates anything.
//
// Colour: every lit material writes the same display-referred value into S that it would write to the screen
// (the colorspace chunk is patched below so the sRGB encode also happens off screen), and the hand-written
// shaders already write display values. So S holds exactly what the screen showed before, minus the clamp at 1.0.
import * as THREE from 'three';

// built-in materials encode to sRGB in a render target too (identical to before on the screen, where the output
// colour space is sRGB anyway). Must run before the first shader compiles: this module is imported (by app/renderer.js) before main.js boots.
THREE.ShaderChunk.colorspace_fragment = 'gl_FragColor = sRGBTransferOETF( gl_FragColor );';
// Three supplies linear fog to the off-screen target and encoded fog to the canvas.
// Its fog chunk runs after our forced sRGB encode, so both operands must be sRGB there.
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace(
  'fogColor, fogFactor',
  '(linearToOutputTexel(vec4(0.5)).r < 0.6 ? sRGBTransferOETF(vec4(fogColor, 1.0)).rgb : fogColor), fogFactor',
);

const VERT = /* glsl */`
  varying vec2 vUv;
  void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// uS: the UV scale of the source (viewport / allocated size); uM: the largest UV that is still inside the viewport
const PRE = 'precision highp float; varying vec2 vUv; uniform sampler2D tex; uniform vec2 uPx, uS, uM; vec3 tx(vec2 u){ return texture2D(tex, min(u, uM)).rgb; }';
const FRAG_BRIGHT = /* glsl */`${PRE}
  uniform float uThr;
  void main(){
    vec2 u = vUv * uS;
    vec3 c = tx(u + uPx * vec2(-0.5, -0.5)) + tx(u + uPx * vec2(0.5, -0.5)) + tx(u + uPx * vec2(-0.5, 0.5)) + tx(u + uPx * vec2(0.5, 0.5));
    c = min(c * 0.25, vec3(2.2));            // HDR: a hot spot can be well over 1.0; cap it so a bulb is not a blot
    float m = max(c.r, max(c.g, c.b));
    gl_FragColor = vec4(c * smoothstep(uThr, uThr + 0.32, m), 1.0);
  }`;
const FRAG_H = /* glsl */`${PRE}
  uniform float uSpread;
  void main(){
    vec2 u = vUv * uS, d = vec2(uPx.x * uSpread, 0.0);
    vec3 c = tx(u) * 0.2270270270
      + (tx(u + d * 1.3846153846) + tx(u - d * 1.3846153846)) * 0.3162162162
      + (tx(u + d * 3.2307692308) + tx(u - d * 3.2307692308)) * 0.0702702703;
    gl_FragColor = vec4(c, 1.0);
  }`;
// TONE: ACES Filmic (the RRT+ODT fit three.js uses) on the brightest channel, with the colour scaled by the same
// ratio, so a neon sign keeps its hue and saturation instead of going pastel (only the hottest cores, well past
// 1.0, burn towards white); and only on the highlights:
// below uK0 the picture is passed through untouched (full ACES or AgX crushed the night shadows by a third
// and greyed the dusk sky, see README), between uK0 and 1.0 it eases into the ACES shoulder.
const FRAG_OUT = /* glsl */`${PRE}
  uniform sampler2D uBloom; uniform vec2 uBS, uBM, uBPx; uniform float uSpread, uGain, uExp, uK0, uFx;
  vec3 bx(vec2 u){ return texture2D(uBloom, min(u, uBM)).rgb; }
  // FXAA (the classic 5 + 4 tap version) in place of a multisampled scene target: edges are found on the luma of the
  // (clipped) picture and blended along them. Much cheaper than resolving a 4x half-float target every frame.
  float lu(vec3 c){ return dot(min(c, vec3(1.0)), vec3(0.299, 0.587, 0.114)); }
  vec3 fxaa(vec2 u){
    vec3 cM = tx(u); float lM = lu(cM);
    float lNW = lu(tx(u + vec2(-1.0, -1.0) * uPx)), lNE = lu(tx(u + vec2(1.0, -1.0) * uPx));
    float lSW = lu(tx(u + vec2(-1.0, 1.0) * uPx)), lSE = lu(tx(u + vec2(1.0, 1.0) * uPx));
    float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
    if (lMax - lMin < max(0.0312, lMax * 0.125)) return cM;
    vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
    float red = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
    dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), -8.0, 8.0) * uPx;
    vec3 a = 0.5 * (tx(u - dir * 0.1666667) + tx(u + dir * 0.1666667));
    vec3 b = a * 0.5 + 0.25 * (tx(u - dir * 0.5) + tx(u + dir * 0.5));
    float lb = lu(b);
    return (lb < lMin || lb > lMax) ? a : b;
  }
  float lin(float c){ return c <= 0.04045 ? c * 0.0773993808 : pow(c * 0.9478672986 + 0.0521327014, 2.4); }
  float enc(float c){ return c <= 0.0031308 ? c * 12.92 : 1.055 * pow(c, 0.41666) - 0.055; }
  float aces(float v){ v *= uExp / 0.6; return clamp((v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081), 0.0, 1.0); }
  void main(){
    vec3 c = uFx > 0.5 ? fxaa(vUv * uS) : tx(vUv * uS);
    if (uGain > 0.0) {
      vec2 u = vUv * uBS, d = vec2(0.0, uBPx.y * uSpread);
      c += (bx(u) * 0.2270270270 + (bx(u + d * 1.3846153846) + bx(u - d * 1.3846153846)) * 0.3162162162
          + (bx(u + d * 3.2307692308) + bx(u - d * 3.2307692308)) * 0.0702702703) * uGain;
    }
    float p = max(c.r, max(c.g, c.b));
    if (p > uK0) {
      float q = mix(p, enc(aces(lin(p))), smoothstep(uK0, 1.0, p));
      c *= q / p;
      // a hot core: well past 1.0 (a neon tube, a bulb, a firework) the colour burns towards white, as on film;
      // the bloom round it keeps the colour
      c = mix(c, vec3(q), smoothstep(1.1, 2.6, p) * 0.7);
    }
    gl_FragColor = vec4(c, 1.0);
  }`;

export function createPost(renderer, opts = {}) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mk = (frag, extra) => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, fog: false, blending: THREE.NoBlending,
    uniforms: { tex: { value: null }, uPx: { value: new THREE.Vector2() }, uS: { value: new THREE.Vector2(1, 1) }, uM: { value: new THREE.Vector2(1, 1) }, uSpread: { value: 1 }, ...extra },
  });
  const mBright = mk(FRAG_BRIGHT, { uThr: { value: 0.62 } }), mH = mk(FRAG_H, {});
  const mOut = mk(FRAG_OUT, { uBloom: { value: null }, uBS: { value: new THREE.Vector2() }, uBM: { value: new THREE.Vector2() }, uBPx: { value: new THREE.Vector2() },
    uGain: { value: 0 }, uExp: { value: 1.4 }, uK0: { value: 0.62 }, uFx: { value: 0 } });
  const mCopy = mk(`${PRE} void main(){ gl_FragColor = vec4(tx(vUv * uS), 1.0); }`, {});
  const mesh = new THREE.Mesh(geo, mOut);
  mesh.frustumCulled = false;
  const scn = new THREE.Scene();
  scn.add(mesh);
  const caps = renderer.capabilities, ext = renderer.extensions;
  // half float colour buffers: WebGL 2 with EXT_color_buffer_float (or _half_float); otherwise 8 bit (no HDR, the
  // tone curve then only shapes what is left of the highlights)
  const hdr = caps.isWebGL2 !== false && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'));
  const type = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
  let S = null, A = null, B = null, MW = 0, MH = 0, samples = 0;
  const size = new THREE.Vector2();
  const free = () => { for (const t of [S, A, B]) if (t) t.dispose(); S = A = B = null; MW = MH = 0; };
  const rt = (w, h, extra) => new THREE.WebGLRenderTarget(Math.max(2, w), Math.max(2, h), { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...extra });
  // the largest drawing-buffer size the canvas can have right now (fit() in app/renderer.js passes CSS size x base ratio)
  let wantW = 2, wantH = 2;
  function ensure(w, h) {
    // allocate once at the biggest size; grow only if the window itself grew
    const s = api.msaa ? Math.min(4, caps.maxSamples || 4) : 0;
    if (S && w <= MW && h <= MH && s === samples) return;
    free();
    MW = Math.max(w, wantW); MH = Math.max(h, wantH); samples = s;
    S = rt(MW, MH, { depthBuffer: true, samples: s });
    A = rt(MW >> 1, MH >> 1); B = rt(MW >> 2, MH >> 2);
    api.stats.allocs++;
  }
  const region = (t, w, h, uS, uM) => { uS.set(w / t.width, h / t.height); uM.set((w - 0.5) / t.width, (h - 0.5) / t.height); };
  const api = {
    on: false, msaa: !!opts.msaa, hdr,
    stats: { passes: 0, allocs: 0 },
    exposure: mOut.uniforms.uExp, knee: mOut.uniforms.uK0,
    // Compile in the same colour spaces as the three passes, alongside scene compilation.
    warm(parallel) {
      const previous = renderer.getRenderTarget(), pending = [];
      try {
        for (const [material, target] of [[mBright, A], [mH, B], [mOut, null]]) {
          mesh.material = material;
          renderer.setRenderTarget(target);
          if (parallel) pending.push(renderer.compileAsync(scn, cam));
          else renderer.compile(scn, cam);
        }
      } finally { mesh.material = mOut; renderer.setRenderTarget(previous); }
      return Promise.all(pending);
    },
    // fit(): the biggest drawing buffer the canvas can reach at the current window size
    setMax(w, h) { w = Math.ceil(w); h = Math.ceil(h); if (w === wantW && h === wantH) return; wantW = w; wantH = h; if (S && (w > MW || h > MH || w < MW * 0.7 || h < MH * 0.7)) free(); },
    // start of the frame: everything rendered from here goes into S, inside the current viewport
    begin() {
      renderer.getDrawingBufferSize(size);
      const w = Math.floor(size.x), h = Math.floor(size.y);
      ensure(w, h);
      S.viewport.set(0, 0, w, h); S.scissor.set(0, 0, w, h); S.scissorTest = true;
      renderer.setRenderTarget(S);
      api.w = w; api.h = h;
    },
    // a second pass into S with autoClear off (a home with a view: the town, then the room): three.js invalidates a
    // multisampled colour buffer once it has been resolved, so put the resolved picture back first
    keep() {
      if (!samples) return;
      region(S, api.w, api.h, mCopy.uniforms.uS.value, mCopy.uniforms.uM.value); mCopy.uniforms.tex.value = S.texture;
      const ac = renderer.autoClear; renderer.autoClear = false;
      mesh.material = mCopy; renderer.render(scn, cam);
      renderer.autoClear = ac;
    },
    // after the scene: bloom (night: 0..1; glare: the low-sun term) and the tone-mapped composite onto the screen
    end(night, glare = 0) {
      const w = api.w, h = api.h, aw = Math.max(1, w >> 1), ah = Math.max(1, h >> 1), bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2);
      const spread = Math.min(1.7, Math.max(0.8, h / 800)) * 1.5;
      // at sunset the sky, sea and fog behind the shore are bright but it is not night yet: raise the threshold and
      // drop the gain so the horizon does not bleed a halo over the beach-side models
      const thr = 0.9 - 0.22 * night + 0.32 * glare, gain = (0.1 + 0.55 * night) * (1 - 0.85 * glare);
      const ac = renderer.autoClear;
      renderer.autoClear = false;
      if (gain > 0.004) {
        mBright.uniforms.uThr.value = thr;
        mBright.uniforms.tex.value = S.texture; region(S, w, h, mBright.uniforms.uS.value, mBright.uniforms.uM.value); mBright.uniforms.uPx.value.set(1 / MW, 1 / MH);
        A.viewport.set(0, 0, aw, ah); mesh.material = mBright; renderer.setRenderTarget(A); renderer.render(scn, cam);
        mH.uniforms.tex.value = A.texture; region(A, aw, ah, mH.uniforms.uS.value, mH.uniforms.uM.value); mH.uniforms.uPx.value.set(1 / A.width, 1 / A.height); mH.uniforms.uSpread.value = spread;
        B.viewport.set(0, 0, bw, bh); mesh.material = mH; renderer.setRenderTarget(B); renderer.render(scn, cam);
        const u = mOut.uniforms;
        u.uBloom.value = B.texture; region(B, bw, bh, u.uBS.value, u.uBM.value); u.uBPx.value.set(1 / B.width, 1 / B.height);
      }
      const u = mOut.uniforms;
      u.uGain.value = gain > 0.004 ? gain : 0; u.uSpread.value = spread;
      u.tex.value = S.texture; region(S, w, h, u.uS.value, u.uM.value); u.uPx.value.set(1 / MW, 1 / MH); u.uFx.value = samples ? 0 : 1;
      mesh.material = mOut; renderer.setRenderTarget(null); renderer.render(scn, cam);
      renderer.autoClear = ac;
      api.stats.passes++;
    },
    // debug (automated checks): how the brightest channel of the last frame is spread over the HDR range
    peek() {
      if (!S || !hdr) return null;
      const w = api.w, h = api.h, buf = new Uint16Array(w * h * 4), bins = [0, 0, 0, 0, 0, 0];
      renderer.readRenderTargetPixels(S, 0, 0, w, h, buf);
      for (let i = 0; i < buf.length; i += 4) {
        const p = Math.max(THREE.DataUtils.fromHalfFloat(buf[i]), THREE.DataUtils.fromHalfFloat(buf[i + 1]), THREE.DataUtils.fromHalfFloat(buf[i + 2]));
        bins[p < 0.6 ? 0 : p < 0.9 ? 1 : p < 1.0 ? 2 : p < 1.3 ? 3 : p < 2 ? 4 : 5]++;
      }
      return { lt06: bins[0], to09: bins[1], to1: bins[2], to13: bins[3], to2: bins[4], over2: bins[5] };
    },
    set(v) { api.on = !!v; if (!api.on) free(); },
    dispose: free,
  };
  return api;
}
