// The renderer and one frame's drawing (main.js wires it up, app/loop.js calls it every frame):
//   - the WebGL renderer, and pausing politely when the browser takes the GPU away (context lost / restored)
//   - following the window: size, orientation, the phone's visual viewport and the device pixel ratio, with the
//     adaptive resolution (core/adaptive.js) on top
//   - High graphics: the HDR target, bloom and tone curve (world/post.js), the sun shadows (world/shadows.js) and the
//     procedural environment light (world/envlight.js), switched with the quality level
//   - draw(): the scene, a home's real view behind its room (game/homerooms.js `view`), then the bloom over it
// Creation order matters a little (three.js gives materials ids in the order they are made, and opaque objects sort
// by material id): createRenderer, then the scene and camera, then follow(); lighting() where main.js makes it.
import * as THREE from 'three';
import { nightU } from '../core/util.js';
import { quality, hdr } from '../core/quality.js';
import { createAdaptive } from '../core/adaptive.js';
import { coarse } from '../ui/touch.js';
import { createPost } from '../world/post.js';
import { createEnvLight } from '../world/envlight.js';
import { createShadows } from '../world/shadows.js';
import { staticPack } from '../world/staticPack.js';
import { lampU } from '../world/lamplight.js';
import { OY } from '../game/interiors.js';

// null when there is no WebGL at all
export function createRenderer(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  // hooks.lost / hooks.restored: set by main.js once the game is running; `redraw`: draw again even while paused
  const R = { renderer, hooks: { lost: null, restored: null }, lost: false, redraw: false, onResize: null };
  // the browser can take the GPU away (a driver reset, too many contexts, a sleeping laptop): pause politely, then resume
  let ctxOverlay = null;
  const ctxNote = R.ctxNote = (on) => {
    if (!ctxOverlay) {
      ctxOverlay = document.createElement('div'); ctxOverlay.id = 'ctxlost';
      ctxOverlay.setAttribute('role', 'status');
      ctxOverlay.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;background:rgba(16,6,32,.82);color:#ffe9fb;font:700 clamp(15px,3.4vw,24px)/1.5 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase';
      ctxOverlay.innerHTML = '<div>Graphics paused by the browser<br><small style="font-weight:400;letter-spacing:.04em;text-transform:none;opacity:.85">Your progress is saved. Restoring the picture...</small></div>';
      document.body.appendChild(ctxOverlay);
    }
    ctxOverlay.style.display = on ? 'flex' : 'none';
  };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); R.lost = true; ctxNote(true);
    if (R.hooks.lost) R.hooks.lost();
  }, false);
  canvas.addEventListener('webglcontextrestored', () => {
    if (R.hooks.restored) R.hooks.restored(); else location.reload();   // still loading: start over
  }, false);
  renderer.info.autoReset = false;            // reset once per frame (draw()), so the count includes the post passes
  // adaptive resolution (core/adaptive.js): the pixel ratio follows the frame time
  const adaptive = R.adaptive = createAdaptive(() => R.fit(), 0.6);
  // High: the HDR target, bloom and tone curve (world/post.js). Antialiased with FXAA in the final pass: the 4x
  // multisampled half-float target it replaces cost about a third of the frame at night (README, Hardware notes)
  const bloom = R.bloom = createPost(renderer, { msaa: false });

  // Follow the window live: size, orientation, the phone's visual viewport and the device pixel
  // ratio (browser zoom, moving to another monitor) are all re-read on every change, not once at load.
  // Phones and tablets get a slightly lower pixel ratio cap (1.5) to stay smooth.
  let fitKey = '';
  R.follow = (camera) => {
    let fitQueued = 0;
    const fit = R.fit = () => {
      fitQueued = 0;
      const w = Math.max(1, canvas.clientWidth || innerWidth), h = Math.max(1, canvas.clientHeight || innerHeight);
      adaptive.setBase(Math.min(window.devicePixelRatio || 1, coarse() ? 1.5 : 2));
      const pr = adaptive.ratio();
      const key = w + 'x' + h + '@' + pr.toFixed(3);
      if (key === fitKey) return;
      fitKey = key;
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      bloom.setMax(w * adaptive.base, h * adaptive.base);    // the post targets: allocated once at the full ratio
      R.redraw = true;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (R.onResize) R.onResize();
    };
    const refit = () => { if (!fitQueued) fitQueued = requestAnimationFrame(fit); };
    fit();
    addEventListener('resize', refit);
    addEventListener('orientationchange', () => { refit(); setTimeout(refit, 250); setTimeout(refit, 700); });
    if (window.visualViewport) visualViewport.addEventListener('resize', refit);
    if (window.ResizeObserver) new ResizeObserver(refit).observe(canvas);
    // devicePixelRatio changes do not always fire 'resize' (dragging to another monitor): watch it directly
    const watchDpr = () => {
      const mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      const on = () => { mq.removeEventListener('change', on); refit(); watchDpr(); };
      mq.addEventListener('change', on);
    };
    try { watchDpr(); } catch (e) { /* old browsers: the resize event still covers zoom */ }
  };

  // graphics quality: the bloom, the neon pools on the street, the shoreline foam (and, in their own modules, the
  // moths and fireflies). High: real sun shadows (world/shadows.js) and the procedural environment for reflections
  // (world/envlight.js)
  const blobs = [];
  let shadows = null, envLight = null;
  R.lighting = (scene, env, ocean, L) => {
    shadows = R.shadows = createShadows(renderer, scene, env.sun, { touch: coarse() });
    envLight = R.envLight = createEnvLight(renderer, scene);
    const applyQuality = () => {
      bloom.set(quality.high);
      shadows.set(quality.high); envLight.set(quality.high);
      // the lamp-pool roll-off: Low clips at 1.0 on the screen, High has headroom and a tone curve after it
      hdr.neon = quality.high && bloom.hdr ? 0.8 : 0;
      lampU.uKnee.value = quality.high ? 0.6 : 0.55; lampU.uKneeR.value = quality.high ? 0.42 : 0.33;
      ocean.uniforms.uFoam.value = quality.high ? 1 : 0;
      L.lampMap.repaint(); L.key.lampMap.repaint();
      R.redraw = true;
    };
    quality.on(applyQuality); applyQuality();
  };
  // what casts and receives the sun's shadow on High (materials tagged with world/shadows.js shadowTag), and the
  // blob shadows that fade while it is on
  const pack = staticPack();
  R.tagScene = (scene) => {
    for (const _ of pack.finish(pack.prepare(scene))) { /* ready at the title */ }
    shadows.tagScene();
    scene.traverse((o) => { const m = o.material; if (m && !Array.isArray(m) && m.userData.blob != null && !blobs.includes(m)) blobs.push(m); });
  };

  // what draw() needs to know about the world (set once the game exists)
  let W = null;
  R.world = (w) => { W = w; };
  // one frame's drawing: the scene, then (High) the bloom over it. A home with a view: first the town (or only the
  // sky) from where the room really is, then the room on top (game/homerooms.js view)
  const _vo = new THREE.Vector3();
  const draw = R.draw = () => {
    const { game, player, sky, env, scene, camera } = W;
    renderer.info.reset();
    // High: the frame goes into the HDR target (world/post.js), Low straight to the screen as always
    if (bloom.on) bloom.begin();
    const vr = game.inside && game.inside.room && game.inside.room.view;
    if (vr) {
      const r = game.inside.room, rv = player.model.root.visible;
      if (vr.sky) _vo.set(0, -OY + 30, 0); else _vo.set(vr.x - r.ox, vr.y - OY, vr.z - r.oz);
      r.group.visible = false; player.model.root.visible = false;
      camera.position.add(_vo); camera.updateMatrixWorld(); sky.mesh.position.copy(camera.position);
      camera.layers.set(vr.sky ? 2 : 0);
      if (!vr.sky) env.lightPass(true);
      renderer.render(scene, camera);
      camera.position.sub(_vo); camera.updateMatrixWorld();
      r.group.visible = true; player.model.root.visible = rv;
      camera.layers.set(1); env.lightPass(false);
      if (bloom.on) bloom.keep();
      renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); renderer.autoClear = true;
    } else renderer.render(scene, camera);
    // a room can tone the bloom down (Zigzag Threads' pale walls would glow otherwise)
    if (bloom.on) bloom.end(nightU.value * (game.inside && game.inside.room && game.inside.room.bloomK != null ? game.inside.room.bloomK : 1), game.inside ? 0 : env.glare);
  };

  // every frame, after the camera has moved: High's sun shadow round the player (or what the camera looks at, a little
  // ahead of it), off by night and indoors; the blob shadows fade out while it is on. The environment cube follows the
  // sky (every few seconds).
  const _sc = new THREE.Vector3(), _sd = new THREE.Vector3();
  R.light = (raw, speed, v) => {
    const { game, env, camera } = W;
    if (shadows.on) {
      const f = game.focus(), air = !!(v && v.kind === 'heli');
      _sc.set(camera.position.x - f.x, 0, camera.position.z - f.z);
      const back = _sc.length();
      camera.getWorldDirection(_sd); _sd.y = 0; if (_sd.lengthSq() > 1e-6) _sd.normalize();
      // centre: the player when the camera is close behind; otherwise (a fixed or far camera) part way to where it looks
      if (back < 30) _sc.set(f.x + _sd.x * 8, air ? 0 : (f.y || 0), f.z + _sd.z * 8);
      else _sc.set(camera.position.x + _sd.x * 22, game.inside ? f.y : Math.max(0, (f.y || 0)), camera.position.z + _sd.z * 22);
      const sy = env.sunDir.y, sunK = Math.min(1, Math.max(0, (sy - 0.02) / 0.12));
      const want = game.inside ? 0 : sunK * sunK * (3 - 2 * sunK) * (1 - 0.7 * env.w.cloud) * (1 - env.w.fog) * (1 - 0.6 * env.w.rain);
      shadows.update(env.sunAim, _sc, speed, air, want, raw);
    }
    if (blobs.length) { const k = 1 - shadows.k; for (const m of blobs) m.opacity = m.userData.blob * k; }
    envLight.update(raw, env, env.sunDir, nightU.value, !!game.inside);
    envLight.ambient(env.hemi, env.hemiBase);
  };

  // Before boot's compile / compileAsync: match the exact render state draw() and the live loop will use on High
  // (envLight populates scene.environment for IBL, and bloom.begin() binds the HDR target so three.js compiles
  // programs for workingColorSpace instead of screen sRGB, avoiding a full synchronous recompile on the first draw).
  R.prepareCompile = () => {
    if (envLight && envLight.on) R.light(0, 0, null);
    if (bloom.on) bloom.begin();
  };
  R.finishCompile = () => {
    if (bloom.on) renderer.setRenderTarget(null);
  };

  const streams = new WeakMap();
  function* warmBuffers(buffers, reserved) {
    // r187 uploads geometry before it tests material visibility. Feed one shared
    // attribute at a time, with no colour clear, draw, sort or shadow pass.
    const upload = new THREE.Mesh();
    const view = new THREE.Camera();
    upload.material.visible = false;
    upload.frustumCulled = false;
    for (const attr of buffers) {
      upload.geometry.setAttribute('position', attr);
      const buffer = attr.isInterleavedBufferAttribute ? attr.data : attr;
      const length = buffer.array.length;
      const chunk = reserved ? 65536 / buffer.array.BYTES_PER_ELEMENT : length;
      for (let offset = 0; offset < length; offset += chunk) {
        yield 'buffers';
        if (reserved) {
          if (offset + chunk >= length) buffers.delete(attr);
          buffer.addUpdateRange(offset, Math.min(chunk, length - offset));
          buffer.needsUpdate = true;
        }
        const clear = renderer.autoClear, sort = renderer.sortObjects;
        renderer.autoClear = renderer.sortObjects = false;
        try { renderer.render(upload, view); }
        finally { renderer.autoClear = clear; renderer.sortObjects = sort; }
      }
    }
    // The attributes belong to the real geometry. Disposing the scratch object
    // with one still attached would also free that buffer.
    upload.geometry.deleteAttribute('position');
    upload.geometry.dispose();
    upload.material.dispose();
  }
  // Texture conversion and initial bufferData cannot be interrupted. Prepare
  // the registered streams here so later updates use bounded bufferSubData.
  R.reserveGroups = (groups) => {
    for (const root of groups) {
      const buffers = new Set(), replacements = pack.prepare(root);
      root.traverse(o => {
        if (o.material?.map) renderer.initTexture(o.material.map);
        if (o.geometry) for (const a of Object.values(o.geometry.attributes)) {
          if (a.array?.byteLength >= 65536) buffers.add(replacements.get(a)?.attr ?? a);
        }
      });
      for (const _ of warmBuffers(buffers, false)) { /* allocate behind the title */ }
      // Drop empty staging arrays until this district is ready to encode.
      for (const { attr } of replacements.values()) attr.data.array = null;
      streams.set(root, { buffers, replacements });
    }
  };
  R.warmGroup = function* (root) {
    const { buffers, replacements } = streams.get(root);
    yield* pack.finish(replacements, buffers);
    yield* warmBuffers(buffers, true);
    streams.delete(root);
  };

  // the GPU is back: three.js re-creates its GL state and re-uploads buffers and textures on its own; refit, rebuild
  // what lived in render targets and draw one frame to prove it
  R.restore = () => {
    const { game, env } = W;
    pack.restore();
    R.lost = false; adaptive.reset(); fitKey = ''; R.fit();
    envLight.lost(); renderer.shadowMap.needsUpdate = true;   // their render targets come back empty
    envLight.update(0, env, env.sunDir, nightU.value, !!game.inside);
    draw(); ctxNote(false);
  };
  return R;
}
