/**
 * Neon Coast — Waterfront Kit Procedural Low-Poly Models (A2)
 *
 * Seawall, causeway, marina and fishing-pier architectural & harbour detail kit for T-005
 * (old town seawall, Halcyon Causeway approaches, Solano Key edges, Starboard Marina, Driftwood Pier).
 *
 * Conventions:
 * - Units in metres. Every model stands with its base at y = 0, footprint centred on (x = 0, z = 0),
 *   and front / seaward face oriented toward +Z.
 * - For edge & marine pieces that extend below the promenade or waterline in world space (seawalls,
 *   pier pilings, channel buoys, tide gauge), `WATERFRONT_SPEC` provides exact `deckY`, `waterlineY`
 *   and `worldY` offsets (matching Neon Coast's promenade y = 0, sea surface WL = -0.6, seabed -2.0).
 * - Pure `#ffffff` is reserved strictly for per-instance repaint shaders and is NEVER used here;
 *   coastal whites use warm off-whites (`#fbf7f0`, `#f4eef7`, `#f6efe4`).
 * - Emissive night elements are isolated in matching `...Glow(seed)` functions.
 * - Determinism: every builder accepts `(seed = 0)`; identical seeds produce identical geometry.
 * - Uses only house helpers (`box`, `cyl`, `merge`, `rng`, `PI`, `shaped`) with vertex colours.
 *
 * Export                         | Size (W × H × D m)  | Exact Tris         | Budget
 * -------------------------------|---------------------|--------------------|---------
 * seawallStraight                | 8.00 × 3.00 × 1.72  | 384–396            | ≤ 1,500
 * seawallCorner                  | 3.35 × 3.16 × 3.35  | 228                | ≤ 1,500
 * seawallStairs (+Glow)          | 8.00 × 3.06 × 2.92  | 684 + 48 = 732     | ≤ 1,500
 * waterfrontRailing (+Glow)      | 4.00 × 1.12 × 0.24  | 276–300 + 12       | ≤ 1,500
 * waterfrontRailingCorner (+Glow)| 1.86 × 1.13 × 1.86  | 336–360 + 24       | ≤ 1,500
 * harbourBollard (+Glow)         | 0.61 × 0.90 × 0.58  | 184–376 + 32       | ≤ 1,500
 * mooringCleat                   | 1.00 × 0.34 × 0.42  | 180–384            | ≤ 1,500
 * channelBuoy (+Glow)            | 1.41 × 3.26 × 1.48  | 532–620 + 32       | ≤ 1,500
 * harbourBeacon (+Glow)          | 1.44 × 4.48 × 1.44  | 712 + 44 = 756     | ≤ 1,500
 * harbourLighthouse (+Glow)      | 4.88 × 14.36 × 4.91 | 2,008 + 276 = 2,284| ≤ 5,000
 * pierPiling                     | 1.16 × 3.86 × 0.93  | 520–564            | ≤ 1,500
 * baitStand (+Glow)              | 3.62 × 3.78 × 2.77  | 1,040 + 48 = 1,088 | ≤ 1,500
 * waterfrontBench                | 2.04 × 0.86 × 0.65  | 396                | ≤ 1,500
 * tideGauge                      | 0.60 × 2.91 × 0.31  | 348                | ≤ 1,500
 * lifebuoyStand (+Glow)          | 0.94 × 2.17 × 0.56  | 420 + 24 = 444     | ≤ 1,500
 * warningSign                    | 1.24 × 2.11 × 0.22  | 288–304            | ≤ 1,500
 */

import { box, cyl, merge, rng, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// ---------------------------------------------------------------------------
// Palette (coastal Art-Deco concrete, pastel teal/coral accents, weathered harbour timber)
// Never `#ffffff`: off-whites stay fixed and won't trigger vehicle/instance repainting.
// ---------------------------------------------------------------------------
const CREAM = '#fbf7f0';
const OFFWHITE = '#f4eef7';
const WALL_CREAM = '#e9d8c4';
const WALL_SHADE = '#d7c4ae';
const STONE_BASE = '#8b8279';
const STONE_DARK = '#6e665e';
const ALGAE = '#495e4f';
const BARNACLE = '#7a776c';
const TEAL = '#27c9bf';
const TEAL_DEEP = '#199e96';
const CORAL = '#ff5c77';
const CORAL_SOFT = '#f7a8b8';
const PINK_NEON = '#ff2bd1';
const CYAN_NEON = '#18f0ff';
const GOLD = '#ffd34e';
const AMBER_GLOW = '#ffcf78';
const NAVY = '#252b3d';
const IRON = '#2e303d';
const STEEL = '#9aa3b2';
const BRONZE = '#8f6d3e';
const TIMBER = '#8b6240';
const TIMBER_LIGHT = '#b5875a';
const TIMBER_WET = '#4a3626';
const ROPE = '#c8a56c';
const LIFE_ORANGE = '#ff5728';

// ---------------------------------------------------------------------------
// Metadata for T-005 world placement, colliders, seating and optional canvas sign text
// ---------------------------------------------------------------------------
export const WATERFRONT_SPEC = Object.freeze({
  // Promenade is y = 0, ocean surface WL = -0.6, island-edge seabed = -2.0 in world coordinates.
  seawall: Object.freeze({
    moduleLength: 8.0,
    cornerSpan: 3.2,
    thickness: 1.4,
    deckY: 2.0,
    waterlineY: 1.4,
    copingTopY: 3.0,
    worldY: -2.0, // place at y = -2.0 so deckY aligns with y = 0 and waterlineY with WL = -0.6
  }),
  seawallStairs: Object.freeze({
    moduleLength: 8.0,
    clearWidth: 2.7,
    topStepY: 2.0,
    bottomLandingY: 0.56,
    worldY: -2.0,
  }),
  railing: Object.freeze({
    moduleLength: 4.0,
    cornerSpan: 1.6,
    height: 1.12,
    worldY: 0.0,
  }),
  channelBuoy: Object.freeze({
    waterlineY: 0.48,
    worldY: -1.08, // WL (-0.6) - waterlineY (0.48)
    variants: Object.freeze(['port-can', 'starboard-nun', 'fairway-bell']),
  }),
  pierPiling: Object.freeze({
    waterlineY: 1.4,
    worldY: -2.0,
    variants: Object.freeze(['three-pile-dolphin', 'twin-fender-bitt']),
  }),
  tideGauge: Object.freeze({
    waterlineY: 1.1,
    worldY: -1.7,
  }),
  waterfrontBench: Object.freeze({
    seatY: 0.45,
    seatOffsetsX: Object.freeze([-0.52, 0.52]),
    worldY: 0.0,
  }),
  baitStand: Object.freeze({
    footprint: Object.freeze([3.6, 2.7]),
    counterZ: 0.92,
    signBoard: Object.freeze({ x: 0, y: 2.98, z: 0.96, w: 2.44, h: 0.5 }),
    titles: Object.freeze([
      'GULL & HOOK BAIT',
      'SHRIMP SHACK · TACKLE',
      'SALTY REEL LIVE BAIT',
    ]),
  }),
  lighthouse: Object.freeze({
    footprintRadius: 2.4,
    height: 14.36,
    beaconCenter: Object.freeze([0, 12.28, 0]),
    worldY: 0.0,
  }),
  harbourBeacon: Object.freeze({
    footprintRadius: 0.7,
    height: 4.48,
    beaconCenter: Object.freeze([0, 4.08, 0]),
    worldY: 0.0,
  }),
});

export const WARNING_VARIANTS = Object.freeze([
  Object.freeze({
    id: 'current',
    title: 'STRONG CURRENT',
    subtitle: 'SWIM INSIDE REEF BUOYS',
    boardCenter: Object.freeze([0, 1.56, 0.045]),
    boardSize: Object.freeze([1.14, 0.72]),
  }),
  Object.freeze({
    id: 'nowake',
    title: 'NO WAKE · 5 KT',
    subtitle: 'HARBOUR & MANATEE CHANNEL',
    boardCenter: Object.freeze([0, 1.56, 0.045]),
    boardSize: Object.freeze([1.14, 0.72]),
  }),
  Object.freeze({
    id: 'deepwater',
    title: 'DEEP DROP-OFF',
    subtitle: 'SLIPPERY STEPS · NO DIVING',
    boardCenter: Object.freeze([0, 1.56, 0.045]),
    boardSize: Object.freeze([1.14, 0.72]),
  }),
  Object.freeze({
    id: 'pelicans',
    title: 'PELICAN CROSSING',
    subtitle: 'GUARD YOUR SHRIMP BUCKET',
    boardCenter: Object.freeze([0, 1.56, 0.045]),
    boardSize: Object.freeze([1.14, 0.72]),
  }),
]);

// ---------------------------------------------------------------------------
// Deterministic seed & geometry helpers
// ---------------------------------------------------------------------------

function parseSeed(seed = 0) {
  let h = 0;
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    if (Number.isInteger(seed) && seed >= 0) {
      h = seed >>> 0;
    } else {
      h = Math.floor(Math.abs(seed) * 2654435761) >>> 0;
    }
  } else {
    const str = String(seed);
    for (let i = 0; i < str.length; i++) {
      h = (Math.imul(h ^ str.charCodeAt(i), 16777619)) >>> 0;
    }
  }
  const r = rng((Math.imul(h, 0x9e3779b1) + 0x85ebca6b) >>> 0);
  return { idx: h, r };
}

// Sheared rectangular prism from (ax, ay, az) to (bx, by, bz) with by > ay (12 tris, positive Jacobian).
function strut(ax, ay, az, bx, by, bz, w, d, hex) {
  const h = by - ay;
  const mx = (ax + bx) * 0.5;
  const my = (ay + by) * 0.5;
  const mz = (az + bz) * 0.5;
  const dx = (bx - ax) * 0.5;
  const dz = (bz - az) * 0.5;
  return shaped(w, h, d, mx, my, mz, hex, (x, y, z) => [
    x + (y > 0 ? dx : -dx),
    y,
    z + (y > 0 ? dz : -dz),
  ]);
}

// Battered / tapered box centred at (x, y, z) with bottom (wBot, dBot) and top (wTop, dTop).
function taperBox(wBot, wTop, h, dBot, dTop, x, y, z, hex, sxTop = 0, szTop = 0) {
  const kw = wTop / wBot;
  const kd = dTop / dBot;
  return shaped(wBot, h, dBot, x, y, z, hex, (lx, ly, lz) =>
    ly > 0 ? [lx * kw + sxTop, ly, lz * kd + szTop] : [lx, ly, lz]
  );
}

// Low-poly segmented ring in the XY plane (facing +Z) or XZ plane (horizontal), built from `box` chords.
function chordRing(radius, radialT, depthT, segs, cx, cy, cz, hexFn, horizontal = false) {
  const out = [];
  const step = (PI * 2) / segs;
  const chordLen = 2 * radius * Math.tan(step * 0.5) * 1.04;
  for (let i = 0; i < segs; i++) {
    const a = (i + 0.5) * step;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const col = typeof hexFn === 'function' ? hexFn(i) : hexFn;
    if (horizontal) {
      out.push(
        box(
          chordLen,
          depthT,
          radialT,
          cx + ca * radius,
          cy,
          cz + sa * radius,
          col,
          0,
          -a + PI * 0.5,
          0
        )
      );
    } else {
      out.push(
        box(
          chordLen,
          radialT,
          depthT,
          cx + ca * radius,
          cy + sa * radius,
          cz,
          col,
          0,
          0,
          a + PI * 0.5
        )
      );
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// 1. Seawall segments: straight, 90° corner, and stairs down to the water
// ---------------------------------------------------------------------------

export function seawallStraight(seed = 0) {
  const { idx, r } = parseSeed(seed);
  const accent = [CORAL, TEAL_DEEP, GOLD][idx % 3];
  const withFenders = idx % 2 === 1;

  const parts = [
    // Submerged stepped concrete toe apron (y = 0..0.36, seaward +z)
    box(8.0, 0.36, 1.62, 0, 0.18, 0.02, STONE_DARK),
    // Lower submerged masonry batter (y = 0.36..1.16)
    taperBox(8.0, 8.0, 0.8, 1.44, 1.28, 0, 0.76, -0.04, STONE_BASE, 0, -0.04),
    // Tidal algae & barnacle zone straddling waterlineY = 1.40 (y = 1.16..1.54)
    box(8.0, 0.38, 1.31, 0, 1.35, -0.05, ALGAE),
    // Main upper seawall body & promenade parapet (y = 1.54..2.86)
    box(8.0, 1.32, 1.22, 0, 2.2, -0.08, WALL_CREAM),
    // Promenade inner sidewalk kerb ledge at deckY = 2.00 (z = -0.64..-0.82)
    box(8.0, 0.22, 0.22, 0, 1.93, -0.78, WALL_SHADE),
    // Seaward Art-Deco recessed shadow dado band & pastel trim stripe
    box(8.0, 0.14, 0.04, 0, 2.54, 0.55, accent),
    box(8.0, 0.08, 0.03, 0, 1.98, 0.545, WALL_SHADE),
    // Overhanging turquoise Art-Deco coping cap (y = 2.86..3.00)
    box(8.0, 0.14, 1.46, 0, 2.93, -0.06, TEAL),
  ];

  // Four vertical Art-Deco pilasters dividing 3 recessed bays (tiles cleanly at ±4 m)
  for (const px of [-3.82, -1.3, 1.3, 3.82]) {
    parts.push(box(0.32, 1.3, 0.08, px, 2.2, 0.56, CREAM));
  }

  // Two bronze storm-drain scupper hoods on the seaward face
  for (const sx of [-2.56, 2.56]) {
    parts.push(
      box(0.34, 0.22, 0.09, sx, 1.8, 0.56, BRONZE),
      box(0.22, 0.1, 0.05, sx, 1.76, 0.6, IRON)
    );
  }

  // Deterministic barnacle clusters along the tidal line + optional timber boat-fender rub posts
  for (let i = 0; i < 4; i++) {
    const bx = -3.1 + i * 2.05 + (r() - 0.5) * 0.45;
    const by = 1.24 + r() * 0.2;
    parts.push(cyl(0.08, 0.13, 0.09, 6, bx, by, 0.61, BARNACLE, PI * 0.5, 0));
  }

  if (withFenders) {
    for (const fx of [-2.56, 0, 2.56]) {
      parts.push(
        box(0.22, 1.75, 0.16, fx, 1.88, 0.63, TIMBER),
        box(0.26, 0.1, 0.19, fx, 2.42, 0.63, IRON),
        box(0.26, 0.1, 0.19, fx, 1.44, 0.63, IRON)
      );
    }
  } else {
    // Cast-iron mooring ring bosses in the outer bays
    for (const rx of [-2.56, 2.56]) {
      parts.push(
        cyl(0.11, 0.11, 0.08, 6, rx, 2.24, 0.56, IRON, PI * 0.5, 0),
        cyl(0.14, 0.14, 0.05, 6, rx, 2.08, 0.6, BRONZE, 0, PI * 0.5)
      );
    }
  }

  return merge(parts);
}

// 90° outer bastion corner: connects to straight runs along -X and -Z; seaward faces look toward +X and +Z.
export function seawallCorner(seed = 0) {
  const { idx } = parseSeed(seed);
  const accent = [CORAL, GOLD, PINK_NEON][idx % 3];

  const parts = [
    // Stepped submerged corner foundation & lower masonry batter
    box(3.2, 0.36, 3.2, 0, 0.18, 0, STONE_DARK),
    taperBox(3.02, 2.84, 0.8, 3.02, 2.84, -0.06, 0.76, -0.06, STONE_BASE),
    // Tidal algae wrap (y = 1.16..1.54)
    box(2.88, 0.38, 2.88, -0.06, 1.35, -0.06, ALGAE),
    // Upper corner bastion masonry block (y = 1.54..2.86)
    box(2.78, 1.32, 2.78, -0.08, 2.2, -0.08, WALL_CREAM),
    // Inner promenade corner kerb at deckY = 2.00 (-X, -Z quadrant)
    box(1.5, 0.22, 1.5, -0.88, 1.93, -0.88, WALL_SHADE),
    // Chamfered diagonal corner turret projection on (+X, +Z)
    box(1.18, 1.52, 1.18, 0.76, 2.16, 0.76, CREAM, 0, PI * 0.25, 0),
    // Triple Art-Deco speed-line relief bands around the corner turret
    box(1.26, 0.11, 1.26, 0.76, 2.6, 0.76, accent, 0, PI * 0.25, 0),
    box(1.26, 0.09, 1.26, 0.76, 2.36, 0.76, TEAL, 0, PI * 0.25, 0),
    box(2.84, 0.14, 0.06, -0.08, 2.54, 1.33, accent),
    box(0.06, 0.14, 2.84, 1.33, 2.54, -0.08, accent),
    // Overhanging turquoise coping slab + raised corner finial plinth (y = 2.86..3.16)
    box(3.04, 0.14, 3.04, -0.04, 2.93, -0.04, TEAL),
    box(1.36, 0.14, 1.36, 0.76, 2.95, 0.76, TEAL, 0, PI * 0.25, 0),
    box(1.12, 0.16, 1.12, 0.62, 3.08, 0.62, CREAM),
    // Heavy vertical corner timber rub fenders on both seaward faces
    box(0.22, 1.82, 0.18, 0.12, 1.86, 1.39, TIMBER),
    box(0.18, 1.82, 0.22, 1.39, 1.86, 0.12, TIMBER),
    box(0.25, 0.1, 0.21, 0.12, 2.4, 1.39, IRON),
    box(0.21, 0.1, 0.25, 1.39, 2.4, 0.12, IRON),
    // Pilasters at the -X and -Z seam ends to match seawallStraight
    box(0.32, 1.3, 0.08, -1.28, 2.2, 1.34, CREAM),
    box(0.08, 1.3, 0.32, 1.34, 2.2, -1.28, CREAM),
  ];

  return merge(parts);
}

// 8.0 m seawall stair bay: steps descend from promenade (y = 2.00 at -z) down seaward (+z) to y = 0.56.
export function seawallStairs(seed = 0) {
  const { idx } = parseSeed(seed);
  const railAccent = idx % 2 === 0 ? TEAL : CORAL;

  const parts = [
    // Continuous submerged toe foundation across the full 8 m bay
    box(8.0, 0.36, 2.84, 0, 0.18, 0.42, STONE_DARK),
    // Submerged swimmer landing slab at y = 0.36..0.56 (z = +1.05..+1.82)
    box(3.2, 0.2, 0.86, 0, 0.46, 1.38, ALGAE),
  ];

  // Left & right seawall wings (x = -4..-1.45 and +1.45..+4) matching seawallStraight profile
  for (const sx of [-1, 1]) {
    const wx = sx * 2.725;
    const ww = 2.55;
    parts.push(
      taperBox(ww, ww, 0.8, 1.56, 1.38, wx, 0.76, -0.08, STONE_BASE),
      box(ww, 0.38, 1.4, wx, 1.35, -0.08, ALGAE),
      box(ww, 1.32, 1.28, wx, 2.2, -0.1, WALL_CREAM),
      box(ww, 0.22, 0.22, wx, 1.93, -0.82, WALL_SHADE),
      box(ww, 0.14, 0.04, wx, 2.54, 0.56, railAccent),
      box(ww, 0.14, 1.5, wx, 2.93, -0.08, TEAL),
      // Seaward stair-cheek retaining wall extending forward to z = +1.76
      box(0.36, 1.82, 2.38, sx * 1.56, 1.27, 0.55, WALL_CREAM),
      box(0.4, 0.36, 2.4, sx * 1.56, 1.35, 0.56, ALGAE),
      taperBox(0.44, 0.44, 0.65, 2.4, 1.3, sx * 1.56, 2.5, 0.12, WALL_CREAM, 0, -0.45),
      box(0.5, 0.12, 1.42, sx * 1.56, 2.88, -0.32, TEAL),
      // Art-Deco promenade newel pier flanking the stair entry
      box(0.48, 1.06, 0.48, sx * 1.56, 2.53, -0.66, CREAM),
      box(0.54, 0.1, 0.54, sx * 1.56, 3.01, -0.66, railAccent),
      // Bulkhead light bezel frames on inner cheek walls (lenses in seawallStairsGlow)
      box(0.05, 0.14, 0.24, sx * 1.36, 2.22, -0.18, IRON),
      box(0.05, 0.14, 0.24, sx * 1.36, 1.66, 0.58, IRON)
    );
  }

  // Promenade threshold apron + 8 non-slip coastal steps descending toward +Z
  parts.push(box(2.76, 1.64, 0.54, 0, 1.18, -0.74, WALL_SHADE));
  for (let i = 0; i < 8; i++) {
    const topY = 1.98 - i * 0.18;
    const zc = -0.34 + i * 0.22;
    const wet = topY <= 1.46;
    const stepCol = wet ? ALGAE : i % 2 === 0 ? CREAM : WALL_CREAM;
    const h = topY - 0.36;
    parts.push(
      box(2.74, h, 0.24, 0, 0.36 + h * 0.5, zc, stepCol),
      // Non-slip nosing strip on each tread
      box(2.68, 0.025, 0.05, 0, topY + 0.012, zc + 0.09, wet ? BARNACLE : railAccent)
    );
  }

  // Twin tubular handrails following the stair pitch
  for (const sx of [-1.26, 1.26]) {
    parts.push(
      box(0.08, 0.92, 0.08, sx, 2.44, -0.52, CREAM),
      box(0.08, 0.88, 0.08, sx, 1.72, 0.36, CREAM),
      box(0.08, 0.84, 0.08, sx, 1.04, 1.22, CREAM),
      strut(sx, 1.86, 1.24, sx, 2.88, -0.54, 0.08, 0.08, CREAM),
      strut(sx, 1.48, 1.24, sx, 2.5, -0.54, 0.06, 0.06, railAccent)
    );
  }

  return merge(parts);
}

export function seawallStairsGlow(seed = 0) {
  const { idx } = parseSeed(seed);
  const col = idx % 2 === 0 ? AMBER_GLOW : CYAN_NEON;
  const parts = [];
  for (const sx of [-1, 1]) {
    const lx = sx * 1.325;
    parts.push(
      box(0.03, 0.09, 0.18, lx, 2.22, -0.18, col),
      box(0.03, 0.09, 0.18, lx, 1.66, 0.58, col)
    );
  }
  return merge(parts);
}

// ---------------------------------------------------------------------------
// 2. Promenade railings (straight & 90° corner) and harbour bollards
// ---------------------------------------------------------------------------

function addRailingBayMotif(parts, cx, cz, alongX, motif, accent) {
  const place = (off, y, w, h, d, col, tilt = 0) => {
    if (alongX) {
      parts.push(box(w, h, d, cx + off, y, cz, col, 0, 0, tilt));
    } else {
      parts.push(box(d, h, w, cx, y, cz + off, col, tilt, 0, 0));
    }
  };

  if (motif === 0) {
    // Art-Deco double chevron V-grille
    for (const dir of [-1, 1]) {
      place(dir * 0.42, 0.62, 0.05, 0.52, 0.05, accent, dir * 0.52);
      place(dir * 0.78, 0.62, 0.05, 0.52, 0.05, CREAM, dir * 0.52);
    }
    place(0, 0.62, 0.07, 0.48, 0.06, accent, 0);
  } else if (motif === 1) {
    // 80s sunburst rays from lower centre hub
    place(0, 0.42, 0.24, 0.12, 0.07, accent, 0);
    place(0, 0.64, 0.06, 0.44, 0.05, accent, 0);
    for (const dir of [-1, 1]) {
      place(dir * 0.36, 0.62, 0.05, 0.48, 0.05, CREAM, -dir * 0.46);
      place(dir * 0.74, 0.6, 0.05, 0.48, 0.05, accent, -dir * 0.72);
    }
  } else {
    // Porthole diamond & horizontal speed-bars
    place(0, 0.62, 0.28, 0.28, 0.06, accent, PI * 0.25);
    place(0, 0.62, 0.15, 0.15, 0.07, CREAM, PI * 0.25);
    for (const dir of [-1, 1]) {
      place(dir * 0.58, 0.7, 0.72, 0.05, 0.05, CREAM, 0);
      place(dir * 0.58, 0.54, 0.72, 0.05, 0.05, accent, 0);
    }
  }
}

export function waterfrontRailing(seed = 0) {
  const { idx } = parseSeed(seed);
  const motif = idx % 3;
  const accent = [TEAL, CORAL, GOLD][idx % 3];

  const parts = [
    // Broad flat-top promenade leaning rail, mid rail & kick rail (4.0 m seamless span)
    box(4.0, 0.08, 0.18, 0, 1.08, 0, CREAM),
    box(4.0, 0.04, 0.21, 0, 1.02, 0, accent),
    box(4.0, 0.06, 0.08, 0, 0.86, 0, CREAM),
    box(4.0, 0.06, 0.08, 0, 0.38, 0, CREAM),
  ];

  // Inset end stanchions (x = ±1.9) + centre stanchion (x = 0) so tiled units never double-overlap posts
  for (const px of [-1.9, 0, 1.9]) {
    parts.push(
      box(0.2, 0.06, 0.24, px, 0.03, 0, IRON),
      box(0.15, 0.12, 0.18, px, 0.12, 0, accent),
      box(0.11, 0.98, 0.12, px, 0.55, 0, CREAM)
    );
  }

  addRailingBayMotif(parts, -0.95, 0, true, motif, accent);
  addRailingBayMotif(parts, 0.95, 0, true, motif, accent);

  return merge(parts);
}

export function waterfrontRailingGlow(seed = 0) {
  const { idx } = parseSeed(seed);
  const neon = [CYAN_NEON, PINK_NEON, GOLD][idx % 3];
  // Tucked cleanly under the overhanging top rail collar (y = 0.965, proud toward +z)
  return merge([box(3.72, 0.04, 0.045, 0, 0.965, 0.065, neon)]);
}

// 90° corner railing turning around (0, 0): arms run from (+0.7, +0.7) corner toward -X (-0.8) and -Z (-0.8).
export function waterfrontRailingCorner(seed = 0) {
  const { idx } = parseSeed(seed);
  const motif = idx % 3;
  const accent = [TEAL, CORAL, GOLD][idx % 3];
  const c = 0.7; // outer corner pivot at (+0.7, +0.7), arm length 1.5 m along each axis

  const parts = [
    // Arm along X (x = -0.8..+0.78, z = +0.7)
    box(1.58, 0.08, 0.18, -0.01, 1.08, c, CREAM),
    box(1.58, 0.04, 0.21, -0.01, 1.02, c, accent),
    box(1.5, 0.06, 0.08, -0.05, 0.86, c, CREAM),
    box(1.5, 0.06, 0.08, -0.05, 0.38, c, CREAM),
    // Arm along Z (x = +0.7, z = -0.8..+0.78)
    box(0.18, 0.08, 1.58, c, 1.08, -0.01, CREAM),
    box(0.21, 0.04, 1.58, c, 1.02, -0.01, accent),
    box(0.08, 0.06, 1.5, c, 0.86, -0.05, CREAM),
    box(0.08, 0.06, 1.5, c, 0.38, -0.05, CREAM),
    // Chamfered corner finial cap so top rails meet cleanly without z-fighting
    box(0.24, 0.09, 0.24, c, 1.082, c, CREAM),
  ];

  for (const [px, pz] of [[-0.72, c], [c, c], [c, -0.72]]) {
    parts.push(
      box(0.2, 0.06, 0.2, px, 0.03, pz, IRON),
      box(0.15, 0.12, 0.15, px, 0.12, pz, accent),
      box(0.12, 0.98, 0.12, px, 0.55, pz, CREAM)
    );
  }

  addRailingBayMotif(parts, -0.01, c, true, motif, accent);
  addRailingBayMotif(parts, c, -0.01, false, motif, accent);

  return merge(parts);
}

export function waterfrontRailingCornerGlow(seed = 0) {
  const { idx } = parseSeed(seed);
  const neon = [CYAN_NEON, PINK_NEON, GOLD][idx % 3];
  return merge([
    box(1.28, 0.04, 0.045, -0.04, 0.965, 0.765, neon),
    box(0.045, 0.04, 1.28, 0.765, 0.965, -0.04, neon),
  ]);
}

export function harbourBollard(seed = 0) {
  const { idx } = parseSeed(seed);
  const parts = [];

  if (idx % 2 === 0) {
    // Variant A: Heavy cast-iron harbour T-bitt mooring bollard with optional rope coil
    const stripe = idx % 4 === 0 ? GOLD : CORAL;
    parts.push(
      cyl(0.27, 0.29, 0.07, 8, 0, 0.035, 0, IRON),
      cyl(0.23, 0.26, 0.08, 8, 0, 0.11, 0, stripe),
      // Anchor bolts around the flange
      box(0.05, 0.04, 0.05, -0.2, 0.08, -0.14, STEEL),
      box(0.05, 0.04, 0.05, 0.2, 0.08, -0.14, STEEL),
      box(0.05, 0.04, 0.05, -0.2, 0.08, 0.14, STEEL),
      box(0.05, 0.04, 0.05, 0.2, 0.08, 0.14, STEEL),
      // Waisted cast-iron trunk & flared mushroom head
      cyl(0.15, 0.19, 0.48, 8, 0, 0.39, 0, IRON),
      cyl(0.22, 0.15, 0.14, 8, 0, 0.74, 0, IRON),
      cyl(0.17, 0.22, 0.09, 8, 0, 0.855, 0, NAVY),
      // Horizontal mooring cross-horns along ±X
      cyl(0.055, 0.065, 0.56, 6, 0, 0.58, 0, STEEL, 0, PI * 0.5),
      cyl(0.075, 0.075, 0.05, 6, -0.28, 0.58, 0, IRON, 0, PI * 0.5),
      cyl(0.075, 0.075, 0.05, 6, 0.28, 0.58, 0, IRON, 0, PI * 0.5),
      // Coiled hawser loop around the waist
      ...chordRing(0.185, 0.045, 0.05, 8, 0, 0.34, 0, ROPE, true)
    );
  } else {
    // Variant B: Pastel Art-Deco promenade / causeway traffic bollard
    const accent = idx % 3 === 0 ? CORAL : TEAL;
    parts.push(
      cyl(0.26, 0.28, 0.09, 8, 0, 0.045, 0, WALL_SHADE),
      cyl(0.2, 0.23, 0.12, 8, 0, 0.15, 0, accent),
      cyl(0.15, 0.18, 0.44, 8, 0, 0.43, 0, CREAM),
      // Vertical Art-Deco flutes
      box(0.33, 0.38, 0.05, 0, 0.42, 0, WALL_CREAM),
      box(0.05, 0.38, 0.33, 0, 0.42, 0, WALL_CREAM),
      // Stepped crown above the recessed beacon collar
      cyl(0.18, 0.16, 0.1, 8, 0, 0.77, 0, accent),
      cyl(0.1, 0.17, 0.08, 8, 0, 0.86, 0, CREAM)
    );
  }

  return merge(parts);
}

export function harbourBollardGlow(seed = 0) {
  const { idx } = parseSeed(seed);
  const col = idx % 2 === 0 ? AMBER_GLOW : CYAN_NEON;
  const y = idx % 2 === 0 ? 0.655 : 0.685;
  return merge([cyl(0.162, 0.162, 0.055, 8, 0, y, 0, col)]);
}

// ---------------------------------------------------------------------------
// 3. Mooring cleats, channel buoys, harbour beacon & Art-Deco harbour lighthouse
// ---------------------------------------------------------------------------

export function mooringCleat(seed = 0) {
  const { idx } = parseSeed(seed);
  const metal = [IRON, BRONZE, STEEL][idx % 3];
  const withRope = idx % 2 === 1;

  const parts = [
    // Bevelled dockside mounting plinth & steel base plate
    taperBox(0.76, 0.68, 0.07, 0.42, 0.36, 0, 0.035, 0, WALL_SHADE),
    box(0.62, 0.04, 0.28, 0, 0.09, 0, metal),
    // 4 hex anchor bolts
    cyl(0.028, 0.028, 0.035, 6, -0.24, 0.12, -0.09, STEEL),
    cyl(0.028, 0.028, 0.035, 6, 0.24, 0.12, -0.09, STEEL),
    cyl(0.028, 0.028, 0.035, 6, -0.24, 0.12, 0.09, STEEL),
    cyl(0.028, 0.028, 0.035, 6, 0.24, 0.12, 0.09, STEEL),
    // Twin splayed anvil legs
    strut(-0.18, 0.1, 0, -0.13, 0.25, 0, 0.11, 0.13, metal),
    strut(0.18, 0.1, 0, 0.13, 0.25, 0, 0.11, 0.13, metal),
    // Central cleat spine & anvil saddle
    box(0.44, 0.1, 0.15, 0, 0.28, 0, metal),
    // Tapered outward-reaching twin horns along ±X
    shaped(0.3, 0.09, 0.14, -0.35, 0.295, 0, metal, (x, y, z) => [
      x,
      x < 0 ? y * 0.55 + 0.015 : y,
      x < 0 ? z * 0.52 : z,
    ]),
    shaped(0.3, 0.09, 0.14, 0.35, 0.295, 0, metal, (x, y, z) => [
      x,
      x > 0 ? y * 0.55 + 0.015 : y,
      x > 0 ? z * 0.52 : z,
    ]),
  ];

  if (withRope) {
    // Figure-eight Manila hawser wrap cinched under the horns
    parts.push(
      ...chordRing(0.21, 0.045, 0.045, 8, -0.14, 0.21, 0, ROPE, true),
      ...chordRing(0.21, 0.045, 0.045, 8, 0.14, 0.22, 0, ROPE, true),
      strut(0.12, 0.06, 0.14, 0.42, 0.03, 0.21, 0.05, 0.05, ROPE)
    );
  }

  return merge(parts);
}

export function channelBuoy(seed = 0) {
  const { idx } = parseSeed(seed);
  const kind = idx % 3; // 0: port green can, 1: starboard coral-red nun, 2: fairway gold/red bell
  const mainCol = kind === 0 ? '#18a86b' : kind === 1 ? '#e23d3d' : GOLD;
  const bandCol = kind === 2 ? '#e23d3d' : CREAM;

  const parts = [
    // Weighted submerged ballast skirt & mooring eye (y = 0..0.44; waterlineY = 0.48)
    cyl(0.34, 0.2, 0.28, 8, 0, 0.14, 0, IRON),
    cyl(0.64, 0.34, 0.2, 8, 0, 0.38, 0, ALGAE),
    // Buoyant steel float drum (y = 0.48..1.14) + heavy rubber fender bumper collar
    cyl(0.7, 0.66, 0.36, 10, 0, 0.66, 0, mainCol),
    cyl(0.74, 0.74, 0.11, 10, 0, 0.72, 0, IRON),
    cyl(0.56, 0.7, 0.28, 10, 0, 0.98, 0, bandCol),
    cyl(0.5, 0.54, 0.08, 10, 0, 1.15, 0, mainCol),
  ];

  // Four inclined lattice tower legs rising from deck to lantern ring (y = 1.16..2.66)
  for (const [x0, z0, x1, z1] of legCorners) {
    parts.push(strut(x0, 1.15, z0, x1, 2.66, z1, 0.06, 0.06, mainCol));
  }

  // Mid & upper horizontal lattice girts + diagonal X-braces
  parts.push(
    box(0.56, 0.05, 0.05, 0, 1.86, -0.26, mainCol),
    box(0.56, 0.05, 0.05, 0, 1.86, 0.26, mainCol),
    box(0.05, 0.05, 0.56, -0.26, 1.86, 0, mainCol),
    box(0.05, 0.05, 0.56, 0.26, 1.86, 0, mainCol),
    strut(-0.31, 1.24, 0.31, 0.24, 1.84, 0.25, 0.04, 0.04, bandCol),
    strut(0.31, 1.24, -0.31, -0.24, 1.84, -0.25, 0.04, 0.04, bandCol),
    // Octahedral aluminium radar reflector plates inside upper bay
    box(0.34, 0.34, 0.025, 0, 2.24, 0, STEEL, 0, PI * 0.25, 0),
    box(0.025, 0.34, 0.34, 0, 2.24, 0, STEEL, 0, PI * 0.25, 0),
    box(0.32, 0.025, 0.32, 0, 2.24, 0, STEEL),
    // Angled solar panel facing +Z
    box(0.34, 0.22, 0.035, 0, 1.98, 0.3, NAVY, -0.45, 0, 0),
    box(0.3, 0.18, 0.02, 0, 1.99, 0.315, '#2b5f8a', -0.45, 0, 0),
    // Lantern gallery platform & beacon housing (lens at y = 2.84 in channelBuoyGlow)
    cyl(0.28, 0.26, 0.07, 8, 0, 2.69, 0, mainCol),
    cyl(0.14, 0.16, 0.08, 8, 0, 2.76, 0, IRON),
    cyl(0.15, 0.11, 0.07, 8, 0, 2.94, 0, IRON)
  );

  // Variant-specific IALA daymark / bell
  if (kind === 0) {
    // Port-hand cylindrical green can topmark
    parts.push(cyl(0.16, 0.16, 0.24, 8, 0, 3.14, 0, '#18a86b'));
  } else if (kind === 1) {
    // Starboard-hand conical red nun topmark
    parts.push(cyl(0.02, 0.19, 0.28, 8, 0, 3.16, 0, '#e23d3d'));
  } else {
    // Harbour brass fog-bell suspended in lower cage + spherical/octagonal fairway topmark
    parts.push(
      cyl(0.07, 0.17, 0.22, 8, 0, 1.56, 0, BRONZE),
      cyl(0.04, 0.04, 0.1, 6, 0, 1.43, 0, IRON),
      cyl(0.11, 0.15, 0.14, 8, 0, 3.09, 0, '#e23d3d'),
      cyl(0.15, 0.11, 0.14, 8, 0, 3.21, 0, CREAM)
    );
  }

  return merge(parts);
}

const legCorners = [
  [-0.34, -0.34, -0.17, -0.17],
  [0.34, -0.34, 0.17, -0.17],
  [-0.34, 0.34, -0.17, 0.17],
  [0.34, 0.34, 0.17, 0.17],
];

export function channelBuoyGlow(seed = 0) {
  const { idx } = parseSeed(seed);
  const kind = idx % 3;
  const col = kind === 0 ? '#3dff8b' : kind === 1 ? '#ff384c' : AMBER_GLOW;
  return merge([cyl(0.125, 0.125, 0.13, 8, 0, 2.85, 0, col)]);
}

// Compact 4.48 m breakwater / pierhead mole light pedestal (≤ 1.5k tris).
export function harbourBeacon(seed = 0) {
  const { idx } = parseSeed(seed);
  const bandCol = [CORAL, TEAL, '#e23d3d'][idx % 3];

  const parts = [
    // Stepped octagonal concrete breakwater pedestal (y = 0..0.96)
    cyl(0.68, 0.72, 0.24, 8, 0, 0.12, 0, STONE_BASE),
    cyl(0.56, 0.64, 0.56, 8, 0, 0.52, 0, WALL_CREAM),
    cyl(0.6, 0.6, 0.14, 8, 0, 0.87, 0, TEAL),
    // Service hatch door facing +Z
    box(0.34, 0.42, 0.06, 0, 0.52, 0.57, IRON),
    box(0.26, 0.34, 0.04, 0, 0.52, 0.595, STEEL),
    // Tapered 3-band daymark mast (y = 0.94..3.34)
    cyl(0.37, 0.43, 0.8, 8, 0, 1.34, 0, bandCol),
    cyl(0.32, 0.37, 0.8, 8, 0, 2.14, 0, CREAM),
    cyl(0.28, 0.32, 0.8, 8, 0, 2.94, 0, bandCol),
    // Service gallery platform & 8-chord tubular safety railing (y = 3.34..3.88)
    cyl(0.54, 0.32, 0.14, 8, 0, 3.41, 0, WALL_SHADE),
    cyl(0.58, 0.58, 0.08, 8, 0, 3.52, 0, CREAM),
    ...chordRing(0.53, 0.04, 0.04, 8, 0, 3.88, 0, CREAM, true),
    // Lantern drum base, roof cap & finial spike (lens at y = 4.08 in harbourBeaconGlow)
    cyl(0.27, 0.29, 0.28, 8, 0, 3.7, 0, NAVY),
    cyl(0.32, 0.26, 0.08, 8, 0, 4.28, 0, TEAL),
    cyl(0.05, 0.3, 0.16, 8, 0, 4.4, 0, bandCol),
  ];

  // Gallery stanchions (6 posts, leaving ladder entry gap on -Z)
  for (let i = 0; i < 8; i++) {
    if (i === 6) continue;
    const a = (i / 8) * PI * 2;
    parts.push(box(0.045, 0.34, 0.045, Math.cos(a) * 0.53, 3.72, Math.sin(a) * 0.53, CREAM));
  }

  // Maintenance ladder stringers & 7 rungs on the -Z face
  for (const lx of [-0.14, 0.14]) {
    parts.push(strut(lx, 0.96, -0.44, lx, 3.5, -0.34, 0.035, 0.035, IRON));
  }
  for (let i = 0; i < 7; i++) {
    const ry = 1.2 + i * 0.34;
    const rz = -0.435 + (i / 6) * 0.09;
    parts.push(box(0.28, 0.03, 0.03, 0, ry, rz, STEEL));
  }

  // 4 thin lantern mullions around the Fresnel lens
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * PI * 0.5;
    parts.push(box(0.035, 0.42, 0.035, Math.cos(a) * 0.245, 4.05, Math.sin(a) * 0.245, IRON));
  }

  return merge(parts);
}

export function harbourBeaconGlow(seed = 0) {
  const { idx } = parseSeed(seed);
  const col = ['#3dff8b', '#ff384c', AMBER_GLOW][idx % 3];
  return merge([
    cyl(0.215, 0.215, 0.34, 8, 0, 4.05, 0, col),
    box(0.18, 0.05, 0.03, 0, 0.78, 0.59, AMBER_GLOW),
  ]);
}

// Signature 14.36 m 1980s Tropical Art-Deco Harbour Lighthouse (budget ≤ 5,000 tris).
export function harbourLighthouse(seed = 0) {
  const { idx } = parseSeed(seed);
  const scheme = idx % 3;
  const bandA = scheme === 0 ? CORAL : scheme === 1 ? TEAL : NAVY;
  const bandB = CREAM;
  const trimCol = scheme === 0 ? TEAL : scheme === 1 ? CORAL : GOLD;

  const parts = [
    // ---- Tier 1: Octagonal coastal storm plinth & front steps (y = 0..2.64) ----
    cyl(2.34, 2.44, 0.34, 8, 0, 0.17, 0, STONE_BASE),
    cyl(2.14, 2.26, 0.22, 8, 0, 0.45, 0, WALL_SHADE),
    // Three entrance steps projecting toward +Z
    box(1.62, 0.16, 0.42, 0, 0.08, 2.26, STONE_DARK),
    box(1.5, 0.32, 0.36, 0, 0.16, 2.04, WALL_SHADE),
    box(1.38, 0.48, 0.34, 0, 0.24, 1.84, CREAM),
    // Battered octagonal keeper's base room (y = 0.56..2.64)
    cyl(1.82, 2.04, 1.9, 8, 0, 1.51, 0, WALL_CREAM),
    cyl(1.94, 1.9, 0.18, 8, 0, 2.55, 0, trimCol),
    // Stepped Art-Deco ziggurat entrance portal on +Z
    box(1.56, 2.06, 0.36, 0, 1.54, 1.78, bandA),
    box(1.32, 1.9, 0.26, 0, 1.48, 1.92, CREAM),
    box(1.44, 0.16, 0.38, 0, 2.58, 1.84, trimCol),
    box(1.12, 0.16, 0.32, 0, 2.74, 1.86, GOLD),
    // Recessed navy storm door, brass kick-plate, handle & brass porthole bezel
    box(0.86, 1.48, 0.1, 0, 1.28, 2.02, NAVY),
    box(0.82, 0.16, 0.04, 0, 0.64, 2.06, BRONZE),
    box(0.05, 0.18, 0.06, 0.28, 1.24, 2.08, GOLD),
    cyl(0.18, 0.18, 0.07, 8, 0, 1.54, 2.06, BRONZE, PI * 0.5, 0),
    // Transom lintel bar above door
    box(0.96, 0.08, 0.14, 0, 2.06, 2.04, trimCol),
  ];

  // Four Art-Deco vertical buttress fins on diagonal/side corners of the base
  for (const a of [PI * 0.25, PI * 0.75, PI * 1.25, PI * 1.75]) {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    parts.push(
      box(0.28, 1.86, 0.44, ca * 1.84, 1.49, sa * 1.84, CREAM, 0, -a + PI * 0.5, 0),
      box(0.22, 1.52, 0.14, ca * 2.04, 1.38, sa * 2.04, trimCol, 0, -a + PI * 0.5, 0)
    );
  }

  // ---- Tier 2: Tapered 10-sided tower shaft in 5 coastal daymark drums (y = 2.64..10.44) ----
  const drums = [
    [1.62, 1.76, 1.56, bandA],
    [1.5, 1.62, 1.56, bandB],
    [1.38, 1.5, 1.56, bandA],
    [1.27, 1.38, 1.56, bandB],
    [1.18, 1.27, 1.56, bandA],
  ];
  let curY = 2.64;
  for (let i = 0; i < drums.length; i++) {
    const [rt, rb, dh, col] = drums[i];
    parts.push(cyl(rt, rb, dh, 10, 0, curY + dh * 0.5, 0, col));
    // Crisp horizontal Art-Deco accent ring at each drum joint
    if (i < drums.length - 1) {
      parts.push(cyl(rt + 0.035, rt + 0.035, 0.09, 10, 0, curY + dh, 0, trimCol));
    }
    curY += dh;
  }

  // Four vertical Art-Deco speed-ribs climbing the tower shaft
  for (const a of [0, PI * 0.5, PI, PI * 1.5]) {
    if (a === 0) continue; // keep +Z face clear for spiral stairwell windows
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    parts.push(
      strut(ca * 1.74, 2.7, sa * 1.74, ca * 1.2, 10.35, sa * 1.2, 0.14, 0.14, CREAM)
    );
  }

  // Spiral of 4 stairwell casement window frames (panes glow in harbourLighthouseGlow)
  const winAngles = [0.22, -0.35, 0.18, -0.28];
  const winHeights = [3.7, 5.45, 7.2, 8.95];
  for (let i = 0; i < 4; i++) {
    const wy = winHeights[i];
    const wa = winAngles[i];
    const t = (wy - 2.64) / 7.8;
    const wr = 1.74 * (1 - t) + 1.18 * t;
    const wx = Math.sin(wa) * wr;
    const wz = Math.cos(wa) * wr;
    parts.push(
      box(0.38, 0.64, 0.16, wx, wy, wz, CREAM, 0, wa, 0),
      box(0.46, 0.09, 0.22, wx, wy - 0.34, wz, trimCol, 0, wa, 0),
      box(0.44, 0.08, 0.2, wx, wy + 0.34, wz, bandA, 0, wa, 0)
    );
  }

  // ---- Tier 3: Corbelled watch-room & wrap-around gallery deck (y = 10.44..12.12) ----
  parts.push(
    cyl(1.42, 1.2, 0.42, 10, 0, 10.65, 0, trimCol),
    cyl(1.72, 1.42, 0.22, 10, 0, 10.97, 0, WALL_CREAM),
    // Broad octagonal observation gallery deck (y = 11.08..11.24, radius 1.82 m)
    cyl(1.84, 1.78, 0.16, 8, 0, 11.16, 0, CREAM),
    cyl(1.88, 1.88, 0.06, 8, 0, 11.25, 0, bandA)
  );

  // 8 cantilevered Art-Deco corbel brackets under the gallery overhang
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    parts.push(
      strut(ca * 1.2, 10.22, sa * 1.2, ca * 1.68, 11.08, sa * 1.68, 0.16, 0.16, CREAM)
    );
  }

  // 8-sided gallery perimeter safety railing (mid rail y = 11.66, top rail y = 12.06)
  parts.push(
    ...chordRing(1.72, 0.06, 0.06, 8, 0, 12.06, 0, CREAM, true),
    ...chordRing(1.72, 0.045, 0.045, 8, 0, 11.66, 0, trimCol, true)
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    parts.push(
      box(0.08, 0.84, 0.08, Math.cos(a) * 1.72, 11.68, Math.sin(a) * 1.72, CREAM)
    );
  }

  // Coastal tourist coin-operated observation binoculars on seaward (+Z) gallery deck
  parts.push(
    cyl(0.11, 0.14, 0.06, 6, 0, 11.31, 1.42, IRON),
    cyl(0.045, 0.055, 0.76, 6, 0, 11.72, 1.42, STEEL),
    box(0.18, 0.14, 0.14, 0, 12.1, 1.4, trimCol),
    cyl(0.05, 0.04, 0.34, 6, -0.06, 12.22, 1.46, STEEL, PI * 0.46, 0),
    cyl(0.05, 0.04, 0.34, 6, 0.06, 12.22, 1.46, STEEL, PI * 0.46, 0)
  );

  // ---- Tier 4: Glazed lantern room, Fresnel optic frame & cupola roof (y = 11.24..14.36) ----
  parts.push(
    // Watch-room parapet base inside gallery
    cyl(1.12, 1.16, 0.48, 8, 0, 11.48, 0, NAVY),
    cyl(1.16, 1.16, 0.08, 8, 0, 11.74, 0, BRONZE),
    // Interior rotating Fresnel pedestal & brass bull's-eye optic rings (core glows in Glow())
    cyl(0.42, 0.52, 0.32, 8, 0, 11.92, 0, BRONZE),
    cyl(0.56, 0.56, 0.12, 8, 0, 12.12, 0, GOLD),
    cyl(0.56, 0.56, 0.12, 8, 0, 12.48, 0, GOLD),
    // Overhanging cupola cornice, 2-stage domed roof, vent sphere, weathervane & lightning finial
    cyl(1.26, 1.12, 0.14, 8, 0, 12.92, 0, TEAL),
    cyl(0.88, 1.22, 0.42, 8, 0, 13.2, 0, bandA),
    cyl(0.24, 0.88, 0.38, 8, 0, 13.6, 0, TEAL),
    cyl(0.16, 0.16, 0.22, 8, 0, 13.88, 0, GOLD),
    cyl(0.03, 0.045, 0.42, 6, 0, 14.15, 0, BRONZE),
    // Directional coastal weathervane arrow pointing into the sea breeze (+Z)
    box(0.04, 0.05, 0.72, 0, 14.08, 0.04, GOLD),
    box(0.03, 0.16, 0.2, 0, 14.08, -0.28, CORAL),
    shaped(0.04, 0.14, 0.18, 0, 14.08, 0.38, GOLD, (x, y, z) => [
      x,
      z > 0 ? y * 0.15 : y,
      z,
    ])
  );

  // 8 dark-bronze vertical & diagonal lantern astragal mullions
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    parts.push(
      box(0.065, 1.1, 0.065, Math.cos(a) * 1.04, 12.31, Math.sin(a) * 1.04, IRON)
    );
  }

  return merge(parts);
}

export function harbourLighthouseGlow(seed = 0) {
  const { idx } = parseSeed(seed);
  const haloCol = idx % 2 === 0 ? CYAN_NEON : PINK_NEON;

  const parts = [
    // Fresnel beacon core + twin directional bull's-eye lenses
    cyl(0.5, 0.5, 0.34, 8, 0, 12.3, 0, AMBER_GLOW),
    cyl(0.28, 0.28, 1.08, 8, 0, 12.3, 0, OFFWHITE, PI * 0.5, 0),
    // 80s neon under-gallery halo ring
    ...chordRing(1.66, 0.055, 0.055, 8, 0, 11.02, 0, haloCol, true),
    // Keeper's door brass porthole & transom bar
    cyl(0.12, 0.12, 0.03, 8, 0, 1.54, 2.09, AMBER_GLOW, PI * 0.5, 0),
    box(0.76, 0.12, 0.04, 0, 2.2, 2.05, AMBER_GLOW),
    // Red aviation obstruction beacon at finial tip
    cyl(0.055, 0.055, 0.08, 6, 0, 14.32, 0, '#ff283c'),
  ];

  // Matching 4 stairwell window panes (proud of casement frames by +1.5 cm)
  const winAngles = [0.22, -0.35, 0.18, -0.28];
  const winHeights = [3.7, 5.45, 7.2, 8.95];
  for (let i = 0; i < 4; i++) {
    const wy = winHeights[i];
    const wa = winAngles[i];
    const t = (wy - 2.64) / 7.8;
    const wr = 1.74 * (1 - t) + 1.18 * t + 0.075;
    parts.push(
      box(
        0.24,
        0.46,
        0.04,
        Math.sin(wa) * wr,
        wy,
        Math.cos(wa) * wr,
        AMBER_GLOW,
        0,
        wa,
        0
      )
    );
  }

  return merge(parts);
}

// ---------------------------------------------------------------------------
// 4. Fishing-pier pilings, bait stand, promenade bench & harbour tide gauge
// ---------------------------------------------------------------------------

export function pierPiling(seed = 0) {
  const { idx, r } = parseSeed(seed);
  const parts = [];

  if (idx % 2 === 0) {
    // Variant A: 3-pile lashed mooring dolphin (king-pile + 2 battered outer fender piles)
    parts.push(
      // Central king-pile: barnacle/wet-creosote zone (y = 0..1.44), sun-bleached upper timber & zinc cap
      cyl(0.21, 0.23, 1.44, 7, 0, 0.72, -0.06, TIMBER_WET),
      cyl(0.23, 0.24, 0.34, 7, 0, 1.28, -0.06, ALGAE),
      cyl(0.19, 0.21, 2.28, 7, 0, 2.58, -0.06, TIMBER),
      cyl(0.06, 0.21, 0.14, 7, 0, 3.79, -0.06, TIMBER_LIGHT)
    );

    // Two battered outer fender piles leaning inward toward the lashed crown
    for (const sx of [-1, 1]) {
      const x0 = sx * 0.42;
      const x1 = sx * 0.2;
      parts.push(
        strut(x0, 0, 0.2, x0 * 0.82, 1.44, 0.14, 0.32, 0.32, TIMBER_WET),
        strut(x0 * 0.82, 1.44, 0.14, x1, 3.56, 0.05, 0.29, 0.29, TIMBER_LIGHT),
        box(0.31, 0.08, 0.31, x1, 3.6, 0.05, STEEL)
      );
    }

    // Iron cinch bands & 3-turn Manila rope lashing collar around the upper cluster
    parts.push(
      box(0.84, 0.09, 0.56, 0, 2.86, 0.02, IRON),
      ...chordRing(0.4, 0.065, 0.065, 8, 0, 3.02, 0.01, ROPE, true),
      ...chordRing(0.39, 0.065, 0.065, 8, 0, 3.11, 0.01, ROPE, true),
      ...chordRing(0.38, 0.065, 0.065, 8, 0, 3.2, 0.01, ROPE, true)
    );
  } else {
    // Variant B: Twin pier fender bitt with cross-bolted wale timber & black rubber D-fenders
    for (const sx of [-0.34, 0.34]) {
      parts.push(
        cyl(0.2, 0.22, 1.44, 7, sx, 0.72, 0, TIMBER_WET),
        cyl(0.22, 0.23, 0.34, 7, sx, 1.28, 0, ALGAE),
        cyl(0.18, 0.2, 2.24, 7, sx, 2.56, 0, TIMBER),
        cyl(0.05, 0.19, 0.12, 7, sx, 3.74, 0, CREAM),
        // Rubber vertical boat bumper strip on +Z face
        box(0.14, 1.86, 0.09, sx, 2.22, 0.21, IRON)
      );
    }
    parts.push(
      box(1.12, 0.24, 0.16, 0, 2.48, -0.2, TIMBER_LIGHT),
      box(1.12, 0.24, 0.16, 0, 1.66, -0.2, TIMBER_LIGHT),
      ...chordRing(0.24, 0.055, 0.055, 7, -0.34, 3.22, 0, ROPE, true),
      ...chordRing(0.24, 0.055, 0.055, 7, 0.34, 3.16, 0, ROPE, true)
    );
  }

  // Deterministic barnacle clusters around the tidal line
  for (let i = 0; i < 4; i++) {
    const a = i * 1.55 + r() * 0.5;
    parts.push(
      cyl(
        0.06,
        0.1,
        0.08,
        5,
        Math.cos(a) * 0.24,
        1.05 + r() * 0.3,
        Math.sin(a) * 0.24,
        BARNACLE
      )
    );
  }

  return merge(parts);
}

// 1980s boardwalk/harbour Bait & Tackle shack (stands on y = 0, counter faces +Z, ≤ 1.5k tris).
export function baitStand(seed = 0) {
  const { idx } = parseSeed(seed);
  const wallCol = [ '#8fe3d9', CORAL_SOFT, '#fff0b3' ][idx % 3];
  const trimCol = [ CORAL, TEAL, '#ff6a3d' ][idx % 3];
  const roofCol = [ TEAL_DEEP, CORAL, '#2f6f9a' ][idx % 3];

  const parts = [
    // Heavy timber pier skid platform (y = 0..0.16)
    box(3.62, 0.16, 2.66, 0, 0.08, 0.02, TIMBER),
    box(3.54, 0.04, 2.58, 0, 0.17, 0.02, TIMBER_LIGHT),

    // Cabin shell centred at z = -0.26 (open serving window on +Z face)
    box(3.04, 2.26, 0.14, 0, 1.3, -1.12, wallCol), // back wall
    box(0.14, 2.26, 1.78, -1.45, 1.3, -0.26, wallCol), // left wall
    box(0.14, 2.26, 1.78, 1.45, 1.3, -0.26, wallCol), // right wall
    // Front lower counter bulkhead & upper window lintel
    box(3.04, 0.92, 0.14, 0, 0.63, 0.6, wallCol),
    box(3.04, 0.42, 0.14, 0, 2.22, 0.6, wallCol),
    box(0.36, 0.92, 0.14, -1.34, 1.55, 0.6, wallCol),
    box(0.36, 0.92, 0.14, 1.34, 1.55, 0.6, wallCol),
    // Interior dark shadow backdrop & rear tackle shelf inside the window
    box(2.74, 2.08, 0.06, 0, 1.26, -1.01, '#262338'),
    box(2.64, 0.07, 0.34, 0, 1.52, -0.82, TIMBER_LIGHT),
    box(2.64, 0.07, 0.34, 0, 1.94, -0.82, TIMBER_LIGHT),
    // Corner trim pilasters & serving counter plank overhanging +Z
    box(0.12, 2.28, 0.12, -1.5, 1.31, 0.64, CREAM),
    box(0.12, 2.28, 0.12, 1.5, 1.31, 0.64, CREAM),
    box(0.12, 2.28, 0.12, -1.5, 1.31, -1.16, CREAM),
    box(0.12, 2.28, 0.12, 1.5, 1.31, -1.16, CREAM),
    box(3.26, 0.1, 0.58, 0, 1.12, 0.78, CREAM),
    box(3.12, 0.76, 0.06, 0, 0.64, 0.7, trimCol),

    // Two front awning posts at z = +1.18
    box(0.14, 2.26, 0.14, -1.48, 1.29, 1.18, TIMBER),
    box(0.14, 2.26, 0.14, 1.48, 1.29, 1.18, TIMBER),

    // Sloped corrugated roof + front awning (tilted forward toward +Z)
    box(3.56, 0.1, 2.74, 0, 2.52, 0.02, roofCol, 0.11, 0, 0),
    box(3.62, 0.12, 0.08, 0, 2.38, 1.38, CREAM),

    // Rooftop fascia signboard blank (WATERFRONT_SPEC.baitStand.signBoard)
    box(2.58, 0.58, 0.14, 0, 2.98, 0.92, NAVY),
    box(2.44, 0.46, 0.04, 0, 2.98, 1.0, trimCol),
    box(0.1, 0.34, 0.1, -1.04, 2.66, 0.92, IRON),
    box(0.1, 0.34, 0.1, 1.04, 2.66, 0.92, IRON),

    // Original low-poly leaping marlin / sailfish topper mounted proudly above the signboard
    box(0.05, 0.18, 0.05, -0.28, 3.32, 0.93, IRON),
    box(0.05, 0.18, 0.05, 0.22, 3.32, 0.93, IRON),
    shaped(1.04, 0.25, 0.12, -0.04, 3.48, 0.93, TEAL, (x, y, z) => [
      x,
      y + (x > 0 ? 0.07 : -0.05) * (Math.abs(x) * 1.35),
      z * (Math.abs(x) > 0.36 ? 0.45 : 1),
    ]),
    // Marlin bill, sail dorsal fin & forked crescent tail
    box(0.38, 0.038, 0.038, 0.62, 3.53, 0.93, CREAM, 0, 0, 0.14),
    shaped(0.44, 0.24, 0.04, -0.02, 3.66, 0.93, CORAL, (x, y, z) => [
      x + (y > 0 ? -0.11 : 0),
      y,
      z,
    ]),
    box(0.2, 0.24, 0.04, -0.6, 3.55, 0.93, TEAL, 0, 0, 0.55),
    box(0.2, 0.24, 0.04, -0.6, 3.39, 0.93, TEAL, 0, 0, -0.55),

    // ---- Countertop & pier-deck details ----
    // 1) Aerated live-shrimp tank on left counter + air pump box
    box(0.72, 0.38, 0.4, -0.88, 1.36, 0.78, IRON),
    box(0.64, 0.3, 0.34, -0.88, 1.37, 0.8, '#3ad8e6'),
    box(0.2, 0.18, 0.22, -0.4, 1.26, 0.78, GOLD),
    // 2) Tackle boxes & bait jars on counter and rear shelves
    box(0.42, 0.22, 0.26, 0.24, 1.28, 0.76, CORAL),
    box(0.44, 0.05, 0.28, 0.24, 1.4, 0.76, CREAM),
    cyl(0.08, 0.08, 0.22, 6, 0.88, 1.28, 0.78, GOLD),
    cyl(0.08, 0.08, 0.22, 6, 1.08, 1.28, 0.78, TEAL),
    box(0.46, 0.24, 0.24, -0.78, 1.68, -0.8, GOLD),
    box(0.46, 0.24, 0.24, 0.05, 1.68, -0.8, TEAL),
    box(0.46, 0.24, 0.24, 0.82, 1.68, -0.8, CORAL),
    // 3) Retro striped ice & bait cooler chest on right deck apron
    box(0.78, 0.46, 0.46, 1.02, 0.41, 1.04, CORAL),
    box(0.8, 0.08, 0.48, 1.02, 0.67, 1.04, CREAM),
    box(0.79, 0.1, 0.47, 1.02, 0.44, 1.04, CREAM),
    // 4) Wooden chum bucket & hanging brass scale by left post
    cyl(0.18, 0.14, 0.32, 7, -1.16, 0.34, 1.06, TIMBER_LIGHT),
    cyl(0.19, 0.19, 0.04, 7, -1.16, 0.44, 1.06, IRON),
    cyl(0.11, 0.11, 0.05, 8, -1.32, 1.78, 1.18, GOLD, PI * 0.5, 0),
    box(0.03, 0.24, 0.03, -1.32, 1.94, 1.18, IRON),
    // 5) Side rod rack along front-left (-X) deck & wall holding 4 colourful fibreglass fishing rods
    box(0.16, 0.1, 1.18, -1.58, 0.42, 0.18, TIMBER_LIGHT),
    box(0.16, 0.08, 1.18, -1.58, 1.24, 0.18, TIMBER_LIGHT),
  ];

  // 7 corrugated roof ribs
  for (let i = -3; i <= 3; i++) {
    parts.push(box(0.1, 0.05, 2.72, i * 0.52, 2.59, 0.02, CREAM, 0.11, 0, 0));
  }

  // 4 upright fishing rods + spinning reels in the side rack
  const rodCols = [GOLD, CYAN_NEON, CORAL, '#7dff6b'];
  for (let i = 0; i < 4; i++) {
    const rz = -0.26 + i * 0.3;
    parts.push(
      cyl(0.02, 0.034, 2.45, 5, -1.62, 1.44, rz, rodCols[i]),
      cyl(0.038, 0.038, 0.36, 5, -1.62, 0.5, rz, TIMBER),
      cyl(0.052, 0.052, 0.06, 6, -1.67, 0.76, rz + 0.04, STEEL, 0, PI * 0.5)
    );
  }

  return merge(parts);
}

export function baitStandGlow(seed = 0) {
  const { idx } = parseSeed(seed);
  const neon = [PINK_NEON, CYAN_NEON, GOLD][idx % 3];
  return merge([
    // Neon tube framing the rooftop fascia sign
    box(2.54, 0.045, 0.045, 0, 3.24, 1.02, neon),
    box(2.54, 0.045, 0.045, 0, 2.72, 1.02, CYAN_NEON),
    // Warm serving-window ceiling bulb & backlit aqua live-bait tank panel
    box(0.92, 0.05, 0.1, 0, 2.02, 0.46, AMBER_GLOW),
    box(0.56, 0.22, 0.03, -0.88, 1.37, 0.985, CYAN_NEON),
  ]);
}

// 80s coastal promenade slatted bench with cast-iron Art-Deco wave armrests (faces +Z).
export function waterfrontBench(seed = 0) {
  const { idx } = parseSeed(seed);
  const slatCol = [TIMBER_LIGHT, CORAL, TEAL, GOLD][idx % 4];
  const frameCol = [TEAL_DEEP, CREAM, IRON, NAVY][idx % 4];

  const parts = [];

  // Three cast-iron leg & armrest frames (left, centre divider, right)
  for (const fx of [-0.88, 0, 0.88]) {
    parts.push(
      // Front & rear bolted feet + legs
      box(0.1, 0.04, 0.14, fx, 0.02, 0.24, frameCol),
      box(0.1, 0.04, 0.14, fx, 0.02, -0.24, frameCol),
      strut(fx, 0.04, 0.24, fx, 0.42, 0.22, 0.065, 0.075, frameCol),
      strut(fx, 0.04, -0.24, fx, 0.42, -0.2, 0.065, 0.075, frameCol),
      // Seat support bearer & reclined backrest spine
      box(0.065, 0.065, 0.52, fx, 0.41, 0.02, frameCol),
      strut(fx, 0.41, -0.18, fx, 0.86, -0.31, 0.065, 0.065, frameCol),
      // Art-Deco wave armrest loop
      box(0.07, 0.055, 0.46, fx, 0.61, 0.02, frameCol),
      strut(fx, 0.42, 0.22, fx, 0.6, 0.23, 0.06, 0.06, frameCol)
    );
  }

  // 4 horizontal seat slats (y = 0.44..0.46) + rounded front bullnose slat
  const seatZ = [-0.14, -0.03, 0.08, 0.19];
  for (let i = 0; i < seatZ.length; i++) {
    parts.push(box(2.04, 0.04, 0.085, 0, 0.45, seatZ[i], slatCol));
  }
  parts.push(box(2.04, 0.05, 0.06, 0, 0.435, 0.265, slatCol, 0.35, 0, 0));

  // 4 reclined backrest slats climbing from y = 0.54 to 0.83
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    const by = 0.55 + t * 0.27;
    const bz = -0.2 - t * 0.095;
    parts.push(box(2.04, 0.065, 0.035, 0, by, bz, slatCol, -0.28, 0, 0));
  }

  return merge(parts);
}

// Harbour staff tide gauge & stilling-well telemetry post (stands on y = 0, gauge faces +Z).
export function tideGauge(seed = 0) {
  const { idx } = parseSeed(seed);
  const capCol = idx % 2 === 0 ? TEAL : CORAL;

  const parts = [
    // Heavy square timber post: barnacle/wet tidal base (y = 0..1.16) & weathered upper post
    box(0.24, 1.16, 0.24, -0.1, 0.58, 0, TIMBER_WET),
    box(0.26, 0.28, 0.26, -0.1, 1.04, 0, ALGAE),
    box(0.22, 1.62, 0.22, -0.1, 1.97, 0, TIMBER),
    // Galvanized stilling-well pipe on +X side with lower intake strainer & mounting brackets
    cyl(0.085, 0.085, 2.34, 8, 0.2, 1.32, 0, STEEL),
    cyl(0.105, 0.105, 0.22, 8, 0.2, 0.24, 0, IRON),
    box(0.36, 0.06, 0.1, 0.05, 0.72, 0, IRON),
    box(0.36, 0.06, 0.1, 0.05, 1.92, 0, IRON),
    // Float pulley housing & solar telemetry transmitter box on top
    cyl(0.13, 0.11, 0.24, 8, 0.2, 2.58, 0, capCol),
    box(0.26, 0.2, 0.24, -0.1, 2.76, 0, CREAM),
    box(0.22, 0.03, 0.2, -0.1, 2.87, 0.02, '#2b5f8a', 0.28, 0, 0),
    // Porcelain-enamel tide staff backing board facing +Z (proud of post at z = +0.135)
    box(0.3, 2.18, 0.035, -0.1, 1.48, 0.135, CREAM),
    box(0.34, 2.22, 0.02, -0.1, 1.48, 0.12, NAVY),
    // Mean-tide turquoise datum pointer (y = 1.10 = waterlineY) & storm-surge coral bar (y = 2.22)
    box(0.34, 0.06, 0.03, -0.1, 1.1, 0.162, TEAL),
    box(0.34, 0.07, 0.03, -0.1, 2.22, 0.162, CORAL),
  ];

  // 10 crisp alternating decimetre graduation ticks (proud at z = +0.16, zero coplanar overlap)
  for (let i = 0; i < 10; i++) {
    const ty = 0.52 + i * 0.2;
    const wide = i % 2 === 0;
    parts.push(
      box(
        wide ? 0.18 : 0.11,
        0.075,
        0.022,
        wide ? -0.14 : -0.175,
        ty,
        0.16,
        i >= 8 ? CORAL : NAVY
      )
    );
  }

  return merge(parts);
}

// ---------------------------------------------------------------------------
// 5. Lifebuoy rescue stand & harbour warning signs (invented coastal copy)
// ---------------------------------------------------------------------------

export function lifebuoyStand(seed = 0) {
  const { idx } = parseSeed(seed);
  const hoodCol = [TEAL, GOLD, CORAL][idx % 3];

  const parts = [
    // Bolted steel base plate & twin-collared coastal post (y = 0..2.04)
    box(0.36, 0.05, 0.36, 0, 0.025, -0.06, IRON),
    box(0.14, 0.14, 0.14, 0, 0.12, -0.06, hoodCol),
    box(0.1, 1.92, 0.1, 0, 1.06, -0.06, CREAM),
    // Bevelled coastal rescue backboard shield (y = 0.86..1.84)
    box(0.82, 0.92, 0.04, 0, 1.34, 0.01, hoodCol),
    box(0.74, 0.84, 0.04, 0, 1.34, 0.035, CREAM),
    // Gull-wing weatherproof peaked rain hood (y = 1.98..2.14)
    box(0.52, 0.05, 0.48, -0.21, 2.04, 0.08, hoodCol, 0, 0, 0.24),
    box(0.52, 0.05, 0.48, 0.21, 2.04, 0.08, hoodCol, 0, 0, -0.24),
    box(0.14, 0.08, 0.14, 0, 2.13, 0.08, IRON),
    // Three J-hook cradle brackets positioned around the outer perimeter (no intersection with ring segments)
    box(0.05, 0.05, 0.14, 0, 1.71, 0.12, IRON),
    box(0.05, 0.08, 0.035, 0, 1.69, 0.205, IRON),
    box(0.05, 0.05, 0.14, -0.32, 1.07, 0.12, IRON),
    box(0.05, 0.08, 0.035, -0.32, 1.1, 0.205, IRON),
    box(0.05, 0.05, 0.14, 0.32, 1.07, 0.12, IRON),
    box(0.05, 0.08, 0.035, 0.32, 1.1, 0.205, IRON),
    ...chordRing(0.11, 0.04, 0.05, 8, 0, 1.34, 0.11, ROPE, false),
    box(0.05, 0.16, 0.06, 0, 1.46, 0.11, ROPE),
  ];

  // 12-segment bright coral-orange life ring (R = 0.30 m at y = 1.34, z = +0.14)
  // Alternating 4 off-white reflective grab collars are thicker so faces never share a plane.
  const segs = 12;
  const step = (PI * 2) / segs;
  const R = 0.3;
  const chord = 2 * R * Math.tan(step * 0.5) * 1.06;
  for (let i = 0; i < segs; i++) {
    const a = (i + 0.5) * step;
    const isBand = i % 3 === 1;
    parts.push(
      box(
        chord,
        isBand ? 0.128 : 0.112,
        isBand ? 0.116 : 0.1,
        Math.cos(a) * R,
        1.34 + Math.sin(a) * R,
        0.145,
        isBand ? OFFWHITE : LIFE_ORANGE,
        0,
        0,
        a + PI * 0.5
      )
    );
  }

  return merge(parts);
}

export function lifebuoyStandGlow(seed = 0) {
  const { idx } = parseSeed(seed);
  const col = idx % 2 === 0 ? AMBER_GLOW : CYAN_NEON;
  return merge([cyl(0.055, 0.065, 0.09, 6, 0, 2.2, 0.08, col)]);
}

// Coastal & harbour hazard warning sign (4 deterministic invented Neon Coast variants).
export function warningSign(seed = 0) {
  const { idx } = parseSeed(seed);
  const v = idx % WARNING_VARIANTS.length;

  const parts = [
    // Twin galvanized posts & bolted base flanges (x = ±0.46)
    box(0.18, 0.04, 0.22, -0.46, 0.02, 0, IRON),
    box(0.18, 0.04, 0.22, 0.46, 0.02, 0, IRON),
    cyl(0.042, 0.045, 2.04, 6, -0.46, 1.04, -0.03, STEEL),
    cyl(0.042, 0.045, 2.04, 6, 0.46, 1.04, -0.03, STEEL),
    cyl(0.055, 0.055, 0.05, 6, -0.46, 2.08, -0.03, IRON),
    cyl(0.055, 0.055, 0.05, 6, 0.46, 2.08, -0.03, IRON),
    // Rear horizontal mounting channels
    box(1.12, 0.06, 0.04, 0, 1.82, -0.01, IRON),
    box(1.12, 0.06, 0.04, 0, 1.3, -0.01, IRON),
    box(1.02, 0.05, 0.04, 0, 0.94, -0.01, IRON),
    // Main sign frame (1.24 × 0.80) & lower supplementary rule plaque (1.06 × 0.26)
    box(1.24, 0.8, 0.04, 0, 1.56, 0.02, NAVY),
    box(1.06, 0.26, 0.04, 0, 0.94, 0.02, NAVY),
  ];

  if (v === 0) {
    // Variant 0: STRONG CURRENT · SWIM INSIDE REEF BUOYS
    parts.push(
      box(1.16, 0.72, 0.025, 0, 1.56, 0.045, GOLD),
      box(1.1, 0.16, 0.02, 0, 1.81, 0.062, CORAL),
      // Twin curling turquoise wave crests + coral buoy dot
      box(0.86, 0.075, 0.02, 0, 1.36, 0.062, TEAL_DEEP),
      box(0.74, 0.07, 0.02, -0.04, 1.5, 0.062, TEAL),
      box(0.18, 0.12, 0.02, -0.26, 1.58, 0.064, TEAL, 0, 0, 0.45),
      box(0.18, 0.12, 0.02, 0.18, 1.58, 0.064, TEAL, 0, 0, 0.45),
      cyl(0.06, 0.05, 0.025, 6, 0.38, 1.54, 0.066, LIFE_ORANGE, PI * 0.5, 0),
      // Lower advisory plaque
      box(0.98, 0.19, 0.022, 0, 0.94, 0.044, CREAM),
      box(0.76, 0.055, 0.018, 0, 0.94, 0.06, NAVY)
    );
  } else if (v === 1) {
    // Variant 1: NO WAKE · 5 KT / HARBOUR & MANATEE CHANNEL
    parts.push(
      box(1.16, 0.72, 0.025, 0, 1.56, 0.045, CREAM),
      box(1.12, 0.12, 0.02, 0, 1.83, 0.062, TEAL_DEEP),
      box(1.12, 0.09, 0.02, 0, 1.29, 0.062, LIFE_ORANGE),
      // Stylized speedboat bow + wake V-chevrons + coral no-wake slash bar
      shaped(0.46, 0.12, 0.02, -0.04, 1.56, 0.062, NAVY, (x, y, z) => [
        x,
        x > 0 ? y * 0.35 + 0.02 : y,
        z,
      ]),
      box(0.28, 0.045, 0.02, -0.32, 1.46, 0.062, TEAL, 0, 0, 0.25),
      box(0.28, 0.045, 0.02, 0.28, 1.46, 0.062, TEAL, 0, 0, -0.25),
      box(0.62, 0.065, 0.024, 0, 1.56, 0.074, LIFE_ORANGE, 0, 0, -0.58),
      // Lower advisory plaque
      box(0.98, 0.19, 0.022, 0, 0.94, 0.044, TEAL),
      box(0.72, 0.055, 0.018, 0, 0.94, 0.06, CREAM)
    );
  } else if (v === 2) {
    // Variant 2: DEEP DROP-OFF / SLIPPERY STEPS · NO DIVING
    parts.push(
      box(1.16, 0.72, 0.025, 0, 1.56, 0.045, OFFWHITE),
      box(1.12, 0.14, 0.02, 0, 1.82, 0.062, LIFE_ORANGE),
      // Stepped seawall ledge on left + deep-blue drop water bars on right + hazard diamond
      box(0.36, 0.26, 0.02, -0.34, 1.44, 0.062, STONE_BASE),
      box(0.18, 0.14, 0.02, -0.1, 1.38, 0.062, STONE_BASE),
      box(0.56, 0.14, 0.02, 0.24, 1.38, 0.062, '#24669c'),
      box(0.26, 0.26, 0.022, 0.24, 1.6, 0.066, GOLD, 0, 0, PI * 0.25),
      box(0.05, 0.13, 0.024, 0.24, 1.61, 0.078, NAVY),
      // Lower advisory plaque
      box(0.98, 0.19, 0.022, 0, 0.94, 0.044, GOLD),
      box(0.78, 0.055, 0.018, 0, 0.94, 0.06, NAVY)
    );
  } else {
    // Variant 3: PELICAN CROSSING · GUARD YOUR SHRIMP BUCKET
    parts.push(
      box(1.16, 0.72, 0.025, 0, 1.56, 0.045, '#a5e6cf'),
      box(1.1, 0.13, 0.02, 0, 1.82, 0.062, CORAL),
      // Stylized pelican head, big golden pouch bill & little silver fish
      cyl(0.11, 0.13, 0.022, 7, -0.22, 1.54, 0.064, CREAM, PI * 0.5, 0),
      box(0.12, 0.18, 0.022, -0.26, 1.38, 0.064, CREAM, 0, 0, 0.18),
      shaped(0.38, 0.13, 0.024, 0.08, 1.51, 0.068, GOLD, (x, y, z) => [
        x,
        y < 0 ? y * 1.35 : y * 0.55,
        z,
      ]),
      box(0.18, 0.07, 0.024, 0.38, 1.56, 0.07, TEAL_DEEP),
      box(0.07, 0.09, 0.024, 0.48, 1.56, 0.07, TEAL_DEEP, 0, 0, PI * 0.25),
      // Lower advisory plaque
      box(0.98, 0.19, 0.022, 0, 0.94, 0.044, CORAL_SOFT),
      box(0.74, 0.055, 0.018, 0, 0.94, 0.06, NAVY)
    );
  }

  return merge(parts);
}
