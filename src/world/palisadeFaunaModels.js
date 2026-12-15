/**
 * Palisade Heights — Procedural Low-Poly Wildlife Models (P2)
 *
 * Original coastal headland wildlife designed to plug directly into the
 * `src/world/sawgrassModels.js` + `src/actors/parkfauna.js` instanced-rig pattern:
 * - Units in metres; y = 0 is ground/perch surface; +Z is forward; centred on x = 0.
 * - `#ffffff` is NEVER used (reserved for repaintable vehicles); off-whites `#f2efe8` etc. are used instead.
 * - Every moving part has its pivot at local [0, 0, 0] with matching `*At` attachment offsets.
 * - Optional `seed` parameter (default 0) gives deterministic plumage/scale/shell colour variety.
 * - `palisadeRigs(seed)` / `rigged(parts)` produce merged BufferGeometries with the exact
 *   attributes `parkfauna.js` reads (`position`, `normal`, `color`, `aPart`, `aPivot`) and the
 *   exact `PART` tags its vertex shader animates with per-instance `aAct (x, y, z, w)`.
 *
 * Export           | Size (W × H × D m) | Tris      | Budget  | parkfauna.js aAct channels
 * -----------------|--------------------|-----------|---------|----------------------------------------------
 * osprey           | 1.65 × 0.61 × 0.73 | 540–552   | ≤ 1,200 | x head pitch, y legs tuck, z flap, w fold
 * ospreyNest       | 1.38 × 0.41 × 1.39 | 384       | ≤ 1,200 | static mast-top stick nest (BODY)
 * falcon           | 1.03 × 0.42 × 0.52 | 480       | ≤ 1,200 | x head pitch, y legs tuck, z flap, w fold/stoop
 * iguana           | 0.44 × 0.29 × 1.47 | 636       | ≤ 1,200 | x tail yaw, y head nod, z walk phase, w stride
 * tortoise         | 0.27 × 0.20 × 0.43 | 476       | ≤ 1,200 | x head pitch, z walk phase, w stride
 * tortoiseTucked   | 0.25 × 0.15 × 0.34 | 308       | ≤ 1,200 | static tucked-in-shell pose (BODY)
 * monarch          | 0.11 × 0.01 × 0.06 | 252       | ≪ 1,200 | z wing flap (-0.35..1.25; 1.32 perched), w = 0
 * swallow          | 0.32 × 0.10 × 0.20 | 216       | ≪ 1,200 | z wing flap, w fold (0 flying, 0.15 glide, 1 perched)
 */

import * as THREE from 'three';
import { box, cyl, merge, rng, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// Exact part tag table matching src/actors/parkfauna.js (vertex shader switch).
export const PART = {
  BODY: 0,
  TAIL: 1,   // rY(q, aAct.x) — lateral tail sweep
  JAW: 2,    // rX(q, aAct.y) — pitch on aAct.y (used for iguana head nod independent of tail)
  WING_L: 3, // fold (aAct.w) + flap (aAct.z)
  WING_R: 4, // fold (aAct.w) + flap (aAct.z)
  LEGS: 5,   // rX(q, aAct.y) — legs tuck back in flight / thrust forward in dive
  NECK: 6,   // rX(q, aAct.x) — head / neck pitch
  LFL: 7,    // rX(q, sin(aAct.z + 0) * aAct.w)
  LFR: 8,    // rX(q, sin(aAct.z + PI) * aAct.w)
  LBL: 9,    // rX(q, sin(aAct.z + PI) * aAct.w)
  LBR: 10,   // rX(q, sin(aAct.z + 0) * aAct.w)
  TAILP: 11, // rX(q, aAct.x)
  CLAW: 12,  // rZ(q, aAct.x)
  HAT: 13,   // q * aAct.w
};

export const SPECIES = ['osprey', 'falcon', 'iguana', 'tortoise', 'monarch', 'swallow'];

// Deterministic HSL shift helper; keeps lightness in [0.05, 0.94] so `#ffffff` is never emitted.
const _c = new THREE.Color();
const _hsl = { h: 0, s: 0, l: 0 };
function shade(hex, dl = 0, ds = 0, dh = 0) {
  _c.set(hex);
  _c.getHSL(_hsl);
  _c.setHSL(
    ((_hsl.h + dh) % 1 + 1) % 1,
    Math.max(0, Math.min(1, _hsl.s + ds)),
    Math.max(0.05, Math.min(0.94, _hsl.l + dl))
  );
  return '#' + _c.getHexString();
}

// Seeded PRNG scoped per species so part builders with the same seed always share identical colours.
function seeded(seed, salt) {
  const s = ((seed >>> 0) * 2654435761 ^ salt) >>> 0;
  return rng(s);
}

// Sheared square-section beam connecting (ax, ay, az) -> (bx, by, bz) with by > ay (12 tris, positive Jacobian).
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

// Assemble part geometries into one parkfauna.js-compatible BufferGeometry with aPart & aPivot.
export function rigged(parts) {
  const geos = [];
  for (const [src, part, at] of parts) {
    const g = src.index ? src.toNonIndexed() : src;
    if (g !== src) src.dispose();
    const n = g.attributes.position.count;
    if (at) g.translate(at[0], at[1], at[2]);
    g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1));
    const pv = new Float32Array(n * 3);
    if (at) {
      for (let i = 0; i < n; i++) {
        pv[i * 3] = at[0];
        pv[i * 3 + 1] = at[1];
        pv[i * 3 + 2] = at[2];
      }
    }
    g.setAttribute('aPivot', new THREE.BufferAttribute(pv, 3));
    geos.push(g);
  }
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color', 'aPart', 'aPivot']) {
    const size = geos[0].attributes[k].itemSize;
    const total = geos.reduce((s, g) => s + g.attributes[k].count, 0);
    const arr = new Float32Array(total * size);
    let o = 0;
    for (const g of geos) {
      arr.set(g.attributes[k].array, o);
      o += g.attributes[k].array.length;
    }
    out.setAttribute(k, new THREE.BufferAttribute(arr, size));
  }
  for (const g of geos) g.dispose();
  return out;
}

// ============================================================================
// 1. OSPREY (wingspan ~1.64 m, nests on radio mast, dives for fish in cove)
// ============================================================================

function ospreyPalette(seed = 0) {
  const R = seeded(seed, 0x1059e1);
  const v = seed === 0 ? 0 : (R() - 0.5);
  const w = seed === 0 ? 0 : (R() - 0.5);
  return {
    MANTLE: shade('#3c2b20', v * 0.08, w * 0.08, v * 0.02),
    DARK: shade('#251a13', v * 0.05, 0, 0),
    WHITE: shade('#f2efe8', w * 0.03, 0, 0),
    UNDER: shade('#e8e2d5', w * 0.03, 0, 0),
    NECKLACE: shade('#5c4332', v * 0.08, 0, 0),
    STRIPE: '#211711',
    BEAK: '#20262e',
    CERE: '#64748b',
    EYE: '#f5c43d',
    PUPIL: '#111827',
    LEG: '#94a3b8',
    TALON: '#1f242b',
    TAIL_BAND: '#c9c1b2',
    hasNecklace: seed === 0 ? true : R() > 0.35,
  };
}

function ospreyWing(side, seed = 0) {
  const P = ospreyPalette(seed);
  const sx = side; // -1 left, +1 right
  // Leading edge sits near z = +0.02 and chord trails behind (-Z) so parkfauna.js
  // fold (rY by side * 1.42) sweeps the entire wing sleekly back along the flanks.
  const parts = [
    // Inner gull-crooked arm rising slightly toward carpal bend
    shaped(0.34, 0.046, 0.22, sx * 0.17, 0.018, -0.08, P.MANTLE, (x, y, z) => [
      x,
      y + (sx * x > 0 ? 0.032 : 0),
      z * (sx * x > 0 ? 0.88 : 1) + (sx * x > 0 ? 0.02 : 0),
    ]),
    // Pale underwing lining & iconic dark carpal wrist spot
    shaped(0.3, 0.018, 0.18, sx * 0.16, -0.008, -0.075, P.UNDER, (x, y, z) => [
      x,
      y + (sx * x > 0 ? 0.028 : 0),
      z * (sx * x > 0 ? 0.85 : 1) + (sx * x > 0 ? 0.018 : 0),
    ]),
    box(0.082, 0.022, 0.068, sx * 0.31, 0.022, -0.015, P.DARK),
    // Outer hand sweeping back and slightly downward from the wrist bend
    shaped(0.28, 0.04, 0.18, sx * 0.46, 0.028, -0.105, P.DARK, (x, y, z) => [
      x,
      y + (sx * x > 0 ? -0.03 : 0.018),
      z * (sx * x > 0 ? 0.62 : 1) + (sx * x > 0 ? -0.055 : 0.025),
    ]),
    // 3 bold splayed primary feather tips ("fingers")
    box(0.15, 0.02, 0.04, sx * 0.625, 0.004, -0.115, P.DARK, 0, sx * 0.18, sx * -0.06),
    box(0.14, 0.02, 0.038, sx * 0.62, 0.002, -0.165, P.DARK, 0, sx * 0.32, sx * -0.08),
    box(0.11, 0.018, 0.034, sx * 0.58, 0.0, -0.205, P.MANTLE, 0, sx * 0.45, sx * -0.08),
  ];
  return merge(parts);
}

export const osprey = {
  body: (seed = 0) => {
    const P = ospreyPalette(seed);
    const parts = [
      // Broad white chest and belly
      shaped(0.24, 0.2, 0.38, 0, 0.33, 0.02, P.WHITE, (x, y, z) => [
        x * (z < 0 ? 0.68 : 0.94),
        y * (z < 0 ? 0.78 : 1),
        z,
      ]),
      // Dark espresso dorsal mantle & shoulder fairings
      shaped(0.25, 0.12, 0.38, 0, 0.39, 0.0, P.MANTLE, (x, y, z) => [
        x * (z < 0 ? 0.64 : 0.96),
        y,
        z,
      ]),
      box(0.08, 0.09, 0.16, -0.11, 0.37, 0.03, P.MANTLE),
      box(0.08, 0.09, 0.16, 0.11, 0.37, 0.03, P.MANTLE),
      // Optional speckled brown breast band ("necklace"), placed clearly proud of chest front (z = 0.21)
      ...(P.hasNecklace ? [box(0.205, 0.042, 0.024, 0, 0.35, 0.208, P.NECKLACE)] : []),
      // Tail fan: dark brown rectrices with pale inner band
      shaped(0.17, 0.04, 0.24, 0, 0.34, -0.27, P.DARK, (x, y, z) => [
        x * (z < 0 ? 1.22 : 0.72),
        y + (z < 0 ? -0.03 : 0),
        z,
      ]),
      box(0.18, 0.018, 0.045, 0, 0.34, -0.31, P.TAIL_BAND, 0.12, 0, 0),
      // Feathered white thigh breeches above leg pivot
      box(0.065, 0.085, 0.08, -0.065, 0.24, -0.01, P.WHITE),
      box(0.065, 0.085, 0.08, 0.065, 0.24, -0.01, P.WHITE),
    ];
    return merge(parts);
  },

  // Pivot at neck base [0, 0, 0]
  head: (seed = 0) => {
    const P = ospreyPalette(seed);
    return merge([
      // White neck & rounded head
      box(0.11, 0.11, 0.1, 0, 0.04, 0.01, P.WHITE, 0.14, 0, 0),
      shaped(0.12, 0.11, 0.13, 0, 0.105, 0.045, P.WHITE, (x, y, z) => [
        x * (z > 0 ? 0.8 : 1),
        y * (z > 0 ? 0.88 : 1),
        z,
      ]),
      // Shaggy raised osprey crown crest
      box(0.07, 0.035, 0.11, 0, 0.165, 0.025, P.WHITE, -0.2, 0, 0),
      box(0.05, 0.022, 0.08, 0, 0.175, 0.01, P.MANTLE, -0.22, 0, 0),
      // Iconic dark bandit eye-stripe sweeping back across each cheek
      box(0.02, 0.042, 0.125, -0.058, 0.102, 0.032, P.STRIPE, -0.12, 0, 0),
      box(0.02, 0.042, 0.125, 0.058, 0.102, 0.032, P.STRIPE, -0.12, 0, 0),
      // Bright amber eyes & pupils
      box(0.024, 0.028, 0.028, -0.062, 0.112, 0.068, P.EYE),
      box(0.024, 0.028, 0.028, 0.062, 0.112, 0.068, P.EYE),
      box(0.012, 0.016, 0.016, -0.07, 0.112, 0.072, P.PUPIL),
      box(0.012, 0.016, 0.016, 0.07, 0.112, 0.072, P.PUPIL),
      // Blue-grey cere + hooked raptor beak
      box(0.044, 0.034, 0.032, 0, 0.102, 0.115, P.CERE),
      shaped(0.038, 0.042, 0.068, 0, 0.095, 0.15, P.BEAK, (x, y, z) => [
        x * (z > 0 ? 0.35 : 1),
        y + (z > 0 ? -0.024 : 0),
        z,
      ]),
      shaped(0.022, 0.036, 0.028, 0, 0.066, 0.18, P.BEAK, (x, y, z) => [
        x * (y < 0 ? 0.3 : 1),
        y,
        z * (y < 0 ? 0.45 : 1),
      ]),
    ]);
  },

  wingLeft: (seed = 0) => ospreyWing(-1, seed),
  wingRight: (seed = 0) => ospreyWing(1, seed),

  // Pivot at hips [0, 0, 0]; talons rest at y = -0.24 -> world y = 0
  legs: (seed = 0) => {
    const P = ospreyPalette(seed);
    const parts = [];
    for (const sx of [-0.065, 0.065]) {
      parts.push(box(0.03, 0.21, 0.03, sx, -0.11, 0.01, P.LEG, -0.08, 0, 0));
      // Three forward gripping toes + rear hallux + curved dark talons
      parts.push(box(0.065, 0.022, 0.09, sx, -0.228, 0.04, P.LEG));
      parts.push(box(0.024, 0.022, 0.055, sx, -0.228, -0.02, P.LEG));
      parts.push(box(0.062, 0.024, 0.026, sx, -0.228, 0.088, P.TALON));
      parts.push(box(0.022, 0.024, 0.022, sx, -0.228, -0.048, P.TALON));
    }
    return merge(parts);
  },

  headAt: [0, 0.42, 0.15],
  wingLeftAt: [-0.12, 0.37, 0.11],
  wingRightAt: [0.12, 0.37, 0.11],
  legsAt: [0, 0.24, -0.01],
};

// Woven coastal stick nest for the top of the radio mast (y = 0 at base, cup floor at y ≈ 0.26).
export function ospreyNest(seed = 0) {
  const R = seeded(seed, 0x0593e57);
  const v = seed === 0 ? 0 : (R() - 0.5);
  const STICK_A = shade('#6e5136', v * 0.07, 0, 0);
  const STICK_B = shade('#573e28', v * 0.06, 0, 0);
  const DRIFT = shade('#a38c6e', v * 0.06, 0, 0);
  const LINING = shade('#b69d63', v * 0.05, 0, 0);

  const parts = [
    // Solid tangled base & raised outer bowl rim
    cyl(0.56, 0.44, 0.22, 8, 0, 0.11, 0, STICK_B),
    cyl(0.62, 0.56, 0.12, 8, 0, 0.25, 0, STICK_A),
    // Soft dry grass inner cup at y = 0.27
    cyl(0.42, 0.38, 0.06, 8, 0, 0.27, 0, LINING),
  ];

  // 18 criss-crossing outer sticks & weathered driftwood twigs giving a shaggy osprey platform silhouette
  const cols = [STICK_A, STICK_B, DRIFT];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2 + (R() - 0.5) * 0.22;
    const tier = i % 3;
    const r = 0.45 + tier * 0.06 + (R() - 0.5) * 0.04;
    const len = 0.48 + R() * 0.24;
    const thick = 0.036 + R() * 0.016;
    const y = 0.14 + tier * 0.11 + (R() - 0.5) * 0.03;
    const tilt = (R() - 0.5) * 0.22;
    parts.push(
      box(len, thick, thick, Math.cos(a) * r, y, Math.sin(a) * r, cols[i % 3], tilt, -a + PI * 0.44, (R() - 0.5) * 0.16)
    );
  }
  // 6 thinner woven rim sticks ringing the upper edge of the nest cup
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.25 + (R() - 0.5) * 0.18;
    parts.push(box(0.46, 0.048, 0.052, Math.cos(a) * 0.47, 0.33 + (i % 2) * 0.025, Math.sin(a) * 0.47, cols[(i + 1) % 3], 0.08, -a + PI / 2, (R() - 0.5) * 0.12));
  }

  return merge(parts);
}

// ============================================================================
// 2. PEREGRINE FALCON (wingspan ~1.03 m, perches on cliffs, stoops along bluff)
// ============================================================================

function falconPalette(seed = 0) {
  const R = seeded(seed, 0xfa1c04);
  const v = seed === 0 ? 0 : (R() - 0.5);
  const w = seed === 0 ? 0 : (R() - 0.5);
  return {
    SLATE: shade('#465a6e', v * 0.08, w * 0.08, w * 0.02),
    DARK: shade('#232e3c', v * 0.05, 0, 0),
    CAP: '#171c24',
    BREAST: shade('#efe8da', w * 0.04, 0, 0),
    BAR: shade('#384654', v * 0.06, 0, 0),
    CHEEK: '#f2efe8',
    BEAK: '#222933',
    YELLOW: shade('#eab308', w * 0.05, 0, v * 0.02),
    EYE: '#0f172a',
    TIP: '#cbd5e1',
  };
}

function falconWing(side, seed = 0) {
  const P = falconPalette(seed);
  const sx = side;
  // Leading edge near z = +0.01, chord trailing in -Z so perched fold (w = 1) & stoop (w = 0.72) hug flanks cleanly
  return merge([
    // Muscular broad inner wing tapering rapidly into a swept scythe
    shaped(0.22, 0.034, 0.16, sx * 0.11, 0.008, -0.068, P.SLATE, (x, y, z) => [
      x,
      y + (sx * x > 0 ? 0.01 : 0),
      z * (sx * x > 0 ? 0.8 : 1) + (sx * x > 0 ? -0.025 : 0),
    ]),
    // Pale barred underwing lining
    shaped(0.2, 0.014, 0.13, sx * 0.11, -0.012, -0.068, P.BREAST, (x, y, z) => [
      x,
      y + (sx * x > 0 ? 0.008 : 0),
      z * (sx * x > 0 ? 0.78 : 1) + (sx * x > 0 ? -0.022 : 0),
    ]),
    // Swept pointed primary scythe blade (trademark falcon silhouette)
    shaped(0.22, 0.028, 0.125, sx * 0.32, 0.01, -0.122, P.DARK, (x, y, z) => [
      x,
      y + (sx * x > 0 ? -0.014 : 0.008),
      z * (sx * x > 0 ? 0.24 : 1) + (sx * x > 0 ? -0.065 : 0.02),
    ]),
    // Leading-edge dark carpal bevel
    box(0.16, 0.024, 0.034, sx * 0.18, 0.012, -0.022, P.DARK, 0, sx * 0.28, 0),
  ]);
}

export const falcon = {
  body: (seed = 0) => {
    const P = falconPalette(seed);
    return merge([
      // Compact streamlined chest & slate mantle
      shaped(0.17, 0.16, 0.27, 0, 0.24, 0.01, P.BREAST, (x, y, z) => [
        x * (z < 0 ? 0.65 : 0.94),
        y * (z < 0 ? 0.75 : 1),
        z,
      ]),
      shaped(0.175, 0.095, 0.27, 0, 0.285, -0.005, P.SLATE, (x, y, z) => [
        x * (z < 0 ? 0.62 : 0.96),
        y,
        z,
      ]),
      // Classic horizontal peregrine chest barring (clearly proud of chest front z = 0.145)
      box(0.15, 0.015, 0.018, 0, 0.232, 0.144, P.BAR),
      box(0.145, 0.015, 0.018, 0, 0.198, 0.142, P.BAR),
      box(0.132, 0.015, 0.018, 0, 0.168, 0.115, P.BAR),
      // Wing shoulder fairings
      box(0.05, 0.065, 0.12, -0.078, 0.265, 0.01, P.SLATE),
      box(0.05, 0.065, 0.12, 0.078, 0.265, 0.01, P.SLATE),
      // Narrow barred tail with dark subterminal band & crisp pale tip
      shaped(0.095, 0.028, 0.19, 0, 0.245, -0.19, P.SLATE, (x, y, z) => [
        x * (z < 0 ? 0.85 : 0.72),
        y + (z < 0 ? -0.025 : 0),
        z,
      ]),
      box(0.088, 0.03, 0.042, 0, 0.228, -0.255, P.CAP, 0.12, 0, 0),
      box(0.086, 0.024, 0.018, 0, 0.222, -0.282, P.TIP, 0.12, 0, 0),
      // Pale feathered thighs
      box(0.045, 0.06, 0.055, -0.046, 0.165, -0.005, P.BREAST),
      box(0.045, 0.06, 0.055, 0.046, 0.165, -0.005, P.BREAST),
    ]);
  },

  // Pivot at neck base [0, 0, 0]
  head: (seed = 0) => {
    const P = falconPalette(seed);
    return merge([
      // White throat & cheeks
      box(0.082, 0.065, 0.08, 0, 0.028, 0.01, P.CHEEK),
      shaped(0.092, 0.072, 0.1, 0, 0.062, 0.032, P.CHEEK, (x, y, z) => [
        x * (z > 0 ? 0.78 : 1),
        y,
        z,
      ]),
      // Bold dark charcoal helmet cap & nape
      shaped(0.096, 0.045, 0.106, 0, 0.09, 0.028, P.CAP, (x, y, z) => [
        x * (z > 0 ? 0.82 : 1),
        y,
        z,
      ]),
      box(0.088, 0.055, 0.04, 0, 0.052, -0.012, P.CAP),
      // Trademark vertical black malar "moustache" cheek stripes
      box(0.018, 0.052, 0.034, -0.046, 0.054, 0.056, P.CAP, 0.15, 0, 0),
      box(0.018, 0.052, 0.034, 0.046, 0.054, 0.056, P.CAP, 0.15, 0, 0),
      // Yellow eye-rings & dark piercing eyes
      box(0.018, 0.026, 0.026, -0.046, 0.072, 0.052, P.YELLOW),
      box(0.018, 0.026, 0.026, 0.046, 0.072, 0.052, P.YELLOW),
      box(0.012, 0.018, 0.018, -0.052, 0.072, 0.056, P.EYE),
      box(0.012, 0.018, 0.018, 0.052, 0.072, 0.056, P.EYE),
      // Bright yellow cere + short hooked notched falcon beak
      box(0.036, 0.026, 0.024, 0, 0.064, 0.084, P.YELLOW),
      shaped(0.03, 0.032, 0.046, 0, 0.056, 0.108, P.BEAK, (x, y, z) => [
        x * (z > 0 ? 0.3 : 1),
        y + (z > 0 ? -0.02 : 0),
        z,
      ]),
    ]);
  },

  wingLeft: (seed = 0) => falconWing(-1, seed),
  wingRight: (seed = 0) => falconWing(1, seed),

  // Pivot at hips [0, 0, 0]; talons rest at y = -0.16 -> world y = 0
  legs: (seed = 0) => {
    const P = falconPalette(seed);
    const parts = [];
    for (const sx of [-0.046, 0.046]) {
      parts.push(box(0.022, 0.145, 0.022, sx, -0.075, 0.006, P.YELLOW, -0.06, 0, 0));
      parts.push(box(0.05, 0.018, 0.072, sx, -0.151, 0.028, P.YELLOW));
      parts.push(box(0.02, 0.018, 0.042, sx, -0.151, -0.016, P.YELLOW));
      parts.push(box(0.048, 0.018, 0.02, sx, -0.151, 0.066, P.CAP));
    }
    return merge(parts);
  },

  headAt: [0, 0.31, 0.095],
  wingLeftAt: [-0.085, 0.26, 0.072],
  wingRightAt: [0.085, 0.26, 0.072],
  legsAt: [0, 0.16, -0.005],
};

// ============================================================================
// 3. GREEN IGUANA (~1.50 m with whip tail, suns on terrace walls)
// ============================================================================

function iguanaPalette(seed = 0) {
  const R = seeded(seed, 0x160a4a);
  const v = seed === 0 ? 0 : (R() - 0.5);
  const w = seed === 0 ? 0 : (R() - 0.5);
  // Real coastal green iguanas range from bright emerald/lime to teal-jade, with sunlit orange-crest morphs
  const orangePhase = seed !== 0 && R() > 0.65;
  return {
    SKIN: shade('#3ca848', v * 0.08, w * 0.1, v * 0.05),
    FLANK: shade('#63c14d', v * 0.07, w * 0.08, v * 0.04),
    BELLY: shade('#b7dc7c', w * 0.05, 0, v * 0.03),
    BAND: shade('#234c29', v * 0.06, 0, v * 0.03),
    CREST: orangePhase ? shade('#e88b2e', w * 0.06, 0.05, v * 0.02) : shade('#7ee05a', v * 0.06, 0.05, v * 0.03),
    DEWLAP: orangePhase ? shade('#f09c3c', w * 0.05, 0, 0) : shade('#8ce06c', v * 0.05, 0, v * 0.03),
    SCALE: shade('#cce8a8', w * 0.04, 0, 0),
    CLAW: '#333b2e',
    EYE: '#facc15',
    PUPIL: '#111827',
  };
}

function iguanaLeg(side, front, seed = 0) {
  const P = iguanaPalette(seed);
  const sx = side; // -1 left, +1 right
  const zBias = front ? 0.03 : -0.02;
  const upperW = front ? 0.095 : 0.11;
  return merge([
    // Splayed upper thigh/arm extending outward from pivot [0, 0, 0]
    shaped(upperW, 0.058, 0.062, sx * 0.045, -0.015, zBias * 0.4, P.SKIN, (x, y, z) => [
      x,
      y + (sx * x > 0 ? -0.018 : 0.01),
      z,
    ]),
    // Bent lower forearm/shin descending cleanly to ground y = -0.12
    box(0.048, 0.088, 0.05, sx * 0.082, -0.065, zBias + 0.012, P.FLANK, 0.14, 0, sx * -0.18),
    // Flat splayed lizard foot & long climbing claws grounded cleanly at y = -0.12
    box(0.075, 0.02, 0.09, sx * 0.095, -0.11, zBias + 0.032, P.SKIN),
    box(0.072, 0.016, 0.026, sx * 0.098, -0.112, zBias + 0.082, P.CLAW),
  ]);
}

export const iguana = {
  body: (seed = 0) => {
    const P = iguanaPalette(seed);
    const parts = [
      // Muscular two-part green torso: broad mid-belly tapering smoothly to shoulders (+Z) and hips (-Z)
      shaped(0.185, 0.132, 0.27, 0, 0.146, 0.165, P.SKIN, (x, y, z) => [
        x * (z > 0 ? 0.72 : 1),
        y * (z > 0 ? 0.86 : 1),
        z,
      ]),
      shaped(0.185, 0.132, 0.26, 0, 0.146, -0.095, P.SKIN, (x, y, z) => [
        x * (z < 0 ? 0.66 : 1),
        y * (z < 0 ? 0.82 : 1),
        z,
      ]),
      // Lighter lime flanks & warm yellow-green belly
      box(0.192, 0.052, 0.26, 0, 0.128, 0.04, P.FLANK),
      box(0.135, 0.034, 0.42, 0, 0.084, 0.03, P.BELLY),
      // 3 vertical dark forest flank stripes
      box(0.196, 0.072, 0.036, 0, 0.146, 0.13, P.BAND),
      box(0.196, 0.074, 0.038, 0, 0.146, 0.02, P.BAND),
      box(0.18, 0.068, 0.036, 0, 0.146, -0.09, P.BAND),
    ];
    // 7 bold triangular dorsal crest spines along the back
    for (let i = 0; i < 7; i++) {
      const sz = 0.24 - i * 0.07;
      const sh = 0.062 - Math.abs(i - 2) * 0.005;
      parts.push(
        shaped(0.026, sh, 0.048, 0, 0.21 + sh * 0.42, sz, P.CREST, (x, y, z) => [
          x * (y > 0 ? 0.25 : 1),
          y,
          z * (y > 0 ? 0.22 : 1) + (y > 0 ? -0.015 : 0),
        ])
      );
    }
    return merge(parts);
  },

  // Pivot at neck base [0, 0, 0]; extends in +Z to +0.28 (world z = +0.58)
  head: (seed = 0) => {
    const P = iguanaPalette(seed);
    return merge([
      // Thick neck & sculpted iguana skull
      box(0.115, 0.105, 0.1, 0, 0.01, 0.04, P.SKIN),
      shaped(0.135, 0.11, 0.19, 0, 0.025, 0.165, P.SKIN, (x, y, z) => [
        x * (z > 0 ? 0.48 : 1),
        y * (z > 0 ? 0.65 : 1),
        z,
      ]),
      // Iconic hanging throat dewlap fan under chin
      shaped(0.03, 0.095, 0.15, 0, -0.055, 0.105, P.DEWLAP, (x, y, z) => [
        x * (y < 0 ? 0.55 : 1),
        y,
        z * (y < 0 ? 0.68 : 1),
      ]),
      // Distinctive large pale round subtympanic cheek scales
      box(0.022, 0.044, 0.044, -0.068, 0.002, 0.115, P.SCALE),
      box(0.022, 0.044, 0.044, 0.068, 0.002, 0.115, P.SCALE),
      // 3 tall nape crest spines
      shaped(0.024, 0.065, 0.04, 0, 0.088, 0.03, P.CREST, (x, y, z) => [x * (y > 0 ? 0.25 : 1), y, z * (y > 0 ? 0.25 : 1) - (y > 0 ? 0.012 : 0)]),
      shaped(0.024, 0.055, 0.038, 0, 0.092, 0.082, P.CREST, (x, y, z) => [x * (y > 0 ? 0.25 : 1), y, z * (y > 0 ? 0.25 : 1) - (y > 0 ? 0.01 : 0)]),
      // Raised brow ridges, golden-amber eyes & dark slit pupils
      box(0.032, 0.034, 0.038, -0.052, 0.058, 0.17, P.FLANK),
      box(0.032, 0.034, 0.038, 0.052, 0.058, 0.17, P.FLANK),
      box(0.022, 0.024, 0.024, -0.06, 0.058, 0.178, P.EYE),
      box(0.022, 0.024, 0.024, 0.06, 0.058, 0.178, P.EYE),
      box(0.012, 0.018, 0.012, -0.068, 0.058, 0.184, P.PUPIL),
      box(0.012, 0.018, 0.012, 0.068, 0.058, 0.184, P.PUPIL),
    ]);
  },

  // Pivot at hip [0, 0, 0]; long banded whip tail extends in -Z to -0.71 (world z = -0.92)
  tail: (seed = 0) => {
    const P = iguanaPalette(seed);
    const segs = [
      { len: 0.12, w0: 0.115, w1: 0.092, h0: 0.105, h1: 0.086, y: 0.0, col: P.SKIN, spine: 0.038 },
      { len: 0.12, w0: 0.092, w1: 0.072, h0: 0.086, h1: 0.07, y: -0.012, col: P.BAND, spine: 0.03 },
      { len: 0.12, w0: 0.072, w1: 0.055, h0: 0.07, h1: 0.055, y: -0.028, col: P.SKIN, spine: 0.022 },
      { len: 0.11, w0: 0.055, w1: 0.04, h0: 0.055, h1: 0.042, y: -0.046, col: P.BAND, spine: 0 },
      { len: 0.1, w0: 0.04, w1: 0.028, h0: 0.042, h1: 0.03, y: -0.064, col: P.SKIN, spine: 0 },
      { len: 0.08, w0: 0.028, w1: 0.018, h0: 0.03, h1: 0.02, y: -0.078, col: P.BAND, spine: 0 },
      { len: 0.07, w0: 0.018, w1: 0.008, h0: 0.02, h1: 0.01, y: -0.088, col: P.SKIN, spine: 0 },
    ];
    const parts = [];
    let zCur = 0;
    for (const s of segs) {
      const rw = s.w1 / s.w0;
      const rh = s.h1 / s.h0;
      const zMid = zCur - s.len * 0.5;
      parts.push(
        shaped(s.w0, s.h0, s.len, 0, s.y, zMid, s.col, (x, y, z) => [
          x * (z < 0 ? rw : 1),
          y * (z < 0 ? rh : 1),
          z,
        ])
      );
      if (s.spine > 0) {
        parts.push(
          shaped(0.018, s.spine, 0.036, 0, s.y + s.h0 * 0.5 + s.spine * 0.35, zMid, P.CREST, (x, y, z) => [
            x * (y > 0 ? 0.28 : 1),
            y,
            z * (y > 0 ? 0.28 : 1),
          ])
        );
      }
      zCur -= s.len - 0.004;
    }
    return merge(parts);
  },

  legFL: (seed = 0) => iguanaLeg(-1, true, seed),
  legFR: (seed = 0) => iguanaLeg(1, true, seed),
  legBL: (seed = 0) => iguanaLeg(-1, false, seed),
  legBR: (seed = 0) => iguanaLeg(1, false, seed),

  headAt: [0, 0.17, 0.3],
  tailAt: [0, 0.13, -0.21],
  legFLAt: [-0.088, 0.12, 0.19],
  legFRAt: [0.088, 0.12, 0.19],
  legBLAt: [-0.088, 0.12, -0.14],
  legBRAt: [0.088, 0.12, -0.14],
};

// ============================================================================
// 4. GOPHER TORTOISE (shell ~0.30 m, plods across lawns, tucks into its shell)
// ============================================================================

function tortoisePalette(seed = 0) {
  const R = seeded(seed, 0x7077015e);
  const v = seed === 0 ? 0 : (R() - 0.5);
  const w = seed === 0 ? 0 : (R() - 0.5);
  return {
    SHELL: shade('#69543c', v * 0.08, w * 0.08, v * 0.025),
    RIM: shade('#4e3d2b', v * 0.06, 0, v * 0.02),
    SCUTE: shade('#8a7150', v * 0.08, w * 0.06, v * 0.02),
    PLASTRON: shade('#cdb989', w * 0.05, 0, 0),
    SKIN: shade('#7b725e', v * 0.07, 0, 0),
    SCALE: shade('#988d74', w * 0.06, 0, 0),
    CLAW: '#d6c9ab',
    EYE: '#18181b',
  };
}

// Shared domed carapace + plastron builder (~0.24 m W × 0.30 m L) at vertical offset yLift (0.042 walking, 0.0 tucked).
function tortoiseShellParts(P, yLift) {
  const oval = (rt, rb, h, y, hex) => {
    const g = cyl(rt, rb, h, 8, 0, y, 0, hex);
    g.scale(0.84, 1, 1.04); // oval carapace: ~0.24 m wide × ~0.30 m long
    return g;
  };
  return [
    // Flat sandy-ochre plastron underside
    oval(0.125, 0.118, 0.022, yLift + 0.011, P.PLASTRON),
    // Flared lower carapace rim (~0.24 m wide × 0.30 m long)
    oval(0.144, 0.146, 0.038, yLift + 0.038, P.RIM),
    // High domed mid carapace
    oval(0.115, 0.142, 0.054, yLift + 0.082, P.SHELL),
    // Rounded crown dome
    oval(0.072, 0.114, 0.032, yLift + 0.123, P.SHELL),
    // 3 sculpted vertebral scute domes along the top ridge
    shaped(0.082, 0.018, 0.068, 0, yLift + 0.14, 0.062, P.SCUTE, (x, y, z) => [x * (y > 0 ? 0.65 : 1), y, z * (y > 0 ? 0.65 : 1)]),
    shaped(0.088, 0.02, 0.074, 0, yLift + 0.144, -0.004, P.SCUTE, (x, y, z) => [x * (y > 0 ? 0.65 : 1), y, z * (y > 0 ? 0.65 : 1)]),
    shaped(0.078, 0.018, 0.064, 0, yLift + 0.138, -0.068, P.SCUTE, (x, y, z) => [x * (y > 0 ? 0.65 : 1), y, z * (y > 0 ? 0.65 : 1)]),
    // 4 costal side scute bosses nestled smoothly into the dome flanks
    box(0.03, 0.02, 0.064, -0.078, yLift + 0.103, 0.038, P.SCUTE, 0, 0, 0.52),
    box(0.03, 0.02, 0.064, 0.078, yLift + 0.103, 0.038, P.SCUTE, 0, 0, -0.52),
    box(0.03, 0.02, 0.064, -0.078, yLift + 0.101, -0.042, P.SCUTE, 0, 0, 0.52),
    box(0.03, 0.02, 0.064, 0.078, yLift + 0.101, -0.042, P.SCUTE, 0, 0, -0.52),
    // Tiny stubby tail
    shaped(0.034, 0.024, 0.048, 0, yLift + 0.034, -0.155, P.SKIN, (x, y, z) => [x * (z < 0 ? 0.35 : 1), y, z]),
  ];
}

function tortoiseFrontLeg(side, seed = 0) {
  const P = tortoisePalette(seed);
  const sx = side;
  // Shovel-shaped burrowing foreleg, pivot at shoulder [0, 0, 0], sole rests at y = -0.072 -> world y = 0
  return merge([
    box(0.056, 0.064, 0.056, sx * 0.018, -0.032, 0.008, P.SKIN, 0.08, 0, sx * -0.12),
    // Armored digging scale shield on front face
    box(0.05, 0.054, 0.018, sx * 0.02, -0.034, 0.034, P.SCALE, 0.08, 0, sx * -0.12),
    // Broad flat foot & burrowing claws
    box(0.062, 0.018, 0.058, sx * 0.022, -0.063, 0.018, P.SKIN),
    box(0.054, 0.014, 0.02, sx * 0.022, -0.065, 0.05, P.CLAW),
  ]);
}

function tortoiseHindLeg(side, seed = 0) {
  const P = tortoisePalette(seed);
  const sx = side;
  // Columnar elephantine hind leg, pivot at hip [0, 0, 0], sole rests at y = -0.068 -> world y = 0
  return merge([
    cyl(0.026, 0.03, 0.058, 6, sx * 0.016, -0.03, -0.004, P.SKIN),
    box(0.052, 0.016, 0.052, sx * 0.018, -0.06, 0.004, P.SKIN),
    box(0.044, 0.013, 0.016, sx * 0.018, -0.062, 0.032, P.CLAW),
  ]);
}

export const tortoise = {
  body: (seed = 0) => merge(tortoiseShellParts(tortoisePalette(seed), 0.042)),

  // Pivot inside front shell opening [0, 0, 0], extends in +Z to +0.115 (world z = +0.235)
  head: (seed = 0) => {
    const P = tortoisePalette(seed);
    return merge([
      // Extendable wrinkled neck
      box(0.056, 0.048, 0.065, 0, 0.002, 0.028, P.SKIN),
      // Rounded tortoise head & blunt beak
      shaped(0.068, 0.058, 0.078, 0, 0.01, 0.082, P.SKIN, (x, y, z) => [
        x * (z > 0 ? 0.72 : 1),
        y * (z > 0 ? 0.8 : 1),
        z,
      ]),
      box(0.042, 0.022, 0.022, 0, -0.002, 0.116, P.SCALE),
      // Friendly eyes
      box(0.016, 0.018, 0.018, -0.031, 0.018, 0.092, P.EYE),
      box(0.016, 0.018, 0.018, 0.031, 0.018, 0.092, P.EYE),
    ]);
  },

  legFL: (seed = 0) => tortoiseFrontLeg(-1, seed),
  legFR: (seed = 0) => tortoiseFrontLeg(1, seed),
  legBL: (seed = 0) => tortoiseHindLeg(-1, seed),
  legBR: (seed = 0) => tortoiseHindLeg(1, seed),

  headAt: [0, 0.084, 0.12],
  legFLAt: [-0.082, 0.072, 0.082],
  legFRAt: [0.082, 0.072, 0.082],
  legBLAt: [-0.08, 0.068, -0.082],
  legBRAt: [0.08, 0.068, -0.082],
};

// Dedicated tucked-in-shell pose: shell flat on lawn (y = 0), armored forelegs folded across front opening.
export function tortoiseTucked(seed = 0) {
  const P = tortoisePalette(seed);
  return merge([
    ...tortoiseShellParts(P, 0.0),
    // Retracted snout barely visible in the front shadow gap
    box(0.044, 0.034, 0.03, 0, 0.034, 0.122, P.SKIN),
    // Armored digging forelegs folded horizontally inward like shields across the aperture
    box(0.062, 0.044, 0.034, -0.056, 0.032, 0.132, P.SCALE, 0, 0.35, 0),
    box(0.062, 0.044, 0.034, 0.056, 0.032, 0.132, P.SCALE, 0, -0.35, 0),
    box(0.048, 0.016, 0.022, -0.028, 0.02, 0.146, P.CLAW, 0, 0.35, 0),
    box(0.048, 0.016, 0.022, 0.028, 0.02, 0.146, P.CLAW, 0, -0.35, 0),
    // Hind feet pulled snug inside rear shell notches
    box(0.048, 0.032, 0.036, -0.072, 0.022, -0.118, P.SKIN, 0, -0.3, 0),
    box(0.048, 0.032, 0.036, 0.072, 0.022, -0.118, P.SKIN, 0, 0.3, 0),
  ]);
}

// ============================================================================
// 5. MONARCH BUTTERFLY (wingspan ~10.8 cm, meant for an instanced swarm cloud)
// ============================================================================

function monarchPalette(seed = 0) {
  const R = seeded(seed, 0x30a4c4);
  const v = seed === 0 ? 0 : (R() - 0.5);
  const w = seed === 0 ? 0 : (R() - 0.5);
  return {
    ORANGE: shade('#f97316', v * 0.06, w * 0.05, v * 0.025),
    HIND: shade('#fb923c', v * 0.06, w * 0.05, v * 0.025),
    BLACK: '#16161a',
    BODY: '#1f1f24',
    DOT: '#f4f2ec',
  };
}

function monarchWing(side, seed = 0) {
  const P = monarchPalette(seed);
  const sx = side;
  return merge([
    // Swept monarch forewing (vibrant orange panel + bold black costal/outer border)
    shaped(0.044, 0.0024, 0.026, sx * 0.023, 0, 0.009, P.ORANGE, (x, y, z) => [
      x,
      y,
      z * (sx * x > 0 ? 1.12 : 0.72) + (sx * x > 0 ? 0.008 : 0),
    ]),
    // Black outer forewing frame & bold vein bar
    shaped(0.011, 0.003, 0.03, sx * 0.044, 0.0003, 0.014, P.BLACK, (x, y, z) => [
      x,
      y,
      z * (sx * x > 0 ? 0.78 : 1),
    ]),
    box(0.042, 0.003, 0.004, sx * 0.023, 0.0004, 0.024, P.BLACK, 0, sx * -0.22, 0),
    // Crisp white apical spots on the black tip
    box(0.0055, 0.0038, 0.0055, sx * 0.043, 0.0005, 0.021, P.DOT),
    box(0.0045, 0.0038, 0.0045, sx * 0.045, 0.0005, 0.011, P.DOT),
    // Rounded golden-orange hindwing + black outer margin
    shaped(0.032, 0.0024, 0.024, sx * 0.018, -0.0004, -0.011, P.HIND, (x, y, z) => [
      x,
      y,
      z * (sx * x > 0 ? 0.85 : 0.72) + (sx * x > 0 ? -0.003 : 0),
    ]),
    box(0.008, 0.003, 0.022, sx * 0.033, -0.0002, -0.014, P.BLACK, 0, sx * 0.25, 0),
    box(0.0045, 0.0038, 0.0045, sx * 0.033, 0.0, -0.016, P.DOT),
  ]);
}

export const monarch = {
  body: (seed = 0) => {
    const P = monarchPalette(seed);
    return merge([
      // Slender thorax, tapered abdomen, tiny head & swept antennae
      box(0.008, 0.008, 0.015, 0, 0.015, 0.004, P.BLACK),
      shaped(0.006, 0.006, 0.022, 0, 0.014, -0.013, P.BODY, (x, y, z) => [
        x * (z < 0 ? 0.55 : 1),
        y * (z < 0 ? 0.65 : 1),
        z,
      ]),
      box(0.007, 0.007, 0.007, 0, 0.016, 0.014, P.BLACK),
      box(0.0018, 0.0018, 0.014, -0.0045, 0.019, 0.022, P.BLACK, -0.25, -0.35, 0),
      box(0.0018, 0.0018, 0.014, 0.0045, 0.019, 0.022, P.BLACK, -0.25, 0.35, 0),
    ]);
  },

  wingLeft: (seed = 0) => monarchWing(-1, seed),
  wingRight: (seed = 0) => monarchWing(1, seed),

  wingLeftAt: [-0.004, 0.017, 0.002],
  wingRightAt: [0.004, 0.017, 0.002],
};

// ============================================================================
// 6. CLIFF SWALLOW (wingspan ~31 cm, meant for a flock skimming the bluff)
// ============================================================================

function swallowPalette(seed = 0) {
  const R = seeded(seed, 0x50a110);
  const v = seed === 0 ? 0 : (R() - 0.5);
  const w = seed === 0 ? 0 : (R() - 0.5);
  return {
    BLUE: shade('#21426b', v * 0.07, w * 0.08, v * 0.03),
    DARK: shade('#16263b', v * 0.05, 0, v * 0.02),
    THROAT: shade('#9c3b19', w * 0.07, 0.05, v * 0.02),
    FOREHEAD: '#f2e3c6',
    BELLY: shade('#ebe6dc', w * 0.03, 0, 0),
    RUMP: shade('#e08d42', v * 0.06, 0.04, w * 0.02),
    BEAK: '#18181b',
    EYE: '#111827',
    FOOT: '#33302c',
  };
}

function swallowWing(side, seed = 0) {
  const P = swallowPalette(seed);
  const sx = side;
  // Leading edge near z = +0.005, chord trailing in -Z so fold (w = 1) tucks cleanly onto the back
  return merge([
    // Sleek inner wing
    shaped(0.062, 0.012, 0.048, sx * 0.031, 0.002, -0.019, P.BLUE, (x, y, z) => [
      x,
      y,
      z * (sx * x > 0 ? 0.8 : 1) + (sx * x > 0 ? -0.01 : 0),
    ]),
    // Long pointed swept sickle primary blade
    shaped(0.074, 0.01, 0.04, sx * 0.095, 0.002, -0.044, P.DARK, (x, y, z) => [
      x,
      y + (sx * x > 0 ? -0.004 : 0),
      z * (sx * x > 0 ? 0.22 : 1) + (sx * x > 0 ? -0.028 : 0.01),
    ]),
  ]);
}

export const swallow = {
  body: (seed = 0) => {
    const P = swallowPalette(seed);
    return merge([
      // Aerodynamic torpedo torso: cream belly + glossy steel-blue back
      shaped(0.052, 0.042, 0.1, 0, 0.056, 0.004, P.BELLY, (x, y, z) => [
        x * (z < 0 ? 0.65 : 0.92),
        y * (z < 0 ? 0.78 : 1),
        z,
      ]),
      shaped(0.054, 0.026, 0.096, 0, 0.072, 0.002, P.BLUE, (x, y, z) => [
        x * (z < 0 ? 0.65 : 0.94),
        y,
        z,
      ]),
      // Signature warm peach-ochre cliff swallow rump patch
      box(0.04, 0.018, 0.028, 0, 0.068, -0.046, P.RUMP),
      // Crisp square-tipped dark tail
      shaped(0.044, 0.01, 0.058, 0, 0.062, -0.076, P.DARK, (x, y, z) => [
        x * (z < 0 ? 1.08 : 0.68),
        y,
        z,
      ]),
      // Rounded head: deep blue crown, pale cream forehead patch, chestnut-rust throat
      box(0.042, 0.036, 0.042, 0, 0.08, 0.054, P.BLUE),
      box(0.034, 0.014, 0.014, 0, 0.092, 0.072, P.FOREHEAD),
      box(0.044, 0.022, 0.036, 0, 0.065, 0.056, P.THROAT),
      // Tiny dark beak & eyes
      shaped(0.014, 0.011, 0.018, 0, 0.077, 0.082, P.BEAK, (x, y, z) => [x * (z > 0 ? 0.3 : 1), y * (z > 0 ? 0.35 : 1), z]),
      box(0.009, 0.01, 0.01, -0.02, 0.083, 0.064, P.EYE),
      box(0.009, 0.01, 0.01, 0.02, 0.083, 0.064, P.EYE),
      // Tiny tucked legs/feet grounded at y = 0
      box(0.008, 0.036, 0.008, -0.013, 0.018, 0.002, P.FOOT),
      box(0.008, 0.036, 0.008, 0.013, 0.018, 0.002, P.FOOT),
      box(0.018, 0.006, 0.022, -0.013, 0.003, 0.008, P.FOOT),
      box(0.018, 0.006, 0.022, 0.013, 0.003, 0.008, P.FOOT),
    ]);
  },

  wingLeft: (seed = 0) => swallowWing(-1, seed),
  wingRight: (seed = 0) => swallowWing(1, seed),

  // y = 0.068 keeps folded wings (y -= 0.04 * aAct.w in parkfauna.js) safely above ground y = 0
  wingLeftAt: [-0.026, 0.068, 0.03],
  wingRightAt: [0.026, 0.068, 0.03],
};

// ============================================================================
// PARKFAUNA.JS RIGS (single merged BufferGeometry per species with aPart & aPivot)
// ============================================================================

export function palisadeRigs(seed = 0) {
  const { BODY, TAIL, JAW, WING_L, WING_R, LEGS, NECK, LFL, LFR, LBL, LBR } = PART;
  return {
    osprey: rigged([
      [osprey.body(seed), BODY],
      [osprey.head(seed), NECK, osprey.headAt],
      [osprey.wingLeft(seed), WING_L, osprey.wingLeftAt],
      [osprey.wingRight(seed), WING_R, osprey.wingRightAt],
      [osprey.legs(seed), LEGS, osprey.legsAt],
    ]),
    ospreyNest: rigged([[ospreyNest(seed), BODY]]),
    falcon: rigged([
      [falcon.body(seed), BODY],
      [falcon.head(seed), NECK, falcon.headAt],
      [falcon.wingLeft(seed), WING_L, falcon.wingLeftAt],
      [falcon.wingRight(seed), WING_R, falcon.wingRightAt],
      [falcon.legs(seed), LEGS, falcon.legsAt],
    ]),
    iguana: rigged([
      [iguana.body(seed), BODY],
      [iguana.head(seed), JAW, iguana.headAt],
      [iguana.tail(seed), TAIL, iguana.tailAt],
      [iguana.legFL(seed), LFL, iguana.legFLAt],
      [iguana.legFR(seed), LFR, iguana.legFRAt],
      [iguana.legBL(seed), LBL, iguana.legBLAt],
      [iguana.legBR(seed), LBR, iguana.legBRAt],
    ]),
    tortoise: rigged([
      [tortoise.body(seed), BODY],
      [tortoise.head(seed), NECK, tortoise.headAt],
      [tortoise.legFL(seed), LFL, tortoise.legFLAt],
      [tortoise.legFR(seed), LFR, tortoise.legFRAt],
      [tortoise.legBL(seed), LBL, tortoise.legBLAt],
      [tortoise.legBR(seed), LBR, tortoise.legBRAt],
    ]),
    tortoiseTucked: rigged([[tortoiseTucked(seed), BODY]]),
    monarch: rigged([
      [monarch.body(seed), BODY],
      [monarch.wingLeft(seed), WING_L, monarch.wingLeftAt],
      [monarch.wingRight(seed), WING_R, monarch.wingRightAt],
    ]),
    swallow: rigged([
      [swallow.body(seed), BODY],
      [swallow.wingLeft(seed), WING_L, swallow.wingLeftAt],
      [swallow.wingRight(seed), WING_R, swallow.wingRightAt],
    ]),
  };
}
