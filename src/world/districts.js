// Bind the address registry to one game. Keep simulation registration across visits.
// Culling, arrival and build priority all read the same distance function.
import { HX, HZ, KEY, zoneName, onIsland, onCauseway, PIER } from './layout.js';
import { onAPier } from './pier.js';
import { keyZone } from './key.js';
import { PARK, BRIDGE, parkZoneName } from './park.js';
import { PALISADE, palisadeZoneName } from './palisade.js';
import { LINKS, linkDist, linkZoneName } from './links.js';
import * as THREE from 'three';
import { VIEW, beatU } from '../core/util.js';
import { progressive } from '../app/progressive.js';
import { archiveBatch, rebuildBatch, waitFor, staticPack } from './staticPack.js';
import { shadowStatic } from './shadows.js';
import { navGrid } from '../game/nav.js';
import { timed } from '../app/boot.js';
import { planModels } from './detail.js';
import { buildPark } from './parkWorld.js';
import { buildPalisade } from './palisadeWorld.js';
import { buildTidewell } from './tidewellWorld.js';
import { buildLantern } from './lanternCauseway.js';
import { REGION } from './region.js';

const rectDist = ({ x0, x1, z0, z1 }) => (x, z) =>
  Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

function townZone(x, z) {
  return onIsland(x, z) || onCauseway(x, z, 2) || onAPier(x, z, 3) ||
    (x > PIER.x0 - 3 && x < PIER.x1 + 3 && z > HZ && z < PIER.z1 + 3) ? zoneName(x, z) : null;
}

// The urban builders register during their own progress screens. Their final skyline
// includes the custom facades that main appends after generic building placement.
function urbanBoxes(L) {
  const A = [[-HX, HX, -HZ, HZ, 0.6, '#d9c7a8', 0]];
  for (const b of L.buildings) A.push([b.x0, b.x1, b.z0, b.z1, b.h + 1.4, b.color]);
  const K = L.key, B = [[KEY.x0, KEY.x1, KEY.z0, KEY.z1, 0.6, '#cdbfc4', 0]];
  for (const b of K.buildings) B.push([b.x0, b.x1, b.z0, b.z1, b.roofY, b.color]);
  const st = K.stadium;
  B.push([st.x0, st.x1, st.z0, st.z0 + 13, 15, '#e9d8c4', 0], [st.x0, st.x1, st.z1 - 13, st.z1, 15, '#e9d8c4', 0], [st.x0, st.x0 + 13, st.z0, st.z1, 13, '#e9d8c4', 0], [st.x1 - 13, st.x1, st.z0, st.z1, 13, '#e9d8c4', 0]);
  for (const c of K.docks.cranes) B.push([c.x - 1, c.x + 1, c.z - 26, c.z + 18, 28, '#ffb000', 0]);
  for (const h of K.houses) B.push([h.x - 5, h.x + 5, h.z - 4.5, h.z + 4.5, 5, h.color, 0]);
  A.push(...L.halcyon.old);
  B.push(...L.halcyon.key);
  return { town: A, key: B };
}

export async function registerDistricts({ scene, L, renderer, ocean, town, key }) {
  const boxes = urbanBoxes(L);
  const park = rectDist(PARK);
  const trestle = rectDist({ x0: BRIDGE.x - 6, x1: BRIDGE.x + 6, z0: BRIDGE.z0, z1: BRIDGE.z1 });
  function sliced(steps) {
    const world = steps.next().value;
    return { world, steps };
  }
  const ctx = {
    scene, L, renderer, ocean, sliced,
    town: () => ({ ...town, silBoxes: boxes.town, zone: townZone,
      dist: rectDist({ x0: -HX, x1: HX, z0: -HZ, z1: HZ + 110 }) }),
    key: () => ({ ...key, silBoxes: boxes.key, zone: keyZone, dist: rectDist({ ...KEY, z1: KEY.z1 + 90 }) }),
    park: () => timed('registerPark', () => ({
      ...sliced(buildPark(scene, L, renderer, ocean)), zone: parkZoneName,
      dist: (x, z) => Math.min(park(x, z), trestle(x, z)),
    })),
    palisade: () => timed('registerPalisade', () => ({
      ...planModels(() => sliced(buildPalisade(scene, L, renderer))),
      zone: palisadeZoneName, dist: rectDist(PALISADE),
    })),
    tidewell: () => timed('registerTidewell', () => sliced(buildTidewell({ scene, L }))),
    lantern: () => timed('buildLantern', () => ({
      world: buildLantern(scene, L), zone: linkZoneName,
      dist: (x, z) => Math.min(...LINKS.map(link => linkDist(link, x, z))),
    })),
  };
  const entries = [];
  for (const region of REGION) {
    const reg = await region.boot(ctx);
    const d = reg.world;
    const grid = kind => region.nav.includes(kind) ? navGrid(L, kind) : null;
    entries.push({
      region, name: region.bootName, d, group: d.group, grid,
      dist: reg.dist ?? rectDist(d.rect), zone: reg.zone ?? d.zone,
      show: region.cull.show, job: reg.steps, silBoxes: reg.silBoxes ?? d.silBoxes,
      map: { ...region.map, canvas: reg.canvas ?? d.groundCanvas, paint: d.paintMap },
      lighting: d.setLights?.bind(d),
    });
  }
  return entries;
}

// Ordered coverage keeps depth writes against the water. All meshes use the
// headland's existing shader and live horizon uniforms, with one fade per entry.
function silhouettes(horizon, entries) {
  // Palisade's builder adds its terrain hull and supplies the ordered fade
  // material. Switch its uniform per draw so consecutive districts can share it.
  let material;
  for (const e of entries) {
    e.sil = horizon.silhouette(e.silBoxes);
    if (e.d.fadeSil) material = e.d.fadeSil(e.sil).material;
  }
  for (const e of entries) {
    e.fade = e.d.silFade ?? { value: 1 };
    e.sil.material = material;
    e.sil.onBeforeRender = () => {
      material.uniforms.uFade = e.fade;
      material.uniformsNeedUpdate = true;
    };
  }
}

function updateEntry(e, x, z) {
  const { show, hide, start, end } = e.region.cull;
  const distance = e.group.parent ? e.dist(x, z) / VIEW.far : Infinity;
  e.on = distance < (e.on ? hide : show);
  e.group.visible = e.on;
  const t = e.on ? Math.max(0, Math.min(1, (distance - start) / (end - start))) : 1;
  e.fade.value = t * t * (3 - 2 * t);
  // Legacy shore meshes are exclusively the far pass. Like the causeway,
  // use a second handle during overlap, sharing all buffers and the shader.
  // Allocate only on the first approach, after the seeded placement pass.
  if (e.on && t > 0 && e.farOnly && !e.overlap) {
    e.overlap = e.sil.clone();
    e.overlap.onBeforeRender = e.sil.onBeforeRender;
    e.sil.parent.add(e.overlap);
  }
  if (e.overlap) e.overlap.visible = e.on && t > 0;
  e.sil.visible = e.overlap ? !e.on : t > 0;
}

// Keep the simulation's stable handles (including moving bridge leaves, actor
// parents and the HUD map). Only immutable batches belong to the streaming
// layer. Count owners across the scene and detached groups, including proxies.
function owners(game) {
  const counts = new Map();
  const add = resource => {
    if (resource) counts.set(resource, (counts.get(resource) || 0) + 1);
  };
  const visit = o => {
    add(o.geometry);
    for (const m of [].concat(o.material || [])) {
      add(m);
      add(m.map);
    }
  };
  game.scene.traverse(visit);
  for (const e of game.districts.entries) if (!e.group.parent) e.group.traverse(visit);
  return counts;
}

function retire(game, e) {
  const { group } = e, refs = owners(game);
  const last = r => {
    const n = refs.get(r) - 1;
    refs.set(r, n);
    return n === 0;
  };
  const batches = [], maps = [], tiles = [], materials = new Set();
  if (e.name === 'tidewell') {
    // Keep the registered floor and solids. The builder owns only these
    // drawables once the local wildlife has left.
    for (const mesh of group.children) {
      if (mesh.isBatchedMesh || mesh.isInstancedMesh) mesh.dispose();
      if (!mesh.isBatchedMesh) mesh.geometry.dispose();
      if (last(mesh.material)) {
        mesh.material.tidePools?.dispose();
        mesh.material.dispose();
      }
    }
    group.clear();
    e.lighting = null;
  }
  group.traverse(mesh => {
    const g = mesh.geometry, m = mesh.material;
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isBatchedMesh || mesh.isSkinnedMesh ||
        !mesh.layers.isEnabled(0) || !m || Array.isArray(m) || mesh === e.overlap) return;
    // The bridge signals write the colour stream even with the deck hidden.
    const fixed = mesh.userData.shadowStatic === true || mesh.userData.waterfront ||
      (e.name === 'lantern' && mesh.parent === group && !m.isMeshBasicMaterial) ||
      (['park', 'palisade'].includes(e.name) && mesh.parent === group && g.attributes.position.count > 3000);
    if (fixed && refs.get(g) === 1) {
      batches.push({ mesh, batch: archiveBatch(g) });
      for (const tile of mesh.userData.shadowTiles || []) tiles.push(tile);
      mesh.geometry = null;
      mesh.castShadow = false;
      g.dispose();
      if (last(m)) materials.add(m);
    }
    const t = m.map;
    if (t?.isCanvasTexture && t.image?.width >= 512 && refs.get(t) === 1 &&
        t.image !== e.map.canvas && t.image.toBlob) {
      const bytes = new Promise(resolve => t.image.toBlob(resolve));
      maps.push({ texture: t, bytes });
      t.dispose();
      t.image = null;
    }
  });
  for (const tile of tiles) {
    tile.removeFromParent();
    tile.geometry.dispose();
    if (last(tile.material)) materials.add(tile.material);
  }
  game.shadows.stats.tiles -= tiles.length;
  for (const { mesh } of batches) if (mesh.userData.shadowTiles) {
    delete mesh.userData.shadowTiles;
    delete mesh.userData.shadowProxied;
    mesh.castShadow = false;
    shadowStatic(mesh);
  }
  for (const m of materials) m.dispose();
  group.removeFromParent();
  group.visible = e.on = false;
  e.fade.value = 1;
  e.sil.visible = true;
  if (e.overlap) e.overlap.visible = false;
  e.cold = { batches, maps };
  e.farSince = null;
}

function* rebuild(game, e) {
  if (e.name === 'tidewell') {
    const scene = new THREE.Group();
    const steps = buildTidewell({ scene, L: { solids: [] } });
    const world = steps.next().value;
    // The two shore bounds already belong to the original registration.
    const empty = { group: new THREE.Group() };
    world.attach({ renderer: game.renderer, city: empty, parkWorld: empty });
    yield* steps;
    e.group.add(...world.group.children);
    e.lighting = world.setLights;
    e.fade = world.silFade;
  }
  for (const { mesh, batch } of e.cold.batches) mesh.geometry = yield* rebuildBatch(batch);
  for (const { texture, bytes } of e.cold.maps) {
    const blob = yield* waitFor(bytes);
    const image = yield* waitFor(createImageBitmap(blob));
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext('2d').drawImage(image, 0, 0);
    image.close();
    texture.image = canvas;
    texture.needsUpdate = true;
    yield 'texture';
  }
  e.cold = null;
}

// Keep boot completion latched. Reuse the T-039 scheduler, curtain, live
// destination guard and ordered attachment for all subsequent arrivals.
function returns(game) {
  const { districts, renderer, scene } = game;
  const pack = staticPack();
  const order = scene.children.slice();
  const pending = [];
  const runtime = Object.create(game);
  // T-039 requests the initial filtered work list once, then consumes it
  // in place. Give it an empty, refillable list separate from boot jobs.
  runtime.districts = { areas: { filter: () => pending } };
  const queue = progressive(runtime, {
    shadows: game.shadows,
    get lost() { return renderer.getContext().isContextLost(); },
    *warmGroup(root) {
      yield* pack.finish(pack.prepare(root));
      const maps = new Set();
      root.traverse(o => {
        if (o.material?.map) maps.add(o.material.map);
      });
      for (const t of maps) {
        yield 'texture';
        renderer.initTexture(t);
      }
    },
  }, () => {});
  const guard = afterCamera => {
    const held = queue.guard(afterCamera);
    game.arrivalHold = runtime.arrivalHold;
    return held;
  };
  function pump() {
    if (!pending.length) return;
    queue.pump();
    game.worldBuildError = runtime.worldBuildError;
    // Repeated circuits must not accumulate boot diagnostics.
    runtime.worldBuild.order.length = 0;
    if (runtime.worldBuild.trace) runtime.worldBuild.trace.length = 0;
  }
  game.progressive = { guard, pump };
  function enqueue(e) {
    e.steps = rebuild(game, e);
    e.following = order.slice(order.indexOf(e.group) + 1);
    pending.push(e);
    runtime.worldFullyBuilt = false;
  }
  return cam => {
    const p = game.inside || game.focus();
    const view = game.inside?.room?.view;
    const eye = view && !view.sky ? view : cam.position;
    const mission = game.story.active;
    const busy = game.cut.active || game.arrivalHold || mission || game.busy;
    const speed = Math.hypot(game.vehicle?.vx || 0, game.vehicle?.vz || 0);
    for (const e of districts.entries) {
      if (e.steps || e.work) continue;
      const radius = e.show * VIEW.far;
      const distance = Math.min(e.dist(p.x, p.z), e.dist(eye.x, eye.z));
      if (e.cold) {
        if (distance < radius + Math.min(200, 20 + speed * 4) || mission) enqueue(e);
      } else if (busy || e.on || distance <= radius * 2 ||
          (e.name === 'park' && (game.park.camOn || game.park.S.slalom))) {
        e.farSince = null;
      } else {
        e.farSince ??= beatU.t;
        if (beatU.t - e.farSince >= 120) retire(game, e);
      }
    }
    if (pending.length && !guard(true)) pump();
  };
}

export function createDistricts(horizon, entries) {
  let live, stream;
  silhouettes(horizon, entries);
  const byName = Object.fromEntries(entries.map(e => [e.name, e]));
  const { town, key, park, palisade, lantern } = byName;
  for (const e of [town, key, park]) e.farOnly = true;
  const areas = entries.filter(e => e.job);
  const jobs = {};
  for (const e of entries) {
    e.on = e !== palisade;
    // Only the progressive queue should retain unfinished generator frames.
    if (e.job) jobs[e.name] = e.job;
    delete e.job;
  }
  return {
    entries, byName, areas, jobs,
    // Existing debug, HUD and causeway consumers.
    silA: town.sil, silB: key.sil, silC: park.sil, silD: palisade.sil, extra: [lantern],
    get showA() { return town.on; }, get showB() { return key.on; },
    get showC() { return park.on; }, get showD() { return palisade.on; },
    attach(game) {
      live = game;
      for (const e of entries) e.d.attach?.(game);
      lantern.overlap = lantern.group.children.find(o => o.geometry === lantern.sil.geometry);
      lantern.overlap.material = lantern.sil.material;
      lantern.overlap.onBeforeRender = lantern.sil.onBeforeRender;
      lantern.overlap.visible = false;
    },
    paintMap(base) {
      for (const e of entries) if (e.map.paint) {
        const ctx = base.canvas.getContext('2d');
        ctx.save();
        ctx.translate(base.OX, base.OZ);
        e.map.paint(ctx, e.region);
        ctx.restore();
      }
    },
    setLights(n, l, g) {
      for (const e of entries) e.lighting?.(n, l, g);
    },
    update(cam) {
      for (const e of entries) updateEntry(e, cam.position.x, cam.position.z);
      if (live?.worldFullyBuilt && live.started && cam === live.camera &&
          typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined') {
        stream ??= returns(live);
        stream(cam);
      }
    },
  };
}
