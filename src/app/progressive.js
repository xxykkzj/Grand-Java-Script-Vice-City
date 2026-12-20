// A district is registered once, built once, then stays attached. Detached groups
// are absent even from the renderer's compile traversal (which ignores visibility).
import { begin } from './boot.js';
import { VIEW } from '../core/util.js';

export function prepareAreas(districts, jobs, saves, L, spawn) {
  const w = saves.world, door = w?.venue && (L.places[w.venue] || L.venues[w.venue]);
  // Use the validated slot only as a preload hint. resume() owns the final choice,
  // including vehicle clearance, a safe foot position and the fallback to spawn.
  const point = door && !door.hidden ? door : (w?.boat && saves.save.boats.includes(w.boat.id) && w.boat)
    || w?.vehicle || w?.pos || spawn;
  const { x, z } = point;  // the room itself may be on a separate layer
  const areas = districts.areas;
  const nearest = Math.min(...areas.map(a => a.dist(x, z)));
  for (const area of areas) {
    const steps = jobs[area.name], d = area.dist(x, z);
    if (d === nearest || d < area.show + 10) {
      for (const _ of steps) { /* start detail and both approaches of a crossing */ }
    } else {
      area.steps = steps;
      // Preserve the registered scene order even if a warp changes build order.
      // The next district may itself be absent when this one finishes.
      const siblings = area.group.parent.children;
      area.following = siblings.slice(siblings.indexOf(area.group) + 1);
      area.group.removeFromParent();
      area.group.visible = false;
    }
  }
  return { x, z, y: point.y || 0 };
}

export function progressive(game, gpu, full) {
  const { districts, scene, camera, input, quality } = game;
  const pending = districts.areas.filter(a => a.steps);
  const stats = game.worldBuild = { slices: 0, longestMs: 0, overruns: 0, order: [], holds: 0 };
  // Diagnostic tuples are [district, slowest step, entire slice ms, peak step ms].
  // Elapsed time includes input polling, browser stalls and scheduling delays.
  const trace = game.perf.on ? (stats.trace = []) : null;
  game.worldFullyBuilt = false;
  game.arrivalHold = null;
  game.worldBuildError = null;
  let curtain, fadeTimer, held, enabled, cameraHold;

  function hold(area) {
    if (!curtain) {
      curtain = document.createElement('div');
      curtain.style.cssText = 'position:fixed;inset:0;z-index:98;background:#100720;opacity:0;transition:opacity 140ms';
      document.body.appendChild(curtain);
    }
    if (!held) {
      stats.holds++;
      enabled = input.enabled;
      input.enabled = false;
      input.clearKeys();
      clearTimeout(fadeTimer);
      curtain.hidden = false;
      curtain.style.pointerEvents = 'auto';
      curtain.getBoundingClientRect();
      curtain.style.opacity = '1';
    }
    held = area;
    game.arrivalHold = area.name;
    if (game.worldBuildError && !curtain.firstChild) {
      const retry = document.createElement('button');
      retry.textContent = 'RETRY';
      retry.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)';
      retry.onclick = () => location.reload();
      curtain.appendChild(retry);
      retry.focus();
    }
  }

  function release() {
    held = cameraHold = null;
    game.arrivalHold = null;
    input.clearKeys();
    input.enabled = enabled;
    if (!game.inside && !game.cut.active) game.cam.snap(game.focus());
    game.adaptive.reset();
    gpu.redraw = true;
    // Keep the cover until the first complete destination frame has been submitted.
    requestAnimationFrame(() => {
      if (held) return;
      curtain.style.opacity = '0';
      curtain.style.pointerEvents = 'none';
      fadeTimer = setTimeout(() => { curtain.hidden = true; }, 180);
    });
  }

  // Re-evaluate the live destination every time. No queued callback can restore
  // a superseded warp. A cut camera and a room's exterior can need another area.
  function guard(afterCamera = false) {
    if (!game.started) return false;
    const p = game.inside || game.focus();
    const eye = game.inside ? game.inside.room?.view : camera.position;
    const samePose = cameraHold && p.x === cameraHold.x && p.z === cameraHold.z;
    const watch = eye && !eye.sky && (afterCamera || samePose || game.inside || game.cut.active || game.shotCam);
    let need, best = Infinity;
    for (const a of pending) {
      const d = Math.min(a.dist(p.x, p.z), watch ? a.dist(eye.x, eye.z) : Infinity);
      if (d < a.show * VIEW.far + 6 && d < best) { need = a; best = d; }
    }
    if (need) {
      if (afterCamera) cameraHold = { x: p.x, z: p.z };
      hold(need);
    }
    else if (held) release();
    return !!need;
  }

  function* build(area) {
    const done = begin('detail/' + area.name);
    area.buildPhase = 'parts';
    yield* area.steps;
    area.steps = null;
    yield 'shadows';
    yield* gpu.shadows.tagSteps(area.group);
    yield 'buffers';
    yield* gpu.warmGroup(area.group);
    yield 'attach';
    const next = area.following.find(child => child.parent === scene);
    area.following = null;
    scene.add(area.group);
    if (next) {
      const children = scene.children;
      children.splice(children.indexOf(area.group), 1);
      children.splice(children.indexOf(next), 0, area.group);
    }
    stats.order.push(area.name);
    done();
  }

  function pump() {
    if (!game.started || game.worldFullyBuilt || game.worldBuildError || gpu.lost) return;
    const start = performance.now(), budget = quality.high ? 2 : 3;
    // Leave most of the budget in reserve. A generator, driver call or allocation
    // already in progress cannot be interrupted at the deadline.
    const deadline = start + budget * 0.4;
    const p = game.inside || game.focus(), v = game.vehicle;
    const x = p.x + (v?.vx || 0) * 2, z = p.z + (v?.vz || 0) * 2;
    const score = (a) => {
      const d = a.dist(x, z);
      return a === held ? -Infinity : d - (d < a.show * VIEW.far + 200 ? 200 : 0);
    };
    pending.sort((a, b) => score(a) - score(b));
    const area = pending[0];
    let last = start, poll = start, peak = -1, phase = 'start';
    try {
      if (area) {
        area.work ||= build(area);
        do {
          const step = area.work.next();
          const now = performance.now();
          if (now - last > peak) { peak = now - last; phase = area.buildPhase; }
          last = now;
          if (step.value) area.buildPhase = step.value;
          if (step.done) { pending.shift(); area.work = null; break; }
          if (last >= deadline) break;
          // Poll at most four times per ms even for very small parts.
          if (now >= poll) {
            if (navigator.scheduling?.isInputPending?.() || performance.now() >= deadline) break;
            poll = now + 0.25;
          }
        } while (true);
      }
      if (!pending.length) {
        game.worldFullyBuilt = true;
        full();
      }
    } catch (err) {
      game.worldBuildError = area.name + ': ' + err.message;
      console.error(game.worldBuildError, err);
    }
    const elapsed = performance.now() - start;
    if (trace) trace.push([area?.name, phase, elapsed, peak]);
    stats.slices++;
    stats.longestMs = Math.max(stats.longestMs, elapsed);
    if (elapsed > budget) stats.overruns++;
  }
  return { guard, pump };
}
