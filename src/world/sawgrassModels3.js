/**
 * Sawgrass Key National Park — Night Lighting & Clearing Camp Procedural Low-Poly Models
 *
 * Conventions:
 * - Units in metres; y = 0 is ground/mounting base (waterline for channelLanternPost); +Z is forward; centred on x = 0.
 * - `#ffffff` is not used (no repaintable vehicle hulls here).
 * - Emissive night geometry is split into matching `...Glow()` functions.
 *
 * Export                      | Approx. Size (W × H × D m) | Tris
 * ----------------------------|----------------------------|-------------
 * boardwalkLantern (+Glow)    | 0.32 × 0.56 × 0.32         | 84 (72+12)
 * parkLotLamp (+Glow)         | 2.40 × 4.30 × 1.40         | 144 (120+24)
 * parkBollard (+Glow)         | 0.28 × 1.04 × 0.28         | 84 (72+12)
 * trailLantern (+Glow)        | 0.62 × 2.02 × 0.32         | 108 (96+12)
 * channelLanternPost (+Glow)  | 0.30 × 3.55 × 0.30         | 84 (72+12)
 * campfireRing (+Glow)        | 2.15 × 0.48 × 2.15         | 256 (208+48)
 * campLogBench                | 2.10 × 0.52 × 0.44         | 88
 * firewoodStack               | 2.05 × 0.88 × 0.64         | 344
 * rangerBench                 | 1.90 × 0.90 × 0.68         | 108
 * fallenLog                   | 1.05 × 0.72 × 3.30         | 100
 * treeStump                   | 0.68 × 0.50 × 0.68         | 68
 */

import { box, cyl, merge, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// ============================================================================
// NIGHT LIGHTING FIXTURES (WARM, LOW-KEY NATIONAL PARK LANTERNS & LAMPS)
// ============================================================================

// Low post-top lantern for boardwalk rail posts and firewatch tower landings (mounts at y = 0).
export function boardwalkLantern() {
  const WOOD = '#6b4d32';
  const IRON = '#283036';
  const CAP = '#2a6f63';

  return merge([
    box(0.18, 0.06, 0.18, 0, 0.03, 0, WOOD),
    box(0.22, 0.04, 0.22, 0, 0.18, 0, IRON),
    box(0.11, 0.12, 0.11, 0, 0.11, 0, WOOD),
    box(0.035, 0.22, 0.04, -0.095, 0.31, 0, IRON),
    box(0.035, 0.22, 0.04, 0.095, 0.31, 0, IRON),
    shaped(0.32, 0.12, 0.32, 0, 0.47, 0, CAP, (x, y, z) => [
      x * (y > 0 ? 0.28 : 1),
      y,
      z * (y > 0 ? 0.28 : 1),
    ]),
  ]);
}

export function boardwalkLanternGlow() {
  return merge([box(0.14, 0.2, 0.14, 0, 0.31, 0, '#ffbe5c')]);
}

// Double-arm mid-lot lamp on a low concrete curb island (matches trestleLamp pole & hoods).
export function parkLotLamp() {
  const CURB = '#a39c90';
  const BED = '#5c4b37';
  const PLINTH = '#7d7870';
  const POLE = '#3f474e';
  const HOOD = '#283036';

  return merge([
    // Low curbed island so the mid-lot lamp reads as a deliberate car-park island
    box(1.42, 0.2, 1.42, 0, 0.1, 0, CURB),
    box(1.16, 0.05, 1.16, 0, 0.21, 0, BED),
    box(0.46, 0.22, 0.46, 0, 0.31, 0, PLINTH),
    cyl(0.085, 0.115, 3.95, 6, 0, 2.34, 0, POLE),
    // Twin horizontal arms + diagonal braces
    box(2.14, 0.09, 0.09, 0, 4.24, 0, POLE),
    box(0.62, 0.07, 0.07, 0.28, 3.96, 0, POLE, 0, 0, 0.52),
    box(0.62, 0.07, 0.07, -0.28, 3.96, 0, POLE, 0, 0, -0.52),
    box(0.42, 0.14, 0.28, 0.98, 4.19, 0, HOOD),
    box(0.42, 0.14, 0.28, -0.98, 4.19, 0, HOOD),
  ]);
}

export function parkLotLampGlow() {
  return merge([
    box(0.34, 0.14, 0.22, 0.98, 4.07, 0, '#ffcf70'),
    box(0.34, 0.14, 0.22, -0.98, 4.07, 0, '#ffcf70'),
  ]);
}

// Low timber bollard light for the picnic lawn and short park paths (~1.04 m tall).
export function parkBollard() {
  const BASE = '#8a8478';
  const WOOD = '#6b4d32';
  const IRON = '#283036';

  return merge([
    box(0.28, 0.1, 0.28, 0, 0.05, 0, BASE),
    box(0.2, 0.66, 0.2, 0, 0.43, 0, WOOD),
    box(0.22, 0.04, 0.22, 0, 0.77, 0, IRON),
    box(0.04, 0.17, 0.04, -0.085, 0.87, 0, IRON),
    box(0.04, 0.17, 0.04, 0.085, 0.87, 0, IRON),
    shaped(0.28, 0.1, 0.28, 0, 0.99, 0, IRON, (x, y, z) => [
      x * (y > 0 ? 0.35 : 1),
      y,
      z * (y > 0 ? 0.35 : 1),
    ]),
  ]);
}

export function parkBollardGlow() {
  return merge([box(0.14, 0.16, 0.14, 0, 0.87, 0, '#ffc462')]);
}

// Rustic timber trail lantern post with hanging jar lantern (~2.02 m tall, lantern at local x = 0.36, y = 1.6).
export function trailLantern() {
  const BASE = '#8a8478';
  const POST = '#6b4d32';
  const ARM = '#7c5a3c';
  const IRON = '#283036';
  const CAP = '#2a6f63';

  return merge([
    box(0.32, 0.14, 0.32, 0, 0.07, 0, BASE),
    box(0.16, 1.94, 0.16, 0, 1.05, 0, POST),
    box(0.5, 0.1, 0.1, 0.2, 1.94, 0, ARM),
    box(0.34, 0.07, 0.07, 0.14, 1.74, 0, ARM, 0, 0, 0.74),
    box(0.04, 0.12, 0.04, 0.36, 1.84, 0, IRON),
    shaped(0.28, 0.1, 0.28, 0.36, 1.74, 0, CAP, (x, y, z) => [
      x * (y > 0 ? 0.3 : 1),
      y,
      z * (y > 0 ? 0.3 : 1),
    ]),
    box(0.2, 0.04, 0.2, 0.36, 1.48, 0, IRON),
    box(0.03, 0.2, 0.03, 0.36, 1.6, 0.09, IRON),
  ]);
}

export function trailLanternGlow() {
  return merge([box(0.14, 0.2, 0.14, 0.36, 1.6, 0, '#ffbe58')]);
}

// Marsh piling lantern marker for mangrove tunnels and the spring run (y = 0 is waterline).
export function channelLanternPost() {
  const PILING = '#543a24';
  const COLLAR = '#6b4d32';
  const IRON = '#283036';
  const CAP = '#2a6f63';

  return merge([
    cyl(0.11, 0.14, 3.16, 6, 0, -0.24, 0, PILING),
    box(0.26, 0.06, 0.26, 0, 1.35, 0, COLLAR),
    box(0.035, 0.22, 0.04, -0.09, 1.49, 0, IRON),
    box(0.035, 0.22, 0.04, 0.09, 1.49, 0, IRON),
    shaped(0.3, 0.11, 0.3, 0, 1.65, 0, CAP, (x, y, z) => [
      x * (y > 0 ? 0.28 : 1),
      y,
      z * (y > 0 ? 0.28 : 1),
    ]),
  ]);
}

export function channelLanternPostGlow() {
  return merge([box(0.14, 0.2, 0.14, 0, 1.49, 0, '#ffae48')]);
}

// ============================================================================
// WEST CLEARING CAMPFIRE PLACE & FOREST DRESSING
// ============================================================================

// Ranger stone campfire ring with charred ash bed and criss-crossed firewood logs.
export function campfireRing() {
  const STONE_A = '#938a7c';
  const STONE_B = '#787065';
  const STONE_C = '#a69d8e';
  const ASH = '#2d2624';
  const LOG_A = '#5a3b24';
  const LOG_B = '#3e2616';

  const parts = [
    cyl(0.84, 0.88, 0.06, 10, 0, 0.03, 0, ASH),
  ];

  // 10 varied fieldstones forming a sturdy 1.9 m diameter ring
  for (let i = 0; i < 10; i++) {
    const a = (i * 2 * PI) / 10;
    const rad = 0.94 + (i % 2 ? 0.04 : -0.03);
    const h = 0.26 + (i % 3) * 0.05;
    const col = i % 3 === 0 ? STONE_A : i % 3 === 1 ? STONE_B : STONE_C;
    parts.push(
      box(0.46, h, 0.34, Math.cos(a) * rad, h * 0.5, Math.sin(a) * rad, col, 0, -a)
    );
  }

  // Criss-crossed split logs stacked inside the ring
  const logs = [
    [0.0, 0.13, 0.0, 0.26, 0.2, LOG_A],
    [0.08, 0.15, -0.05, -0.24, 1.45, LOG_B],
    [-0.06, 0.16, 0.06, 0.28, 2.55, LOG_A],
    [0.02, 0.22, 0.02, -0.32, 0.85, LOG_B],
  ];
  for (const [lx, ly, lz, rx, ry, col] of logs) {
    parts.push(box(0.14, 0.13, 1.04, lx, ly, lz, col, rx, ry, 0));
  }

  return merge(parts);
}

// Warm ember bed glowing inside the campfire logs at night.
export function campfireGlow() {
  return merge([
    box(0.32, 0.1, 0.28, 0.0, 0.09, 0.0, '#ff6e28', 0, 0.4),
    box(0.22, 0.09, 0.2, 0.18, 0.08, -0.12, '#ff9c38', 0, -0.5),
    box(0.22, 0.09, 0.18, -0.16, 0.08, 0.14, '#ff8530', 0, 0.9),
    box(0.16, 0.12, 0.16, 0.02, 0.15, -0.02, '#ffbe52', 0, 0.2),
  ]);
}

// Split-log campfire bench (2.1 m long along X, resting on two notched stump cradles).
export function campLogBench() {
  const BARK = '#5c4028';
  const SEAT = '#9c7852';
  const STUMP = '#46301d';

  return merge([
    cyl(0.19, 0.21, 2.1, 7, 0, 0.34, 0, BARK, 0, PI / 2),
    box(2.06, 0.08, 0.34, 0, 0.48, 0, SEAT),
    cyl(0.16, 0.19, 0.3, 6, -0.72, 0.15, 0, STUMP),
    cyl(0.16, 0.19, 0.3, 6, 0.72, 0.15, 0, STUMP),
  ]);
}

// Stacked firewood rack with side stakes and a chopping stump beside it.
export function firewoodStack() {
  const FRAME = '#5c4028';
  const LOG_A = '#7e5c3b';
  const LOG_B = '#96724c';
  const CUT = '#c9aa7c';

  const parts = [
    // Rack skids and end stakes
    box(1.36, 0.08, 0.09, -0.25, 0.04, -0.2, FRAME),
    box(1.36, 0.08, 0.09, -0.25, 0.04, 0.2, FRAME),
    box(0.08, 0.84, 0.08, -0.88, 0.42, -0.2, FRAME),
    box(0.08, 0.84, 0.08, -0.88, 0.42, 0.2, FRAME),
    box(0.08, 0.84, 0.08, 0.38, 0.42, -0.2, FRAME),
    box(0.08, 0.84, 0.08, 0.38, 0.42, 0.2, FRAME),
    // Chopping stump beside the rack
    cyl(0.21, 0.25, 0.48, 7, 0.88, 0.24, 0.06, FRAME),
    cyl(0.19, 0.19, 0.03, 7, 0.88, 0.49, 0.06, CUT),
  ];

  // 2 rows of neatly stacked firewood logs
  const stack = [
    [-0.64, 0.18, LOG_A], [-0.38, 0.18, LOG_B], [-0.12, 0.18, LOG_A], [0.14, 0.18, LOG_B],
    [-0.51, 0.38, LOG_B], [-0.25, 0.38, LOG_A], [0.01, 0.38, LOG_B],
    [-0.38, 0.56, LOG_A], [-0.12, 0.56, LOG_B],
  ];
  for (const [sx, sy, col] of stack) {
    parts.push(cyl(0.1, 0.11, 0.56, 6, sx, sy, 0, col, PI / 2, 0));
  }

  return merge(parts);
}

// National park slatted timber bench with backrest (1.9 m wide along X, faces +Z).
export function rangerBench() {
  const FRAME = '#2a6f63';
  const WOOD_A = '#9c7852';
  const WOOD_B = '#8a6845';
  const DARK = '#4a3220';

  return merge([
    // Left and right leg frames + backrest supports
    box(0.1, 0.44, 0.54, -0.76, 0.22, 0, FRAME),
    box(0.1, 0.44, 0.54, 0.76, 0.22, 0, FRAME),
    box(0.08, 0.52, 0.08, -0.76, 0.66, -0.24, DARK, -0.18, 0, 0),
    box(0.08, 0.52, 0.08, 0.76, 0.66, -0.24, DARK, -0.18, 0, 0),
    box(1.52, 0.07, 0.07, 0, 0.2, 0, DARK),
    // Seat and backrest planks
    box(1.9, 0.06, 0.2, 0, 0.46, 0.12, WOOD_A),
    box(1.9, 0.06, 0.2, 0, 0.46, -0.11, WOOD_B),
    box(1.9, 0.14, 0.055, 0, 0.68, -0.23, WOOD_B, -0.18, 0, 0),
    box(1.9, 0.14, 0.055, 0, 0.84, -0.26, WOOD_A, -0.18, 0, 0),
  ]);
}

// Mossy fallen cypress log for the clearing rim (3.3 m along Z).
export function fallenLog() {
  const BARK = '#543c27';
  const CUT = '#8f7250';
  const MOSS = '#5b7a3d';

  return merge([
    cyl(0.24, 0.31, 3.2, 7, 0, 0.26, 0, BARK, PI / 2, 0),
    cyl(0.2, 0.2, 0.04, 7, 0, 0.26, 1.61, CUT, PI / 2, 0),
    cyl(0.07, 0.13, 0.85, 5, 0.28, 0.46, -0.5, BARK, 0.2, -0.72),
    box(0.32, 0.08, 0.9, 0.02, 0.54, 0.4, MOSS),
    box(0.26, 0.07, 0.7, -0.04, 0.52, -0.8, MOSS),
  ]);
}

// Weathered cut cypress stump with flared base and pale sawn top.
export function treeStump() {
  const BARK = '#583f28';
  const CUT = '#c4a478';
  const MOSS = '#5b7a3d';

  return merge([
    cyl(0.25, 0.34, 0.48, 7, 0, 0.24, 0, BARK),
    cyl(0.23, 0.23, 0.03, 7, 0, 0.49, 0, CUT),
    box(0.22, 0.1, 0.22, 0.16, 0.12, 0.18, MOSS, 0, 0.4),
  ]);
}
