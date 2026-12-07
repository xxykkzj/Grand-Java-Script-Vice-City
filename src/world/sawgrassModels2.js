/**
 * Sawgrass Key National Park — Phase-2 Procedural Low-Poly Models
 *
 * Conventions:
 * - Units in metres; y = 0 is ground/waterline; +Z is forward; centred on x = 0.
 * - `#ffffff` is used ONLY on repaintable hull surfaces (kayak).
 * - Animated/separate parts have their pivot at local [0, 0, 0] with `*At` offsets.
 *
 * Export              | Approx. Size (W × H × D m) | Approx. Tris | Budget
 * --------------------|----------------------------|--------------|--------
 * mangroveArch        | 11.4 × 5.4 × 6.0           | 624          | ≤ 700
 * springRocks.archA   | 10.2 × 5.3 × 5.0           | 468          | ≤ 600
 * springRocks.archB   | 8.6 × 4.5 × 4.6            | 408          | ≤ 600
 * springRocks.ledge   | 11.0 × 2.3 × 4.4           | 384          | ≤ 600
 * sunkenLog           | 1.4 × 0.9 × 4.5            | 116          | ≤ 120
 * springRelicChest    | 1.15 × 0.72 × 0.68         | 168          | ≤ 200
 * tidePool            | 3.7 × 0.45 × 3.7           | 184 (144+40) | ≤ 200
 * dolphin             | 0.95 × 0.85 × 2.6          | 308          | ≤ 450
 * seaTurtle           | 1.15 × 0.36 × 1.2          | 264          | ≤ 400
 * fiddlerCrab         | 0.34 × 0.16 × 0.24         | 120          | ≤ 120
 * ibis                | 0.95 × 0.72 × 0.76         | 204          | ≤ 250
 * mulletSchool        | 0.08 × 0.14 × 0.44         | 36           | ≤ 40
 * kayak               | 0.78 × 0.42 × 3.8          | 216 (168+48) | ≤ 250
 * parkSign            | 1.85 × 1.95 × 0.45         | 120          | ≤ 150
 * trailMapBoard       | 2.6 × 2.55 × 0.95          | 120          | ≤ 150
 * picnicTable         | 1.55 × 0.78 × 2.05         | 144          | ≤ 150
 * parkBin             | 0.66 × 0.98 × 0.66         | 96 (72+24)   | ≤ 100
 */

import * as THREE from 'three';
import { box, cyl, merge, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// Sheared square-section beam connecting (ax, ay, az) -> (bx, by, bz) with by > ay (12 tris).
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
// MANGROVE TUNNEL & TURQUOISE SPRING FEATURES
// ============================================================================

// Two mangrove clumps meeting overhead across a 6 m-wide channel (tileable every 6 m along Z).
export function mangroveArch() {
  const ROOT = '#6e4e35';
  const BARK = '#5a4230';
  const LEAF_A = '#2d6a37';
  const LEAF_B = '#3c8042';

  const parts = [];

  for (const side of [-1, 1]) {
    const zOff = side * 0.35;

    // Leaning main trunk rising from bank (x = ±4.1) and arching inward over the 6 m channel
    parts.push(strut(side * 4.2, 1.0, zOff, side * 3.1, 3.0, zOff * 0.5, 0.38, BARK));
    parts.push(strut(side * 3.1, 3.0, zOff * 0.5, side * 0.9, 4.4, zOff * 0.2, 0.3, BARK));

    // Overhead arching boughs reaching to channel centre and along Z for seamless tiling
    parts.push(strut(side * 2.8, 3.2, zOff, side * 0.5, 4.5, 2.2, 0.2, BARK));
    parts.push(strut(side * 2.8, 3.2, zOff, side * 0.6, 4.4, -2.2, 0.2, BARK));
    parts.push(strut(side * 3.8, 2.4, zOff, side * 4.8, 3.9, -zOff, 0.2, BARK));

    // 5 arching prop roots plunging into water outside the 6 m navigable lane (clear x ∈ [-3, +3])
    const roots = [
      { kx: 3.4, ky: 1.3, kz: 1.4, fx: 3.05, fz: 2.1 },
      { kx: 3.4, ky: 1.3, kz: -1.4, fx: 3.05, fz: -2.1 },
      { kx: 4.9, ky: 1.1, kz: 1.2, fx: 5.5, fz: 1.8 },
      { kx: 4.9, ky: 1.1, kz: -1.2, fx: 5.5, fz: -1.8 },
      { kx: 3.3, ky: 1.5, kz: 0.0, fx: 3.05, fz: 0.2 },
    ];
    for (const r of roots) {
      parts.push(strut(side * r.kx, r.ky, r.kz + zOff * 0.3, side * 4.1, 1.55, zOff, 0.14, ROOT));
      parts.push(strut(side * r.fx, -0.5, r.fz + zOff * 0.3, side * r.kx, r.ky, r.kz + zOff * 0.3, 0.13, ROOT));
    }

    // Overhanging tunnel canopy clusters on each side
    parts.push(cyl(1.6, 2.0, 1.25, 6, side * 2.6, 4.6, zOff, LEAF_A));
    parts.push(cyl(1.4, 1.8, 1.15, 6, side * 1.6, 4.75, 2.1, LEAF_B));
    parts.push(cyl(1.4, 1.8, 1.15, 6, side * 1.7, 4.65, -2.1, LEAF_A));

    // Hanging aerial rootlets framing the channel edge
    parts.push(box(0.06, 1.4, 0.06, side * 2.75, 3.2, 1.1, ROOT));
    parts.push(box(0.06, 1.25, 0.06, side * 2.85, 3.3, -1.2, ROOT));
  }

  // Central overhead tunnel crown knitting both halves together seamlessly along Z
  parts.push(strut(-1.0, 4.35, 0.2, 1.0, 4.45, -0.2, 0.2, BARK));
  parts.push(strut(-0.8, 4.4, -1.9, 0.8, 4.5, 1.9, 0.18, BARK));
  parts.push(cyl(1.7, 2.1, 1.2, 6, 0, 4.9, 1.45, LEAF_A));
  parts.push(cyl(1.7, 2.1, 1.2, 6, 0, 4.85, -1.45, LEAF_B));

  return merge(parts);
}

// Karst limestone formations for a ~30 m-wide round turquoise spring (3 modular pieces).
export const springRocks = {
  // Broad natural limestone bridge arch (~10 m wide, kayak/swim clearance beneath)
  archA: () => {
    const STONE = '#c8c2b0';
    const LIGHT = '#dcd6c6';
    const WET = '#8e927c';
    const MOSS = '#5b7a42';

    return merge([
      // Left karst pillar (extends underwater to y = -1.2)
      cyl(1.45, 2.05, 2.6, 6, -3.5, 0.1, 0.1, WET),
      cyl(1.25, 1.55, 1.8, 6, -3.4, 2.2, -0.05, STONE),
      cyl(0.95, 1.25, 1.1, 6, -3.1, 3.55, 0.0, LIGHT),
      shaped(2.4, 1.4, 2.5, -3.8, 0.8, 0.4, STONE, (x, y, z) => [x * (y > 0 ? 0.85 : 1), y, z]),
      shaped(1.8, 1.2, 2.0, -3.2, 2.5, -0.3, LIGHT, (x, y, z) => [x * (y > 0 ? 0.8 : 1), y, z]),
      shaped(2.1, 0.8, 2.2, -4.1, -0.5, -0.2, WET, (x, y, z) => [x, y, z * (y > 0 ? 0.85 : 1)]),

      // Right karst pillar
      cyl(1.5, 2.1, 2.6, 6, 3.6, 0.1, -0.1, WET),
      cyl(1.3, 1.6, 1.8, 6, 3.45, 2.2, 0.05, STONE),
      cyl(0.95, 1.28, 1.15, 6, 3.15, 3.55, 0.0, LIGHT),
      shaped(2.4, 1.4, 2.4, 3.9, 0.8, -0.3, STONE, (x, y, z) => [x * (y > 0 ? 0.85 : 1), y, z]),
      shaped(1.8, 1.2, 2.0, 3.25, 2.5, 0.25, LIGHT, (x, y, z) => [x * (y > 0 ? 0.8 : 1), y, z]),
      shaped(2.2, 0.8, 2.2, 4.1, -0.5, 0.2, WET, (x, y, z) => [x, y, z * (y > 0 ? 0.85 : 1)]),

      // Overhead arch span stones
      shaped(2.4, 1.15, 2.3, -2.0, 4.15, 0, STONE, (x, y, z) => [x, y + (x > 0 ? 0.35 : -0.25), z * 0.9]),
      shaped(2.4, 1.15, 2.3, 2.0, 4.15, 0, STONE, (x, y, z) => [x, y + (x < 0 ? 0.35 : -0.25), z * 0.9]),
      shaped(2.4, 1.05, 2.2, 0, 4.58, 0, LIGHT, (x, y, z) => [x, y, z * (y > 0 ? 0.85 : 1)]),
      box(2.8, 0.28, 2.1, -1.8, 4.55, 0.1, STONE, 0, 0, 0.18),
      box(2.8, 0.28, 2.1, 1.8, 4.55, -0.1, STONE, 0, 0, -0.18),
      box(2.2, 0.26, 1.8, 0, 5.1, 0, MOSS),
      box(1.5, 0.22, 1.5, -2.9, 4.25, 0.15, MOSS),

      // Mossy cap boulders & submerged shelves
      cyl(0.85, 1.1, 0.5, 6, -1.2, 4.95, 0.2, MOSS),
      cyl(0.8, 1.05, 0.5, 6, 1.3, 4.92, -0.15, MOSS),
      cyl(0.75, 1.0, 0.45, 6, 3.2, 4.15, -0.2, STONE),
      cyl(0.7, 0.95, 0.45, 6, -3.3, 4.12, 0.2, STONE),
      shaped(2.4, 0.5, 2.0, -2.2, -0.85, 0.6, WET, (x, y, z) => [x * 0.9, y, z]),
      shaped(2.4, 0.5, 2.0, 2.2, -0.85, -0.6, WET, (x, y, z) => [x * 0.9, y, z]),
      shaped(1.8, 0.6, 1.8, -4.5, 0.15, 0.7, STONE, (x, y, z) => [x, y, z]),
      shaped(1.8, 0.6, 1.8, 4.5, 0.15, -0.7, STONE, (x, y, z) => [x, y, z]),
    ]);
  },

  // Asymmetric stepped grotto arch (~8.6 m wide, 4.5 m tall) with leaning overhang
  archB: () => {
    const STONE = '#c6c0ad';
    const LIGHT = '#dbd5c5';
    const WET = '#898e78';
    const MOSS = '#587840';

    return merge([
      // Broad stepped left buttress
      cyl(1.75, 2.35, 2.4, 6, -2.7, 0.0, 0, WET),
      cyl(1.4, 1.75, 1.65, 6, -2.55, 1.95, 0.1, STONE),
      cyl(1.0, 1.35, 1.1, 6, -2.2, 3.2, 0, LIGHT),
      shaped(2.6, 0.7, 2.4, -3.4, 0.55, 0.5, STONE, (x, y, z) => [x * (y > 0 ? 0.88 : 1), y, z]),
      shaped(2.0, 0.65, 2.1, -3.0, 1.45, -0.4, LIGHT, (x, y, z) => [x, y, z]),
      shaped(2.4, 0.6, 2.3, -3.2, -0.65, -0.2, WET, (x, y, z) => [x, y, z]),

      // Narrower leaning right pillar
      cyl(1.15, 1.6, 2.5, 6, 2.9, 0.05, -0.1, WET),
      cyl(0.95, 1.2, 1.7, 6, 2.6, 2.0, 0, STONE),
      shaped(1.8, 0.85, 1.9, 3.1, 0.45, 0.4, STONE, (x, y, z) => [x * 0.9, y, z]),
      shaped(1.8, 0.6, 2.0, 3.2, -0.65, 0.2, WET, (x, y, z) => [x, y, z]),

      // Stepped limestone grotto roof
      shaped(2.6, 0.95, 2.2, -1.2, 3.65, 0, STONE, (x, y, z) => [x, y + (x > 0 ? 0.28 : -0.15), z]),
      shaped(2.5, 0.9, 2.1, 1.35, 3.55, -0.05, LIGHT, (x, y, z) => [x, y + (x < 0 ? 0.32 : -0.35), z]),
      box(2.4, 0.32, 1.95, 0.1, 4.18, 0.05, STONE),
      box(1.9, 0.24, 1.65, -0.2, 4.4, 0.05, MOSS),
      box(1.5, 0.22, 1.4, -2.4, 3.8, 0.2, MOSS),
      box(1.4, 0.26, 1.5, 2.4, 3.15, -0.1, MOSS),

      // Accent boulders & overhanging ledge slab
      cyl(0.95, 1.25, 0.55, 6, -1.1, 4.25, -0.2, LIGHT),
      cyl(0.75, 1.0, 0.5, 6, 1.0, 4.15, 0.2, STONE),
      cyl(0.8, 1.1, 0.55, 6, -3.5, 1.95, 0.5, MOSS),
      shaped(2.2, 0.42, 1.9, -2.5, 2.8, 0.9, LIGHT, (x, y, z) => [x, y, z * (y < 0 ? 0.72 : 1)]),
      shaped(1.6, 0.5, 1.5, 2.5, 1.25, 0.95, STONE, (x, y, z) => [x, y, z]),
      shaped(1.6, 0.45, 1.5, -1.8, -0.75, 0.85, WET, (x, y, z) => [x, y, z]),
      shaped(1.5, 0.45, 1.5, 1.9, -0.75, -0.75, WET, (x, y, z) => [x, y, z]),
      box(1.2, 0.24, 1.1, -3.6, 1.02, 0.5, MOSS),
      box(1.1, 0.22, 1.0, 3.0, 0.96, 0.4, MOSS),
      box(1.4, 0.24, 1.2, 0.4, 4.35, -0.2, LIGHT),
    ]);
  },

  // Curved shoreline limestone terrace & diving shelf (~11 m arc for a 30 m round spring)
  ledge: () => {
    const STONE = '#c8c2b0';
    const LIGHT = '#ddd7c7';
    const WET = '#8c917b';
    const MOSS = '#5b7a42';

    return merge([
      // Underwater limestone basin rim (y = -1.2 to +0.2)
      cyl(2.2, 2.6, 1.4, 6, -3.4, -0.5, 0.45, WET),
      cyl(2.4, 2.8, 1.4, 6, 0, -0.5, -0.15, WET),
      cyl(2.2, 2.6, 1.4, 6, 3.4, -0.5, 0.45, WET),
      shaped(4.2, 0.65, 2.6, -2.6, -0.2, 0.9, WET, (x, y, z) => [x, y, z * (y > 0 ? 0.85 : 1)]),
      shaped(4.2, 0.65, 2.6, 2.6, -0.2, 0.9, WET, (x, y, z) => [x, y, z * (y > 0 ? 0.85 : 1)]),

      // Mid-height flat limestone diving shelves (y = 0.2 to 1.1)
      shaped(4.4, 0.72, 2.8, -3.0, 0.55, 0.2, STONE, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z]),
      shaped(4.6, 0.78, 3.0, 0, 0.62, -0.35, LIGHT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z]),
      shaped(4.4, 0.72, 2.8, 3.0, 0.55, 0.2, STONE, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z]),
      box(2.4, 0.28, 1.7, 0, 0.95, 0.85, LIGHT), // cantilevered jump-off slab

      // Upper terraced karst bank (y = 1.0 to 2.2)
      cyl(1.4, 1.85, 1.1, 6, -3.8, 1.35, -0.65, STONE),
      cyl(1.6, 2.1, 1.25, 6, -0.6, 1.45, -1.15, STONE),
      cyl(1.3, 1.7, 1.0, 6, 2.5, 1.32, -0.9, LIGHT),
      cyl(1.2, 1.6, 0.95, 6, 4.3, 1.2, -0.3, STONE),
      shaped(3.2, 0.65, 2.0, -2.2, 1.42, -0.95, LIGHT, (x, y, z) => [x * 0.92, y, z]),
      shaped(3.0, 0.6, 2.0, 1.8, 1.38, -1.0, STONE, (x, y, z) => [x * 0.92, y, z]),

      // Mossy cap cushions & smooth shoreline boulders
      box(2.6, 0.22, 1.5, -3.5, 1.95, -0.65, MOSS),
      box(3.0, 0.22, 1.6, -0.4, 2.1, -1.1, MOSS),
      box(2.4, 0.22, 1.4, 2.7, 1.86, -0.85, MOSS),
      box(1.8, 0.2, 1.2, 4.2, 1.72, -0.3, MOSS),
      cyl(0.65, 0.85, 0.45, 6, -4.6, 0.85, 0.8, LIGHT),
      shaped(1.4, 0.42, 1.2, 4.6, 0.82, 0.75, LIGHT, (x, y, z) => [x * 0.88, y, z]),
      shaped(1.6, 0.35, 1.3, -1.5, 1.08, 0.35, MOSS, (x, y, z) => [x, y, z]),
      shaped(1.4, 0.32, 1.2, 1.6, 1.05, 0.35, STONE, (x, y, z) => [x, y, z]),
      box(1.5, 0.24, 1.1, 0.1, 1.08, -0.2, MOSS),
    ]);
  },
};

export function sunkenLog() {
  const BARK = '#4e3b2b';
  const HOLLOW = '#261b12';
  const MOSS = '#5b7a3d';

  return merge([
    cyl(0.28, 0.35, 4.2, 6, 0, 0.3, 0, BARK, PI / 2, 0),
    cyl(0.2, 0.2, 0.08, 6, 0, 0.3, 2.08, HOLLOW, PI / 2, 0),
    cyl(0.08, 0.15, 1.05, 5, 0.38, 0.56, -0.45, BARK, 0.2, -0.68),
    shaped(0.32, 0.24, 0.55, -0.26, 0.22, -2.02, BARK, (x, y, z) => [x, y, z * (x < 0 ? 1.2 : 0.8)]),
    shaped(0.28, 0.22, 0.48, 0.24, 0.2, -1.96, BARK, (x, y, z) => [x, y, z]),
    box(0.34, 0.09, 1.1, 0.04, 0.62, 0.45, MOSS),
    box(0.28, 0.08, 0.85, -0.05, 0.64, -0.95, MOSS),
  ]);
}

export function springRelicChest() {
  const WOOD = '#5c3c22';
  const DARK = '#3d2614';
  const BRASS = '#b88b3a';
  const OXIDE = '#4b8a78';

  return merge([
    // Main chest body
    shaped(1.06, 0.44, 0.62, 0, 0.22, 0, WOOD, (x, y, z) => [
      x * (y < 0 ? 0.94 : 1),
      y,
      z * (y < 0 ? 0.94 : 1),
    ]),
    // Rim & curved barrel lid
    box(1.12, 0.07, 0.66, 0, 0.45, 0, DARK),
    shaped(1.06, 0.16, 0.6, 0, 0.55, 0, WOOD, (x, y, z) => [
      x,
      y,
      z * (y > 0 ? 0.72 : 1),
    ]),
    shaped(1.04, 0.1, 0.42, 0, 0.67, 0, DARK, (x, y, z) => [
      x,
      y,
      z * (y > 0 ? 0.62 : 1),
    ]),
    // Oxidized brass strap bands (lower + upper)
    box(0.09, 0.46, 0.65, -0.36, 0.23, 0, BRASS),
    box(0.09, 0.46, 0.65, 0.36, 0.23, 0, BRASS),
    box(0.09, 0.25, 0.58, -0.36, 0.59, 0, BRASS),
    box(0.09, 0.25, 0.58, 0.36, 0.59, 0, BRASS),
    // Front lock plate & clasp
    box(0.18, 0.2, 0.06, 0, 0.42, 0.33, BRASS),
    box(0.1, 0.14, 0.08, 0, 0.35, 0.36, OXIDE),
    // Side iron carry handles
    box(0.06, 0.12, 0.22, -0.56, 0.28, 0, DARK),
    box(0.06, 0.12, 0.22, 0.56, 0.28, 0, DARK),
    // Sea-moss & verdigris barnacle patches
    box(0.28, 0.06, 0.24, 0.18, 0.72, -0.04, OXIDE),
    box(0.22, 0.1, 0.16, -0.22, 0.06, 0.32, OXIDE),
  ]);
}

// Coastal tide pool: rock ring + separate water disc geometry.
export const tidePool = {
  rocks: () => {
    const ROCK_A = '#b9b2a1';
    const ROCK_B = '#9a9585';
    const SHELL = '#e6c9b8';
    const parts = [];

    for (let i = 0; i < 10; i++) {
      const a = (i * 2 * PI) / 10;
      const r = 1.56 + (i % 2 ? 0.1 : -0.06);
      const h = 0.24 + (i % 3) * 0.08;
      parts.push(
        shaped(0.76, h, 0.56, Math.cos(a) * r, h * 0.5, Math.sin(a) * r, i % 2 ? ROCK_A : ROCK_B, (x, y, z) => [
          x * (y > 0 ? 0.72 : 1),
          y,
          z * (y > 0 ? 0.78 : 1),
        ])
      );
    }
    parts.push(box(0.26, 0.12, 0.22, 0.48, 0.06, -0.52, ROCK_B));
    parts.push(box(0.16, 0.07, 0.16, -0.62, 0.05, 0.36, SHELL));

    return merge(parts);
  },

  water: () => merge([cyl(1.48, 1.48, 0.04, 10, 0, 0.07, 0, '#38d3c9')]),
};

// ============================================================================
// WILDLIFE (PHASE 2 — STYLISED, FRIENDLY)
// ============================================================================

export const dolphin = {
  body: () => {
    const BACK = '#647c90';
    const BELLY = '#dce5ec';
    const FIN = '#4e6478';
    const EYE = '#111827';

    return merge([
      // Sleek tapered fuselage (cyl rotated +PI/2 around X: rTop -> +Z nose, rBottom -> -Z tail)
      cyl(0.24, 0.3, 0.62, 8, 0, 0.32, 0.36, BACK, PI / 2, 0),
      cyl(0.3, 0.2, 0.62, 8, 0, 0.32, -0.24, BACK, PI / 2, 0),
      cyl(0.2, 0.11, 0.52, 8, 0, 0.31, -0.78, BACK, PI / 2, 0),
      // Pale belly strip
      shaped(0.38, 0.14, 1.18, 0, 0.08, 0.1, BELLY, (x, y, z) => [
        x * (Math.abs(z) > 0.3 ? 0.65 : 1),
        y,
        z,
      ]),
      // Rounded forehead melon & friendly bottlenose rostrum
      cyl(0.13, 0.24, 0.38, 8, 0, 0.31, 0.84, BACK, PI / 2, 0),
      cyl(0.045, 0.095, 0.34, 6, 0, 0.24, 1.16, BACK, PI / 2, 0),
      // Swept dorsal fin
      shaped(0.08, 0.32, 0.34, 0, 0.68, -0.1, FIN, (x, y, z) => [
        x * (y > 0 ? 0.45 : 1),
        y,
        z + (y > 0 ? -0.14 : 0),
      ]),
      shaped(0.06, 0.16, 0.22, 0, 0.82, -0.24, FIN, (x, y, z) => [
        x * 0.5,
        y,
        z + (y > 0 ? -0.1 : 0),
      ]),
      // Friendly eyes
      box(0.05, 0.05, 0.05, -0.18, 0.34, 0.84, EYE),
      box(0.05, 0.05, 0.05, 0.18, 0.34, 0.84, EYE),
    ]);
  },

  // Pivot at tail stock [0, 0, 0], extends in -Z
  tail: () => {
    const TAIL = '#5a7286';
    const FLUKE = '#4e6478';
    return merge([
      cyl(0.11, 0.05, 0.52, 6, 0, 0, -0.26, TAIL, PI / 2, 0),
      shaped(0.42, 0.06, 0.26, -0.2, 0, -0.58, FLUKE, (x, y, z) => [
        x,
        y,
        z * (x < 0 ? 0.55 : 1) + (x < 0 ? -0.08 : 0),
      ]),
      shaped(0.42, 0.06, 0.26, 0.2, 0, -0.58, FLUKE, (x, y, z) => [
        x,
        y,
        z * (x > 0 ? 0.55 : 1) + (x > 0 ? -0.08 : 0),
      ]),
    ]);
  },

  flipperLeft: () => {
    const FIN = '#4e6478';
    return merge([
      shaped(0.28, 0.05, 0.2, -0.14, -0.04, -0.02, FIN, (x, y, z) => [
        x,
        y,
        z * (x < 0 ? 0.72 : 1) + (x < 0 ? -0.06 : 0),
      ]),
      shaped(0.16, 0.04, 0.13, -0.32, -0.08, -0.1, FIN, (x, y, z) => [x, y, z]),
    ]);
  },

  flipperRight: () => {
    const FIN = '#4e6478';
    return merge([
      shaped(0.28, 0.05, 0.2, 0.14, -0.04, -0.02, FIN, (x, y, z) => [
        x,
        y,
        z * (x > 0 ? 0.72 : 1) + (x > 0 ? -0.06 : 0),
      ]),
      shaped(0.16, 0.04, 0.13, 0.32, -0.08, -0.1, FIN, (x, y, z) => [x, y, z]),
    ]);
  },

  tailAt: [0, 0.3, -1.04],
  flipperLeftAt: [-0.26, 0.2, 0.22],
  flipperRightAt: [0.26, 0.2, 0.22],
};

export const seaTurtle = {
  body: () => {
    const SHELL = '#4a6b3e';
    const SCUTE = '#6a8248';
    const BELLY = '#d6c89e';
    const SKIN = '#688454';
    const EYE = '#18181b';

    return merge([
      // Domed oval carapace & pale underside plastron
      cyl(0.28, 0.44, 0.18, 8, 0, 0.24, -0.02, SHELL),
      cyl(0.44, 0.36, 0.1, 8, 0, 0.11, -0.02, SHELL),
      cyl(0.32, 0.3, 0.06, 8, 0, 0.05, -0.02, BELLY),
      // Decorative scute ridge plates
      box(0.24, 0.05, 0.2, 0, 0.34, 0.14, SCUTE),
      box(0.26, 0.05, 0.22, 0, 0.35, -0.06, SCUTE),
      box(0.2, 0.05, 0.18, 0, 0.33, -0.24, SCUTE),
      // Neck, rounded head, friendly eyes & tiny tail
      box(0.14, 0.12, 0.16, 0, 0.15, 0.44, SKIN),
      shaped(0.18, 0.16, 0.22, 0, 0.17, 0.58, SKIN, (x, y, z) => [
        x * (z > 0 ? 0.72 : 1),
        y * (z > 0 ? 0.8 : 1),
        z,
      ]),
      box(0.045, 0.045, 0.045, -0.085, 0.2, 0.62, EYE),
      box(0.045, 0.045, 0.045, 0.085, 0.2, 0.62, EYE),
      shaped(0.09, 0.06, 0.16, 0, 0.1, -0.48, SKIN, (x, y, z) => [
        x * (z < 0 ? 0.35 : 1),
        y,
        z,
      ]),
    ]);
  },

  // Long sweeping front flippers, pivot at shoulders [0, 0, 0]
  flipperFL: () => {
    const SKIN = '#688454';
    const TIP = '#4d663d';
    return merge([
      shaped(0.3, 0.05, 0.18, -0.15, 0, 0.02, SKIN, (x, y, z) => [
        x,
        y,
        z + (x < 0 ? -0.06 : 0),
      ]),
      shaped(0.24, 0.04, 0.13, -0.38, 0, -0.07, TIP, (x, y, z) => [
        x,
        y,
        z * (x < 0 ? 0.6 : 1),
      ]),
    ]);
  },

  flipperFR: () => {
    const SKIN = '#688454';
    const TIP = '#4d663d';
    return merge([
      shaped(0.3, 0.05, 0.18, 0.15, 0, 0.02, SKIN, (x, y, z) => [
        x,
        y,
        z + (x > 0 ? -0.06 : 0),
      ]),
      shaped(0.24, 0.04, 0.13, 0.38, 0, -0.07, TIP, (x, y, z) => [
        x,
        y,
        z * (x > 0 ? 0.6 : 1),
      ]),
    ]);
  },

  // Smaller paddle-like hind flippers, pivot at hips [0, 0, 0]
  flipperBL: () => merge([
    shaped(0.18, 0.045, 0.22, -0.08, 0, -0.1, '#587246', (x, y, z) => [
      x * (z < 0 ? 1.15 : 0.75),
      y,
      z,
    ]),
  ]),

  flipperBR: () => merge([
    shaped(0.18, 0.045, 0.22, 0.08, 0, -0.1, '#587246', (x, y, z) => [
      x * (z < 0 ? 1.15 : 0.75),
      y,
      z,
    ]),
  ]),

  flipperFLAt: [-0.34, 0.12, 0.22],
  flipperFRAt: [0.34, 0.12, 0.22],
  flipperBLAt: [-0.24, 0.1, -0.34],
  flipperBRAt: [0.24, 0.1, -0.34],
};

// Tiny beach fiddler crab with one oversized waving claw (10 boxes = 120 tris).
export function fiddlerCrab() {
  const SHELL = '#d95b38';
  const CLAW = '#f5d0a9';
  const LEG = '#a83f25';
  const EYE = '#18181b';

  return merge([
    // Trapezoidal carapace
    shaped(0.18, 0.07, 0.13, 0, 0.075, 0, SHELL, (x, y, z) => [
      x * (z < 0 ? 0.72 : 1),
      y,
      z,
    ]),
    // Upright eye stalks
    box(0.022, 0.06, 0.022, -0.036, 0.125, 0.048, EYE),
    box(0.022, 0.06, 0.022, 0.036, 0.125, 0.048, EYE),
    // Iconic giant right claw (palm + upper pincer)
    shaped(0.14, 0.08, 0.09, 0.12, 0.09, 0.075, CLAW, (x, y, z) => [
      x,
      y * (x > 0 ? 0.8 : 1),
      z,
    ]),
    shaped(0.12, 0.04, 0.05, 0.15, 0.145, 0.085, CLAW, (x, y, z) => [
      x,
      y,
      z * (x > 0 ? 0.5 : 1),
    ]),
    // Tiny left feeder claw
    box(0.055, 0.035, 0.06, -0.09, 0.06, 0.07, SHELL),
    // 4 splayed legs (2 per side)
    box(0.09, 0.024, 0.026, -0.11, 0.032, 0.02, LEG, 0, 0, 0.45),
    box(0.09, 0.024, 0.026, -0.1, 0.032, -0.035, LEG, 0, 0, 0.45),
    box(0.09, 0.024, 0.026, 0.11, 0.032, 0.02, LEG, 0, 0, -0.45),
    box(0.09, 0.024, 0.026, 0.1, 0.032, -0.035, LEG, 0, 0, -0.45),
  ]);
}

export const ibis = {
  body: () => {
    const WHITE = '#f4f2ec'; // warm off-white (never #ffffff)
    const RED = '#d93829';
    const EYE = '#1f2937';

    return merge([
      // Crisp white torso & short tail
      shaped(0.24, 0.22, 0.42, 0, 0.48, -0.02, WHITE, (x, y, z) => [
        x * (z < 0 ? 0.65 : 0.9),
        y,
        z,
      ]),
      box(0.14, 0.07, 0.18, 0, 0.48, -0.28, WHITE, 0.18, 0, 0),
      // Slender white neck, head, red face & eyes
      box(0.085, 0.22, 0.09, 0, 0.61, 0.16, WHITE, 0.2, 0, 0),
      box(0.11, 0.11, 0.13, 0, 0.72, 0.22, WHITE),
      box(0.09, 0.07, 0.07, 0, 0.71, 0.28, RED),
      box(0.032, 0.032, 0.032, -0.055, 0.73, 0.25, EYE),
      box(0.032, 0.032, 0.032, 0.055, 0.73, 0.25, EYE),
      // Long downward-curving scarlet bill (2 segments)
      shaped(0.045, 0.045, 0.16, 0, 0.69, 0.37, RED, (x, y, z) => [
        x * (z > 0 ? 0.75 : 1),
        y + (z > 0 ? -0.03 : 0),
        z,
      ]),
      shaped(0.035, 0.035, 0.16, 0, 0.61, 0.48, RED, (x, y, z) => [
        x * (z > 0 ? 0.35 : 1),
        y + (z > 0 ? -0.09 : 0),
        z,
      ]),
      // Red wading legs & feet grounded at y = 0
      box(0.04, 0.38, 0.04, -0.065, 0.2, -0.02, RED),
      box(0.04, 0.38, 0.04, 0.065, 0.2, -0.02, RED),
      box(0.09, 0.025, 0.13, -0.065, 0.012, 0.02, RED),
      box(0.09, 0.025, 0.13, 0.065, 0.012, 0.02, RED),
    ]);
  },

  // Wings with shoulder pivots at [0, 0, 0] and classic black primary tips
  wingLeft: () => merge([
    shaped(0.36, 0.05, 0.28, -0.18, 0, -0.02, '#f4f2ec', (x, y, z) => [
      x,
      y,
      z * (x < 0 ? 0.78 : 1),
    ]),
    box(0.22, 0.045, 0.18, -0.44, 0, -0.04, '#1e293b'),
  ]),

  wingRight: () => merge([
    shaped(0.36, 0.05, 0.28, 0.18, 0, -0.02, '#f4f2ec', (x, y, z) => [
      x,
      y,
      z * (x > 0 ? 0.78 : 1),
    ]),
    box(0.22, 0.045, 0.18, 0.44, 0, -0.04, '#1e293b'),
  ]),

  wingLeftAt: [-0.12, 0.5, 0.0],
  wingRightAt: [0.12, 0.5, 0.0],
};

// Single coastal mullet fish for instanced schools (36 tris).
export function mulletSchool() {
  return merge([
    shaped(0.08, 0.11, 0.34, 0, 0.06, 0.04, '#9eb7c7', (x, y, z) => [
      x * (Math.abs(z) > 0.1 ? 0.32 : 1),
      y * (z < 0 ? 0.55 : z > 0 ? 0.65 : 1),
      z,
    ]),
    shaped(0.03, 0.14, 0.12, 0, 0.06, -0.18, '#5f7687', (x, y, z) => [
      x,
      y * (z > 0 ? 0.4 : 1.15),
      z,
    ]),
    shaped(0.025, 0.055, 0.1, 0, 0.125, 0.0, '#6c8394', (x, y, z) => [
      x,
      y,
      z + (y > 0 ? -0.03 : 0),
    ]),
  ]);
}

// ============================================================================
// WATERCRAFT & PARK PROPS
// ============================================================================

// Sit-in park kayak (hull `#ffffff` repaintable) with separate paddle.
export const kayak = {
  hull: () => {
    const HULL = '#ffffff'; // repaintable kayak shell
    const TRIM = '#1f2937';
    const SEAT = '#374151';
    const DECK = '#4b5563';

    return merge([
      // Main centre shell
      shaped(0.76, 0.32, 1.8, 0, 0.16, 0, HULL, (x, y, z) => [
        x * (y < 0 ? 0.78 : 1),
        y,
        z,
      ]),
      // Pointed bow (+Z) & stern (-Z)
      shaped(0.76, 0.32, 1.05, 0, 0.17, 1.4, HULL, (x, y, z) => [
        x * (z > 0 ? 0.08 : 1) * (y < 0 ? 0.78 : 1),
        y + (z > 0 ? 0.06 : 0),
        z,
      ]),
      shaped(0.76, 0.32, 1.05, 0, 0.17, -1.4, HULL, (x, y, z) => [
        x * (z < 0 ? 0.08 : 1) * (y < 0 ? 0.78 : 1),
        y + (z < 0 ? 0.04 : 0),
        z,
      ]),
      // Cockpit coaming rim
      box(0.56, 0.08, 0.07, 0, 0.35, 0.48, TRIM),
      box(0.56, 0.08, 0.07, 0, 0.35, -0.48, TRIM),
      box(0.07, 0.08, 0.92, -0.27, 0.35, 0, TRIM),
      box(0.07, 0.08, 0.92, 0.27, 0.35, 0, TRIM),
      // Recessed cockpit well, seat cushion & backrest
      box(0.46, 0.06, 0.86, 0, 0.14, 0, SEAT),
      box(0.42, 0.08, 0.36, 0, 0.2, -0.14, TRIM),
      box(0.4, 0.24, 0.07, 0, 0.32, -0.34, SEAT, -0.18, 0, 0),
      // Fore & aft dry-hatch covers
      box(0.32, 0.05, 0.42, 0, 0.34, 0.96, DECK),
      box(0.3, 0.05, 0.4, 0, 0.34, -0.96, DECK),
      // Bow & stern carry toggles
      box(0.08, 0.06, 0.12, 0, 0.3, 1.84, TRIM),
      box(0.08, 0.06, 0.12, 0, 0.28, -1.84, TRIM),
    ]);
  },

  // Double-bladed kayak paddle, pivot at shaft centre [0, 0, 0]
  paddle: () => {
    const SHAFT = '#cbd5e1';
    const BLADE = '#f59e0b';
    return merge([
      cyl(0.022, 0.022, 2.0, 6, 0, 0, 0, SHAFT, 0, PI / 2),
      shaped(0.46, 0.03, 0.16, -1.12, 0, 0, BLADE, (x, y, z) => [
        x,
        y,
        z * (x > 0 ? 0.5 : 1),
      ]),
      shaped(0.46, 0.03, 0.16, 1.12, 0, 0, BLADE, (x, y, z) => [
        x,
        y,
        z * (x < 0 ? 0.5 : 1),
      ]),
    ]);
  },

  paddleAt: [0, 0.42, 0.22],
};

// Wooden park signboard with blank front face block for game text rendering (120 tris).
export function parkSign() {
  const POST = '#543b25';
  const FRAME = '#6e4e32';
  const FACE = '#d9be92'; // blank text surface
  const ROOF = '#2a6f63';

  return merge([
    box(0.18, 1.82, 0.18, -0.78, 0.91, 0, POST),
    box(0.18, 1.82, 0.18, 0.78, 0.91, 0, POST),
    box(0.3, 0.16, 0.3, -0.78, 0.08, 0, FRAME),
    box(0.3, 0.16, 0.3, 0.78, 0.08, 0, FRAME),
    box(1.56, 0.12, 0.12, 0, 1.66, 0, FRAME),
    box(1.56, 0.12, 0.12, 0, 0.84, 0, FRAME),
    box(1.52, 0.76, 0.1, 0, 1.25, 0, FRAME),
    box(1.4, 0.64, 0.04, 0, 1.25, 0.06, FACE), // blank front text plate
    box(1.86, 0.08, 0.28, 0, 1.84, 0.11, ROOF, 0.35, 0, 0),
    box(1.86, 0.08, 0.28, 0, 1.84, -0.11, ROOF, -0.35, 0, 0),
  ]);
}

// Sheltered trailhead map board with blank face block for trail map texture (120 tris).
export function trailMapBoard() {
  const POST = '#4f3722';
  const FRAME = '#6e4e32';
  const FACE = '#e3d2b0'; // blank map surface
  const ROOF = '#2a6f63';

  return merge([
    box(0.2, 2.35, 0.2, -1.08, 1.18, 0, POST),
    box(0.2, 2.35, 0.2, 1.08, 1.18, 0, POST),
    strut(-1.08, 1.65, 0, -0.68, 2.15, 0, 0.1, POST),
    strut(1.08, 1.65, 0, 0.68, 2.15, 0, 0.1, POST),
    box(2.04, 1.32, 0.14, 0, 1.48, 0, FRAME),
    box(1.88, 1.16, 0.05, 0, 1.48, 0.08, FACE), // blank map face
    box(2.08, 0.1, 0.26, 0, 0.8, 0.12, POST),   // brochure ledge
    box(2.62, 0.1, 0.56, 0, 2.38, 0.22, ROOF, 0.32, 0, 0),
    box(2.62, 0.1, 0.56, 0, 2.38, -0.22, ROOF, -0.32, 0, 0),
    box(2.66, 0.12, 0.14, 0, 2.5, 0, POST),
  ]);
}

// Classic wooden A-frame park picnic table (144 tris).
export function picnicTable() {
  const PLANK_A = '#9c7852';
  const PLANK_B = '#8a6845';
  const FRAME = '#61442b';

  return merge([
    // 3 tabletop planks (y = 0.75)
    box(0.25, 0.07, 2.04, -0.28, 0.75, 0, PLANK_A),
    box(0.25, 0.07, 2.04, 0, 0.75, 0, PLANK_B),
    box(0.25, 0.07, 2.04, 0.28, 0.75, 0, PLANK_A),
    // 2 side benches (y = 0.44)
    box(0.28, 0.07, 2.04, -0.64, 0.44, 0, PLANK_A),
    box(0.28, 0.07, 2.04, 0.64, 0.44, 0, PLANK_A),
    // 4 A-frame legs
    strut(-0.56, 0, -0.72, -0.26, 0.72, -0.72, 0.1, FRAME),
    strut(0.56, 0, -0.72, 0.26, 0.72, -0.72, 0.1, FRAME),
    strut(-0.56, 0, 0.72, -0.26, 0.72, 0.72, 0.1, FRAME),
    strut(0.56, 0, 0.72, 0.26, 0.72, 0.72, 0.1, FRAME),
    // Bench cross-ties & centre under-stretcher
    box(1.48, 0.1, 0.1, 0, 0.37, -0.72, FRAME),
    box(1.48, 0.1, 0.1, 0, 0.37, 0.72, FRAME),
    box(0.1, 0.1, 1.5, 0, 0.56, 0, FRAME),
  ]);
}

// Slatted timber park trash bin with separate hinged lid for raccoon raids (96 tris total).
export const parkBin = {
  body: () => {
    const SLAT = '#7c5a3c';
    const POST = '#543b25';
    const LINER = '#374151';

    return merge([
      box(0.58, 0.8, 0.58, 0, 0.44, 0, LINER),
      box(0.64, 0.08, 0.64, 0, 0.04, 0, POST),
      box(0.12, 0.82, 0.12, -0.27, 0.43, -0.27, SLAT),
      box(0.12, 0.82, 0.12, 0.27, 0.43, -0.27, SLAT),
      box(0.12, 0.82, 0.12, -0.27, 0.43, 0.27, SLAT),
      box(0.12, 0.82, 0.12, 0.27, 0.43, 0.27, SLAT),
    ]);
  },

  // Pivot at rear top hinge [0, 0, 0], extends in +Z over bin opening
  lid: () => merge([
    shaped(0.66, 0.14, 0.66, 0, 0.07, 0.31, '#4b5563', (x, y, z) => [
      x * (y > 0 ? 0.84 : 1),
      y,
      z * (y > 0 ? 0.84 : 1),
    ]),
    box(0.24, 0.05, 0.08, 0, 0.16, 0.31, '#9ca3af'),
  ]),

  lidAt: [0, 0.84, -0.31],
};
