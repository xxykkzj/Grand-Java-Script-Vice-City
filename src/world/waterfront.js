// A2 waterfront accents: selected wall bays and harbour furniture, merged into their owning district.
// Keep the long plain runs between them: dressing every metre would spend the triangle budget at sea.
import * as THREE from 'three';
import * as M from './waterfrontModels.js';
import { box, cyl, tint, clamp } from '../core/util.js';
import { HX, KEY, CAUSEWAY, MPIER, footBox } from './layout.js';
import { BRIDGE } from './park.js';
import { bedAt, RIPRAP } from './sea.js';
import { waveAt } from './waves.js';
import { HALCYON } from './halcyon.js';

const PI = Math.PI, SPEC = M.WATERFRONT_SPEC;

// Continuous submerged rubble behind the irregular stones, sloping out at the toe.
export function rockFooting(alongX, fixed, side, lo, hi) {
  const len = hi - lo, mid = (lo + hi) / 2;
  const g = alongX ? box(len, 1.6, 0.55, mid, -1.5, fixed + side * 0.47, '#736962')
    : box(0.55, 1.6, len, fixed + side * 0.47, -1.5, mid, '#736962');
  const p = g.attributes.position, axis = alongX ? 2 : 0;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < -1.5) p.setComponent(i, axis, p.getComponent(i, axis) + side * 0.35);
  }
  g.computeVertexNormals();
  return g;
}

// Stretch the buried facets down to the local bed without lifting the crowns.
// The groynes in particular cross the sloping beach rather than a flat shelf.
export function bedRock(g, x, y, z, color) {
  g.translate(x, y, z);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < y - 0.001) p.setY(i, Math.min(p.getY(i), bedAt(p.getX(i), p.getZ(i)) - 0.12));
  }
  g.computeVertexNormals();
  return tint(g, color);
}

// Keep the whole stone inside the solid lip, including the ends at openings.
// A long axis along the wall lets neighbours overlap even on the thinner apron.
export function wallRock(g, alongX, fixed, side, a, lo, hi, y, color, offset, small = false) {
  g.computeBoundingBox();
  const b = g.boundingBox.max, length = small ? 1.1 : 1.5 + 0.32 * b.y;
  const depth = (small ? 0.34 : 0.62) - offset;
  const sx = (alongX ? length : depth) / b.x, sz = (alongX ? depth : length) / b.z;
  g.scale(sx, 1, sz);
  const cross = fixed + side * (RIPRAP - 0.13 - depth - offset * 0.6);
  a = clamp(a, lo + length, hi - length);
  return bedRock(g, alongX ? a : cross, y, alongX ? cross : a, color);
}

const [west, east] = HALCYON.banks;
const E = KEY.x1 + 0.2, W = KEY.x0 - 0.2, SOUTH = KEY.z1 + 0.2;
export const KEY_WALLS = [
  // Keep the original sampling lengths. As at the trestle, the gap consumes its rock draws.
  [false, E, KEY.z0, CAUSEWAY.z0 - 0.3, [west.cut.a0, CAUSEWAY.z0 - 0.3]],
  [false, E, CAUSEWAY.z1 + 0.3, KEY.z1, [CAUSEWAY.z1 + 0.3, west.cut.a1]],
  [false, W, KEY.z0, KEY.z1], [true, KEY.z0 - 0.2, KEY.x0, KEY.x1],
  [true, SOUTH, KEY.x0, MPIER.x0 - 0.2, [BRIDGE.x - BRIDGE.w / 2 - 0.3, BRIDGE.x + BRIDGE.w / 2 + 0.3]],
  [true, SOUTH, MPIER.x1 + 0.2, KEY.x1],
];

export function addKeyEdging(push, glows, lamps, r, pieces, alongX, fixed, a0, a1, gap, props) {
  const side = alongX ? Math.sign(fixed) : fixed === E ? 1 : -1;
  for (const [lo, hi] of gap ? [[a0, gap[0]], [gap[1], a1]] : [[a0, a1]]) {
    if (hi > lo) push(rockFooting(alongX, fixed, side, lo, hi));
  }
  // Centre the lamps in each uncut length so none straddles a bay or a bridge.
  for (const [lo, hi] of pieces) {
    const step = (hi - lo) / Math.ceil((hi - lo) / 40);
    for (let a = lo + step / 2; a < hi; a += step) {
      const x = alongX ? a : fixed - side * 0.2, z = alongX ? fixed - side * 0.2 : a;
      const base = 0.85, radius = 0.1, height = 4.2, top = base + height;
      push(cyl(0.07, radius, height, 6, x, base + height / 2, z, '#3b3350'));
      push(box(0.45, 0.16, 0.45, x, top + 0.05, z, '#fff2c8'));
      glows.push([x, top - 0.1, z, '#ffcf8a', 5.5, 0]);
      lamps.push({ x, z });
      if (props) Object.assign(props.circle(x, z, radius, top, base), { noStand: true, noTraverse: true, shorePost: true });
    }
  }
  for (let a = a0; a < a1; a += 3) {
    // Preserve all six district RNG draws, even in the trestle gap. Reuse
    // those samples for the smaller, staggered outer stones.
    const s = 0.9 + r() * 0.8, o = r(), u = r(), v = r(), jitter = r(), c = Math.floor(r() * 3);
    if (gap && a > gap[0] - 1.6 && a < gap[1] + 0.6) continue;
    const lo = gap && a > gap[1] ? gap[1] : a0, hi = gap && a < gap[0] ? gap[0] : a1;
    const g = new THREE.IcosahedronGeometry(s, 0).scale(1 + u * 0.5, 0.55, 1 + v * 0.5).rotateY(v * PI);
    push(wallRock(g, alongX, fixed, side, a + jitter, lo, hi, -0.4,
      ['#9a8f86', '#b0a497', '#857a72'][c], o * 0.17));
    const foot = new THREE.OctahedronGeometry(0.9).scale(1, 0.45 + u * 0.25, 1).rotateY(o * PI);
    push(wallRock(foot, alongX, fixed, side, a + 1.8 + v, lo, hi, -0.64, '#796e66', jitter * 0.1, true));
  }
}
export const WATERFRONT_RUNS = {
  old: [
    east.bay,
    { alongX: false, fixed: HX - 0.2, a0: 16, a1: 32, yaw: PI / 2 },
  ],
  key: [
    west.bay,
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

export function addWaterfrontFurniture(w, district, glows) {
  const put = (model, x, z, yaw = 0, seed = 0) => w.add(model, x, 0, z, yaw, seed, true);
  if (district === 'old') {
    // Keep the middle of each promenade and the dead-end chevrons clear.
    for (const [x, seed] of [[-234, 1], [-78, 2], [65, 0], [223, 2]]) put('lifebuoyStand', x, -147.6, 0, seed);
    put('warningSign', -150, -147.6, 0, 3);
    put('warningSign', 146, -147.6, 0, 0);
    for (const s of [-1, 1]) {
      put('lifebuoyStand', s * 297.5, s < 0 ? -118 : -107, -s * PI / 2, s < 0 ? 1 : 2);
      put('warningSign', s * 297.5, s < 0 ? -36 : -44, -s * PI / 2, s < 0 ? 2 : 3);
      if (s < 0) {
        for (const { model, x, z, yaw, seed } of east.furniture) put(model, x, z, yaw, seed);
        continue;
      }
      put('waterfrontBench', 296, 24, PI / 2, 2);
      put('lifebuoyStand', s * 296, 34, -s * PI / 2);
      put('warningSign', s * 296, 14, -s * PI / 2, 0);
    }
  } else if (district === 'key') {
    for (const [x, seed] of [[-1018, 0], [-866, 2], [-710, 1], [-556, 2]]) put('lifebuoyStand', x, -147, 0, seed);
    put('warningSign', -948, -147, 0, 3);
    put('warningSign', -638, -147, 0, 0);
    put('lifebuoyStand', -1077, -91, PI / 2, 1);
    put('warningSign', -1077, -14, PI / 2, 0);
    put('lifebuoyStand', -1077, 68, PI / 2, 2);
    put('lifebuoyStand', -483, -116, -PI / 2, 2);
    put('warningSign', -483, -69, -PI / 2, 3);
    put('lifebuoyStand', -483, 12, -PI / 2, 1);
    put('lifebuoyStand', -706, 147, PI, 2);
    put('warningSign', -629, 147, PI, 1);
    put('lifebuoyStand', -554, 147, PI, 1);
    for (const { model, x, z, yaw, seed } of west.furniture) put(model, x, z, yaw, seed);
    // On the quay, away from the cranes, office doors, pier, rentals and trestle mouth.
    for (const [x, seed] of [[-857, 0], [-1025, 1]]) {
      put('harbourBollard', x, 148.4, 0, seed);
      put('mooringCleat', x + 3, 148.4, 0, seed);
    }
    put('lifebuoyStand', -861.5, 146, PI);
    put('warningSign', -1019, 146, PI, 1);
    put('harbourBeacon', -483, 146, 0, 0);
    glows.push([-483, SPEC.harbourBeacon.beaconCenter[1], 146, '#3dff8b', 6, 0.12, 340]);
    w.add('tideGauge', -1024, SPEC.tideGauge.worldY, 151.15);
  }
}

export function addChannelMarkers(w, glows) {
  // Outside BOTH channel boundaries, leaving its full original width available to boats and swimmers.
  for (const { x, z, seed } of HALCYON.markers) {
    const y = SPEC.channelBuoy.worldY;
    w.add('channelBuoy', x, y, z, 0, seed);
    w.stats.pieces.at(-1).halo = glows.length;
    glows.push([x, y + 2.85, z, seed ? '#ff384c' : '#3dff8b', 4.5, 0.12, 215]);
  }
}

// Only upload the buoy slices of the existing span buffers. Absolute heights
// avoid accumulating rounding error when the game runs for hours.
export function bindChannelMarkers(scene, stats) {
  const span = scene.getObjectByName('Halcyon Causeway');
  const positions = batch => span.children.find(o => o.userData.waterfront?.batch === batch).geometry.attributes.position;
  const solid = positions('solid'), glow = positions('glow');
  const halos = span.children.find(o => o.isPoints && o.geometry.attributes.aSize).geometry.attributes.position;
  function slice(attr, [start, count]) {
    const rest = Float32Array.from({ length: count }, (_, i) => attr.getY(start + i));
    return dy => {
      for (let i = 0; i < count; i++) attr.setY(start + i, rest[i] + dy);
      attr.addUpdateRange(start * 3, count * 3);
    };
  }
  const markers = stats.pieces.filter(p => p.model === 'channelBuoy').map(p => ({
    x: p.x, z: p.z, body: slice(solid, p.solid), lens: slice(glow, p.glow), halo: slice(halos, [p.halo, 1]),
  }));
  const attrs = [solid, glow, halos];
  return t => {
    // A culled mesh may have missed an upload. Replace its pending ranges.
    for (const attr of attrs) attr.clearUpdateRanges();
    for (const m of markers) {
      const dy = waveAt(m.x, m.z, t);
      m.body(dy); m.lens(dy); m.halo(dy);
    }
    for (const attr of attrs) attr.needsUpdate = true;
  };
}
