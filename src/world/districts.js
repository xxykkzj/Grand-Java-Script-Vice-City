// Bind the address registry to one game. Keep simulation registration across visits.
// Culling, arrival and build priority all read the same distance function.
import { HX, HZ, KEY, zoneName, onIsland, onCauseway, PIER } from './layout.js';
import { onAPier } from './pier.js';
import { keyZone } from './key.js';
import { PARK, BRIDGE, parkZoneName } from './park.js';
import { PALISADE, palisadeZoneName } from './palisade.js';
import { LINKS, linkDist, linkZoneName } from './links.js';
import { VIEW, beatU } from '../core/util.js';
import { progressive } from '../app/progressive.js';
import { archiveBatch, rebuildBatch, waitFor, staticPack } from './staticPack.js';
import { quality } from '../core/quality.js';
import { bindHalcyonBatches } from './halcyonWorld.js';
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

// Native images keep a reloadable PNG for context recovery. The browser can
// discard decoded pixels, unlike the backing store of a painted canvas.
const mapSources = new WeakMap();
async function loadMap(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(Error('District map load failed'));
      image.src = url;
    });
    image.onload = image.onerror = null;
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Only the write-once diffuse maps are present at registration. Lamp maps
// live in uniforms, and the HUD still needs its own source (also Palisade's
// ground). Finish one PNG before starting another, including shared atlases.
async function archiveMaps(entry) {
  const maps = new Set();
  entry.group.traverse(o => {
    const t = o.material?.map;
    if (t?.isCanvasTexture && t.image?.width >= 512 && t.image !== entry.map.canvas && t.image.toBlob) {
      maps.add(t);
      if (entry.name === 'key' && o.geometry.type === 'PlaneGeometry') entry.paving = t;
    }
  });
  for (const t of maps) {
    const canvas = t.image;
    try {
      const blob = await new Promise(resolve => canvas.toBlob(resolve));
      if (!blob) continue;
      t.image = await loadMap(blob);
      mapSources.set(t, t.image);
      canvas.width = 0;
    } catch {
      // Keep the original usable on browsers that cannot load local PNGs.
    }
  }
}

// The Key's paving survey samples the live ground through a 2D context.
function readablePaving(e) {
  const t = e.paving;
  if (!mapSources.has(t)) return;
  const canvas = document.createElement('canvas');
  canvas.width = t.image.width;
  canvas.height = t.image.height;
  canvas.getContext('2d', { willReadFrequently: true }).drawImage(t.image, 0, 0);
  t.image = canvas;
}

export async function registerDistricts({ scene, L, renderer, ocean, town, key }) {
  const boxes = urbanBoxes(L);
  const park = rectDist(PARK);
  const trestle = rectDist({ x0: BRIDGE.x - 6, x1: BRIDGE.x + 6, z0: BRIDGE.z0, z1: BRIDGE.z1 });
  function sliced(steps) {
    const world = steps.next().value;
    // Park vegetation subscribes during a later slice, after registration.
    function* detail() {
      const next = () => steps.next();
      for (;;) {
        const step = quality.scoped(world.group, next);
        if (step.done) return step.value;
        yield step.value;
      }
    }
    return { world, steps: detail() };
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
    tidewell: () => timed('registerTidewell', () => sliced(buildTidewell({
      scene, L, multiDraw: renderer.extensions.has('WEBGL_multi_draw'),
    }))),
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
    await archiveMaps(entries.at(-1));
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
    e.sil = horizon.silhouette(e.silBoxes, e.d.silTerrain?.());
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
  if (e.fitShadows && e.group.parent && quality.high) {
    e.fitShadows();
    e.fitShadows = null;
  }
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
  for (const e of game.districts.entries) if (!e.group.parent) {
    e.group.traverse(visit);
    for (const child of e.cold?.children || []) child.traverse(visit);
  }
  return counts;
}

// Only immutable mesh slots enter this queue. Keep one compressed source
// per slot so later retirements can dispose immediately, even when several
// districts leave together. Never cache the geometry or decoded arrays.
function batchQueue() {
  const sources = new WeakMap();
  let tail = Promise.resolve();
  return (mesh, geometry) => {
    const saved = sources.get(mesh);
    if (saved) {
      geometry.dispose();
      return saved;
    }
    const source = {};
    source.ready = tail.then(() => {
      try {
        source.batch = archiveBatch(geometry);
        return source.batch.bytes;
      } finally {
        geometry.dispose();
      }
    });
    // Let other districts proceed on failure. The affected arrival still
    // receives the rejection through ready or the batch's own bytes promise.
    tail = source.ready.then(() => {}, () => {});
    sources.set(mesh, source);
    return source;
  };
}

function retire(game, e, archive) {
  const { group } = e;
  // Before the first High pass the original bridge callback still has these
  // mesh handles queued. Never join the same set of tile indices twice.
  e.refit ||= group.children.some(o => o.userData.waterfront && o.userData.shadowTiles);
  game.shadows.unregister(group);
  quality.unregister(group);
  e.fitShadows = null;
  const refs = owners(game);
  const last = r => {
    const n = refs.get(r) - 1;
    refs.set(r, n);
    return n === 0;
  };
  const batches = [], maps = [], materials = new Set();
  group.traverse(mesh => {
    const g = mesh.geometry, m = mesh.material;
    // Replaying Tidewell's builder permanently registers another wet material
    // with the environment light. Both draw paths have immutable vertices.
    // Keep the batch ranges / quay transforms and reuse the original uniforms.
    const tide = m?.tidePools;
    if (!mesh.isMesh || (!tide && (mesh.isInstancedMesh || mesh.isBatchedMesh)) || mesh.isSkinnedMesh ||
        !mesh.layers.isEnabled(0) || !m || Array.isArray(m) || mesh === e.overlap) return;
    // The bridge signals write the colour stream even with the deck hidden.
    const fixed = tide || mesh.userData.shadowStatic === true || mesh.userData.waterfront ||
      (e.name === 'lantern' && mesh.parent === group && !m.isMeshBasicMaterial) ||
      (['park', 'palisade'].includes(e.name) && mesh.parent === group && g.attributes.position.count > 3000);
    if (fixed && refs.get(g) === 1) {
      batches.push({ mesh, source: archive(mesh, g) });
      // The landing's render callbacks close over the original geometry.
      if (mesh.userData.waterfront?.district === 'old') {
        delete mesh.onBeforeRender;
        delete mesh.onAfterRender;
      }
      mesh.geometry = null;
      mesh.castShadow = false;
      if (last(m)) materials.add(m);
    }
    const t = m.map;
    if (mapSources.has(t) && refs.get(t) === 1) {
      maps.push(t);
      t.dispose();
      if (t === e.paving) t.image.width = 0;
      t.image = null;
    }
  });
  for (const m of materials) {
    m.tidePools?.dispose();
    m.dispose();
  }
  group.removeFromParent();
  group.visible = e.on = false;
  e.fade.value = 1;
  e.sil.visible = true;
  if (e.overlap) e.overlap.visible = false;
  // Game systems retain the registration group. Leave that handle empty,
  // then reconnect its actors and mesh slots in the original sibling order.
  e.cold = { batches, maps, children: group.children.slice() };
  group.clear();
  e.farSince = null;
}

function* rebuild(game, e) {
  for (const { mesh, source } of e.cold.batches) {
    if (!source.batch) yield* waitFor(source.ready);
    mesh.geometry = yield* rebuildBatch(source.batch);
    if (mesh.material.tidePools) mesh.material.tidePools.needsUpdate = true;
  }
  for (const texture of e.cold.maps) {
    texture.image = mapSources.get(texture);
    if (texture === e.paving) readablePaving(e);
    texture.needsUpdate = true;
    yield 'texture';
  }
  const { group, cold } = e;
  for (const child of cold.children) group.add(child);
  e.cold = null;
  quality.rebind(group);
  game.shadows.rebind(group);
  if (e.name === 'town' || e.refit) {
    const fit = bindHalcyonBatches(group, game.L.halcyon.coastStart);
    if (e.refit) e.fitShadows = fit;
  }
}

// Keep boot completion latched. Reuse the T-039 scheduler, curtain, live
// destination guard and ordered attachment for all subsequent arrivals.
function returns(game) {
  const { districts, renderer, scene } = game;
  const archive = batchQueue();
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
    // While the curtain already holds input there is no simulation or draw.
    // Spend up to 6 ms on that destination, but give the event loop back as
    // soon as a stream needs more bytes. Background work keeps its usual slice.
    const deadline = performance.now() + 6;
    do {
      queue.pump();
    } while (runtime.arrivalHold && pending[0]?.name === runtime.arrivalHold &&
        pending[0].buildPhase !== 'decode' && !runtime.worldBuildError &&
        !renderer.getContext().isContextLost() && performance.now() < deadline);
    game.worldBuildError = runtime.worldBuildError;
    // Repeated circuits must not accumulate boot diagnostics.
    for (const name of runtime.worldBuild.order) {
      const id = 'neon:boot:detail/' + name;
      const [first] = performance.getEntriesByName(id, 'measure');
      performance.clearMarks(id + ':start');
      performance.clearMarks(id + ':end');
      performance.clearMeasures(id);
      if (first) performance.measure(id, { start: first.startTime, duration: first.duration });
    }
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
        if (beatU.t - e.farSince >= 120) retire(game, e, archive);
      }
    }
    if (pending.length && !guard(true)) pump();
  };
}

function* buildDetail(e, steps) {
  if (e.empty) {
    for (const a of e.empty) a.array = new Float32Array(a.count * a.itemSize);
    delete e.empty;
  }
  yield* steps;
  if (e.paving) readablePaving(e);
}

// Only these unfilled mergeSteps destinations are written wholly through
// the attribute handles. Terrain generators also capture their original
// typed arrays, so changing those handles would lose the terrain.
function stageDetail(e) {
  for (const mesh of e.group.children) {
    const { waterfront, shadowStatic } = mesh.userData;
    const urban = waterfront?.district === 'old' || waterfront?.district === 'key';
    const body = (e.name === 'park' || e.name === 'palisade') && shadowStatic === true && !mesh.isInstancedMesh;
    if (!urban && !body) continue;
    for (const a of Object.values(mesh.geometry.attributes)) {
      if (!(a.array instanceof Float32Array)) continue;
      (e.empty ??= []).push(a);
      a.array = null;
    }
  }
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
    if (e.job) jobs[e.name] = buildDetail(e, e.job);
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
      for (const e of areas) if (e.steps) stageDetail(e);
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
