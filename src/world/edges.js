// The old town's seawall, A2 waterfront accents, riprap and dead ends merge into the town. The two approaches, arched span
// and gateway have their own batches so the causeway survives either shore switching to a silhouette.
import * as THREE from 'three';
import { box, cyl, rng, PI } from '../core/util.js';
import { HX, HZ, SIDE_X, ROADS, CAUSEWAY, EDGE_SIGNS, footprint } from './layout.js';
import { HALCYON } from './halcyon.js';
import { addHalcyonBank } from './halcyonWorld.js';
import { spanGeometry } from './causewaySpan.js';
import { waterfrontBuilder, waterfrontCuts, outsideBays, addWaterfrontFurniture, addChannelMarkers,
  wallRock, bedRock, rockFooting } from './waterfront.js';

const WALL_C = '#e9d8c4', COPING = '#27c9bf', RAIL = '#fbf7f0', INK = '#1d1630', ASPH = '#3b3548';
const ROCK = ['#9a8f86', '#b0a497', '#857a72', '#a89a88'];

// a sign board on two legs; with `hang` (the underside of a beam, y) it hangs from it on two short rods
// instead, so nothing stands on the road under it
function sign(S, glows, signs, name, x, y, z, yaw, w, color, hang = 0) {
  const h = w / 4, s = Math.sin(yaw), c = Math.cos(yaw);
  signs.push({ name, color, x: x + s * 0.13, y, z: z + c * 0.13, yaw, w, h });
  S.push(box(w + 0.4, h + 0.3, 0.2, x, y, z, INK, 0, yaw));
  for (const o of [-w * 0.38, w * 0.38]) {
    const lx = x + c * o - s * 0.15, lz = z - s * o - c * 0.15;
    if (hang) { const top = y + h / 2 + 0.15; S.push(box(0.12, hang - top, 0.12, lx, (hang + top) / 2, lz, '#3b3350')); }
    else { S.push(box(0.2, y, 0.2, lx, y / 2, lz, '#3b3350')); footprint('sign leg: ' + name, lx, lz, 0.1); }
  }
  glows.push([x + s * 0.8, y, z + c * 0.8, color, w * 1.1, 0.1]);
}

export function addEdges(S, glows, signs, L, N) {
  const r = rng(1312);
  const waterfront = waterfrontBuilder(L, 'old', S, N);
  const C = CAUSEWAY, east = HALCYON.banks[1];

  // ---- seawall: a run of wall along x (alongX) or along z, centred on the island edge line
  const T = 1.2, TOP = 0.85;
  function wall(alongX, fixed, start, end, a0 = start, a1 = end) {
    const cuts = waterfrontCuts('old', alongX, fixed, a0, a1);
    for (const [p0, p1] of outsideBays(a0, a1, cuts)) {
      const len = p1 - p0, mid = (p0 + p1) / 2;
      const at = (y, h, d, hex, pad0 = 0, pad1 = 0) => {
        const length = len + pad0 + pad1, centre = mid + (pad1 - pad0) / 2;
        return alongX ? box(length, h, d, centre, y, fixed, hex) : box(d, h, length, fixed, y, centre, hex);
      };
      S.push(at((TOP - 3) / 2, TOP + 3, T, WALL_C), at(TOP + 0.07, 0.14, T + 0.25, COPING, p0 === start ? 0.1 : 0, p1 === end ? 0.1 : 0));
      S.push(at(TOP + 0.55, 0.06, 0.07, RAIL), at(TOP + 0.95, 0.07, 0.09, RAIL));
    }
    for (let a = a0 + 1; a < a1; a += 2.5) if (!cuts.some(r => a > r.a0 - 0.1 && a < r.a1 + 0.1)) {
      S.push(alongX ? box(0.09, 1, 0.09, a, TOP + 0.5, fixed, RAIL) : box(0.09, 1, 0.09, fixed, TOP + 0.5, a, RAIL));
    }
    cuts.forEach(waterfront.wall);
    // a lamp every 40 m, on the inner side
    for (let a = a0 + 12; a < a1 - 4; a += 40) {
      const inward = alongX ? (fixed < 0 ? 1 : -1) : (fixed < 0 ? 1 : -1);
      const x = alongX ? a : fixed + inward * 0.2, z = alongX ? fixed + inward * 0.2 : a;
      S.push(cyl(0.07, 0.1, 4.2, 6, x, TOP + 2.1, z, '#3b3350'), box(0.45, 0.16, 0.45, x, TOP + 4.25, z, '#fff2c8'));
      glows.push([x, TOP + 4.1, z, '#ffcf8a', 5.5, 0]);
    }
    // riprap at the foot, out in the water
    S.push(rockFooting(alongX, fixed, Math.sign(fixed), a0, a1));
    for (let a = start; a < end; a += 2.4) {
      const o = r(), s = 0.8 + r() * 0.9;
      // The original x/y/z draws were in opposite order on the side walls.
      const u = r(), v = r();
      // Sample the full legacy run so the north shore and beach keep their seeded shapes.
      const g = rock(s), color = rockColor();
      if (a < a0 || a >= a1 || a1 - a0 < 4) continue;
      S.push(wallRock(g, alongX, fixed, Math.sign(fixed), a + (alongX ? u : v),
        a0, a1, -0.5 + (alongX ? v : u) * 0.3, color, o * 0.17));
    }
  }
  const rockColor = () => ROCK[Math.floor(r() * ROCK.length)];
  function rock(s) {
    const g = new THREE.IcosahedronGeometry(s, 0);
    return g.scale(1 + r() * 0.5, 0.55 + r() * 0.3, 1 + r() * 0.5).rotateY(r() * 6.28);
  }
  const E = HX - 0.2;                                       // wall centre: from HX - 0.8 (inner face) to HX + 0.4
  wall(false, E, -HZ - 0.4, C.z0 - 0.3);                    // east, north of the Lumina East Viaduct
  wall(false, E, C.z1 + 0.3, 78);                           // east, south of the Lumina East Viaduct
  wall(false, -E, -HZ - 0.4, C.z0 - 0.3, -HZ - 0.4, east.cut.a0);
  wall(false, -E, C.z1 + 0.3, 78, east.cut.a1);
  waterfront.wall(east.bay);
  wall(true, -(HZ - 0.2), -HX - 0.4, HX + 0.4);             // north, behind Back Bay
  addWaterfrontFurniture(waterfront, 'old');
  // the beach meets the sides of the island at a bank of big rocks (a groyne running into the surf)
  for (const sx of [-1, 1]) {
    for (let z = 78; z < HZ + 8; z += 1.7) {
      for (let k = 0; k < 3; k++) {
        const x = sx * (HX - 0.4 + k * 2 + r()), y = -0.2 + (k === 0 ? 0.45 : 0) + r() * 0.3;
        const at = z + r(), g = rock(0.9 + r() * 0.8);
        S.push(bedRock(g, x, y, Math.max(at, 80.2), rockColor()));
      }
    }
  }

  // ---- dead ends: chevron boards and bollards
  function chevrons(x, z, yaw, w) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    S.push(box(w, 0.9, 0.08, x, 1.25, z, '#ffd447', 0, yaw));
    for (let k = -w / 2 + 0.45; k < w / 2 - 0.2; k += 0.7) {
      for (const d of [-1, 1]) S.push(box(0.12, 0.5, 0.1, x + c * k + s * 0.02, 1.25 + d * 0.13, z - s * k + c * 0.02, INK, 0, yaw, d * 0.6));
    }
    S.push(box(0.1, 0.8, 0.1, x - c * (w / 2 - 0.3), 0.4, z + s * (w / 2 - 0.3), '#3b3350', 0, yaw), box(0.1, 0.8, 0.1, x + c * (w / 2 - 0.3), 0.4, z - s * (w / 2 - 0.3), '#3b3350', 0, yaw));
    footprint('dead-end board', x - c * (w / 2 - 0.3), z + s * (w / 2 - 0.3), 0.07); footprint('dead-end board', x + c * (w / 2 - 0.3), z - s * (w / 2 - 0.3), 0.07);
  }
  const bollards = (x0, z0, x1, z1, n) => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      S.push(cyl(0.16, 0.18, 0.9, 7, x, 0.45, z, '#fbf7f0'), cyl(0.17, 0.17, 0.14, 7, x, 0.62, z, '#ff4f6a'));
    }
  };
  for (const rd of [ROADS.back1, ROADS.back2]) for (const sx of [-1, 1]) chevrons(sx * (HX - 1.4), rd.z, sx * -PI / 2, 4.2);
  for (const s of SIDE_X) { bollards(s - 5, ROADS.sideZ0 - 0.6, s + 5, ROADS.sideZ0 - 0.6, 6); chevrons(s, -HZ + 1.6, 0, 4.2); }
  addHalcyonBank(L, east, S, N, glows);
  // The pier and the shared coastal foundation follow this point in the town batch.
  L.halcyon.coastStart = S.reduce((n, g) => n + g.attributes.position.count, 0);
  // east end of the boulevard now continues onto the Lumina East Viaduct to Palisade Heights
  for (const s of SIDE_X) for (let k = 0; k < 6; k++) footprint('bollard', s - 5 + k * 2, ROADS.sideZ0 - 0.6, 0.18);
}

export function addCauseway(S, N, glows, signs, L) {
  const C = CAUSEWAY, BZ = ROADS.blvd.z;
  const waterfront = waterfrontBuilder(L, 'causeway', S, N);
  const blink = []; // animated by the horizon lights
  // ---- the Halcyon Causeway to Solano Key: reopened after the storm repairs. Its middle 120 m is the new
  // arched span over a boat channel (world/causewaySpan.js); here are the two flat stubs either side of it
  // and the gateway pylons at the old-town end
  const wz = C.z1 - C.z0;
  for (const { stub, openings, railInsert: bay } of HALCYON.banks) {
    const { x0: a0, x1: a1 } = stub;
    const len = a1 - a0, cx = (a0 + a1) / 2;
    S.push(box(len, 1.3, wz, cx, -0.65, BZ, ASPH));
    // the double yellow sits either side of the span's median line (bridgeModels.js: z = ±0.52)
    S.push(box(len, 0.02, 0.25, cx, 0.012, BZ - 0.52, '#ffd35c'), box(len, 0.02, 0.25, cx, 0.012, BZ + 0.52, '#ffd35c'));
    S.push(box(len, 0.02, 0.3, cx, 0.012, BZ - 8.75, '#ff8fc4'), box(len, 0.02, 0.3, cx, 0.012, BZ + 8.75, '#ff8fc4'));
    for (let x = a1 - 2; x > a0 + 1; x -= 7) for (const o of [-4.4, 4.4]) S.push(box(3, 0.02, 0.22, x - 1.5, 0.012, BZ + o, '#f4eef7'));
    for (const opening of openings) {
      const z = opening.z + (opening.z < BZ ? 0.25 : -0.25);
      const gap = { a0: opening.x0, a1: opening.x1 };
      for (const [p0, p1] of outsideBays(a0, a1, [gap])) {
        const mid = (p0 + p1) / 2;
        S.push(box(p1 - p0, 0.9, 0.5, mid, 0.45, z, WALL_C), box(p1 - p0, 0.08, 0.6, mid, 0.92, z, COPING));
      }
      const cuts = [bay, gap];
      for (const [p0, p1] of outsideBays(a0, a1, cuts)) S.push(box(p1 - p0, 0.07, 0.08, (p0 + p1) / 2, 1.5, z, RAIL));
      for (let x = a1 - 1; x > a0; x -= 2.5) {
        if (!cuts.some(c => x >= c.a0 - 0.1 && x <= c.a1 + 0.1)) S.push(box(0.09, 0.6, 0.09, x, 1.2, z, RAIL));
      }
      waterfront.add('waterfrontRailing', (bay.a0 + bay.a1) / 2, 0.96, z, z < BZ ? PI : 0);
      const lx = cx;
      footprint('causeway lamp', lx, z, 0.08);
      S.push(cyl(0.08, 0.12, 6, 6, lx, 3.4, z, '#3b3350'), box(0.1, 0.1, 1.4, lx, 6.3, z + (z < BZ ? 0.6 : -0.6), '#3b3350'));
      glows.push([lx, 6.1, z + (z < BZ ? 1.2 : -1.2), '#ffcf8a', 6.5, 0]);
    }
  }
  spanGeometry(S, N, glows);
  addChannelMarkers(waterfront, glows);
  // Keep the pastel gate on the key end with the span, even when the key becomes a silhouette.
  const kx = C.x0 + 1.5;
  for (const z of [C.z0 - 1.6, C.z1 + 1.6]) {
    footprint('causeway gate pylon', kx, z, 1.5);
    S.push(box(3, 12, 3, kx, 6, z, '#a5e6cf'), box(3.6, 1, 3.6, kx, 12.4, z, '#ff4fa3'));
    N.push(box(3.7, 0.14, 3.7, kx, 11.8, z, '#18f0ff'));
    glows.push([kx, 13.5, z, '#ff2bd1', 8, 0.1]);
  }
  S.push(box(2.4, 2.2, wz + 6, kx, 10.6, BZ, '#f6f1e7'));
  // the gateway at the old-town end: a pair of pylons with neon tops and a welcome sign hung from their beam,
  // facing traffic heading out to the key
  const mx = -HX - 12;
  for (const z of [C.z0 - 0.6, C.z1 + 0.6]) {
    S.push(box(1.4, 14, 1.4, mx, 6, z, '#e9d8c4'), box(1.8, 0.6, 1.8, mx, 13.2, z, '#27c9bf'));
    footprint('causeway pylon', mx, z, 0.7);
    N.push(box(0.5, 0.5, 0.5, mx, 13.8, z, '#ff2bd1'));
    glows.push([mx, 14, z, '#ff2bd1', 6, 0.1]);
  }
  S.push(box(1, 0.8, wz + 2.4, mx, 13.6, BZ, '#e9d8c4'));
  N.push(box(0.14, 0.14, wz + 2.4, mx - 0.55, 13.2, BZ, '#18f0ff'));
  S.push(box(1.1, 0.16, 0.16, mx + 0.4, 13.3, BZ - 4.56, '#3b3350'), box(1.1, 0.16, 0.16, mx + 0.4, 13.3, BZ + 4.56, '#3b3350'));
  sign(S, glows, signs, EDGE_SIGNS[0], mx + 0.8, 10.4, BZ, PI / 2, 12, '#ffb000', 13.3);
  // a couple of amber lamps where the barrier used to be, left as a memento (they blink slowly)
  for (const z of [C.z0 + 0.25, C.z1 - 0.25]) { N.push(box(0.22, 0.22, 0.22, -HX - 26, 1.1, z, '#ffb000')); blink.push([-HX - 26, 1.16, z]); }
  return blink;
}
