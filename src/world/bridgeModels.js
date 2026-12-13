/**
 * Halcyon Causeway — Arched Span Procedural Models & Profile Math (T-001)
 *
 * Conventions:
 * - Units in metres; local +X runs along the span from x = 0 to x = SPAN.L (120 m),
 *   centred on z = 0 (width SPAN.W = 18 m across Z).
 * - y = 0 is the flat causeway deck surface at both ends (x = 0 and x = 120),
 *   with exact y = 0 and slope dy/dx = 0 at both seams.
 * - Boat channel clearance is measured from y = 0 to the lowest soffit under the crown
 *   (8.65 m above y = 0, i.e. 9.25 m above sea level WL = -0.6).
 * - Emissive night elements are isolated in `spanGlow()`.
 * - Uses only house helpers (`box`, `cyl`, `merge`, `PI`, `shaped`) with vertex colours.
 *
 * Export         | Approx. Size (X × Y × Z m) | Tris  | Notes
 * ---------------|----------------------------|-------|----------------------------------------------
 * SPAN           | —                          | —     | { L: 120, W: 18, RISE: 9.5, FLAT: 14 }
 * CHANNEL        | —                          | —     | { x0: 38, x1: 82, clearance: 8.55 }
 * deckHeight(x)  | —                          | —     | Smooth cosine rise, level 14 m crown
 * deckSlope(x)   | —                          | —     | Analytic dy/dx for car pitch and camera
 * spanDeck       | 120.0 × 9.8 × 18.0         | 1,968 | 40-strip asphalt, double yellow, lane dashes
 * spanBarriers   | 120.0 × 10.5 × 18.0        | 3,252 | 50-seg chamfered Jersey barriers + planters
 * spanStructure  | 120.0 × 27.6 × 23.8        | 3,084 | Box girder, twin arch ribs, piers, 4 pylons
 * spanLamps      | 110.5 × 15.3 × 17.9        | 1,920 | 20 ornate double-arm lamps (every 12 m)
 * spanGlow       | 110.4 × 21.9 × 23.3        |   816 | Lamp lenses, neon fins, beacons, nav lights
 * TOTAL (5 mesh) | —                          | 11,040| Budget ≤ 12,000
 */

import { box, cyl, merge, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

export const SPAN = { L: 120, W: 18, RISE: 9.5, FLAT: 14 };

// Clear navigable channel between the two main channel pier fenders (fender inner faces at
// x = 36.35 and x = 83.65, leaving 47.3 m face-to-face and a 44 m marked channel).
// Clearance 8.55 m is the lowest arch rib soffit across the entire 14 m crown, measured above y = 0
// (9.15 m above sea level WL = -0.6).
export const CHANNEL = { x0: 38, x1: 82, clearance: 8.55 };

const RAMP = (SPAN.L - SPAN.FLAT) * 0.5; // 53 m eased climb on each side

// Smooth C1 cosine-eased elevation profile: 0 at both ends, SPAN.RISE across the flat crown.
export function deckHeight(x) {
  if (x <= 0 || x >= SPAN.L) return 0;
  if (x >= RAMP && x <= SPAN.L - RAMP) return SPAN.RISE;
  const t = x < RAMP ? x / RAMP : (SPAN.L - x) / RAMP;
  return SPAN.RISE * 0.5 * (1 - Math.cos(PI * t));
}

// Analytic derivative dy/dx of deckHeight(x) for vehicle pitch and camera tilt.
export function deckSlope(x) {
  if (x <= 0 || x >= SPAN.L) return 0;
  if (x >= RAMP && x <= SPAN.L - RAMP) return 0;
  if (x < RAMP) {
    const t = x / RAMP;
    return (SPAN.RISE * 0.5 * PI / RAMP) * Math.sin(PI * t);
  }
  const u = (SPAN.L - x) / RAMP;
  return -(SPAN.RISE * 0.5 * PI / RAMP) * Math.sin(PI * u);
}

// ---------------------------------------------------------------------------
// Internal geometry helpers (built exclusively on `shaped`, `box`, `cyl`)
// ---------------------------------------------------------------------------

// A strip from x0 to x1 whose top/bottom follow yFn(x) exactly at both ends, so
// consecutive strips share identical seam coordinates with zero steps or gaps.
function deckStrip(x0, x1, yOff, h, z, w, hex, yFn = deckHeight) {
  const dx = x1 - x0;
  const mx = (x0 + x1) * 0.5;
  const y0 = yFn(x0) + yOff;
  const y1 = yFn(x1) + yOff;
  return shaped(dx, h, w, mx, 0, z, hex, (lx, ly, lz) => [
    lx,
    ly + (lx < 0 ? y0 : y1),
    lz,
  ]);
}

// Trapezoidal cross-section strip along X following yFn(x): width wBot at bottom,
// wTop at top, shifted by zShiftTop at top (for asymmetric Jersey barrier flares).
function profileStrip(x0, x1, yBotOff, h, zCenter, wBot, wTop, zShiftTop, hex, yFn = deckHeight) {
  const dx = x1 - x0;
  const mx = (x0 + x1) * 0.5;
  const y0 = yFn(x0) + yBotOff + h * 0.5;
  const y1 = yFn(x1) + yBotOff + h * 0.5;
  const kTop = wTop / wBot;
  return shaped(dx, h, wBot, mx, 0, zCenter, hex, (lx, ly, lz) => [
    lx,
    ly + (lx < 0 ? y0 : y1),
    ly > 0 ? lz * kTop + zShiftTop : lz,
  ]);
}

// Underside curve of the twin steel arch ribs between the channel pier faces (x = 35.4..84.6).
// Level at y = 8.55 m across the full 14 m flat crown, curving smoothly down to y = 4.4 m at the piers.
const ARCH_X0 = 35.4;
const ARCH_X1 = 84.6;
const ARCH_MID = SPAN.L * 0.5;
const ARCH_FLAT_HALF = SPAN.FLAT * 0.5; // 7 m
const ARCH_SHOULDER = (ARCH_X1 - ARCH_X0) * 0.5 - ARCH_FLAT_HALF; // 17.6 m
const ARCH_SOFFIT_CROWN = 8.55;

function archSoffitY(x) {
  const d = Math.max(0, Math.abs(x - ARCH_MID) - ARCH_FLAT_HALF);
  const s = d / ARCH_SHOULDER;
  return ARCH_SOFFIT_CROWN - 4.15 * s * s;
}

// ---------------------------------------------------------------------------
// Palette (80s coastal Art-Deco concrete, pastel teal/coral accents, neon)
// ---------------------------------------------------------------------------
const C_ASPHALT = '#2a2a33';
const C_YELLOW = '#ffd35c';
const C_WHITE = '#f4eef7';
const C_JOINT = '#3e3b4a';

const C_BARRIER = '#cfcac0';
const C_BARRIER_BASE = '#c2bcb2';
const C_PLANTER = '#e8c4b8';
const C_SOIL = '#3c2e26';
const C_LEAF_A = '#2e8c60';
const C_LEAF_B = '#42ad78';
const C_BLOOM = '#ff6fa5';

const C_GIRDER = '#dfd6c9';
const C_PIER = '#e7dac8';
const C_PIER_DARK = '#cfc2b0';
const C_TEAL = '#27c9bf';
const C_MINT = '#a5e6cf';
const C_PINK = '#ff7eb6';
const C_STEEL = '#21989b';
const C_FENDER = '#c9bfb2';
const C_RUBBER = '#1f1e28';
const C_TIMBER = '#7c5d42';
const C_POLE = '#3b3350';

const C_GLOW_LAMP = '#ffe8ae';
const C_GLOW_CYAN = '#18f0ff';
const C_GLOW_PINK = '#ff2bd1';
const C_GLOW_RED = '#ff2030';
const C_GLOW_NAV = '#28c4ff';

// ---------------------------------------------------------------------------
// 1. spanDeck(): road surface, double yellow centre, dashed lane dividers
// ---------------------------------------------------------------------------
export function spanDeck() {
  const parts = [];
  const N = 40;
  const dx = SPAN.L / N; // 3.0 m per strip

  for (let i = 0; i < N; i++) {
    const x0 = i * dx;
    const x1 = (i + 1) * dx;
    const y0 = deckHeight(x0);
    const y1 = deckHeight(x1);

    // Asphalt road slab: top sits exactly at y = deckHeight(x)
    parts.push(deckStrip(x0, x1, -0.15, 0.30, 0, SPAN.W, C_ASPHALT));

    // Double yellow centre lines flanking the narrow central median
    for (const z of [-0.52, 0.52]) {
      parts.push(deckStrip(x0, x1, 0.014, 0.024, z, 0.17, C_YELLOW));
    }

    // Dashed white lane dividers (2 lanes each way): every alternate strip
    if (i % 2 === 0) {
      const da = x0 + 0.25;
      const db = x1 - 0.25;
      // Interpolate linearly on the asphalt strip chord so the dash stays strictly above the slab
      const ya = y0 + (y1 - y0) * ((da - x0) / dx);
      const yb = y0 + (y1 - y0) * ((db - x0) / dx);
      for (const z of [-4.25, 4.25]) {
        parts.push(shaped(db - da, 0.022, 0.20, (da + db) * 0.5, 0, z, C_WHITE, (lx, ly, lz) => [
          lx,
          ly + (lx < 0 ? ya : yb) + 0.015,
          lz,
        ]));
      }
    }
  }

  // Steel expansion joints at both ends and above the two main channel piers
  for (const xj of [0.16, 34, 86, SPAN.L - 0.16]) {
    const y = deckHeight(xj);
    const tilt = Math.atan(deckSlope(xj));
    parts.push(box(0.28, 0.03, SPAN.W - 1.5, xj, y + 0.006, 0, C_JOINT, 0, 0, tilt));
  }

  return merge(parts);
}

// ---------------------------------------------------------------------------
// 2. spanBarriers(): chamfered segmented Jersey barriers + central median & planters
// ---------------------------------------------------------------------------
export function spanBarriers() {
  const parts = [];

  // Outer Jersey barriers in 50 segmented ~2.4 m pieces along both edges (z = ±8.65)
  const N = 50;
  const step = SPAN.L / N; // 2.4 m
  for (let i = 0; i < N; i++) {
    // Keep exact x = 0 and x = L at the outer ends; subtle 0.06 m reveal joint between segments
    const x0 = i === 0 ? 0 : i * step + 0.03;
    const x1 = i === N - 1 ? SPAN.L : (i + 1) * step - 0.03;

    for (const side of [-1, 1]) {
      const zBase = side * 8.65; // outer face at ±9.00, inner road toe at ±8.30
      // Lower flared concrete plinth (height 0.36 m, base 0.70 m -> upper 0.44 m, outer face vertical)
      parts.push(profileStrip(x0, x1, 0, 0.36, zBase, 0.70, 0.44, side * 0.13, C_BARRIER_BASE));
      // Upper chamfered Jersey wall (height 0.64 m, base 0.44 m -> top cap 0.26 m)
      parts.push(profileStrip(x0, x1, 0.36, 0.64, zBase + side * 0.13, 0.44, 0.26, side * 0.04, C_BARRIER));
    }
  }

  // Central low chamfered median curb from x = 6 to x = 114 (24 segments of 4.5 m)
  const medStart = 6;
  const medEnd = SPAN.L - 6;
  const medN = 24;
  const medStep = (medEnd - medStart) / medN;
  for (let i = 0; i < medN; i++) {
    const x0 = medStart + i * medStep;
    const x1 = medStart + (i + 1) * medStep;
    parts.push(profileStrip(x0, x1, 0, 0.34, 0, 0.68, 0.50, 0, C_BARRIER));
  }

  // Tapered bullnose end caps at both ends of the central median
  for (const dir of [-1, 1]) {
    const xBase = dir < 0 ? medStart : medEnd;
    const xTip = xBase + dir * 1.4;
    const x0 = Math.min(xBase, xTip);
    const x1 = Math.max(xBase, xTip);
    const y0 = deckHeight(x0);
    const y1 = deckHeight(x1);
    parts.push(shaped(x1 - x0, 0.34, 0.68, (x0 + x1) * 0.5, 0, 0, C_BARRIER_BASE, (lx, ly, lz) => {
      const isTip = (dir < 0 && lx < 0) || (dir > 0 && lx > 0);
      const yDeck = lx < 0 ? y0 : y1;
      const hScale = isTip ? 0.35 : 1.0;
      const wScale = (isTip ? 0.45 : 1.0) * (ly > 0 ? 0.74 : 1.0);
      return [lx, yDeck + (ly + 0.17) * hScale, lz * wScale];
    }));
  }

  // Small Art-Deco planters spaced every 12 m along the central median (9 planters)
  for (let xp = 12; xp <= SPAN.L - 12; xp += 12) {
    const y = deckHeight(xp);
    const tilt = Math.atan(deckSlope(xp));
    // Pastel coral planter surround & soil bed resting on the median
    parts.push(box(2.0, 0.24, 0.64, xp, y + 0.44, 0, C_PLANTER, 0, 0, tilt));
    parts.push(box(1.72, 0.06, 0.44, xp, y + 0.55, 0, C_SOIL, 0, 0, tilt));
    // Chunky tropical low-poly foliage + bright coastal hibiscus accent
    parts.push(shaped(0.85, 0.42, 0.48, xp - 0.32, y + 0.76, 0, C_LEAF_A, (lx, ly, lz) => [
      lx * (ly > 0 ? 1.35 : 0.65),
      ly,
      lz * (ly > 0 ? 1.25 : 0.65),
    ]));
    parts.push(shaped(0.85, 0.46, 0.46, xp + 0.32, y + 0.78, 0, C_LEAF_B, (lx, ly, lz) => [
      lx * (ly > 0 ? 1.3 : 0.65),
      ly,
      lz * (ly > 0 ? 1.2 : 0.65),
    ]));
    parts.push(box(0.24, 0.18, 0.24, xp, y + 0.90, 0, C_BLOOM, 0.2, 0.4, tilt));
  }

  return merge(parts);
}

// ---------------------------------------------------------------------------
// 3. spanStructure(): concrete box girder, twin steel arch ribs, channel piers,
//    waterline fenders, approach piers, and 4 stepped Art-Deco pylons
// ---------------------------------------------------------------------------
export function spanStructure() {
  const parts = [];

  // 3a. Shallow trapezoidal concrete box girder running full span under the deck slab.
  // Deck slab bottom is at deckHeight(x) - 0.30; girder runs -0.30 down to -0.78
  // (0.78 m girder soffit at y = 8.72 m under the crown; arch ribs sit cleanly below at 8.55 m).
  const N = 40;
  const dx = SPAN.L / N;
  for (let i = 0; i < N; i++) {
    const x0 = i * dx;
    const x1 = (i + 1) * dx;
    parts.push(profileStrip(x0, x1, -0.78, 0.48, 0, 12.6, 17.8, 0, C_GIRDER));
    // Art-Deco pastel teal fascia cornice band along both cantilevered outer edges
    for (const side of [-1, 1]) {
      parts.push(deckStrip(x0, x1, -0.22, 0.24, side * 9.06, 0.22, C_TEAL));
    }
  }

  // 3b. Twin arched steel box ribs spanning the boat channel (x = 35.4 to 84.6) at z = ±6.2
  const archN = 20;
  const adx = (ARCH_X1 - ARCH_X0) / archN;
  const ribH = 0.50;
  for (let i = 0; i < archN; i++) {
    const x0 = ARCH_X0 + i * adx;
    const x1 = ARCH_X0 + (i + 1) * adx;
    const yb0 = archSoffitY(x0);
    const yb1 = archSoffitY(x1);
    const yt0 = Math.min(deckHeight(x0) - 0.34, yb0 + ribH);
    const yt1 = Math.min(deckHeight(x1) - 0.34, yb1 + ribH);
    for (const zRib of [-6.2, 6.2]) {
      parts.push(shaped(adx, 1, 0.92, (x0 + x1) * 0.5, 0, zRib, C_STEEL, (lx, ly, lz) => {
        const yBot = lx < 0 ? yb0 : yb1;
        const yTop = lx < 0 ? yt0 : yt1;
        return [lx, ly < 0 ? yBot : yTop, lz];
      }));
    }
  }

  // Vertical steel spandrel columns transferring deck girder load onto the arch ribs
  for (const xs of [39, 43.5, 48, 72, 76.5, 81]) {
    const yBot = archSoffitY(xs) + ribH - 0.08;
    const yTop = deckHeight(xs) - 0.72;
    const h = yTop - yBot;
    if (h > 0.2) {
      for (const zRib of [-6.2, 6.2]) {
        parts.push(box(0.55, h, 0.72, xs, (yBot + yTop) * 0.5, zRib, C_STEEL));
      }
    }
  }

  // Transverse bracing struts tucked cleanly between the twin ribs (never lower than soffit)
  for (const xb of [41, 49, 60, 71, 79]) {
    const yStrut = archSoffitY(xb) + 0.24;
    parts.push(box(0.45, 0.32, 11.6, xb, yStrut, 0, C_PIER_DARK));
  }

  // 3c. Two monumental main channel piers at x = 34 and x = 86 (seabed y = -6 to girder)
  const SEA_BED = -6.0;
  for (const xp of [34, 86]) {
    const yDeck = deckHeight(xp);
    const yCapTop = yDeck - 0.78; // underside of box girder at x = 34 / 86 (~6.05 m)
    const capH = 1.0;
    const yColTop = yCapTop - capH;
    const colH = yColTop - SEA_BED;

    // Pier hammerhead cap beam carrying the deck girder and pylon flanks
    parts.push(box(3.2, capH, 21.8, xp, yCapTop - capH * 0.5, 0, C_PIER));
    // Twin heavy concrete pier shafts under the arch lines
    for (const zCol of [-6.2, 6.2]) {
      parts.push(box(2.8, colH, 3.4, xp, SEA_BED + colH * 0.5, zCol, C_PIER));
      // Arch-springing concrete haunch bracket facing the boat channel
      const inward = xp < ARCH_MID ? 1 : -1;
      parts.push(shaped(1.6, 1.8, 2.2, xp + inward * 1.4, 4.4, zCol, C_PIER_DARK, (lx, ly, lz) => {
        const atInner = (inward > 0 && lx > 0) || (inward < 0 && lx < 0);
        return [lx, atInner && ly < 0 ? ly + 0.9 : ly, lz];
      }));
    }
    // Central recessed concrete web wall tying the twin shafts with a teal Art-Deco band
    parts.push(box(1.5, colH - 0.6, 9.2, xp, SEA_BED + (colH - 0.6) * 0.5, 0, C_PIER_DARK));
    parts.push(box(1.72, 0.45, 9.4, xp, 2.6, 0, C_TEAL));

    // Waterline marine fender block wrapping the pier (y = -1.7 to +0.05)
    // X span: [xp - 2.35, xp + 2.35] -> inner faces at x = 36.35 and x = 83.65 (47.3 m clear)
    parts.push(box(4.7, 1.75, 19.4, xp, -0.825, 0, C_FENDER));
    // Pointed north and south cutwater noses
    for (const zDir of [-1, 1]) {
      parts.push(shaped(4.7, 1.75, 2.2, xp, -0.825, zDir * 10.8, C_FENDER, (lx, ly, lz) => {
        const isTip = (zDir > 0 && lz > 0) || (zDir < 0 && lz < 0);
        return [isTip ? lx * 0.25 : lx, ly, lz];
      }));
    }
    // Dark marine rubber rub-rails encircling the fender block at waterline
    parts.push(box(4.92, 0.26, 19.6, xp, -0.35, 0, C_RUBBER));
    parts.push(box(4.92, 0.26, 19.6, xp, -1.05, 0, C_RUBBER));
    // Vertical timber fender piles on the channel-facing side
    const chanFace = xp + (xp < ARCH_MID ? 2.42 : -2.42);
    for (const zPile of [-7.6, -3.8, 0, 3.8, 7.6]) {
      parts.push(box(0.28, 1.9, 0.38, chanFace, -0.80, zPile, C_TIMBER));
    }
  }

  // 3d. Two slimmer approach piers at x = 15 and x = 105 so the side ramps sit solidly on the sea bed
  for (const xp of [15, 105]) {
    const yTop = deckHeight(xp) - 0.80;
    const h = yTop - SEA_BED;
    parts.push(box(2.2, 0.65, 15.6, xp, yTop - 0.325, 0, C_PIER));
    for (const zCol of [-5.2, 5.2]) {
      parts.push(box(1.9, h - 0.65, 2.2, xp, SEA_BED + (h - 0.65) * 0.5, zCol, C_PIER));
      parts.push(box(2.3, 1.1, 2.6, xp, -0.8, zCol, C_FENDER));
    }
  }

  // 3e. Four stepped Art-Deco landmark pylons (~14 m above the deck at x = 34 and x = 86, z = ±10.35)
  for (const xp of [34, 86]) {
    const yDeck = deckHeight(xp); // 6.83 m
    for (const side of [-1, 1]) {
      const zp = side * 10.35; // inner face clear of the z = ±9.00 barrier edge
      // Substructure pedestal down into the sea bed
      const subH = yDeck - SEA_BED;
      parts.push(box(2.7, subH, 2.5, xp, SEA_BED + subH * 0.5, zp, C_PIER_DARK));

      // Tier 1: broad fluted Art-Deco base shaft (deck to deck + 6.4 m)
      parts.push(box(2.35, 6.4, 2.2, xp, yDeck + 3.2, zp, C_PIER));
      parts.push(box(2.55, 0.45, 2.4, xp, yDeck + 6.4, zp, C_TEAL));

      // Tier 2: middle setback tower (deck + 6.4 to +10.6 m)
      parts.push(box(1.78, 4.2, 1.70, xp, yDeck + 8.5, zp, C_MINT));
      parts.push(box(1.96, 0.38, 1.88, xp, yDeck + 10.6, zp, C_PINK));

      // Tier 3: slender crown shaft (deck + 10.6 to +13.4 m)
      parts.push(box(1.18, 2.8, 1.14, xp, yDeck + 12.0, zp, C_PIER));

      // Stepped pyramidal Art-Deco crown cap (deck + 13.4 to +14.25 m)
      parts.push(shaped(1.24, 0.85, 1.20, xp, yDeck + 13.825, zp, C_TEAL, (lx, ly, lz) => [
        lx * (ly > 0 ? 0.32 : 1),
        ly,
        lz * (ly > 0 ? 0.32 : 1),
      ]));

      // Structural vertical backing fins on ±X and outer Z faces (neon strips mount onto these)
      parts.push(box(2.68, 9.6, 0.28, xp, yDeck + 5.8, zp, C_PIER_DARK));
      parts.push(box(0.32, 10.8, 0.44, xp, yDeck + 6.6, zp + side * 0.96, C_PIER_DARK));

      // Slim aircraft warning light mast on pylon peak
      parts.push(box(0.14, 0.55, 0.14, xp, yDeck + 14.52, zp, C_POLE));
    }
  }

  return merge(parts);
}

// ---------------------------------------------------------------------------
// 4. spanLamps(): ornate double-arm street lamps every 12 m on both sides
// ---------------------------------------------------------------------------
const LAMP_XS = [6, 18, 30, 42, 54, 66, 78, 90, 102, 114];

export function spanLamps() {
  const parts = [];

  for (const xl of LAMP_XS) {
    const yBase = deckHeight(xl) + 0.98; // sits cleanly atop the outer Jersey barrier cap
    for (const side of [-1, 1]) {
      const zl = side * 8.78;
      const inward = -side; // towards the carriageway

      // Art-Deco stepped cast base plinth
      parts.push(shaped(0.42, 0.42, 0.36, xl, yBase + 0.21, zl, C_POLE, (lx, ly, lz) => [
        lx * (ly > 0 ? 0.65 : 1),
        ly,
        lz * (ly > 0 ? 0.65 : 1),
      ]));

      // Tapered 6-sided vertical lamp column (height 5.2 m)
      parts.push(cyl(0.075, 0.125, 5.2, 6, xl, yBase + 3.0, zl, C_POLE));

      // Decorative Art-Deco teal collar & top spear finial
      parts.push(box(0.28, 0.20, 0.28, xl, yBase + 5.64, zl, C_TEAL));

      // Sweeping twin double arms reaching ±X and angling slightly inward over the lanes
      for (const armDir of [-1, 1]) {
        parts.push(box(1.18, 0.10, 0.11, xl + armDir * 0.51, yBase + 5.78, zl + inward * 0.24, C_POLE, 0, -armDir * inward * 0.42, armDir * 0.32));
        // Retro Art-Deco domed hood housing at each arm tip (lens goes in spanGlow)
        parts.push(shaped(0.46, 0.18, 0.34, xl + armDir * 1.02, yBase + 5.96, zl + inward * 0.48, C_TEAL, (lx, ly, lz) => [
          lx * (ly > 0 ? 0.62 : 1),
          ly,
          lz * (ly > 0 ? 0.62 : 1),
        ]));
      }
    }
  }

  return merge(parts);
}

// ---------------------------------------------------------------------------
// 5. spanGlow(): emissive-only mesh (lamp heads, neon fins, aircraft beacons,
//    and blue waterline navigation lights marking the boat channel)
// ---------------------------------------------------------------------------
export function spanGlow() {
  const parts = [];

  // 5a. Warm glowing lamp heads under every double-arm street lamp hood (40 heads)
  for (const xl of LAMP_XS) {
    const yBase = deckHeight(xl) + 0.98;
    for (const side of [-1, 1]) {
      const zl = side * 8.78;
      const inward = -side;
      for (const armDir of [-1, 1]) {
        parts.push(box(0.36, 0.12, 0.24, xl + armDir * 1.02, yBase + 5.83, zl + inward * 0.48, C_GLOW_LAMP));
      }
    }
  }

  // 5b. Art-Deco pylon vertical neon fins, glowing crown collars & red aircraft warning beacons
  for (const xp of [34, 86]) {
    const yDeck = deckHeight(xp);
    for (const side of [-1, 1]) {
      const zp = side * 10.35;
      // Twin cyan vertical neon fins on the east & west faces of each pylon
      parts.push(box(0.12, 9.2, 0.14, xp - 1.38, yDeck + 5.8, zp, C_GLOW_CYAN));
      parts.push(box(0.12, 9.2, 0.14, xp + 1.38, yDeck + 5.8, zp, C_GLOW_CYAN));
      // Tall hot-magenta neon spine fin on the outer sea-facing side
      parts.push(box(0.16, 10.4, 0.16, xp, yDeck + 6.6, zp + side * 1.24, C_GLOW_PINK));
      // Horizontal glowing cyan accent collar under the stepped crown
      parts.push(box(1.30, 0.16, 1.26, xp, yDeck + 13.34, zp, C_GLOW_CYAN));
      // Red aircraft obstruction warning light at the pylon peak (~21.7 m above y = 0)
      parts.push(box(0.26, 0.26, 0.26, xp, yDeck + 14.90, zp, C_GLOW_RED));
    }
  }

  // 5c. Small blue marine navigation lights bolted flush onto the channel-facing fender corners
  for (const xp of [34, 86]) {
    const chanX = xp + (xp < ARCH_MID ? 2.45 : -2.45);
    // Four nav lights per channel pier along the flat channel face (z = -9.7..+9.7) at the waterline
    for (const zn of [-9.3, -4.5, 4.5, 9.3]) {
      parts.push(box(0.24, 0.26, 0.24, chanX, 0.02, zn, C_GLOW_NAV));
    }
  }

  return merge(parts);
}
