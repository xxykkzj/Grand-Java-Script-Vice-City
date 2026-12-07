/**
 * Sawgrass Key National Park — First-Pass Procedural Low-Poly Models
 *
 * Conventions:
 * - Units in metres; y = 0 is ground/waterline; +Z is forward; centred on x = 0.
 * - `#ffffff` is used ONLY on repaintable vehicle surfaces (airboat hull).
 * - Emissive night geometry is split into matching `...Glow()` functions.
 * - Animated parts have their pivot at local [0, 0, 0] with `*At` attachment offsets.
 *
 * Export                | Approx. Size (W × H × D m) | Approx. Tris | Budget
 * ----------------------|----------------------------|--------------|--------
 * airboat (+Glow)       | 2.2 × 2.3 × 5.0            | 826 (778+48) | ≤ 900
 * trestleSegment        | 8.0 × 2.9 × 10.0           | 276          | ≤ 300
 * trestleLamp (+Glow)   | 1.2 × 4.4 × 0.5            | 84 (72+12)   | ≤ 300
 * boardwalkSegment      | 2.5 × 2.3 × 6.0            | 264          | ≤ 300
 * boardwalkCorner       | 2.5 × 2.3 × 2.5            | 228          | ≤ 300
 * boardwalkStairs       | 2.5 × 2.2 × 3.0            | 216          | ≤ 300
 * rangerOutpost (+Glow) | 16.2 × 7.6 × 11.4          | 1,584        | ≤ 2,500
 * firewatchTower (+Glow)| 5.6 × 21.4 × 5.6           | 1,976        | ≤ 2,500
 * sawgrassClump / B     | 1.2 × 1.4 × 1.2            | 60 / 60      | ≤ 60
 * cattails              | 0.7 × 1.8 × 0.7            | 60           | ≤ 60
 * lilyPads              | 1.4 × 0.2 × 1.3            | 60           | ≤ 60
 * cypressA / B          | 5.8 × 10.4 × 5.8           | 367 / 352    | ≤ 400
 * mangroveClump / B     | 6.2 × 5.2 × 4.8            | 324 / 324    | ≤ 400
 * mudbank               | 6.4 × 0.8 × 5.8            | 88           | —
 * dockRamp              | 3.4 × 1.3 × 6.0            | 180          | ≤ 300
 * gator                 | 0.9 × 0.5 × 3.0            | 420          | ≤ 500
 * spoonbill             | 1.1 × 0.9 × 0.9            | 192          | ≤ 250
 * heron                 | 1.3 × 1.3 × 1.0            | 240          | ≤ 250
 * pelican               | 1.3 × 0.9 × 1.0            | 192          | ≤ 250
 * manatee               | 1.2 × 0.8 × 3.0            | 272          | ≤ 500
 * panther               | 0.5 × 0.9 × 2.0            | 348          | ≤ 500
 * raccoon               | 0.35 × 0.45 × 0.85         | 264          | ≤ 500
 */

import * as THREE from 'three';
import { box, cyl, merge, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// Internal helper: sheared square-section beam connecting (ax, ay, az) -> (bx, by, bz) with by > ay.
// Always 12 tris, exact endpoint alignment, positive Jacobian (no flipped normals).
function strut(ax, ay, az, bx, by, bz, thickness, color) {
  const h = by - ay;
  const mx = (ax + bx) * 0.5;
  const my = (ay + by) * 0.5;
  const mz = (az + bz) * 0.5;
  const dx = (bx - ax) * 0.5;
  const dz = (bz - az) * 0.5;
  return shaped(thickness, h, thickness, mx, my, mz, color, (x, y, z) => [
    x + (y > 0 ? dx : -dx),
    y,
    z + (y > 0 ? dz : -dz),
  ]);
}

// ============================================================================
// VEHICLES
// ============================================================================

export const airboat = {
  hull: () => {
    const PAINT = '#ffffff'; // repaintable outer hull
    const DECK = '#4b5563';
    const TRIM = '#1f2937';
    const CAGE = '#cbd5e1';
    const SEAT = '#d97706';
    const ENGINE = '#374151';
    const METAL = '#94a3b8';
    const COOLER = '#e11d48';
    const CREAM = '#f1ece1';
    const ROPE = '#c2a26b';
    const HORN = '#eab308';

    const parts = [
      // Main flat-bottomed hull & upward-sloped tapered bow (repaintable)
      shaped(2.2, 0.42, 3.6, 0, 0.21, -0.5, PAINT, (x, y, z) => [
        x * (y < 0 ? 0.92 : 1),
        y,
        z,
      ]),
      shaped(2.2, 0.44, 1.45, 0, 0.26, 2.0, PAINT, (x, y, z) => [
        x * (z > 0 ? 0.68 : 1) * (y < 0 ? 0.92 : 1),
        y < 0 && z > 0 ? y + 0.26 : y + (z > 0 ? 0.14 : 0),
        z,
      ]),
      // Non-slip deck floor, gunwales & transom
      box(1.94, 0.08, 3.7, 0, 0.42, -0.35, DECK),
      box(0.14, 0.16, 3.8, -1.03, 0.48, -0.4, TRIM),
      box(0.14, 0.16, 3.8, 1.03, 0.48, -0.4, TRIM),
      box(2.16, 0.22, 0.16, 0, 0.48, -2.26, TRIM),
      box(1.5, 0.12, 0.45, 0, 0.56, 2.25, TRIM),

      // Front passenger bench
      box(0.12, 0.34, 0.42, -0.68, 0.62, 0.85, METAL),
      box(0.12, 0.34, 0.42, 0.68, 0.62, 0.85, METAL),
      box(1.56, 0.08, 0.48, 0, 0.8, 0.85, TRIM),
      box(1.48, 0.1, 0.42, 0, 0.88, 0.85, SEAT),

      // Raised driver seat on steel tube frame
      strut(-0.42, 0.44, -0.42, -0.32, 1.18, -0.52, 0.07, METAL),
      strut(0.42, 0.44, -0.42, 0.32, 1.18, -0.52, 0.07, METAL),
      strut(-0.42, 0.44, -0.95, -0.32, 1.18, -0.88, 0.07, METAL),
      strut(0.42, 0.44, -0.95, 0.32, 1.18, -0.88, 0.07, METAL),
      box(0.74, 0.08, 0.54, 0, 1.2, -0.7, TRIM),
      box(0.68, 0.12, 0.48, 0, 1.29, -0.7, SEAT),
      box(0.68, 0.54, 0.12, 0, 1.56, -0.9, SEAT, -0.14, 0, 0),
      // Steering stick on left side of driver seat
      box(0.05, 0.58, 0.05, -0.44, 1.42, -0.56, TRIM, 0.25, 0, 0),
      box(0.08, 0.14, 0.08, -0.44, 1.68, -0.48, COOLER),

      // Engine block, valve covers, exhaust stacks & fan pylon
      box(0.62, 0.48, 0.68, 0, 0.72, -1.55, ENGINE),
      box(0.24, 0.14, 0.56, -0.26, 0.98, -1.55, COOLER, 0, 0, 0.35),
      box(0.24, 0.14, 0.56, 0.26, 0.98, -1.55, COOLER, 0, 0, -0.35),
      cyl(0.05, 0.05, 0.55, 6, -0.38, 1.05, -1.65, METAL, -0.2, 0.15),
      cyl(0.05, 0.05, 0.55, 6, 0.38, 1.05, -1.65, METAL, -0.2, -0.15),
      box(0.22, 0.62, 0.24, 0, 1.24, -1.6, ENGINE),

      // Accessories: retro cooler box, bow horn & rope coil
      box(0.64, 0.38, 0.42, -0.56, 0.64, 0.02, COOLER),
      box(0.66, 0.08, 0.44, -0.56, 0.85, 0.02, CREAM),
      box(0.65, 0.06, 0.43, -0.56, 0.66, 0.02, CREAM),
      cyl(0.03, 0.11, 0.28, 6, 0.66, 0.68, 1.98, HORN, -PI / 2, 0),
      box(0.06, 0.14, 0.08, 0.66, 0.58, 1.92, TRIM),
      cyl(0.22, 0.22, 0.07, 6, -0.36, 0.54, 1.72, ROPE),
      cyl(0.16, 0.18, 0.07, 6, -0.36, 0.61, 1.72, ROPE),
    ];

    // Big caged fan shroud (octagonal outer ring + 4 radial struts + front guard ring)
    const cx = 0;
    const cy = 1.55;
    const cz = -1.72;
    const r = 0.84;
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      parts.push(
        box(0.08, 0.72, 0.32, cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz, CAGE, 0, 0, a)
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 4;
      parts.push(box(0.04, r * 2, 0.04, cx, cy, cz + 0.15, CAGE, 0, 0, a));
      parts.push(box(0.04, r * 2, 0.04, cx, cy, cz - 0.15, CAGE, 0, 0, a));
    }

    return merge(parts);
  },

  // Spinning fan blades, pivot at hub [0, 0, 0]
  fan: () => {
    const HUB = '#e11d48';
    const BLADE = '#1e293b';
    const parts = [cyl(0.11, 0.13, 0.18, 6, 0, 0, 0, HUB, PI / 2, 0)];
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * PI) / 3;
      const bx = Math.cos(a) * 0.4;
      const by = Math.sin(a) * 0.4;
      parts.push(box(0.72, 0.14, 0.03, bx, by, 0, BLADE, 0.24, 0, a));
    }
    return merge(parts);
  },

  // Twin rudders linked by tie-bar, pivot at hinge line [0, 0, 0]
  rudders: () => {
    const FIN = '#f59e0b';
    const ROD = '#94a3b8';
    const parts = [
      box(0.84, 0.05, 0.05, 0, -0.45, -0.18, ROD),
    ];
    for (const sx of [-0.38, 0.38]) {
      parts.push(cyl(0.03, 0.03, 1.3, 5, sx, 0, 0, ROD));
      parts.push(
        shaped(0.06, 1.2, 0.44, sx, 0, -0.22, FIN, (x, y, z) => [
          x * (z < 0 ? 0.5 : 1),
          y,
          z,
        ])
      );
    }
    return merge(parts);
  },

  fanAt: [0, 1.55, -1.72],
  ruddersAt: [0, 1.55, -2.02],
};

export function airboatGlow() {
  return merge([
    box(0.1, 0.08, 0.12, -0.82, 0.62, 2.08, '#ff2038'), // port red nav
    box(0.1, 0.08, 0.12, 0.82, 0.62, 2.08, '#22ff66'),  // starboard green nav
    box(0.1, 0.1, 0.1, 0, 2.44, -1.72, '#fff5cc'),      // top stern beacon
    box(0.24, 0.14, 0.08, 0, 0.64, 2.52, '#fff9d6'),    // bow headlight
  ]);
}

// ============================================================================
// STRUCTURES
// ============================================================================

export function trestleSegment() {
  const DECK = '#6b5b4b';
  const TIMBER = '#5c4028';
  const DARK_WOOD = '#422c1b';
  const RAIL = '#7c5a3c';
  const STRIPE = '#f2c94c';

  const parts = [
    // Two-lane road deck (8 m wide × 10 m long, top at y = 1.8)
    box(8.0, 0.28, 10.0, 0, 1.66, 0, DECK),
    // Dashed centre line (tiles seamlessly at 10 m)
    box(0.16, 0.03, 2.8, 0, 1.81, -2.5, STRIPE),
    box(0.16, 0.03, 2.8, 0, 1.81, 2.5, STRIPE),
    // Timber curbs & under-deck stringers
    box(0.32, 0.22, 10.0, -3.84, 1.91, 0, DARK_WOOD),
    box(0.32, 0.22, 10.0, 3.84, 1.91, 0, DARK_WOOD),
    box(0.34, 0.36, 10.0, -2.6, 1.34, 0, TIMBER),
    box(0.34, 0.36, 10.0, 2.6, 1.34, 0, TIMBER),
    // Continuous timber guard rails
    box(0.16, 0.16, 10.0, -3.88, 2.65, 0, RAIL),
    box(0.16, 0.16, 10.0, 3.88, 2.65, 0, RAIL),
  ];

  // Two trestle bents (at z = -2.5, +2.5 for uniform 5 m spacing when tiled)
  for (const bz of [-2.5, 2.5]) {
    parts.push(box(7.8, 0.32, 0.36, 0, 1.04, bz, DARK_WOOD)); // cross-cap
    parts.push(strut(-3.0, 0.0, bz, 3.0, 0.96, bz, 0.16, TIMBER)); // sway brace
    for (const bx of [-3.1, 0, 3.1]) {
      parts.push(box(0.34, 1.6, 0.34, bx, 0.2, bz, DARK_WOOD)); // pilings down to y = -0.6
    }
    for (const sx of [-3.88, 3.88]) {
      parts.push(box(0.18, 0.96, 0.18, sx, 2.38, bz, TIMBER)); // guardrail posts
    }
  }

  return merge(parts);
}

export function trestleLamp() {
  const POLE = '#3f474e';
  const HOOD = '#283036';
  return merge([
    box(0.32, 0.16, 0.32, 0, 0.08, 0, HOOD),
    cyl(0.08, 0.11, 4.1, 6, 0, 2.15, 0, POLE),
    box(1.15, 0.09, 0.09, 0.52, 4.15, 0, POLE),
    box(0.65, 0.07, 0.07, 0.26, 3.86, 0, POLE, 0, 0, 0.52),
    box(0.42, 0.14, 0.28, 0.98, 4.1, 0, HOOD),
  ]);
}

export function trestleLampGlow() {
  return merge([box(0.34, 0.14, 0.22, 0.98, 3.98, 0, '#ffcf70')]);
}

export function boardwalkSegment() {
  const PLANK_A = '#9c7852';
  const PLANK_B = '#8a6845';
  const POST = '#6b4d32';
  const RAIL = '#8f6c47';

  const parts = [
    // Longitudinal stringers at y = 1.06 (deck top at y = 1.2)
    box(0.16, 0.2, 6.0, -0.95, 1.06, 0, POST),
    box(0.16, 0.2, 6.0, 0.95, 1.06, 0, POST),
    // Continuous top & mid railings
    box(0.1, 0.09, 6.0, -1.2, 2.18, 0, RAIL),
    box(0.1, 0.09, 6.0, 1.2, 2.18, 0, RAIL),
    box(0.08, 0.08, 6.0, -1.2, 1.68, 0, RAIL),
    box(0.08, 0.08, 6.0, 1.2, 1.68, 0, RAIL),
  ];

  // 8 grouped deck planks with visible shadow gaps
  for (let i = 0; i < 8; i++) {
    const pz = -2.625 + i * 0.75;
    parts.push(box(2.5, 0.09, 0.68, 0, 1.16, pz, i % 2 ? PLANK_A : PLANK_B));
  }

  // 4 pilings & 4 railing posts (at z = -1.5, +1.5 for uniform 3 m spacing when tiled)
  for (const bz of [-1.5, 1.5]) {
    for (const sx of [-1.02, 1.02]) {
      parts.push(box(0.18, 1.5, 0.18, sx, 0.35, bz, POST)); // pilings down to y = -0.4
    }
    for (const sx of [-1.2, 1.2]) {
      parts.push(box(0.12, 1.1, 0.12, sx, 1.72, bz, POST));
    }
  }

  return merge(parts);
}

// 90° corner piece: open on -Z and +X; railings on -X and +Z outer edges.
export function boardwalkCorner() {
  const PLANK_A = '#9c7852';
  const PLANK_B = '#8a6845';
  const POST = '#6b4d32';
  const RAIL = '#8f6c47';

  const parts = [
    // Cross stringers
    box(2.3, 0.2, 0.16, 0, 1.06, -0.95, POST),
    box(2.3, 0.2, 0.16, 0, 1.06, 0.95, POST),
    // Outer railings (-X and +Z edges)
    box(0.1, 0.09, 2.5, -1.2, 2.18, 0, RAIL),
    box(0.08, 0.08, 2.5, -1.2, 1.68, 0, RAIL),
    box(2.5, 0.09, 0.1, 0, 2.18, 1.2, RAIL),
    box(2.5, 0.08, 0.08, 0, 1.68, 1.2, RAIL),
    // 4 railing posts (3 outer + 1 inner corner bollard)
    box(0.12, 1.1, 0.12, -1.2, 1.72, -1.18, POST),
    box(0.12, 1.1, 0.12, -1.2, 1.72, 1.2, POST),
    box(0.12, 1.1, 0.12, 1.18, 1.72, 1.2, POST),
    box(0.12, 1.1, 0.12, 1.18, 1.72, -1.18, POST),
  ];

  for (let i = 0; i < 5; i++) {
    const pz = -1.0 + i * 0.5;
    parts.push(box(2.5, 0.09, 0.44, 0, 1.16, pz, i % 2 ? PLANK_A : PLANK_B));
  }
  for (const sx of [-1.02, 1.02]) {
    for (const sz of [-1.02, 1.02]) {
      parts.push(box(0.18, 1.5, 0.18, sx, 0.35, sz, POST));
    }
  }

  return merge(parts);
}

// Stair-down piece: connects y = 1.2 at -Z (-1.5) down to y = 0 at +Z (+1.5).
export function boardwalkStairs() {
  const PLANK = '#9c7852';
  const POST = '#6b4d32';
  const RAIL = '#8f6c47';

  const parts = [
    // Two sloped stringers & support pilings
    strut(-1.02, 0.0, 1.45, -1.02, 1.1, -1.45, 0.18, POST),
    strut(1.02, 0.0, 1.45, 1.02, 1.1, -1.45, 0.18, POST),
    box(0.18, 1.2, 0.18, -1.02, 0.45, -1.35, POST),
    box(0.18, 1.2, 0.18, 1.02, 0.45, -1.35, POST),
    // Posts & sloped handrails
    box(0.12, 1.05, 0.12, -1.2, 1.68, -1.4, POST),
    box(0.12, 1.05, 0.12, 1.2, 1.68, -1.4, POST),
    box(0.12, 1.05, 0.12, -1.2, 0.52, 1.4, POST),
    box(0.12, 1.05, 0.12, 1.2, 0.52, 1.4, POST),
    strut(-1.2, 1.02, 1.4, -1.2, 2.18, -1.4, 0.09, RAIL),
    strut(1.2, 1.02, 1.4, 1.2, 2.18, -1.4, 0.09, RAIL),
    strut(-1.2, 0.56, 1.4, -1.2, 1.68, -1.4, 0.07, RAIL),
    strut(1.2, 0.56, 1.4, 1.2, 1.68, -1.4, 0.07, RAIL),
  ];

  // 6 chunky timber steps
  for (let i = 0; i < 6; i++) {
    const ty = 1.08 - i * 0.2;
    const tz = -1.25 + i * 0.5;
    parts.push(box(2.42, 0.1, 0.46, 0, ty, tz, PLANK));
  }

  return merge(parts);
}

// Retro 1980s wooden ranger outpost on stilts (~12 × 8 m + ramp + side dock).
// Open interior: front (+Z) and dock-side (+X) doorways are open gaps.
export function rangerOutpost() {
  const STILT = '#563c26';
  const DECK = '#8c6946';
  const WALL = '#b88b5a';
  const TRIM = '#4a3220';
  const ROOF = '#2a6f63';     // retro 80s park teal tin roof
  const SCREEN = '#1c262e';
  const SIGN = '#d6b483';
  const POLE = '#cbd5e1';
  const FLAG_A = '#14b8a6';
  const FLAG_B = '#f97316';
  const GOLD = '#eab308';
  const LAMP = '#24292e';

  const parts = [
    // Main elevated floor (12 × 8 m, top at y = 1.2)
    box(12.0, 0.22, 8.0, 0, 1.09, 0, DECK),
    // Deck perimeter fascia
    box(12.16, 0.26, 0.16, 0, 1.06, 4.04, TRIM),
    box(12.16, 0.26, 0.16, 0, 1.06, -4.04, TRIM),
    box(0.16, 0.26, 8.0, -6.04, 1.06, 0, TRIM),
    box(0.16, 0.26, 8.0, 6.04, 1.06, 0, TRIM),

    // Cross-bracing under stilts
    strut(-5.5, 0.0, 3.6, -2.0, 0.98, 3.6, 0.14, STILT),
    strut(2.0, 0.0, 3.6, 5.5, 0.98, 3.6, 0.14, STILT),
    strut(-5.5, 0.0, -3.6, -2.0, 0.98, -3.6, 0.14, STILT),
    strut(2.0, 0.0, -3.6, 5.5, 0.98, -3.6, 0.14, STILT),

    // Cabin walls (8.4 × 5.2 m, y = 1.2 to 4.0) — OPEN INTERIOR with door gaps
    // Front wall (+Z = 2.6): 1.5 m door gap centred at x = 0
    box(3.45, 2.8, 0.22, -2.475, 2.6, 2.6, WALL),
    box(3.45, 2.8, 0.22, 2.475, 2.6, 2.6, WALL),
    box(1.5, 0.6, 0.22, 0, 3.7, 2.6, WALL),
    box(0.12, 2.24, 0.28, -0.75, 2.32, 2.6, TRIM),
    box(0.12, 2.24, 0.28, 0.75, 2.32, 2.6, TRIM),

    // East wall (+X = 4.2, faces side dock): 1.3 m door gap centred at z = 0
    box(0.22, 2.8, 1.95, 4.2, 2.6, -1.625, WALL),
    box(0.22, 2.8, 1.95, 4.2, 2.6, 1.625, WALL),
    box(0.22, 0.6, 1.3, 4.2, 3.7, 0, WALL),

    // Back wall (-Z = -2.6) & West wall (-X = -4.2)
    box(8.62, 2.8, 0.22, 0, 2.6, -2.6, WALL),
    box(0.22, 2.8, 5.2, -4.2, 2.6, 0, WALL),

    // Pitched overhanging roof (covers cabin + wrap-around porch)
    box(13.2, 0.18, 5.2, 0, 4.78, 2.28, ROOF, 0.3, 0, 0),
    box(13.2, 0.18, 5.2, 0, 4.78, -2.28, ROOF, -0.3, 0, 0),
    box(13.3, 0.22, 0.34, 0, 5.56, 0, TRIM), // ridge cap
    // Triangular gable end fills (east & west)
    shaped(0.24, 1.5, 5.2, -4.2, 4.75, 0, WALL, (x, y, z) => [
      x,
      y,
      z * (y > 0 ? 0.04 : 1),
    ]),
    shaped(0.24, 1.5, 5.2, 4.2, 4.75, 0, WALL, (x, y, z) => [
      x,
      y,
      z * (y > 0 ? 0.04 : 1),
    ]),
    // Porch roof perimeter eaves beams
    box(12.2, 0.22, 0.22, 0, 3.92, 3.88, TRIM),
    box(12.2, 0.22, 0.22, 0, 3.92, -3.88, TRIM),
    box(0.22, 0.22, 7.9, -5.88, 3.92, 0, TRIM),
    box(0.22, 0.22, 7.9, 5.88, 3.92, 0, TRIM),
    // Exposed rafters
    box(0.18, 0.22, 8.2, -2.4, 4.12, 0, TRIM),
    box(0.18, 0.22, 8.2, 2.4, 4.12, 0, TRIM),

    // Carved wooden sign board (blank block mounted above front porch entry)
    box(4.2, 0.92, 0.18, 0, 4.28, 4.12, TRIM),
    box(3.96, 0.72, 0.22, 0, 4.28, 4.16, SIGN),
    box(0.14, 0.45, 0.14, -1.6, 3.78, 4.02, TRIM),
    box(0.14, 0.45, 0.14, 1.6, 3.78, 4.02, TRIM),

    // Wrap-around porch railings (open at front ramp x = -3.4..-1.4 and east dock stairs z = -0.8..+0.8)
    box(2.3, 0.1, 0.1, -4.75, 2.15, 3.88, TRIM),
    box(7.3, 0.1, 0.1, 2.25, 2.15, 3.88, TRIM),
    box(11.76, 0.1, 0.1, 0, 2.15, -3.88, TRIM),
    box(0.1, 0.1, 7.76, -5.88, 2.15, 0, TRIM),
    box(0.1, 0.1, 3.0, 5.88, 2.15, -2.38, TRIM),
    box(0.1, 0.1, 3.0, 5.88, 2.15, 2.38, TRIM),
    // Lower mid rails
    box(2.3, 0.08, 0.08, -4.75, 1.68, 3.88, DECK),
    box(7.3, 0.08, 0.08, 2.25, 1.68, 3.88, DECK),
    box(11.76, 0.08, 0.08, 0, 1.68, -3.88, DECK),
    box(0.08, 0.08, 7.76, -5.88, 1.68, 0, DECK),

    // Wooden entrance ramp on front-left (+Z = 4.0 to 7.4, rising from y = 0 to 1.2)
    box(2.1, 0.14, 3.6, -2.4, 0.56, 5.7, DECK, 0.34, 0, 0),
    strut(-3.36, 0.0, 7.4, -3.36, 1.1, 4.0, 0.14, STILT),
    strut(-1.44, 0.0, 7.4, -1.44, 1.1, 4.0, 0.14, STILT),
    strut(-3.42, 0.16, 7.4, -3.42, 1.26, 4.0, 0.1, TRIM),
    strut(-1.38, 0.16, 7.4, -1.38, 1.26, 4.0, 0.1, TRIM),
    box(0.12, 1.0, 0.12, -3.42, 0.5, 7.35, TRIM),
    box(0.12, 1.0, 0.12, -1.38, 0.5, 7.35, TRIM),
    box(0.12, 1.0, 0.12, -3.42, 1.1, 5.65, TRIM),
    box(0.12, 1.0, 0.12, -1.38, 1.1, 5.65, TRIM),
    strut(-3.42, 0.98, 7.35, -3.42, 2.15, 3.92, 0.09, TRIM),
    strut(-1.38, 0.98, 7.35, -1.38, 2.15, 3.92, 0.09, TRIM),

    // Flagpole & Sawgrass Key pennant (front-right)
    box(0.54, 0.24, 0.54, 4.8, 0.12, 5.2, '#8b8f94'),
    cyl(0.06, 0.09, 7.2, 6, 4.8, 3.72, 5.2, POLE),
    box(0.18, 0.18, 0.18, 4.8, 7.42, 5.2, GOLD),
    box(1.45, 0.45, 0.06, 5.56, 6.95, 5.2, FLAG_A),
    box(1.45, 0.4, 0.06, 5.56, 6.53, 5.2, FLAG_B),

    // Small wooden dock beside outpost (+X side, y = 0.45 waterline height)
    box(4.2, 0.16, 3.6, 8.1, 0.42, 0, DECK),
    box(4.2, 0.2, 0.16, 8.1, 0.28, -1.6, STILT),
    box(4.2, 0.2, 0.16, 8.1, 0.28, 1.6, STILT),
    box(0.28, 0.12, 0.12, 9.85, 0.56, -1.4, TRIM), // mooring cleats
    box(0.28, 0.12, 0.12, 9.85, 0.56, 1.4, TRIM),
    // 3 connecting steps from porch (y = 1.2) down to side dock (y = 0.45)
    box(0.45, 0.1, 1.5, 6.18, 1.0, 0, DECK),
    box(0.45, 0.1, 1.5, 6.56, 0.78, 0, DECK),
    box(0.45, 0.1, 1.5, 6.94, 0.56, 0, DECK),
    strut(7.1, 0.45, -0.72, 6.0, 1.15, -0.72, 0.14, STILT),
    strut(7.1, 0.45, 0.72, 6.0, 1.15, 0.72, 0.14, STILT),

    // Porch lantern housings
    box(0.24, 0.14, 0.24, -1.05, 3.55, 2.86, LAMP),
    box(0.24, 0.14, 0.24, 1.05, 3.55, 2.86, LAMP),
    box(0.24, 0.14, 0.24, 4.46, 3.55, 0.92, LAMP),
  ];

  // 12 timber stilts under main deck
  for (const sx of [-5.5, -1.85, 1.85, 5.5]) {
    for (const sz of [-3.6, 0, 3.6]) {
      parts.push(box(0.28, 1.5, 0.28, sx, 0.25, sz, STILT));
    }
  }

  // 12 porch roof support posts
  const postCoords = [
    [-5.88, 3.88], [-3.42, 3.88], [-1.38, 3.88], [2.4, 3.88], [5.88, 3.88],
    [-5.88, -3.88], [-2.0, -3.88], [2.0, -3.88], [5.88, -3.88],
    [-5.88, 0], [5.88, -1.0], [5.88, 1.0],
  ];
  for (const [px, pz] of postCoords) {
    parts.push(box(0.18, 2.75, 0.18, px, 2.58, pz, TRIM));
  }

  // 6 dock mooring pilings
  for (const dx of [6.4, 8.2, 10.0]) {
    for (const dz of [-1.72, 1.72]) {
      parts.push(box(0.24, 1.65, 0.24, dx, 0.35, dz, STILT));
    }
  }

  // 5 screened windows (2 front, 2 back, 1 west)
  const addWindowZ = (wx, wz, dir) => {
    parts.push(box(1.45, 1.12, 0.08, wx, 2.65, wz + dir * 0.11, SCREEN));
    parts.push(box(1.62, 0.1, 0.18, wx, 2.08, wz + dir * 0.13, TRIM));
    parts.push(box(1.62, 0.1, 0.18, wx, 3.22, wz + dir * 0.13, TRIM));
    parts.push(box(0.08, 1.12, 0.12, wx, 2.65, wz + dir * 0.13, TRIM));
  };
  addWindowZ(-2.5, 2.6, 1);
  addWindowZ(2.5, 2.6, 1);
  addWindowZ(-2.2, -2.6, -1);
  addWindowZ(2.2, -2.6, -1);
  // West window
  parts.push(box(0.08, 1.12, 1.65, -4.31, 2.65, 0, SCREEN));
  parts.push(box(0.18, 0.1, 1.82, -4.33, 2.08, 0, TRIM));
  parts.push(box(0.18, 0.1, 1.82, -4.33, 3.22, 0, TRIM));
  parts.push(box(0.12, 1.12, 0.08, -4.33, 2.65, 0, TRIM));

  return merge(parts);
}

export function outpostGlow() {
  const LAMP_GLOW = '#ffd166';
  const WIN_GLOW = '#ffe49e';
  return merge([
    // Porch lantern bulbs
    box(0.18, 0.2, 0.18, -1.05, 3.38, 2.86, LAMP_GLOW),
    box(0.18, 0.2, 0.18, 1.05, 3.38, 2.86, LAMP_GLOW),
    box(0.18, 0.2, 0.18, 4.46, 3.38, 0.92, LAMP_GLOW),
    // Soft warm glow behind screened windows
    box(1.36, 1.0, 0.04, -2.5, 2.65, 2.74, WIN_GLOW),
    box(1.36, 1.0, 0.04, 2.5, 2.65, 2.74, WIN_GLOW),
    box(1.36, 1.0, 0.04, -2.2, 2.65, -2.74, WIN_GLOW),
    box(1.36, 1.0, 0.04, 2.2, 2.65, -2.74, WIN_GLOW),
    box(0.04, 1.0, 1.54, -4.34, 2.65, 0, WIN_GLOW),
  ]);
}

// 20 m timber lattice firewatch tower with zig-zag internal stair,
// top lookout cabin with 360° windows, wrap-around walkway & coin telescope.
export function firewatchTower() {
  const CONCRETE = '#94a3b8';
  const TIMBER = '#6e4e32';
  const DARK_WOOD = '#4a3320';
  const DECK = '#91704d';
  const CABIN = '#c29968';
  const ROOF = '#2a6f63';
  const GLASS = '#1e303c';
  const METAL = '#cbd5e1';
  const SCOPE = '#0ea5e9';

  const H = 16.5;
  const TIERS = 5;
  const stepH = H / TIERS; // 3.3 m per tier
  const halfAt = (y) => 2.7 - (0.9 * y) / H;

  const parts = [];

  // 4 concrete footings & battered timber corner legs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push(box(0.7, 0.45, 0.7, sx * 2.7, 0.22, sz * 2.7, CONCRETE));
      parts.push(
        strut(sx * 2.7, 0.2, sz * 2.7, sx * 1.8, H, sz * 1.8, 0.28, DARK_WOOD)
      );
    }
  }

  // 5 structural lattice tiers (horizontal girts + full X-bracing on all 4 faces)
  for (let i = 0; i < TIERS; i++) {
    const y0 = i * stepH;
    const y1 = (i + 1) * stepH;
    const r0 = halfAt(y0);
    const r1 = halfAt(y1);

    // Horizontal girts at top of tier
    parts.push(box(r1 * 2, 0.18, 0.18, 0, y1, r1, TIMBER));
    parts.push(box(r1 * 2, 0.18, 0.18, 0, y1, -r1, TIMBER));
    parts.push(box(0.18, 0.18, r1 * 2, -r1, y1, 0, TIMBER));
    parts.push(box(0.18, 0.18, r1 * 2, r1, y1, 0, TIMBER));

    // X-braces on +Z, -Z, -X, +X faces
    parts.push(strut(-r0, y0, r0, r1, y1, r1, 0.12, TIMBER));
    parts.push(strut(r0, y0, r0, -r1, y1, r1, 0.12, TIMBER));
    parts.push(strut(-r0, y0, -r0, r1, y1, -r1, 0.12, TIMBER));
    parts.push(strut(r0, y0, -r0, -r1, y1, -r1, 0.12, TIMBER));
    parts.push(strut(-r0, y0, -r0, -r1, y1, r1, 0.12, TIMBER));
    parts.push(strut(-r0, y0, r0, -r1, y1, -r1, 0.12, TIMBER));
    parts.push(strut(r0, y0, -r0, r1, y1, r1, 0.12, TIMBER));
    parts.push(strut(r0, y0, r0, r1, y1, -r1, 0.12, TIMBER));
  }

  // Internal zig-zag stairs spiraling up inside the lattice (5 flights + 4 landings)
  const flights = [
    { ax: -1.2, az: -1.2, bx: 1.2, bz: -1.2, lx: 1.2, lz: -1.2 },
    { ax: 1.2, az: -1.2, bx: 1.2, bz: 1.2, lx: 1.2, lz: 1.2 },
    { ax: 1.2, az: 1.2, bx: -1.2, bz: 1.2, lx: -1.2, lz: 1.2 },
    { ax: -1.2, az: 1.2, bx: -1.2, bz: -1.2, lx: -1.2, lz: -1.2 },
    { ax: -1.1, az: -1.1, bx: 1.1, bz: -1.1, lx: null, lz: null },
  ];
  for (let i = 0; i < TIERS; i++) {
    const f = flights[i];
    const y0 = i * stepH;
    const y1 = (i + 1) * stepH;
    const alongX = Math.abs(f.bx - f.ax) > 0.1;

    // Sloped central stringer & inner handrail
    parts.push(strut(f.ax, y0, f.az, f.bx, y1, f.bz, 0.16, DARK_WOOD));
    parts.push(strut(f.ax, y0 + 0.95, f.az, f.bx, y1 + 0.95, f.bz, 0.08, TIMBER));

    // 6 chunky stair treads per flight
    for (let s = 0; s < 6; s++) {
      const t = (s + 0.5) / 6;
      const tx = f.ax + (f.bx - f.ax) * t;
      const ty = y0 + stepH * t;
      const tz = f.az + (f.bz - f.az) * t;
      parts.push(
        box(alongX ? 0.36 : 0.85, 0.09, alongX ? 0.85 : 0.36, tx, ty, tz, DECK)
      );
    }

    // Intermediate landing platform
    if (f.lx !== null) {
      parts.push(box(1.15, 0.14, 1.15, f.lx, y1, f.lz, DECK));
    }
  }

  // Wrap-around catwalk deck (5.2 × 5.2 m at y = 16.5, with stair hatch on -Z edge)
  parts.push(box(5.2, 0.2, 4.1, 0, H + 0.1, 0.55, DECK));
  parts.push(box(1.75, 0.2, 1.1, -1.72, H + 0.1, -2.05, DECK));
  parts.push(box(1.75, 0.2, 1.1, 1.72, H + 0.1, -2.05, DECK));

  // Catwalk railing (8 posts + 8 top/mid rails around ±2.52 m)
  const railPosts = [
    [-2.52, -2.52], [0, -2.52], [2.52, -2.52],
    [-2.52, 0], [2.52, 0],
    [-2.52, 2.52], [0, 2.52], [2.52, 2.52],
  ];
  for (const [rx, rz] of railPosts) {
    parts.push(box(0.11, 1.08, 0.11, rx, H + 0.72, rz, DARK_WOOD));
  }
  for (const ry of [H + 1.22, H + 0.72]) {
    parts.push(box(5.12, 0.08, 0.08, 0, ry, 2.52, TIMBER));
    parts.push(box(5.12, 0.08, 0.08, 0, ry, -2.52, TIMBER));
    parts.push(box(0.08, 0.08, 5.12, -2.52, ry, 0, TIMBER));
    parts.push(box(0.08, 0.08, 5.12, 2.52, ry, 0, TIMBER));
  }

  // Lookout cabin on top (3.2 × 3.2 m, 360° wrap-around windows)
  parts.push(
    // Lower knee walls
    box(3.2, 1.05, 0.18, 0, H + 0.72, 1.56, CABIN),
    box(3.2, 1.05, 0.18, 0, H + 0.72, -1.56, CABIN),
    box(0.18, 1.05, 3.0, -1.56, H + 0.72, 0, CABIN),
    box(0.18, 1.05, 3.0, 1.56, H + 0.72, 0, CABIN),
    // Tinted panoramic glass core
    box(3.04, 1.22, 3.04, 0, H + 1.85, 0, GLASS),
    // Upper lintel fascia
    box(3.32, 0.34, 0.2, 0, H + 2.62, 1.58, CABIN),
    box(3.32, 0.34, 0.2, 0, H + 2.62, -1.58, CABIN),
    box(0.2, 0.34, 3.16, -1.58, H + 2.62, 0, CABIN),
    box(0.2, 0.34, 3.16, 1.58, H + 2.62, 0, CABIN),
    // Overhanging hipped roof + soffit + lightning rod
    box(4.6, 0.14, 4.6, 0, H + 2.82, 0, DARK_WOOD),
    shaped(4.7, 1.35, 4.7, 0, H + 3.55, 0, ROOF, (x, y, z) => [
      x * (y > 0 ? 0.12 : 1),
      y,
      z * (y > 0 ? 0.12 : 1),
    ]),
    box(0.6, 0.18, 0.6, 0, H + 4.25, 0, DARK_WOOD),
    cyl(0.03, 0.05, 1.15, 5, 0, H + 4.82, 0, METAL)
  );

  // 8 window mullions (4 corners + 4 mid-wall)
  const mullions = [
    [-1.56, -1.56], [1.56, -1.56], [-1.56, 1.56], [1.56, 1.56],
    [0, 1.56], [0, -1.56], [-1.56, 0], [1.56, 0],
  ];
  for (const [mx, mz] of mullions) {
    parts.push(box(0.14, 1.28, 0.14, mx, H + 1.85, mz, DARK_WOOD));
  }

  // Coin-operated tourist telescope on front-right catwalk corner
  parts.push(
    box(0.32, 0.08, 0.32, 2.08, H + 0.24, 2.08, METAL),
    cyl(0.06, 0.08, 1.15, 6, 2.08, H + 0.85, 2.08, METAL),
    box(0.22, 0.26, 0.18, 2.08, H + 1.32, 2.08, SCOPE),
    cyl(0.08, 0.1, 0.56, 6, 2.08, H + 1.52, 2.18, METAL, PI / 2 + 0.12, 0),
    box(0.14, 0.08, 0.12, 2.08, H + 1.62, 2.04, DARK_WOOD)
  );

  return merge(parts);
}

export function firewatchTowerGlow() {
  const H = 16.5;
  const WIN = '#ffe082';
  return merge([
    box(2.86, 1.08, 0.05, 0, H + 1.85, 1.54, WIN),
    box(2.86, 1.08, 0.05, 0, H + 1.85, -1.54, WIN),
    box(0.05, 1.08, 2.86, -1.54, H + 1.85, 0, WIN),
    box(0.05, 1.08, 2.86, 1.54, H + 1.85, 0, WIN),
    box(0.18, 0.22, 0.18, 0, H + 5.42, 0, '#ff2438'), // red roof aviation beacon
  ]);
}

// ============================================================================
// PLANTS & TERRAIN DRESSING (INSTANCED)
// ============================================================================

function buildSawgrass(seedOffset) {
  const GREEN_A = '#7ea83e';
  const GREEN_B = '#a8b842';
  const GOLD = '#c9b44a';
  const blades = [
    { x: 0.0, z: 0.0, h: 1.38, leanX: 0.18, leanZ: 0.12, col: GOLD },
    { x: -0.18, z: 0.12, h: 1.18, leanX: -0.42, leanZ: 0.25, col: GREEN_A },
    { x: 0.2, z: 0.14, h: 1.12, leanX: 0.44, leanZ: 0.24, col: GREEN_B },
    { x: -0.14, z: -0.18, h: 1.24, leanX: -0.32, leanZ: -0.38, col: GREEN_B },
    { x: 0.16, z: -0.16, h: 1.06, leanX: 0.35, leanZ: -0.36, col: GREEN_A },
  ];
  const parts = blades.map((b, i) => {
    const s = seedOffset * (i % 2 ? -1 : 1);
    return shaped(0.16, b.h, 0.05, b.x, b.h * 0.5, b.z, b.col, (x, y, z) => [
      x * (y > 0 ? 0.18 : 1) + (y > 0 ? b.leanX + s : 0),
      y,
      z * (y > 0 ? 0.25 : 1) + (y > 0 ? b.leanZ - s : 0),
    ]);
  });
  return merge(parts);
}

export function sawgrassClump() {
  return buildSawgrass(0);
}

export function sawgrassClumpB() {
  return buildSawgrass(0.14);
}

export function cattails() {
  const STALK = '#4f7a32';
  const LEAF = '#69943d';
  const HEAD = '#5c3318';
  return merge([
    box(0.06, 1.72, 0.06, -0.12, 0.86, 0.05, STALK, 0.05, 0, 0.08),
    box(0.06, 1.54, 0.06, 0.16, 0.77, -0.06, STALK, -0.06, 0, -0.07),
    box(0.14, 0.38, 0.14, -0.18, 1.48, 0.09, HEAD, 0.05, 0, 0.08),
    box(0.13, 0.34, 0.13, 0.21, 1.32, -0.1, HEAD, -0.06, 0, -0.07),
    shaped(0.15, 1.22, 0.05, 0.02, 0.61, 0.1, LEAF, (x, y, z) => [
      x * (y > 0 ? 0.2 : 1) + (y > 0 ? 0.34 : 0),
      y,
      z + (y > 0 ? 0.22 : 0),
    ]),
  ]);
}

export function lilyPads() {
  const PAD_A = '#3b8c47';
  const PAD_B = '#2f753a';
  const PINK = '#f472b6';
  const CORE = '#fde047';
  return merge([
    // Three stylized flat floating pads at y = 0.03
    shaped(0.76, 0.05, 0.74, -0.22, 0.025, 0.14, PAD_A, (x, y, z) => [
      x * (z > 0 ? 0.85 : 1),
      y,
      z * (x > 0 ? 0.88 : 1),
    ]),
    shaped(0.58, 0.05, 0.56, 0.38, 0.025, -0.18, PAD_B, (x, y, z) => [
      x * (z < 0 ? 0.82 : 1),
      y,
      z,
    ]),
    shaped(0.46, 0.05, 0.44, -0.08, 0.025, -0.44, PAD_A, (x, y, z) => [
      x,
      y,
      z * (x < 0 ? 0.84 : 1),
    ]),
    // Single pink water-lily flower on the main pad
    shaped(0.32, 0.16, 0.32, -0.22, 0.12, 0.14, PINK, (x, y, z) => [
      x * (y < 0 ? 0.45 : 1),
      y,
      z * (y < 0 ? 0.45 : 1),
    ]),
    shaped(0.16, 0.12, 0.16, -0.22, 0.18, 0.14, CORE, (x, y, z) => [
      x * (y > 0 ? 0.65 : 1),
      y,
      z * (y > 0 ? 0.65 : 1),
    ]),
  ]);
}

function buildCypress(lean) {
  const BARK = '#6b5545';
  const KNEE = '#594435';
  const LEAF_A = '#587d3a';
  const LEAF_B = '#6f9144';
  const MOSS = '#9ca886';

  const parts = [
    // Flared fluted buttress base & tall tapering trunk
    cyl(0.46, 1.18, 2.3, 7, 0, 1.1, 0, BARK),
    cyl(0.32, 0.48, 4.4, 6, lean * 0.25, 4.35, 0, BARK, 0, -lean * 0.06),
    cyl(0.16, 0.32, 3.0, 6, lean * 0.55, 7.9, 0, BARK, 0, -lean * 0.05),

    // Spreading upper boughs
    strut(lean * 0.4, 6.2, 0, -1.9 + lean * 0.4, 7.5, 0.6, 0.2, BARK),
    strut(lean * 0.4, 6.5, 0, 2.0 + lean * 0.4, 7.8, -0.5, 0.2, BARK),
    strut(lean * 0.5, 7.4, 0, 0.4 + lean * 0.5, 8.7, 1.8, 0.18, BARK),
    strut(lean * 0.5, 7.2, 0, -0.5 + lean * 0.5, 8.5, -1.7, 0.18, BARK),

    // Flat-topped feathery cypress canopy clusters
    cyl(1.6, 2.1, 1.1, 6, lean * 0.55, 9.6, 0, LEAF_A),
    cyl(1.2, 1.75, 0.95, 6, -1.75 + lean * 0.4, 8.0, 0.65, LEAF_B),
    cyl(1.3, 1.8, 0.95, 6, 1.85 + lean * 0.4, 8.2, -0.55, LEAF_A),
    cyl(1.1, 1.55, 0.9, 6, 0.45 + lean * 0.5, 9.0, 1.65, LEAF_B),
    cyl(1.1, 1.5, 0.9, 6, -0.55 + lean * 0.5, 8.8, -1.55, LEAF_A),

    // Hanging Spanish moss curtains
    shaped(0.36, 1.9, 0.16, -1.6 + lean * 0.4, 6.7, 0.7, MOSS, (x, y, z) => [
      x * (y < 0 ? 0.35 : 1),
      y,
      z,
    ]),
    shaped(0.32, 2.1, 0.16, 1.7 + lean * 0.4, 6.8, -0.45, MOSS, (x, y, z) => [
      x * (y < 0 ? 0.3 : 1),
      y,
      z,
    ]),
    shaped(0.3, 1.7, 0.16, 0.5 + lean * 0.5, 7.7, 1.6, MOSS, (x, y, z) => [
      x * (y < 0 ? 0.35 : 1),
      y,
      z,
    ]),
    shaped(0.28, 1.6, 0.16, -0.4 + lean * 0.5, 7.5, -1.5, MOSS, (x, y, z) => [
      x * (y < 0 ? 0.35 : 1),
      y,
      z,
    ]),
  ];

  // Iconic conical cypress knees sticking up out of the water around the base
  const knees = lean === 0
    ? [
        [1.55, 0.85, 0.55],
        [-1.45, 0.72, 0.88],
        [0.45, 0.65, -1.62],
        [-1.35, 0.95, -1.1],
        [1.75, 0.58, -0.78],
      ]
    : [
        [1.65, 0.9, 0.72],
        [-1.55, 0.68, 0.65],
        [0.25, 0.78, -1.55],
        [-1.2, 0.62, -1.25],
      ];

  for (const [kx, kh, kz] of knees) {
    parts.push(cyl(0, 0.17, kh, 5, kx, kh * 0.5, kz, KNEE));
  }

  return merge(parts);
}

export function cypressA() {
  return buildCypress(0);
}

export function cypressB() {
  return buildCypress(0.65);
}

// Arching mangrove clump: prop roots on the -X bank side, trunk & canopy arching out +X over water.
// Place mirrored on opposite banks to create mangrove boat tunnels.
function buildMangrove(zTwist) {
  const ROOT = '#6e4e35';
  const BARK = '#5c4433';
  const LEAF_A = '#2e6b38';
  const LEAF_B = '#3d8242';

  const parts = [
    // Leaning main trunk rising from root crown and arching over water (+X)
    strut(-1.0, 1.0, 0, 0.2, 2.8, zTwist * 0.3, 0.36, BARK),
    strut(0.2, 2.8, zTwist * 0.3, 2.2, 4.1, zTwist * 0.5, 0.28, BARK),

    // Arching overhead boughs
    strut(0.4, 2.9, zTwist * 0.3, 2.9, 4.4, 1.3 + zTwist * 0.4, 0.2, BARK),
    strut(0.6, 3.0, zTwist * 0.3, 2.6, 4.3, -1.4 + zTwist * 0.4, 0.2, BARK),
    strut(-0.5, 2.1, 0, -1.6, 3.6, 0.5 - zTwist * 0.3, 0.2, BARK),

    // Dense overhanging tunnel canopy
    cyl(1.5, 1.9, 1.3, 6, 2.3, 4.5, zTwist * 0.4, LEAF_A),
    cyl(1.2, 1.6, 1.15, 6, 2.9, 4.4, 1.35 + zTwist * 0.3, LEAF_B),
    cyl(1.2, 1.55, 1.15, 6, 2.5, 4.3, -1.35 + zTwist * 0.3, LEAF_A),
    cyl(1.3, 1.7, 1.2, 6, -0.9, 3.9, 0.2, LEAF_B),

    // Hanging aerial rootlets under the arch
    box(0.06, 1.5, 0.06, 1.6, 3.0, 0.4, ROOT),
    box(0.06, 1.3, 0.06, 2.1, 3.1, -0.5, ROOT),
  ];

  // 6 arching prop roots plunging down into the water (each built as a 2-segment bent arch)
  const roots = [
    { kx: -1.6, ky: 1.1, kz: 0.9, fx: -2.2, fz: 1.5 },
    { kx: -1.5, ky: 1.2, kz: -0.9, fx: -2.1, fz: -1.4 },
    { kx: -0.2, ky: 1.3, kz: 1.0, fx: 0.4, fz: 1.6 },
    { kx: -0.2, ky: 1.3, kz: -1.0, fx: 0.3, fz: -1.5 },
    { kx: -1.9, ky: 0.9, kz: 0.0, fx: -2.6, fz: 0.1 },
    { kx: 0.1, ky: 1.5, kz: 0.1, fx: 0.6, fz: 0.2 },
  ];
  for (const r of roots) {
    parts.push(strut(r.kx, r.ky, r.kz, -0.85, 1.5, 0, 0.13, ROOT));
    parts.push(strut(r.fx, -0.4, r.fz, r.kx, r.ky, r.kz, 0.12, ROOT));
  }

  return merge(parts);
}

export function mangroveClump() {
  return buildMangrove(0);
}

export function mangroveClumpB() {
  return buildMangrove(0.5);
}

export function mudbank() {
  const WET_MUD = '#4e3f30';
  const DRY_MUD = '#6e5c47';
  const MOSS_TOP = '#6c7a45';
  return merge([
    cyl(2.6, 3.2, 0.44, 8, 0, 0.22, 0, WET_MUD),
    cyl(1.85, 2.45, 0.34, 8, -0.2, 0.56, 0.15, DRY_MUD),
    cyl(1.15, 1.65, 0.38, 6, 1.45, 0.24, -0.85, MOSS_TOP),
  ]);
}

// Wooden airboat stunt jump ramp: 6 m long, 3.4 m wide, rising from y = 0.05 (-Z) to y = 1.2 (+Z).
export function dockRamp() {
  const DECK = '#96714c';
  const BATTEN = '#7d5b3b';
  const POST = '#543a24';
  const CURB = '#69492e';
  const LIP = '#f59e0b'; // bright retro jump-lip stripe

  const pitch = -Math.atan2(1.15, 6.0);
  const parts = [
    // Main sloped ramp surface & 2 angled stringers
    box(3.4, 0.14, 6.12, 0, 0.62, 0, DECK, pitch, 0, 0),
    box(0.22, 0.24, 6.0, -1.35, 0.44, 0, POST, pitch, 0, 0),
    box(0.22, 0.24, 6.0, 1.35, 0.44, 0, POST, pitch, 0, 0),
    // Side curbs
    box(0.18, 0.16, 6.05, -1.62, 0.74, 0, CURB, pitch, 0, 0),
    box(0.18, 0.16, 6.05, 1.62, 0.74, 0, CURB, pitch, 0, 0),
    // Launch lip paint stripe at high end (+Z)
    box(3.38, 0.06, 0.42, 0, 1.22, 2.78, LIP, pitch, 0, 0),
    // 4 vertical support pilings under mid & high end
    box(0.24, 0.85, 0.24, -1.35, 0.2, 0.4, POST),
    box(0.24, 0.85, 0.24, 1.35, 0.2, 0.4, POST),
    box(0.26, 1.45, 0.26, -1.35, 0.42, 2.7, POST),
    box(0.26, 1.45, 0.26, 1.35, 0.42, 2.7, POST),
  ];

  // 5 raised timber traction cross-battens up the ramp
  for (let i = 0; i < 5; i++) {
    const t = -2.2 + i * 1.1;
    const ty = 0.69 + (t / 6.0) * 1.15;
    parts.push(box(3.12, 0.05, 0.22, 0, ty, t, BATTEN, pitch, 0, 0));
  }

  return merge(parts);
}

// ============================================================================
// WILDLIFE (STYLISED, FRIENDLY)
// ============================================================================

export const gator = {
  body: () => {
    const SKIN = '#3d6b38';
    const SCUTE = '#284a26';
    const BELLY = '#c7c288';
    const EYE = '#f5d742';
    const PUPIL = '#111827';

    const parts = [
      // Broad flat torso & pale belly
      shaped(0.76, 0.3, 1.48, 0, 0.22, -0.02, SKIN, (x, y, z) => [
        x * (Math.abs(z) > 0.5 ? 0.82 : 1),
        y,
        z,
      ]),
      box(0.64, 0.09, 1.36, 0, 0.08, -0.02, BELLY),
      // 4 chunky dorsal ridge scutes
      box(0.18, 0.09, 0.24, 0, 0.4, -0.48, SCUTE),
      box(0.2, 0.1, 0.26, 0, 0.41, -0.14, SCUTE),
      box(0.2, 0.1, 0.26, 0, 0.41, 0.2, SCUTE),
      box(0.16, 0.08, 0.22, 0, 0.39, 0.52, SCUTE),

      // Cranium, upper snout, nostrils & friendly raised cartoon eyes
      box(0.46, 0.22, 0.34, 0, 0.27, 0.82, SKIN),
      shaped(0.38, 0.14, 0.58, 0, 0.25, 1.24, SKIN, (x, y, z) => [
        x * (z > 0 ? 0.68 : 1),
        y,
        z,
      ]),
      box(0.06, 0.05, 0.06, -0.08, 0.34, 1.46, SCUTE),
      box(0.06, 0.05, 0.06, 0.08, 0.34, 1.46, SCUTE),
      // Left & right raised eyes
      box(0.12, 0.12, 0.14, -0.14, 0.41, 0.88, SKIN),
      box(0.12, 0.12, 0.14, 0.14, 0.41, 0.88, SKIN),
      box(0.1, 0.09, 0.09, -0.15, 0.42, 0.92, EYE),
      box(0.1, 0.09, 0.09, 0.15, 0.42, 0.92, EYE),
      box(0.04, 0.07, 0.05, -0.16, 0.42, 0.96, PUPIL),
      box(0.04, 0.07, 0.05, 0.16, 0.42, 0.96, PUPIL),
    ];

    // 4 stubby splayed legs & webbed feet resting at y = 0
    for (const sx of [-1, 1]) {
      for (const sz of [-0.46, 0.42]) {
        parts.push(box(0.24, 0.14, 0.18, sx * 0.42, 0.12, sz, SKIN, 0, 0, sx * -0.25));
        parts.push(box(0.22, 0.06, 0.24, sx * 0.5, 0.03, sz + 0.06, SCUTE));
      }
    }

    return merge(parts);
  },

  // Pivot at hip [0, 0, 0], extends in -Z
  tail: () => {
    const SKIN = '#3d6b38';
    const SCUTE = '#284a26';
    return merge([
      shaped(0.46, 0.24, 0.52, 0, 0, -0.24, SKIN, (x, y, z) => [
        x * (z < 0 ? 0.72 : 1),
        y * (z < 0 ? 0.82 : 1),
        z,
      ]),
      shaped(0.32, 0.19, 0.54, 0, -0.02, -0.74, SKIN, (x, y, z) => [
        x * (z < 0 ? 0.58 : 1),
        y * (z < 0 ? 0.75 : 1),
        z,
      ]),
      shaped(0.18, 0.14, 0.48, 0, -0.04, -1.22, SKIN, (x, y, z) => [
        x * (z < 0 ? 0.25 : 1),
        y * (z < 0 ? 0.5 : 1),
        z,
      ]),
      box(0.1, 0.08, 0.22, 0, 0.14, -0.24, SCUTE),
      box(0.08, 0.07, 0.22, 0, 0.1, -0.72, SCUTE),
      box(0.06, 0.06, 0.2, 0, 0.06, -1.16, SCUTE),
    ]);
  },

  // Pivot at jaw hinge [0, 0, 0], extends in +Z
  jaw: () => {
    const JAW = '#5a8248';
    const TOOTH = '#f2efe6';
    return merge([
      shaped(0.36, 0.1, 0.74, 0, 0, 0.36, JAW, (x, y, z) => [
        x * (z > 0 ? 0.65 : 1),
        y,
        z,
      ]),
      // Chunky cartoon teeth
      box(0.05, 0.06, 0.05, -0.12, 0.06, 0.38, TOOTH),
      box(0.05, 0.06, 0.05, 0.12, 0.06, 0.38, TOOTH),
      box(0.05, 0.06, 0.05, -0.1, 0.06, 0.58, TOOTH),
      box(0.05, 0.06, 0.05, 0.1, 0.06, 0.58, TOOTH),
    ]);
  },

  tailAt: [0, 0.2, -0.74],
  jawAt: [0, 0.14, 0.76],
};

export const spoonbill = {
  body: () => {
    const PINK = '#f48fb1';
    const PALE = '#fce4ec';
    const HEAD = '#f3c9cf';           // (was '#9fb870', a greenish head that read as a different bird at game distance)
    const BILL = '#8d8278';
    const EYE = '#1f2937';
    return merge([
      // Teardrop pink body & short tail
      shaped(0.32, 0.28, 0.52, 0, 0.68, 0, PINK, (x, y, z) => [
        x * (z < 0 ? 0.68 : 0.92),
        y,
        z,
      ]),
      box(0.18, 0.08, 0.22, 0, 0.68, -0.34, PINK, 0.2, 0, 0),
      // Slender pale-pink neck & greenish head
      box(0.1, 0.28, 0.11, 0, 0.84, 0.22, PALE, 0.22, 0, 0),
      box(0.14, 0.14, 0.16, 0, 0.98, 0.28, HEAD),
      box(0.04, 0.04, 0.04, -0.07, 1.0, 0.32, EYE),
      box(0.04, 0.04, 0.04, 0.07, 1.0, 0.32, EYE),
      // Long flat bill with unmistakable spoon-shaped tip
      box(0.06, 0.04, 0.24, 0, 0.95, 0.44, BILL, 0.12, 0, 0),
      shaped(0.17, 0.035, 0.15, 0, 0.92, 0.6, BILL, (x, y, z) => [
        x * (z < 0 ? 0.45 : 1),
        y,
        z,
      ]),
    ]);
  },

  wingLeft: () => {
    const WING = '#ec4899';
    const TIP = '#be185d';
    return merge([
      shaped(0.46, 0.06, 0.34, -0.23, 0, -0.02, WING, (x, y, z) => [
        x,
        y,
        z * (x < 0 ? 0.78 : 1),
      ]),
      box(0.28, 0.05, 0.22, -0.56, 0, -0.05, TIP),
    ]);
  },

  wingRight: () => {
    const WING = '#ec4899';
    const TIP = '#be185d';
    return merge([
      shaped(0.46, 0.06, 0.34, 0.23, 0, -0.02, WING, (x, y, z) => [
        x,
        y,
        z * (x > 0 ? 0.78 : 1),
      ]),
      box(0.28, 0.05, 0.22, 0.56, 0, -0.05, TIP),
    ]);
  },

  // Pivot at hips [0, 0, 0], feet land at y = -0.56 -> world y = 0
  legs: () => {
    const LEG = '#d94f70';
    return merge([
      box(0.05, 0.54, 0.05, -0.08, -0.27, 0, LEG),
      box(0.05, 0.54, 0.05, 0.08, -0.27, 0, LEG),
      box(0.11, 0.03, 0.16, -0.08, -0.545, 0.04, LEG),
      box(0.11, 0.03, 0.16, 0.08, -0.545, 0.04, LEG),
    ]);
  },

  wingLeftAt: [-0.16, 0.72, 0.02],
  wingRightAt: [0.16, 0.72, 0.02],
  legsAt: [0, 0.56, -0.02],
};

export const heron = {
  body: () => {
    const SLATE = '#64788c';
    const CHEST = '#d8e0e6';
    const TAIL = '#475569';
    return merge([
      shaped(0.32, 0.3, 0.58, 0, 0.88, -0.02, SLATE, (x, y, z) => [
        x * (z < 0 ? 0.62 : 0.9),
        y,
        z,
      ]),
      box(0.22, 0.2, 0.24, 0, 0.86, 0.18, CHEST),
      box(0.16, 0.08, 0.24, 0, 0.88, -0.38, TAIL, 0.22, 0, 0),
    ]);
  },

  // S-curved neck + crested head + yellow dagger beak, pivot at neck base [0, 0, 0]
  neckHead: () => {
    const NECK = '#cbd5e1';
    const CROWN = '#1e293b';
    const BEAK = '#f59e0b';
    const EYE = '#fef08a';
    return merge([
      strut(0, 0, 0, 0, 0.2, -0.07, 0.1, NECK),
      strut(0, 0.2, -0.07, 0, 0.42, 0.05, 0.09, NECK),
      box(0.13, 0.14, 0.18, 0, 0.46, 0.08, NECK),
      box(0.08, 0.05, 0.28, 0, 0.53, -0.04, CROWN, -0.25, 0, 0), // head plume
      box(0.04, 0.04, 0.04, -0.07, 0.48, 0.12, EYE),
      box(0.04, 0.04, 0.04, 0.07, 0.48, 0.12, EYE),
      shaped(0.07, 0.07, 0.34, 0, 0.45, 0.32, BEAK, (x, y, z) => [
        x * (z > 0 ? 0.18 : 1),
        y * (z > 0 ? 0.22 : 1),
        z,
      ]),
    ]);
  },

  wingLeft: () => {
    const SLATE = '#64788c';
    const DARK = '#334155';
    return merge([
      shaped(0.56, 0.06, 0.38, -0.28, 0, -0.02, SLATE, (x, y, z) => [
        x,
        y,
        z * (x < 0 ? 0.78 : 1),
      ]),
      box(0.32, 0.05, 0.26, -0.68, 0, -0.05, DARK),
    ]);
  },

  wingRight: () => {
    const SLATE = '#64788c';
    const DARK = '#334155';
    return merge([
      shaped(0.56, 0.06, 0.38, 0.28, 0, -0.02, SLATE, (x, y, z) => [
        x,
        y,
        z * (x > 0 ? 0.78 : 1),
      ]),
      box(0.32, 0.05, 0.26, 0.68, 0, -0.05, DARK),
    ]);
  },

  // Long wading legs, pivot at hips [0, 0, 0], feet rest at y = -0.74 -> world y = 0
  legs: () => {
    const LEG = '#6c7a89';
    return merge([
      box(0.05, 0.38, 0.05, -0.09, -0.19, -0.02, LEG, -0.1, 0, 0),
      box(0.05, 0.38, 0.05, 0.09, -0.19, -0.02, LEG, -0.1, 0, 0),
      box(0.045, 0.38, 0.045, -0.09, -0.54, 0.0, LEG, 0.08, 0, 0),
      box(0.045, 0.38, 0.045, 0.09, -0.54, 0.0, LEG, 0.08, 0, 0),
      box(0.12, 0.03, 0.18, -0.09, -0.725, 0.06, LEG),
      box(0.12, 0.03, 0.18, 0.09, -0.725, 0.06, LEG),
    ]);
  },

  neckHeadAt: [0, 0.96, 0.22],
  wingLeftAt: [-0.16, 0.9, 0.0],
  wingRightAt: [0.16, 0.9, 0.0],
  legsAt: [0, 0.74, -0.04],
};

export const pelican = {
  body: () => {
    const BROWN = '#786252';
    const NECK = '#5c3c28';
    const HEAD = '#f0e6c8';
    const EYE = '#1e293b';
    const FOOT = '#475569';
    return merge([
      // Plump rounded pelican torso & tail
      shaped(0.44, 0.38, 0.66, 0, 0.42, -0.02, BROWN, (x, y, z) => [
        x * (z < 0 ? 0.65 : 0.92),
        y,
        z,
      ]),
      box(0.22, 0.1, 0.24, 0, 0.44, -0.42, BROWN, 0.18, 0, 0),
      // Chestnut neck, pale golden-cream head & eyes
      box(0.16, 0.26, 0.18, 0, 0.62, 0.24, NECK, 0.18, 0, 0),
      box(0.2, 0.2, 0.22, 0, 0.76, 0.3, HEAD),
      box(0.05, 0.05, 0.05, -0.1, 0.78, 0.34, EYE),
      box(0.05, 0.05, 0.05, 0.1, 0.78, 0.34, EYE),
      // Short sturdy legs & big webbed feet
      box(0.07, 0.24, 0.07, -0.12, 0.14, 0.02, FOOT),
      box(0.07, 0.24, 0.07, 0.12, 0.14, 0.02, FOOT),
      box(0.16, 0.04, 0.2, -0.12, 0.02, 0.08, FOOT),
      box(0.16, 0.04, 0.2, 0.12, 0.02, 0.08, FOOT),
    ]);
  },

  // Oversized beak + big scoop pouch, pivot at face [0, 0, 0]
  bill: () => {
    const BEAK = '#d4a359';
    const POUCH = '#4f5d6b';
    return merge([
      shaped(0.12, 0.07, 0.48, 0, 0.04, 0.24, BEAK, (x, y, z) => [
        x * (z > 0 ? 0.45 : 1),
        y,
        z,
      ]),
      shaped(0.16, 0.2, 0.44, 0, -0.08, 0.2, POUCH, (x, y, z) => [
        x * (y < 0 ? 0.75 : 0.95) * (z > 0 ? 0.55 : 1),
        y,
        z,
      ]),
    ]);
  },

  wingLeft: () => {
    const BROWN = '#786252';
    const TIP = '#3f352e';
    return merge([
      shaped(0.56, 0.07, 0.4, -0.28, 0, -0.02, BROWN, (x, y, z) => [
        x,
        y,
        z * (x < 0 ? 0.8 : 1),
      ]),
      box(0.32, 0.06, 0.26, -0.68, 0, -0.05, TIP),
    ]);
  },

  wingRight: () => {
    const BROWN = '#786252';
    const TIP = '#3f352e';
    return merge([
      shaped(0.56, 0.07, 0.4, 0.28, 0, -0.02, BROWN, (x, y, z) => [
        x,
        y,
        z * (x > 0 ? 0.8 : 1),
      ]),
      box(0.32, 0.06, 0.26, 0.68, 0, -0.05, TIP),
    ]);
  },

  billAt: [0, 0.74, 0.4],
  wingLeftAt: [-0.22, 0.46, 0.02],
  wingRightAt: [0.22, 0.46, 0.02],
};

export const manatee = {
  body: () => {
    const BODY = '#7d7a72';
    const DARK = '#636058';
    const SNOUT = '#8f8b82';
    const ALGAE = '#5d7348';
    const EYE = '#18181b';
    return merge([
      // Chubby barrel body (~3 m total length with paddle tail)
      cyl(0.48, 0.52, 1.15, 8, 0, 0.42, 0.05, BODY, PI / 2, 0),
      cyl(0.34, 0.48, 0.56, 8, 0, 0.41, 0.88, BODY, PI / 2, 0),
      cyl(0.5, 0.28, 0.62, 8, 0, 0.42, -0.82, DARK, PI / 2, 0),
      // Cute rounded head & broad whiskered snout
      shaped(0.52, 0.42, 0.36, 0, 0.4, 1.24, BODY, (x, y, z) => [
        x * (z > 0 ? 0.82 : 1),
        y * (z > 0 ? 0.88 : 1),
        z,
      ]),
      shaped(0.4, 0.3, 0.24, 0, 0.32, 1.48, SNOUT, (x, y, z) => [
        x * (y < 0 ? 1.08 : 0.88),
        y,
        z,
      ]),
      // Friendly small eyes & nostrils
      box(0.06, 0.06, 0.06, -0.22, 0.44, 1.32, EYE),
      box(0.06, 0.06, 0.06, 0.22, 0.44, 1.32, EYE),
      box(0.05, 0.04, 0.04, -0.08, 0.39, 1.59, EYE),
      box(0.05, 0.04, 0.04, 0.08, 0.39, 1.59, EYE),
      // Subtle mossy back patch
      box(0.48, 0.05, 0.56, 0.04, 0.88, -0.05, ALGAE),
    ]);
  },

  // Wide rounded paddle tail, pivot at base [0, 0, 0], extends in -Z
  tail: () => {
    const TAIL = '#6b6860';
    return merge([
      box(0.36, 0.16, 0.34, 0, 0, -0.16, TAIL),
      cyl(0.46, 0.46, 0.1, 8, 0, 0, -0.58, TAIL),
    ]);
  },

  flipperLeft: () => {
    const FLIP = '#6b6860';
    return merge([
      shaped(0.36, 0.1, 0.24, -0.16, -0.04, 0, FLIP, (x, y, z) => [
        x,
        y,
        z * (x < 0 ? 1.15 : 0.8),
      ]),
      box(0.14, 0.07, 0.24, -0.36, -0.08, -0.04, FLIP, 0, 0, 0.25),
    ]);
  },

  flipperRight: () => {
    const FLIP = '#6b6860';
    return merge([
      shaped(0.36, 0.1, 0.24, 0.16, -0.04, 0, FLIP, (x, y, z) => [
        x,
        y,
        z * (x > 0 ? 1.15 : 0.8),
      ]),
      box(0.14, 0.07, 0.24, 0.36, -0.08, -0.04, FLIP, 0, 0, -0.25),
    ]);
  },

  tailAt: [0, 0.4, -1.06],
  flipperLeftAt: [-0.46, 0.28, 0.52],
  flipperRightAt: [0.46, 0.28, 0.52],
};

// Lean tawny Florida panther (~2 m nose to tail) in a walking stance.
export const panther = {
  body: () => {
    const TAWNY = '#c68b49';
    const BELLY = '#e5cfa8';
    const MUZZLE = '#ebd9bc';
    const NOSE = '#3b241c';
    const EYE = '#a3e635';
    const PUPIL = '#111827';
    return merge([
      // Deep muscular chest & lean waist
      shaped(0.38, 0.34, 0.58, 0, 0.64, 0.24, TAWNY, (x, y, z) => [
        x * (z < 0 ? 0.85 : 1),
        y,
        z,
      ]),
      shaped(0.32, 0.28, 0.54, 0, 0.65, -0.28, TAWNY, (x, y, z) => [
        x * (z < 0 ? 0.92 : 0.88),
        y,
        z,
      ]),
      box(0.24, 0.08, 0.86, 0, 0.48, -0.02, BELLY),
      // Neck, cat head, muzzle, nose, rounded ears & bright eyes
      box(0.22, 0.22, 0.26, 0, 0.74, 0.56, TAWNY, -0.25, 0, 0),
      box(0.28, 0.24, 0.26, 0, 0.82, 0.74, TAWNY),
      box(0.16, 0.12, 0.14, 0, 0.77, 0.9, MUZZLE),
      box(0.08, 0.05, 0.05, 0, 0.81, 0.97, NOSE),
      box(0.08, 0.09, 0.06, -0.1, 0.96, 0.72, TAWNY),
      box(0.08, 0.09, 0.06, 0.1, 0.96, 0.72, TAWNY),
      box(0.06, 0.05, 0.04, -0.09, 0.85, 0.86, EYE),
      box(0.06, 0.05, 0.04, 0.09, 0.85, 0.86, EYE),
      box(0.03, 0.04, 0.03, -0.09, 0.85, 0.88, PUPIL),
      box(0.03, 0.04, 0.03, 0.09, 0.85, 0.88, PUPIL),
    ]);
  },

  // Long sweeping tawny tail with dark tip, pivot at base [0, 0, 0]
  tail: () => {
    const TAWNY = '#c68b49';
    const TIP = '#4a3220';
    return merge([
      box(0.09, 0.09, 0.3, 0, -0.05, -0.14, TAWNY, -0.35, 0, 0),
      box(0.08, 0.08, 0.3, 0, -0.16, -0.4, TAWNY, -0.25, 0, 0),
      box(0.075, 0.075, 0.24, 0, -0.18, -0.64, TAWNY, 0.18, 0, 0),
      box(0.08, 0.08, 0.18, 0, -0.12, -0.82, TIP, 0.42, 0, 0),
    ]);
  },

  // Four legs with shoulder/hip pivots at [0, 0, 0] (walking stride offsets)
  legFL: () => {
    const TAWNY = '#c68b49';
    const PAW = '#e5cfa8';
    return merge([
      shaped(0.12, 0.3, 0.14, 0, -0.14, 0.04, TAWNY, (x, y, z) => [x, y, z + (y < 0 ? 0.04 : 0)]),
      box(0.1, 0.28, 0.11, 0, -0.41, 0.08, TAWNY, -0.08, 0, 0),
      box(0.12, 0.07, 0.16, 0, -0.54, 0.12, PAW),
    ]);
  },

  legFR: () => {
    const TAWNY = '#c68b49';
    const PAW = '#e5cfa8';
    return merge([
      shaped(0.12, 0.3, 0.14, 0, -0.14, -0.03, TAWNY, (x, y, z) => [x, y, z + (y < 0 ? -0.04 : 0)]),
      box(0.1, 0.28, 0.11, 0, -0.41, -0.07, TAWNY, 0.1, 0, 0),
      box(0.12, 0.07, 0.16, 0, -0.54, -0.05, PAW),
    ]);
  },

  legBL: () => {
    const TAWNY = '#c68b49';
    const PAW = '#e5cfa8';
    return merge([
      shaped(0.14, 0.32, 0.18, 0, -0.15, -0.04, TAWNY, (x, y, z) => [x, y, z + (y < 0 ? -0.06 : 0)]),
      box(0.1, 0.28, 0.11, 0, -0.42, -0.08, TAWNY, 0.12, 0, 0),
      box(0.12, 0.07, 0.16, 0, -0.55, -0.06, PAW),
    ]);
  },

  legBR: () => {
    const TAWNY = '#c68b49';
    const PAW = '#e5cfa8';
    return merge([
      shaped(0.14, 0.32, 0.18, 0, -0.15, 0.03, TAWNY, (x, y, z) => [x, y, z + (y < 0 ? 0.05 : 0)]),
      box(0.1, 0.28, 0.11, 0, -0.42, 0.07, TAWNY, -0.1, 0, 0),
      box(0.12, 0.07, 0.16, 0, -0.55, 0.1, PAW),
    ]);
  },

  tailAt: [0, 0.68, -0.54],
  legFLAt: [-0.15, 0.57, 0.36],
  legFRAt: [0.15, 0.57, 0.36],
  legBLAt: [-0.14, 0.58, -0.38],
  legBRAt: [0.14, 0.58, -0.38],
};

export const raccoon = {
  body: () => {
    const FUR = '#7c7b78';
    const DARK = '#27272a';
    const PALE = '#e4e2dc';
    const EYE = '#f5f2e8';

    const parts = [
      // Chubby arched torso
      shaped(0.32, 0.24, 0.48, 0, 0.24, 0, FUR, (x, y, z) => [
        x * (z > 0 ? 0.82 : 1),
        y + (z < 0 ? 0.03 : 0),
        z,
      ]),
      // Head, classic black bandit mask, pale pointed snout, nose, ears & eyes
      box(0.24, 0.2, 0.22, 0, 0.3, 0.3, FUR),
      box(0.25, 0.08, 0.1, 0, 0.31, 0.37, DARK),
      shaped(0.14, 0.1, 0.15, 0, 0.26, 0.45, PALE, (x, y, z) => [
        x * (z > 0 ? 0.48 : 1),
        y * (z > 0 ? 0.6 : 1),
        z,
      ]),
      box(0.05, 0.04, 0.04, 0, 0.27, 0.53, DARK),
      box(0.06, 0.08, 0.05, -0.09, 0.42, 0.28, FUR),
      box(0.06, 0.08, 0.05, 0.09, 0.42, 0.28, FUR),
      box(0.04, 0.04, 0.04, -0.07, 0.32, 0.41, EYE),
      box(0.04, 0.04, 0.04, 0.07, 0.32, 0.41, EYE),
    ];

    // 4 short legs & dark paws
    for (const sx of [-0.11, 0.11]) {
      for (const sz of [-0.16, 0.16]) {
        parts.push(box(0.08, 0.14, 0.08, sx, 0.09, sz, FUR));
        parts.push(box(0.09, 0.04, 0.11, sx, 0.02, sz + 0.02, DARK));
      }
    }

    return merge(parts);
  },

  // Bushy ringed tail, pivot at base [0, 0, 0], extends in -Z
  tail: () => {
    const LIGHT = '#9c9a95';
    const DARK = '#27272a';
    return merge([
      box(0.13, 0.13, 0.09, 0, 0.01, -0.05, LIGHT),
      box(0.15, 0.15, 0.09, 0, 0.02, -0.14, DARK),
      box(0.15, 0.15, 0.09, 0, 0.02, -0.23, LIGHT),
      box(0.14, 0.14, 0.09, 0, 0.01, -0.32, DARK),
      box(0.11, 0.11, 0.09, 0, 0.0, -0.41, LIGHT),
    ]);
  },

  tailAt: [0, 0.24, -0.24],
};
