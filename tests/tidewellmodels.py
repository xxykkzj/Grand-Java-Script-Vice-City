"""Check Tidewell's models, offline district and live night driving views in Chrome."""

import json
import os
from pathlib import Path
import subprocess
import tempfile
from unittest.mock import patch

from common import ARGS, CHROME, ROOT, sync_playwright, wait_world


MODEL_CHECK = r"""
import * as THREE from 'three';
import * as M from './src/world/tidewellModels.js';
import * as F from './src/world/tidewellFronts.js';
import { mid } from './src/vehicles/heroCarMid.js';

const builders = {
  ...M, shiftHouse: F.shiftHouse, shiftHouse2: () => F.shiftHouse(1),
  shiftHouse3: () => F.shiftHouse(2), shiftHouse4: () => F.shiftHouse(3),
  motorCourt: F.motorCourt, burgerWindow: F.burgerWindow,
  quayLadder: () => M.quay({ ladder: true }), quayRiprap: () => M.quay({ walkWidth: 4, riprap: true }),
};
const kits = Object.fromEntries(Object.entries(builders).map(([key, build]) => [key, build()]));
const report = {checks: [], sizes: {}, pieces: {}, loads: {}};
const check = (name, pass, detail = '') => report.checks.push([name, !!pass, detail]);
const num = Number.isFinite, near = (a, b) => Math.abs(a - b) < 0.001;
const xyz = (p) => p.length === 3 && p.every(num);
const checkAnchor = (a) => Array.isArray(a) && (xyz(a) || a.every(xyz));
const envelope = (kit) => {
  const bounds = new THREE.Box3();
  for (const g of [kit.solid, kit.neon]) {
    if (!g.attributes.position.count) continue;
    g.computeBoundingBox();
    bounds.union(g.boundingBox);
  }
  return bounds;
};

for (const [key, kit] of Object.entries(kits)) {
  const next = builders[key]();
  const contract = ['colliders', 'glows', 'anchors'].every((field) => JSON.stringify(kit[field]) === JSON.stringify(next[field]))
    && kit.colliders.every(({x0, x1, z0, z1, h}) => [x0, x1, z0, z1, h].every(num) && x0 < x1 && z0 < z1 && h > 0)
    && kit.glows.every(([x, y, z, color, size, base]) => [x, y, z, size, base].every(num) && /^#[0-9a-f]{6}$/.test(color) && size > 0 && base >= 0 && base <= 1)
    && Object.keys(kit.anchors).length > 0 && Object.values(kit.anchors).every(checkAnchor);
  const geometry = ['solid', 'neon'].every((field) => {
    const g = kit[field], h = next[field];
    return g instanceof THREE.BufferGeometry && !g.index && !g.attributes.uv
      && ['position', 'normal', 'color'].every((attr) => {
        const a = g.getAttribute(attr), b = h.getAttribute(attr);
        return a?.itemSize === 3 && a.count === g.attributes.position.count && a.count % 3 === 0
          && a.count === b.count && a.array.every((v, i) => num(v) && v === b.array[i]);
      });
  });
  const box = envelope(kit);
  report.sizes[key] = box.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2));
  report.pieces[key] = [kit.solid.attributes.position.count / 3, kit.neon.attributes.position.count / 3, kit.glows.length];
  check(`${key} geometry and local-space contract`, contract && geometry && report.pieces[key][0] > 0,
    `${report.sizes[key].join(' x ')} m`);
  next.solid.dispose();
  next.neon.dispose();
}

const clear = (kit, [x, y, z], radius = 0.25) => kit.colliders.every((b) =>
  y > b.h || x + radius < b.x0 || x - radius > b.x1 || z + radius < b.z0 || z - radius > b.z1);
const ray = (kit, x, y, z, zDir, distance) => new THREE.Raycaster(new THREE.Vector3(x,y,z), new THREE.Vector3(0,0,zDir), 0, distance)
  .intersectObject(new THREE.Mesh(kit.solid, new THREE.MeshBasicMaterial({side: THREE.DoubleSide}))).length;
const {repairYard: yard, fishExchange: exchange, waterTank: tank, motorCourt: court, burgerWindow: kitchen, quayLadder, gateway} = kits;
check('yard fits two 2.6 m wide, 4.1 m high vehicles through the 5 m openings',
  ['bayLeft', 'bayRight'].every((name) => {
    const [x, y, z] = yard.anchors[name];
    return clear(yard, [x, 0, z], 1.3) && !ray(yard, x - 1.3, y + 4.1, 9.48, -1, 1)
      && !ray(yard, x + 1.3, y + 4.99, 9.48, -1, 1) && ray(yard, x, y + 5.01, 9.48, -1, 1) > 0;
  }) && near(report.sizes.repairYard[0], 28) && clear(yard, yard.anchors.counter));
const truck = mid('delivery');
truck.computeBoundingBox();
const truckSize = truck.boundingBox.getSize(new THREE.Vector3());
check('existing delivery van fits each yard bay', truckSize.x < 6.8 && truckSize.y < 5 && truckSize.z < 17.7,
  `${truckSize.toArray().map((v) => v.toFixed(2)).join(' x ')} m`);
truck.dispose();
check('exchange fits 42 m plot and leaves all four service approaches clear',
  near(report.sizes.fishExchange[0], 42) && ['counter','auction1','auction2','auction3'].every((a) => clear(exchange, exchange.anchors[a])));
check('houses fit 21 by 22 m plots and carry 2.15 m doors with 2.4 m surrounds',
  ['shiftHouse','shiftHouse2','shiftHouse3','shiftHouse4'].every((name) => {
    const part = kits[name], [x, y] = part.anchors.frontLeft;
    const [w, h, d] = report.sizes[name];
    return near(w, 17) && h >= 4.75 && h <= 4.81 && d <= 22 && ray(part, x, y + 1.8, 7, -1, 0.22) > 0
      && ray(part, x, y + 2.145, 7, -1, 0.22) > 0 && !ray(part, x, y + 2.155, 7, -1, 0.22)
      && ray(part, x, y + 2.395, 7, -1, 0.285) > 0 && !ray(part, x, y + 2.405, 7, -1, 0.285);
  }));
check('court retains the 10 m breezeway and 3.3 m floor pitch',
  near(report.sizes.motorCourt[0], 90) && clear(court, [0, 0, 0], 4.99)
  && Object.entries(court.anchors).filter(([name]) => name.startsWith('roomDoors')).every(([, doors]) =>
    doors.filter((a) => near(a[1], 3.3)).length === 10 && doors.every((a) => near(a[1], 0) || near(a[1], 3.3)))
  && clear(court, court.anchors.office));
check('tank beacon caps at 30 m and gallery clears the column and lower tank',
  near(envelope(tank).max.y, 30) && near(tank.anchors.gallery[1], 18)
  && ['entry', 'landing', 'gallery', 'return'].every((a) => clear(tank, tank.anchors[a]))
  && !ray(tank, 0, 19.8, 10.6, -1, 8.3));
check('kitchen counter approach and quay ladder stay clear',
  clear(kitchen, kitchen.anchors.counter) && near(quayLadder.anchors.ladder[1], -0.6)
  && quayLadder.colliders.length === 0 && M.quay({ length: 10, walkWidth: 3 }).anchors.walk[2] === -1.5);
check('gate pylons straddle Main at ±9 m', near(gateway.anchors.leftPylon[0], -9)
  && near(gateway.anchors.rightPylon[0], 9) && clear(gateway, gateway.anchors.passage, 8) && clear(gateway, gateway.anchors.warp));
check('only the tank exceeds 12 m above its origin', Object.entries(kits).every(([key, k]) => key === 'waterTank' || envelope(k).max.y <= 12));

// Reserve ninety shore pieces, including ten ladders, above the planned seam and exit count.
const inventory = {repairYard: 1, yardHull: 1, fishExchange: 1, netShed: 2, waterTank: 1,
  shiftHouse: 1, shiftHouse2: 1, shiftHouse3: 1, shiftHouse4: 1, motorCourt: 1, burgerWindow: 1,
  quay: 80, quayLadder: 10, gateway: 2, streetLamp: 24, inletLamp: 2};
report.loads = Object.entries(inventory).reduce(([s,n,g], [key,count]) => {
  const [solid, neon, glows] = report.pieces[key];
  return [s + count*solid, n + count*neon, g + count*glows];
}, [0,0,0]);
const [solid, neon, glows] = report.loads;
check('district model allowance leaves room for fill and streets', solid <= 26000 && neon <= 4000,
  `inventory ceiling ${solid} solid tris / ${neon} neon tris / ${glows} glow points`);
console.log(JSON.stringify(report));
"""

WORLD_CHECK = r"""
import * as THREE from 'three';
import { buildTidewell } from './src/world/tidewellWorld.js';
import { TIDEWELL as T, tidewellSD } from './src/world/tidewell.js';
import { LANTERN, pointAt } from './src/world/links.js';
import { createHorizon } from './src/world/horizon.js';

window.checkTidewellWorld = () => {
  const { scene, L, debug } = window.__neon;
  const results = [];
  const check = (name, pass, detail = '') => results.push([name, !!pass, detail]);
  const originalSolids = L.solids.slice();
  const sameSolids = () => L.solids.length === originalSolids.length && L.solids.every((b, i) => b === originalSolids[i]);
  const before = debug.mem();
  const steps = buildTidewell({ scene, L });
  const started = performance.now();
  const world = steps.next().value;
  const first = performance.now() - started;
  const boxes = L.solids.slice(originalSolids.length);
  const clearAt = ([x, z]) => boxes.every(b => x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1);
  check('district handle and collision ready at first yield', world.group.parent === scene && world.group.children.length === 0
    && world.rect === T.rect && typeof world.paintMap === 'function' && typeof world.setLights === 'function'
    && ['yard', 'hull', 'exchange', 'shed', 'tank', 'house', 'court', 'burger', 'gate', 'street lamp', 'inlet lamp']
      .every(tag => boxes.some(b => b.tag === tag))
    && [-556, -477, -356, -401].every((x, i) => !clearAt([x, [371.1, 368, 387, 470][i]])),
    `${boxes.length} colliders; registration ${first.toFixed(2)} ms`);
  check('published approaches and slip stay open', ['twYard', 'twMarket', 'twCourt', 'twBurger', 'inletHead',
    'twBerth', 'auctionSteps', 'breezeway', 'tankDoor', 'warp'].every(key => clearAt(T.anchors[key]))
    && clearAt([-563.9, 387.5]) && clearAt([-555.3, 387.5])
    && boxes.every(b => b.x1 < -530 || b.x0 > -514 || b.z0 > 366));
  check('court surfaces and reserved gallery exist before detail', world.surfaces.at(-356, 396) === 18
    && world.surfaces.at(-401, 462) === 3.3 && world.surfaces.at(-351, 462) === 3.3
    && world.surfaces.list.filter(s => s.tag === 'stairs').length === 2);
  check('shore names resolve only on fill', world.zone(...T.anchors.twMarket) === 'Auction Quay'
    && world.zone(...T.anchors.breezeway) === 'First Light' && world.zone(-520, 352) === null);

  let yields = 0, longest = 0, buildMs = first;
  for (;;) {
    const t = performance.now();
    const step = steps.next();
    const ms = performance.now() - t;
    longest = Math.max(longest, ms);
    buildMs += ms;
    if (step.done) break;
    yields++;
  }
  check('detail is sliced and collision is unchanged', yields > 20 && L.solids.length === originalSolids.length + boxes.length
    && boxes.every((b, i) => L.solids[originalSolids.length + i] === b),
    `${yields} yields, longest detail step ${longest.toFixed(2)} ms, total ${buildMs.toFixed(2)} ms`);

  const amber = world.pools.filter(p => p.color === '#ffc174');
  const green = world.pools.filter(p => p.color === '#70f6a9');
  const lamps = boxes.filter(b => b.tag === 'street lamp' || b.tag === 'inlet lamp').map(b => ({
    ...b, center: new THREE.Vector3((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2),
    radius: Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2,
  }));
  const { chord, spur, halfWidth } = T.streets.reserve;
  const bend = [...T.streets.market.pts, ...spur.slice(1)];
  const closest = new THREE.Vector3();
  const reserved = [chord, bend].map(pts => {
    const points = pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const segments = points.slice(1).map((end, i) => new THREE.Line3(points[i], end));
    return lamps.filter(lamp => lamp.tag === 'street lamp' && segments.some(seg =>
      seg.closestPointToPoint(lamp.center, true, closest).distanceTo(lamp.center) <= halfWidth + lamp.radius));
  });
  const movable = lamps.filter(lamp => lamp.movableForSpur === true);
  check('both Market street lamps in the spur reservations are marked movable',
    movable.length === 2 && reserved.every(posts => posts.length === 2 && posts.every(p => movable.includes(p))),
    `${reserved[0].length} in the chord, ${reserved[1].length} in the bend, ${movable.length} marked movable`);
  const lampGaps = lamps.map(({ tag, center }) => Math.min(...(tag === 'street lamp' ? amber : green)
    .map(p => Math.hypot(center.x - p.x, center.z - p.z))));
  check('every lamp is within 20 m of a matching light pool', lampGaps.every(d => d <= 20),
    `${lamps.length} lamps, farthest ${Math.max(...lampGaps).toFixed(2)} m`);
  const [a, b] = T.stations.joins;
  const mainPools = amber.slice(0, Math.ceil((b - a - 14) / 33));
  const gaps = mainPools.slice(1).map((p, i) => {
    const q = mainPools[i];
    return Math.hypot(q.x - p.x, q.z - p.z);
  });
  let maxGap = 0;
  const sample = (x, z) => { maxGap = Math.max(maxGap, Math.min(...amber.map(p => Math.hypot(x - p.x, z - p.z)))); };
  for (let s = a; s <= b; s += 0.5) {
    const { x, z, ux, uz } = pointAt(LANTERN, s);
    for (let w = -5; w <= 5; w++) sample(x - uz * w, z + ux * w);
  }
  for (const { pts } of [T.streets.market, T.streets.loop]) for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], len = Math.hypot(x1 - x0, z1 - z0);
    for (let s = 0; s <= len; s += 0.5) for (let w = -4; w <= 4; w++) {
      sample(x0 + (x1 - x0) * s / len - (z1 - z0) * w / len, z0 + (z1 - z0) * s / len + (x1 - x0) * w / len);
    }
  }
  check('main amber pitch and street coverage', gaps.length >= 7 && gaps.every(d => d >= 30 && d <= 35) && maxGap <= 20,
    `pitch ${Math.min(...gaps).toFixed(2)}–${Math.max(...gaps).toFixed(2)} m, worst sample ${maxGap.toFixed(2)} m`);
  check('green pools lead from both inlet corners to all three shutters and wash stays dark',
    [-490, -477, -464].every(x => green.some(p => Math.hypot(p.x - x, p.z - 354) < 2))
    && green.some(p => p.x < -536) && green.some(p => p.x > -504 && p.x < -501)
    && world.pools.every(p => Math.hypot(p.x - T.anchors.southWash[0], p.z - T.anchors.southWash[1]) >= p.radius)
    && world.silBoxes.every(box => box[6] === 0));
  const map = document.createElement('canvas');
  map.width = 280; map.height = 154;
  const ctx = map.getContext('2d');
  ctx.translate(-T.rect.x0, -T.rect.z0);
  world.paintMap(ctx);
  const pixel = (x, z) => Array.from(ctx.getImageData(x - T.rect.x0, z - T.rect.z0, 1, 1).data);
  check('map keeps inlet open and paints Main on top of land',
    pixel(-520, 352)[3] === 0 && pixel(-430, 391)[3] === 255 && pixel(-320, 430).slice(0, 3).join() === '53,50,68');

  const renderScene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(65, 16 / 9, 0.15, 1500);
  renderScene.add(new THREE.HemisphereLight('#cee7ff', '#56413a', 2));
  const skylineRoot = new THREE.Scene();
  const horizon = createHorizon(skylineRoot, []);
  const skyline = horizon.silhouette(world.silBoxes);
  renderScene.add(skyline);
  const draw = (renderer, shot) => {
    cam.position.set(...shot.slice(0, 3)); cam.lookAt(...shot.slice(3));
    renderer.render(renderScene, cam);
    const { calls, triangles, points } = renderer.info.render;
    return [calls, triangles, points];
  };
  const renderers = [];
  const target = T.target, allowed = T.region.budget;
  const shots = Object.entries(T.cameras);
  const north = [-845, 28, -112, -445, 6, 338];
  let inventory;
  try {
    for (const tier of ['low', 'high']) {
      const renderer = new THREE.WebGLRenderer({ antialias: tier === 'high' });
      renderer.setSize(480, 270, false);
      renderers.push({ renderer, before: { ...renderer.info.memory } });
      world.setLights(1, 1, new THREE.Color('#141a3a'));
      const beforeDraw = draw(renderer, shots[0][1]);
      renderScene.add(world.group);
      const detail = shots.map(([name, shot]) => [name, draw(renderer, shot)]);
      const maxDetail = Math.max(...detail.map(([, [, tris]]) => tris));
      check(`${tier} detail draw budget`, beforeDraw[0] === 0 && detail.every(([, [calls, tris]]) =>
        calls > 0 && calls <= 3 && tris > 0 && tris <= target.triangles),
        `empty ${beforeDraw.slice(0, 2).join('/')}; ${detail.map(([name, d]) => name + ' ' + d.slice(0, 2).join('/')).join(', ')}`);
      world.group.visible = false;
      skyline.visible = true;
      const far = draw(renderer, north);
      world.group.visible = true;
      world.silFade.value = 0.5;
      const overlap = draw(renderer, shots[3][1]);
      world.silFade.value = 0;
      skyline.visible = false;
      renderScene.remove(world.group);
      check(`${tier} far and overlap allowance`, far[0] === 1 && overlap[0] <= target.calls
        && overlap[1] <= target.triangles && overlap[1] >= maxDetail,
        `600 m far ${far.slice(0, 2).join('/')}, overlap ${overlap.slice(0, 2).join('/')}`);
    }
    const fill = world.silBoxes.filter(box => box[7] === -0.6);
    const sawteeth = world.silBoxes.filter(box => box[0] === T.plots.market[0] && box[7] >= 6.6);
    check('far box profiles preserve slip, two roof ridges and tank',
      fill.every(([x0, x1, z0]) => z0 >= 366 || x1 <= -536 || x0 >= -504)
      && new Set(sawteeth.map(box => box[2])).size === 2 && sawteeth.length === 8
      && Math.max(...world.silBoxes.map(box => box[4] + box[7])) === 30);
    const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
    world.group.updateMatrixWorld(true);
    const height = (x, z) => {
      ray.ray.origin.set(x, 0.19, z);
      return ray.intersectObjects(world.group.children.filter(o => o.isMesh && !o.isInstancedMesh))[0]?.point.y;
    };
    check('Main joins have exact pavement width, height and taper', [a + 0.02, b - 0.02].every(s => {
      const { x, z, ux, uz } = pointAt(LANTERN, s);
      const at = w => height(x - uz * w, z + ux * w);
      return Math.abs(at(1) - 0.02) < 0.001 && Math.abs(at(5.5) - 0.16) < 0.001
        && Math.abs(at(-5.5) - 0.16) < 0.001 && at(6.2) < 0.155 && at(-6.2) < 0.155;
    }) && [a - 0.06, b + 0.06].every(s => {
      const { x, z } = pointAt(LANTERN, s);
      return Math.abs(height(x, z)) < 0.001;
    }));
    check('shore mesh keeps physical inlet gap and preserves dry slip head', height(-520, 352) === undefined
      && tidewellSD(-520, 352) > 0 && Math.abs(height(-520, 367) - 0.003) < 0.001);
    check('both slip ladders face the channel', [[-536, -1], [-504, 1]].every(([x, dir]) => {
      const ladderRay = new THREE.Raycaster(new THREE.Vector3(x - dir, -0.33, 354.36), new THREE.Vector3(dir, 0, 0), 0, 1);
      return ladderRay.intersectObjects(world.group.children.filter(o => o.isMesh))
        .some(hit => hit.distance > 0.75 && hit.distance < 0.9);
    }));
    // Use the actual game's memory inventory with the offline district temporarily
    // attached. This calls the same diagnostic used by the district registry.
    scene.add(world.group);
    const loaded = debug.mem();
    inventory = Object.fromEntries(['geometryBytes', 'textureBytes', 'triangles'].map(key => [key, loaded.total[key] - before.total[key]]));
    for (const entry of renderers) entry.loaded = { ...entry.renderer.info.memory };
    const instanced = world.group.children.filter(o => o.isInstancedMesh);
    const mask = world.group.children.find(o => o.isMesh && !o.isInstancedMesh).geometry.attributes.aTideEmissive;
    const emissive = mask.array.reduce((sum, v) => sum + v, 0) / 3;
    check('unique geometry, pools, nav and build ceilings', inventory.geometryBytes > 0
      && inventory.geometryBytes <= target.geometryBytes && inventory.textureBytes > 0 && inventory.textureBytes <= target.lightMapBytes
      && inventory.triangles - emissive <= 32000 && emissive <= 4000 && buildMs <= allowed.buildMs
      && JSON.stringify(loaded.nav) === JSON.stringify(before.nav) && instanced.length === 1 && instanced[0].count > 1,
      `${JSON.stringify(inventory)}, ${emissive} emissive tris, ${instanced[0]?.count} quay instances, ${buildMs.toFixed(2)} ms`);
  } finally {
    world.dispose();
    world.dispose();
    skyline.removeFromParent();
    skyline.geometry.dispose();
    skylineRoot.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  }
  const after = debug.mem();
  const retained = key => after.total[key] - before.total[key];
  const gpu = renderers.every(({renderer, before, loaded}) => loaded.geometries > before.geometries
    && loaded.textures > before.textures && renderer.info.memory.geometries === before.geometries
    && renderer.info.memory.textures === before.textures);
  const gpuNumbers = renderers.map(({renderer, before, loaded}) => [before, loaded, renderer.info.memory]
    .map(({geometries, textures}) => `${geometries}/${textures}`).join(' → '));
  for (const {renderer} of renderers) { renderer.dispose(); renderer.forceContextLoss(); }
  check('dispose restores debug.mem and frees uploaded geometry and texture', sameSolids() && !world.group.parent
    && world.group.children.length === 0 && !world.surfaces
    && ['geometryBytes', 'textureBytes', 'triangles'].every(key => retained(key) === 0)
    && gpu, `GPU geos/textures Low ${gpuNumbers[0]}, High ${gpuNumbers[1]}`);
  const incomplete = buildTidewell({ scene, L });
  const partial = incomplete.next().value;
  incomplete.next();
  incomplete.return();
  check('cancelling an in-flight build releases its registration', sameSolids() && !partial.group.parent
    && partial.group.children.length === 0 && debug.mem().total.geometryBytes === before.total.geometryBytes && !partial.surfaces);
  return results;
};
"""


SHIFT_ROW = r"""async () => {
  const g = __neon, d = g.debug;
  const x = -500, z = 404;
  d.drive(d.car(d.asType('suv', x, z, -Math.PI / 2)));
  g.gps.set(-780, 310);
  g.env.speed = 0;
  d.time(23);
  g.env.setWeather('clear');
  Object.assign(g.env.w, {cloud: 0.12, rain: 0, fog: 0});
  g.env.wet = 0;

  const gl = g.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const pixels = new Uint8Array(w * h * 4), views = [];
  for (const [name, dx, dz] of [['east', 1, 1/12], ['west', -1, -1/12], ['south', 0, 1]]) {
    d.shot([x - 7 * dx, 2.8, z - 7 * dz, x, 1.45, z]);
    // Read the live composite before the browser clears the drawing buffer.
    await new Promise(resolve => { g.afterDraw = resolve; });
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    // WebGL rows start at the bottom. Keep the SUV and its lights out of the sample.
    let lit = 0, total = 0;
    for (let j = Math.floor(h * 0.12); j < h * 0.34; j += 3) {
      for (let i = Math.floor(w * 0.08); i < w * 0.92; i += 3) {
        if (i > w * 0.33 && i < w * 0.67) continue;
        const k = 4 * (j * w + i);
        if (Math.max(pixels[k], pixels[k + 1], pixels[k + 2]) > 8) lit++;
        total++;
      }
    }
    views.push([name, lit / total]);
  }
  return views;
}"""


def check_world(browser, directory, check):
    bundle = Path(directory, 'world.js')
    subprocess.run(['node', '--input-type=module', '-e', """
import { readFileSync } from 'node:fs';
import { buildSync } from 'esbuild';
buildSync({ stdin: { contents: readFileSync(0, 'utf8'), resolveDir: process.cwd() },
  bundle: true, format: 'iife', outfile: process.argv[1] });
""", str(bundle)], input=WORLD_CHECK, text=True, encoding='utf-8', cwd=ROOT, check=True)
    page = browser.new_page(viewport={'width': 480, 'height': 270}, locale='zh-CN')
    page.add_init_script("localStorage.setItem('neon-coast-gfx', 'high')")
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.goto(Path(ROOT, 'dist', 'index.html').as_uri() + '?debug')
    page.wait_for_function('window.__neon?.debug && document.getElementById("go").offsetParent !== null', timeout=180000)
    page.add_script_tag(path=str(bundle))
    for result in page.evaluate('window.checkTidewellWorld()'):
        check(*result)
    # The real district registry supplies the lighting arguments and selects the batching path.
    page.evaluate("""() => {
        __neon.adaptive.enabled = false;
        document.getElementById('go').click();
        __neon.debug.skip();
    }""")
    wait_world(page)
    for heading, fraction in page.evaluate(SHIFT_ROW):
        check(f'Shift Row night drive facing {heading} has visible ground', fraction > 0.75,
              f'{fraction:.1%} non-black')
    check('game page has no browser or shader errors', not errors, ' / '.join(errors))
    page.close()


def main():
    model = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-'], input=MODEL_CHECK, text=True, encoding='utf-8', cwd=ROOT,
    ))
    results = []

    def check(name, passed, detail=''):
        results.append(bool(passed))
        print(f'{"PASS" if passed else "FAIL"} {name}' + (f' ({detail})' if detail else ''), flush=True)

    for row in model['checks']:
        check(*row)

    with tempfile.TemporaryDirectory(prefix='tidewell-lab-', dir=ROOT) as directory:
        page_file = Path(directory, 'index.html')
        subprocess.run(['node', 'tools/model-lab/build.mjs', str(page_file)], check=True, cwd=ROOT)
        with patch.dict(os.environ, {'TEMP': directory, 'TMP': directory}), sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME, args=ARGS, headless=True)
            page = browser.new_page(viewport={'width': 1280, 'height': 720})
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(page_file.as_uri())
            page.wait_for_function('window.__draw')
            lab = dict((name, tris) for name, tris, *_ in page.evaluate('window.__report'))
            check('model lab registers both kits without builder errors',
                  'rangerOutpost' in lab and set(model['pieces']) <= lab.keys() and all(isinstance(t, int) for t in lab.values()))

            def draw(names, quality, batch=False):
                return page.evaluate('([names, quality, batch]) => {\n'
                                     '  __show(names, {quality, batch, night: true}); return __draw;\n'
                                     '}', [names, quality, batch])

            names = list(model['pieces'])
            for name, (solid, neon, glow) in model['pieces'].items():
                expected_calls = 1 + bool(neon) + bool(glow)
                low, high = [draw([name], tier) for tier in ('low', 'high')]
                check(f'{name} draws on Low and High', all(
                    (d['calls'], d['triangles'], d['points']) == (expected_calls, solid + neon, glow) for d in (low, high)
                ), f'Low {low["calls"]}/{low["triangles"]}, High {high["calls"]}/{high["triangles"]}, {glow} points')

            for tier in ('low', 'high'):
                before, after = draw([], tier, batch=True), draw(names, tier, batch=True)
                expected = sum(s + n for s, n, _ in model['pieces'].values())
                ok = (before['calls'], before['triangles']) == (0, 0) and (after['calls'], after['triangles']) == (3, expected)
                check(f'{tier} merged solid, emissive geometry and glow batch', ok,
                      f'{before["calls"]}/{before["triangles"]} -> {after["calls"]}/{after["triangles"]}')
            page.locator('select[name=model]').select_option('waterTank')
            page.get_by_label('Rear view').check()
            check('lab controls redraw the selected model',
                  page.locator('output').inner_text() == f'3 calls · {lab["waterTank"]} triangles')
            check('no browser page errors', not errors, ' / '.join(errors))
            page.close()
            check_world(browser, directory, check)
            browser.close()

    print(f'{sum(results)}/{len(results)} passed')
    if not all(results):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
