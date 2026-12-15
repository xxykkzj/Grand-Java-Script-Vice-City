// A2 waterfront accents: selected wall bays and harbour furniture, merged into their owning district.
// Keep the long plain runs between them: dressing every metre would spend the triangle budget at sea.
import * as M from './waterfrontModels.js';
import { HX, KEY, CAUSEWAY, footBox } from './layout.js';
import { CHANNEL_X0, CHANNEL_X1 } from './causewaySpan.js';

const PI = Math.PI, SPEC = M.WATERFRONT_SPEC;
export const WATERFRONT_RUNS = {
  old: [
    { alongX: false, fixed: -HX + 0.2, a0: 16, a1: 32, yaw: -PI / 2 },
    { alongX: false, fixed: HX - 0.2, a0: 16, a1: 32, yaw: PI / 2 },
  ],
  key: [
    { alongX: false, fixed: KEY.x1 + 0.2, a0: 76, a1: 92, yaw: PI / 2 },
    { alongX: true, fixed: KEY.z1 + 0.2, a0: -860, a1: -852, yaw: 0 },
    { alongX: true, fixed: KEY.z1 + 0.2, a0: -1028, a1: -1020, yaw: 0 },
  ],
};

// Clip the old wall, coping AND rails, so the new masonry never sits on top of coplanar old faces.
export function waterfrontCuts(district, alongX, fixed, a0, a1) {
  return (WATERFRONT_RUNS[district] || []).filter(r => r.alongX === alongX && Math.abs(r.fixed - fixed) < 0.01
    && r.a0 >= a0 && r.a1 <= a1);
}
export function outsideBays(a0, a1, cuts) {
  const parts = [];
  let at = a0;
  for (const r of [...cuts].sort((a, b) => a.a0 - b.a0)) {
    if (r.a0 > at) parts.push([at, r.a0]);
    at = Math.max(at, r.a1);
  }
  if (at < a1) parts.push([at, a1]);
  return parts;
}

const vertexCount = batch => batch.reduce((n, g) => n + g.attributes.position.count, 0);
export function tagWaterfront(mesh, district, batch) {
  // Ranges below refer to vertices in these existing merged meshes, not to separate debug-only objects.
  mesh.userData.waterfront = { district, batch };
  return mesh;
}

export function waterfrontBuilder(L, district, S, N, wrap = g => g) {
  L.waterfront ||= {};
  const stats = L.waterfront[district] = { pieces: [], solidTris: 0, glowTris: 0, extraMeshes: 0 };
  function add(model, x, y, z, yaw = 0, seed = 0, collider = false) {
    const g = M[model](seed).rotateY(yaw).translate(x, y, z);
    g.computeBoundingBox();
    const b = g.boundingBox;
    const bounds = [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z];
    const piece = { model, x, y, z, yaw, seed, bounds, solid: [vertexCount(S), g.attributes.position.count] };
    stats.solidTris += g.attributes.position.count / 3;
    S.push(wrap(g));
    const glow = M[model + 'Glow'];
    if (glow) {
      const ng = glow(seed).rotateY(yaw).translate(x, y, z);
      piece.glow = [vertexCount(N), ng.attributes.position.count];
      stats.glowTris += ng.attributes.position.count / 3;
      N.push(ng);
    }
    // Causeway rails replace rails on the existing parapet, outside its driveable inset.
    if (district !== 'causeway' || model !== 'waterfrontRailing') footBox('waterfront: ' + model, b.min.x, b.max.x, b.min.z, b.max.z);
    if (collider) {
      const col = L.props.box((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2,
        b.max.x - b.min.x, b.max.z - b.min.z, b.max.y, 0, b.min.y);
      col.tag = 'waterfront';
      piece.collider = true;
    }
    if (model === 'waterfrontBench') {
      for (const offset of SPEC.waterfrontBench.seatOffsetsX) {
        L.props.seat(x + Math.cos(yaw) * offset, z - Math.sin(yaw) * offset, yaw, SPEC.waterfrontBench.seatY, 'bench');
      }
    }
    stats.pieces.push(piece);
  }
  function wall(r) {
    for (let a = r.a0 + SPEC.seawall.moduleLength / 2, i = 0; a < r.a1; a += SPEC.seawall.moduleLength, i++) {
      add('seawallStraight', r.alongX ? a : r.fixed, SPEC.seawall.worldY, r.alongX ? r.fixed : a, r.yaw, i % 2);
    }
    for (let a = r.a0 + SPEC.railing.moduleLength / 2; a < r.a1; a += SPEC.railing.moduleLength) {
      add('waterfrontRailing', r.alongX ? a : r.fixed, SPEC.seawall.worldY + SPEC.seawall.copingTopY,
        r.alongX ? r.fixed : a, r.yaw, 0);
    }
  }
  return { add, wall, stats };
}

export function addWaterfrontFurniture(w, district) {
  const put = (model, x, z, yaw = 0, seed = 0) => w.add(model, x, 0, z, yaw, seed, true);
  if (district === 'old') {
    for (const s of [-1, 1]) {
      put('waterfrontBench', s * 296, 24, s * PI / 2, s < 0 ? 0 : 2);
      put('lifebuoyStand', s * 296, 34, -s * PI / 2);
      put('warningSign', s * 296, 14, -s * PI / 2, 0);
    }
  } else if (district === 'key') {
    put('waterfrontBench', -484, 82, PI / 2, 2);
    put('lifebuoyStand', -484, 94, -PI / 2);
    put('warningSign', -484, 74, -PI / 2, 1);
    // On the quay, away from the cranes, office doors, pier, rentals and trestle mouth.
    for (const x of [-857, -1025]) {
      put('harbourBollard', x, 148.4, 0, 0);
      put('mooringCleat', x + 3, 148.4, 0, 0);
    }
    put('lifebuoyStand', -861.5, 146, PI);
    put('warningSign', -1019, 146, PI, 1);
    put('harbourBeacon', -483, 146, 0, 0);
    w.add('tideGauge', -1024, SPEC.tideGauge.worldY, 151.15);
  }
}

export function addChannelMarkers(w) {
  // Outside BOTH channel boundaries, leaving its full original width available to boats and swimmers.
  w.add('channelBuoy', CHANNEL_X0 - 3, SPEC.channelBuoy.worldY, CAUSEWAY.z1 + 21, 0, 0);
  w.add('channelBuoy', CHANNEL_X1 + 3, SPEC.channelBuoy.worldY, CAUSEWAY.z1 + 21, 0, 1);
}
