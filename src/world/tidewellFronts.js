// Tidewell's shift rooms, motor court and drive-up kitchen. +Z faces the customer.
import * as THREE from 'three';
import { box, cyl, merge, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

const CREAM = '#ede0c4', INK = '#283840', GLASS = '#365760';
const CONCRETE = '#aba396', AMBER = '#ffc174', MINT = '#80f3c1';
const DOOR = 2.15, SURROUND = 2.4, PITCH = 3.3;

export function tidewellPiece(solid, neon, colliders, glows, anchors) {
  // Empty batches still merge with the same vertex layout as the harbour structures.
  const empty = () => {
    const geometry = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'color']) {
      geometry.setAttribute(name, new THREE.Float32BufferAttribute([], 3));
    }
    return geometry;
  };
  return {
    solid: merge(solid), neon: neon.length ? merge(neon) : empty(), colliders, glows, anchors,
  };
}

function door(parts, x, y, z, side, paint) {
  parts.push(
    box(1.28, SURROUND, 0.12, x, y + SURROUND / 2, z, CREAM),
    box(0.96, DOOR, 0.08, x, y + DOOR / 2, z + side * 0.08, paint),
    box(0.12, 0.06, 0.065, x + side * 0.32, y + 1, z + side * 0.14, CREAM),
  );
}

function sash(parts, x, y, z, side, w, lit) {
  parts.push(
    box(w + 0.16, 1.19, 0.1, x, y, z, CREAM),
    box(w, 1.02, 0.06, x, y, z + side * 0.066, lit ? '#cba572' : GLASS),
    box(0.055, 1.04, 0.06, x, y, z + side * 0.085, CREAM),
  );
}

const HOUSE_PAINT = [
  ['#98beb4', '#476465', '#aa5343'], ['#e4ad83', '#6f534f', '#426963'],
  ['#aeb5ca', '#535975', '#a06840'], ['#d9ce93', '#646d59', '#687e96'],
];

// One 17 × 14 m duplex. The wash line and stoops sit inside its 21 × 22 m plot.
export function shiftHouse(variant = 0) {
  const [paint, roof, leaf] = HOUSE_PAINT[variant] ?? HOUSE_PAINT[0];
  const parts = [
    box(16.45, 0.32, 13.3, 0, 0.16, 0, CONCRETE),
    box(16.45, 2.98, 13.3, 0, 1.81, 0, paint),
    shaped(16.45, 1.44, 13.3, 0, 4.02, 0, paint, (x, y, z) => [x, y, y > 0 ? z * 0.035 : z]),
    box(17, 0.11, 7.11, 0, 4, 3.5, roof, 0.1974),
    box(17, 0.11, 7.11, 0, 4, -3.5, roof, -0.1974),
    box(17, 0.1, 0.5, 0, 4.75, 0, roof),
  ];
  const anchors = {};
  for (const side of [-1, 1]) {
    const z = side * 6.66;
    for (let y = 0.46; y < 3.3; y += 0.31) {
      parts.push(box(16.45, 0.042, 0.035, 0, y, z, side > 0 ? CREAM : paint));
    }
    for (const x of [-2.65, 2.65]) {
      const name = (side > 0 ? 'front' : 'back') + (x < 0 ? 'Left' : 'Right');
      door(parts, x, 0.32, z + side * 0.025, side, leaf);
      anchors[name] = [x, 0.32, z + side * 0.21];
      parts.push(
        box(2, 0.16, 1.45, x, 0.08, side * 7.31, CONCRETE),
        box(1.75, 0.16, 0.78, x, 0.24, side * 6.97, CREAM),
      );
    }
    for (const x of [-6, 0, 6]) sash(parts, x, 1.76, z + side * 0.03, side, 1.62, x !== 0);
  }
  parts.push(
    box(7.8, 0.19, 1.44, 0, 2.97, 7.08, roof, 0.09),
    box(0.12, 2.76, 0.12, -3.77, 1.38, 7.66, CREAM),
    box(0.12, 2.76, 0.12, 3.77, 1.38, 7.66, CREAM),
  );
  for (const x of [-6.7, -0.4]) parts.push(box(0.11, 2.35, 0.11, x, 1.175, -9.65, INK));
  parts.push(box(6.3, 0.028, 0.028, -3.55, 2.22, -9.65, INK));
  for (const [x, w, h, color] of [[-5.7, 0.75, 0.62, '#d38972'], [-4, 1.45, 0.84, CREAM], [-2.5, 0.46, 0.36, '#78a69d']]) {
    parts.push(box(w, h, 0.048, x, 2.22 - h / 2, -9.65, color));
  }
  anchors.washLine = [-3.55, 0, -9.65];
  return tidewellPiece(parts, [], [{ x0: -8.23, x1: 8.23, z0: -6.72, z1: 6.72, h: 4.8 }], [], anchors);
}

// Rotate π for the north-facing lot. Local +X holds the west wing and its office.
export function motorCourt() {
  const parts = [], neon = [], colliders = [], glows = [];
  const anchors = { office: [25, 0, 10], breezewayNorth: [0, 0, 8], breezewaySouth: [0, 0, -8] };
  for (const x of [-25, 25]) {
    const office = x > 0, side = office ? 'West' : 'East';
    parts.push(
      box(40, 0.16, 14, x, -0.08, 0, CONCRETE),
      box(39.9, 6.6, 11.6, x, PITCH, -1.15, office ? '#ca8e72' : '#89a9ab'),
      box(40, 0.3, 14, x, 6.75, 0, CREAM),
      box(39.9, 0.28, 13.9, x, 7.04, 0, INK),
      box(39.9, 0.24, 2.55, x, PITCH - 0.12, 5.72, CREAM),
      box(38.2, 0.13, 0.1, x - Math.sign(x) * 0.8, PITCH + 1.06, 6.91, INK),
      box(38.2, 0.065, 0.08, x - Math.sign(x) * 0.8, PITCH + 0.52, 6.91, INK),
    );
    const rooms = [];
    for (let bay = 0; bay < 10; bay++) {
      const bx = x + (bay - 4.5) * 4;
      parts.push(box(0.15, 3.86, 0.15, bx - 1.88, 5.23, 6.86, INK));
      for (let floor = 0; floor < 2; floor++) {
        const y = floor * PITCH;
        if (office && !floor && (bay === 4 || bay === 5)) continue;
        door(parts, bx - 1.13, y, 4.69, 1, office ? '#426e63' : '#935846');
        sash(parts, bx + 0.64, y + 1.48, 4.7, 1, 1.55, (bay + floor) % 3 !== 0);
        rooms.push([bx - 1.13, y, 5]);
      }
      sash(parts, bx, 4.77, -7, -1, 2.1, bay % 3 === 0);
    }
    anchors['roomDoors' + side] = rooms;
    for (const end of [-1, 1]) {
      parts.push(box(0.12, 0.13, 2.35, x + end * 19.93, 4.36, 5.77, INK));
      if ((end > 0) === office) continue;
      const px = x + end * 19.87;
      parts.push(box(0.18, 2.7, 0.18, px, 1.35, 6.8, INK));
      neon.push(box(0.45, 0.16, 0.22, px - end * 0.26, 2.65, 6.82, AMBER));
      glows.push([px - end * 0.26, 2.65, 6.82, AMBER, 3.2, 0]);
    }
    colliders.push({ x0: x - 20, x1: x + 20, z0: -7, z1: 4.69, h: 7.18 });
    // The flight approaches the outer end of the balcony from the forecourt.
    const outer = Math.sign(x), topX = x + 18.8 * outer;
    const run = 5.32, rise = PITCH / 19;
    for (let i = 0; i < 19; i++) {
      const h = (i + 1) * rise;
      parts.push(box(0.28, 0.12, 1.64, topX - outer * (run - 0.28 * (i + 0.5)), h - 0.06, 7.9, CONCRETE));
    }
    const tilt = outer * Math.atan2(PITCH, run);
    parts.push(
      box(Math.hypot(run, PITCH), 0.24, 1.06, topX - outer * run / 2, 1.45, 7.9, INK, 0, 0, tilt),
      box(Math.hypot(run, PITCH), 0.085, 0.085, topX - outer * run / 2, 2.67, 8.69, INK, 0, 0, tilt),
      box(1.2, 0.21, 1.82, topX + outer * 0.6, PITCH - 0.105, 7.9, CREAM),
      box(1.2, 0.09, 0.09, topX + outer * 0.6, 4.39, 8.77, INK),
      box(0.09, 0.09, 1.82, topX + outer * 1.15, 4.39, 7.9, INK),
    );
    for (let i = 0; i <= 4; i++) {
      parts.push(box(0.085, 1.04, 0.085, topX - outer * run * (1 - i / 4), PITCH * i / 4 + 0.52, 8.69, INK));
    }
    anchors['stairs' + side] = [topX - outer * run, 0, 7.9];
    anchors['landing' + side] = [topX + outer * 0.63, PITCH, 7.9];
  }
  parts.push(
    box(7.8, 2.46, 0.14, 25, 1.39, 4.82, CREAM),
    box(7.3, 1.45, 0.08, 25, 1.52, 4.93, GLASS),
    box(7.4, 0.12, 0.58, 25, 0.84, 5.17, INK),
    box(7.8, 0.28, 1.55, 25, 2.84, 5.45, '#416b67'),
    box(7.25, 0.82, 0.24, 25, 5.73, 7.05, INK),
  );
  for (const dx of [-2.45, 0, 2.45]) parts.push(box(0.075, 1.51, 0.065, 25 + dx, 1.52, 4.99, CREAM));
  neon.push(box(7.63, 0.075, 0.075, 25, 2.78, 6.255, MINT));
  glows.push([25, 2.73, 6.25, MINT, 4.5, 0]);
  colliders.push({ x0: 21.3, x1: 28.7, z0: 4.69, z1: 5.46, h: 0.9 });
  anchors.officeCounter = [25, 0.9, 5.46];
  anchors.sign = [25, 5.73, 7.18];
  return tidewellPiece(parts, neon, colliders, glows, anchors);
}

export function burgerWindow() {
  const brick = '#ad624a', enamel = '#427a73';
  const parts = [
    box(15.9, 3.3, 11.55, 0, 1.65, -0.18, brick),
    box(16, 0.28, 12, 0, 3.44, 0, CREAM),
    box(16, 0.2, 12, 0, 3.68, 0, INK),
    box(7.4, 1.62, 0.1, 0, 1.62, 5.65, CREAM),
    box(7, 1.29, 0.1, 0, 1.64, 5.72, GLASS),
    box(7.8, 0.16, 0.76, 0, 1, 6.0, INK),
    cyl(0.72, 0.72, 9.4, 12, 0, 3.44, 6.46, enamel, 0, PI / 2),
    cyl(0.6, 0.72, 0.21, 12, -4.8, 3.44, 6.46, CREAM, 0, PI / 2),
    cyl(0.72, 0.6, 0.21, 12, 4.8, 3.44, 6.46, CREAM, 0, PI / 2),
    cyl(0.16, 0.21, 1.03, 8, -3.55, 4.12, 6.46, INK),
    box(4.2, 0.89, 0.22, 0, 4.33, 6.48, enamel),
  ];
  for (const x of [-2.3, 2.3]) parts.push(box(0.08, 1.34, 0.11, x, 1.64, 5.76, CREAM));
  door(parts, -5.5, 0, -6, -1, enamel);
  return tidewellPiece(parts, [box(6.75, 0.067, 0.07, 0, 3.11, 7.10, AMBER)],
    [{ x0: -8, x1: 8, z0: -6, z1: 5.65, h: 3.78 }, { x0: -3.9, x1: 3.9, z0: 5.65, z1: 6.38, h: 1.08 }],
    [[0, 3.11, 7.11, AMBER, 4.8, 0]],
    { counter: [0, 0, 9], hatch: [0, 1.08, 6.38], serviceDoor: [-5.5, 0, -6.21], sign: [0, 4.33, 6.6] });
}
