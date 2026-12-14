/**
 * Neon Coast — Hero car procedural models, part 2 (asset pack A1)
 *
 * Close-up models for the traffic types that still use Kenney kit models or the old original stand-ins:
 * hatch, pickup, suv, van, delivery, icecream, bus, garbage, ambulance. Nothing imports this file yet:
 * wiring is a separate task (add the exports to `HERO` in vehicles/heroCars.js).
 *
 * Conventions (same as vehicles/heroCarModels.js, so heroCars.js can use these unchanged):
 * - Metres; y = 0 is the road (bottom of the tyres); +Z is forward; centred on x = 0; +X is the driver's
 *   (left) side, -X the kerb side (serving hatch, bus doors, sliding door).
 * - Each vehicle exports { body(seed), wheel(), wheelAt: [FL, FR, RL, RR], steerFront, glow(), lights, variants }.
 * - `#ffffff` only on repaintable body panels (the game tints pure white per car); everything else keeps
 *   its own colour. Liveries that must not be repainted (ambulance stripe, bus window band, ice-cream
 *   cream band) use fixed colours.
 * - `wheel()` is ONE wheel centred at the origin with its axle along X, symmetric across ±X so the same mesh
 *   works on both sides. `wheelAt[0][1]` is the rolling radius.
 * - Emissive lenses (lamps, beacons, the bus destination board, the ice-cream hatch light) are only in
 *   `glow()`; housings stay in `body()`. Roof beacons sit above y = 1.5, like the taxi sign, so
 *   heroCars.js's signParts() trick can lift them into the close-up body if wanted.
 * - `body(seed)`: seed 0 is the default look; `seed % variants` picks the structural variant (bed load,
 *   roof rack, panel van, livery), and the seed also drives colour picks. Same seed, same geometry.
 * - All designs are original 80s silhouettes: no real makes, models, liveries, logos or emblems (the
 *   ambulance uses an invented pulse-line roundel, not a protected sign).
 * - Built only from house helpers (`box`, `cyl`, `shaped`, `merge`, plus `tint` on an icosahedron for the
 *   ice-cream scoops), with vertex colours.
 *
 * Export    | Full Size W × H × L (m) | Body tris (seed 0 / max) | Wheel tris | Glow tris | Budget body / wheel
 * ----------|-------------------------|--------------------------|------------|-----------|--------------------
 * hatch     | 1.94 × 1.50 × 4.23      | 1,212 / 1,260            | 248        | 132       | ≤ 3,500 / ≤ 300
 * pickup    | 2.22 × 1.75 × 4.59      | 1,308 / 1,600            | 292        | 156       | ≤ 3,500 / ≤ 300
 * suv       | 2.34 × 1.84 × 4.48      | 1,728 / 2,156            | 292        | 176       | ≤ 3,500 / ≤ 300
 * van       | 2.34 × 1.96 × 4.39      | 1,176 / 1,392            | 276        | 108       | ≤ 3,500 / ≤ 300
 * delivery  | 2.26 × 2.84 × 4.76      | 1,544 / 1,556            | 276        | 248       | ≤ 3,500 / ≤ 300
 * icecream  | 2.15 × 4.69 × 5.51      | 2,284 / 2,284            | 276        | 176       | ≤ 3,500 / ≤ 300
 * bus       | 2.57 × 3.31 × 11.07     | 1,560 / 1,560            | 276        | 180       | ≤ 5,000 / ≤ 300
 * garbage   | 2.40 × 2.96 × 5.16      | 1,824 / 1,848            | 276        | 236       | ≤ 5,000 / ≤ 300
 * ambulance | 2.14 × 2.87 × 4.83      | 1,716 / 1,716            | 276        | 216       | ≤ 3,500 / ≤ 300
 */

import * as THREE from 'three';
import { box, cyl, merge, tint, rng, PI } from '../core/util.js';
import { shaped } from './models.js';

// ---------------------------------------------------------------------------
// Palette (`PAINT` is pure white so the instance colour paints it)
// ---------------------------------------------------------------------------
const PAINT = '#ffffff';
const GLASS = '#18202e';
const TRIM = '#191822';
const BUMPER = '#22212d';
const GRILLE = '#111118';
const WELL = '#0b0b10';
const CHROME = '#cdd2dc';
const ALLOY = '#c1c6d2';
const HUB_DARK = '#292b36';
const STEEL = '#585d6a';
const TYRE = '#0e0e14';
const TYRE_SIDE = '#191922';
const PLATE = '#e8e2d2';
const SEAM = '#2d2b38';
const CREAM = '#fbf7f0';
const BEDLINER = '#24232c';
const INTERIOR = '#1c1a24';
const TREAD = '#8e93a0';      // diamond-plate steps and steel bumpers
const ROOFGREY = '#d8dbe2';
const OFFWHITE = '#f6f8fa';   // white details that must NOT take the paint

const GLOW_HEAD = '#fff8dc';
const GLOW_TAIL = '#ff142c';
const GLOW_AMBER = '#ff9c18';
const GLOW_REV = '#e6eef8';
const GLOW_RED = '#ff2244';
const GLOW_WHITE = '#f4f8ff';
const GLOW_SIGN = '#ffb000';

// ---------------------------------------------------------------------------
// Seeds and small helpers
// ---------------------------------------------------------------------------
const variant = (seed, n) => ((Math.floor(seed) % n) + n) % n;
const seeded = (seed, salt) => rng((Math.floor(seed) * 977 + salt) >>> 0);
const pick = (R, arr) => arr[Math.floor(R() * arr.length) % arr.length];
const both = (f) => [f(1), f(-1)];

// ---------------------------------------------------------------------------
// Wheels: symmetric across ±X, axle along X, 16-segment tyre so the bottom touches y = 0 cleanly
// ---------------------------------------------------------------------------
// 'square4' (hatch: flat disc with four square ports, 248 tris) · 'spoke5' (pickup/suv: five-slot steel,
// 292) · 'steel' (vans: painted steel with a chrome dog-dish cap, 276) · 'truck' (bus/garbage: deep
// dish with a lug ring, 276)
function makeWheel(r, w, style, rim = ALLOY) {
  const parts = [
    cyl(r, r, w * 0.78, 16, 0, 0, 0, TYRE, 0, PI / 2),
    cyl(r * 0.91, r * 0.91, w, 16, 0, 0, 0, TYRE_SIDE, 0, PI / 2),
  ];
  if (style === 'square4') {
    parts.push(cyl(r * 0.64, r * 0.64, w * 1.02, 12, 0, 0, 0, rim, 0, PI / 2));
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + PI / 4;
      parts.push(box(w * 1.05, r * 0.17, r * 0.17, 0, Math.sin(a) * r * 0.37, Math.cos(a) * r * 0.37, HUB_DARK, a, 0, 0));
    }
    parts.push(cyl(r * 0.15, r * 0.15, w * 1.09, 6, 0, 0, 0, CHROME, 0, PI / 2));
  } else if (style === 'spoke5') {
    parts.push(
      cyl(r * 0.66, r * 0.66, w * 1.02, 12, 0, 0, 0, rim, 0, PI / 2),
      cyl(r * 0.56, r * 0.56, w * 1.035, 8, 0, 0, 0, HUB_DARK, 0, PI / 2),
    );
    for (let i = 0; i < 5; i++) {
      const a = (i * PI * 2) / 5, rad = r * 0.3;
      parts.push(box(w * 1.06, r * 0.15, r * 0.52, 0, Math.sin(a) * rad, Math.cos(a) * rad, rim, -a, 0, 0));
    }
    parts.push(cyl(r * 0.17, r * 0.17, w * 1.09, 6, 0, 0, 0, CHROME, 0, PI / 2));
  } else if (style === 'steel') {
    parts.push(
      cyl(r * 0.64, r * 0.64, w * 1.02, 12, 0, 0, 0, rim, 0, PI / 2),
      cyl(r * 0.4, r * 0.4, w * 1.04, 10, 0, 0, 0, CHROME, 0, PI / 2),
    );
    // three short bars poke through the cap as six wheel nuts
    for (let i = 0; i < 3; i++) parts.push(box(w * 1.08, r * 0.07, r * 0.6, 0, 0, 0, HUB_DARK, (i * PI) / 3, 0, 0));
    parts.push(cyl(r * 0.13, r * 0.13, w * 1.1, 6, 0, 0, 0, CHROME, 0, PI / 2));
  } else {
    parts.push(
      cyl(r * 0.7, r * 0.7, w, 12, 0, 0, 0, rim, 0, PI / 2),
      cyl(r * 0.56, r * 0.56, w * 1.02, 8, 0, 0, 0, HUB_DARK, 0, PI / 2),
      cyl(r * 0.34, r * 0.34, w * 1.06, 8, 0, 0, 0, rim, 0, PI / 2),
    );
    for (let i = 0; i < 3; i++) parts.push(box(w * 1.09, r * 0.06, r * 0.5, 0, 0, 0, CHROME, (i * PI) / 3, 0, 0));
  }
  return merge(parts);
}

// Flat-ended sheared pillar from (x0, y0, z0) to (x1, y1, z1); caps stay horizontal so pillars meet the roof
// and the waist flush.
function pillar(x0, y0, z0, x1, y1, z1, tx, tz, hex) {
  const h = y1 - y0;
  const dx = (x1 - x0) * 0.5, dz = (z1 - z0) * 0.5;
  return shaped(tx, h, tz, (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5, hex, (lx, ly, lz) => [
    lx + (ly > 0 ? dx : -dx), ly, lz + (ly > 0 ? dz : -dz),
  ]);
}

// Open wheel arch: a five-segment painted brow, the fender crown above it, corner spandrels and a dark
// liner, so turning wheels sit inside a real cut-out.
function addWheelArch(parts, { side, zc, rw, rArch, halfW, depth, yTop, flare }) {
  const xMid = side * (halfW - depth * 0.5), xInner = side * (halfW - depth);
  const segs = 5, lipThick = 0.072, lipW = depth * 0.56 + flare;
  const lipX = side * (halfW + flare * 0.5 - lipW * 0.5 + 0.005);
  for (let i = 0; i < segs; i++) {
    const am = ((i + 0.5) / segs) * PI, rc = rArch + lipThick * 0.42;
    const segLen = 2 * rc * Math.sin(PI / (segs * 2)) + 0.025;
    parts.push(box(lipW, lipThick, segLen, lipX, rw + rc * Math.sin(am), zc + rc * Math.cos(am), PAINT, PI * 0.5 - am, 0, 0));
  }
  const archTopY = rw + rArch + lipThick * 0.35;
  if (yTop > archTopY + 0.01) {
    const h = yTop - archTopY;
    parts.push(box(depth, h, rArch * 2.04, xMid, archTopY + h * 0.5, zc, PAINT));
  }
  const spH = Math.max(0.14, yTop - (rw + rArch * 0.48)), spY = yTop - spH * 0.5;
  for (const dir of [-1, 1]) {
    parts.push(shaped(depth, spH, rArch * 0.36, xMid, spY, zc + dir * rArch * 0.86, PAINT, (lx, ly, lz) => {
      const towardArch = (dir > 0 && lz < 0) || (dir < 0 && lz > 0);
      return [lx, towardArch && ly < 0 ? ly + spH * 0.55 : ly, lz];
    }));
  }
  const wellH = rArch + 0.08;
  parts.push(
    box(0.05, wellH, rArch * 1.9, xInner, rw + wellH * 0.5 - 0.14, zc, WELL),
    box(depth - 0.04, 0.04, rArch * 1.04, side * (halfW - depth * 0.54), rw + rArch - 0.015, zc, WELL),
  );
}

// Lower body between yBot and yBelt with the four wheel openings cut out: a narrow inner tub (clear of the
// steered front tyres), the outer sill and overhang panels, and the arches.
function addChassisZones(parts, { halfW, depth, yBot, yBelt, zFront, zRear, zFA, zRA, rw, rArchF, rArchR, flare = 0.05 }) {
  const h = yBelt - yBot, yMid = (yBot + yBelt) * 0.5, innerW = (halfW - depth) * 2, fullL = zFront - zRear;
  parts.push(
    box(innerW, h, fullL - 0.14, 0, yMid, (zFront + zRear) * 0.5, PAINT),
    box(innerW + 0.16, 0.07, fullL - 0.3, 0, yBot + 0.02, (zFront + zRear) * 0.5, WELL),
  );
  const zMid0 = zRA + rArchR, zMid1 = zFA - rArchF, midL = zMid1 - zMid0;
  const fOverL = zFront - (zFA + rArchF), rOverL = zRA - rArchR - zRear;
  for (const side of [-1, 1]) {
    const xo = side * (halfW - depth * 0.5);
    parts.push(
      shaped(depth, h, midL, xo, yMid, (zMid0 + zMid1) * 0.5, PAINT, (lx, ly, lz) => [lx - (ly < 0 ? side * 0.035 : 0), ly, lz]),
      box(0.06, 0.09, midL + 0.02, side * (halfW - 0.03), yBot + 0.04, (zMid0 + zMid1) * 0.5, TRIM),
    );
    if (fOverL > 0.05) {
      parts.push(shaped(depth, h, fOverL, xo, yMid, zFA + rArchF + fOverL * 0.5, PAINT, (lx, ly, lz) => [
        lx - (lz > 0 ? side * 0.035 : 0) - (ly < 0 ? side * 0.03 : 0), ly + (lz > 0 && ly < 0 ? 0.05 : 0), lz,
      ]));
    }
    if (rOverL > 0.05) {
      parts.push(shaped(depth, h, rOverL, xo, yMid, zRear + rOverL * 0.5, PAINT, (lx, ly, lz) => [
        lx - (lz < 0 ? side * 0.03 : 0) - (ly < 0 ? side * 0.03 : 0), ly + (lz < 0 && ly < 0 ? 0.06 : 0), lz,
      ]));
    }
    addWheelArch(parts, { side, zc: zFA, rw, rArch: rArchF, halfW, depth, yTop: yBelt, flare });
    addWheelArch(parts, { side, zc: zRA, rw, rArch: rArchR, halfW, depth, yTop: yBelt, flare });
  }
}

// Black plastic fender flare over an arch (the SUV): seven segments a little outside the painted brow.
function addFlare(parts, side, zc, rw, rArch, halfW) {
  const segs = 7, rc = rArch + 0.1;
  for (let i = 0; i < segs; i++) {
    const am = -0.12 + ((i + 0.5) / segs) * (PI + 0.24);
    const segLen = 2 * rc * Math.sin((PI + 0.24) / (segs * 2)) + 0.03;
    parts.push(box(0.12, 0.09, segLen, side * (halfW + 0.03), rw + rc * Math.sin(am), zc + rc * Math.cos(am), TRIM, PI * 0.5 - am, 0, 0));
  }
}

// Car door mirror on a short stalk (reaches xBase + 0.19).
function addMirror(parts, side, xBase, yBase, zBase, hex = PAINT) {
  parts.push(
    box(0.12, 0.04, 0.06, side * (xBase + 0.05), yBase, zBase, TRIM, 0, 0, side * 0.18),
    shaped(0.14, 0.09, 0.09, side * (xBase + 0.12), yBase + 0.03, zBase - 0.01, hex, (lx, ly, lz) => [lx, ly * (lz > 0 ? 0.78 : 1), lz]),
    box(0.11, 0.065, 0.02, side * (xBase + 0.12), yBase + 0.03, zBase - 0.052, GLASS),
  );
}

// Tall commercial mirror on two arms (reaches x + reach + 0.07); the glass faces backwards.
function addTruckMirror(parts, side, x, y, z, reach = 0.1) {
  parts.push(
    box(reach + 0.02, 0.035, 0.035, side * (x + reach / 2), y + 0.15, z, TRIM),
    box(reach + 0.02, 0.035, 0.035, side * (x + reach / 2), y - 0.15, z, TRIM),
    box(0.07, 0.4, 0.17, side * (x + reach + 0.035), y, z, TRIM),
    box(0.05, 0.35, 0.02, side * (x + reach + 0.035), y, z - 0.09, GLASS),
  );
}

// Blank cream licence plate in a dark frame (no text).
function addPlate(parts, y, z, facingFront) {
  const s = facingFront ? 1 : -1;
  parts.push(box(0.42, 0.16, 0.03, 0, y, z, TRIM), box(0.36, 0.11, 0.02, 0, y, z + s * 0.014, PLATE));
}

// A vertical shut line on a side panel.
const seam = (s, x, y, h, z) => box(0.02, h, 0.02, s * x, y, z, SEAM);

// ===========================================================================
// 1. HATCH — three-door 80s hot hatch: short nose, long roof, upright tailgate (4.18 × 1.94 m)
// ===========================================================================
export const hatch = {
  wheelAt: [[0.78, 0.31, 1.3], [-0.78, 0.31, 1.3], [0.78, 0.31, -1.18], [-0.78, 0.31, -1.18]],
  steerFront: true,
  lights: { head: [[0.56, 0.64, 2.05], [-0.56, 0.64, 2.05]], tail: [[0.58, 0.74, -2.05], [-0.58, 0.74, -2.05]] },
  variants: 4,
  wheel: () => makeWheel(0.31, 0.22, 'square4'),

  body: (seed = 0) => {
    const parts = [], v = variant(seed, 4), R = seeded(seed, 11);
    addChassisZones(parts, {
      halfW: 0.88, depth: 0.3, yBot: 0.22, yBelt: 0.74, zFront: 2.02, zRear: -2.02, zFA: 1.3, zRA: -1.18,
      rw: 0.31, rArchF: 0.38, rArchR: 0.38, flare: 0.05,
    });
    parts.push(
      // short bonnet dropping to the nose, and the waist deck from the cowl to the tail
      shaped(1.72, 0.14, 1.32, 0, 0.81, 1.36, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1) * (z > 0 ? 0.96 : 1), y > 0 && z > 0 ? y - 0.09 : y, z]),
      shaped(1.74, 0.14, 2.72, 0, 0.81, -0.66, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z]),
      // glasshouse: raked windscreen, near-vertical hatch glass right at the back
      shaped(1.5, 0.52, 2.54, 0, 1.14, -0.65, GLASS, (x, y, z) => [x * (y > 0 ? 0.86 : 1), y, y > 0 ? (z > 0 ? z - 0.5 : z + 0.14) : z]),
      shaped(1.34, 0.07, 1.92, 0, 1.43, -0.83, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z * (y > 0 ? 0.97 : 1)]),
      box(1.5, 0.05, 0.16, 0, 0.9, 0.68, TRIM),
      // roof-edge spoiler over the hatch, and the rear wiper on the glass
      shaped(1.32, 0.05, 0.24, 0, 1.45, -1.84, v === 3 ? TRIM : PAINT, (x, y, z) => [x, y > 0 && z < 0 ? y + 0.03 : y, z]),
      box(0.4, 0.025, 0.02, 0.06, 1.06, -1.885, TRIM, 0, 0, 0.5),
    );
    const stripe = v === 1 ? pick(R, ['#18e6f0', '#2fd7ff']) : pick(R, ['#ff3fa4', '#ffcf3a']);
    for (const s of [-1, 1]) {
      parts.push(
        pillar(s * 0.76, 0.88, 0.62, s * 0.665, 1.4, 0.12, 0.08, 0.09, PAINT),
        pillar(s * 0.76, 0.88, -0.52, s * 0.665, 1.4, -0.52, 0.07, 0.1, TRIM),
        pillar(s * 0.76, 0.88, -1.46, s * 0.665, 1.4, -1.3, 0.09, 0.4, PAINT),   // broad hatch C-pillar
        pillar(s * 0.76, 0.88, -1.9, s * 0.665, 1.4, -1.76, 0.08, 0.09, PAINT),
        box(0.06, 0.05, 1.92, s * 0.665, 1.4, -0.83, PAINT),
        box(0.03, 0.03, 2.4, s * 0.765, 0.89, -0.62, TRIM),
        seam(s, 0.885, 0.52, 0.48, 0.68), seam(s, 0.885, 0.54, 0.48, -0.7),       // one long door
        box(0.045, 0.08, 1.66, s * 0.885, 0.5, 0.06, TRIM),                        // rubbing strip between the arches
        box(0.04, 0.035, 0.14, s * 0.875, 0.78, -0.5, TRIM),
      );
      if (v === 1 || v === 3) parts.push(box(0.02, 0.03, 1.66, s * 0.888, 0.665, 0.06, stripe), box(0.02, 0.02, 1.66, s * 0.888, 0.705, 0.06, stripe));
      addMirror(parts, s, 0.78, 0.93, 0.52, PAINT);
    }
    if (v === 2) {
      // roof bars
      parts.push(...both((s) => box(0.05, 0.06, 1.6, s * 0.6, 1.49, -0.83, TRIM)));
      for (const z of [-0.2, -1.42]) parts.push(box(1.36, 0.04, 0.06, 0, 1.53, z, CHROME));
    }
    // front: lamp band, slim grille bars, wraparound plastic bumper, chin spoiler
    parts.push(
      box(1.66, 0.18, 0.06, 0, 0.64, 2.0, GRILLE),
      box(0.6, 0.02, 0.04, 0, 0.67, 2.03, CHROME), box(0.6, 0.02, 0.04, 0, 0.61, 2.03, CHROME),
      box(1.8, 0.18, 0.14, 0, 0.4, 2.03, BUMPER),
      ...both((s) => box(0.14, 0.18, 0.36, s * 0.84, 0.4, 1.88, BUMPER)),
      shaped(1.62, 0.08, 0.1, 0, 0.27, 1.98, TRIM, (x, y, z) => [x * 0.96, y, y < 0 ? z - 0.03 : z]),
    );
    addPlate(parts, 0.42, 2.11, true);
    // rear: tail-lamp band, bumper, hatch shut line, exhaust
    parts.push(
      box(1.66, 0.26, 0.06, 0, 0.74, -2.0, GRILLE),
      box(1.8, 0.18, 0.14, 0, 0.42, -2.03, BUMPER),
      ...both((s) => box(0.14, 0.18, 0.36, s * 0.84, 0.42, -1.88, BUMPER)),
      box(1.4, 0.02, 0.02, 0, 0.9, -2.02, SEAM),
      cyl(0.04, 0.04, 0.2, 6, -0.55, 0.26, -2.0, CHROME, PI / 2),
    );
    addPlate(parts, 0.74, -2.04, false);
    return merge(parts);
  },

  glow: () => merge([
    ...both((s) => box(0.4, 0.13, 0.04, s * 0.56, 0.64, 2.03, GLOW_HEAD)),
    ...both((s) => box(0.1, 0.12, 0.05, s * 0.82, 0.64, 2.01, GLOW_AMBER)),
    ...both((s) => box(0.1, 0.06, 0.03, s * 0.6, 0.4, 2.105, GLOW_HEAD)),       // fog lamps in the bumper
    ...both((s) => box(0.44, 0.16, 0.04, s * 0.58, 0.74, -2.03, GLOW_TAIL)),
    ...both((s) => box(0.14, 0.05, 0.045, s * 0.44, 0.69, -2.035, GLOW_REV)),
    box(0.4, 0.03, 0.03, 0, 1.44, -1.97, GLOW_TAIL),                            // high brake lamp on the spoiler
  ]),
};

// ===========================================================================
// 2. PICKUP — compact regular-cab 80s pickup with an open bed (4.57 × 2.18 m)
// ===========================================================================
export const pickup = {
  wheelAt: [[0.86, 0.37, 1.42], [-0.86, 0.37, 1.42], [0.86, 0.37, -1.32], [-0.86, 0.37, -1.32]],
  steerFront: true,
  lights: { head: [[0.61, 0.95, 2.18], [-0.61, 0.95, 2.18]], tail: [[0.94, 1.06, -2.17], [-0.94, 1.06, -2.17]] },
  variants: 4,
  wheel: () => makeWheel(0.37, 0.27, 'spoke5', '#e4dfd2'),

  body: (seed = 0) => {
    const parts = [], v = variant(seed, 4), R = seeded(seed, 23);
    addChassisZones(parts, {
      halfW: 0.98, depth: 0.34, yBot: 0.34, yBelt: 0.86, zFront: 2.12, zRear: -2.14, zFA: 1.42, zRA: -1.32,
      rw: 0.37, rArchF: 0.45, rArchR: 0.45, flare: 0.06,
    });
    // nose and cab
    parts.push(
      shaped(1.92, 0.28, 1.36, 0, 1.0, 1.44, PAINT, (x, y, z) => [x * (y > 0 ? 0.96 : 1), y > 0 && z > 0 ? y - 0.06 : y, z]),
      shaped(0.8, 0.04, 1.1, 0, 1.15, 1.36, PAINT, (x, y, z) => [x * (y > 0 ? 0.85 : 1), z > 0 && y > 0 ? y - 0.04 : y, z]),
      shaped(1.96, 0.36, 1.26, 0, 1.04, 0.15, PAINT, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y, z]),
      shaped(1.72, 0.46, 1.2, 0, 1.45, 0.14, GLASS, (x, y, z) => [x * (y > 0 ? 0.9 : 1), y, y > 0 ? (z > 0 ? z - 0.36 : z + 0.06) : z]),
      shaped(1.6, 0.07, 0.82, 0, 1.715, -0.01, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z * (y > 0 ? 0.95 : 1)]),
      box(1.72, 0.05, 0.16, 0, 1.235, 0.72, TRIM),
    );
    for (const s of [-1, 1]) {
      parts.push(
        pillar(s * 0.85, 1.22, 0.73, s * 0.765, 1.68, 0.38, 0.08, 0.09, PAINT),
        pillar(s * 0.85, 1.22, -0.4, s * 0.765, 1.68, -0.36, 0.1, 0.14, PAINT),
        box(0.2, 0.44, 0.05, s * 0.76, 1.45, -0.45, PAINT),                     // rear-window surround
        box(0.06, 0.05, 0.82, s * 0.765, 1.68, -0.01, PAINT),
        seam(s, 0.985, 0.8, 0.8, 0.74), seam(s, 0.985, 0.8, 0.8, -0.44),
        box(0.04, 0.035, 0.14, s * 0.985, 1.12, -0.3, CHROME),
      );
      addMirror(parts, s, 0.92, 1.3, 0.64, CHROME);
    }
    // the bed: bulkhead, side walls with rail caps, liner, wheel humps, tailgate
    parts.push(
      box(1.96, 0.4, 0.08, 0, 1.06, -0.52, PAINT),
      ...both((s) => box(0.08, 0.4, 1.6, s * 0.94, 1.06, -1.32, PAINT)),
      ...both((s) => box(0.12, 0.03, 1.66, s * 0.94, 1.275, -1.33, TRIM)),
      box(1.8, 0.02, 1.58, 0, 0.87, -1.32, BEDLINER),
      ...both((s) => box(0.24, 0.2, 0.96, s * 0.78, 0.96, -1.32, BEDLINER)),
      box(1.8, 0.4, 0.07, 0, 1.06, -2.1, PAINT),
      box(1.84, 0.03, 0.1, 0, 1.275, -2.1, TRIM),
      box(0.22, 0.04, 0.03, 0, 1.18, -2.145, TRIM),
      box(1.4, 0.02, 0.02, 0, 0.96, -2.14, SEAM),
    );
    // seed variants: bed load and bodyside stripes
    const stripes = pick(R, [['#ff6a2a', '#ffb02e', '#ffe066'], ['#18e6f0', '#2f8cff', '#9b5cff'], ['#ff3fa4', '#ff8fb0', '#ffd1e3']]);
    if (v > 0) for (const s of [-1, 1]) stripes.forEach((c, i) => parts.push(box(0.02, 0.03, 2.86, s * 0.99, 1.13 - i * 0.045, -0.67, c)));
    if (v === 1) {
      parts.push(box(1.76, 0.28, 0.44, 0, 1.43, -0.8, CHROME), box(1.7, 0.02, 0.02, 0, 1.5, -1.025, SEAM));   // cross-bed toolbox
    } else if (v === 2) {
      // roll bar with two (switched-off) lamp pods, and two crates
      parts.push(
        ...both((s) => box(0.07, 0.48, 0.07, s * 0.88, 1.5, -0.64, TRIM)),
        box(1.84, 0.08, 0.08, 0, 1.76, -0.64, TRIM),
        ...both((s) => cyl(0.1, 0.1, 0.1, 10, s * 0.4, 1.88, -0.64, TRIM, PI / 2)),
        ...both((s) => cyl(0.08, 0.08, 0.02, 10, s * 0.4, 1.88, -0.58, '#e8edf2', PI / 2)),
        box(0.5, 0.36, 0.5, 0.42, 1.06, -1.6, '#c58a4a'), box(0.46, 0.3, 0.46, -0.3, 1.03, -1.05, '#a8723c'),
      );
    } else if (v === 3) {
      // surfboard leaning from the tailgate to the bulkhead, and a cooler
      const board = pick(R, ['#ffd23a', '#18e6f0', '#ff5fa8']);
      parts.push(
        shaped(0.46, 0.06, 1.7, 0.22, 1.08, -1.32, board, (x, y, z) => [x * (Math.abs(z) > 0.7 ? 0.45 : 1), y + z * 0.1, z]),
        box(0.04, 0.12, 0.14, 0.22, 0.99, -2.0, TRIM),
        box(0.5, 0.32, 0.34, -0.5, 1.04, -1.75, '#2fa8d8'), box(0.52, 0.05, 0.36, -0.5, 1.22, -1.75, '#f2f2ee'),
      );
    }
    // front: chrome grille with quad lamp bays, chrome bumper
    parts.push(
      box(1.84, 0.3, 0.06, 0, 0.94, 2.13, GRILLE),
      box(1.88, 0.03, 0.05, 0, 1.095, 2.14, CHROME), box(1.88, 0.03, 0.05, 0, 0.785, 2.14, CHROME),
      box(1.98, 0.18, 0.16, 0, 0.56, 2.18, CHROME),
      box(2.0, 0.05, 0.05, 0, 0.56, 2.265, BUMPER),
    );
    for (let i = -3; i <= 3; i++) parts.push(box(0.025, 0.24, 0.04, i * 0.1, 0.94, 2.16, CHROME));
    addPlate(parts, 0.62, 2.27, true);
    // rear: chrome step bumper with a tow ball, lamp housings on the bed corners
    parts.push(
      box(1.98, 0.16, 0.18, 0, 0.62, -2.18, CHROME),
      cyl(0.04, 0.04, 0.12, 6, 0, 0.74, -2.24, CHROME),
      ...both((s) => box(0.08, 0.36, 0.03, s * 0.94, 1.04, -2.135, GRILLE)),
    );
    addPlate(parts, 0.62, -2.275, false);
    return merge(parts);
  },

  glow: () => merge([
    ...both((s) => box(0.18, 0.14, 0.04, s * 0.72, 0.95, 2.165, GLOW_HEAD)),
    ...both((s) => box(0.18, 0.14, 0.04, s * 0.5, 0.95, 2.165, GLOW_HEAD)),
    ...both((s) => box(0.16, 0.06, 0.04, s * 0.66, 0.56, 2.27, GLOW_AMBER)),
    ...both((s) => box(0.08, 0.26, 0.03, s * 0.94, 1.08, -2.155, GLOW_TAIL)),
    ...both((s) => box(0.08, 0.06, 0.03, s * 0.94, 0.9, -2.155, GLOW_REV)),
    ...[-0.2, 0, 0.2].map((x) => box(0.08, 0.035, 0.05, x, 1.755, 0.37, GLOW_AMBER)),   // cab clearance lamps
  ]),
};

// ===========================================================================
// 3. SUV — boxy two-door 80s 4x4 with plastic flares and a rear spare (4.46 × 2.34 m)
// ===========================================================================
export const suv = {
  wheelAt: [[0.9, 0.4, 1.3], [-0.9, 0.4, 1.3], [0.9, 0.4, -1.26], [-0.9, 0.4, -1.26]],
  steerFront: true,
  lights: { head: [[0.66, 1.02, 2.07], [-0.66, 1.02, 2.07]], tail: [[0.92, 0.95, -2.05], [-0.92, 0.95, -2.05]] },
  variants: 4,
  wheel: () => makeWheel(0.4, 0.3, 'spoke5', '#3e414c'),

  body: (seed = 0) => {
    const parts = [], v = variant(seed, 4), R = seeded(seed, 37);
    const ZFA = 1.3, ZRA = -1.26;
    addChassisZones(parts, {
      halfW: 1.02, depth: 0.36, yBot: 0.4, yBelt: 1.02, zFront: 2.02, zRear: -2.02, zFA: ZFA, zRA: ZRA,
      rw: 0.4, rArchF: 0.48, rArchR: 0.48, flare: 0.07,
    });
    parts.push(
      shaped(1.98, 0.18, 1.18, 0, 1.11, 1.43, PAINT, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y > 0 && z > 0 ? y - 0.03 : y, z]),
      shaped(2.02, 0.12, 2.88, 0, 1.08, -0.58, PAINT, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y, z]),
      // tall upright glasshouse and a flat roof
      shaped(1.86, 0.62, 2.82, 0, 1.45, -0.57, GLASS, (x, y, z) => [x * (y > 0 ? 0.93 : 1), y, y > 0 ? (z > 0 ? z - 0.34 : z + 0.04) : z]),
      shaped(1.78, 0.08, 2.46, 0, 1.8, -0.72, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z * (y > 0 ? 0.98 : 1)]),
      box(1.86, 0.05, 0.16, 0, 1.16, 0.8, TRIM),
    );
    const stripeA = pick(R, ['#ff6a2a', '#18e6f0', '#ffcf3a']), stripeB = pick(R, ['#ff3fa4', '#2f8cff', '#9b5cff']);
    for (const s of [-1, 1]) {
      parts.push(
        pillar(s * 0.93, 1.14, 0.82, s * 0.865, 1.76, 0.5, 0.08, 0.09, PAINT),
        pillar(s * 0.93, 1.14, -0.24, s * 0.865, 1.76, -0.24, 0.1, 0.12, TRIM),
        pillar(s * 0.93, 1.14, -1.2, s * 0.865, 1.76, -1.2, 0.1, 0.3, PAINT),
        pillar(s * 0.93, 1.14, -1.94, s * 0.865, 1.76, -1.9, 0.1, 0.12, PAINT),
        box(0.06, 0.05, 2.46, s * 0.865, 1.76, -0.72, PAINT),
        seam(s, 1.023, 0.76, 0.64, 0.8), seam(s, 1.023, 0.76, 0.64, -0.26),
        box(0.04, 0.04, 0.15, s * 1.02, 0.98, -0.12, CHROME),
        box(0.16, 0.05, 1.5, s * 1.06, 0.45, 0.02, TRIM),                        // running board
      );
      addFlare(parts, s, ZFA, 0.4, 0.48, 1.02);
      addFlare(parts, s, ZRA, 0.4, 0.48, 1.02);
      if (v === 3) parts.push(box(0.02, 0.2, 1.5, s * 1.022, 0.6, 0.02, TRIM));   // two-tone lower cladding
      if (v === 1 || v === 2) parts.push(box(0.02, 0.05, 1.5, s * 1.024, 0.92, 0.02, stripeA), box(0.02, 0.05, 1.5, s * 1.024, 0.85, 0.02, stripeB));
      addMirror(parts, s, 0.98, 1.2, 0.72, TRIM);
    }
    // front: black grille with round lamp bezels and seven bars, steel bumper with red tow hooks
    parts.push(
      box(1.9, 0.3, 0.06, 0, 1.02, 2.02, GRILLE),
      ...both((s) => cyl(0.13, 0.13, 0.04, 10, s * 0.66, 1.02, 2.04, CHROME, PI / 2)),
      box(2.02, 0.2, 0.16, 0, 0.62, 2.08, TRIM),
      ...both((s) => box(0.06, 0.1, 0.1, s * 0.5, 0.5, 2.15, '#d43a2a')),
    );
    for (let i = -3; i <= 3; i++) parts.push(box(0.04, 0.24, 0.04, i * 0.1, 1.02, 2.05, CHROME));
    addPlate(parts, 0.62, 2.17, true);
    // rear: tailgate shut line and handle, spare wheel with a seeded cover, bumper, lamp housings
    const cover = pick(R, [TRIM, '#ff3fa4', '#18c8d8', '#f2b824']);
    parts.push(
      box(1.8, 0.02, 0.02, 0, 1.13, -2.03, SEAM),
      box(0.2, 0.04, 0.04, 0.55, 0.98, -2.04, CHROME),
      box(0.3, 0.1, 0.08, 0, 1.18, -2.06, TRIM),
      cyl(0.37, 0.37, 0.22, 14, 0, 1.18, -2.15, TYRE, PI / 2),
      cyl(0.32, 0.32, 0.25, 14, 0, 1.18, -2.15, cover, PI / 2),
      box(2.02, 0.2, 0.16, 0, 0.64, -2.08, TRIM),
      ...both((s) => box(0.14, 0.4, 0.03, s * 0.92, 0.9, -2.025, GRILLE)),
    );
    addPlate(parts, 0.64, -2.17, false);
    if (v === 1 || v === 3) {
      parts.push(...both((s) => box(0.05, 0.08, 2.2, s * 0.8, 1.88, -0.72, TRIM)));
      for (const z of [0.2, -0.4, -1.0, -1.6]) parts.push(box(1.64, 0.04, 0.05, 0, 1.92, z, TRIM));
    }
    if (v === 2) {
      // bull bar and a roof lamp bar (switched off)
      parts.push(
        ...both((s) => box(0.06, 0.44, 0.06, s * 0.4, 0.86, 2.19, TRIM)),
        box(0.96, 0.06, 0.06, 0, 1.07, 2.19, TRIM), box(0.96, 0.05, 0.05, 0, 0.86, 2.19, TRIM),
        box(1.4, 0.06, 0.08, 0, 1.88, 0.38, TRIM),
      );
      for (const x of [-0.54, -0.18, 0.18, 0.54]) parts.push(cyl(0.08, 0.08, 0.1, 10, x, 1.97, 0.4, TRIM, PI / 2), cyl(0.065, 0.065, 0.02, 10, x, 1.97, 0.455, '#e8edf2', PI / 2));
    }
    return merge(parts);
  },

  glow: () => merge([
    ...both((s) => cyl(0.1, 0.1, 0.04, 10, s * 0.66, 1.02, 2.06, GLOW_HEAD, PI / 2)),
    ...both((s) => box(0.14, 0.06, 0.04, s * 0.78, 0.62, 2.165, GLOW_AMBER)),
    ...both((s) => box(0.12, 0.26, 0.04, s * 0.92, 0.98, -2.035, GLOW_TAIL)),
    ...both((s) => box(0.12, 0.08, 0.04, s * 0.92, 0.78, -2.035, GLOW_AMBER)),
    ...both((s) => box(0.1, 0.06, 0.04, s * 0.72, 0.86, -2.035, GLOW_REV)),
  ]),
};

// ===========================================================================
// 4. VAN — one-box 80s van with a short nose and a kerb-side sliding door (4.36 × 2.34 m)
// ===========================================================================
export const van = {
  wheelAt: [[0.88, 0.34, 1.38], [-0.88, 0.34, 1.38], [0.88, 0.34, -1.3], [-0.88, 0.34, -1.3]],
  steerFront: true,
  lights: { head: [[0.74, 0.82, 2.1], [-0.74, 0.82, 2.1]], tail: [[0.9, 0.98, -2.1], [-0.9, 0.98, -2.1]] },
  variants: 4,
  wheel: () => makeWheel(0.34, 0.25, 'steel', STEEL),

  body: (seed = 0) => {
    const parts = [], v = variant(seed, 4), R = seeded(seed, 41), panel = v === 1 || v === 3;
    addChassisZones(parts, {
      halfW: 1.0, depth: 0.34, yBot: 0.26, yBelt: 0.86, zFront: 2.06, zRear: -2.06, zFA: 1.38, zRA: -1.3,
      rw: 0.34, rArchF: 0.42, rArchR: 0.42, flare: 0.04,
    });
    parts.push(
      shaped(1.96, 0.26, 0.4, 0, 0.99, 1.86, PAINT, (x, y, z) => [x * (y > 0 ? 0.97 : 1) * (z > 0 ? 0.98 : 1), y > 0 && z > 0 ? y - 0.1 : y, z]),
      shaped(2.0, 0.36, 3.74, 0, 1.04, -0.2, PAINT, (x, y, z) => [x * (y > 0 ? 0.99 : 1), y, z]),
      shaped(1.94, 0.58, 3.74, 0, 1.51, -0.2, GLASS, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, y > 0 && z > 0 ? z - 0.4 : z]),
      shaped(1.9, 0.16, 3.44, 0, 1.88, -0.33, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, y > 0 ? z * 0.99 : z]),
      box(1.86, 0.05, 0.14, 0, 1.24, 1.62, TRIM),
      box(0.1, 0.58, 0.04, 0, 1.51, -2.075, PAINT),                                // rear-door glass split
    );
    const stripe = pick(R, ['#ff3fa4', '#18c8d8', '#ff8a1e', '#9b5cff']);
    for (const s of [-1, 1]) {
      parts.push(
        pillar(s * 0.97, 1.22, 1.62, s * 0.915, 1.8, 1.24, 0.08, 0.1, PAINT),
        pillar(s * 0.97, 1.22, 0.58, s * 0.92, 1.8, 0.58, 0.09, 0.12, PAINT),
        pillar(s * 0.97, 1.22, -0.8, s * 0.92, 1.8, -0.8, 0.08, 0.12, PAINT),
        pillar(s * 0.97, 1.22, -2.0, s * 0.92, 1.8, -2.0, 0.1, 0.14, PAINT),
        seam(s, 1.003, 0.82, 0.86, 1.6), seam(s, 1.003, 0.82, 0.86, 0.57),       // cab doors
        box(0.04, 0.035, 0.14, s * 1.0, 1.14, 0.75, CHROME),
      );
      if (panel) {
        // panel van: the rear side glass is painted over, following the glass's slope
        parts.push(shaped(0.03, 0.58, 2.52, s * 0.95, 1.51, -0.7, PAINT, (x, y, z) => [x + (y > 0 ? -s * 0.025 : s * 0.025), y, z]));
      }
      if (v >= 2) parts.push(box(0.02, 0.08, 3.7, s * 1.003, 1.1, -0.2, stripe), box(0.02, 0.03, 3.7, s * 1.003, 1.0, -0.2, stripe));
      addTruckMirror(parts, s, 1.0, 1.32, 1.56, 0.1);
    }
    // kerb side: the sliding door's shut lines, handle and rear track
    parts.push(
      seam(-1, 1.003, 0.82, 0.86, -0.82), box(0.04, 0.035, 0.16, -1.0, 1.0, -0.68, CHROME),
      box(0.03, 0.03, 1.2, -0.985, 1.235, -1.42, TRIM),
    );
    if (v === 2) {
      // ladder on a roof rack
      parts.push(...both((s) => box(0.05, 0.06, 3.0, s * 0.78, 2.0, -0.4, CHROME)));
      for (const z of [0.8, -0.4, -1.6]) parts.push(box(1.6, 0.04, 0.05, 0, 2.04, z, CHROME));
      parts.push(...both((s) => box(0.05, 0.05, 2.8, s * 0.22, 2.085, -0.4, '#c9ccd4')));
      for (let k = 0; k < 7; k++) parts.push(box(0.44, 0.03, 0.03, 0, 2.085, -1.6 + k * 0.4, '#c9ccd4'));
    }
    if (v === 3) parts.push(shaped(0.6, 0.12, 0.6, 0, 2.02, -0.6, TRIM, (x, y, z) => [x * (y > 0 ? 0.8 : 1), y, z * (y > 0 ? 0.8 : 1)]));   // roof vent
    // front: grille slot and lamp bays on the nose, bumper
    parts.push(
      box(1.2, 0.2, 0.05, 0, 0.82, 2.06, GRILLE),
      ...[0.77, 0.83, 0.89].map((y) => box(1.1, 0.02, 0.03, 0, y, 2.085, CHROME)),
      ...both((s) => box(0.3, 0.18, 0.05, s * 0.74, 0.82, 2.06, GRILLE)),
      box(2.0, 0.2, 0.16, 0, 0.44, 2.1, BUMPER),
    );
    addPlate(parts, 0.44, 2.19, true);
    // rear: twin-door seam, handles, bumper, lamp housings
    parts.push(
      box(0.02, 0.9, 0.02, 0, 0.76, -2.075, SEAM),
      ...both((s) => box(0.12, 0.04, 0.04, s * 0.1, 1.05, -2.09, CHROME)),
      box(2.0, 0.18, 0.16, 0, 0.4, -2.1, BUMPER),
      ...both((s) => box(0.16, 0.48, 0.03, s * 0.9, 0.92, -2.065, GRILLE)),
    );
    addPlate(parts, 0.7, -2.08, false);
    return merge(parts);
  },

  glow: () => merge([
    ...both((s) => box(0.26, 0.14, 0.04, s * 0.74, 0.82, 2.08, GLOW_HEAD)),
    ...both((s) => box(0.08, 0.14, 0.04, s * 0.92, 0.82, 2.075, GLOW_AMBER)),
    ...both((s) => box(0.14, 0.32, 0.04, s * 0.9, 0.99, -2.08, GLOW_TAIL)),
    ...both((s) => box(0.14, 0.08, 0.04, s * 0.9, 0.76, -2.08, GLOW_REV)),
    box(0.3, 0.04, 0.03, 0, 1.84, -2.075, GLOW_TAIL),
  ]),
};

// ===========================================================================
// 5. DELIVERY — 80s walk-in step van: split windscreen, open side doorways, roll-up back (4.73 × 2.26 m)
// ===========================================================================
export const delivery = {
  wheelAt: [[0.86, 0.38, 1.5], [-0.86, 0.38, 1.5], [0.86, 0.38, -1.3], [-0.86, 0.38, -1.3]],
  steerFront: true,
  lights: { head: [[0.68, 0.84, 2.22], [-0.68, 0.84, 2.22]], tail: [[0.9, 1.12, -2.28], [-0.9, 1.12, -2.28]] },
  variants: 4,
  wheel: () => makeWheel(0.38, 0.26, 'steel', STEEL),

  body: (seed = 0) => {
    const parts = [], v = variant(seed, 4), R = seeded(seed, 53);
    addChassisZones(parts, {
      halfW: 1.0, depth: 0.32, yBot: 0.3, yBelt: 0.92, zFront: 2.18, zRear: -2.24, zFA: 1.5, zRA: -1.3,
      rw: 0.38, rArchF: 0.46, rArchR: 0.46, flare: 0.03,
    });
    parts.push(
      // short hood, the tall body shell, the split windscreen and the cap above it
      shaped(1.88, 0.32, 0.52, 0, 1.08, 1.92, PAINT, (x, y, z) => [x * (y > 0 ? 0.96 : 1) * (z > 0 ? 0.97 : 1), y > 0 && z > 0 ? y - 0.12 : y, z]),
      shaped(2.0, 1.8, 3.7, 0, 1.82, -0.39, PAINT, (x, y, z) => [x * (y > 0 ? 0.985 : 1), y, z]),
      shaped(1.9, 0.74, 0.24, 0, 1.61, 1.56, GLASS, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y, z + (y > 0 ? -0.1 : 0.1)]),
      shaped(2.0, 0.74, 0.16, 0, 2.35, 1.54, PAINT, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y, y > 0 && z > 0 ? z - 0.1 : z]),
      pillar(0, 1.24, 1.785, 0, 1.98, 1.585, 0.05, 0.03, TRIM),
      ...both((s) => pillar(s * 0.94, 1.24, 1.76, s * 0.92, 1.98, 1.57, 0.08, 0.08, PAINT)),
      box(1.84, 0.05, 0.12, 0, 1.25, 1.72, TRIM),
      shaped(1.96, 0.06, 3.82, 0, 2.75, -0.32, PAINT, (x, y, z) => [x * (y > 0 ? 0.96 : 1), y, z]),
      box(0.5, 0.08, 0.5, 0, 2.8, -0.9, TRIM),
    );
    const sign = pick(R, ['#ff5fa8', '#18c8d8', '#ffc83a', '#8a5cff']);
    const ink = pick(R, ['#1d1630', '#fbf7f0']);
    const stripe = ['#ff3fa4', '#18e6f0', '#ff8a1e', '#ffd23a'][v];
    for (const s of [-1, 1]) {
      parts.push(
        // open walk-in doorway (door slid back) with its frame
        box(0.02, 1.12, 0.7, s * 1.004, 1.52, 1.04, INTERIOR),
        box(0.04, 1.16, 0.05, s * 1.01, 1.52, 0.68, TRIM), box(0.04, 1.16, 0.05, s * 1.01, 1.52, 1.4, TRIM),
        box(0.04, 0.05, 0.76, s * 1.01, 2.1, 1.04, TRIM),
        box(0.04, 0.6, 0.04, s * 1.012, 1.55, 0.74, CHROME),                     // grab handle
        // blank sign panel (the game paints names separately) with an invented mark
        box(0.02, 0.86, 2.3, s * 1.0, 1.95, -0.93, sign),
        box(0.025, 0.04, 2.34, s * 1.0, 2.4, -0.93, CHROME), box(0.025, 0.04, 2.34, s * 1.0, 1.5, -0.93, CHROME),
        cyl(0.24, 0.24, 0.03, 12, s * 1.01, 1.95, -0.1 - 0.0 * s, ink, 0, PI / 2),
        box(0.03, 0.12, 1.2, s * 1.01, 2.05, -1.05, ink), box(0.03, 0.08, 0.9, s * 1.01, 1.84, -1.2, ink),
        box(0.02, 0.08, 2.86, s * 1.002, 1.32, -0.79, stripe),
        box(0.12, 0.05, 0.56, s * 0.97, 0.66, 1.04, TREAD),                      // step
      );
      addTruckMirror(parts, s, 1.0, 1.6, 1.56, 0.06);
    }
    // rear: roll-up door with slat lines, frame, handle, diamond-plate step
    parts.push(
      ...both((s) => box(0.06, 1.6, 0.04, s * 0.8, 1.78, -2.25, TRIM)),
      box(1.66, 0.08, 0.04, 0, 2.58, -2.25, TRIM),
      box(0.24, 0.05, 0.05, 0, 1.12, -2.27, CHROME),
      box(1.92, 0.1, 0.26, 0, 0.62, -2.3, TREAD),
      box(1.96, 0.16, 0.1, 0, 0.42, -2.26, BUMPER),
    );
    for (let k = 0; k < 7; k++) parts.push(box(1.54, 0.02, 0.02, 0, 1.12 + k * 0.2, -2.245, SEAM));
    addPlate(parts, 0.78, -2.26, false);
    // front: grille, round lamp bezels, chrome bumper
    parts.push(
      box(1.0, 0.22, 0.05, 0, 0.84, 2.18, GRILLE),
      ...[0.78, 0.84, 0.9].map((y) => box(0.92, 0.02, 0.03, 0, y, 2.205, CHROME)),
      ...both((s) => cyl(0.13, 0.13, 0.04, 10, s * 0.68, 0.84, 2.19, CHROME, PI / 2)),
      box(1.98, 0.2, 0.16, 0, 0.52, 2.22, CHROME),
    );
    addPlate(parts, 0.52, 2.31, true);
    if (v === 3) parts.push(shaped(1.7, 0.3, 0.5, 0, 2.93, 1.2, TRIM, (x, y, z) => [x, y > 0 && z > 0 ? y - 0.26 : y, z]));   // roof air deflector
    return merge(parts);
  },

  glow: () => merge([
    ...both((s) => cyl(0.1, 0.1, 0.04, 10, s * 0.68, 0.84, 2.205, GLOW_HEAD, PI / 2)),
    ...both((s) => box(0.1, 0.1, 0.04, s * 0.9, 0.84, 2.195, GLOW_AMBER)),
    ...both((s) => box(0.12, 0.26, 0.04, s * 0.9, 1.12, -2.255, GLOW_TAIL)),
    ...both((s) => box(0.12, 0.08, 0.04, s * 0.9, 0.94, -2.255, GLOW_REV)),
    ...[-0.2, 0, 0.2, -0.88, 0.88].map((x) => box(0.08, 0.05, 0.04, x, 2.62, 1.55, GLOW_AMBER)),
    ...[-0.88, 0, 0.88].map((x) => box(0.08, 0.05, 0.04, x, 2.66, -2.255, GLOW_TAIL)),
  ]),
};

// ===========================================================================
// 6. ICECREAM — pastel ice-cream truck: short cab, tall box with a drip band, kerb-side hatch with
//    a striped canopy, a roof cone (5.48 × 2.15 m, cone top 4.69 m)
// ===========================================================================
export const icecream = {
  wheelAt: [[0.84, 0.4, 1.9], [-0.84, 0.4, 1.9], [0.84, 0.4, -1.45], [-0.84, 0.4, -1.45]],
  steerFront: true,
  lights: { head: [[0.7, 0.86, 2.66], [-0.7, 0.86, 2.66]], tail: [[0.78, 1.1, -2.66], [-0.78, 1.1, -2.66]] },
  variants: 4,
  wheel: () => makeWheel(0.4, 0.28, 'steel', '#e9e4da'),

  body: (seed = 0) => {
    const parts = [], v = variant(seed, 4), R = seeded(seed, 67);
    const BAND = [CREAM, '#ffb3d1', '#a5e6cf', '#fff0a8'][v];
    const PINK = '#ff5fa8', WAFER = '#d9a05b', WAFER_DK = '#b97a3e';
    const [f1, f2] = pick(R, [['#ffb3d1', '#a5e6cf'], ['#f6e3b4', '#7a4a2a'], ['#c9b6ff', '#ffe28a'], ['#a5e6cf', '#ff9fb2']]);
    addChassisZones(parts, {
      halfW: 0.96, depth: 0.32, yBot: 0.3, yBelt: 0.9, zFront: 2.62, zRear: -2.62, zFA: 1.9, zRA: -1.45,
      rw: 0.4, rArchF: 0.48, rArchR: 0.48, flare: 0.04,
    });
    // cab
    parts.push(
      shaped(1.86, 0.28, 0.72, 0, 1.04, 2.26, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1) * (z > 0 ? 0.97 : 1), y > 0 && z > 0 ? y - 0.07 : y, z]),
      shaped(1.92, 0.3, 1.02, 0, 1.05, 1.4, PAINT, (x, y, z) => [x * (y > 0 ? 0.98 : 1), y, z]),
      shaped(1.84, 0.66, 1.0, 0, 1.53, 1.4, GLASS, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, y > 0 && z > 0 ? z - 0.26 : z]),
      shaped(1.76, 0.08, 0.78, 0, 1.9, 1.27, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z]),
      box(1.8, 0.05, 0.14, 0, 1.22, 1.86, TRIM),
      ...both((s) => pillar(s * 0.92, 1.2, 1.88, s * 0.865, 1.86, 1.62, 0.08, 0.09, PAINT)),
      ...both((s) => pillar(s * 0.92, 1.2, 0.98, s * 0.865, 1.86, 0.98, 0.09, 0.14, PAINT)),
      ...both((s) => seam(s, 0.965, 0.8, 0.78, 1.86)),
      // chime horns on the cab roof
      ...both((s) => box(0.08, 0.08, 0.1, s * 0.4, 1.98, 1.2, TRIM)),
      ...both((s) => cyl(0.14, 0.05, 0.28, 8, s * 0.4, 2.06, 1.22, CHROME, PI / 2)),
    );
    // the box, its drip band and drips
    parts.push(
      box(1.94, 1.88, 3.52, 0, 1.84, -0.86, PAINT),
      box(1.97, 0.26, 3.55, 0, 2.62, -0.86, BAND),
      box(1.97, 0.06, 3.55, 0, 0.93, -0.86, '#1d1630'),
    );
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) parts.push(cyl(0.11, 0.11, 0.03, 6, s * 0.98, 2.47 - (k % 2) * 0.06, -2.4 + k * 0.54, BAND, 0, PI / 2));
    // kerb side (-x): serving hatch, counter, striped canopy, menu cards
    parts.push(
      box(0.02, 0.76, 1.72, -0.975, 1.74, -0.7, '#3a2a48'),
      box(0.03, 0.04, 1.8, -0.985, 2.13, -0.7, CHROME), box(0.03, 0.04, 1.8, -0.985, 1.35, -0.7, CHROME),
      ...[0.16, -1.56].map((z) => box(0.03, 0.8, 0.04, -0.985, 1.74, z, CHROME)),
      box(0.12, 0.05, 1.86, -1.02, 1.335, -0.7, BAND),
      box(0.02, 0.36, 0.22, -0.978, 1.72, 0.42, '#ffe28a'), box(0.02, 0.36, 0.22, -0.978, 1.72, 0.68, '#a5e6cf'),
    );
    for (let k = 0; k < 5; k++) parts.push(box(0.14, 0.03, 0.36, -1.015, 2.2, -1.42 + k * 0.36, k % 2 ? BAND : PINK, 0, 0, 0.5));
    // a cone mural on each side (flat, slightly proud of the box)
    const mural = (s, z, k) => [
      shaped(0.02, 0.7 * k, 0.46 * k, s * 0.98, 1.45, z, WAFER, (x, y, zz) => [x, y, y < 0 ? zz * 0.08 : zz]),
      cyl(0.25 * k, 0.25 * k, 0.02, 12, s * 0.982, 1.8 + 0.12 * k, z - 0.04, f1, 0, PI / 2),
      cyl(0.2 * k, 0.2 * k, 0.02, 12, s * 0.984, 1.8 + 0.42 * k, z + 0.05, f2, 0, PI / 2),
    ];
    parts.push(...mural(1, -0.8, 1), ...mural(-1, -2.1, 0.7));
    // roof cone: plinth, wafer with two waffle rings, two scoops and a cherry
    const cone = [0, -0.95];
    parts.push(
      cyl(0.3, 0.34, 0.1, 10, 0, 2.83, cone[1], CREAM),
      cyl(0.36, 0.05, 0.86, 10, 0, 3.31, cone[1], WAFER),
      cyl(0.19, 0.19, 0.03, 10, 0, 3.25, cone[1], WAFER_DK),
      cyl(0.3, 0.3, 0.03, 10, 0, 3.55, cone[1], WAFER_DK),
      tint(new THREE.IcosahedronGeometry(0.4, 1).translate(0, 3.86, cone[1]), f1),
      tint(new THREE.IcosahedronGeometry(0.32, 1).translate(0, 4.24, cone[1]), f2),
      tint(new THREE.IcosahedronGeometry(0.09, 1).translate(0, 4.6, cone[1]), '#ff1f4f'),
    );
    // front: grille, round lamp bezels, chrome bumper
    parts.push(
      box(1.0, 0.26, 0.05, 0, 0.86, 2.62, GRILLE),
      ...[0.8, 0.86, 0.92].map((y) => box(0.92, 0.02, 0.03, 0, y, 2.645, CHROME)),
      ...both((s) => cyl(0.13, 0.13, 0.04, 10, s * 0.7, 0.86, 2.63, CHROME, PI / 2)),
      box(1.96, 0.18, 0.16, 0, 0.5, 2.66, CHROME),
    );
    addPlate(parts, 0.5, 2.75, true);
    // rear: small door with a window, a blank caution board, bumper, lamp housings
    parts.push(
      ...both((s) => box(0.02, 1.3, 0.02, s * 0.4, 1.75, -2.625, SEAM)),
      box(0.8, 0.02, 0.02, 0, 2.4, -2.625, SEAM),
      box(0.5, 0.36, 0.02, 0, 2.08, -2.63, GLASS),
      box(0.04, 0.14, 0.04, 0.3, 1.6, -2.64, CHROME),
      box(1.2, 0.22, 0.02, 0, 1.12, -2.63, '#ffd23a'),
      box(1.96, 0.18, 0.16, 0, 0.5, -2.66, CHROME),
      ...both((s) => box(0.16, 0.4, 0.03, s * 0.78, 1.04, -2.625, GRILLE)),
    );
    addPlate(parts, 0.76, -2.64, false);
    for (const s of [-1, 1]) addMirror(parts, s, 0.88, 1.24, 1.8, CHROME);
    return merge(parts);
  },

  glow: () => merge([
    ...both((s) => cyl(0.1, 0.1, 0.04, 10, s * 0.7, 0.86, 2.65, GLOW_HEAD, PI / 2)),
    ...both((s) => box(0.1, 0.1, 0.04, s * 0.9, 0.86, 2.635, GLOW_AMBER)),
    ...both((s) => box(0.12, 0.22, 0.04, s * 0.78, 1.12, -2.645, GLOW_TAIL)),
    ...both((s) => box(0.12, 0.08, 0.04, s * 0.78, 0.92, -2.645, GLOW_REV)),
    box(0.02, 0.04, 1.6, -0.99, 2.08, -0.7, '#fff4d0'),          // warm light inside the hatch
    box(0.03, 0.03, 1.8, -1.075, 2.17, -0.7, '#ff5fd0'),         // neon tube along the canopy edge
  ]),
};

// ===========================================================================
// 7. BUS — 80s city transit bus: window band, kerb-side doors, destination board (10.98 × 2.56 m)
// ===========================================================================
export const bus = {
  wheelAt: [[1.04, 0.5, 3.4], [-1.04, 0.5, 3.4], [1.04, 0.5, -3.0], [-1.04, 0.5, -3.0]],
  steerFront: true,
  lights: { head: [[0.82, 0.9, 5.31], [-0.82, 0.9, 5.31]], tail: [[1.02, 0.95, -5.3], [-1.02, 0.95, -5.3]] },
  variants: 4,
  wheel: () => makeWheel(0.5, 0.32, 'truck', '#b8bcc6'),

  body: (seed = 0) => {
    const parts = [], v = variant(seed, 4), R = seeded(seed, 79);
    const L2 = 5.25, BAND = '#2c4a66', DOOR = '#3a5a78';
    const stripe = ['#ff4fa3', '#18c8d8', '#ffb000', '#7a5cff'][v];
    const ad = pick(R, ['#ffd23a', '#18e6f0', '#ff8fb0', '#a5e6cf', '#c9b6ff']);
    addChassisZones(parts, {
      halfW: 1.24, depth: 0.36, yBot: 0.3, yBelt: 1.14, zFront: L2, zRear: -L2, zFA: 3.4, zRA: -3.0,
      rw: 0.5, rArchF: 0.58, rArchR: 0.58, flare: 0.02,
    });
    parts.push(
      box(2.48, 0.38, 10.5, 0, 1.33, 0, PAINT),
      box(2.5, 0.1, 10.52, 0, 1.47, 0, stripe),
      box(2.44, 1.0, 10.4, 0, 2.02, 0, BAND),
      box(2.48, 0.4, 10.5, 0, 2.72, 0, CREAM),
      shaped(2.44, 0.1, 10.44, 0, 2.97, 0, ROOFGREY, (x, y, z) => [x * (y > 0 ? 0.92 : 1), y, z * (y > 0 ? 0.99 : 1)]),
      // roof: air-con pod and two hatches
      shaped(1.3, 0.26, 2.0, 0, 3.15, -2.6, '#cfd3da', (x, y, z) => [x * (y > 0 ? 0.85 : 1), y, z * (y > 0 ? 0.9 : 1)]),
      box(0.9, 0.03, 0.5, 0, 3.29, -2.3, GRILLE), box(0.9, 0.03, 0.5, 0, 3.29, -2.95, GRILLE),
      box(0.7, 0.06, 0.7, 0, 3.05, 1.8, '#b8bcc4'), box(0.7, 0.06, 0.7, 0, 3.05, -0.4, '#b8bcc4'),
      // advertising boards on the upper band
      ...both((s) => box(0.02, 0.3, 3.2, s * 1.25, 2.72, -2.0, ad)),
    );
    // window pillars, leaving the kerb-side door openings clear
    const FRONT_DOOR = 4.5, MID_DOOR = 0.1;
    for (let k = 0; k <= 8; k++) {
      const z = -4.6 + k * 1.15;
      for (const s of [-1, 1]) {
        if (s < 0 && (Math.abs(z - FRONT_DOOR) < 0.65 || Math.abs(z - MID_DOOR) < 0.65)) continue;
        parts.push(box(0.04, 1.0, 0.16, s * 1.23, 2.02, z, CREAM));
      }
    }
    // kerb-side doors: tall glass leaves in a dark frame
    for (const zc of [FRONT_DOOR, MID_DOOR]) {
      parts.push(
        box(0.03, 2.06, 0.96, -1.255, 1.47, zc, DOOR),
        box(0.04, 2.1, 0.06, -1.265, 1.47, zc - 0.5, TRIM), box(0.04, 2.1, 0.06, -1.265, 1.47, zc + 0.5, TRIM),
        box(0.035, 2.06, 0.03, -1.27, 1.47, zc, TRIM),
        box(0.04, 0.05, 0.96, -1.27, 1.05, zc, TRIM), box(0.04, 0.06, 1.06, -1.265, 2.52, zc, TRIM),
        box(0.3, 0.05, 1.0, -1.1, 0.33, zc, TREAD),                                // entry step
      );
    }
    // front: split windscreen, destination board, grille, lamp bays, bumper, wipers
    parts.push(
      box(2.3, 1.26, 0.06, 0, 1.92, L2 - 0.01, GLASS),
      box(0.08, 1.26, 0.05, 0, 1.92, L2 + 0.02, TRIM),
      box(2.36, 0.05, 0.06, 0, 2.56, L2, TRIM), box(2.36, 0.05, 0.06, 0, 1.28, L2, TRIM),
      box(1.7, 0.3, 0.04, 0, 2.72, L2 + 0.01, '#1d1630'),
      box(1.0, 0.22, 0.04, 0, 0.9, L2 + 0.01, GRILLE),
      ...[0.84, 0.9, 0.96].map((y) => box(0.92, 0.02, 0.03, 0, y, L2 + 0.035, CHROME)),
      ...both((s) => box(0.44, 0.2, 0.04, s * 0.82, 0.9, L2 + 0.01, GRILLE)),
      box(2.5, 0.26, 0.2, 0, 0.48, L2 + 0.05, TRIM),
      ...both((s) => box(0.03, 0.02, 0.62, s * 0.5, 1.5, L2 + 0.04, TRIM, PI / 2, 0, s * 0.5)),
    );
    addPlate(parts, 0.5, L2 + 0.16, true);
    // rabbit-ear mirrors reaching forward from the front corners
    for (const s of [-1, 1]) {
      parts.push(
        box(0.05, 0.05, 0.3, s * 1.22, 2.52, L2 + 0.13, TRIM),
        box(0.05, 0.3, 0.05, s * 1.25, 2.38, L2 + 0.28, TRIM),
        box(0.06, 0.36, 0.18, s * 1.25, 2.1, L2 + 0.3, TRIM),
        box(0.04, 0.32, 0.02, s * 1.25, 2.1, L2 + 0.205, GLASS),
      );
    }
    // rear: small window, ad panel, engine louvres, bumper, lamp housings
    parts.push(
      box(1.9, 0.6, 0.05, 0, 2.18, -L2 + 0.01, GLASS),
      box(1.7, 0.4, 0.03, 0, 1.55, -L2 - 0.005, ad),
      box(1.7, 0.66, 0.03, 0, 0.95, -L2 - 0.005, TRIM),
    );
    for (let k = 0; k < 6; k++) parts.push(box(1.6, 0.04, 0.04, 0, 0.7 + k * 0.1, -L2 - 0.025, GRILLE));
    parts.push(box(2.5, 0.26, 0.2, 0, 0.48, -L2 - 0.05, TRIM), ...both((s) => box(0.26, 0.5, 0.03, s * 1.02, 1.05, -L2 - 0.005, GRILLE)));
    addPlate(parts, 0.42, -L2 - 0.16, false);
    return merge(parts);
  },

  glow: () => merge([
    ...both((s) => box(0.36, 0.14, 0.04, s * 0.82, 0.9, 5.285, GLOW_HEAD)),
    ...both((s) => box(0.12, 0.12, 0.04, s * 1.12, 0.9, 5.27, GLOW_AMBER)),
    box(1.5, 0.2, 0.03, 0, 2.72, 5.285, GLOW_SIGN),                            // destination board
    ...both((s) => box(0.24, 0.24, 0.04, s * 1.02, 1.1, -5.275, GLOW_TAIL)),
    ...both((s) => box(0.24, 0.1, 0.04, s * 1.02, 0.88, -5.275, GLOW_AMBER)),
    ...both((s) => box(0.24, 0.08, 0.04, s * 1.02, 0.76, -5.275, GLOW_REV)),
    ...both((s) => box(0.1, 0.06, 0.03, s * 1.1, 2.86, -5.265, GLOW_TAIL)),
    ...both((s) => box(0.1, 0.06, 0.03, s * 1.1, 2.86, 5.265, GLOW_AMBER)),
  ]),
};

// ===========================================================================
// 8. GARBAGE — 80s rear-loader: cab-over cab, ribbed compactor body, sloped hopper with chevrons
//    (5.13 × 2.40 m)
// ===========================================================================
export const garbage = {
  wheelAt: [[0.94, 0.48, 1.7], [-0.94, 0.48, 1.7], [0.94, 0.48, -1.25], [-0.94, 0.48, -1.25]],
  steerFront: true,
  lights: { head: [[0.86, 1.3, 2.46], [-0.86, 1.3, 2.46]], tail: [[0.96, 0.86, -2.35], [-0.96, 0.86, -2.35]] },
  variants: 4,
  wheel: () => makeWheel(0.48, 0.32, 'truck', '#b8bcc6'),

  body: (seed = 0) => {
    const parts = [], v = variant(seed, 4), R = seeded(seed, 97);
    const ORANGE = '#ff8a1e';
    const gate = [PAINT, PAINT, ORANGE, '#2f7fd8'][v];
    const stripe = pick(R, ['#2fbf71', '#18c8d8', '#ffd23a']);
    addChassisZones(parts, {
      halfW: 1.1, depth: 0.36, yBot: 0.4, yBelt: 1.1, zFront: 2.4, zRear: -2.3, zFA: 1.7, zRA: -1.25,
      rw: 0.48, rArchF: 0.56, rArchR: 0.56, flare: 0.04,
    });
    // cab-over cab
    parts.push(
      box(2.16, 0.62, 1.1, 0, 1.41, 1.85, PAINT),
      shaped(2.1, 0.64, 1.08, 0, 2.04, 1.84, GLASS, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y, y > 0 && z > 0 ? z - 0.1 : z]),
      shaped(2.12, 0.1, 1.04, 0, 2.41, 1.8, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z * (y > 0 ? 0.96 : 1)]),
      pillar(0, 1.72, 2.385, 0, 2.36, 2.285, 0.06, 0.03, PAINT),
      ...both((s) => pillar(s * 1.03, 1.72, 2.37, s * 1.0, 2.36, 2.27, 0.08, 0.08, PAINT)),
      ...both((s) => pillar(s * 1.04, 1.72, 1.36, s * 1.01, 2.36, 1.36, 0.08, 0.12, PAINT)),
      ...both((s) => seam(s, 1.083, 1.62, 1.0, 2.28)), ...both((s) => seam(s, 1.083, 1.62, 1.0, 1.36)),
      ...both((s) => cyl(0.02, 0.02, 0.7, 6, s * 1.1, 1.75, 1.3, CHROME)),          // grab handles
      ...both((s) => box(0.2, 0.05, 0.3, s * 1.08, 0.72, 0.95, TREAD)),           // step behind the front wheel
      // beacon housing on the cab roof
      cyl(0.12, 0.13, 0.08, 10, 0, 2.5, 1.8, TRIM),
      // grille, lamp bays and steel bumper
      box(1.4, 0.36, 0.05, 0, 1.42, 2.41, GRILLE),
      ...[1.3, 1.38, 1.46, 1.54].map((y) => box(1.3, 0.025, 0.03, 0, y, 2.44, CHROME)),
      ...both((s) => box(0.32, 0.2, 0.05, s * 0.86, 1.3, 2.41, GRILLE)),
      box(2.2, 0.3, 0.2, 0, 0.62, 2.44, TREAD),
    );
    addPlate(parts, 0.62, 2.55, true);
    for (const s of [-1, 1]) addTruckMirror(parts, s, 1.08, 2.0, 2.3, 0.05);
    // a blank, invented civic roundel on the cab doors
    for (const s of [-1, 1]) parts.push(cyl(0.16, 0.16, 0.02, 12, s * 1.085, 1.42, 1.82, '#f2c94c', 0, PI / 2), box(0.025, 0.05, 0.22, s * 1.095, 1.42, 1.82, '#16a3b0'));
    // compactor body with tapered sides and vertical ribs
    parts.push(
      shaped(2.2, 1.86, 2.88, 0, 2.03, -0.18, PAINT, (x, y, z) => [x * (y > 0 ? 0.93 : 1), y, z]),
      ...both((s) => box(0.06, 0.08, 2.88, s * 1.11, 1.18, -0.18, TRIM)),
    );
    for (let k = 0; k < 6; k++) {
      const z = -1.4 + k * 0.52;
      for (const s of [-1, 1]) parts.push(shaped(0.06, 1.8, 0.08, s * 1.085, 2.03, z, PAINT, (x, y, zz) => [x - (y > 0 ? s * 0.075 : 0), y, zz]));
    }
    if (v !== 0) parts.push(...both((s) => box(0.02, 0.14, 2.7, s * 1.092, 1.45, -0.18, stripe)));
    // hopper / tailgate: sloped back, dark loading mouth, sill, packer edge, rams, hinge
    parts.push(
      shaped(2.2, 1.78, 0.7, 0, 2.02, -1.97, gate, (x, y, z) => [x * (y > 0 ? 0.93 : 1), y, z < 0 && y > 0 ? z + 0.22 : z]),
      box(1.84, 0.56, 0.1, 0, 1.4, -2.3, '#121118'),
      box(2.0, 0.08, 0.2, 0, 1.08, -2.36, TREAD),
      box(1.7, 0.08, 0.08, 0, 1.62, -2.28, '#3a3d48'),
      ...both((s) => cyl(0.07, 0.07, 0.6, 8, s * 1.1, 1.7, -1.78, TRIM, -0.35)),
      ...both((s) => cyl(0.04, 0.04, 0.7, 8, s * 1.1, 2.18, -1.92, CHROME, -0.35)),
      cyl(0.06, 0.06, 2.1, 8, 0, 2.86, -1.64, TRIM, 0, PI / 2),
      // crew steps and grab bars
      ...both((s) => box(0.46, 0.05, 0.3, s * 0.75, 0.62, -2.44, TREAD)),
      ...both((s) => cyl(0.025, 0.025, 0.9, 6, s * 1.0, 1.75, -2.3, CHROME)),
      ...both((s) => box(0.16, 0.36, 0.03, s * 0.96, 0.82, -2.31, GRILLE)),
      // rear beacon housings on the top corners
      ...both((s) => cyl(0.07, 0.08, 0.06, 8, s * 0.9, 2.91, -2.06, TRIM)),
    );
    // warning chevrons on a dark plate following the tailgate's slope
    const tilt = Math.atan2(0.22, 1.78), zFace = -2.32 + 0.22 * ((2.3 - 1.13) / 1.78);
    parts.push(box(1.8, 0.7, 0.02, 0, 2.3, zFace - 0.012, '#1a1822', tilt));
    for (const x of [-0.65, -0.25, 0.25, 0.65]) parts.push(box(0.12, 0.78, 0.02, x, 2.3, zFace - 0.026, ORANGE, tilt, 0, x > 0 ? 0.6 : -0.6));
    addPlate(parts, 0.86, -2.31, false);
    return merge(parts);
  },

  glow: () => merge([
    ...both((s) => box(0.28, 0.16, 0.04, s * 0.86, 1.3, 2.44, GLOW_HEAD)),
    ...both((s) => box(0.12, 0.1, 0.04, s * 1.02, 1.3, 2.43, GLOW_AMBER)),
    cyl(0.1, 0.1, 0.16, 10, 0, 2.62, 1.8, GLOW_AMBER),                          // cab beacon
    ...[-0.24, 0, 0.24].map((x) => box(0.08, 0.04, 0.04, x, 2.47, 2.31, GLOW_AMBER)),
    ...both((s) => box(0.14, 0.2, 0.04, s * 0.96, 0.88, -2.325, GLOW_TAIL)),
    ...both((s) => box(0.14, 0.08, 0.04, s * 0.96, 0.72, -2.325, GLOW_REV)),
    ...both((s) => cyl(0.06, 0.06, 0.1, 8, s * 0.9, 2.99, -2.06, GLOW_AMBER)),    // rear beacons
  ]),
};

// ===========================================================================
// 9. AMBULANCE — 80s modular ambulance: van cab with a wider box, stripe, light bar, invented roundel
//    (4.80 × 2.16 m)
// ===========================================================================
export const ambulance = {
  wheelAt: [[0.86, 0.37, 1.48], [-0.86, 0.37, 1.48], [0.86, 0.37, -1.2], [-0.86, 0.37, -1.2]],
  steerFront: true,
  lights: { head: [[0.7, 0.96, 2.25], [-0.7, 0.96, 2.25]], tail: [[0.9, 1.12, -2.28], [-0.9, 1.12, -2.28]] },
  variants: 4,
  wheel: () => makeWheel(0.37, 0.26, 'steel', '#e9e4da'),

  body: (seed = 0) => {
    const parts = [], v = variant(seed, 4);
    const stripe = ['#e8202e', '#ff7a1a', '#1f6fd1', '#16a3b0'][v];
    const roundel = ['#16a3b0', '#1f6fd1', '#16a3b0', '#d6283a'][v];
    addChassisZones(parts, {
      halfW: 0.98, depth: 0.34, yBot: 0.3, yBelt: 0.92, zFront: 2.2, zRear: -2.24, zFA: 1.48, zRA: -1.2,
      rw: 0.37, rArchF: 0.45, rArchR: 0.45, flare: 0.04,
    });
    // van cab
    parts.push(
      shaped(1.86, 0.32, 0.72, 0, 1.08, 1.84, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1) * (z > 0 ? 0.97 : 1), y > 0 && z > 0 ? y - 0.08 : y, z]),
      shaped(1.92, 0.34, 0.84, 0, 1.09, 1.08, PAINT, (x, y, z) => [x * (y > 0 ? 0.98 : 1), y, z]),
      shaped(1.84, 0.62, 0.82, 0, 1.57, 1.08, GLASS, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, y > 0 && z > 0 ? z - 0.3 : z]),
      shaped(1.76, 0.07, 0.56, 0, 1.915, 0.95, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z]),
      box(1.8, 0.05, 0.14, 0, 1.28, 1.44, TRIM),
      ...both((s) => pillar(s * 0.92, 1.26, 1.47, s * 0.875, 1.88, 1.18, 0.08, 0.09, PAINT)),
      ...both((s) => seam(s, 0.965, 0.86, 0.72, 1.46)),
      ...both((s) => box(0.04, 0.035, 0.14, s * 0.965, 1.18, 0.8, CHROME)),
      box(1.95, 0.12, 0.84, 0, 1.1, 1.08, stripe),
    );
    for (const s of [-1, 1]) addTruckMirror(parts, s, 0.94, 1.56, 1.4, 0.06);
    // the patient module: wider than the cab, stripes wrapping round it, drip rail
    parts.push(
      shaped(2.06, 1.72, 2.92, 0, 1.78, -0.78, PAINT, (x, y, z) => [x * (y > 0 ? 0.985 : 1), y, z]),
      box(2.09, 0.2, 2.94, 0, 1.3, -0.78, stripe),
      box(2.09, 0.06, 2.94, 0, 2.42, -0.78, stripe),
      box(2.08, 0.05, 2.94, 0, 2.645, -0.78, ROOFGREY),
      box(0.9, 0.2, 0.8, 0, 2.74, -1.2, ROOFGREY), box(0.7, 0.03, 0.5, 0, 2.855, -1.2, GRILLE),
    );
    // invented roundel: a disc with a white pulse line (deliberately not any protected emblem)
    const pulse = [[-0.22, 0], [-0.08, 0], [-0.03, 0.12], [0.03, -0.14], [0.08, 0], [0.22, 0]];
    const addRoundel = (x, y, z, k, alongZ) => {
      parts.push(alongZ ? cyl(0.3 * k, 0.3 * k, 0.02, 14, x, y, z, roundel, 0, PI / 2) : cyl(0.3 * k, 0.3 * k, 0.02, 14, x, y, z, roundel, PI / 2));
      for (let i = 0; i < pulse.length - 1; i++) {
        const [a0, b0] = pulse[i], [a1, b1] = pulse[i + 1];
        const du = (a1 - a0) * k, dv = (b1 - b0) * k, len = Math.hypot(du, dv) + 0.02, mu = (a0 + a1) * 0.5 * k, mv = y + (b0 + b1) * 0.5 * k;
        const ang = Math.atan2(dv, du);
        if (alongZ) parts.push(box(0.03, 0.035, len, x + Math.sign(x) * 0.012, mv, z + mu, OFFWHITE, -ang, 0, 0));
        else parts.push(box(len, 0.035, 0.03, x + mu, mv, z - 0.012, OFFWHITE, 0, 0, -ang));
      }
    };
    addRoundel(1.04, 1.9, -0.9, 1, true);
    addRoundel(-1.04, 1.9, -0.9, 1, true);
    // kerb side: entry door with a window; driver side: two locker doors
    parts.push(
      seam(-1, 1.035, 1.62, 1.36, -0.2), seam(-1, 1.035, 1.62, 1.36, 0.5), box(0.02, 0.02, 0.72, -1.035, 2.3, 0.15, SEAM),
      box(0.02, 0.4, 0.4, -1.035, 2.0, 0.15, GLASS), box(0.04, 0.035, 0.14, -1.04, 1.55, 0.36, CHROME),
    );
    for (const [z0, z1] of [[-2.1, -1.4], [-0.4, 0.4]]) {
      parts.push(
        seam(1, 1.035, 1.62, 1.1, z0), seam(1, 1.035, 1.62, 1.1, z1),
        box(0.02, 0.02, z1 - z0, 1.035, 2.17, (z0 + z1) / 2, SEAM),
        box(0.04, 0.035, 0.14, 1.04, 1.62, z1 - 0.15, CHROME),
      );
    }
    // rear: twin doors with windows, a small roundel, step, bumper, lamp housings, beacon housings
    parts.push(
      box(0.02, 1.5, 0.02, 0, 1.7, -2.245, SEAM),
      ...both((s) => box(0.48, 0.4, 0.02, s * 0.42, 2.06, -2.247, GLASS)),
      ...both((s) => box(0.04, 0.16, 0.04, s * 0.08, 1.6, -2.26, CHROME)),
      box(1.96, 0.1, 0.28, 0, 0.66, -2.36, TREAD),
      box(2.0, 0.18, 0.12, 0, 0.46, -2.28, BUMPER),
      ...both((s) => box(0.16, 0.5, 0.03, s * 0.9, 1.04, -2.245, GRILLE)),
      ...both((s) => box(0.16, 0.14, 0.12, s * 0.9, 2.56, -2.27, TRIM)),
    );
    addRoundel(0.44, 1.60, -2.252, 0.48, false);
    addPlate(parts, 0.96, -2.27, false);
    // roof light bar on the module's front edge, and corner beacon housings
    parts.push(box(1.6, 0.12, 0.26, 0, 2.7, 0.52, TRIM), ...both((s) => box(0.14, 0.14, 0.04, s * 0.9, 2.45, 0.7, TRIM)));
    // front: grille, lamp bays, chrome bumper
    parts.push(
      box(1.04, 0.24, 0.05, 0, 0.96, 2.2, GRILLE),
      ...[0.9, 0.96, 1.02].map((y) => box(0.96, 0.02, 0.03, 0, y, 2.225, CHROME)),
      ...both((s) => box(0.3, 0.18, 0.05, s * 0.7, 0.96, 2.2, GRILLE)),
      box(1.98, 0.2, 0.16, 0, 0.52, 2.22, CHROME),
    );
    addPlate(parts, 0.52, 2.31, true);
    return merge(parts);
  },

  glow: () => merge([
    ...both((s) => box(0.26, 0.14, 0.04, s * 0.7, 0.96, 2.225, GLOW_HEAD)),
    ...both((s) => box(0.1, 0.14, 0.04, s * 0.9, 0.96, 2.215, GLOW_AMBER)),
    // light bar: alternating red and white lenses
    ...[-0.65, -0.39, -0.13, 0.13, 0.39, 0.65].map((x, i) => box(0.24, 0.1, 0.28, x, 2.72, 0.52, i % 2 ? GLOW_WHITE : GLOW_RED)),
    ...both((s) => box(0.1, 0.1, 0.03, s * 0.9, 2.45, 0.725, s > 0 ? GLOW_RED : GLOW_WHITE)),
    ...both((s) => box(0.12, 0.1, 0.14, s * 0.9, 2.56, -2.27, GLOW_RED)),
    ...both((s) => box(0.12, 0.3, 0.04, s * 0.9, 1.14, -2.26, GLOW_TAIL)),
    ...both((s) => box(0.12, 0.08, 0.04, s * 0.9, 0.88, -2.26, GLOW_REV)),
  ]),
};

// What each model is for, and the seed variants (wiring notes for the integrator).
export const META = {
  hatch: { use: 'everyday traffic and kerbside parking; the commonest car after the sedan', variants: ['plain', 'cyan stripes', 'roof bars', 'black spoiler + stripes'] },
  pickup: { use: 'traffic and parking, more on the key (docks)', variants: ['empty bed', 'toolbox + stripes', 'roll bar, lamps, crates + stripes', 'surfboard + cooler + stripes'] },
  suv: { use: 'traffic and parking, more downtown on the key', variants: ['plain', 'roof rack + stripes', 'bull bar, lamp bar + stripes', 'roof rack + two-tone'] },
  van: { use: 'traffic and parking by day; sliding door on the kerb side', variants: ['passenger', 'panel van', 'passenger + ladder rack + stripe', 'panel van + vent + stripe'] },
  delivery: { use: 'daytime traffic (capped at 3); blank sign panels for names painted by the game', variants: ['pink stripe', 'cyan stripe', 'orange stripe', 'yellow stripe + roof deflector'] },
  icecream: { use: 'the old town on sunny afternoons (capped at 1); serving hatch on the kerb side', variants: ['cream band', 'pink band', 'mint band', 'lemon band'] },
  bus: { use: 'city buses (capped at 2); doors on the kerb side', variants: ['pink stripe', 'cyan stripe', 'amber stripe', 'violet stripe'] },
  garbage: { use: 'early-morning traffic (capped at 1)', variants: ['plain', 'body stripe', 'orange tailgate + stripe', 'blue tailgate + stripe'] },
  ambulance: { use: 'emergency traffic (capped at 1); beacons in glow() above y = 1.5', variants: ['red stripe', 'orange stripe', 'blue stripe', 'teal stripe'] },
};
