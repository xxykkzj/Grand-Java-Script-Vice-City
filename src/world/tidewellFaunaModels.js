/**
 * Tidewell Key — Procedural Low-Poly Wildlife Models (TW3, D-006 §5)
 *
 * Three coastal waterfront casts built to plug directly into `src/actors/parkfauna.js`'s
 * `faunaMaterial(true)` instanced-rig shader (`aPart` / `aPivot` / per-instance `aAct`):
 * - Units in metres; y = 0 is ground/perch surface; +Z is forward; centred on x = 0.
 * - `#ffffff` is NEVER used (reserved for repaintable vehicles); off-whites `#f2efe8` etc. are used.
 * - Every moving part has its pivot at local [0, 0, 0] with matching `*At` attachment offsets.
 * - `pelican` reuses `src/world/sawgrassModels.js` directly (no duplicated geometry).
 * - `tidewellRigs(seed)` produces the three merged BufferGeometries (`position`, `normal`, `color`,
 *   `aPart`, `aPivot`) ready for `InstancedMesh` in TW7 (`src/actors/tidewellFauna.js`).
 * - `PIVOT_SAMPLES` and `sampleAct(species, action, t)` supply verified `aAct` poses and time
 *   samples for every D-006 §5 album action (`pile`, `preen`, `lift`; `skim`, `bank`, `roost`;
 *   `wave`, `hide`, plus `scuttle`).
 *
 * Export     | Size (W × H × D m) | Tris | Budget  | Max live | Total live | aAct channels (faunaMaterial(true))
 * -----------|--------------------|------|---------|----------|------------|-----------------------------------------------
 * pelican    | 2.12 × 0.86 × 1.43 | 192  | ≤ 1,200 | 2        | 384        | x bill pitch, z wing flap, w wing fold
 * skimmer    | 1.11 × 0.30 × 0.65 | 396  | ≤ 800   | 4        | 1,584      | x head/bill pitch, y legs tuck, z flap, w fold
 * hermitCrab | 0.30 × 0.19 × 0.41 | 404  | ≤ 500   | 4        | 1,616      | x claw wave + head peek, y < -1.5 hide/tuck, z/w scuttle
 * Total      | 3 instanced draws  | —    | ≤ 8,000 | 10       | 3,584      | D-006 §4 target: 3 calls, ≤ 8,000 tris
 */

import * as THREE from 'three';
import { box, cyl, merge, rng, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';
import { pelican as sawgrassPelican } from './sawgrassModels.js';
import { PART, rigged } from './palisadeFaunaModels.js';

export { PART, rigged };

// Reused directly from Sawgrass so the brown pelican has one source of truth.
export const pelican = sawgrassPelican;

export const SPECIES = ['pelican', 'skimmer', 'hermitCrab'];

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

function seeded(seed, salt) {
  const s = ((seed >>> 0) * 2654435761 ^ salt) >>> 0;
  return rng(s);
}

// ============================================================================
// 1. BLACK SKIMMER (wingspan ~1.12 m, skims south waterfront, roosts on rocks)
// ============================================================================

function skimmerPalette(seed = 0) {
  const R = seeded(seed, 0x511a3e);
  const v = seed === 0 ? 0 : (R() - 0.5);
  const w = seed === 0 ? 0 : (R() - 0.5);
  return {
    BLACK: shade('#1a1f28', v * 0.04, 0, 0),
    SLATE: shade('#2c3442', v * 0.05, 0, 0),
    WHITE: shade('#f2efe8', w * 0.03, 0, 0),
    UNDER: shade('#e4dfd4', w * 0.03, 0, 0),
    BILL_RED: shade('#eb4d28', v * 0.05, w * 0.04, v * 0.015),
    BILL_TIP: '#15181e',
    LEG: shade('#e6532c', v * 0.05, 0, v * 0.015),
    EYE: '#11141a',
  };
}

function skimmerWing(side, seed = 0) {
  const P = skimmerPalette(seed);
  const sx = side; // -1 left, +1 right
  // Leading edge near z = +0.01 with chord trailing in -Z so parkfauna.js fold
  // (rY by side * 1.42) sweeps the long narrow primaries sleekly back over the tail.
  return merge([
    // Glossy black inner arm with subtle gull dihedral toward carpal bend
    shaped(0.21, 0.026, 0.115, sx * 0.105, 0.008, -0.044, P.BLACK, (x, y, z) => [
      x,
      y + (sx * x > 0 ? 0.016 : 0),
      z * (sx * x > 0 ? 0.85 : 1) + (sx * x > 0 ? -0.012 : 0),
    ]),
    // Crisp white trailing-edge bar on inner secondaries (classic black skimmer field mark)
    box(0.195, 0.014, 0.028, sx * 0.102, 0.006, -0.102, P.WHITE, 0, sx * 0.12, sx * 0.05),
    // Pale underwing lining
    shaped(0.19, 0.01, 0.088, sx * 0.1, -0.008, -0.045, P.UNDER, (x, y, z) => [
      x,
      y + (sx * x > 0 ? 0.014 : 0),
      z * (sx * x > 0 ? 0.82 : 1) + (sx * x > 0 ? -0.01 : 0),
    ]),
    // Long pointed swept outer primary scythe blade
    shaped(0.29, 0.022, 0.095, sx * 0.35, 0.016, -0.092, P.BLACK, (x, y, z) => [
      x,
      y + (sx * x > 0 ? -0.022 : 0.008),
      z * (sx * x > 0 ? 0.22 : 1) + (sx * x > 0 ? -0.068 : 0.02),
    ]),
    // Leading-edge slate carpal bevel
    box(0.15, 0.016, 0.024, sx * 0.25, 0.02, -0.032, P.SLATE, 0, sx * 0.22, sx * -0.04),
  ]);
}

export const skimmer = {
  body: (seed = 0) => {
    const P = skimmerPalette(seed);
    return merge([
      // Sleek boat-shaped white belly & glossy black dorsal mantle
      shaped(0.115, 0.095, 0.27, 0, 0.165, 0.01, P.WHITE, (x, y, z) => [
        x * (z < 0 ? 0.56 : 0.92),
        y * (z < 0 ? 0.65 : 1),
        z,
      ]),
      shaped(0.118, 0.052, 0.275, 0, 0.205, 0.0, P.BLACK, (x, y, z) => [
        x * (z < 0 ? 0.54 : 0.94),
        y * (z < 0 ? 0.72 : 1),
        z,
      ]),
      // Rounded white chest & dark shoulder fairings
      shaped(0.092, 0.072, 0.075, 0, 0.172, 0.135, P.WHITE, (x, y, z) => [
        x * (z > 0 ? 0.76 : 1),
        y * (z > 0 ? 0.84 : 1),
        z,
      ]),
      box(0.034, 0.044, 0.11, -0.056, 0.198, 0.03, P.BLACK),
      box(0.034, 0.044, 0.11, 0.056, 0.198, 0.03, P.BLACK),
      // White rump & forked black-and-white tail
      shaped(0.068, 0.036, 0.095, 0, 0.185, -0.145, P.WHITE, (x, y, z) => [
        x * (z < 0 ? 0.72 : 1),
        y,
        z,
      ]),
      box(0.034, 0.014, 0.14, -0.026, 0.192, -0.21, P.WHITE, 0.08, 0.18, 0),
      box(0.034, 0.014, 0.14, 0.026, 0.192, -0.21, P.WHITE, 0.08, -0.18, 0),
      shaped(0.036, 0.016, 0.11, 0, 0.196, -0.19, P.BLACK, (x, y, z) => [
        x * (z < 0 ? 0.5 : 1),
        y,
        z,
      ]),
    ]);
  },

  // Pivot at neck base [0, 0, 0]; pitches down via PART.NECK (aAct.x) to dip the long lower mandible into the water
  head: (seed = 0) => {
    const P = skimmerPalette(seed);
    return merge([
      // White throat & black nape
      box(0.068, 0.064, 0.062, 0, 0.022, 0.012, P.WHITE, 0.16, 0, 0),
      box(0.062, 0.066, 0.036, 0, 0.028, -0.014, P.BLACK, 0.16, 0, 0),
      // White forehead/cheeks & glossy black cap
      shaped(0.076, 0.056, 0.088, 0, 0.058, 0.038, P.WHITE, (x, y, z) => [
        x * (z > 0 ? 0.72 : 1),
        y * (z > 0 ? 0.85 : 1),
        z,
      ]),
      shaped(0.079, 0.032, 0.09, 0, 0.082, 0.028, P.BLACK, (x, y, z) => [
        x * (z > 0 ? 0.74 : 1),
        y,
        z,
      ]),
      // Dark eyes
      box(0.014, 0.016, 0.016, -0.037, 0.066, 0.054, P.EYE),
      box(0.014, 0.016, 0.016, 0.037, 0.066, 0.054, P.EYE),
      // Signature asymmetric red-base / black-tip skimmer bill (lower mandible extends well past upper)
      shaped(0.024, 0.024, 0.056, 0, 0.062, 0.104, P.BILL_RED, (x, y, z) => [
        x * (z > 0 ? 0.55 : 1),
        y * (z > 0 ? 0.78 : 1),
        z,
      ]),
      shaped(0.014, 0.018, 0.044, 0, 0.058, 0.151, P.BILL_TIP, (x, y, z) => [
        x * (z > 0 ? 0.35 : 1),
        y * (z > 0 ? 0.45 : 1) + (z > 0 ? -0.008 : 0),
        z,
      ]),
      shaped(0.018, 0.024, 0.068, 0, 0.042, 0.112, P.BILL_RED, (x, y, z) => [
        x * (z > 0 ? 0.52 : 1),
        y * (z > 0 ? 0.82 : 1),
        z,
      ]),
      shaped(0.011, 0.019, 0.084, 0, 0.032, 0.186, P.BILL_TIP, (x, y, z) => [
        x * (z > 0 ? 0.32 : 1),
        y * (z > 0 ? 0.42 : 1) + (z > 0 ? -0.014 : 0),
        z,
      ]),
    ]);
  },

  wingLeft: (seed = 0) => skimmerWing(-1, seed),
  wingRight: (seed = 0) => skimmerWing(1, seed),

  // Pivot at hips [0, 0, 0]; webbed feet rest cleanly at local y = -0.125 -> world y = 0
  legs: (seed = 0) => {
    const P = skimmerPalette(seed);
    const parts = [];
    for (const sx of [-0.036, 0.036]) {
      parts.push(box(0.016, 0.118, 0.016, sx, -0.058, 0.004, P.LEG, -0.06, 0, 0));
      parts.push(
        shaped(0.044, 0.012, 0.056, sx, -0.119, 0.022, P.LEG, (x, y, z) => [
          x * (z < 0 ? 0.38 : 1),
          y,
          z,
        ])
      );
    }
    return merge(parts);
  },

  headAt: [0, 0.205, 0.135],
  wingLeftAt: [-0.06, 0.196, 0.055],
  wingRightAt: [0.06, 0.196, 0.055],
  legsAt: [0, 0.125, -0.01],
};

// ============================================================================
// 2. HERMIT CRAB (shell ~0.23 m, market east steps, waves claw & tucks inside)
// ============================================================================

function hermitCrabPalette(seed = 0) {
  const R = seeded(seed, 0xcab05e);
  const v = seed === 0 ? 0 : (R() - 0.5);
  const w = seed === 0 ? 0 : (R() - 0.5);
  // Three natural coastal shell colourways so neighbours on the steps look scavenged individually
  const variant = ((seed >>> 0) % 3);
  const shellBase = variant === 1 ? '#e2c5b0' : variant === 2 ? '#cbc4a8' : '#dfd0b2';
  const shellWhorl = variant === 1 ? '#c78c6d' : variant === 2 ? '#9c9273' : '#c4986c';
  const shellBand = variant === 1 ? '#8c4c39' : variant === 2 ? '#615a46' : '#8d583a';
  return {
    SHELL_A: shade(shellBase, v * 0.06, w * 0.06, v * 0.02),
    SHELL_B: shade(shellWhorl, v * 0.06, w * 0.06, v * 0.02),
    STRIPE: shade(shellBand, v * 0.05, 0, v * 0.02),
    APERTURE: '#2b1d17',
    CRAB: shade('#e0522b', v * 0.05, w * 0.05, v * 0.015),
    CLAW: shade('#f06b38', v * 0.05, w * 0.05, v * 0.015),
    CLAW_TIP: shade('#f0dec2', w * 0.03, 0, 0),
    LEG_DARK: shade('#b83c1d', v * 0.05, 0, v * 0.015),
    STALK: '#f2b880',
    EYE: '#14171f',
  };
}

function hermitLeg(side, front, seed = 0) {
  const P = hermitCrabPalette(seed);
  const sx = side; // -1 left, +1 right
  const zBias = front ? 0.016 : -0.012;
  // Pivot at carapace side [0, 0, 0]; dactyl tip rests cleanly at local y = -0.058 -> world y = 0
  return merge([
    shaped(0.062, 0.022, 0.022, sx * 0.031, 0.006, zBias, P.CRAB, (x, y, z) => [
      x,
      y + (sx * x > 0 ? 0.012 : -0.006),
      z,
    ]),
    shaped(0.02, 0.072, 0.02, sx * 0.068, -0.022, zBias * 1.4, P.LEG_DARK, (x, y, z) => [
      x * (y < 0 ? 0.45 : 1) + (y < 0 ? sx * 0.018 : -sx * 0.008),
      y,
      z * (y < 0 ? 0.45 : 1),
    ]),
  ]);
}

export const hermitCrab = {
  // Spiral gastropod shell (PART.BODY). Its broad primary whorl encloses (x*0.2, 0.09, z*0.2)
  // so `faunaMaterial(true)` tuck (`aAct.y < -1.5`) hides every aPart > 5.5 limb cleanly inside.
  body: (seed = 0) => {
    const P = hermitCrabPalette(seed);
    return merge([
      // Primary body whorl enclosing the tuck volume (clears y = 0 by ~5 mm while walking)
      cyl(0.084, 0.088, 0.135, 6, 0, 0.102, -0.008, P.SHELL_A, PI / 2 - 0.14, 0),
      // Flared outer aperture lip & dark recessed cavity
      cyl(0.076, 0.082, 0.026, 6, 0, 0.096, 0.056, P.SHELL_B, PI / 2 - 0.14, 0),
      cyl(0.058, 0.058, 0.014, 6, 0, 0.09, 0.066, P.APERTURE, PI / 2 - 0.14, 0),
      // Dextral stepped spiral whorls tapering toward the rear spire
      cyl(0.068, 0.056, 0.082, 6, -0.016, 0.118, -0.092, P.SHELL_B, PI / 2 - 0.28, 0.24),
      cyl(0.048, 0.036, 0.064, 6, -0.032, 0.132, -0.146, P.SHELL_A, PI / 2 - 0.34, 0.32),
      cyl(0.03, 0.006, 0.054, 5, -0.046, 0.144, -0.192, P.STRIPE, PI / 2 - 0.38, 0.38),
      // Spiral ridge colour bands across the main whorl
      box(0.168, 0.022, 0.026, 0, 0.108, 0.012, P.STRIPE, 0.2, 0.25, -0.22),
      box(0.148, 0.02, 0.024, -0.01, 0.116, -0.052, P.STRIPE, 0.22, 0.28, -0.25),
    ]);
  },

  // Front cephalothorax, stalked eyes, long antennae & small left feeder claw (PART.NECK = 6)
  head: (seed = 0) => {
    const P = hermitCrabPalette(seed);
    return merge([
      shaped(0.088, 0.056, 0.068, 0, 0.002, 0.016, P.CRAB, (x, y, z) => [
        x * (z > 0 ? 0.78 : 1),
        y * (z > 0 ? 0.85 : 1),
        z,
      ]),
      // Perky upright eye stalks & bead eyes
      box(0.012, 0.038, 0.012, -0.022, 0.036, 0.038, P.STALK, 0.22, 0, 0.18),
      box(0.012, 0.038, 0.012, 0.022, 0.036, 0.038, P.STALK, 0.22, 0, -0.18),
      box(0.018, 0.018, 0.018, -0.027, 0.056, 0.044, P.EYE),
      box(0.018, 0.018, 0.018, 0.027, 0.056, 0.044, P.EYE),
      // Swept forward antennae
      box(0.008, 0.008, 0.072, -0.034, 0.014, 0.072, P.CLAW, -0.18, -0.45, 0),
      box(0.008, 0.008, 0.072, 0.034, 0.014, 0.072, P.CLAW, -0.18, 0.45, 0),
      // Smaller right feeder claw (coastal hermit crabs have an enlarged left waving cheliped)
      shaped(0.034, 0.028, 0.058, 0.044, -0.014, 0.052, P.CRAB, (x, y, z) => [
        x * (z > 0 ? 0.65 : 1),
        y,
        z,
      ]),
    ]);
  },

  // Oversized waving left cheliped claw (PART.CLAW = 12, rolls up via rZ(q, aAct.x) for aAct.x < 0)
  claw: (seed = 0) => {
    const P = hermitCrabPalette(seed);
    return merge([
      box(0.034, 0.032, 0.046, -0.018, -0.006, 0.018, P.CRAB, 0, -0.35, 0.15),
      shaped(0.056, 0.054, 0.078, -0.044, -0.004, 0.062, P.CLAW, (x, y, z) => [
        x * (z > 0 ? 0.72 : 1),
        y * (z > 0 ? 0.78 : 1),
        z,
      ]),
      // Open V-notch ivory pincer tips
      shaped(0.028, 0.022, 0.036, -0.036, -0.016, 0.106, P.CLAW_TIP, (x, y, z) => [
        x * (z > 0 ? 0.35 : 1),
        y * (z > 0 ? 0.5 : 1),
        z,
      ]),
      shaped(0.028, 0.022, 0.038, -0.036, 0.016, 0.102, P.CLAW_TIP, (x, y, z) => [
        x * (z > 0 ? 0.38 : 1),
        y * (z > 0 ? 0.55 : 1) + (z > 0 ? 0.008 : 0),
        z,
      ]),
    ]);
  },

  legFL: (seed = 0) => hermitLeg(-1, true, seed),
  legFR: (seed = 0) => hermitLeg(1, true, seed),
  legBL: (seed = 0) => hermitLeg(-1, false, seed),
  legBR: (seed = 0) => hermitLeg(1, false, seed),

  headAt: [0, 0.076, 0.064],
  clawAt: [-0.046, 0.072, 0.068],
  legFLAt: [-0.056, 0.058, 0.056],
  legFRAt: [0.056, 0.058, 0.056],
  legBLAt: [-0.058, 0.058, 0.014],
  legBRAt: [0.058, 0.058, 0.014],
};

// ============================================================================
// PARKFAUNA.JS RIGS & PIVOT SAMPLES (for TW7 actors/tidewellFauna.js)
// ============================================================================

export function tidewellRigs(seed = 0) {
  const { BODY, WING_L, WING_R, LEGS, NECK, LFL, LFR, LBL, LBR, CLAW } = PART;
  return {
    pelican: rigged([
      [pelican.body(), BODY],
      [pelican.bill(), NECK, pelican.billAt],
      [pelican.wingLeft(), WING_L, pelican.wingLeftAt],
      [pelican.wingRight(), WING_R, pelican.wingRightAt],
    ]),
    skimmer: rigged([
      [skimmer.body(seed), BODY],
      [skimmer.head(seed), NECK, skimmer.headAt],
      [skimmer.wingLeft(seed), WING_L, skimmer.wingLeftAt],
      [skimmer.wingRight(seed), WING_R, skimmer.wingRightAt],
      [skimmer.legs(seed), LEGS, skimmer.legsAt],
    ]),
    hermitCrab: rigged([
      [hermitCrab.body(seed), BODY],
      [hermitCrab.head(seed), NECK, hermitCrab.headAt],
      [hermitCrab.claw(seed), CLAW, hermitCrab.clawAt],
      [hermitCrab.legFL(seed), LFL, hermitCrab.legFLAt],
      [hermitCrab.legFR(seed), LFR, hermitCrab.legFRAt],
      [hermitCrab.legBL(seed), LBL, hermitCrab.legBLAt],
      [hermitCrab.legBR(seed), LBR, hermitCrab.legBRAt],
    ]),
  };
}

// Verified pivot metadata, representative pose tuples, and live time samplers for every D-006 §5 action.
// TW7 can pass `faunaMaterial(true)` so `hermitCrab.actions.hide` (aAct.y = -2) tucks all limbs inside the shell.
export const PIVOT_SAMPLES = {
  pelican: {
    materialTuck: false,
    maxLive: 2,
    pivots: {
      bill: { part: PART.NECK, at: pelican.billAt, channel: 'aAct.x (bill pitch X)' },
      wingLeft: { part: PART.WING_L, at: pelican.wingLeftAt, channel: 'aAct.z (flap Z), aAct.w (fold Y)' },
      wingRight: { part: PART.WING_R, at: pelican.wingRightAt, channel: 'aAct.z (flap Z), aAct.w (fold Y)' },
    },
    actions: {
      pile: {
        time: 'any',
        act: [-0.08, 0, 0, 1],
        pitch: 0,
        roll: 0,
        yOffset: 0,
        sample: (t = 0) => [-0.08 + Math.sin(t * 0.7) * 0.08, 0, 0, 1],
      },
      preen: {
        time: 'day',
        act: [0.64, 0, 0.14, 0.88],
        pitch: 0.06,
        roll: 0,
        yOffset: 0,
        sample: (t = 0) => [0.56 + Math.sin(t * 3.2) * 0.14, 0, 0.1 + Math.sin(t * 6.4) * 0.08, 0.88],
      },
      lift: {
        time: 'any',
        act: [-0.1, 0, 0.62, 0],
        pitch: -0.22,
        roll: 0,
        yOffset: 0,
        sample: (t = 0) => [-0.1, 0, Math.sin(t * 7.5) * 0.72, 0],
      },
    },
  },
  skimmer: {
    materialTuck: false,
    maxLive: 4,
    pivots: {
      head: { part: PART.NECK, at: skimmer.headAt, channel: 'aAct.x (head+bill pitch X)' },
      wingLeft: { part: PART.WING_L, at: skimmer.wingLeftAt, channel: 'aAct.z (flap Z), aAct.w (fold Y)' },
      wingRight: { part: PART.WING_R, at: skimmer.wingRightAt, channel: 'aAct.z (flap Z), aAct.w (fold Y)' },
      legs: { part: PART.LEGS, at: skimmer.legsAt, channel: 'aAct.y (legs tuck X)' },
    },
    actions: {
      skim: {
        time: 'day',
        act: [0.44, 1.28, 0.42, 0],
        pitch: 0.04,
        roll: 0,
        yOffset: 0,
        sample: (t = 0) => [0.44 + Math.sin(t * 2.4) * 0.04, 1.28, 0.34 + Math.sin(t * 8.5) * 0.24, 0],
      },
      bank: {
        time: 'dusk',
        act: [0.06, 1.28, 0.16, 0.15],
        pitch: -0.05,
        roll: 0.48,
        yOffset: 0,
        sample: (t = 0) => [0.06, 1.28, 0.14 + Math.sin(t * 4.5) * 0.12, 0.15],
      },
      roost: {
        time: 'any',
        act: [-0.04, 0, 0, 1],
        pitch: 0,
        roll: 0,
        yOffset: 0,
        sample: (t = 0) => [-0.04 + Math.sin(t * 0.8) * 0.09, 0, 0, 1],
      },
    },
  },
  hermitCrab: {
    materialTuck: true,
    maxLive: 4,
    pivots: {
      head: { part: PART.NECK, at: hermitCrab.headAt, channel: 'aAct.x < 0 (peek up), aAct.y < -1.5 (tuck)' },
      claw: { part: PART.CLAW, at: hermitCrab.clawAt, channel: 'aAct.x < 0 (wave left claw up), aAct.y < -1.5 (tuck)' },
      legFL: { part: PART.LFL, at: hermitCrab.legFLAt, channel: 'aAct.z/w (scuttle), aAct.y < -1.5 (tuck)' },
      legFR: { part: PART.LFR, at: hermitCrab.legFRAt, channel: 'aAct.z/w (scuttle), aAct.y < -1.5 (tuck)' },
      legBL: { part: PART.LBL, at: hermitCrab.legBLAt, channel: 'aAct.z/w (scuttle), aAct.y < -1.5 (tuck)' },
      legBR: { part: PART.LBR, at: hermitCrab.legBRAt, channel: 'aAct.z/w (scuttle), aAct.y < -1.5 (tuck)' },
    },
    actions: {
      wave: {
        time: 'day',
        act: [-0.62, 0, 0, 0],
        pitch: 0,
        roll: 0,
        yOffset: 0,
        sample: (t = 0) => [-Math.max(0, Math.sin(t * 5.2)) * 0.68, 0, 0, 0],
      },
      scuttle: {
        time: 'any',
        act: [-0.1, 0, 1.2, 0.42],
        pitch: 0,
        roll: 0,
        yOffset: 0,
        sample: (t = 0) => [-0.08 - Math.sin(t * 3.0) * 0.06, 0, t * 9.0, 0.42],
      },
      hide: {
        time: 'any',
        act: [0, -2, 0, 0],
        pitch: 0,
        roll: 0,
        yOffset: -0.005,
        sample: () => [0, -2, 0, 0],
      },
    },
  },
};

export function sampleAct(species, action, t = 0) {
  const entry = PIVOT_SAMPLES[species]?.actions?.[action];
  if (!entry) throw new Error(`Unknown tidewell fauna sample: ${species}.${action}`);
  return entry.sample(t);
}
