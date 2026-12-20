/**
 * Boat Night Light Strips & Two-Deck Harbour Cruise Boat (A7)
 *
 * Conventions:
 * - Units in metres; y = 0 is the design waterline; +Z is forward (bow); +X is port (left).
 * - All returned BufferGeometries are non-indexed with position, normal, color (no uv), outward CCW winding.
 * - Zero `#ffffff` vertices (warm off-white `#f6f1e7` / `#fff6ec` for bright hulls and trims).
 * - Three deterministic 1980s neon colourways (`pink`, `cyan`, `amber`) chosen by `seed`.
 *
 * Export              | Approx. Size (W × H × D m) | Tris (solid / neon)     | Budget
 * --------------------|----------------------------|-------------------------|------------------
 * strips('jetski')    | 1.20 × 0.64 × 3.56         | — / 192                 | ≤ 400
 * strips('runabout')  | 2.33 × 1.64 × 6.45         | — / 240                 | ≤ 400
 * strips('sport')     | 3.52 × 3.54 × 11.56        | — / 296                 | ≤ 400
 * strips('motor')     | 4.95 × 6.61 × 17.47        | — / 400                 | ≤ 400
 * strips('airboat')   | 2.29 × 2.24 × 5.14         | — / 176                 | ≤ 400
 * strips('kayak')     | 0.82 × 0.20 × 3.77         | — / 112                 | ≤ 400
 * strips('ferry')     | 7.00 × 6.53 × 22.07        | — / 288                 | ≤ 400
 * strips('sailA')     | 2.92 × 11.47 × 9.05        | — / 288                 | ≤ 400
 * strips('sailB')     | 2.92 × 11.47 × 9.05        | — / 288                 | ≤ 400
 * strips('fisher')    | 7.12 × 6.36 × 11.06        | — / 244                 | ≤ 400
 * strips('marigold')  | 4.16 × 6.66 × 14.12        | — / 232                 | ≤ 400
 * strips('moored*')   | 2.13–2.31 × 1.47–6.86 × 7.05| — / 92–148             | ≤ 400
 * strips('cruise')    | 7.40 × 10.85 × 26.00       | — / 344                 | ≤ 400
 * cruiseBoat(seed)    | 7.40 × 12.10 × 26.56       | 4,307 / 1,036           | ≤ 6,000 / ≤ 1,200
 */

import * as THREE from 'three';
import { box, cyl, tint, merge, PI } from '../core/util.js';
import { shaped } from './models.js';

// ============================================================================
// 1980s NEON COLOUR SCHEMES
// ============================================================================

export const PALETTES = [
  {
    name: 'pink',
    primary: '#ff3fa4',
    accent: '#28f0e8',
    warm: '#ffd466',
    cabin: '#ffe08a',
    under: '#1cf0ff',
    hullStripe: '#ff4fa3',
    hullAccent: '#28d8cf',
    bench: '#f08ab8',
    festoon: ['#ff4fa3', '#ffd466', '#28f0e8', '#ffb36b'],
  },
  {
    name: 'cyan',
    primary: '#1cf0ff',
    accent: '#ff4fa3',
    warm: '#ffe07a',
    cabin: '#ffdf88',
    under: '#28f0e8',
    hullStripe: '#19c9bd',
    hullAccent: '#ff5cb8',
    bench: '#6fe0dc',
    festoon: ['#1cf0ff', '#ff5cb8', '#ffe07a', '#7cf5ff'],
  },
  {
    name: 'amber',
    primary: '#ffae2b',
    accent: '#ff4f7a',
    warm: '#fff0a8',
    cabin: '#ffe285',
    under: '#25e8d8',
    hullStripe: '#ffae2b',
    hullAccent: '#ff5a8a',
    bench: '#f2ba5c',
    festoon: ['#ffae2b', '#ff5a8a', '#35f0e0', '#fff0a8'],
  },
];

// Default palette index per boat type when `seed` is omitted (matches each boat's daytime livery).
const DEFAULT_SEED = {
  jetski: 0,
  runabout: 0,
  sport: 1,
  motor: 2,
  airboat: 2,
  kayak: 2,
  ferry: 1,
  sailA: 0,
  sailB: 1,
  fisher: 2,
  marigold: 2,
  mooredCruiser: 0,
  mooredSail: 1,
  mooredMarina: 2,
  cruise: 0,
};

export function paletteFor(seed = 0) {
  const n = PALETTES.length;
  const idx = ((Math.floor(Number.isFinite(seed) ? seed : 0) % n) + n) % n;
  return PALETTES[idx];
}

// ============================================================================
// PARAMETRIC HULL & STRIP PRIMITIVES (matching src/vehicles/boatmodels.js)
// ============================================================================

const HULL_T_FULL = [0, 0.1, 0.25, 0.42, 0.56, 0.68, 0.79, 0.88, 0.95, 1];
const HULL_T_STRIP = [0, 0.25, 0.42, 0.56, 0.68, 0.79, 0.88, 0.95, 1];
const HULL_T_WATER = [0, 0.25, 0.42, 0.56, 0.68, 0.79, 0.88];

// Exact hull station formula from src/vehicles/boatmodels.js so strips hug every hull with zero gap.
function hullStation(o, t) {
  const z = -o.L / 2 + t * o.L;
  const w = Math.max(
    0.025,
    (o.B / 2) * (t < 0.5 ? 0.92 + 0.16 * t : Math.pow(Math.cos(((t - 0.5) / 0.5) * PI / 2), 0.72))
  );
  const ys = o.F + (o.Fb - o.F) * Math.pow(t, 1.5);
  const yk = t < 0.62 ? -o.D : -o.D + (o.D + 0.12 * o.Fb) * Math.pow((t - 0.62) / 0.38, 1.5);
  return { z, w, ys, yk };
}

// Exact lofted hull dimensions copied from src/vehicles/boatmodels.js.
const HULL_SPECS = {
  jetski:   { L: 3.2,  B: 1.16, D: 0.22, F: 0.4,  Fb: 0.48, bandH: 0.14 },
  runabout: { L: 6.0,  B: 2.3,  D: 0.38, F: 0.84, Fb: 1.02, bandH: 0.16 },
  sport:    { L: 10.6, B: 3.5,  D: 0.72, F: 1.25, Fb: 1.75, bandH: 0.22 },
  motor:    { L: 16.0, B: 4.9,  D: 1.1,  F: 1.75, Fb: 2.5,  bandH: 0.30 },
  ferry:    { L: 22.0, B: 7.0,  D: 1.4,  F: 2.0,  Fb: 2.6,  bandH: 0.45 },
  sailA:    { L: 9.0,  B: 2.9,  D: 0.5,  F: 0.95, Fb: 1.25, bandH: 0.10 },
  sailB:    { L: 9.0,  B: 2.9,  D: 0.5,  F: 0.95, Fb: 1.25, bandH: 0.10 },
  fisher:   { L: 11.0, B: 3.6,  D: 0.9,  F: 1.3,  Fb: 1.9,  bandH: 0.18 },
  cruise:   { L: 26.0, B: 7.4,  D: 1.45, F: 1.85, Fb: 2.65, bandH: 0.34 },
};

// Build a non-indexed 3-face outward-facing ribbon along port (+X) and starboard (-X) hull stations.
// `stationFn(t)` returns `{ z, xIn, xOut, yBot, yTop }` with `xOut > xIn >= 0` and `yTop > yBot`.
function dualRibbon(ts, stationFn, hex, closeEnds = true) {
  const pos = [];
  const col = [];
  const c = new THREE.Color(hex);
  const pushTri = (a, b, d) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]);
    col.push(c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b);
  };
  const pushQuad = (a, b, d, e, flip) => {
    if (flip) {
      pushTri(a, d, b);
      pushTri(a, e, d);
    } else {
      pushTri(a, b, d);
      pushTri(a, d, e);
    }
  };

  const secs = ts.map(stationFn);
  for (const sx of [1, -1]) {
    const flip = sx < 0;
    for (let i = 0; i < secs.length - 1; i++) {
      const A = secs[i], B = secs[i + 1];
      const aOB = [A.xOut * sx, A.yBot, A.z];
      const aOT = [A.xOut * sx, A.yTop, A.z];
      const aIT = [A.xIn * sx, A.yTop, A.z];
      const aIB = [A.xIn * sx, A.yBot, A.z];
      const bOB = [B.xOut * sx, B.yBot, B.z];
      const bOT = [B.xOut * sx, B.yTop, B.z];
      const bIT = [B.xIn * sx, B.yTop, B.z];
      const bIB = [B.xIn * sx, B.yBot, B.z];
      // Outer side face, top bevel face, bottom bevel face (CCW outward on +X, mirrored on -X).
      pushQuad(aOB, aOT, bOT, bOB, flip);
      pushQuad(aOT, aIT, bIT, bOT, flip);
      pushQuad(aIB, aOB, bOB, bIB, flip);
    }
    if (closeEnds && secs.length >= 2) {
      const S0 = secs[0], S1 = secs[secs.length - 1];
      // Aft cap (-Z normal)
      pushQuad(
        [S0.xIn * sx, S0.yBot, S0.z],
        [S0.xIn * sx, S0.yTop, S0.z],
        [S0.xOut * sx, S0.yTop, S0.z],
        [S0.xOut * sx, S0.yBot, S0.z],
        flip
      );
      // Fore cap (+Z normal)
      pushQuad(
        [S1.xOut * sx, S1.yBot, S1.z],
        [S1.xOut * sx, S1.yTop, S1.z],
        [S1.xIn * sx, S1.yTop, S1.z],
        [S1.xIn * sx, S1.yBot, S1.z],
        flip
      );
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// Sheer-line neon ribbon hugging a standard lofted hull.
function sheerStrip(o, hex, {
  band = 0.08, drop = 0.04, out = 0.032, inset = 0.002, ts = HULL_T_STRIP,
} = {}) {
  return dualRibbon(ts, (t) => {
    const s = hullStation(o, t);
    return {
      z: s.z,
      xIn: Math.max(0, s.w - inset),
      xOut: s.w + out,
      yBot: s.ys - drop - band,
      yTop: s.ys - drop,
    };
  }, hex);
}

// Waterline under-hull glow ribbon hugging the lower hull right above the ocean plane (y = 0).
function waterlineStrip(o, hex, {
  yBot = 0.025, yTop = 0.14, out = 0.045, ts = HULL_T_WATER,
} = {}) {
  return dualRibbon(ts, (t) => {
    const s = hullStation(o, t);
    const hw = s.w * 0.955;
    return {
      z: s.z,
      xIn: Math.max(0, hw - 0.015),
      xOut: hw + out,
      yBot,
      yTop,
    };
  }, hex);
}

// 8-triangle glowing octahedron lantern / festoon bulb (outward CCW normals).
function bulb(x, y, z, r, hex, ry = r * 1.15) {
  const T = [x, y + ry, z], B = [x, y - ry, z];
  const E = [x + r, y, z], W = [x - r, y, z];
  const N = [x, y, z + r], S = [x, y, z - r];
  const verts = [
    ...E, ...T, ...N,  ...N, ...T, ...W,  ...W, ...T, ...S,  ...S, ...T, ...E,
    ...N, ...B, ...E,  ...W, ...B, ...N,  ...S, ...B, ...W,  ...E, ...B, ...S,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  return tint(g, hex);
}

// Oriented 12-tri rectangular bar connecting any two 3D points.
const _up = new THREE.Vector3(0, 0, 1);
function barBetween(ax, ay, az, bx, by, bz, w, h, hex) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-5) return box(w, h, w, ax, ay, az, hex);
  const g = new THREE.BoxGeometry(w, h, len);
  const q = new THREE.Quaternion().setFromUnitVectors(_up, new THREE.Vector3(dx / len, dy / len, dz / len));
  g.applyQuaternion(q);
  g.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  return tint(g, hex);
}

// Festoon string of alternating glowing bulbs along a parabolic catenary.
function festoonBulbs(parts, ax, ay, az, bx, by, bz, sag, count, colors, r = 0.11, phase = 0) {
  for (let i = 1; i <= count; i++) {
    const u = i / (count + 1);
    const x = ax + (bx - ax) * u;
    const y = ay + (by - ay) * u - sag * 4 * u * (1 - u);
    const z = az + (bz - az) * u;
    parts.push(bulb(x, y, z, r, colors[(i + phase) % colors.length]));
  }
}

// Dark rigging cable connecting two points along the matching catenary (solid geometry).
function festoonCable(parts, ax, ay, az, bx, by, bz, sag, segs, hex, thick = 0.035) {
  let px = ax, py = ay, pz = az;
  for (let i = 1; i <= segs; i++) {
    const u = i / segs;
    const nx = ax + (bx - ax) * u;
    const ny = ay + (by - ay) * u - sag * 4 * u * (1 - u);
    const nz = az + (bz - az) * u;
    parts.push(barBetween(px, py, pz, nx, ny, nz, thick, thick, hex));
    px = nx; py = ny; pz = nz;
  }
}

// ============================================================================
// PER-BOAT NIGHT LIGHT STRIPS: strips(id, seed)  (≤ 400 triangles each)
// ============================================================================

const STRIP_BUILDERS = {
  // Zipfin 2-seat water scooter (L=3.2, B=1.16)
  jetski(pal) {
    const o = HULL_SPECS.jetski;
    const P = [
      sheerStrip(o, pal.primary, { band: 0.055, drop: 0.03, out: 0.025 }),
      // Stern transom bar & swim-step under-edge glow
      box(0.84, 0.05, 0.04, 0, 0.34, -1.62, pal.accent),
      box(0.64, 0.04, 0.04, 0, 0.19, -1.94, pal.under),
      // Footwell courtesy strips (port & starboard)
      box(0.04, 0.04, 1.28, 0.36, 0.47, -0.45, pal.accent),
      box(0.04, 0.04, 1.28, -0.36, 0.47, -0.45, pal.accent),
      // Front fairing accent & dash strip
      box(0.68, 0.045, 0.05, 0, 0.78, 0.56, pal.accent, -0.35),
      box(0.42, 0.04, 0.04, 0, 0.67, 1.18, pal.warm),
      // Port (red) / starboard (green) bow nav gems
      bulb(0.44, 0.52, 0.85, 0.055, '#ff2a3a'),
      bulb(-0.44, 0.52, 0.85, 0.055, '#3aff7a'),
    ];
    return merge(P);
  },

  // Glintwave 19 open-bow runabout (L=6.0, B=2.3)
  runabout(pal) {
    const o = HULL_SPECS.runabout;
    const P = [
      sheerStrip(o, pal.primary, { band: 0.075, drop: 0.04, out: 0.028 }),
      // Stern transom strip & swim-pod edge lights
      box(1.92, 0.07, 0.05, 0, 0.76, -3.02, pal.primary),
      box(0.56, 0.045, 0.045, 0.72, 0.20, -3.43, pal.accent),
      box(0.56, 0.045, 0.045, -0.72, 0.20, -3.43, pal.accent),
      // Cockpit courtesy under-gunwale strips
      box(0.045, 0.045, 2.3, 0.94, 0.74, -0.8, pal.accent),
      box(0.045, 0.045, 2.3, -0.94, 0.74, -0.8, pal.accent),
      // Windscreen header accent bars & console gauge strip
      box(0.84, 0.04, 0.05, 0.62, 1.35, 0.69, pal.accent),
      box(0.84, 0.04, 0.05, -0.62, 1.35, 0.69, pal.accent),
      box(0.58, 0.05, 0.05, -0.58, 0.99, 0.34, pal.warm),
      // Bow rail corner lights & stern light pole beacon
      bulb(0.80, 1.28, 1.20, 0.065, '#ff2a3a'),
      bulb(-0.80, 1.28, 1.20, 0.065, '#3aff7a'),
      bulb(0.20, 1.28, 2.80, 0.06, pal.warm),
      bulb(-0.20, 1.28, 2.80, 0.06, pal.warm),
      bulb(0.95, 1.73, -2.90, 0.075, pal.warm),
    ];
    return merge(P);
  },

  // Coralyne 34 sport yacht (L=10.6, B=3.5)
  sport(pal) {
    const o = HULL_SPECS.sport;
    const P = [
      sheerStrip(o, pal.primary, { band: 0.095, drop: 0.05, out: 0.032 }),
      // Cabin trunk glowing window panes (3 warm panes per side sitting cleanly outside GLASS x=±1.47)
      ...[-1, 1].flatMap((sx) => [
        box(0.03, 0.22, 0.68, sx * 1.49, 1.86, 0.42, pal.cabin),
        box(0.03, 0.22, 0.68, sx * 1.49, 1.86, 1.20, pal.cabin),
        box(0.03, 0.22, 0.68, sx * 1.49, 1.86, 1.98, pal.cabin),
      ]),
      // Hardtop perimeter neon rim (port, starboard, aft, bow edge)
      box(0.05, 0.06, 2.44, 1.48, 2.82, -1.5, pal.accent),
      box(0.05, 0.06, 2.44, -1.48, 2.82, -1.5, pal.accent),
      box(2.94, 0.06, 0.05, 0, 2.82, -2.72, pal.accent),
      // Stern swim platform waterline edge glow & cockpit step strip
      box(3.12, 0.08, 0.06, 0, 0.24, -6.23, pal.under),
      box(0.06, 0.08, 0.92, 1.57, 0.24, -5.75, pal.under),
      box(0.06, 0.08, 0.92, -1.57, 0.24, -5.75, pal.under),
      // Cockpit lounge under-gunwale warm strips
      box(0.05, 0.05, 3.2, 1.46, 1.18, -2.6, pal.warm),
      box(0.05, 0.05, 3.2, -1.46, 1.18, -2.6, pal.warm),
      // Bow rail lights & hardtop masthead beacon
      bulb(1.40, 2.19, 2.80, 0.08, '#ff2a3a'),
      bulb(-1.40, 2.19, 2.80, 0.08, '#3aff7a'),
      bulb(0.50, 3.64, -2.30, 0.09, pal.warm),
    ];
    return merge(P);
  },

  // Halcyon Grande 52 motor yacht (L=16, B=4.9) — includes underwater hull glow
  motor(pal) {
    const o = HULL_SPECS.motor;
    const P = [
      // Sheer-line neon strip (8 segments = 100 tris)
      sheerStrip(o, pal.primary, { band: 0.12, drop: 0.06, out: 0.036 }),
      // Underwater glow under the hull: waterline cove ribbon (76 tris) + transom under-swim-platform bar + submerged pods
      waterlineStrip(o, pal.under, { yBot: 0.025, yTop: 0.145, out: 0.05 }),
      box(4.84, 0.09, 0.10, 0, 0.24, -9.42, pal.under),
      box(0.09, 0.09, 1.42, 2.43, 0.24, -8.70, pal.under),
      box(0.09, 0.09, 1.42, -2.43, 0.24, -8.70, pal.under),
      // Submerged stern/chine underwater flood pods (visible in troughs and underwater)
      box(0.75, 0.12, 0.16, -1.35, -0.18, -8.04, pal.under),
      box(0.75, 0.12, 0.16, 1.35, -0.18, -8.04, pal.under),
      // Saloon warm glowing window panes (port, starboard, forward, aft)
      box(0.04, 1.12, 5.5, 2.33, 2.45, -0.45, pal.cabin),
      box(0.04, 1.12, 5.5, -2.33, 2.45, -0.45, pal.cabin),
      box(4.2, 1.05, 0.04, 0, 2.45, 2.58, pal.cabin, -0.25),
      box(1.3, 1.65, 0.04, -1.5, 2.17, -3.47, pal.cabin),
      box(1.3, 1.65, 0.04, 1.5, 2.17, -3.47, pal.cabin),
      // Flybridge overhang neon trim strip (port, starboard, forward, aft)
      box(0.06, 0.08, 6.66, 2.39, 3.13, -0.75, pal.accent),
      box(0.06, 0.08, 6.66, -2.39, 3.13, -0.75, pal.accent),
      box(4.78, 0.08, 0.06, 0, 3.13, 2.59, pal.accent),
      box(4.78, 0.08, 0.06, 0, 3.13, -4.09, pal.accent),
      // Radar arch neon bar & hot-tub glowing aqua water rim
      box(3.96, 0.08, 0.08, 0, 5.12, -0.72, pal.primary),
      box(1.86, 0.04, 1.86, 0.8, 3.96, -2.6, pal.under),
      // Flybridge bow rail corner lamps & masthead beacon
      bulb(2.30, 4.16, 2.40, 0.10, '#ff2a3a'),
      bulb(-2.30, 4.16, 2.40, 0.10, '#3aff7a'),
      bulb(0.90, 6.24, -1.00, 0.11, pal.warm),
    ];
    return merge(P);
  },

  // Gladesrunner airboat (from sawgrassModels.js, lowered by AIR_DRAFT = 0.10)
  airboat(pal) {
    const D = 0.10;
    const P = [
      // Sheer-line neon strips along flat aft hull sides (z = -2.3..1.3) and tapered bow sides
      box(0.045, 0.065, 3.6, 1.12, 0.36 - D, -0.5, pal.primary),
      box(0.045, 0.065, 3.6, -1.12, 0.36 - D, -0.5, pal.primary),
      barBetween(1.12, 0.37 - D, 1.28, 0.77, 0.51 - D, 2.71, 0.045, 0.065, pal.primary),
      barBetween(-1.12, 0.37 - D, 1.28, -0.77, 0.51 - D, 2.71, 0.045, 0.065, pal.primary),
      // Bow & transom edge bars
      box(1.48, 0.06, 0.05, 0, 0.54 - D, 2.73, pal.accent),
      box(2.18, 0.06, 0.05, 0, 0.45 - D, -2.36, pal.primary),
      // Emissive nav lights & bow spotlight lens (aligned to airboatGlow shifted by -AIR_DRAFT)
      box(0.12, 0.09, 0.13, -0.82, 0.62 - D, 2.08, '#3aff7a'),
      box(0.12, 0.09, 0.13, 0.82, 0.62 - D, 2.08, '#ff2a3a'),
      box(0.26, 0.16, 0.09, 0, 0.64 - D, 2.54, pal.warm),
      bulb(0, 2.46 - D, -1.72, 0.09, pal.warm),
      // Caged fan shroud outer neon accent segments (4 quarters around octagonal cage)
      ...[0, 2, 4, 6].map((i) => {
        const a = (i * PI) / 4;
        return box(0.06, 0.68, 0.06, Math.cos(a) * 0.89, 1.55 - D + Math.sin(a) * 0.89, -1.72, pal.accent, 0, 0, a);
      }),
      // Deck courtesy strip under front bench
      box(1.44, 0.04, 0.05, 0, 0.74 - D, 0.85, pal.warm),
    ];
    return merge(P);
  },

  // Sawgrass Park Kayak (from sawgrassModels2.js, lowered by 0.12)
  kayak(pal) {
    const D = 0.12;
    const P = [
      // Slim sheer-line glow strips along centre shell and tapered bow/stern
      box(0.03, 0.04, 1.8, 0.39, 0.24 - D, 0, pal.primary),
      box(0.03, 0.04, 1.8, -0.39, 0.24 - D, 0, pal.primary),
      barBetween(0.39, 0.24 - D, 0.88, 0.05, 0.31 - D, 1.88, 0.03, 0.04, pal.primary),
      barBetween(-0.39, 0.24 - D, 0.88, -0.05, 0.31 - D, 1.88, 0.03, 0.04, pal.primary),
      barBetween(0.39, 0.24 - D, -0.88, 0.05, 0.29 - D, -1.88, 0.03, 0.04, pal.primary),
      barBetween(-0.39, 0.24 - D, -0.88, -0.05, 0.29 - D, -1.88, 0.03, 0.04, pal.primary),
      // Cockpit coaming subtle accent strips
      box(0.03, 0.03, 0.90, 0.30, 0.38 - D, 0, pal.accent),
      box(0.03, 0.03, 0.90, -0.30, 0.38 - D, 0, pal.accent),
      // Bow & stern deck marker lights
      bulb(0, 0.35 - D, 1.78, 0.055, pal.warm),
      bulb(0, 0.33 - D, -1.78, 0.055, pal.accent),
    ];
    return merge(P);
  },

  // Bay Ferry (AI_TYPES.ferry, L=22, B=7)
  ferry(pal) {
    const o = HULL_SPECS.ferry;
    const P = [
      sheerStrip(o, pal.primary, { band: 0.16, drop: 0.08, out: 0.045 }),
      // Lower saloon glowing panoramic windows (port & starboard, split into 2 long bays per side)
      ...[-1, 1].flatMap((sx) => [
        box(0.05, 0.68, 5.8, sx * 3.15, 3.30, -4.6, pal.cabin),
        box(0.05, 0.68, 5.8, sx * 3.15, 3.30, 1.6, pal.cabin),
      ]),
      // Lower deck roof-edge neon trim (port, starboard, stern, bow)
      box(0.07, 0.09, 13.2, 3.18, 4.25, -1.5, pal.accent),
      box(0.07, 0.09, 13.2, -3.18, 4.25, -1.5, pal.accent),
      box(6.36, 0.09, 0.07, 0, 4.25, -8.12, pal.accent),
      // Upper saloon glowing windows & wheelhouse bridge front glass
      box(0.05, 0.58, 5.9, 2.65, 5.35, -2.5, pal.cabin),
      box(0.05, 0.58, 5.9, -2.65, 5.35, -2.5, pal.cabin),
      box(3.2, 0.50, 0.05, 0, 6.80, 2.69, pal.warm),
      // Promenade rail light bars (port & starboard)
      box(0.06, 0.06, 14.8, 3.33, 3.02, -1.5, pal.primary),
      box(0.06, 0.06, 14.8, -3.33, 3.02, -1.5, pal.primary),
      // Stern transom bar & funnel accent ring
      box(6.2, 0.14, 0.07, 0, 1.92, -11.04, pal.primary),
      box(1.52, 0.14, 1.52, 0, 8.22, -4.6, pal.accent),
      // Port/starboard bridge nav lights
      bulb(3.32, 3.12, 5.8, 0.13, '#ff2a3a'),
      bulb(-3.32, 3.12, 5.8, 0.13, '#3aff7a'),
    ];
    return merge(P);
  },

  // Bay Sailboats (AI_TYPES.sailA / sailB, L=9, B=2.9) — with masthead light string
  sailA(pal) {
    const o = HULL_SPECS.sailA;
    const P = [
      sheerStrip(o, pal.primary, { band: 0.085, drop: 0.04, out: 0.03 }),
      // Cabin trunk warm glowing window bands
      box(0.04, 0.17, 2.25, 1.04, 1.30, 0.6, pal.cabin),
      box(0.04, 0.17, 2.25, -1.04, 1.30, 0.6, pal.cabin),
      // Stern transom & cockpit boom light strip
      box(2.5, 0.08, 0.05, 0, 0.88, -4.53, pal.accent),
      box(0.07, 0.05, 3.6, 0, 1.94, -0.8, pal.warm),
      // Masthead lantern
      bulb(0, 12.16, 1.2, 0.12, pal.warm),
      // Bow / stern pulpit nav markers
      bulb(0.45, 1.28, 3.8, 0.08, '#ff2a3a'),
      bulb(-0.45, 1.28, 3.8, 0.08, '#3aff7a'),
    ];
    // Masthead string climbing the forestay (bow -> masthead) and descending the backstay (masthead -> stern)
    festoonBulbs(P, 0, 1.32, 4.35, 0, 11.95, 1.2, 0.18, 7, pal.festoon, 0.095, 0);
    festoonBulbs(P, 0, 11.95, 1.2, 0, 1.08, -4.35, 0.22, 7, pal.festoon, 0.095, 2);
    return merge(P);
  },

  sailB(pal) {
    return STRIP_BUILDERS.sailA(pal);
  },

  // Fishing Boat (AI_TYPES.fisher, L=11, B=3.6)
  fisher(pal) {
    const o = HULL_SPECS.fisher;
    const P = [
      sheerStrip(o, pal.primary, { band: 0.11, drop: 0.05, out: 0.034 }),
      // Wheelhouse warm lit windows (port, starboard, forward)
      box(0.04, 0.50, 2.05, 1.34, 2.70, 1.2, pal.cabin),
      box(0.04, 0.50, 2.05, -1.34, 2.70, 1.2, pal.cabin),
      box(2.15, 0.50, 0.04, 0, 2.70, 2.63, pal.cabin),
      // Wheelhouse roof eaves strip (port, starboard, aft deck work flood)
      box(0.06, 0.06, 3.02, 1.42, 3.34, 1.2, pal.accent),
      box(0.06, 0.06, 3.02, -1.42, 3.34, 1.2, pal.accent),
      box(2.4, 0.08, 0.07, 0, 3.26, -0.34, pal.warm),
      // Stern transom strip
      box(3.15, 0.09, 0.06, 0, 1.22, -5.53, pal.primary),
      // Outrigger crossbar work lanterns & masthead beacon (crossbar tilts rz = 0.1 around y = 5.4)
      bulb(0, 7.36, -0.6, 0.12, pal.warm),
      bulb(1.75, 5.4 + 1.75 * Math.sin(0.1) - 0.14, -0.6, 0.10, pal.warm),
      bulb(-1.75, 5.4 - 1.75 * Math.sin(0.1) - 0.14, -0.6, 0.10, pal.warm),
      bulb(3.45, 5.4 + 3.45 * Math.sin(0.1) - 0.14, -0.6, 0.11, pal.accent),
      bulb(-3.45, 5.4 - 3.45 * Math.sin(0.1) - 0.14, -0.6, 0.11, pal.accent),
      bulb(1.36, 3.42, 2.55, 0.09, '#ff2a3a'),
      bulb(-1.36, 3.42, 2.55, 0.09, '#3aff7a'),
    ];
    return merge(P);
  },

  // Marigold evening ketch (boats.js MARIGOLD: box hull 4×1.4×14 at y=0.1, cabin 2.6×1.4×4.4 at y=1.6, z=-2.5)
  marigold(pal) {
    const P = [
      // Sheer-line warm/neon strips along port, starboard, stern, bow
      box(0.06, 0.10, 13.9, 2.03, 0.72, 0, pal.primary),
      box(0.06, 0.10, 13.9, -2.03, 0.72, 0, pal.primary),
      box(4.06, 0.10, 0.06, 0, 0.72, -7.03, pal.primary),
      box(4.06, 0.10, 0.06, 0, 0.72, 7.03, pal.primary),
      // Glowing cabin windows (port, starboard, aft, forward)
      box(0.05, 0.52, 3.7, 1.33, 1.66, -2.5, pal.cabin),
      box(0.05, 0.52, 3.7, -1.33, 1.66, -2.5, pal.cabin),
      box(1.9, 0.52, 0.05, 0, 1.66, -4.73, pal.cabin),
      box(1.9, 0.52, 0.05, 0, 1.66, -0.27, pal.cabin),
      // Masthead beacons & port/starboard nav lanterns
      bulb(0, 7.18, 1.1, 0.13, pal.warm),
      bulb(0, 5.48, -5.0, 0.11, pal.warm),
      bulb(1.98, 1.05, 5.8, 0.10, '#ff2a3a'),
      bulb(-1.98, 1.05, 5.8, 0.10, '#3aff7a'),
    ];
    // Ketch masthead string: bow -> main masthead -> mizzen masthead -> stern
    festoonBulbs(P, 0, 1.05, 6.8, 0, 7.05, 1.1, 0.18, 5, pal.festoon, 0.10, 0);
    festoonBulbs(P, 0, 7.05, 1.1, 0, 5.35, -5.0, 0.35, 5, pal.festoon, 0.10, 1);
    festoonBulbs(P, 0, 5.35, -5.0, 0, 1.05, -6.8, 0.15, 3, pal.festoon, 0.10, 2);
    return merge(P);
  },

  // Moored Driftwood Pier cabin cruiser (world/details.js even-index boats, canonical L=7, B=2.4)
  mooredCruiser(pal) {
    const P = [
      // Tapered hull sheer-line strips (x=±1.02 at stern z=-3.5 tapering to ±0.30 at bow z=+3.5, y=0.52)
      barBetween(1.04, 0.52, -3.5, 0.34, 0.52, 3.5, 0.05, 0.08, pal.primary),
      barBetween(-1.04, 0.52, -3.5, -0.34, 0.52, 3.5, 0.05, 0.08, pal.primary),
      box(2.08, 0.08, 0.05, 0, 0.52, -3.52, pal.primary),
      // Glowing cabin windows & windscreen
      box(0.04, 0.36, 1.8, 0.78, 1.18, -0.8, pal.cabin),
      box(0.04, 0.36, 1.8, -0.78, 1.18, -0.8, pal.cabin),
      box(1.44, 0.36, 0.04, 0, 1.25, 0.37, pal.cabin),
      // Cabin roof trim & aft anchor light
      box(1.64, 0.06, 0.06, 0, 1.66, -2.02, pal.accent),
      bulb(0, 1.86, -0.8, 0.08, pal.warm),
    ];
    return merge(P);
  },

  // Moored Driftwood Pier sailboat (world/details.js odd-index boats, canonical L=7, B=2.4, mast top y=6.85)
  mooredSail(pal) {
    const P = [
      barBetween(1.04, 0.52, -3.5, 0.34, 0.52, 3.5, 0.05, 0.08, pal.primary),
      barBetween(-1.04, 0.52, -3.5, -0.34, 0.52, 3.5, 0.05, 0.08, pal.primary),
      box(2.08, 0.08, 0.05, 0, 0.52, -3.52, pal.primary),
      bulb(0, 6.92, 0, 0.10, pal.warm),
    ];
    festoonBulbs(P, 0, 0.65, 3.3, 0, 6.75, 0, 0.14, 5, pal.festoon, 0.085, 0);
    festoonBulbs(P, 0, 6.75, 0, 0, 0.65, -3.3, 0.14, 5, pal.festoon, 0.085, 2);
    return merge(P);
  },

  // Moored Starboard Marina sailboat (world/keyCity.js marina boats at unit scale s=1, L=7, B=2.6)
  mooredMarina(pal) {
    const P = [
      barBetween(1.13, 0.36, -3.5, 0.36, 0.36, 3.5, 0.055, 0.08, pal.primary),
      barBetween(-1.13, 0.36, -3.5, -0.36, 0.36, 3.5, 0.055, 0.08, pal.primary),
      box(2.26, 0.08, 0.055, 0, 0.36, -3.52, pal.primary),
      box(0.04, 0.34, 2.0, 1.13, 0.86, -0.7, pal.cabin),
      box(0.04, 0.34, 2.0, -1.13, 0.86, -0.7, pal.cabin),
      bulb(0, 7.06, 0, 0.10, pal.warm),
    ];
    festoonBulbs(P, 0, 0.48, 3.3, 0, 6.9, 0, 0.14, 5, pal.festoon, 0.085, 0);
    festoonBulbs(P, 0, 6.9, 0, 0, 0.48, -3.3, 0.14, 5, pal.festoon, 0.085, 1);
    return merge(P);
  },

  // Compact ≤ 400-tri strip summary for the 26 m harbour cruise boat (hero lighting is cruiseBoat(seed).neon)
  cruise(pal) {
    const o = HULL_SPECS.cruise;
    const P = [
      sheerStrip(o, pal.primary, { band: 0.16, drop: 0.06, out: 0.048 }),
      waterlineStrip(o, pal.under, { yBot: 0.03, yTop: 0.16, out: 0.055 }),
      // Lower saloon glowing panoramic window strips
      box(0.05, 1.10, 11.2, 3.04, 3.15, -1.0, pal.cabin),
      box(0.05, 1.10, 11.2, -3.04, 3.15, -1.0, pal.cabin),
      // Upper deck perimeter neon edge
      box(0.07, 0.10, 15.8, 3.44, 4.35, -1.5, pal.accent),
      box(0.07, 0.10, 15.8, -3.44, 4.35, -1.5, pal.accent),
      box(6.90, 0.10, 0.07, 0, 4.35, -9.42, pal.accent),
      // DJ booth front glow & masthead beacons
      box(2.3, 0.90, 0.06, 0, 5.15, 3.05, pal.primary),
      bulb(0, 10.72, 5.9, 0.14, pal.warm),
      bulb(0, 10.12, -8.6, 0.14, pal.warm),
    ];
    festoonBulbs(P, 0, 10.2, 5.9, 0, 9.6, -8.6, 1.45, 9, pal.festoon, 0.13, 0);
    return merge(P);
  },
};

export const STRIP_IDS = Object.keys(STRIP_BUILDERS);

/**
 * Build night-time emissive strip geometry (non-indexed position/normal/color, ≤ 400 tris)
 * tailored to sit cleanly on the hull of boat type `id`.
 */
export function strips(id, seed) {
  const build = STRIP_BUILDERS[id];
  if (!build) throw new Error(`Unknown boat strip id: ${id}`);
  const pal = paletteFor(seed === undefined ? (DEFAULT_SEED[id] ?? 0) : seed);
  return build(pal);
}

// ============================================================================
// TWO-DECK HARBOUR CRUISE BOAT (26 m): cruiseBoat(seed)
// ============================================================================

// Lofted hull builder matching src/vehicles/boatmodels.js style with flushed foredeck and main cockpit floor.
function loftedCruiseHull(o, pal) {
  const top = new THREE.Color('#f6f1e7');
  const bot = new THREE.Color('#1b2350');
  const boot = new THREE.Color(pal.hullAccent);
  const band = new THREE.Color(pal.hullStripe);
  const deck = new THREE.Color('#c8945e');
  const fore = new THREE.Color('#efe6d2');

  const sec = HULL_T_FULL.map((t) => {
    const s = hullStation(o, t);
    const pts = [
      [0, s.yk],
      [s.w * 0.80, s.yk * 0.38],
      [s.w * 0.93, 0],
      [s.w * 0.955, 0.14],
      [s.w * 0.99, s.ys - o.bandH],
      [s.w, s.ys],
    ];
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][1] < pts[i - 1][1] + 0.01) pts[i][1] = pts[i - 1][1] + 0.01;
    }
    return { ...s, pts };
  });

  const pos = [];
  const col = [];
  const tri = (a, b, c, k) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    col.push(k.r, k.g, k.b, k.r, k.g, k.b, k.r, k.g, k.b);
  };
  const quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(b, d, c, k); };
  const segCol = [bot, bot, boot, top, band];

  for (let s = 0; s < sec.length - 1; s++) {
    const A = sec[s], B = sec[s + 1];
    for (const sx of [1, -1]) {
      for (let j = 0; j < 5; j++) {
        const a = [A.pts[j][0] * sx, A.pts[j][1], A.z];
        const b = [A.pts[j + 1][0] * sx, A.pts[j + 1][1], A.z];
        const c = [B.pts[j][0] * sx, B.pts[j][1], B.z];
        const d = [B.pts[j + 1][0] * sx, B.pts[j + 1][1], B.z];
        if (sx > 0) quad(a, b, c, d, segCol[j]);
        else quad(a, c, b, d, segCol[j]);
      }
    }
    const aft = HULL_T_FULL[s + 1] <= 0.79 + 1e-6;
    if (aft) {
      const y = 1.60, wa = A.w * 0.92, wb = B.w * 0.92;
      quad([-wa, y, A.z], [wa, y, A.z], [-wb, y, B.z], [wb, y, B.z], deck);
      // Gunwale cap & inner bulwark wall
      for (const sx of [1, -1]) {
        const capA = [A.w * sx, A.ys + 0.005, A.z], capAi = [(A.w - 0.18) * sx, A.ys + 0.005, A.z];
        const capB = [B.w * sx, B.ys + 0.005, B.z], capBi = [(B.w - 0.18) * sx, B.ys + 0.005, B.z];
        if (sx > 0) quad(capA, capAi, capB, capBi, top);
        else quad(capA, capB, capAi, capBi, top);
      }
    } else {
      quad([-A.w, A.ys, A.z], [A.w, A.ys, A.z], [-B.w, B.ys, B.z], [B.w, B.ys, B.z], fore);
    }
  }

  // Transom fan (-Z outward normal)
  {
    const S0 = sec[0];
    const c = [0, (S0.yk + S0.ys) / 2, S0.z];
    const ring = [
      ...S0.pts.map((p) => [p[0], p[1]]),
      ...S0.pts.slice().reverse().map((p) => [-p[0], p[1]]),
    ];
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i], b = ring[i + 1];
      const ym = (a[1] + b[1]) / 2;
      const k = ym < 0.02 ? bot : ym < 0.16 ? boot : top;
      tri(c, [b[0], b[1], S0.z], [a[0], a[1], S0.z], k);
    }
  }

  // Foredeck riser bulkhead where the raised foredeck meets the main deck at t = 0.79 (z = +7.54)
  {
    const sf = sec[6];
    quad([-sf.w * 0.92, 1.60, sf.z], [-sf.w, sf.ys, sf.z], [sf.w * 0.92, 1.60, sf.z], [sf.w, sf.ys, sf.z], top);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// Helper: deck safety rail with top rail, mid rail, and upright posts.
function deckRail(parts, x0, z0, x1, z1, y, h, posts, hex) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
  parts.push(box(0.06, 0.06, len, mx, y + h, mz, hex, 0, yaw));
  parts.push(box(0.04, 0.04, len, mx, y + h * 0.52, mz, hex, 0, yaw));
  for (let i = 0; i <= posts; i++) {
    const k = i / posts;
    parts.push(box(0.05, h, 0.05, x0 + (x1 - x0) * k, y + h * 0.5, z0 + (z1 - z0) * k, hex));
  }
}

// Helper: chunky low-poly slatted viewing bench (6 boxes = 72 tris).
function bench(parts, x, y, z, len, yaw, frameHex, cushionHex) {
  const g = [];
  g.push(box(len, 0.08, 0.56, 0, 0.44, 0, cushionHex));         // seat cushion
  g.push(box(len, 0.42, 0.08, 0, 0.72, -0.24, cushionHex, -0.14)); // raked backrest
  g.push(box(len + 0.04, 0.06, 0.52, 0, 0.37, 0, frameHex));    // seat frame
  g.push(box(0.08, 0.38, 0.48, -len * 0.42, 0.19, 0, frameHex)); // left leg
  g.push(box(0.08, 0.38, 0.48, len * 0.42, 0.19, 0, frameHex));  // right leg
  const m = merge(g);
  if (yaw) m.rotateY(yaw);
  m.translate(x, y, z);
  parts.push(m);
}

/**
 * Original two-deck ~26 m harbour cruise boat for Neon Coast's bay & fireworks cruises.
 * Frame: +Z forward (bow), +X port (left), y = 0 waterline.
 * Returns `{ solid, neon, deck, seats, lights, blocks, board }`.
 */
export function cruiseBoat(seed = 0) {
  const pal = paletteFor(seed);
  const o = HULL_SPECS.cruise;

  const W = '#f6f1e7';
  const CREAM = '#efe6d2';
  const NAVY = '#1b2350';
  const INK = '#22203a';
  const TEAK = '#c8945e';
  const WOOD = '#7c4e2d';
  const GLASS = '#2c5474';
  const CHROME = '#d9d6e6';
  const BUOY = '#ff5a4a';
  const DECK2 = '#dfd6c5';
  const DARK = '#1c1d30';

  const S = []; // solid geometry parts
  const N = []; // neon (emissive night) geometry parts
  const lights = []; // [x, y, z, hex, size, base] for createGlow

  // ------------------------------------------------------------------ 1. Hull & lower decks
  S.push(loftedCruiseHull(o, pal));

  // Stern transom boarding/swim platform (y = 0.70, z = -13.4..-12.6) & transition step (y = 1.15)
  S.push(
    box(5.8, 0.18, 0.96, 0, 0.61, -13.02, TEAK),
    box(5.88, 0.08, 1.00, 0, 0.50, -13.02, NAVY),
    box(2.8, 0.14, 0.75, 0, 1.08, -12.30, TEAK),
    // Aft corner fairings / quarter-fins (80s sleek styling)
    shaped(0.32, 1.2, 2.8, 3.25, 2.25, -10.8, W, (x, y, z) => [x, y, y > 0 && z < 0 ? z + 0.9 : z]),
    shaped(0.32, 1.2, 2.8, -3.25, 2.25, -10.8, W, (x, y, z) => [x, y, y > 0 && z < 0 ? z + 0.9 : z]),
  );

  // Lower deck perimeter railings (hugging actual hull beam w(z), with side boarding gangway gaps at z = -9.8..-8.2)
  deckRail(S, 3.35, -11.9, 3.35, -9.8, 1.85, 0.85, 2, CHROME);
  deckRail(S, -3.35, -11.9, -3.35, -9.8, 1.85, 0.85, 2, CHROME);
  deckRail(S, 3.42, -8.2, 3.42, 2.6, 1.95, 0.85, 6, CHROME);
  deckRail(S, -3.42, -8.2, -3.42, 2.6, 1.95, 0.85, 6, CHROME);
  deckRail(S, 3.42, 2.6, 2.52, 7.5, 2.15, 0.82, 3, CHROME);
  deckRail(S, -3.42, 2.6, -2.52, 7.5, 2.15, 0.82, 3, CHROME);
  // Stern railing flanking the transom step
  deckRail(S, 1.45, -12.1, 3.35, -12.1, 1.85, 0.85, 2, CHROME);
  deckRail(S, -3.35, -12.1, -1.45, -12.1, 1.85, 0.85, 2, CHROME);
  // Swept bow rails converging toward the pulpit along the foredeck gunwale
  deckRail(S, 2.48, 7.5, 0.45, 12.2, 2.45, 0.76, 4, CHROME);
  deckRail(S, -2.48, 7.5, -0.45, 12.2, 2.45, 0.76, 4, CHROME);
  // Bow anchor winch & recessed foredeck transition step (fits cleanly inside w = 2.60 at z = 7.6)
  S.push(
    box(0.55, 0.34, 0.55, 0, 2.75, 11.4, INK),
    cyl(0.16, 0.16, 0.24, 8, 0, 2.98, 11.4, CHROME),
    box(4.7, 0.36, 0.78, 0, 1.80, 7.45, TEAK),
  );
  // Side boarding gangway threshold plates (port & starboard at z = -9.0)
  for (const sx of [-1, 1]) {
    S.push(
      box(0.24, 0.08, 1.6, sx * 3.42, 1.88, -9.0, pal.hullStripe),
      box(0.10, 0.92, 0.10, sx * 3.38, 2.32, -9.8, W),
      box(0.10, 0.92, 0.10, sx * 3.38, 2.32, -8.2, W),
    );
  }
  // Life-rings mounted along lower saloon sides (boxy low-poly rings to keep tri count lean)
  for (const sx of [-1, 1]) {
    for (const z of [-6.0, 2.0]) {
      S.push(
        box(0.08, 0.62, 0.62, sx * 3.04, 2.25, z, BUOY),
        box(0.10, 0.30, 0.30, sx * 3.04, 2.25, z, W),
      );
    }
  }

  // ------------------------------------------------------------------ 2. Covered lower saloon (y = 1.60..4.55)
  // Saloon lower dado walls & panoramic glass bays (x = ±2.96, z = -7.4..+5.4)
  for (const sx of [-1, 1]) {
    S.push(
      box(0.14, 0.92, 12.8, sx * 2.95, 2.06, -1.0, W),          // lower wall
      box(0.10, 1.38, 12.4, sx * 2.95, 3.21, -1.0, GLASS),      // panoramic window band
      box(0.16, 0.56, 12.8, sx * 2.95, 4.18, -1.0, W),          // upper fascia
    );
    // Window mullions dividing saloon into 5 clean panoramic bays
    for (const z of [-7.3, -4.7, -2.1, 0.5, 3.1, 5.35]) {
      S.push(box(0.16, 1.44, 0.16, sx * 2.97, 3.21, z, W));
    }
  }
  // Forward raked wheelhouse / saloon bow bulkhead (z = +5.4..+7.2)
  S.push(
    box(5.96, 0.96, 0.16, 0, 2.08, 5.4, W),
    box(5.90, 1.38, 0.12, 0, 3.22, 5.75, GLASS, -0.32),
    box(6.04, 0.54, 0.30, 0, 4.18, 5.95, W),
    // Wheelhouse console & helm inside forward saloon
    box(2.2, 0.92, 0.72, 0, 2.06, 4.85, NAVY),
    box(2.1, 0.08, 0.55, 0, 2.55, 4.80, INK, -0.35),
    cyl(0.24, 0.24, 0.06, 8, -0.45, 2.75, 4.45, CHROME, PI / 2 - 0.5),
  );
  // Aft saloon bulkhead with wide open doorway (x = -1.35..+1.35, clear height 2.30 m)
  for (const sx of [-1, 1]) {
    S.push(
      box(1.62, 0.92, 0.14, sx * 2.16, 2.06, -7.4, W),
      box(1.56, 1.38, 0.10, sx * 2.16, 3.21, -7.4, GLASS),
      box(1.64, 0.56, 0.16, sx * 2.16, 4.18, -7.4, W),
    );
  }
  S.push(box(2.74, 0.62, 0.18, 0, 4.16, -7.4, W)); // doorway header lintel (clear to y = 3.85 -> 2.25 m tall!)

  // Lower saloon interior: refreshment bar (port-forward), barstools, booth banquettes & tables
  S.push(
    box(0.76, 1.05, 3.4, 2.12, 2.12, 2.2, WOOD),
    box(0.88, 0.08, 3.55, 2.08, 2.68, 2.2, CREAM),
    box(0.42, 0.62, 2.9, 2.62, 3.22, 2.2, '#4a3122'), // back-bar bottle shelf
  );
  for (const z of [1.1, 2.2, 3.3]) {
    S.push(
      cyl(0.20, 0.20, 0.07, 8, 1.32, 2.34, z, pal.bench),
      cyl(0.05, 0.05, 0.72, 6, 1.32, 1.96, z, CHROME),
    );
  }
  // Four interior saloon booths (2 port, 2 starboard) with low cocktail tables
  for (const sx of [-1, 1]) {
    for (const z of [-4.2, -1.2]) {
      S.push(
        box(0.72, 0.44, 1.9, sx * 2.42, 1.82, z, pal.bench),
        box(0.14, 0.54, 1.9, sx * 2.74, 2.26, z, pal.bench),
        box(0.70, 0.06, 1.15, sx * 1.48, 2.30, z, TEAK),
        box(0.10, 0.68, 0.10, sx * 1.48, 1.94, z, CHROME),
      );
    }
  }
  // Aft covered veranda ceiling overhang (covers aft lounge & shelters stair top; z = -9.5..+6.5)
  S.push(
    box(6.80, 0.22, 16.0, 0, 4.44, -1.50, W),             // upper deck structural slab (top y = 4.55)
    box(6.86, 0.10, 16.1, 0, 4.34, -1.50, pal.hullStripe), // coloured upper-deck fascia band
    box(6.40, 0.03, 15.5, 0, 4.555, -1.50, DECK2),         // open upper deck flooring
    // Accent dance-floor centre carpet strip on upper deck
    box(2.70, 0.02, 7.0, 0, 4.57, -1.0, NAVY),
    box(2.40, 0.022, 6.7, 0, 4.575, -1.0, pal.hullAccent),
    box(2.16, 0.024, 6.45, 0, 4.578, -1.0, DARK),
  );
  // Aft veranda structural support pillars
  for (const sx of [-1, 1]) {
    S.push(cyl(0.09, 0.09, 2.8, 6, sx * 3.10, 3.0, -9.2, CHROME));
  }

  // ------------------------------------------------------------------ 3. Exterior Aft Staircase (y = 1.60 -> 4.55)
  // Starboard aft stair: x ∈ [-2.85, -1.55], z = -11.35 (y=1.60) climbing forward to z = -7.2 (y=4.55)
  const stairSteps = 11;
  for (let i = 0; i < stairSteps; i++) {
    const k = (i + 0.5) / stairSteps;
    const sy = 1.60 + k * 2.95;
    const sz = -11.35 + k * 4.15;
    S.push(box(1.26, 0.07, 0.36, -2.20, sy - 0.035, sz, TEAK));
  }
  // Twin sloped stair stringers & handrails
  for (const sx of [-2.82, -1.58]) {
    S.push(
      barBetween(sx, 1.56, -11.35, sx, 4.48, -7.2, 0.08, 0.16, W),
      barBetween(sx, 2.48, -11.35, sx, 5.42, -7.2, 0.055, 0.055, CHROME),
      box(0.05, 0.92, 0.05, sx, 2.02, -11.35, CHROME),
      box(0.05, 0.92, 0.05, sx, 3.48, -9.28, CHROME),
      box(0.05, 0.92, 0.05, sx, 4.98, -7.2, CHROME),
    );
  }

  // ------------------------------------------------------------------ 4. Open Upper Deck (y = 4.55): rails, benches, DJ booth
  // Perimeter safety rails (h = 0.95 -> top at y = 5.50), open at top of starboard stair (x=-2.85..-1.55, z=-7.2)
  deckRail(S, 3.30, -9.4, 3.30, 6.40, 4.55, 0.95, 9, CHROME);     // port rail
  deckRail(S, -3.30, -7.2, -3.30, 6.40, 4.55, 0.95, 8, CHROME);   // starboard rail forward of stair
  deckRail(S, -3.30, 6.40, 3.30, 6.40, 4.55, 0.95, 5, CHROME);    // forward rail
  deckRail(S, -1.52, -9.4, 3.30, -9.4, 4.55, 0.95, 4, CHROME);    // aft rail (port & centre)
  deckRail(S, -1.52, -9.4, -1.52, -7.2, 4.55, 0.95, 2, CHROME);   // stairwell inner guard rail

  // Upper deck viewing benches: 3 port, 3 starboard, 1 aft lounge, 2 bow overlook
  for (const z of [-4.2, -1.0, 2.0]) {
    bench(S, 2.78, 4.55, z, 2.3, -PI / 2, W, pal.bench);  // port side, facing inboard across deck
    bench(S, -2.78, 4.55, z, 2.3, PI / 2, W, pal.bench);  // starboard side, facing inboard across deck
  }
  bench(S, 0.85, 4.55, -8.82, 3.4, 0, W, pal.bench);       // wide aft bench facing forward
  bench(S, 1.75, 4.55, 5.45, 2.0, PI, W, pal.bench);       // forward port overlook bench
  bench(S, -1.75, 4.55, 5.45, 2.0, PI, W, pal.bench);      // forward starboard overlook bench

  // Small DJ Booth on upper deck (centred at z = +3.7, facing aft toward the dance floor & benches)
  S.push(
    // Low stage platform (y = 4.55..4.75)
    box(3.8, 0.20, 1.85, 0, 4.65, 3.85, DARK),
    // Angled DJ console booth facing -Z
    box(2.35, 1.05, 0.82, 0, 5.27, 3.50, NAVY),
    box(2.44, 0.08, 0.92, 0, 5.82, 3.50, CREAM),
    // Twin turntables & central mixer on the DJ deck
    box(0.56, 0.09, 0.44, -0.68, 5.90, 3.54, DARK),
    cyl(0.18, 0.18, 0.04, 10, -0.68, 5.96, 3.54, CHROME),
    box(0.56, 0.09, 0.44, 0.68, 5.90, 3.54, DARK),
    cyl(0.18, 0.18, 0.04, 10, 0.68, 5.96, 3.54, CHROME),
    box(0.52, 0.10, 0.46, 0, 5.91, 3.54, INK),
    // Microphone goose-neck & twin 80s PA speaker stacks flanking the booth
    box(0.04, 0.45, 0.04, 0.28, 6.08, 3.34, CHROME, 0.25),
    box(0.56, 1.42, 0.52, -1.56, 5.46, 3.68, DARK),
    box(0.56, 1.42, 0.52, 1.56, 5.46, 3.68, DARK),
    // Slim retro chrome arch framing the DJ booth
    box(0.08, 2.35, 0.08, -1.82, 5.92, 3.85, CHROME),
    box(0.08, 2.35, 0.08, 1.82, 5.92, 3.85, CHROME),
    box(3.74, 0.14, 0.48, 0, 7.12, 3.85, W),
    box(3.78, 0.07, 0.50, 0, 7.05, 3.85, pal.hullStripe),
  );

  // ------------------------------------------------------------------ 5. Two Masts, Funnel & Festoon Cables
  // Fore mast (z = +5.9, y = 4.55..10.65) with yardarm crossbar & radar radome
  S.push(
    cyl(0.08, 0.15, 6.1, 8, 0, 7.60, 5.90, W),
    box(4.8, 0.09, 0.09, 0, 8.65, 5.90, CHROME),          // fore yardarm
    box(0.65, 0.10, 0.65, 0, 9.25, 5.90, W),              // radar pedestal
    cyl(0.42, 0.42, 0.26, 10, 0, 9.42, 5.90, CREAM),      // radar radome
    // Aft mast (z = -8.6, y = 4.55..10.05) with yardarm crossbar & twin decorative exhaust stacks
    cyl(0.08, 0.14, 5.5, 8, 0, 7.30, -8.60, W),
    box(4.8, 0.09, 0.09, 0, 8.25, -8.60, CHROME),         // aft yardarm
    box(0.04, 0.55, 0.95, 0, 9.55, -9.08, pal.hullStripe), // stern pennant flag
  );
  // Twin stubby cruise-ship funnel stacks flanking the aft mast base
  for (const sx of [-1, 1]) {
    S.push(
      cyl(0.24, 0.30, 1.35, 8, sx * 0.95, 5.22, -8.65, pal.hullStripe),
      cyl(0.25, 0.25, 0.24, 8, sx * 0.95, 5.88, -8.65, INK),
    );
  }

  // Dark catenary festoon rigging cables (solid, visible by day as well as night)
  festoonCable(S, 0, 10.25, 5.9, 0, 9.65, -8.6, 1.50, 6, INK, 0.035);
  festoonCable(S, 2.35, 8.62, 5.9, 2.35, 8.22, -8.6, 1.40, 6, INK, 0.03);
  festoonCable(S, -2.35, 8.62, 5.9, -2.35, 8.22, -8.6, 1.40, 6, INK, 0.03);
  festoonCable(S, 0, 10.25, 5.9, 0, 3.15, 12.2, 0.45, 3, INK, 0.03);
  festoonCable(S, 0, 9.65, -8.6, 0, 2.75, -12.1, 0.35, 3, INK, 0.03);

  // ------------------------------------------------------------------ 6. Emissive Night Geometry (`neon`, ≤ 1,200 tris)
  // Sheer-line neon strip (100 tris)
  N.push(sheerStrip(o, pal.primary, { band: 0.16, drop: 0.06, out: 0.048 }));

  // Underwater hull glow: waterline cove ribbon (76 tris) + transom & swim-platform under-glow + submerged pods
  N.push(
    waterlineStrip(o, pal.under, { yBot: 0.03, yTop: 0.16, out: 0.055 }),
    box(5.88, 0.10, 0.08, 0, 0.56, -13.52, pal.under),
    box(0.08, 0.10, 1.00, 2.96, 0.56, -13.02, pal.under),
    box(0.08, 0.10, 1.00, -2.96, 0.56, -13.02, pal.under),
    box(1.1, 0.14, 0.16, -1.7, -0.22, -13.05, pal.under),
    box(1.1, 0.14, 0.16, 1.7, -0.22, -13.05, pal.under),
  );

  // Covered lower saloon warm glowing panoramic window panes (port, starboard, raked bow, aft glass)
  for (const sx of [-1, 1]) {
    for (const z of [-6.0, -3.4, -0.8, 1.8, 4.2]) {
      N.push(box(0.04, 1.12, 2.15, sx * 3.04, 3.21, z, pal.cabin));
    }
    N.push(box(1.42, 1.12, 0.04, sx * 2.16, 3.21, -7.48, pal.cabin));
  }
  N.push(box(5.55, 1.10, 0.04, 0, 3.22, 5.83, pal.cabin, -0.32));

  // Upper deck perimeter neon edge strip (at y = 4.35 fascia)
  N.push(
    box(0.07, 0.09, 16.1, 3.46, 4.35, -1.50, pal.accent),
    box(0.07, 0.09, 16.1, -3.46, 4.35, -1.50, pal.accent),
    box(6.92, 0.09, 0.07, 0, 4.35, 6.56, pal.accent),
    box(6.92, 0.09, 0.07, 0, 4.35, -9.56, pal.accent),
  );

  // Staircase step accent strips (every second tread for clean rhythm & low tri count)
  for (let i = 1; i < stairSteps; i += 2) {
    const k = (i + 0.5) / stairSteps;
    N.push(box(1.18, 0.04, 0.05, -2.20, 1.60 + k * 2.95 - 0.04, -11.35 + k * 4.15 - 0.18, pal.warm));
  }

  // Upper deck DJ booth neon graphics: glowing front fascia bars, EQ columns, speaker glow rings & canopy bar
  N.push(
    box(2.26, 0.08, 0.05, 0, 5.72, 3.06, pal.accent),
    box(2.26, 0.08, 0.05, 0, 4.86, 3.06, pal.primary),
    // 5 retro equalizer glow bars across DJ front panel
    box(0.22, 0.36, 0.05, -0.80, 5.10, 3.06, pal.primary),
    box(0.22, 0.58, 0.05, -0.40, 5.21, 3.06, pal.accent),
    box(0.22, 0.68, 0.05, 0.00, 5.26, 3.06, pal.warm),
    box(0.22, 0.52, 0.05, 0.40, 5.18, 3.06, pal.accent),
    box(0.22, 0.32, 0.05, 0.80, 5.08, 3.06, pal.primary),
    // Twin speaker stack glowing trim rings & DJ arch marquee neon bar
    box(0.42, 0.42, 0.04, -1.56, 5.68, 3.40, pal.primary),
    box(0.42, 0.42, 0.04, 1.56, 5.68, 3.40, pal.primary),
    box(3.70, 0.09, 0.06, 0, 7.06, 3.58, pal.primary),
    // Dance floor glowing perimeter strips
    box(0.06, 0.03, 6.6, 1.24, 4.59, -1.0, pal.accent),
    box(0.06, 0.03, 6.6, -1.24, 4.59, -1.0, pal.accent),
  );

  // Festoon bulbs between the two masts (centre + port + starboard + bow stay + stern stay = 43 bulbs × 8 tris = 344 tris)
  festoonBulbs(N, 0, 10.25, 5.9, 0, 9.65, -8.6, 1.50, 13, pal.festoon, 0.135, 0);
  festoonBulbs(N, 2.35, 8.62, 5.9, 2.35, 8.22, -8.6, 1.40, 11, pal.festoon, 0.125, 1);
  festoonBulbs(N, -2.35, 8.62, 5.9, -2.35, 8.22, -8.6, 1.40, 11, pal.festoon, 0.125, 2);
  festoonBulbs(N, 0, 10.25, 5.9, 0, 3.15, 12.2, 0.45, 4, pal.festoon, 0.12, 0);
  festoonBulbs(N, 0, 9.65, -8.6, 0, 2.75, -12.1, 0.35, 4, pal.festoon, 0.12, 3);

  // Masthead beacons & navigation lamps
  N.push(
    bulb(0, 10.74, 5.9, 0.16, pal.warm),
    bulb(0, 10.14, -8.6, 0.15, pal.warm),
    bulb(3.38, 5.56, 6.2, 0.14, '#ff2a3a'),   // port red
    bulb(-3.38, 5.56, 6.2, 0.14, '#3aff7a'),  // starboard green
    bulb(0, 5.56, -9.45, 0.14, pal.warm),     // stern white
  );

  // ------------------------------------------------------------------ 7. Walkable Deck, Blocks, Seats & Glow Halos
  // Exact boats.js heightAt() contract: non-overlapping stair transition so players climb cleanly.
  const deck = [
    // Lower aft veranda (split around stair foot so z = -11.35..-7.2 belongs solely to the stair ramp)
    { x0: -1.55, x1: 3.25, z0: -12.0, z1: -7.4, y: 1.60 },
    { x0: -3.25, x1: -1.55, z0: -12.0, z1: -11.2, y: 1.60 },
    // Lower covered saloon interior & side promenade walkways
    { x0: -2.85, x1: 2.85, z0: -7.45, z1: 4.35, y: 1.60 },
    { x0: 3.05, x1: 3.38, z0: -7.45, z1: 5.5, y: 1.60 },
    { x0: -3.38, x1: -3.05, z0: -7.45, z1: 5.5, y: 1.60 },
    // Forward terrace step & bow overlook (inside tapered hull width)
    { x0: -2.35, x1: 2.35, z0: 7.05, z1: 7.85, y: 1.98 },
    { x0: -1.65, x1: 1.65, z0: 7.80, z1: 10.6, y: 2.38 },
    // Stern boarding steps & swim platform
    { x0: -1.35, x1: 1.35, z0: -12.68, z1: -11.95, y: 1.15 },
    { x0: -2.8, x1: 2.8, z0: -13.45, z1: -12.62, y: 0.70 },
    // Starboard exterior staircase ramp up to the open upper deck
    { x0: -2.85, x1: -1.55, z0: -11.35, z1: -7.2, y: 1.60, y1: 4.55 },
    // Open upper deck (main floor + aft port/centre lounge beside stairwell)
    { x0: -3.20, x1: 3.20, z0: -7.3, z1: 6.25, y: 4.55 },
    { x0: -1.50, x1: 3.20, z0: -9.3, z1: -7.2, y: 4.55 },
  ];

  const blocks = [
    // Lower saloon aft walls flanking the open doorway
    { x0: -3.0, x1: -1.35, z0: -7.52, z1: -7.28, y0: 1.5, y1: 4.2 },
    { x0: 1.35, x1: 3.0, z0: -7.52, z1: -7.28, y0: 1.5, y1: 4.2 },
    // Lower saloon bar counter & booths
    { x0: 1.65, x1: 2.90, z0: 0.4, z1: 4.0, y0: 1.5, y1: 2.9 },
    { x0: 1.15, x1: 2.85, z0: -5.2, z1: -0.2, y0: 1.5, y1: 2.5 },
    { x0: -2.85, x1: -1.15, z0: -5.2, z1: -0.2, y0: 1.5, y1: 2.5 },
    // Upper deck DJ booth stage & speaker stacks
    { x0: -1.9, x1: 1.9, z0: 2.95, z1: 4.75, y0: 4.4, y1: 7.2 },
    // Upper deck benches
    { x0: 2.42, x1: 3.22, z0: -5.5, z1: 3.3, y0: 4.4, y1: 5.4 },
    { x0: -3.22, x1: -2.42, z0: -5.5, z1: 3.3, y0: 4.4, y1: 5.4 },
    { x0: -0.9, x1: 2.6, z0: -9.2, z1: -8.45, y0: 4.4, y1: 5.4 },
  ];

  // Seats matching boats.js `seats` schema (`view: true` enables skip-time-to-sunset/night on board).
  const seats = [
    // Open upper deck viewing benches (fy = 4.55)
    { x: 2.72,  z: -4.2, y: 0.44, yaw: -PI / 2, kind: 'stool', view: true, fy: 4.55 },
    { x: 2.72,  z: -1.0, y: 0.44, yaw: -PI / 2, kind: 'stool', view: true, fy: 4.55 },
    { x: 2.72,  z:  2.0, y: 0.44, yaw: -PI / 2, kind: 'stool', view: true, fy: 4.55 },
    { x: -2.72, z: -4.2, y: 0.44, yaw:  PI / 2, kind: 'stool', view: true, fy: 4.55 },
    { x: -2.72, z: -1.0, y: 0.44, yaw:  PI / 2, kind: 'stool', view: true, fy: 4.55 },
    { x: -2.72, z:  2.0, y: 0.44, yaw:  PI / 2, kind: 'stool', view: true, fy: 4.55 },
    { x: 0.85,  z: -8.75, y: 0.44, yaw: 0,      kind: 'stool', view: true, fy: 4.55 },
    { x: 1.75,  z:  5.4, y: 0.44, yaw: PI,      kind: 'stool', view: true, fy: 4.55 },
    { x: -1.75, z:  5.4, y: 0.44, yaw: PI,      kind: 'stool', view: true, fy: 4.55 },
    // Covered lower saloon window booths (fy = 1.60)
    { x: 2.25,  z: -4.2, y: 0.44, yaw: -PI / 2, kind: 'stool', view: true, fy: 1.60 },
    { x: 2.25,  z: -1.2, y: 0.44, yaw: -PI / 2, kind: 'stool', view: true, fy: 1.60 },
    { x: -2.25, z: -4.2, y: 0.44, yaw:  PI / 2, kind: 'stool', view: true, fy: 1.60 },
    { x: -2.25, z: -1.2, y: 0.44, yaw:  PI / 2, kind: 'stool', view: true, fy: 1.60 },
  ];

  // Glow halo descriptors `[x, y, z, hex, size, base]` for createGlow (all night-only, base = 0).
  lights.push(
    // Navigation lights & mastheads
    [3.38, 5.56, 6.2, '#ff2a3a', 3.4, 0],
    [-3.38, 5.56, 6.2, '#3aff7a', 3.4, 0],
    [0, 10.74, 5.9, pal.warm, 4.2, 0],
    [0, 10.14, -8.6, pal.warm, 3.8, 0],
    // Festoon string warm/neon pools overhead
    [0, 8.75, 1.8, pal.festoon[0], 6.5, 0],
    [0, 8.40, -1.3, pal.festoon[1], 7.0, 0],
    [0, 8.60, -4.6, pal.festoon[2], 6.5, 0],
    // DJ booth focal glow
    [0, 5.65, 2.95, pal.primary, 7.5, 0],
    // Lower saloon interior warm pools (port & starboard)
    [3.2, 3.2, -1.0, pal.cabin, 6.0, 0],
    [-3.2, 3.2, -1.0, pal.cabin, 6.0, 0],
    // Waterline / under-hull neon glow pools
    [3.8, 0.25, -2.0, pal.under, 7.5, 0],
    [-3.8, 0.25, -2.0, pal.under, 7.5, 0],
    [0, 0.35, -13.5, pal.under, 8.0, 0],
  );

  return {
    solid: merge(S),
    neon: merge(N),
    deck,
    seats,
    lights,
    blocks,
    board: { x: 2.2, z: -9.0 },
  };
}
