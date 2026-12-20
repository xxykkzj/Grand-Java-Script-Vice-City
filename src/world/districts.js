// Bind the address registry to one game. Only the registration pass needs builders.
// Culling, arrival and build priority all read the same distance function.
import { HX, HZ, KEY, zoneName, onIsland, onCauseway, PIER } from './layout.js';
import { onAPier } from './pier.js';
import { keyZone } from './key.js';
import { PARK, BRIDGE, parkZoneName } from './park.js';
import { PALISADE, palisadeZoneName } from './palisade.js';
import { LINKS, linkDist, linkZoneName } from './links.js';
import { VIEW } from '../core/util.js';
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

export function createDistricts(horizon, entries) {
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
    },
  };
}
