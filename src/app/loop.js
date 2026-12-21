// The frame loop: one requestAnimationFrame callback that runs the game's systems in a fixed order, then draws.
//
// SYSTEMS below is that order, as a plain list of [name, update(f)]; f is the frame: { now, raw (real seconds since the
// last frame, at most 0.5), dt (game seconds: at most 0.05, scaled by slow motion), live (the player has control),
// v (the vehicle you are in), speed }. The order matters (input before movement, movement before the crowds that
// react to it, everything before the camera, the camera before the lighting and the sound that follow it), so add a
// system where it belongs rather than at the end.
// While the game is paused the scene is drawn once (and again after a resize or a quality change), not every frame.
import { timeU, pointScaleU, reducedMotion, beatU, BEAT_LEN, VIEW } from '../core/util.js';
import { lampU } from '../world/lamplight.js';
import { BUSY, MODE } from '../game/playerState.js';
import { cityWeek } from '../game/cityWeek.js';
import { perf } from './perf.js';
import { setHeadSky } from '../world/headlamps.js';

export function createLifeClock(game) {
  const { env, vehicles, peds: { routines }, traffic: { services } } = game;
  const runRoles = routines.tick, dispatch = services.update;
  // Both actor updates also drive their scheduler when stepped independently.
  // During a loop frame only the pre-traffic pass owns those two calls.
  let managed = false;
  routines.tick = dt => { if (!managed) runRoles(dt); };
  services.update = dt => { if (!managed) dispatch(dt); };

  const life = {
    clock: null, ticks: 0, jumps: 0, skipping: false,
    tick(dt) {
      managed = true;
      if (!game.started || game.paused || game.arrivalHold || dt <= 0) return;
      const prev = life.clock, clock = life.clock = cityWeek(env);
      life.ticks++;
      const skipping = env.target !== null;
      const delta = prev && (clock.day - prev.day) * 24 + clock.hour - prev.hour;
      // Drop even a same-shift dwell before traffic can finish it at the new
      // hour. A fast-forward is one jump, regardless of its rendered length.
      if (!life.skipping && (skipping || Math.abs(delta) > 0.05 + dt / 60)) {
        life.jumps++;
        for (const car of vehicles.cars) if (car.roadService) services.release(car, 'jump');
      }
      life.skipping = skipping;
      if (skipping) return;
      runRoles(dt);
      dispatch(dt);
    },
    endFrame() { managed = false; },
  };
  return life;
}

export function createLoop(game, { gpu, signals, cockpit, keyCity, horizon, heatHint, hints, mixer, state, ctl, me, fire }) {
  const { input, music, audio, player, vehicles, cam, camera, renderer, env, grid, cheats, cine, stunts, swim, boats, act,
    traffic, sinking, loose, damage, combat, peds, animals, spire, pier, cat, saves, rules, pursuit, parking, story, places,
    venues, homes, events, marine, roofs, city, fx, fireworks, eat, cut, hud, touch, sea, districts, motes, adaptive, quality, bloom } = game;
  const hudState = { env, game, gps: game.gps, vehicles, counts: [0, peds.count], blips: [], focus: null, heading: 0, camYaw: 0, inVehicle: null };
  let slowT = 0, slowTold = false;
  let last = performance.now(), raf = 0, frameN = 0, turnT = 0, pausedDrawn = false;
  // the camera system follows the Starlight Wheel's gondola while you ride (playerState hook: the ride mode),
  // and the courier only counts in the crowd's neighbour grid when she is not in a scene (game.busy is 'cut')
  let riding = false, inScene = false;
  state.on(MODE.RIDE, { enter() { riding = true; }, exit() { riding = false; } });
  state.onBusy(BUSY.CUT, { enter() { inScene = true; }, exit() { inScene = false; } });

  const shotHead = camera.position.clone();
  const SYSTEMS = [
    // the clock: stunts can slow it down (a jump in the air), so can TOTALLED; the shared music clock free-runs on
    // real time and is pulled onto the synth's own position when there is sound
    ['time', (f) => {
      stunts.update(Math.min(f.raw, 0.05));
      f.dt = Math.min(f.raw, 0.05) * stunts.scale * (game.slow || 1);   // slow motion: a stunt jump in the air, TOTALLED
      timeU.value += f.dt; game.dt = f.dt;
      beatU.value += f.raw / BEAT_LEN;
      const ab = audio.beatNow();
      if (ab !== null) { const d = ab - beatU.value; if (Math.abs(d) > 0.5) beatU.value = ab; else beatU.value += d * Math.min(1, f.raw * 4); }
      beatU.t = f.now / 1000;
    }],
    // keys, the touch stick and the mouse become this frame's controls
    ['controls', (f) => {
      const live = f.live = game.started && !cheats.open && !game.busy && !cine.active;
      frameN++;
      ctl.move = live ? input.axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']) : 0;
      ctl.strafe = live ? input.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']) : 0;
      ctl.sprint = live && input.isDown('ShiftLeft', 'ShiftRight');
      ctl.jump = live && game.mode === 'foot' && input.isDown('Space');
      // the touch stick: analog, used whenever no movement key (or on-screen brake) is held
      const st = input.stick;
      if (live && st.on) {
        if (!ctl.move) ctl.move = -st.y;
        if (!ctl.strafe) ctl.strafe = st.x;
        if (game.mode === 'foot' && Math.hypot(st.x, st.y) > 0.92) ctl.sprint = true;
      }
      // a patrol stun shot: a moment of wobbly legs
      if (player.stagger > 0 && !game.vehicle) { ctl.move = ctl.strafe = 0; ctl.jump = false; ctl.sprint = false; }
      ctl.throttle = ctl.move; ctl.steer = -ctl.strafe;
      ctl.hand = live && game.mode === 'car' && input.isDown('Space');
      ctl.up = live && input.isDown('Space');
      ctl.down = live && input.isDown('KeyC', 'ControlLeft', 'ControlRight');
      if (live && input.clicked) fire();
    }],
    // neighbour grid for this frame: every car, every pedestrian, and the courier on foot
    ['grid', () => {
      grid.clear();
      for (const c of vehicles.cars) if (!c.off) grid.add(c);
      if (vehicles.tank) grid.add(vehicles.tank);
      for (const p of peds.peds) if (!p.off) grid.add(p);
      state.update();
      if (!game.vehicle && !player.hidden && !inScene) { me.x = player.pos.x; me.z = player.pos.z; grid.add(me); }
    }],
    // the courier: whoever owns her this frame moves her (a deck, sitting / dancing, swimming, skating)
    ['player', (f) => {
      const dt = f.dt;
      if (game.busy || game.inside || game.vehicle) swim.sleep(cam);
      if (game.mode === 'bike' && game.vehicle) { /* posed after the bike has moved */ }
      else if (game.vehicle && game.vehicle.boat) { /* at the helm: vehicles/boats.js poses the rider after the boat has moved */ }
      else if (!game.busy && !game.inside && boats.deck(dt, ctl, cam)) { /* on a deck: the boat carries her */ }
      else if (!game.busy && !game.inside && act.mode && !game.vehicle) act.update(dt, ctl, input);
      else if (!game.busy && !game.inside && swim.update(dt, ctl, cam)) { /* in the water: player/swim.js drives the courier */ }
      else if (!game.busy && !game.inside) player.update(dt, ctl, cam.yaw, vehicles, audio);
    }],
    ['life', (f) => game.life.tick(f.dt)],
    // traffic, vehicles, boats, loose props, damage and weapons
    ['vehicles', (f) => {
      const dt = f.dt;
      signals.update(timeU.value);
      traffic.update(dt, timeU.value);
      sinking.update(dt);
      vehicles.update(dt, ctl, cam, player);
      boats.update(dt, ctl);
      if (game.lantern) game.lantern.update(dt);      // the Lantern Causeway's drawbridges (world/lanternCauseway.js)
      loose.update(dt);
      damage.update(dt);
      combat.update(dt);
    }],
    // the rider: on the bike, at a boat's helm, or (the convertible) Skye herself at the wheel; closed cars show the
    // driver figure through the glass (actors/peds.js); in first person the body would be inside the camera
    ['rider', () => {
      if (game.mode === 'bike' && game.vehicle) player.ride(game.vehicle);
      else if (game.vehicle && game.vehicle.boat) boats.pose(ctl.steer);
      else if (game.vehicle && game.vehicle.kind === 'car') {
        const ov = game.vehicle;
        if (ov.type === 'coupe' && !cam.first && !cut.active) player.sitIn(ov, ctl.steer); else player.model.root.visible = false;
      }
    }],
    // the people and animals, the terrace, the pier, the cat
    ['crowds', (f) => {
      const dt = f.dt;
      peds.update(dt, timeU.value, frameN, vehicles.cars);
      game.life.endFrame();
      animals.update(dt);
      if (game.started) spire.update(dt);
      game.fauna.update(dt);
      game.palisadeFauna.update(dt);
      pier.update(dt);
      cat.update(dt);
      if (game.cherry) game.cherry.update(dt);
      if (game.neonYard) game.neonYard.update(dt);
    }],
    // the game itself: saving, heat and health, the patrol, parking, the story, places, venues, homes, street events
    ['game', (f) => {
      const dt = f.dt;
      if (game.started) game.park.update(dt);
      if (game.started) { saves.tick(f.raw); rules.update(dt); pursuit.update(dt); parking.update(f.raw); heatHint.update(f.raw); story.update(dt); story.tickStar(dt); places.update(dt, ctl); venues.tick(dt); homes.update(dt); events.update(dt); marine.blips(rules.blips); roofs.update(dt); game.gps.update(dt); }
      if (game.started) game.palisade.update(dt);
      game.tidewell.updateWait();
    }],
    // the town's animated bits, effects, the fireworks, faces, the blaster in hand, eating
    ['town', (f) => {
      const dt = f.dt;
      city.tick(timeU.value); city.beachFx.tick(env.rainAmt);
      fx.update(dt);
      fireworks.update(dt);
      player.tickFace(dt);
      combat.pose();
      if (game.started) eat.update(dt, ctl);
    }],
    // the camera: whoever owns it this frame (the death camera, a scene, a debug shot, the wheel's gondola, a room,
    // a stunt, cinematic mode, the terrace seat, else the follow camera); the dashboards in first person
    ['camera', (f) => {
      const dt = f.dt, v = f.v = game.vehicle;
      const speed = f.speed = v ? (v.kind === 'tank' ? v.speed : Math.hypot(v.vx, v.vz)) : player.speed;
      if (!game.started && !reducedMotion) cam.yaw += dt * 0.04;
      state.update();
      if (game.deathCam) rules.deathCam(camera, Math.min(f.raw, 0.05));
      else if (cut.active) cut.update(dt);
      else if (game.shotCam) { const s = game.shotCam; camera.position.set(s[0], s[1], s[2]); camera.lookAt(s[3], s[4], s[5]); }   // debug.shot(): a fixed camera for checks
      else if (riding && pier.camOn) pier.camUpdate(dt);      // in a gondola of the Starlight Wheel
      else if (game.inside) { /* places.update owns the camera indoors */ }
      else if (game.park.camOn) game.park.camUpdate(dt);     // the park camera or the tower's telescope
      else if (stunts.cam) stunts.camUpdate(dt);
      else if (cine.active) cine.update(dt);
      else if (spire.camOn) spire.camUpdate(dt);     // seated on the terrace: the wide view
      else if (game.palisade && game.palisade.camOn) game.palisade.camUpdate(dt);   // Starlite Drive-In screen view
      else { cam.spec = v && v.spec || null; cam.update(dt, input, game.mode, game.started ? game.focus() : game.titleFocus, game.heading(), speed, fx, player.phase, game); boats.camLate(); }
      if (game.started && game.inside) homes.camLate(dt);
      // in first person on foot the courier's own body would sit inside the camera
      cockpit.update(dt, v, cam.first && !cut.active && !game.inside && !!v, ctl.steer);
      vehicles.firstPerson = cam.first && !cut.active && !game.inside && !!v;
      // (indoors in first person too: game/places.js fpOn; menus, sitting, scenes and dancing frame her in third person)
      // A fixed shot can start inside the courier's head, leaving the brim beyond the near plane.
      const headShot = game.shotCam && !game.deathCam && !game.inside && game.mode === 'foot' && !cut.active &&
        player.model.head.localToWorld(shotHead.set(0, 0.2, 0)).distanceToSquared(camera.position) < 0.25;
      const hideBody = headShot || (cam.first && !cut.active && game.mode === 'foot' && (!game.inside || places.fpOn));
      if (player.model.root.visible === hideBody && !player.hidden) player.model.root.visible = !hideBody;
    }],
    // the view: high up (the Solstice Terrace, the Starlight Wheel: the view boost is on) the near plane moves out, so
    // the depth buffer has the precision for the ground, the roads and their markings hundreds of metres away; the
    // point sprites' scale; the lamps; the sky, the light and the weather
    ['view', (f) => {
      { const nr = VIEW.far > 1.05 ? (game.inside ? 0.25 : camera.position.y > 95 ? 0.7 : 0.5) : 0.25; if (camera.near !== nr) { camera.near = nr; camera.updateProjectionMatrix(); } }
      pointScaleU.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
      lampU.uLampOn.value = game.inside && !env.roomLit ? 0 : 1;
      env.update(f.dt);
      setHeadSky(env.w);      // headlights on at dusk, and in fog or rain (world/headlamps.js)
    }],
    // High: the sun's shadow and the environment light (app/renderer.js); the horizon, the sea and its life
    ['lighting', (f) => {
      gpu.light(f.raw, f.speed, f.v);
      horizon.update(env);
      sea.update(f.dt);
      marine.update(f.dt);
    }],
    // out at sea in the helicopter: a soft boundary with a fuel warning instead of a wall
    ['heli range', (f) => {
      const v = f.v;
      if (v && v.kind === 'heli' && v.turnBack && game.started && !game.busy) {
        turnT -= f.dt;
        if (turnT <= 0) { hud.toast('TURNING BACK: LOW FUEL', 'HEAD FOR THE ISLAND'); turnT = 3.5; }
      } else turnT = 0;
    }],
    // the HUD: the key hints (app/hints.js), the minimap, counters, the perf panel, the touch buttons
    ['hud', (f) => {
      if (!game.started) return;
      hints.update(f.v);
      hudState.focus = game.focus(); hudState.heading = game.heading(); hudState.camYaw = cam.yaw; hudState.inVehicle = f.v;
      hudState.counts[0] = traffic.count(); hudState.counts[1] = peds.active; hudState.blips = rules.blips;
      hudState.counts[2] = traffic.target; hudState.counts[3] = peds.target; hudState.counts[4] = animals.count();
      hudState.res = adaptive.scale.toFixed(2) + 'x (' + adaptive.ratio().toFixed(2) + ' px)' + (adaptive.enabled ? '' : ' FIXED');
      hudState.gfx = quality.level.toUpperCase() + (bloom.on ? ' + HDR BLOOM' : '') + (gpu.shadows.k > 0 ? ' + SHADOWS' : '');
      hudState.districts = (districts.showA ? 'OLD TOWN ' : '') + (districts.showB ? 'SOLANO KEY ' : '') + (districts.showC ? 'SAWGRASS KEY' : '');
      hud.update(f.dt, hudState, f.now);
      // still slow with the resolution already at its floor: suggest Low graphics, once a session
      if (quality.high && adaptive.enabled && !slowTold && adaptive.scale <= adaptive.minScale() + 0.001 && adaptive.avg > 30) {
        slowT += f.raw;
        if (slowT > 10) { slowTold = true; hud.toast('RUNNING SLOWLY', 'TRY GRAPHICS: LOW IN THE PAUSE PANEL (GEAR, TOP RIGHT)'); }
      } else slowT = 0;
      touch.update();
    }],
    // the sound (app/audioMixer.js)
    ['audio', (f) => { mixer.update(f.dt, f.v, f.speed, ctl); }],
    // what is drawn: the districts and their silhouettes, the key's lamps, the moths and fireflies
    ['culling', (f) => {
      districts.update(camera);
      game.tidewell.updateFauna(f.dt);
      keyCity.update(camera);
      game.parkWorld.update(camera, f.dt);
      motes.update(f.dt);
    }],
  ];

  const f = { now: 0, raw: 0, dt: 0, live: false, v: null, speed: 0 };
  function frame(now) {
    raf = requestAnimationFrame(frame);
    // Gate teleports and loads before the clock, physics, missions and autosaves.
    const loading = !game.worldFullyBuilt || game.arrivalHold;
    if (loading && game.progressive.guard()) {
      last = now;
      game.progressive.pump();
      input.endFrame();
      return;
    }
    // paused: draw the frozen scene once (and again after a resize or a quality change), not every frame
    if (game.paused && !pausedDrawn) hud.resetFps();
    if (game.paused) {
      last = now; music.update(0, true, true);
      if (!pausedDrawn || gpu.redraw) { pausedDrawn = true; gpu.redraw = false; gpu.draw(); }
      if (loading) game.progressive.pump();
      input.endFrame();
      return;
    }
    pausedDrawn = false;
    adaptive.tick(now - last);
    f.raw = Math.min(Math.max((now - last) / 1000, 0), 0.5);
    last = now; f.now = now;
    if (perf.on) {
      // the P panel's breakdown (app/perf.js): each system's time, then the draw call submission
      perf.begin();
      let t = perf.t0;
      for (let i = 0; i < SYSTEMS.length; i++) { SYSTEMS[i][1](f); t = perf.add(SYSTEMS[i][0], t); }
      if (!loading || !game.progressive.guard(true)) gpu.draw();
      perf.add('draw', t);
      perf.end(f.raw);
    } else {
      for (let i = 0; i < SYSTEMS.length; i++) SYSTEMS[i][1](f);
      if (!loading || !game.progressive.guard(true)) gpu.draw();
    }
    if (loading) game.progressive.pump();
    // a snapshot of the frame just drawn (game/park.js: the album's photos), while the drawing buffer still holds it
    if (!game.arrivalHold && game.afterDraw) { const fn = game.afterDraw; game.afterDraw = null; fn(); }
    input.endFrame();
  }
  return {
    systems: SYSTEMS.map((s) => s[0]),
    get running() { return !!raf; },
    start() { if (!raf) raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    // after a pause in the frames (a hidden tab, a lost GPU): no catching up
    resetClock() { last = performance.now(); hud.resetFps(); },
  };
}
