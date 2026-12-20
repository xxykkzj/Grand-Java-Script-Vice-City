// T-037 / D-007. World metres, +x east, +z south. No layout or model imports
// so the shore, navigation and builders can all read this before district boot.
function freeze(data) {
  for (const value of Object.values(data))
    if (value && typeof value === 'object' && !Object.isFrozen(value)) freeze(value);
  return Object.freeze(data);
}

const rect = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
const deck = rect(-480, -300, 44, 62);

// roofY is the flat landing surface. Keep all trim and rooftop detail inside
// the footprint and maxY. The shopfront looks along frontZ from the lot centre.
function lot(id, x0, x1, z0, z1, roofY, maxY) {
  return {
    id, ...rect(x0, x1, z0, z1), cx: (x0 + x1) / 2, cz: (z0 + z1) / 2,
    w: x1 - x0, d: z1 - z0, frontZ: z0 > deck.z1 ? -1 : 1, roofY, maxY,
  };
}

// dir points out from the town. A run uses increasing coordinates even on
// the east bank. Its normal points out to sea, with all thickness inland.
function bank(id, shoreX, spanX, openingX, lots, paths, swimX) {
  const west = id === 'west', dir = west ? 1 : -1;
  const faceX = shoreX + dir * 64, stepX = shoreX + dir * 32;
  const across = (a, b, z0, z1) => rect(Math.min(a, b), Math.max(a, b), z0, z1);
  const main = across(shoreX, faceX, 8, 70);
  const shoulder = across(shoreX, stepX, main.z1, 76);
  const stub = across(shoreX, spanX, deck.z0, deck.z1);
  const cut = { alongX: false, fixed: shoreX + 0.2, a0: main.z0, a1: shoulder.z1 };
  const along = (a, b, z, nz) => ({ alongX: true, fixed: z, a0: Math.min(a, b), a1: Math.max(a, b), nx: 0, nz });
  const end = (fixed, a0, a1) => ({ alongX: false, fixed, a0, a1, nx: dir, nz: 0 });
  // Trace only the exposed union. The town closes the back and the shoulder
  // covers the inner half of the south edge. The pier owns the deck interval.
  const edges = [
    along(shoreX, faceX, main.z0, -1), end(faceX, main.z0, main.z1),
    along(faceX, stepX, main.z1, 1), end(stepX, shoulder.z0, shoulder.z1),
    along(stepX, shoreX, shoulder.z1, 1),
  ];
  // Allow 0.9 m for the projecting toe of the relocated kit on the east.
  const bay = west
    ? { alongX: false, fixed: cut.fixed, a0: cut.a1, a1: 92, yaw: Math.PI / 2 }
    : { alongX: false, fixed: faceX + 0.9, a0: 16, a1: 32, yaw: -Math.PI / 2 };
  const walls = [
    edges[0],
    ...west ? [end(faceX, main.z0, deck.z0)] : [end(faceX, main.z0, bay.a0), end(faceX, bay.a1, deck.z0)],
    end(faceX, deck.z1, main.z1), ...edges.slice(2),
  ];
  const furnitureX = (west ? shoreX : faceX) - dir * 4;
  const furniture = [
    { model: 'warningSign', x: furnitureX, z: bay.a0 - 2, yaw: -bay.yaw, seed: west ? 1 : 0 },
    { model: 'waterfrontBench', x: furnitureX, z: west ? 82 : 24, yaw: bay.yaw, seed: west ? 2 : 0 },
    { model: 'lifebuoyStand', x: furnitureX, z: bay.a1 + 2, yaw: -bay.yaw, seed: 0 },
  ];
  return {
    id, district: west ? 'key' : 'old', zones: west ? ['K3', 'K8'] : ['O3', 'O5'],
    dir, shoreX, faceX, main, shoulder, stub, cut, edges, walls, bay, furniture, lots, paths,
    swim: [swimX, main.z0],
    // Pave only beside the road. Cheeks follow the existing span height.
    slabs: [{ ...main, z1: deck.z0 }, { ...main, z0: deck.z1 }, shoulder],
    cheeks: [along(spanX, faceX, deck.z0, -1), along(spanX, faceX, deck.z1, 1)],
    openings: [deck.z0, deck.z1].map(z => ({ x0: openingX, x1: openingX + 6, z })),
    railInsert: { a0: stub.x0 + 8, a1: stub.x0 + 12 },
    lampX: (stub.x0 + stub.x1) / 2, gateX: west ? -478.5 : -312,
  };
}

// Each walk starts at a live sidewalk node, then closes on a repeated
// junction. Reuse those nodes when adding bidirectional pedestrian links.
const west = bank('west', deck.x0, -450, -464, [
  lot('ticket', -474, -452, 12, 36, 45, 48),
  lot('hotel', -448, -426, 16, 36, 32, 36),
  lot('coffee', -474, -452, 69, 74, 4, 6),
], {
  north: [[-483, 41.4], [-483, 39], [-477, 39], [-421, 39], [-421, 10], [-477, 10], [-477, 39]],
  south: [[-483, 64.6], [-483, 67.5], [-474, 67.5], [-422, 67.5], [-422, 65], [-474, 65], [-474, 67.5]],
}, -440);
const east = bank('east', deck.x1, -330, -309, [
  lot('guesthouse', -354, -334, 16, 36, 27, 30),
  lot('flats', -330, -306, 12, 36, 24, 26),
  lot('ice', -330, -306, 69, 74, 4, 6),
], {
  north: [[-286, 41.4], [-292, 41.4], [-292, 39], [-303, 39], [-357, 39], [-357, 10], [-303, 10], [-303, 39]],
  south: [[-286, 65], [-292, 65], [-292, 67.5], [-316, 67.5], [-358, 67.5], [-358, 65], [-316, 65], [-316, 67.5]],
}, -340);
const banks = [west, east];

export const HALCYON = freeze({
  banks, deck, groundY: 0, wallBottomY: -4, pathWidth: 2,
  rects: banks.flatMap(b => [b.main, b.shoulder]),
  lots: banks.flatMap(b => b.lots), edges: banks.flatMap(b => b.edges),
  openings: banks.flatMap(b => b.openings),
  oldPropX: -298.95, deckWalkZ: [47, 59],
  // The live kit has a second pair at z 23, inside the fill. Keep the
  // southern pair in place and mirror its 13 m clearance off the north wall.
  markers: [83, west.main.z0 - 13].flatMap(z => [-416.65, -363.35].map((x, seed) => ({ x, z, seed }))),
});

// Includes the existing road footprint. Give the deck priority for zones
// and height queries. A point under the crown belongs to neither bank.
export function halcyonBankAt(x, z) {
  for (const b of banks) {
    const r = z <= b.main.z1 ? b.main : b.shoulder;
    if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return b;
  }
  return null;
}

export const onHalcyon = (x, z) => halcyonBankAt(x, z) !== null;

// Unsigned distance to the new exposed runs only. Combine with the clipped
// town shores for surface effects and push-out. Keep the old bed profile.
export function halcyonShoreDistance(x, z, nearest) {
  let best = Infinity;
  for (const e of HALCYON.edges) {
    const a = Math.max(e.a0, Math.min(e.a1, e.alongX ? x : z));
    const px = e.alongX ? a : e.fixed, pz = e.alongX ? e.fixed : a;
    const d2 = (x - px) ** 2 + (z - pz) ** 2;
    if (d2 < best) {
      best = d2;
      if (nearest) {
        nearest.x = px; nearest.z = pz;
        nearest.nx = e.nx; nearest.nz = e.nz;
      }
    }
  }
  return Math.sqrt(best);
}
