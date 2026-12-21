// Working waterfront kit in local metres. +Z faces out from a frontage or quay.
// Colliders are ground footprints in the Lantern format. Anchors are [x, y, z].
import { PlaneGeometry } from 'three';
import { box, cyl, PI, tint } from '../core/util.js';
import { shaped } from '../vehicles/models.js';
import { tidewellPiece } from './tidewellFronts.js';

const CREAM = '#ede0c4', INK = '#283840', STEEL = '#627579', GLASS = '#416671';
const CEDAR = '#715443', RED = '#ae5b48', AMBER = '#ffc174', GREEN = '#70f6a9';
const STONE = '#a3a09a', DARK_STONE = '#676e6d';

const bounds = (x0, x1, z0, z1, h) => ({ x0, x1, z0, z1, h });

// A single roof plane on a wedge, with room for glazing at the high end.
function shedRoof(parts, w, d, x, y, z, rise, color) {
  const tilt = Math.atan2(rise, d);
  parts.push(box(w, 0.19, Math.hypot(d, rise), x, y + rise / 2, z, color, tilt));
}

export function repairYard() {
  const z = 8.87, wall = '#bca882', metal = '#829093';
  const parts = [
    box(28, 0.14, 18, 0, 0.07, 0, STONE),
    box(28, 6.6, 0.25, 0, 3.3, -8.87, wall),
    box(0.25, 6.6, 17.5, -13.87, 3.3, 0, wall),
    box(0.25, 6.6, 17.5, 13.87, 3.3, 0, wall),
    box(28, 1.46, 0.25, 0, 5.87, z, metal),
  ];
  const colliders = [bounds(-14, 14, -9, -8.74, 6.6), bounds(-14, -13.74, -8.74, 8.74, 6.6), bounds(13.74, 14, -8.74, 8.74, 6.6)];
  // Leave the two 6.8 × 5 m loading openings clear, including in the footprints.
  for (const [a, b] of [[-14, -11.3], [-4.5, -2.7], [4.1, 4.3], [7.7, 14]]) {
    parts.push(box(b - a, 5.14, 0.25, (a + b) / 2, 2.57, z, metal));
    colliders.push(bounds(a, b, 8.74, 9, 5.14));
  }
  for (const x of [-7.9, 0.7]) {
    parts.push(box(6.8, 0.45, 0.36, x, 5.365, z + 0.08, STEEL));
    for (const dx of [-3.47, 3.47]) {
      parts.push(box(0.14, 5, 0.12, x + dx, 2.64, z + 0.17, STEEL));
      parts.push(box(0.11, 0.86, 0.12, x + dx, 0.48, z + 0.25, '#d3a347'));
    }
    for (let y = 5.22; y < 5.57; y += 0.11) parts.push(box(6.62, 0.025, 0.04, x, y, z + 0.28, CREAM));
  }
  for (const x of [-13.877, 13.877]) {
    parts.push(shaped(0.245, 3.3, 18, x, 8.25, 0, wall, (lx, y, lz) => [lx, y > 0 && lz > 0 ? -1.59 : y, lz]));
  }
  parts.push(
    box(28, 3.28, 0.24, 0, 8.24, -8.87, metal),
    box(27.5, 0.23, 0.22, 0, 6.57, 0.8, INK),
    box(27.5, 0.23, 0.22, 0, 6.57, -6, INK),
    box(3.4, 1.07, 0.49, 6, 0.535, 8.93, STEEL),
    box(3.62, 0.12, 0.65, 6, 1.13, 9.03, CREAM),
    box(3.4, 2.85, 0.25, 6, 3.575, z, metal),
    box(3.4, 1.1, 0.22, 6, 1.7, 7.49, wall),
    box(4.65, 0.84, 0.15, 9.2, 5.61, 9.09, INK),
    box(1.28, 2.4, 0.1, 10.5, 1.2, -9.04, CREAM),
    box(0.96, 2.15, 0.08, 10.5, 1.075, -9.12, STEEL),
  );
  shedRoof(parts, 28, 17.97, 0, 6.66, 0, 3.3, INK);
  colliders.push(bounds(4.19, 7.81, 8.68, 9.36, 1.19));
  return tidewellPiece(parts, [box(3.34, 0.08, 0.09, 6, 2.14, 8.99, AMBER)], colliders,
    [[6, 2.12, 9.1, AMBER, 4, 0]],
    { counter: [6, 0, 12], hatch: [6, 1.19, 9.36], bayLeft: [-7.9, 0.14, 9], bayRight: [0.7, 0.14, 9],
      serviceDoor: [10.5, 0, -9.24], sign: [9.2, 5.61, 9.17] });
}

// Display hull on dry ways. Point the bow along the inlet using the bow anchor.
export function yardHull() {
  const parts = [];
  // The chine narrows forward and below the waterline without adding separate ribs.
  for (const [y, h, lower, upper, paint] of [
    [0.95, 0.9, 0.48, 0.85, '#934a3f'], [1.53, 0.26, 0.85, 0.93, CREAM], [2.11, 0.9, 0.93, 1, '#447d78'],
  ]) {
    parts.push(shaped(6.8, h, 15.6, 0, y, 0, paint, (x, ly, z) => [
      x * (ly > 0 ? upper : lower) * (z > 0 ? 0.22 : 0.91), ly, z,
    ]));
  }
  for (const x of [-2.15, 2.15]) parts.push(box(0.35, 0.21, 17.2, x, 0.105, 0, CEDAR));
  for (const z of [-5.6, -1.4, 3.2]) {
    parts.push(box(5.6, 0.18, 0.53, 0, 0.1, z, CEDAR));
    for (const x of [-1.54, 1.54]) parts.push(box(0.45, 1.06, 0.53, x, 0.59, z, STEEL, 0, 0, x * 0.2));
  }
  parts.push(box(2.48, 0.48, 2.25, 0, 2.78, -3.6, CREAM), box(2.21, 0.36, 0.055, 0, 2.81, -2.44, GLASS));
  return tidewellPiece(parts, [], [bounds(-2.83, 2.83, -8.6, 5.3, 3.02), bounds(-2.35, 2.35, 5.3, 8.6, 2.56)], [],
    { bow: [0, 2.56, 7.8], stern: [0, 2.56, -7.8], hullName: [2.1, 2.2, -2.9], photo: [5, 0, 3.8] });
}

export function fishExchange() {
  const wall = '#b1bdb2', metal = '#526e72', parts = [];
  parts.push(
    box(41.8, 0.16, 27.8, 0, 0.08, 0, STONE),
    box(41.8, 6.44, 27.6, 0, 3.38, -0.04, wall),
    box(42, 0.25, 27.95, 0, 0.82, 0, metal),
  );
  for (const z of [-7, 7]) {
    parts.push(shaped(41.88, 3.14, 13.9, 0, 8.17, z, metal, (x, y, lz) => [x, y > 0 && lz > 0 ? -1.52 : y, lz]));
    shedRoof(parts, 42, 13.93, 0, 6.63, z, 3.18, INK);
    parts.push(box(37.3, 2.36, 0.11, 0, 8.2, z - 7.01, GLASS));
    for (let x = -18.65; x <= 18.65; x += 3.73) parts.push(box(0.1, 2.43, 0.16, x, 8.2, z - 7.05, CREAM));
  }
  const neon = [], glows = [], anchors = { counter: [3, 0, 17], hatch: [3, 1.14, 14.42], sign: [3, 3.76, 14.12] };
  for (const [i, x] of [-13, 0, 13].entries()) {
    parts.push(box(7.5, 4.74, 0.19, x, 2.38, -13.9, metal));
    for (let y = 0.38; y < 4.74; y += 0.38) parts.push(box(7.24, 0.054, 0.05, x, y, -14.015, STEEL));
    neon.push(box(2.2, 0.11, 0.12, x, 4.96, -14, GREEN));
    glows.push([x, 4.96, -14.12, GREEN, 4.3, 0]);
    anchors['auction' + (i + 1)] = [x, 0, -15.35];
  }
  parts.push(
    box(7.4, 1.51, 0.16, 3, 1.65, 13.86, CREAM),
    box(7.03, 1.22, 0.08, 3, 1.63, 13.98, GLASS),
    box(7.55, 0.16, 0.66, 3, 1.06, 14.09, CREAM),
    box(8.5, 0.2, 1.76, 3, 2.83, 14.09, metal, 0.07),
    box(5.42, 0.9, 0.18, 3, 3.76, 14.01, metal),
    box(1.28, 2.4, 0.1, -9.6, 1.2, 13.93, CREAM),
    box(0.96, 2.15, 0.08, -9.6, 1.075, 14.01, metal),
  );
  anchors.serviceDoor = [-9.6, 0, 14.17];
  return tidewellPiece(parts, neon, [bounds(-21, 21, -14.05, 13.82, 9.91), bounds(-0.775, 6.775, 13.82, 14.42, 1.14)], glows, anchors);
}

export function netShed() {
  const parts = [
    box(11.88, 3, 7.8, 0, 1.5, 0, CEDAR),
    shaped(11.86, 0.98, 7.78, 0, 3.49, 0, CEDAR, (x, y, z) => [x, y, y > 0 ? z * 0.045 : z]),
    box(12, 0.12, 4.08, 0, 3.45, 2, STEEL, 0.238),
    box(12, 0.12, 4.08, 0, 3.45, -2, STEEL, -0.238),
    box(3.4, 2.4, 0.12, 0, 1.2, 3.95, INK),
    box(1.6, 2.15, 0.08, -0.83, 1.075, 4.01, RED), box(1.6, 2.15, 0.08, 0.83, 1.075, 4.01, RED),
  ];
  for (const x of [-5.48, -4.25, -3.02, 3.02, 4.25, 5.48]) parts.push(box(0.08, 2.92, 0.06, x, 1.5, 3.9, CREAM));
  return tidewellPiece(parts, [], [bounds(-6, 6, -4, 4.06, 4)], [], { door: [0, 0, 4.24] });
}

export function waterTank() {
  const enamel = '#508473', dark = '#395b54', parts = [
    box(16, 0.16, 16, 0, 0.08, 0, STONE),
    box(4.2, 20.4, 4.2, 0, 10.2, 0, dark),
    cyl(7.55, 4.95, 2.2, 16, 0, 21.5, 0, dark),
    cyl(7.55, 7.55, 2.5, 16, 0, 23.85, 0, enamel),
    cyl(7.56, 7.56, 0.72, 16, 0, 25.46, 0, CREAM),
    cyl(7.55, 7.55, 1.85, 16, 0, 26.745, 0, enamel),
    cyl(0.7, 7.55, 1.45, 16, 0, 28.395, 0, dark),
    cyl(0.41, 0.6, 0.43, 8, 0, 29.335, 0, INK),
    box(7.6, 0.23, 8.9, 0, 17.885, 6.55, DARK_STONE),
    box(1.28, 2.4, 0.1, 0, 1.36, 2.13, CREAM),
    box(0.96, 2.15, 0.08, 0, 1.235, 2.21, STEEL),
    box(1.28, 2.4, 0.1, 0, 19.2, 2.13, CREAM),
    box(0.96, 2.15, 0.08, 0, 19.075, 2.21, STEEL),
    box(0.34, 1.23, 0.31, -1, 0.615, 10.52, STEEL),
  ];
  const colliders = [bounds(-2.1, 2.1, -2.1, 2.25, 20.4), bounds(-1.17, -0.83, 10.365, 10.675, 1.23)];
  for (const x of [-4.7, 4.7]) for (const z of [-4.7, 4.7]) {
    parts.push(box(0.68, 22.18, 0.68, x, 11.09, z, STEEL), box(1.18, 0.38, 1.18, x, 0.19, z, DARK_STONE));
    colliders.push(bounds(x - 0.59, x + 0.59, z - 0.59, z + 0.59, 22.18));
  }
  for (const z of [-4.7, 4.7]) for (const rz of [-0.536, 0.536]) parts.push(box(0.24, 18.22, 0.23, 0, 9.77, z, dark, 0, 0, rz));
  // The landing and south gallery remain outside the lift's footprint.
  for (const x of [-3.7, 3.7]) {
    for (const z of [2.26, 5.12, 7.98, 10.84]) parts.push(box(0.09, 1.12, 0.09, x, 18.56, z, CREAM));
    for (const y of [18.55, 19.08]) parts.push(box(0.095, 0.085, 8.7, x, y, 6.55, CREAM));
    for (const y of [18.55, 19.08]) parts.push(box(1.64, 0.085, 0.095, x * 0.785, y, 2.26, CREAM));
  }
  for (const y of [18.55, 19.08]) parts.push(box(7.48, 0.085, 0.095, 0, y, 10.84, CREAM));
  for (const x of [-1.9, 0, 1.9]) parts.push(box(0.09, 1.12, 0.09, x, 18.56, 10.84, CREAM));
  return tidewellPiece(parts, [cyl(0.31, 0.35, 0.45, 8, 0, 29.775, 0, AMBER)], colliders,
    [[0, 29.78, 0, AMBER, 6, 0.12]],
    { entry: [0, 0, 11], liftDoor: [0, 0.16, 2.33], landing: [0, 18, 2.7], gallery: [0, 18, 9.2],
      return: [0, 18, 3], beacon: [0, 29.775, 0] });
}

// Shore segments run along X, with y=0 at the coping and z=0 at the seawall.
export function quay({ length = 12, walkWidth = 4, ladder = false, riprap = false } = {}) {
  if (!Number.isFinite(length) || length <= 0 || !Number.isFinite(walkWidth) || walkWidth <= 0) {
    throw new RangeError('Quay length and walk width must be positive finite metres');
  }
  const parts = [
    box(length, 0.25, walkWidth, 0, -0.125, -walkWidth / 2, STONE),
    box(length, 2.25, 0.62, 0, -1.375, -0.31, DARK_STONE),
    box(length, 0.19, 0.68, 0, -0.35, -0.315, '#bab2a3'),
  ];
  const anchors = { start: [-length / 2, 0, 0], end: [length / 2, 0, 0], walk: [0, 0, -walkWidth / 2] };
  const bays = Math.ceil(length / 3);
  for (let i = 0; i < bays; i++) {
    const x = ((i + 0.5) / bays - 0.5) * length;
    // The seawall provides depth. Only the seaward faces need separate stone courses.
    for (let course = 0; course < 2; course++) {
      parts.push(tint(new PlaneGeometry(length / bays * 0.97, 0.53).translate(x, -0.74 - course * 0.57, 0.023),
        course ? '#838684' : STONE));
    }
    if (ladder && Math.abs(x) < 1) continue;
    if (riprap) {
      const w = Math.min(length / bays * 0.97, 1.8);
      parts.push(shaped(w, 0.79, 1.27, x, -1.04, 0.52, STONE, (lx, y, z) => [y > 0 ? lx * 0.48 : lx, y, y > 0 ? z * 0.57 - 0.18 : z]));
    } else if (i % 2 === 0) {
      // Meet the coping slab at its seaward edge so the flush post top has
      // no shared area with the stone surface.
      parts.push(box(0.24, 1.68, 0.32, x, -0.84, 0.16, CEDAR), box(0.26, 0.12, 0.34, x, -0.4, 0.16, STEEL));
    }
  }
  if (ladder) {
    for (const x of [-0.36, 0.36]) {
      parts.push(box(0.072, 2.1, 0.072, x, -0.87, 0.18, STEEL), box(0.072, 0.072, 0.32, x, 0.145, 0.05, STEEL));
    }
    for (let y = -1.74; y < 0; y += 0.27) parts.push(box(0.69, 0.055, 0.074, 0, y, 0.18, CREAM));
    anchors.ladder = [0, -0.6, 0.42];
    anchors.ladderExit = [0, 0, -0.8];
    anchors.tieUp = [0, -0.6, 5];
  }
  return tidewellPiece(parts, [], [], [], anchors);
}

export function gateway() {
  const parts = [], neon = [], glows = [], colliders = [];
  const anchors = { passage: [0, 0, 0], leftPylon: [-9, 0, 0], rightPylon: [9, 0, 0], warp: [-7.25, 0.16, 2.1] };
  for (const x of [-9, 9]) {
    parts.push(
      box(1.42, 0.32, 1.28, x, 0.16, 0, STONE),
      shaped(1.06, 4.6, 0.84, x, 2.54, 0, '#498275', (lx, y, z) => [y > 0 ? lx * 0.71 : lx, y, z]),
      box(1.38, 0.16, 1.04, x, 4.92, 0, CREAM),
      box(1.29, 1.95, 0.92, x, 3.56, 0, INK),
    );
    for (const side of [-1, 1]) {
      neon.push(box(1.2, 0.09, 0.075, x, 4.39, side * 0.484, GREEN));
      parts.push(box(0.86, 0.09, 0.075, x, 2.79, side * 0.484, CREAM, 0, 0, 0.18 * side));
      glows.push([x, 4.39, side * 0.53, GREEN, 3.5, 0.06]);
    }
    colliders.push(bounds(x - 0.71, x + 0.71, -0.64, 0.64, 5));
  }
  anchors.leftSign = [-9, 3.65, 0.5];
  anchors.rightSign = [9, 3.65, 0.5];
  return tidewellPiece(parts, neon, colliders, glows, anchors);
}

// Place the street head toward the road (+Z). The pool anchor is for baked lighting.
export function streetLamp() {
  const parts = [
    box(0.5, 0.2, 0.5, 0, 0.1, 0, STONE),
    cyl(0.085, 0.135, 5.58, 7, 0, 2.79, 0, STEEL),
    box(0.15, 0.13, 1.48, 0, 5.57, 0.71, STEEL),
    shaped(0.56, 0.23, 0.91, 0, 5.55, 1.46, INK, (x, y, z) => [x, y > 0 && z > 0 ? 0.03 : y, z]),
  ];
  return tidewellPiece(parts, [box(0.44, 0.05, 0.7, 0, 5.42, 1.47, AMBER)],
    [bounds(-0.25, 0.25, -0.25, 0.25, 5.70)], [[0, 5.40, 1.47, AMBER, 5.5, 0]],
    { lamp: [0, 5.42, 1.47], pool: [0, 0, 2.8] });
}

export function inletLamp() {
  const parts = [
    box(0.42, 0.18, 0.42, 0, 0.09, 0, STONE),
    box(0.22, 1.24, 0.22, 0, 0.62, 0, '#395b54'),
    box(0.35, 0.08, 0.35, 0, 1.21, 0, INK),
    box(0.39, 0.11, 0.39, 0, 1.59, 0, INK),
  ];
  return tidewellPiece(parts, [box(0.28, 0.32, 0.28, 0, 1.41, 0, GREEN)],
    [bounds(-0.21, 0.21, -0.21, 0.21, 1.645)], [[0, 1.41, 0, GREEN, 3.9, 0.08]],
    { lamp: [0, 1.41, 0], pool: [0, 0, 0.4] });
}
