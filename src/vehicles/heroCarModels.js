/**
 * Neon Coast — Hero Car Procedural Models (T-002)
 *
 * Close-up detailed replacements for the player's vehicle and nearest traffic.
 *
 * Conventions:
 * - Units in metres; y = 0 is road level (bottom of tyres at y = 0); +Z is forward; centred on x = 0.
 * - `#ffffff` is used ONLY on repaintable exterior body panels (the game tints `#ffffff` per car;
 *   all glass, chrome, trim, stripes, interior and tyre colours stay fixed).
 * - Each car exports:
 *     { body(), wheel(), wheelAt: [FL, FR, RL, RR], steerFront: true, glow(), lights: { head, tail } }
 * - `wheel()` builds ONE wheel centred at [0, 0, 0] with its axle along X (symmetric across ±X so the
 *   same mesh renders cleanly on both left and right sides when spun around X and steered around Y).
 * - `wheelAt` order: [front-left (+X,+Z), front-right (-X,+Z), rear-left (+X,-Z), rear-right (-X,-Z)].
 * - Emissive lenses (headlights, tail-light bars, amber indicators, taxi sign) live solely in `glow()`.
 * - All five designs are 100% original 80s silhouettes (no real makes, models, liveries or logos).
 * - Uses only house helpers (`box`, `cyl`, `merge`, `PI`, `shaped`) with vertex colours.
 *
 * Export | Body Size (W × H × L m) | Body Tris | Wheel Size (W × D m) | Wheel Tris | Glow Tris | Budgets
 * -------|-------------------------|-----------|----------------------|------------|-----------|-------------------
 * sedan  | 2.06 × 1.45 × 4.59      | 1,224     | 0.27 × 0.68          | 268        | 144       | ≤ 3,500 / ≤ 300
 * coupe  | 2.06 × 1.39 × 4.49      | 1,452     | 0.28 × 0.66          | 280        | 120       | ≤ 3,500 / ≤ 300
 * wedge  | 2.17 × 1.18 × 4.67      | 1,344     | 0.31 × 0.68          | 280        | 156       | ≤ 3,500 / ≤ 300
 * muscle | 2.14 × 1.45 × 5.13      | 1,464     | 0.32 × 0.72          | 292        | 272       | ≤ 3,500 / ≤ 300
 * taxi   | 2.10 × 1.79 × 4.70      | 1,808     | 0.28 × 0.70          | 284        | 156       | ≤ 3,500 / ≤ 300
 */

import { box, cyl, merge, PI } from '../core/util.js';
import { shaped } from './models.js';

// ---------------------------------------------------------------------------
// Shared Palette (`PAINT` is strictly pure white for per-instance repainting)
// ---------------------------------------------------------------------------
const PAINT = '#ffffff';
const GLASS = '#18202e';
const GLASS_DEEP = '#111722';
const TRIM = '#191822';
const BUMPER = '#22212d';
const GRILLE = '#111118';
const WELL = '#0b0b10';
const CHROME = '#cdd2dc';
const ALLOY = '#c1c6d2';
const HUB_DARK = '#292b36';
const TYRE = '#0e0e14';
const TYRE_SIDE = '#191922';
const PLATE = '#e8e2d2';
const SEAM = '#2d2b38';

const GLOW_HEAD = '#fff8dc';
const GLOW_TAIL = '#ff142c';
const GLOW_AMBER = '#ff9c18';
const GLOW_REV = '#e6eef8';
const GLOW_TAXI = '#ffd24c';

// ---------------------------------------------------------------------------
// Shared geometry helpers (built exclusively from `box`, `cyl`, `shaped`)
// ---------------------------------------------------------------------------

// Symmetric wheel centred at [0, 0, 0], axle along X (spins around X, steers around Y).
// `style`: 'alloy6' | 'lace8' | 'turbine' | 'mag5' | 'steelie'
function makeWheel(r, w, style) {
  const parts = [
    // Chamfered 16-segment tyre profile (divisible by 4 so bottom touches y = 0.0000 cleanly)
    cyl(r, r, w * 0.78, 16, 0, 0, 0, TYRE, 0, PI / 2),
    cyl(r * 0.91, r * 0.91, w, 16, 0, 0, 0, TYRE_SIDE, 0, PI / 2),
  ];

  if (style === 'steelie') {
    // Classic 80s taxi black steel rim + bright chrome dog-dish centre hubcap (284 tris)
    parts.push(
      cyl(r * 0.64, r * 0.64, w * 1.02, 12, 0, 0, 0, HUB_DARK, 0, PI / 2),
      cyl(r * 0.42, r * 0.42, w * 1.07, 12, 0, 0, 0, CHROME, 0, PI / 2),
      cyl(r * 0.16, r * 0.16, w * 1.11, 6, 0, 0, 0, TRIM, 0, PI / 2),
    );
    // 3 through-bars forming 6 bright rim trim lugs around the steel dish
    for (let i = 0; i < 3; i++) {
      parts.push(box(w * 1.04, r * 0.09, r * 1.16, 0, 0, 0, ALLOY, (i * PI) / 3, 0, 0));
    }
    return merge(parts);
  }

  // Alloy outer rim lip + deep recessed dark dish barrel
  parts.push(
    cyl(r * 0.65, r * 0.65, w * 1.02, 12, 0, 0, 0, ALLOY, 0, PI / 2),
    cyl(r * 0.55, r * 0.55, w * 1.035, 8, 0, 0, 0, HUB_DARK, 0, PI / 2),
  );

  if (style === 'alloy6') {
    // 3 crossed bars -> crisp 6-spoke 80s alloy (268 tris)
    for (let i = 0; i < 3; i++) {
      parts.push(box(w * 1.055, r * 0.11, r * 1.14, 0, 0, 0, ALLOY, (i * PI) / 3, 0, 0));
    }
  } else if (style === 'lace8') {
    // 4 crossed slim bars -> sporty 8-spoke convertible wheel (280 tris)
    for (let i = 0; i < 4; i++) {
      parts.push(box(w * 1.055, r * 0.085, r * 1.15, 0, 0, 0, CHROME, (i * PI) / 4, 0, 0));
    }
  } else if (style === 'turbine') {
    // 4 angled directional aero blades -> retro-futuristic wedge wheel (280 tris)
    for (let i = 0; i < 4; i++) {
      parts.push(box(w * 1.055, r * 0.14, r * 1.14, 0, 0, 0, ALLOY, (i * PI) / 4 + 0.18, 0, 0));
    }
  } else {
    // 5 chunky radial muscle mag spokes (292 tris)
    for (let i = 0; i < 5; i++) {
      const a = (i * PI * 2) / 5;
      const rad = r * 0.30;
      parts.push(box(w * 1.06, r * 0.15, r * 0.56, 0, Math.sin(a) * rad, Math.cos(a) * rad, CHROME, -a, 0, 0));
    }
  }

  // Centre hubcap nut boss
  parts.push(cyl(r * 0.19, r * 0.19, w * 1.09, 6, 0, 0, 0, CHROME, 0, PI / 2));
  return merge(parts);
}

// Exact flat-ended sheared pillar connecting (x0, y0, z0) -> (x1, y1, z1) with y1 > y0.
// Top and bottom caps stay strictly horizontal so pillars meet roof and beltline flush
// with zero overhanging corners.
function pillar(x0, y0, z0, x1, y1, z1, tx, tz, hex) {
  const h = y1 - y0;
  const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5, mz = (z0 + z1) * 0.5;
  const dx = (x1 - x0) * 0.5, dz = (z1 - z0) * 0.5;
  return shaped(tx, h, tz, mx, my, mz, hex, (lx, ly, lz) => [
    lx + (ly > 0 ? dx : -dx),
    ly,
    lz + (ly > 0 ? dz : -dz),
  ]);
}

// Sculpted open wheel arch with 5-segment flared lip, painted upper fender spandrels,
// and recessed dark wheel-well liner so turning wheels sit inside a real cut-out.
function addWheelArch(parts, { side, zc, rw, rArch, halfW, depth, yTop, flare = 0.055 }) {
  const xMid = side * (halfW - depth * 0.5);
  const xInner = side * (halfW - depth);
  const segs = 5;
  const lipThick = 0.072;
  const lipW = depth * 0.56 + flare;
  const lipX = side * (halfW + flare * 0.5 - lipW * 0.5 + 0.005);

  // 5 angled painted arch brow segments wrapping cleanly over the open tyre recess
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * PI;
    const a1 = ((i + 1) / segs) * PI;
    const am = (a0 + a1) * 0.5;
    const rc = rArch + lipThick * 0.42;
    const segLen = 2 * rc * Math.sin(PI / (segs * 2)) + 0.025;
    const y = rw + rc * Math.sin(am);
    const z = zc + rc * Math.cos(am);
    parts.push(box(lipW, lipThick, segLen, lipX, y, z, PAINT, PI * 0.5 - am, 0, 0));
  }

  // Upper fender crown strip closing the area between the top of the arch and yTop
  const archTopY = rw + rArch + lipThick * 0.35;
  if (yTop > archTopY + 0.01) {
    const h = yTop - archTopY;
    parts.push(box(depth, h, rArch * 2.04, xMid, archTopY + h * 0.5, zc, PAINT));
  }

  // Front & rear corner spandrel triangles filling between the arch shoulders and the body wall
  const spH = Math.max(0.14, yTop - (rw + rArch * 0.48));
  const spY = yTop - spH * 0.5;
  for (const dir of [-1, 1]) {
    const zMid = zc + dir * (rArch * 0.86);
    parts.push(shaped(depth, spH, rArch * 0.36, xMid, spY, zMid, PAINT, (lx, ly, lz) => {
      const towardArch = (dir > 0 && lz < 0) || (dir < 0 && lz > 0);
      return [lx, towardArch && ly < 0 ? ly + spH * 0.55 : ly, lz];
    }));
  }

  // Dark inner wheel-well liner (back wall + upper ceiling tucked strictly inside the arch lip)
  const wellH = rArch + 0.08;
  parts.push(box(0.05, wellH, rArch * 1.90, xInner, rw + wellH * 0.5 - 0.14, zc, WELL));
  parts.push(box(depth - 0.04, 0.04, rArch * 1.04, side * (halfW - depth * 0.54), rw + rArch - 0.015, zc, WELL));
}

// Side wing mirror on an angled stalk mounted near the A-pillar base.
function addMirror(parts, side, xBase, yBase, zBase, bodyHex = PAINT) {
  parts.push(
    box(0.12, 0.04, 0.06, side * (xBase + 0.05), yBase, zBase, TRIM, 0, 0, side * 0.18),
    shaped(0.14, 0.09, 0.09, side * (xBase + 0.12), yBase + 0.03, zBase - 0.01, bodyHex, (lx, ly, lz) => [
      lx,
      ly * (lz > 0 ? 0.78 : 1),
      lz,
    ]),
    box(0.11, 0.065, 0.02, side * (xBase + 0.12), yBase + 0.03, zBase - 0.052, GLASS),
  );
}

// Recessed licence plate frame (blank cream plate — no real text or logos).
function addPlate(parts, y, z, facingFront) {
  const s = facingFront ? 1 : -1;
  parts.push(
    box(0.42, 0.16, 0.03, 0, y, z, TRIM),
    box(0.36, 0.11, 0.02, 0, y, z + s * 0.014, PLATE),
  );
}

// Bevelled lower-body structural core with true wheel-arch cutouts (front/mid/rear zones).
function addChassisZones(parts, {
  halfW, depth, yBot, yBelt, zFront, zRear, zFA, zRA, rw, rArchF, rArchR, flare = 0.05,
}) {
  const h = yBelt - yBot;
  const yMid = (yBot + yBelt) * 0.5;
  const innerW = (halfW - depth) * 2;
  const fullL = zFront - zRear;

  // Narrow structural inner tub/floorpan clear of full-lock steered front tyres
  parts.push(box(innerW, h, fullL - 0.14, 0, yMid, (zFront + zRear) * 0.5, PAINT));
  // Dark underbody floorpan tray
  parts.push(box(innerW + 0.16, 0.07, fullL - 0.30, 0, yBot + 0.02, (zFront + zRear) * 0.5, WELL));

  // Outer lower body sections between and outside the 4 wheel openings
  const zMid0 = zRA + rArchR;
  const zMid1 = zFA - rArchF;
  const midL = zMid1 - zMid0;
  const fOverL = zFront - (zFA + rArchF);
  const rOverL = (zRA - rArchR) - zRear;

  for (const side of [-1, 1]) {
    const xOuterMid = side * (halfW - depth * 0.5);

    // Centre door-sill / lower flank panel (tapered inward slightly at rocker bottom for 80s bevel)
    parts.push(shaped(depth, h, midL, xOuterMid, yMid, (zMid0 + zMid1) * 0.5, PAINT, (lx, ly, lz) => [
      lx - (ly < 0 ? side * 0.035 : 0),
      ly,
      lz,
    ]));
    // Dark lower rocker skirt rail under the doors
    parts.push(box(0.06, 0.09, midL + 0.02, side * (halfW - 0.03), yBot + 0.04, (zMid0 + zMid1) * 0.5, TRIM));

    // Front overhang outer quarter panel ahead of front wheel arch
    if (fOverL > 0.05) {
      parts.push(shaped(depth, h, fOverL, xOuterMid, yMid, zFA + rArchF + fOverL * 0.5, PAINT, (lx, ly, lz) => [
        lx - (lz > 0 ? side * 0.035 : 0) - (ly < 0 ? side * 0.03 : 0),
        ly + (lz > 0 && ly < 0 ? 0.05 : 0),
        lz,
      ]));
    }

    // Rear overhang outer quarter panel behind rear wheel arch
    if (rOverL > 0.05) {
      parts.push(shaped(depth, h, rOverL, xOuterMid, yMid, zRear + rOverL * 0.5, PAINT, (lx, ly, lz) => [
        lx - (lz < 0 ? side * 0.03 : 0) - (ly < 0 ? side * 0.03 : 0),
        ly + (lz < 0 && ly < 0 ? 0.06 : 0),
        lz,
      ]));
    }

    // Sculpted open wheel arches on front & rear corners
    addWheelArch(parts, { side, zc: zFA, rw, rArch: rArchF, halfW, depth, yTop: yBelt, flare });
    addWheelArch(parts, { side, zc: zRA, rw, rArch: rArchR, halfW, depth, yTop: yBelt, flare });
  }
}

// ===========================================================================
// 1. SEDAN — Everyday 80s 4-door saloon (4.46 m × 1.96 m × 1.44 m)
// ===========================================================================
export const sedan = {
  wheelAt: [
    [0.84, 0.34, 1.36],
    [-0.84, 0.34, 1.36],
    [0.84, 0.34, -1.32],
    [-0.84, 0.34, -1.32],
  ],
  steerFront: true,
  lights: {
    head: [[0.64, 0.67, 2.21], [-0.64, 0.67, 2.21]],
    tail: [[0.64, 0.74, -2.21], [-0.64, 0.74, -2.21]],
  },
  wheel: () => makeWheel(0.34, 0.25, 'alloy6'),

  body: () => {
    const parts = [];
    // Lower body with real open wheel arches (y = 0.24..0.78)
    addChassisZones(parts, {
      halfW: 0.94, depth: 0.34, yBot: 0.24, yBelt: 0.78,
      zFront: 2.18, zRear: -2.18, zFA: 1.36, zRA: -1.32,
      rw: 0.34, rArchF: 0.42, rArchR: 0.42, flare: 0.045,
    });

    // Bevelled upper shoulder deck: gently sloping 80s bonnet, flat beltline, crisp boot deck
    parts.push(
      // Bonnet (z = 0.70..2.16) sloping subtly forward with chamfered outer edges
      shaped(1.88, 0.18, 1.46, 0, 0.87, 1.43, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.95 : 1) * (z > 0 ? 0.96 : 1),
        y > 0 && z > 0 ? y - 0.11 : y,
        z,
      ]),
      // Subtle raised bonnet centre power line
      shaped(0.86, 0.04, 1.24, 0, 0.92, 1.40, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.88 : 1),
        z > 0 ? y - 0.08 : y,
        z,
      ]),
      // Rear boot deck (z = -2.16..-1.16) with slight 80s bevel
      shaped(1.88, 0.18, 1.00, 0, 0.87, -1.66, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.95 : 1) * (z < 0 ? 0.96 : 1),
        y > 0 && z < 0 ? y - 0.04 : y,
        z,
      ]),
      // Mid-cabin shoulder sills left & right under the side windows
      shaped(1.88, 0.16, 1.92, 0, 0.86, -0.24, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z]),
    );

    // Greenhouse: recessed dark glass core + distinct painted A/B/C pillars and bevelled roof panel
    parts.push(
      // Recessed cabin glass volume (inward from the pillars!)
      shaped(1.52, 0.48, 1.88, 0, 1.16, -0.24, GLASS, (x, y, z) => [
        x * (y > 0 ? 0.82 : 1),
        y,
        y > 0 ? (z > 0 ? z - 0.44 : z + 0.34) : z,
      ]),
      // Bevelled painted roof panel sitting atop the glass & pillars
      shaped(1.36, 0.07, 1.16, 0, 1.41, -0.29, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z * (y > 0 ? 0.95 : 1)]),
      // Dark windscreen cowl & wiper deck
      box(1.54, 0.06, 0.18, 0, 0.95, 0.72, TRIM),
    );

    // Painted A, B, C pillars + upper roof-side rails framing the recessed windows flush to the roof
    for (const side of [-1, 1]) {
      // Raked A-pillar following the exact windscreen tumblehome & rake (y = 0.92 -> 1.40)
      parts.push(pillar(side * 0.80, 0.92, 0.70, side * 0.65, 1.40, 0.27, 0.085, 0.10, PAINT));
      // Dark-trimmed B-pillar separating front & rear door glass
      parts.push(pillar(side * 0.80, 0.92, -0.22, side * 0.65, 1.40, -0.22, 0.075, 0.10, TRIM));
      // Broad 80s painted C-pillar joining rear deck to roof cleanly with zero overhang
      parts.push(pillar(side * 0.80, 0.92, -1.16, side * 0.65, 1.40, -0.84, 0.10, 0.24, PAINT));
      // Upper roof gutter rail
      parts.push(box(0.08, 0.055, 1.16, side * 0.65, 1.40, -0.29, PAINT));
      // Chrome lower window sill trim
      parts.push(box(0.03, 0.03, 1.72, side * 0.84, 0.94, -0.24, CHROME));

      // Door shut-lines (vertical seams for 4-door layout, stopping clear of the rear wheel arch)
      parts.push(
        box(0.02, 0.52, 0.02, side * 0.945, 0.56, 0.68, SEAM),
        box(0.02, 0.54, 0.02, side * 0.945, 0.56, -0.20, SEAM),
        box(0.02, 0.44, 0.02, side * 0.945, 0.61, -0.88, SEAM),
        box(0.04, 0.065, 1.72, side * 0.945, 0.60, 0.02, TRIM),
        box(0.04, 0.04, 0.14, side * 0.93, 0.80, -0.05, TRIM), // front door handle
        box(0.04, 0.04, 0.14, side * 0.93, 0.80, -0.78, TRIM), // rear door handle
      );
      addMirror(parts, side, 0.84, 0.96, 0.54, PAINT);
    }

    // Front fascia: slatted 80s grille, chrome surround, headlamp housings, bumper & chin air dam
    parts.push(
      box(1.76, 0.28, 0.08, 0, 0.66, 2.16, GRILLE),
      box(0.90, 0.22, 0.05, 0, 0.66, 2.19, CHROME),
      box(0.84, 0.18, 0.06, 0, 0.66, 2.20, GRILLE),
      // 3 horizontal grille slats
      box(0.82, 0.02, 0.04, 0, 0.71, 2.21, CHROME),
      box(0.82, 0.02, 0.04, 0, 0.66, 2.21, CHROME),
      box(0.82, 0.02, 0.04, 0, 0.61, 2.21, CHROME),
      // Front bumper with wrap-around impact moulding + lower chin air dam
      box(1.92, 0.17, 0.14, 0, 0.42, 2.20, BUMPER),
      box(1.94, 0.04, 0.04, 0, 0.43, 2.26, CHROME),
      shaped(1.78, 0.11, 0.12, 0, 0.29, 2.14, TRIM, (x, y, z) => [x * 0.96, y, y < 0 ? z - 0.04 : z]),
    );
    addPlate(parts, 0.40, 2.25, true);

    // Rear fascia: recessed tail-light panel, bumper, boot seam, plate, chrome exhaust tip
    parts.push(
      box(1.78, 0.24, 0.08, 0, 0.74, -2.16, GRILLE),
      box(1.92, 0.17, 0.14, 0, 0.44, -2.20, BUMPER),
      box(1.94, 0.04, 0.04, 0, 0.45, -2.26, CHROME),
      box(1.48, 0.02, 0.02, 0, 0.95, -2.12, SEAM), // boot shut line
      cyl(0.045, 0.045, 0.22, 6, -0.58, 0.27, -2.18, CHROME, PI / 2),
      cyl(0.032, 0.032, 0.24, 6, -0.58, 0.27, -2.185, GRILLE, PI / 2),
    );
    addPlate(parts, 0.68, -2.19, false);

    return merge(parts);
  },

  glow: () => {
    const parts = [
      // Recessed twin rectangular headlights (white) + outer wrap-around amber front indicators
      box(0.36, 0.14, 0.04, 0.64, 0.67, 2.20, GLOW_HEAD),
      box(0.36, 0.14, 0.04, -0.64, 0.67, 2.20, GLOW_HEAD),
      box(0.11, 0.13, 0.06, 0.87, 0.66, 2.18, GLOW_AMBER),
      box(0.11, 0.13, 0.06, -0.87, 0.66, 2.18, GLOW_AMBER),
      // Wide 80s red tail-light clusters + outer amber turn indicators + inner reverse lamps
      box(0.46, 0.14, 0.04, 0.56, 0.75, -2.20, GLOW_TAIL),
      box(0.46, 0.14, 0.04, -0.56, 0.75, -2.20, GLOW_TAIL),
      box(0.14, 0.12, 0.05, 0.85, 0.75, -2.19, GLOW_AMBER),
      box(0.14, 0.12, 0.05, -0.85, 0.75, -2.19, GLOW_AMBER),
      box(0.18, 0.06, 0.04, 0.34, 0.68, -2.20, GLOW_REV),
      box(0.18, 0.06, 0.04, -0.34, 0.68, -2.20, GLOW_REV),
      // Subtle centre reflector strip connecting tail cluster
      box(0.46, 0.05, 0.03, 0, 0.79, -2.19, GLOW_TAIL),
      // High-mount brake strip inside rear glass
      box(0.34, 0.04, 0.03, 0, 0.99, -1.16, GLOW_TAIL),
    ];
    return merge(parts);
  },
};

// ===========================================================================
// 2. COUPE — Open-top 80s convertible with sunken 2-seat cockpit (4.36 × 1.94 m)
// ===========================================================================
export const coupe = {
  wheelAt: [
    [0.83, 0.33, 1.34],
    [-0.83, 0.33, 1.34],
    [0.83, 0.33, -1.30],
    [-0.83, 0.33, -1.30],
  ],
  steerFront: true,
  lights: {
    head: [[0.62, 0.63, 2.15], [-0.62, 0.63, 2.15]],
    tail: [[0.60, 0.76, -2.16], [-0.60, 0.76, -2.16]],
  },
  wheel: () => makeWheel(0.33, 0.26, 'lace8'),

  body: () => {
    const parts = [];
    const TUB = '#26172c';
    const SEAT = '#7f223e';
    const SEAT_HI = '#9b304f';
    const TEAL_LINE = '#18e6f0';

    // Lower body with real open wheel arches (low sporty beltline y = 0.22..0.74)
    addChassisZones(parts, {
      halfW: 0.92, depth: 0.32, yBot: 0.22, yBelt: 0.74,
      zFront: 2.14, zRear: -2.14, zFA: 1.34, zRA: -1.30,
      rw: 0.33, rArchF: 0.40, rArchR: 0.40, flare: 0.05,
    });

    // Upper body split around the sunken open-top cockpit (z = -0.96..+0.44):
    // long sleek sloping bonnet, sculpted rear tonneau deck, and low side door tops
    parts.push(
      // Long sloping bonnet (z = 0.42..2.12)
      shaped(1.84, 0.18, 1.70, 0, 0.83, 1.27, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.95 : 1) * (z > 0 ? 0.94 : 1),
        y > 0 && z > 0 ? y - 0.14 : y,
        z,
      ]),
      // Subtle bonnet centre crease & slim recessed louver slots
      box(0.05, 0.025, 1.16, 0, 0.875, 1.20, CHROME, 0.08),
      box(0.24, 0.02, 0.40, 0.34, 0.865, 1.18, TRIM, 0.08),
      box(0.24, 0.02, 0.40, -0.34, 0.865, 1.18, TRIM, 0.08),

      // Rear deck & folded convertible soft-top boot cover (z = -2.12..-0.96)
      shaped(1.84, 0.20, 1.16, 0, 0.84, -1.54, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.95 : 1) * (z < 0 ? 0.95 : 1),
        y,
        z,
      ]),
      // Folded soft-top tonneau bolster tucked behind the seats
      shaped(1.52, 0.14, 0.36, 0, 0.98, -1.10, TRIM, (x, y, z) => [x * (y > 0 ? 0.92 : 1), y, z]),
      // Subtle duck-lip rear boot spoiler
      shaped(1.66, 0.09, 0.20, 0, 0.96, -2.04, PAINT, (x, y, z) => [x * 0.97, y > 0 && z < 0 ? y + 0.05 : y, z]),

      // Left & right raised door sills flanking the sunken cockpit
      shaped(0.20, 0.18, 1.44, 0.82, 0.83, -0.26, PAINT, (x, y, z) => [x * (y > 0 ? 0.86 : 1), y, z]),
      shaped(0.20, 0.18, 1.44, -0.82, 0.83, -0.26, PAINT, (x, y, z) => [x * (y > 0 ? 0.86 : 1), y, z]),
    );

    // Sunken open-top cockpit interior (tub floor, centre console, dashboard, steering wheel, 2 bucket seats)
    parts.push(
      box(1.44, 0.06, 1.38, 0, 0.54, -0.28, TUB), // sunken cockpit floor
      box(0.22, 0.24, 1.24, 0, 0.67, -0.26, TRIM), // centre transmission tunnel
      cyl(0.03, 0.025, 0.16, 6, 0, 0.84, -0.02, CHROME, 0.18), // shifter stalk
      box(0.05, 0.05, 0.05, 0, 0.92, 0.00, SEAT), // shifter knob
      // Sculpted dashboard & instrument binnacle
      box(1.48, 0.26, 0.34, 0, 0.86, 0.32, TRIM),
      box(0.54, 0.10, 0.24, 0.40, 1.00, 0.28, BUMPER), // driver gauge hood
      box(0.42, 0.07, 0.03, 0.40, 0.98, 0.16, '#1c3b4c'), // digital 80s dash screen
      // Steering column + octagonal wheel rim on left (+X) driver side
      cyl(0.035, 0.04, 0.26, 6, 0.40, 0.91, 0.12, TRIM, PI * 0.5 + 0.28),
      cyl(0.15, 0.15, 0.035, 10, 0.40, 0.95, 0.01, TRIM, PI * 0.5 + 0.28),
      cyl(0.09, 0.09, 0.042, 8, 0.40, 0.95, 0.01, CHROME, PI * 0.5 + 0.28),
    );

    // Two sculpted sports bucket seats with side bolsters & headrests
    for (const sx of [0.40, -0.40]) {
      parts.push(
        box(0.48, 0.12, 0.52, sx, 0.63, -0.34, SEAT), // cushion
        box(0.08, 0.15, 0.50, sx + 0.22, 0.67, -0.34, SEAT_HI), // left bolster
        box(0.08, 0.15, 0.50, sx - 0.22, 0.67, -0.34, SEAT_HI), // right bolster
        box(0.46, 0.52, 0.11, sx, 0.90, -0.62, SEAT, -0.18), // seat back
        box(0.26, 0.18, 0.10, sx, 1.22, -0.69, SEAT_HI, -0.12), // headrest
      );
      // Twin chrome sports roll hoops behind each headrest
      parts.push(
        box(0.055, 0.36, 0.055, sx + 0.18, 1.15, -0.94, CHROME),
        box(0.055, 0.36, 0.055, sx - 0.18, 1.15, -0.94, CHROME),
        box(0.41, 0.055, 0.055, sx, 1.33, -0.94, CHROME),
      );
    }

    // Raked chrome-framed wrap-around windscreen with exact flush A-pillars & recessed glass
    parts.push(
      box(1.52, 0.055, 0.06, 0, 1.35, 0.11, CHROME, -0.58), // top header rail
      pillar(0.82, 0.92, 0.40, 0.74, 1.35, 0.11, 0.065, 0.065, CHROME), // left A-pillar
      pillar(-0.82, 0.92, 0.40, -0.74, 1.35, 0.11, 0.065, 0.065, CHROME), // right A-pillar
      shaped(1.52, 0.43, 0.035, 0, 1.135, 0.255, GLASS, (x, y, z) => [
        x * (y > 0 ? 0.92 : 1),
        y,
        z + (y > 0 ? -0.14 : 0.14),
      ]), // recessed windscreen glass flush inside frame
      box(0.16, 0.05, 0.04, 0, 1.28, 0.14, TRIM), // rear-view mirror
    );

    // Flank details: neon-cyan 80s accent stripe, 2-door seams, flush handles, mirrors
    for (const side of [-1, 1]) {
      parts.push(
        box(0.03, 0.04, 1.72, side * 0.925, 0.66, 0.02, TEAL_LINE),
        box(0.02, 0.50, 0.02, side * 0.925, 0.56, 0.46, SEAM),
        box(0.02, 0.50, 0.02, side * 0.925, 0.56, -0.78, SEAM),
        box(0.04, 0.035, 0.15, side * 0.91, 0.80, -0.56, CHROME),
      );
      addMirror(parts, side, 0.84, 0.92, 0.44, PAINT);
    }

    // Front fascia: wide low grille slot, slim chrome bumpers, front air dam, twin exhausts
    parts.push(
      box(1.74, 0.18, 0.08, 0, 0.61, 2.12, GRILLE),
      box(0.84, 0.13, 0.05, 0, 0.60, 2.15, GRILLE),
      box(0.84, 0.025, 0.04, 0, 0.60, 2.16, CHROME),
      box(1.88, 0.14, 0.14, 0, 0.39, 2.16, BUMPER),
      box(1.90, 0.045, 0.05, 0, 0.40, 2.22, CHROME),
      box(1.72, 0.09, 0.10, 0, 0.27, 2.10, TRIM),
      // Rear fascia & twin chrome exhausts
      box(1.76, 0.20, 0.08, 0, 0.76, -2.12, GRILLE),
      box(1.88, 0.14, 0.14, 0, 0.40, -2.16, BUMPER),
      box(1.90, 0.045, 0.05, 0, 0.41, -2.22, CHROME),
      cyl(0.045, 0.045, 0.22, 6, 0.52, 0.26, -2.14, CHROME, PI / 2),
      cyl(0.045, 0.045, 0.22, 6, -0.52, 0.26, -2.14, CHROME, PI / 2),
    );
    addPlate(parts, 0.64, -2.15, false);

    return merge(parts);
  },

  glow: () => {
    const parts = [
      // Slim dual-bar 80s roadster headlights + amber corner markers
      box(0.42, 0.10, 0.04, 0.62, 0.63, 2.15, GLOW_HEAD),
      box(0.42, 0.10, 0.04, -0.62, 0.63, 2.15, GLOW_HEAD),
      box(0.11, 0.09, 0.05, 0.86, 0.62, 2.13, GLOW_AMBER),
      box(0.11, 0.09, 0.05, -0.86, 0.62, 2.13, GLOW_AMBER),
      // Full-width glowing neon-era crimson tail-light bar + outer amber turn signals
      box(1.42, 0.12, 0.04, 0, 0.76, -2.16, GLOW_TAIL),
      box(0.13, 0.12, 0.05, 0.80, 0.76, -2.15, GLOW_AMBER),
      box(0.13, 0.12, 0.05, -0.80, 0.76, -2.15, GLOW_AMBER),
      box(0.18, 0.05, 0.04, 0.32, 0.68, -2.16, GLOW_REV),
      box(0.18, 0.05, 0.04, -0.32, 0.68, -2.16, GLOW_REV),
      // Subtle centre-console dash glow accent
      box(0.36, 0.03, 0.02, 0.40, 0.98, 0.145, '#18f0ff'),
    ];
    return merge(parts);
  },
};

// ===========================================================================
// 3. WEDGE — Original 80s low-slung wedge supercar with pop-up lights
//    (4.56 m × 2.08 m × 1.15 m; no real supercar replica)
// ===========================================================================
export const wedge = {
  wheelAt: [
    [0.88, 0.34, 1.38],
    [-0.88, 0.34, 1.38],
    [0.91, 0.34, -1.34],
    [-0.91, 0.34, -1.34],
  ],
  steerFront: true,
  lights: {
    head: [[0.58, 0.74, 1.88], [-0.58, 0.74, 1.88]],
    tail: [[0.64, 0.72, -2.26], [-0.64, 0.72, -2.26]],
  },
  wheel: () => makeWheel(0.34, 0.28, 'turbine'),

  body: () => {
    const parts = [];
    const CARBON = '#1c1c28';
    const ENGINE = '#4c5162';

    // Wide, ultra-low lower body with wide open wheel arches (y = 0.17..0.70)
    addChassisZones(parts, {
      halfW: 1.00, depth: 0.38, yBot: 0.17, yBelt: 0.70,
      zFront: 2.22, zRear: -2.22, zFA: 1.38, zRA: -1.34,
      rw: 0.34, rArchF: 0.41, rArchR: 0.43, flare: 0.06,
    });

    // Razor-sharp sloping wedge nose (z = 0.62..2.26), meeting front fender tops cleanly
    parts.push(
      shaped(1.98, 0.26, 1.64, 0, 0.68, 1.44, PAINT, (x, y, z) => [
        x * (z > 0 ? 0.92 : 1) * (y > 0 ? 0.96 : 1),
        y > 0 ? (z > 0 ? y - 0.30 : y + 0.04) : (z > 0 ? y - 0.12 : y),
        z,
      ]),
      // Sculpted upper fender peaks bridging the front wheel arches smoothly into the sloped nose
      shaped(0.42, 0.16, 1.10, 0.78, 0.75, 1.24, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.88 : 1),
        y > 0 && z > 0 ? y - 0.14 : y,
        z,
      ]),
      shaped(0.42, 0.16, 1.10, -0.78, 0.75, 1.24, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.88 : 1),
        y > 0 && z > 0 ? y - 0.14 : y,
        z,
      ]),
      // Deep sculpted front chin splitter & central radiator intake duct
      shaped(1.90, 0.10, 0.28, 0, 0.20, 2.16, CARBON, (x, y, z) => [x * (z > 0 ? 0.92 : 1), y, z]),
      box(1.16, 0.14, 0.12, 0, 0.31, 2.21, GRILLE),
      box(1.12, 0.025, 0.06, 0, 0.31, 2.25, TRIM),
      // Recessed front bonnet NACA-style twin hood vents
      box(0.28, 0.025, 0.42, 0.28, 0.67, 1.38, GRILLE, 0.18),
      box(0.28, 0.025, 0.42, -0.28, 0.67, 1.38, GRILLE, 0.18),
    );

    // Pop-up headlight pods (deployed in crisp 80s wedge stance on the sloping front hood!)
    for (const sx of [0.58, -0.58]) {
      parts.push(
        // Painted angled pod lid housing
        shaped(0.36, 0.16, 0.34, sx, 0.72, 1.72, PAINT, (x, y, z) => [
          x * (y > 0 ? 0.92 : 1),
          y > 0 && z < 0 ? y - 0.10 : y,
          z,
        ]),
        // Dark recessed headlamp bezel frame facing forward
        box(0.32, 0.13, 0.05, sx, 0.72, 1.87, TRIM),
      );
    }

    // Forward-slung fighter-canopy greenhouse (roof peak only 1.14 m!)
    parts.push(
      // Steeply raked recessed panoramic windscreen & side glass
      shaped(1.56, 0.38, 1.56, 0, 0.93, 0.04, GLASS, (x, y, z) => [
        x * (y > 0 ? 0.78 : 1),
        y,
        y > 0 ? (z > 0 ? z - 0.56 : z + 0.18) : z,
      ]),
      // Low aerodynamic painted roof cap
      shaped(1.24, 0.065, 0.84, 0, 1.12, -0.18, PAINT, (x, y, z) => [x * (y > 0 ? 0.92 : 1), y, z]),
      // Rear bulkhead glass peeking behind the seats
      box(1.12, 0.24, 0.04, 0, 0.95, -0.60, GLASS_DEEP, 0.25),
    );

    // Wide sculpted rear haunches, flying buttress pillars & slatted mid-engine deck
    parts.push(
      // Raised muscular rear deck shoulders
      shaped(2.02, 0.22, 1.62, 0, 0.81, -1.44, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.96 : 1) * (z < 0 ? 0.96 : 1),
        y,
        z,
      ]),
      // Recessed dark mid-engine bay with metallic intake manifold bars + 4 angled deck louvres
      box(0.98, 0.08, 1.24, 0, 0.89, -1.36, GRILLE),
      box(0.22, 0.06, 0.92, 0.20, 0.91, -1.34, ENGINE),
      box(0.22, 0.06, 0.92, -0.20, 0.91, -1.34, ENGINE),
    );
    for (let i = 0; i < 4; i++) {
      parts.push(box(0.94, 0.03, 0.16, 0, 0.96, -0.92 - i * 0.28, CARBON, -0.24));
    }

    // Side structural details: flush steep A-pillars, flying buttresses, angular side scoops, mirrors
    for (const side of [-1, 1]) {
      // Steep flush A-pillar matching canopy windscreen rake (y = 0.74 -> 1.12)
      parts.push(pillar(side * 0.79, 0.74, 0.80, side * 0.61, 1.12, 0.24, 0.08, 0.09, PAINT));
      // Sweeping rear flying buttress fin descending from roof to rear haunch
      parts.push(shaped(0.16, 0.32, 1.12, side * 0.66, 0.96, -1.04, PAINT, (lx, ly, lz) => [
        lx,
        ly > 0 && lz < 0 ? ly - 0.24 : ly,
        lz,
      ]));
      // Angular twin-blade side intake scoop ahead of rear wheels
      parts.push(
        box(0.14, 0.28, 0.56, side * 0.98, 0.54, -0.58, GRILLE),
        box(0.17, 0.04, 0.58, side * 1.00, 0.60, -0.58, PAINT),
        box(0.17, 0.04, 0.54, side * 1.00, 0.48, -0.58, PAINT),
      );
      // Lower aero side skirt & door cut line
      parts.push(
        box(0.08, 0.08, 1.88, side * 1.01, 0.21, 0.02, CARBON),
        box(0.02, 0.46, 0.02, side * 1.005, 0.48, 0.54, SEAM),
        box(0.02, 0.46, 0.02, side * 1.005, 0.48, -0.50, SEAM),
      );
      addMirror(parts, side, 0.86, 0.82, 0.48, PAINT);
    }

    // Raised bridge-style 80s rear wing + aggressive rear diffuser & quad exhaust pipes
    parts.push(
      // Rear wing blade + side endplates + 2 central pylons
      shaped(1.94, 0.06, 0.34, 0, 1.12, -2.06, PAINT, (x, y, z) => [x, z < 0 ? y + 0.03 : y, z]),
      box(0.06, 0.24, 0.38, 0.96, 1.04, -2.06, PAINT),
      box(0.06, 0.24, 0.38, -0.96, 1.04, -2.06, PAINT),
      box(0.08, 0.22, 0.22, 0.46, 1.00, -2.04, CARBON),
      box(0.08, 0.22, 0.22, -0.46, 1.00, -2.04, CARBON),
      // Full-width recessed dark rear tail panel
      box(1.90, 0.28, 0.08, 0, 0.72, -2.22, GRILLE),
      // Sculpted lower rear bumper & 4-fin aero diffuser
      box(1.96, 0.20, 0.14, 0, 0.38, -2.22, CARBON),
    );
    for (const fx of [-0.66, -0.22, 0.22, 0.66]) {
      parts.push(box(0.04, 0.16, 0.22, fx, 0.24, -2.18, TRIM));
    }
    for (const ex of [-0.52, -0.38, 0.38, 0.52]) {
      parts.push(cyl(0.042, 0.042, 0.22, 6, ex, 0.28, -2.26, CHROME, PI / 2));
    }
    addPlate(parts, 0.44, -2.27, false);

    return merge(parts);
  },

  glow: () => {
    const parts = [
      // Pop-up rectangular white headlight lenses
      box(0.28, 0.10, 0.04, 0.58, 0.73, 1.89, GLOW_HEAD),
      box(0.28, 0.10, 0.04, -0.58, 0.73, 1.89, GLOW_HEAD),
      // Low nose daytime amber running/indicator slits
      box(0.28, 0.045, 0.04, 0.64, 0.42, 2.23, GLOW_AMBER),
      box(0.28, 0.045, 0.04, -0.64, 0.42, 2.23, GLOW_AMBER),
      // Segmented retro-synth twin red tail-light bars (upper + lower light strips)
      box(0.56, 0.065, 0.04, 0.62, 0.77, -2.26, GLOW_TAIL),
      box(0.56, 0.065, 0.04, -0.62, 0.77, -2.26, GLOW_TAIL),
      box(0.56, 0.065, 0.04, 0.62, 0.66, -2.26, GLOW_TAIL),
      box(0.56, 0.065, 0.04, -0.62, 0.66, -2.26, GLOW_TAIL),
      // Central signature red light bridge + outer amber indicators + reverse bars
      box(0.46, 0.045, 0.03, 0, 0.72, -2.255, GLOW_TAIL),
      box(0.10, 0.16, 0.05, 0.93, 0.72, -2.24, GLOW_AMBER),
      box(0.10, 0.16, 0.05, -0.93, 0.72, -2.24, GLOW_AMBER),
      box(0.16, 0.045, 0.04, 0.24, 0.63, -2.26, GLOW_REV),
      box(0.16, 0.045, 0.04, -0.24, 0.63, -2.26, GLOW_REV),
    ];
    return merge(parts);
  },
};

// ===========================================================================
// 4. MUSCLE — Long-bonnet fastback muscle car (4.96 m × 2.04 m × 1.42 m)
// ===========================================================================
export const muscle = {
  wheelAt: [
    [0.86, 0.36, 1.54],
    [-0.86, 0.36, 1.54],
    [0.89, 0.36, -1.48],
    [-0.89, 0.36, -1.48],
  ],
  steerFront: true,
  lights: {
    head: [[0.64, 0.72, 2.45], [-0.64, 0.72, 2.45]],
    tail: [[0.62, 0.76, -2.46], [-0.62, 0.76, -2.46]],
  },
  wheel: () => makeWheel(0.36, 0.29, 'mag5'),

  body: () => {
    const parts = [];
    const STRIPE = '#1c162e';

    // Long, beefy chassis with pronounced rear haunch flare & open wheel arches (y = 0.24..0.82)
    addChassisZones(parts, {
      halfW: 0.97, depth: 0.36, yBot: 0.24, yBelt: 0.82,
      zFront: 2.42, zRear: -2.42, zFA: 1.54, zRA: -1.48,
      rw: 0.36, rArchF: 0.44, rArchR: 0.46, flare: 0.065,
    });

    // Long muscular bonnet (z = 0.42..2.42), fastback beltline & flared rear haunches
    parts.push(
      shaped(1.94, 0.18, 2.00, 0, 0.91, 1.42, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.96 : 1) * (z > 0 ? 0.97 : 1),
        y > 0 && z > 0.4 ? y - 0.07 : y,
        z,
      ]),
      // Raised shaker/blower hood scoop with chrome twin-intake bezel
      shaped(0.56, 0.15, 0.96, 0, 1.05, 1.24, TRIM, (x, y, z) => [
        x * (y > 0 ? 0.88 : 1),
        y > 0 && z < 0 ? y - 0.05 : y,
        z,
      ]),
      box(0.48, 0.09, 0.06, 0, 1.06, 1.72, CHROME),
      box(0.40, 0.06, 0.05, 0, 1.06, 1.735, GRILLE),
      // Rear deck + kicked-up ducktail spoiler
      shaped(1.94, 0.18, 1.12, 0, 0.91, -1.86, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.96 : 1) * (z < 0 ? 0.96 : 1),
        y > 0 && z < -0.25 ? y + 0.08 : y,
        z,
      ]),
      // Mid-cabin shoulder sills
      shaped(1.94, 0.16, 1.76, 0, 0.90, -0.44, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z]),
      // Muscular sculpted hip-haunch bulges above the rear wheels
      shaped(2.04, 0.24, 1.18, 0, 0.80, -1.46, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z]),
    );

    // Classic fastback cabin: recessed dark glass + thick sweeping C-pillar buttresses + rear louvres
    parts.push(
      shaped(1.56, 0.44, 1.88, 0, 1.18, -0.52, GLASS, (x, y, z) => [
        x * (y > 0 ? 0.82 : 1),
        y,
        y > 0 ? (z > 0 ? z - 0.46 : z + 0.56) : z,
      ]),
      // Fastback roof panel
      shaped(1.34, 0.07, 0.96, 0, 1.40, -0.46, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z]),
      // Cowl panel at base of windscreen
      box(1.58, 0.05, 0.18, 0, 0.99, 0.46, TRIM),
    );
    // 4 matte-black fastback rear window slats (louvres)
    for (let i = 0; i < 4; i++) {
      parts.push(box(1.16, 0.03, 0.14, 0, 1.32 - i * 0.085, -1.04 - i * 0.14, TRIM, -0.46));
    }

    // Twin racing stripes contoured flush along bonnet, roof & rear boot deck (spaced cleanly past scoop)
    for (const sx of [0.38, -0.38]) {
      parts.push(
        shaped(0.13, 0.02, 1.88, sx, 1.00, 1.40, STRIPE, (lx, ly, lz) => [
          lx,
          lz > 0.42 ? ly - 0.065 : ly,
          lz,
        ]),
        box(0.13, 0.02, 0.92, sx * 0.72, 1.44, -0.46, STRIPE),
        shaped(0.13, 0.02, 0.96, sx, 1.005, -1.90, STRIPE, (lx, ly, lz) => [
          lx,
          lz < -0.22 ? ly + 0.075 : ly,
          lz,
        ]),
      );
    }

    // Pillars, flank details, chrome trim & mirrors
    for (const side of [-1, 1]) {
      // Flush raked A-pillar matching windscreen tumblehome (y = 0.96 -> 1.40)
      parts.push(pillar(side * 0.80, 0.96, 0.42, side * 0.66, 1.40, 0.00, 0.085, 0.09, PAINT));
      // Broad sweeping fastback C-pillar flush with roof height
      parts.push(shaped(0.14, 0.44, 0.84, side * 0.70, 1.18, -1.16, PAINT, (lx, ly, lz) => [
        lx * (ly > 0 ? 0.88 : 1),
        ly > 0 && lz < 0 ? ly - 0.34 : ly,
        lz,
      ]));
      // Upper roof rail & chrome sill trim
      parts.push(
        box(0.07, 0.06, 1.04, side * 0.67, 1.39, -0.46, PAINT),
        box(0.03, 0.03, 1.48, side * 0.86, 0.98, -0.42, CHROME),
        // 2-door shut lines, chrome rocker trim & flush handles
        box(0.02, 0.56, 0.02, side * 0.975, 0.58, 0.48, SEAM),
        box(0.02, 0.56, 0.02, side * 0.975, 0.58, -0.76, SEAM),
        box(0.035, 0.045, 1.94, side * 0.975, 0.32, 0.02, CHROME),
        box(0.04, 0.04, 0.15, side * 0.96, 0.84, -0.58, CHROME),
      );
      addMirror(parts, side, 0.88, 0.98, 0.26, CHROME);
    }

    // Aggressive front grille with chrome surround + quad circular headlamp bezels + chrome bumpers
    parts.push(
      box(1.86, 0.30, 0.10, 0, 0.72, 2.40, GRILLE),
      box(1.88, 0.04, 0.06, 0, 0.87, 2.43, CHROME),
      box(1.88, 0.04, 0.06, 0, 0.57, 2.43, CHROME),
      box(0.05, 0.28, 0.06, 0, 0.72, 2.44, CHROME), // split-grille nose divider
      // Heavy chrome front bumper + overrider blocks + black chin spoiler
      box(2.00, 0.17, 0.16, 0, 0.42, 2.46, CHROME),
      box(0.10, 0.22, 0.10, 0.50, 0.44, 2.51, TRIM),
      box(0.10, 0.22, 0.10, -0.50, 0.44, 2.51, TRIM),
      shaped(1.84, 0.12, 0.14, 0, 0.26, 2.38, TRIM, (x, y, z) => [x * 0.95, y, y < 0 ? z - 0.05 : z]),
    );
    // Chrome headlamp bezel rings (quad lamps)
    for (const hx of [-0.74, -0.50, 0.50, 0.74]) {
      parts.push(cyl(0.105, 0.105, 0.05, 8, hx, 0.72, 2.44, CHROME, PI / 2));
    }

    // Rear fascia: recessed matte-black tail panel, chrome bumper, twin big-bore exhausts
    parts.push(
      box(1.84, 0.26, 0.08, 0, 0.76, -2.41, GRILLE),
      box(2.00, 0.17, 0.16, 0, 0.44, -2.46, CHROME),
      box(0.10, 0.22, 0.10, 0.52, 0.46, -2.51, TRIM),
      box(0.10, 0.22, 0.10, -0.52, 0.46, -2.51, TRIM),
      // Dual big-bore chrome tailpipes
      cyl(0.06, 0.06, 0.26, 8, 0.58, 0.27, -2.42, CHROME, PI / 2),
      cyl(0.06, 0.06, 0.26, 8, -0.58, 0.27, -2.42, CHROME, PI / 2),
      cyl(0.044, 0.044, 0.28, 6, 0.58, 0.27, -2.43, GRILLE, PI / 2),
      cyl(0.044, 0.044, 0.28, 6, -0.58, 0.27, -2.43, GRILLE, PI / 2),
    );
    addPlate(parts, 0.72, -2.44, false);

    return merge(parts);
  },

  glow: () => {
    const parts = [
      // Quad round muscle headlights
      cyl(0.085, 0.085, 0.04, 8, 0.74, 0.72, 2.46, GLOW_HEAD, PI / 2),
      cyl(0.085, 0.085, 0.04, 8, 0.50, 0.72, 2.46, GLOW_HEAD, PI / 2),
      cyl(0.085, 0.085, 0.04, 8, -0.50, 0.72, 2.46, GLOW_HEAD, PI / 2),
      cyl(0.085, 0.085, 0.04, 8, -0.74, 0.72, 2.46, GLOW_HEAD, PI / 2),
      // Front bumper amber parking/indicator lamps
      box(0.20, 0.07, 0.04, 0.74, 0.43, 2.54, GLOW_AMBER),
      box(0.20, 0.07, 0.04, -0.74, 0.43, 2.54, GLOW_AMBER),
      // Classic triple-bar vertical red muscle tail lamps per side (6 bars)
      box(0.12, 0.16, 0.04, 0.76, 0.76, -2.455, GLOW_TAIL),
      box(0.12, 0.16, 0.04, 0.58, 0.76, -2.455, GLOW_TAIL),
      box(0.12, 0.16, 0.04, 0.40, 0.76, -2.455, GLOW_TAIL),
      box(0.12, 0.16, 0.04, -0.40, 0.76, -2.455, GLOW_TAIL),
      box(0.12, 0.16, 0.04, -0.58, 0.76, -2.455, GLOW_TAIL),
      box(0.12, 0.16, 0.04, -0.76, 0.76, -2.455, GLOW_TAIL),
      // Rear outer amber side-markers + lower bumper reverse lights
      box(0.04, 0.06, 0.14, 0.975, 0.64, -2.18, GLOW_AMBER),
      box(0.04, 0.06, 0.14, -0.975, 0.64, -2.18, GLOW_AMBER),
      box(0.18, 0.06, 0.04, 0.28, 0.44, -2.54, GLOW_REV),
      box(0.18, 0.06, 0.04, -0.28, 0.44, -2.54, GLOW_REV),
    ];
    return merge(parts);
  },
};

// ===========================================================================
// 5. TAXI — Boxy 80s 4-door cab (4.50 m × 1.98 m × 1.72 m; generic, no logos)
// ===========================================================================
export const taxi = {
  wheelAt: [
    [0.85, 0.35, 1.38],
    [-0.85, 0.35, 1.38],
    [0.85, 0.35, -1.34],
    [-0.85, 0.35, -1.34],
  ],
  steerFront: true,
  lights: {
    head: [[0.66, 0.70, 2.24], [-0.66, 0.70, 2.24]],
    tail: [[0.72, 0.74, -2.23], [-0.72, 0.74, -2.23]],
  },
  wheel: () => makeWheel(0.35, 0.25, 'steelie'),

  body: () => {
    const parts = [];
    const CHECK_A = '#1a1822';
    const CHECK_B = '#f2b824';

    // Boxy full-size lower body with open squared-off wheel arches (y = 0.25..0.82)
    addChassisZones(parts, {
      halfW: 0.95, depth: 0.34, yBot: 0.25, yBelt: 0.82,
      zFront: 2.20, zRear: -2.20, zFA: 1.38, zRA: -1.34,
      rw: 0.35, rArchF: 0.43, rArchR: 0.43, flare: 0.04,
    });

    // Formal boxy 80s upper body: flat long hood, flat squared boot, crisp chamfered shoulders
    parts.push(
      shaped(1.90, 0.16, 1.44, 0, 0.90, 1.48, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.96 : 1),
        y > 0 && z > 0 ? y - 0.05 : y,
        z,
      ]),
      shaped(1.90, 0.16, 1.06, 0, 0.90, -1.67, PAINT, (x, y, z) => [
        x * (y > 0 ? 0.96 : 1),
        y > 0 && z < 0 ? y - 0.03 : y,
        z,
      ]),
      shaped(1.90, 0.15, 1.94, 0, 0.895, -0.19, PAINT, (x, y, z) => [x * (y > 0 ? 0.96 : 1), y, z]),
    );

    // Tall, airy upright 80s cab greenhouse with recessed dark glass & stout A/B/C pillars
    parts.push(
      shaped(1.62, 0.54, 1.94, 0, 1.23, -0.20, GLASS, (x, y, z) => [
        x * (y > 0 ? 0.88 : 1),
        y,
        y > 0 ? (z > 0 ? z - 0.26 : z + 0.22) : z,
      ]),
      // Formal flat roof panel with subtle edge bevel
      shaped(1.48, 0.075, 1.46, 0, 1.515, -0.22, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z * (y > 0 ? 0.96 : 1)]),
      // Dark windscreen cowl
      box(1.62, 0.05, 0.16, 0, 0.98, 0.78, TRIM),
      // Illuminated roof taxi topper mount base & black end-caps (glowing core is in glow())
      box(0.70, 0.045, 0.26, 0, 1.57, -0.08, TRIM),
      shaped(0.68, 0.03, 0.22, 0, 1.72, -0.08, TRIM, (x, y, z) => [x * 0.92, y, z * 0.85]),
      box(0.05, 0.14, 0.23, 0.33, 1.64, -0.08, TRIM),
      box(0.05, 0.14, 0.23, -0.33, 1.64, -0.08, TRIM),
      // Tall rear-quarter radio dispatch whip antenna
      cyl(0.012, 0.018, 0.82, 5, -0.78, 1.38, -1.86, CHROME),
    );

    // Stout upright A/B/C pillars flush with roof, chrome rain gutters, door seams & checker strip
    for (const side of [-1, 1]) {
      parts.push(
        pillar(side * 0.82, 0.96, 0.76, side * 0.72, 1.50, 0.50, 0.085, 0.09, PAINT), // A-pillar
        pillar(side * 0.82, 0.96, -0.18, side * 0.72, 1.50, -0.18, 0.08, 0.12, PAINT), // sturdy B-pillar
        pillar(side * 0.82, 0.96, -1.14, side * 0.72, 1.50, -0.92, 0.10, 0.24, PAINT), // upright C-pillar
        box(0.06, 0.05, 1.48, side * 0.72, 1.50, -0.22, CHROME), // roof rain gutter
        box(0.03, 0.03, 1.82, side * 0.87, 0.97, -0.20, CHROME), // lower window sill
        // 4-door shut lines (stopping clear of rear wheel arch) & chrome pull handles
        box(0.02, 0.55, 0.02, side * 0.955, 0.58, 0.74, SEAM),
        box(0.02, 0.55, 0.02, side * 0.955, 0.58, -0.18, SEAM),
        box(0.02, 0.44, 0.02, side * 0.955, 0.62, -0.89, SEAM),
        box(0.045, 0.04, 0.14, side * 0.94, 0.82, -0.04, CHROME),
        box(0.045, 0.04, 0.14, side * 0.94, 0.82, -0.80, CHROME),
      );
      // Generic geometric two-tone taxi checker belt along the doors (no logos/letters)
      for (let k = 0; k < 10; k++) {
        const zc = 0.76 - k * 0.175;
        parts.push(
          box(0.03, 0.065, 0.165, side * 0.956, 0.69, zc, k % 2 === 0 ? CHECK_A : CHECK_B),
          box(0.03, 0.065, 0.165, side * 0.956, 0.625, zc, k % 2 === 0 ? CHECK_B : CHECK_A),
        );
      }
      addMirror(parts, side, 0.86, 0.98, 0.62, CHROME);
    }

    // Bold formal vertical-slatted chrome front grille + heavy-duty cab bumpers & push overriders
    parts.push(
      box(1.82, 0.30, 0.08, 0, 0.70, 2.19, GRILLE),
      box(0.92, 0.28, 0.06, 0, 0.70, 2.22, CHROME),
      box(0.84, 0.22, 0.06, 0, 0.70, 2.23, GRILLE),
      // Heavy-duty chrome + black rubber taxi front bumper with upright push-guards
      box(1.94, 0.20, 0.16, 0, 0.44, 2.24, CHROME),
      box(1.96, 0.08, 0.05, 0, 0.44, 2.31, BUMPER),
      box(0.11, 0.30, 0.12, 0.46, 0.48, 2.30, BUMPER),
      box(0.11, 0.30, 0.12, -0.46, 0.48, 2.30, BUMPER),
    );
    // 5 crisp vertical chrome grille bars
    for (let i = -2; i <= 2; i++) {
      parts.push(box(0.03, 0.22, 0.05, i * 0.16, 0.70, 2.24, CHROME));
    }
    addPlate(parts, 0.42, 2.32, true);

    // Formal boxy rear fascia: chrome surround, heavy rear bumper, single exhaust tip
    parts.push(
      box(1.84, 0.28, 0.08, 0, 0.74, -2.19, GRILLE),
      box(1.94, 0.20, 0.16, 0, 0.45, -2.24, CHROME),
      box(1.96, 0.08, 0.05, 0, 0.45, -2.31, BUMPER),
      box(0.10, 0.26, 0.10, 0.48, 0.48, -2.29, BUMPER),
      box(0.10, 0.26, 0.10, -0.48, 0.48, -2.29, BUMPER),
      cyl(0.045, 0.045, 0.22, 6, -0.58, 0.28, -2.21, CHROME, PI / 2),
    );
    addPlate(parts, 0.72, -2.22, false);

    return merge(parts);
  },

  glow: () => {
    const parts = [
      // Dual stacked/paired boxy 80s rectangular taxi headlights
      box(0.36, 0.15, 0.04, 0.66, 0.71, 2.235, GLOW_HEAD),
      box(0.36, 0.15, 0.04, -0.66, 0.71, 2.235, GLOW_HEAD),
      // Wide wrap-around amber front turn signals under/beside headlamps
      box(0.14, 0.14, 0.06, 0.89, 0.70, 2.20, GLOW_AMBER),
      box(0.14, 0.14, 0.06, -0.89, 0.70, 2.20, GLOW_AMBER),
      // Tall boxy 80s red rear tail lamps + amber turn sections + reverse lights
      box(0.28, 0.22, 0.04, 0.72, 0.74, -2.23, GLOW_TAIL),
      box(0.28, 0.22, 0.04, -0.72, 0.74, -2.23, GLOW_TAIL),
      box(0.12, 0.20, 0.05, 0.90, 0.74, -2.21, GLOW_AMBER),
      box(0.12, 0.20, 0.05, -0.90, 0.74, -2.21, GLOW_AMBER),
      box(0.16, 0.08, 0.04, 0.46, 0.70, -2.23, GLOW_REV),
      box(0.16, 0.08, 0.04, -0.46, 0.70, -2.23, GLOW_REV),
      // Glowing amber roof taxi beacon box (visible from front and rear)
      shaped(0.60, 0.14, 0.21, 0, 1.64, -0.08, GLOW_TAXI, (x, y, z) => [
        x * (y > 0 ? 0.90 : 1),
        y,
        z * (y > 0 ? 0.82 : 1),
      ]),
      // Roof-sign small side amber marker pips
      box(0.06, 0.05, 0.06, 0.33, 1.64, -0.08, GLOW_AMBER),
      box(0.06, 0.05, 0.06, -0.33, 1.64, -0.08, GLOW_AMBER),
    ];
    return merge(parts);
  },
};
