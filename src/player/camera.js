// Orbit camera: optional idle recentering, mouse/touch orbit and simple wall avoidance.
import * as THREE from 'three';
import { damp, clamp, angleDelta, reducedMotion } from '../core/util.js';

// Preserve the courier's share of the frame in both chase views at 1.80 m.
const DIST = { foot: 6.4, car: 10.5, bike: 8.2, tank: 14, heli: 17, boat: 10.5 };
const LIFT = { foot: 1.28, car: 1.6, bike: 1.6, tank: 3, heli: 2.4, boat: 1.9 };
// first-person eye: height above the vehicle/feet and how far forward of its centre
export const EYE = { foot: [1.62, 0.25], car: [1.25, 0.35], bike: [1.7, 0.2], tank: [3.5, 0.4], heli: [1.9, 1.3], boat: [1.6, 0] };
export const VIEWS = [
  { id: 'third', name: 'THIRD PERSON', dist: 1 },
  { id: 'close', name: 'CLOSE THIRD PERSON', dist: 0.52 },
  { id: 'first', name: 'FIRST PERSON', dist: 0 },
];
let saved = 0;
try { saved = +localStorage.getItem('neon-view') || 0; } catch {}

export function createFollowCamera(camera, solids) {
  const target = new THREE.Vector3(-10, LIFT.foot, 67), look = new THREE.Vector3();
  let follow = 'auto';
  try { if (localStorage.getItem('neon-camfollow') === 'manual') follow = 'manual'; } catch {}
  const cam = {
    yaw: Math.PI / 2, pitch: 0.2, dist: DIST.foot, view: VIEWS[saved % VIEWS.length],
    spec: null,                  // the vehicle type being driven (app/loop.js), for its eye and chase distance
    minY: 0.5, maxY: 1e9, minPitch: -0.12, floorAt: null,   // underwater (player/swim.js): go below the surface, look up, stay above the sand
    shoulder: 0,                 // 0..1: over the right shoulder while a blaster is out on foot (game/combat.js)
    get follow() { return follow; },
    setFollow(value) {
      follow = value === 'manual' ? 'manual' : 'auto';
      try { localStorage.setItem('neon-camfollow', follow); } catch {}
    },
    cycleView() {
      cam.view = VIEWS[(VIEWS.indexOf(cam.view) + 1) % VIEWS.length];
      try { localStorage.setItem('neon-view', VIEWS.indexOf(cam.view)); } catch {}
      return cam.view;
    },
    get first() { return cam.view.id === 'first'; },
    snap(p) { target.set(p.x, p.y + LIFT.foot, p.z); },
    update(dt, input, mode, focus, heading, speed, fx, playerPhase, game = null) {
      const dragging = input.dragging || input.dragDX || input.dragDY;
      if (dragging) input.lastDrag = performance.now() / 1000;
      if (input.dragDX || input.dragDY) {
        cam.yaw -= input.dragDX * 0.0055;
        cam.pitch = clamp(cam.pitch + input.dragDY * 0.004, cam.minPitch, 1.25);
      }
      // Other camera owners are dispatched by the loop; busy menus (notably the album)
      // can still reach this path. Armed shoulder aim must retain both orbit angles too.
      const idle = performance.now() / 1000 - input.lastDrag;
      const blocked = game && (!game.started || game.busy || game.inside || game.paused || game.deathCam || game.shotCam ||
        game.cut?.active || game.cine?.active || game.park?.camOn || game.spire?.camOn || game.pier?.camOn || game.stunts?.cam);
      const aiming = cam.shoulder >= 0.001 || (game?.combat?.inv?.cur && game.combat.armedContext());
      if (follow === 'auto' && !dragging && !blocked && !aiming) {
        const v = game?.vehicle;
        // The loop's speed is a magnitude; project velocity onto the nose to detect reverse.
        const forward = v ? (mode === 'tank' ? v.speed : v.vx * Math.sin(heading) + v.vz * Math.cos(heading)) : speed;
        let rate = 0;
        if (mode === 'foot') {
          const deck = game?.boats?.aboard?.boat;
          const moving = deck ? Math.max(speed, Math.hypot(deck.vx, deck.vz)) : speed;
          if (idle > 1.5 && moving >= 1.2 && Math.abs(angleDelta(cam.yaw, heading)) <= Math.PI * 2 / 3 + 1e-6)
            rate = 1.5 + clamp((moving - 1.2) * 0.18, 0, 1.5);
        } else if (forward >= -1) {
          if (cam.first && idle > 0.8) rate = 6;
          else if (idle > 1.2 && Math.abs(speed) > 3)
            rate = mode === 'heli' ? 1.2 : mode === 'bike' ? 3 : mode === 'boat' ? 1.8 : mode === 'car' ? 2.2 : 0;
        }
        // Exponential damping follows the shortest arc and cannot overshoot a hard turn.
        cam.yaw += angleDelta(cam.yaw, heading) * (1 - Math.exp(-rate * dt));
        if (idle > 1.5) cam.pitch = damp(cam.pitch, Math.max(cam.minPitch, 0.2), 0.8, dt);
      }
      target.x = damp(target.x, focus.x, 12, dt);
      target.z = damp(target.z, focus.z, 12, dt);
      // a vehicle type can set its own eye ([height, ahead]) and chase distance (vehicles/types.js); a boat's
      // swell is smoothed out of the chase camera (it rides the waves, the camera floats over them)
      const vs = mode === 'car' || mode === 'bike' || mode === 'boat' ? cam.spec : null, dk = (vs && vs.cam) || 1;
      target.y = damp(target.y, focus.y + LIFT[mode] * (dk > 1.2 ? dk * 0.85 : 1), mode === 'boat' ? 2.5 : 8, dt);
      if (cam.first) {
        // eyes in the head (or the driver's seat), looking where the mouse points
        const [eh, ef] = (vs && vs.eye) || EYE[mode], fy = Math.sin(heading), fz = Math.cos(heading);
        camera.position.set(focus.x + fy * ef, focus.y + eh, focus.z + fz * ef);
        const lp = clamp(cam.pitch - 0.2, -0.9, 0.9), c = Math.cos(lp);
        look.set(camera.position.x + Math.sin(cam.yaw) * c, camera.position.y - Math.sin(lp), camera.position.z + Math.cos(cam.yaw) * c);
        if (fx.shake > 0.01) { camera.position.x += (Math.random() - 0.5) * fx.shake * 0.5; camera.position.y += (Math.random() - 0.5) * fx.shake * 0.5; }
        if (camera.position.y > cam.maxY) camera.position.y = cam.maxY;
        if (cam.floorAt) camera.position.y = Math.max(camera.position.y, cam.floorAt(camera.position.x, camera.position.z) + 0.3);
        camera.lookAt(look);
        const fovF = 72 + (reducedMotion ? 0 : clamp(Math.abs(speed) * 0.2, 0, 8));
        if (Math.abs(camera.fov - fovF) > 0.05) { camera.fov = damp(camera.fov, fovF, 4, dt); camera.updateProjectionMatrix(); }
        return;
      }
      let want = DIST[mode] * dk * cam.view.dist + (mode === 'car' || mode === 'bike' || mode === 'boat' ? Math.min(Math.abs(speed) * 0.06, 3) * cam.view.dist : 0);
      const sh = mode === 'foot' ? cam.shoulder : 0;
      want *= 1 - 0.3 * sh;
      // aiming: the camera slides over the right shoulder so the crosshair sits beside the courier
      const tx = target.x - Math.cos(cam.yaw) * 0.85 * sh, ty = target.y + 0.15 * sh, tz = target.z + Math.sin(cam.yaw) * 0.85 * sh;
      // pull in if a building sits between the camera and the target
      const cp = Math.cos(cam.pitch), dx = -Math.sin(cam.yaw) * cp, dy = Math.sin(cam.pitch), dz = -Math.cos(cam.yaw) * cp;
      for (let i = 1; i <= 10; i++) {
        const d = want * i / 10, x = tx + dx * d, y = ty + dy * d, z = tz + dz * d;
        let blocked = false;
        for (const b of solids) if (y < b.h && x > b.x0 - 0.4 && x < b.x1 + 0.4 && z > b.z0 - 0.4 && z < b.z1 + 0.4) { blocked = true; break; }
        if (blocked) { want = Math.max(1.2, want * (i - 1) / 10); break; }
      }
      cam.dist = want < cam.dist ? want : damp(cam.dist, want, 4, dt);
      let bob = 0;
      if (mode === 'foot' && !reducedMotion) bob = Math.sin(playerPhase * 2) * 0.03 * clamp(speed / 13, 0, 1);
      camera.position.set(tx + dx * cam.dist, Math.max(cam.minY, ty + dy * cam.dist + bob), tz + dz * cam.dist);
      if (camera.position.y > cam.maxY) camera.position.y = cam.maxY;      // swimmer with the head under: the camera dives too
      if (cam.floorAt) camera.position.y = Math.max(camera.position.y, cam.floorAt(camera.position.x, camera.position.z) + 0.35);
      if (fx.shake > 0.01) {
        camera.position.x += (Math.random() - 0.5) * fx.shake; camera.position.y += (Math.random() - 0.5) * fx.shake;
      }
      look.set(tx, ty + (mode === 'foot' ? 0.34 : 0.4), tz);
      camera.lookAt(look);
      const fov = 62 + (reducedMotion ? 0 : clamp(Math.abs(speed) * 0.22, 0, 10));
      if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 4, dt); camera.updateProjectionMatrix(); }
    },
  };
  return cam;
}
