// Stunt jumps: ramps and the moving span (world/layout.js A_RAMPS, world/key.js). Hit one fast
// enough and land in its zone: a moment of slow motion from the side, the AIRTIME card with the distance,
// height and flips, cash, and the jump goes on your list (kept with the save; the pause panel shows
// "stunts found x/9"). The vertical physics are in vehicles/vehicles.js (onTakeoff / onLand).
import { reducedMotion, damp, clamp, lerp } from '../core/util.js';
import { LANTERN, BASCULE_MAX_LIFT, BASCULE_STUNT_MIN, basculeLanded, linkHit } from '../world/links.js';
import { PALISADE_RAMPS } from '../world/palisade.js';
import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
// Dynamic drawbridge stunt (T-045) and Palisade stunts (T-025b): names kept here so i18n-extract picks them up for T-020c.
const DRIFTWOOD_STUNT = { id: 'driftwood', name: 'DRIFTWOOD LEAP', vmin: 14 };
const CAR_GRAVITY = 22; // Match the vehicle integrator's gravity for the measured arc.
const PALISADE_STUNT_NAMES = [
  { id: 'canyonLeap', name: 'CANYON LEAP' },
  { id: 'coveSplash', name: 'COVE SPLASH' },
  { id: 'summitKicker', name: 'SUMMIT KICKER' },
];
void PALISADE_STUNT_NAMES;

export function createStunts(game) {
  const { vehicles, hud, audio, L, camera } = game;
  const save = game.save;
  if (!Array.isArray(save.stunts)) save.stunts = [];
  const span = LANTERN.bascules.find(b => b.id === DRIFTWOOD_STUNT.id);
  const ramps = [...L.ramps, ...PALISADE_RAMPS];
  const discoveries = [...ramps, { ...DRIFTWOOD_STUNT, x: span.x, z: span.z }];
  const total = discoveries.length;
  const stats = { jumps: 0, clean: 0, last: null };
  const banner = $('airtime');
  let jump = null, slow = 0, bannerT = 0, camOn = false;
  const approach = {};
  const camPos = new THREE.Vector3(), look = new THREE.Vector3();

  function driftwoodLaunch(c, b, dir, speed) {
    if (approach.c !== c || approach.b !== b || approach.dir !== dir || !speed) return null;
    const hit = linkHit(LANTERN, c.x, c.z, 1);
    if (!hit) return null;
    const step = Math.hypot(c.x - approach.x, c.z - approach.z) / speed;
    const angle = b.lift * BASCULE_MAX_LIFT;
    const nextAngle = clamp(angle + approach.liftRate * step, 0, BASCULE_MAX_LIFT);
    const length = b.gap / 2 - 0.08; // The drivable leaf ends just short of the span centre.
    const hinge = dir > 0 ? b.s0 : b.s1;
    const before = length * Math.cos(angle) - (approach.s - hinge) * dir;
    const after = length * Math.cos(nextAngle) - (hit.s - hinge) * dir;
    if (after > 0 || before <= after) return null;
    const fraction = clamp(before / (before - after), 0, 1);
    const lipAngle = lerp(angle, nextAngle, fraction);
    const { ux, uz } = LANTERN.segs[approach.seg];
    const vx = lerp(approach.vx, c.vx, fraction), vz = lerp(approach.vz, c.vz, fraction);
    return {
      x: lerp(approach.x, c.x, fraction), z: lerp(approach.z, c.z, fraction),
      y: length * Math.sin(lipAngle), vy: clamp(dir * (vx * ux + vz * uz) * Math.tan(lipAngle), 0, 16),
    };
  }

  function driftwoodLanding(c, launch, surface, flipA) {
    // Intersect the continuous arc with the landing surface tangent at contact.
    // Keep the observed horizontal travel, including any in-air deflections.
    const dx = c.x - jump.x, dz = c.z - jump.z;
    const { gx, gz } = surface?.grad?.(c.x, c.z, {}) || { gx: 0, gz: 0 };
    const floor = c.y + gx * (launch.x - jump.x) + gz * (launch.z - jump.z);
    const floorRate = gx * c.vx + gz * c.vz;
    const relativeVy = launch.vy - floorRate;
    const discriminant = relativeVy ** 2 + 2 * CAR_GRAVITY * (launch.y - floor + floorRate * c.airT);
    if (discriminant < 0) return null;
    const touch = (relativeVy + Math.sqrt(discriminant)) / CAR_GRAVITY;
    if (touch < 0) return null;
    const correction = touch - c.airT;
    const peak = clamp(launch.vy / CAR_GRAVITY, 0, touch);
    const height = launch.y + (launch.vy - CAR_GRAVITY * peak / 2) * peak;
    const dist = Math.hypot(dx + c.vx * correction, dz + c.vz * correction);
    const lastStep = c.airT - jump.airT;
    const rotation = lastStep > 0 ? flipA + (flipA - jump.flip) / lastStep * correction : flipA;
    // Half-metre resolution absorbs the remaining differences in the simulated run-up.
    return { dist: Math.round(dist * 2) / 2, height: Math.round(height * 2) / 2, flipA: Math.max(0, rotation) };
  }

  vehicles.onTakeoff = (c, surface, speed) => {
    if (c !== game.vehicle) return;
    let r = surface.stunt;
    if (!r && surface.basculeStunt) {
      if (surface.bascule.lift * BASCULE_MAX_LIFT < BASCULE_STUNT_MIN) return;
      r = DRIFTWOOD_STUNT;
    }
    if (!r) return;
    jump = { r, c, x: c.x, z: c.z, speed, fast: speed >= r.vmin, t: 0, high: 0, bascule: surface.bascule || null, dir: surface.dir || 0 };
    if (r === DRIFTWOOD_STUNT) {
      jump.launch = driftwoodLaunch(c, jump.bascule, jump.dir, speed);
      jump.airT = jump.flip = 0;
    }
    stats.jumps++;
    if (jump.fast) {
      slow = 1.6;
      // the camera steps out to the side of the arc (not with reduced motion: the normal camera follows)
      if (!reducedMotion && !game.cam.first) {
        const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), side = Math.random() < 0.5 ? 1 : -1;
        camPos.set(c.x + fx * 9 + fz * 13 * side, c.y + 4.5, c.z + fz * 9 - fx * 13 * side);
        camOn = true;
      }
    }
  };
  vehicles.onLand = (c, impact, surface, flipA) => land(c, flipA, surface);
  function land(c, flipA, surface = null) {
    if (!jump || c !== jump.c) return;
    const r = jump.r, L2 = r.land;
    const inZone = jump.bascule
      ? basculeLanded(jump.bascule, jump.dir, c, surface)
      : (c.x > L2.x0 && c.x < L2.x1 && c.z > L2.z0 && c.z < L2.z1);
    const clean = jump.fast && inZone && !c.wreck;
    const measured = clean && jump.launch && driftwoodLanding(c, jump.launch, surface, flipA);
    const dist = measured ? measured.dist : Math.hypot(c.x - jump.x, c.z - jump.z);
    const height = measured ? measured.height : Math.max(0, jump.high);
    const flips = Math.floor(((measured ? measured.flipA : flipA) + 0.9) / (Math.PI * 2));
    stats.last = { id: r.id, clean, dist: +dist.toFixed(1), height: +height.toFixed(1), flips, fast: jump.fast, inZone, speed: +jump.speed.toFixed(1) };
    jump = null;
    if (clean) {
      stats.clean++;
      const first = !save.stunts.includes(r.id);
      if (first) save.stunts.push(r.id);
      const cash = Math.round((80 + dist * 8 + height * 30 + flips * 250 + (first ? 250 : 0)) / 10) * 10;
      game.money += cash;
      if (first) game.saves.persistAward(cash);
      stats.last.cash = cash;
      show(r.name, dist, height, flips, cash, first);
      audio.cash();
    } else {
      slow = Math.min(slow, 0.2);
      if (dist > 5) hud.toast(stats.last.fast ? 'MISSED THE LANDING' : 'NOT ENOUGH SPEED', r.name + (stats.last.fast ? ' · LAND IN THE ZONE' : ' · HIT IT FASTER'));
    }
  }
  function show(name, dist, height, flips, cash, first) {
    $('airn').textContent = name;
    $('aird').textContent = `${dist.toFixed(0)} M`;
    $('airh').textContent = `${height.toFixed(1)} M`;
    $('airf').textContent = String(flips);
    $('airc').textContent = '+$' + cash.toLocaleString('en-US');
    $('airs').textContent = first ? `NEW STUNT · ${save.stunts.length}/${total} FOUND` : `${save.stunts.length}/${total} FOUND`;
    banner.hidden = false; banner.classList.remove('on'); void banner.offsetWidth; banner.classList.add('on');
    bannerT = 3.2;
  }

  return {
    stats, ramps, discoveries,
    found: () => save.stunts.length, total,
    // the game's time scale this frame (slow motion while a clean jump is in the air)
    get scale() { return slow > 0 ? (reducedMotion ? 0.6 : 0.35) : 1; },
    get cam() { return camOn; },
    update(rawDt) {
      const c = game.vehicle, b = c?.surf?.basculeStunt && c.surf.bascule;
      const hit = b && linkHit(LANTERN, c.x, c.z, 1);
      if (hit) {
        // The bridge updates after the cars. Its observed angular rate locates the moving lip within the next step.
        const elapsed = b.clock - approach.clock;
        const liftRate = approach.b === b && elapsed > 0 ? (b.lift - approach.lift) * BASCULE_MAX_LIFT / elapsed : 0;
        Object.assign(approach, { c, b, dir: c.surf.dir, clock: b.clock, lift: b.lift, liftRate,
          x: c.x, z: c.z, vx: c.vx, vz: c.vz, s: hit.s, seg: hit.seg });
      } else approach.c = null;
      if (jump) {
        jump.t += rawDt; jump.high = Math.max(jump.high, jump.c.y - (jump.c.gy || 0));
        if (jump.launch) { jump.airT = jump.c.airT; jump.flip = Math.abs(jump.c.flipA || 0); }
        if (jump.c.sink) land(jump.c, jump.c.flipA || 0);              // into the sea (vehicles/sinking.js took it): a splash landing
        else if (jump.t > 6 || game.vehicle !== jump.c) { jump = null; slow = 0; }
      }
      if (slow > 0) { slow -= rawDt; if (slow <= 0) camOn = false; }
      if (!jump && slow <= 0) camOn = false;
      if (bannerT > 0) { bannerT -= rawDt; if (bannerT <= 0) { banner.classList.remove('on'); setTimeout(() => { if (bannerT <= 0) banner.hidden = true; }, 400); } }
    },
    // the side-on camera during a jump: hold position, keep the car in the middle of the frame
    camUpdate(dt) {
      const c = game.vehicle;
      if (!c) { camOn = false; return; }
      camPos.y = damp(camPos.y, c.y + 3.5, 2, dt);
      camera.position.copy(camPos);
      look.set(c.x, c.y + 0.8, c.z);
      camera.lookAt(look);
      const fov = clamp(camera.fov, 55, 70);
      if (fov !== camera.fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    },
    // checks: launch the player's vehicle at a ramp's foot, lined up and at speed
    line(id, speed = 24) {
      const r = ramps.find((k) => k.id === id), v = game.vehicle;
      if (!r || !v) return null;
      const fx = Math.sin(r.yaw), fz = Math.cos(r.yaw), back = r.len / 2 + (r.deck ? 5 : 8);
      const x = r.x - fx * back, z = r.z - fz * back;
      const y = r.base ? L.surf.at(x, z, 99) : 0;
      Object.assign(v, { x, z, yaw: r.yaw, vx: fx * speed, vz: fz * speed, vy: 0, y, gy: y, air: false, surf: null, tx: 0, tz: 0, spin: 0 });
      return r;
    },
  };
}
