// Culling by district: the old town and Solano Key each keep their detailed meshes in one group. When the
// camera is far from a district its group is hidden and a silhouette (a few dozen hazed boxes with night
// windows, one draw call, see world/horizon.js) stands in for it, so either district costs the same handful
// of draw calls from the other side of the bay.
import { HX, HZ, KEY } from './layout.js';
import { PARK, BRIDGE } from './park.js';
import { PALISADE } from './palisade.js';
import { VIEW } from '../core/util.js';

const rectDist = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

// park (world/parkWorld.js): Sawgrass Key; palisade (world/palisadeWorld.js): Palisade Heights
// more: further districts as { group, silBoxes, dist(x, z), show, hide } (detailed within `show` m, silhouette past
// `hide`; world/lanternCauseway.js measures its distance to the causeway's centreline)
export function createDistricts(horizon, L, cityGroup, keyGroup, park = null, palisade = null, more = []) {
  // the old town: a sand slab and its buildings; the key: its slab, buildings, the stadium, the cranes
  const A = [[-HX, HX, -HZ, HZ, 0.6, '#d9c7a8', 0]];
  for (const b of L.buildings) A.push([b.x0, b.x1, b.z0, b.z1, b.h + 1.4, b.color]);
  const K = L.key, B = [[KEY.x0, KEY.x1, KEY.z0, KEY.z1, 0.6, '#cdbfc4', 0]];
  for (const b of K.buildings) B.push([b.x0, b.x1, b.z0, b.z1, b.roofY, b.color]);
  const st = K.stadium;
  B.push([st.x0, st.x1, st.z0, st.z0 + 13, 15, '#e9d8c4', 0], [st.x0, st.x1, st.z1 - 13, st.z1, 15, '#e9d8c4', 0], [st.x0, st.x0 + 13, st.z0, st.z1, 13, '#e9d8c4', 0], [st.x1 - 13, st.x1, st.z0, st.z1, 13, '#e9d8c4', 0]);
  for (const c of K.docks.cranes) B.push([c.x - 1, c.x + 1, c.z - 26, c.z + 18, 28, '#ffb000', 0]);
  for (const h of K.houses) B.push([h.x - 5, h.x + 5, h.z - 4.5, h.z + 4.5, 5, h.color, 0]);
  const silA = horizon.silhouette(A), silB = horizon.silhouette(B), silC = park ? horizon.silhouette(park.silBoxes) : null, silD = palisade ? palisade.fadeSil(horizon.silhouette(palisade.silBoxes)) : null;
  let showA = true, showB = true, showC = true, showD = false;
  const extra = more.map((d) => ({ d, sil: horizon.silhouette(d.silBoxes), on: true }));
  // One set of bounds for boot priority, arrival and culling. The trestle belongs
  // to Sawgrass even where it meets the far shore.
  const areas = [
    { name: 'town', group: cityGroup, show: 380, dist: (x, z) => rectDist(x, z, -HX, HX, -HZ, HZ + 110) },
    { name: 'key', group: keyGroup, show: 380, dist: (x, z) => rectDist(x, z, KEY.x0, KEY.x1, KEY.z0, KEY.z1 + 90) },
    { name: 'park', group: park?.group, show: 300, dist: (x, z) => Math.min(rectDist(x, z, PARK.x0, PARK.x1, PARK.z0, PARK.z1),
      rectDist(x, z, BRIDGE.x - 6, BRIDGE.x + 6, BRIDGE.z0, BRIDGE.z1)) },
    { name: 'palisade', group: palisade?.group, show: 355, dist: (x, z) => rectDist(x, z, PALISADE.x0, PALISADE.x1, PALISADE.z0, PALISADE.z1) },
  ];
  const api = {
    areas,
    silA, silB,
    silC, silD, extra, get showA() { return showA; }, get showB() { return showB; }, get showC() { return showC; }, get showD() { return showD; },
    update(cam) {
      const p = cam.position;
      const dA = areas[0].dist(p.x, p.z), dB = areas[1].dist(p.x, p.z);
      // a little hysteresis so nothing flickers at the threshold
      const show = 380 * VIEW.far, hide = 420 * VIEW.far;
      showA = !!cityGroup.parent && dA < (showA ? hide : show);
      showB = !!keyGroup.parent && dB < (showB ? hide : show);
      cityGroup.visible = showA; silA.visible = !showA;
      keyGroup.visible = showB; silB.visible = !showB;
      if (park) {
        const dC = areas[2].dist(p.x, p.z);
        // The trestle already has a silhouette. At 380 m the whole marsh draws from the east shore.
        showC = !!park.group.parent && dC < (showC ? 330 : 300) * VIEW.far;
        park.group.visible = showC; silC.visible = !showC;
      }
      if (palisade) {
        // (palisadeWorld.lod: drawn out to 360 m, the silhouette dissolving in over 290..350 m instead of a swap)
        showD = palisade.lod(palisade.group.parent ? areas[3].dist(p.x, p.z) / VIEW.far : Infinity, silD);
      }
      for (const e of extra) {
        const d = e.d.dist(p.x, p.z);
        e.on = d < (e.on ? e.d.hide : e.d.show) * VIEW.far;
        e.d.group.visible = e.on; e.sil.visible = !e.on;
      }
    },
  };
  return api;
}
