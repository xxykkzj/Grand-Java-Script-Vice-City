// Tidewell's wildlife lives on local routes. It has no collision or damage hooks.
import * as THREE from 'three';
import { angleDelta, clamp, VIEW } from '../core/util.js';
import { TIDEWELL } from '../world/tidewell.js';
import { PIVOT_SAMPLES, sampleAct, tidewellRigs } from '../world/tidewellFaunaModels.js';
import { faunaMaterial } from './parkfauna.js';

const { anchors, groundY, waterY, region } = TIDEWELL;
const MODEL = {
  pelican: { where: 'inletHead', size: 1.5, mid: 0.4, foot: 5, vehicle: 10, reach: region.cull.end },
  skimmer: { where: 'southWash', size: 0.9, mid: 0.15, foot: 5, vehicle: 11, reach: region.cull.end },
  hermitCrab: { where: 'auctionSteps', size: 0.3, mid: 0.09, foot: 2.4, vehicle: 5, reach: 40 },
};
const leg = (action, duration, to, options) => ({ action, duration, to, ...options });
const lerp = (from, to, k) => k === 1 ? to : from + (to - from) * k;

function makeAnimals() {
  const animals = [];
  function add(species, home, yaw, loop, escape) {
    const { where, size } = MODEL[species];
    const tags = [];
    const [x, y, z] = home;
    animals.push({ species, x, y, z, home, yaw, tags, loop, escape, route: loop, index: 0, time: 0, quiet: 0,
      fromX: x, fromY: y, fromZ: z, asleep: true, sighting: { species, where, size, tags, chapter: 'Tidewell' } });
  }

  anchors.pelicans.forEach(([x, z], i) => {
    const home = [x, groundY + 1.15, z], air = [x, 5.8, z - 26];
    const out = leg('lift', 3.1, air), back = leg('lift', 3.8, home, { photo: false });
    add('pelican', home, Math.PI,
      [leg('pile', 7 + i * 2, home), leg('preen', 4, home), out, back],
      [out, leg('lift', 3.5, air, { wait: true, orbit: 3.5 }), { ...back, returning: true }]);
  });

  const [washZ, bankZ] = anchors.skimmerZ;
  for (let i = 0; i < 4; i++) {
    const x = anchors.southWash[0] - 33 + i * 19;
    const home = [x, groundY + 0.1, washZ - 2];
    const start = [x - 7, waterY + 0.34, washZ], end = [x + 13, start[1], washZ];
    const bank = [x + 7, 2.9, bankZ], escape = [x, 4.2, bankZ];
    add('skimmer', home, Math.PI / 2,
      [leg('roost', 6 + i * 1.35, home), leg('bank', 1.4, start, { photo: false }), leg('skim', 3.3, end),
        leg('bank', 2.7, bank), leg('bank', 2.4, home, { photo: false })],
      [leg('bank', 1.9, escape), leg('bank', 3.2, escape, { wait: true, orbit: 4 }),
        leg('bank', 2.6, home, { returning: true, photo: false })]);
  }

  const [crabX, crabZ] = anchors.crabs;
  for (let i = 0; i < 4; i++) {
    const x = crabX + (i - 1.5) * 0.75, z = crabZ - (i % 2) * 0.35;
    const home = [x, groundY + 0.02, z], gap = [x, groundY - 0.24, z - 0.8];
    const tuck = leg('hide', 1.8, home), under = leg('hide', 0.75, gap), emerge = leg('scuttle', 1.2, home, { photo: false });
    add('hermitCrab', home, 0,
      [leg('wave', 4 + i * 1.6, home), tuck, under, leg('hide', 2, gap), emerge],
      [leg('hide', 1.6), under, leg('hide', 2, gap, { wait: true }), { ...emerge, returning: true }]);
  }
  return animals;
}

function begin(a, route, index) {
  a.route = route;
  a.index = index;
  a.time = 0;
  a.fromX = a.x;
  a.fromY = a.y;
  a.fromZ = a.z;
}

function advance(a, dt, threat, reach) {
  const near = (x, y, z) => threat && Math.hypot(x - threat.x, y - (threat.y ?? 0), z - threat.z) < reach;
  while (dt > 0) {
    let stage = a.route[a.index];
    const crowded = near(a.x, a.y, a.z);
    const homeCrowded = near(...a.home);
    if ((a.route === a.loop && crowded) || (stage.returning && (crowded || homeCrowded))) {
      if (a.species === 'skimmer') {
        // A boat can approach from offshore, so the bank also clears it laterally.
        const x = a.home[0], side = a.x < threat.x ? -1 : 1;
        a.escape[0].to[0] = clamp(a.x + side * 8, x - 21, x + 21);
      }
      begin(a, a.escape, 0);
      stage = a.escape[0];
      a.quiet = 0;
    }
    const step = Math.min(dt, stage.duration - a.time);
    a.time += step;
    dt -= step;
    if (stage.wait) a.quiet = crowded || homeCrowded ? 0 : a.quiet + step;

    if (stage.to) {
      const [x, y, z] = stage.to, u = a.time / stage.duration;
      const k = stage.action === 'skim' ? u : u * u * (3 - 2 * u);
      const orbit = stage.orbit || 0, angle = u * Math.PI * 2;
      const nextX = lerp(a.fromX, x, k) + orbit * Math.sin(angle);
      const nextZ = lerp(a.fromZ, z, k) + orbit * (1 - Math.cos(angle));
      const dx = nextX - a.x, dz = nextZ - a.z;
      if (dx * dx + dz * dz > 1e-10 && stage.action !== 'hide') {
        a.yaw += angleDelta(a.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-8 * step));
      }
      a.x = nextX;
      a.y = lerp(a.fromY, y, k);
      a.z = nextZ;
    }

    if (a.time >= stage.duration) {
      if (stage.wait && a.quiet < 4) begin(a, a.route, a.index);
      else if (a.index + 1 < a.route.length) begin(a, a.route, a.index + 1);
      else begin(a, a.loop, 0);
    }
  }
}

export function createTidewellFauna(game, world) {
  const animals = makeAnimals(), rigs = tidewellRigs(7), material = faunaMaterial(true);
  const batches = Object.entries(rigs).map(([species, geo]) => {
    const list = animals.filter(a => a.species === species);
    const act = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAct', act);
    const mesh = new THREE.InstancedMesh(geo, material, list.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    world.group.add(mesh);
    return { list, mesh, act, model: MODEL[species] };
  });
  const subjects = [], pose = new THREE.Object3D();
  let lastX, lastZ, lastFar, lastVisible, disposed = false;
  const visible = () => world.group.visible && !game.inside;

  function update(dt) {
    if (disposed) return;
    const cam = game.camera.position, vehicle = game.vehicle;
    lastX = cam.x; lastZ = cam.z; lastFar = VIEW.far; lastVisible = visible();
    const threat = lastVisible && game.started ? vehicle || game.player.pos : null;
    subjects.length = 0;
    for (const { list, mesh, act, model } of batches) {
      const reach = model.reach * lastFar, scareReach = vehicle ? model.vehicle : model.foot;
      let count = 0;
      for (const a of list) {
        // The home keeps a route awake even when its escape briefly leaves the draw range.
        a.asleep = !lastVisible || Math.min(Math.hypot(cam.x - a.x, cam.z - a.z), Math.hypot(cam.x - a.home[0], cam.z - a.home[2])) > reach;
        a.tags.length = 0;
        if (a.asleep) continue;
        advance(a, dt, threat, scareReach);
        if ((a.species === 'hermitCrab' && a.y < groundY - 0.15) || Math.hypot(cam.x - a.x, cam.z - a.z) > reach) continue;

        const stage = a.route[a.index], sample = PIVOT_SAMPLES[a.species].actions[stage.action];
        const y = a.y + sample.yOffset;
        if (stage.photo !== false) {
          a.tags.push(stage.action);
          const o = a.sighting;
          o.x = a.x; o.y = y + model.mid; o.z = a.z;
          subjects.push(o);
        }
        pose.position.set(a.x, y, a.z);
        pose.rotation.set(sample.pitch, a.yaw, sample.roll, 'YXZ');
        pose.updateMatrix();
        mesh.setMatrixAt(count, pose.matrix);
        act.setXYZW(count++, ...sampleAct(a.species, stage.action, a.time));
      }
      mesh.count = count;
      mesh.visible = count > 0;
      if (count) { mesh.instanceMatrix.needsUpdate = true; act.needsUpdate = true; }
    }
  }

  update(0);
  return {
    animals, update,
    sightable() {
      const p = game.camera.position;
      if (p.x !== lastX || p.z !== lastZ || VIEW.far !== lastFar || visible() !== lastVisible) update(0);
      return subjects;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      subjects.length = 0;
      for (const { mesh } of batches) {
        mesh.removeFromParent();
        mesh.dispose();
        mesh.geometry.dispose();
      }
      material.dispose();
    },
  };
}
