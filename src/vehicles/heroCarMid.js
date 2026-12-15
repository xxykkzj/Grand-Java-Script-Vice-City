/**
 * Neon Coast — Mid-Detail Car Procedural Models (A6)
 *
 * Simplified everyday-distance counterparts for all 14 close-up hero vehicle types
 * (vehicles/heroCarModels.js and vehicles/heroCarModels2.js). Each model preserves the
 * close-up's exact silhouette, proportions, colour layout, lamp positions and paintable
 * (`#ffffff`) areas, with its four wheels merged in as 8-sided cylinders so the swap at
 * HERO_R (~34 m) is visually seamless.
 *
 * Conventions:
 * - Metres; y = 0 is road level (bottom of tyres at y = 0); +Z is forward; centred on x = 0.
 * - `#ffffff` is used ONLY on repaintable exterior body panels (matching the close-ups).
 * - Export `mid(id)` returns one non-indexed BufferGeometry with `position`, `normal`, `color`.
 * - Budget: ≤ 700 triangles per car; bus and garbage truck ≤ 1,000 triangles.
 * - Built solely from house helpers (`box`, `cyl`, `shaped`, `tint`, `merge`, `PI`).
 */

import * as THREE from 'three';
import { box, cyl, merge, tint, PI } from '../core/util.js';
import { shaped } from './models.js';

// ---------------------------------------------------------------------------
// Palette (`PAINT` is pure white `#ffffff` for per-instance repainting)
// ---------------------------------------------------------------------------
const PAINT = '#ffffff';
const GLASS = '#18202e';
const TRIM = '#191822';
const BUMPER = '#22212d';
const GRILLE = '#111118';
const WELL = '#0b0b10';
const CHROME = '#cdd2dc';
const ALLOY = '#c1c6d2';
const STEEL = '#585d6a';
const TYRE = '#0e0e14';
const PLATE = '#e8e2d2';
const CREAM = '#fbf7f0';
const BEDLINER = '#24232c';
const INTERIOR = '#1c1a24';
const TREAD = '#8e93a0';
const ROOFGREY = '#d8dbe2';
const OFFWHITE = '#f6f8fa';

const GLOW_HEAD = '#fff8dc';
const GLOW_TAIL = '#ff142c';
const GLOW_AMBER = '#ff9c18';
const GLOW_TAXI = '#ffd24c';
const GLOW_RED = '#ff2244';
const GLOW_WHITE = '#f4f8ff';
const GLOW_SIGN = '#ffb000';

const both = (f) => [f(1), f(-1)];

// ---------------------------------------------------------------------------
// Shared simplified building blocks
// ---------------------------------------------------------------------------

// Flat-ended sheared pillar connecting (x0, y0, z0) -> (x1, y1, z1) with horizontal caps.
function pillar(x0, y0, z0, x1, y1, z1, tx, tz, hex) {
  const h = y1 - y0;
  const dx = (x1 - x0) * 0.5;
  const dz = (z1 - z0) * 0.5;
  return shaped(tx, h, tz, (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5, hex, (lx, ly, lz) => [
    lx + (ly > 0 ? dx : -dx),
    ly,
    lz + (ly > 0 ? dz : -dz),
  ]);
}

// Four merged wheels: 8-sided tyres (divisible by 4 so bottom touches y = 0.0000 cleanly)
// plus 6-sided hubs matching each close-up's rim tone. Total: 224 triangles for all 4 wheels.
function addWheels(parts, wheelAt, r, w, rimHex, rimScale = 0.62) {
  for (const [x, y, z] of wheelAt) {
    parts.push(
      cyl(r, r, w, 8, x, y, z, TYRE, 0, PI / 2),
      cyl(r * rimScale, r * rimScale, w * 1.05, 6, x, y, z, rimHex, 0, PI / 2),
    );
  }
}

// Simplified lower chassis with genuine recessed dark wheel wells (48-60 triangles total,
// vs ~600 in the close-ups). Trapezoidal cutout walls clear the tyres cleanly on every type.
function addMidChassis(parts, {
  halfW, depth, yBot, yBelt, zFront, zRear, zFA, zRA, rw, rArchF, rArchR, yWellTop = yBelt - 0.02,
}) {
  const rOpenF = Math.max(rw + 0.055, rArchF - 0.01);
  const rOpenR = Math.max(rw + 0.055, rArchR - 0.01);
  const yCut = Math.min(yBelt, rw + Math.max(rArchF, rArchR) - 0.03);
  const hCut = yCut - yBot;
  const yCutMid = (yBot + yCut) * 0.5;
  const innerW = Math.max(0.4, (halfW - depth) * 2);
  const fullL = zFront - zRear;
  const wellH = Math.max(0.08, yWellTop - yBot);

  // Recessed dark wheel-well backing + floorpan (capped at yWellTop so low noses / open cockpits stay clean)
  parts.push(box(innerW, wellH, fullL - 0.14, 0, yBot + wellH * 0.5, (zFront + zRear) * 0.5, WELL));

  // Upper full-width fender crown strip above the wheel cutouts (when yBelt sits above yCut)
  if (yBelt - yCut > 0.012) {
    const hTop = yBelt - yCut;
    parts.push(box(halfW * 2, hTop, fullL, 0, yCut + hTop * 0.5, (zFront + zRear) * 0.5, PAINT));
  }

  // Centre sill between front and rear wheel openings (bevelled lower rocker + trapezoidal arch walls)
  const zMid0 = zRA + rOpenR;
  const zMid1 = zFA - rOpenF;
  if (zMid1 - zMid0 > 0.05 && hCut > 0.02) {
    const midL = zMid1 - zMid0;
    const zMidC = (zMid0 + zMid1) * 0.5;
    const topExtF = rOpenF * 0.28;
    const topExtR = rOpenR * 0.28;
    parts.push(shaped(halfW * 2, hCut, midL, 0, yCutMid, zMidC, PAINT, (lx, ly, lz) => [
      lx - (ly < 0 ? Math.sign(lx) * 0.035 : 0),
      ly,
      ly > 0 ? (lz > 0 ? lz + topExtF : lz - topExtR) : lz,
    ]));
  }

  // Front overhang ahead of front wheel opening
  const fOverL = zFront - (zFA + rOpenF);
  if (fOverL > 0.05 && hCut > 0.02) {
    const topExtF = rOpenF * 0.28;
    parts.push(shaped(halfW * 2, hCut, fOverL, 0, yCutMid, zFA + rOpenF + fOverL * 0.5, PAINT, (lx, ly, lz) => [
      lx - (lz > 0 ? Math.sign(lx) * 0.035 : 0) - (ly < 0 ? Math.sign(lx) * 0.03 : 0),
      ly + (lz > 0 && ly < 0 ? 0.05 : 0),
      ly > 0 && lz < 0 ? lz - topExtF : lz,
    ]));
  }

  // Rear overhang behind rear wheel opening
  const rOverL = (zRA - rOpenR) - zRear;
  if (rOverL > 0.05 && hCut > 0.02) {
    const topExtR = rOpenR * 0.28;
    parts.push(shaped(halfW * 2, hCut, rOverL, 0, yCutMid, zRear + rOverL * 0.5, PAINT, (lx, ly, lz) => [
      lx - (lz < 0 ? Math.sign(lx) * 0.03 : 0) - (ly < 0 ? Math.sign(lx) * 0.03 : 0),
      ly + (lz < 0 && ly < 0 ? 0.06 : 0),
      ly > 0 && lz > 0 ? lz + topExtR : lz,
    ]));
  }
}

// Simplified single-block side mirror matching close-up's outer X reach (12 tris per side).
function addMidMirror(parts, side, xBase, yBase, zBase, hex = PAINT) {
  parts.push(box(0.14, 0.09, 0.09, side * (xBase + 0.12), yBase + 0.03, zBase - 0.01, hex));
}

// Simplified tall commercial mirror matching close-up's outer X reach (24 tris per side).
function addMidTruckMirror(parts, side, x, y, z, reach = 0.1) {
  parts.push(
    box(reach + 0.04, 0.04, 0.04, side * (x + reach * 0.5), y, z, TRIM),
    box(0.07, 0.4, 0.17, side * (x + reach + 0.035), y, z, TRIM),
  );
}

// ===========================================================================
// 1. SEDAN — 80s 4-door saloon
// ===========================================================================
function buildSedan() {
  const parts = [];
  addWheels(parts, [[0.84, 0.34, 1.36], [-0.84, 0.34, 1.36], [0.84, 0.34, -1.32], [-0.84, 0.34, -1.32]], 0.34, 0.25, ALLOY);
  addMidChassis(parts, {
    halfW: 0.94, depth: 0.34, yBot: 0.24, yBelt: 0.78,
    zFront: 2.18, zRear: -2.18, zFA: 1.36, zRA: -1.32, rw: 0.34, rArchF: 0.42, rArchR: 0.42,
  });

  // Upper shoulder deck: sloping bonnet, mid-cabin sills, boot deck
  parts.push(
    shaped(1.88, 0.18, 1.46, 0, 0.87, 1.43, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.95 : 1) * (z > 0 ? 0.96 : 1), y > 0 && z > 0 ? y - 0.11 : y, z,
    ]),
    shaped(1.88, 0.16, 1.92, 0, 0.86, -0.24, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z]),
    shaped(1.88, 0.18, 1.0, 0, 0.87, -1.66, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.95 : 1) * (z < 0 ? 0.96 : 1), y > 0 && z < 0 ? y - 0.04 : y, z,
    ]),
    // Greenhouse: recessed dark glass + bevelled roof
    shaped(1.52, 0.48, 1.88, 0, 1.16, -0.24, GLASS, (x, y, z) => [
      x * (y > 0 ? 0.82 : 1), y, y > 0 ? (z > 0 ? z - 0.44 : z + 0.34) : z,
    ]),
    shaped(1.36, 0.07, 1.16, 0, 1.41, -0.29, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z * (y > 0 ? 0.95 : 1)]),
    // Side rubbing strip spanning full width
    box(1.93, 0.065, 1.72, 0, 0.6, 0.02, TRIM),
  );

  for (const s of [-1, 1]) {
    parts.push(
      pillar(s * 0.8, 0.92, 0.7, s * 0.65, 1.4, 0.27, 0.085, 0.1, PAINT),
      pillar(s * 0.8, 0.92, -0.22, s * 0.65, 1.4, -0.22, 0.075, 0.1, TRIM),
      pillar(s * 0.8, 0.92, -1.16, s * 0.65, 1.4, -0.84, 0.1, 0.24, PAINT),
    );
    addMidMirror(parts, s, 0.84, 0.96, 0.54, PAINT);
  }

  // Front fascia, headlamps at lights.head (±0.64, 0.67, 2.21)
  parts.push(
    box(1.76, 0.28, 0.08, 0, 0.66, 2.16, GRILLE),
    box(0.88, 0.2, 0.05, 0, 0.66, 2.19, CHROME),
    box(0.8, 0.14, 0.06, 0, 0.66, 2.2, GRILLE),
    box(1.92, 0.17, 0.14, 0, 0.42, 2.2, BUMPER),
    box(1.94, 0.04, 0.04, 0, 0.43, 2.26, CHROME),
    box(1.72, 0.1, 0.1, 0, 0.29, 2.14, TRIM),
    ...both((s) => box(0.36, 0.14, 0.04, s * 0.64, 0.67, 2.205, GLOW_HEAD)),
    ...both((s) => box(0.11, 0.13, 0.06, s * 0.87, 0.66, 2.18, GLOW_AMBER)),
  );

  // Rear fascia, tail lamps at lights.tail (±0.64, 0.74, -2.21)
  parts.push(
    box(1.78, 0.24, 0.08, 0, 0.74, -2.16, GRILLE),
    box(1.92, 0.17, 0.14, 0, 0.44, -2.2, BUMPER),
    box(1.94, 0.04, 0.04, 0, 0.45, -2.26, CHROME),
    box(0.36, 0.11, 0.02, 0, 0.68, -2.205, PLATE),
    box(0.09, 0.09, 0.22, -0.58, 0.27, -2.195, CHROME),
    ...both((s) => box(0.46, 0.14, 0.04, s * 0.6, 0.745, -2.205, GLOW_TAIL)),
    ...both((s) => box(0.13, 0.12, 0.05, s * 0.86, 0.75, -2.19, GLOW_AMBER)),
    box(0.46, 0.05, 0.03, 0, 0.79, -2.19, GLOW_TAIL),
  );
  return merge(parts);
}

// ===========================================================================
// 2. COUPE — Open-top 80s convertible with sunken 2-seat cockpit
// ===========================================================================
function buildCoupe() {
  const parts = [];
  const SEAT = '#7f223e';
  const TEAL_LINE = '#18e6f0';

  addWheels(parts, [[0.83, 0.33, 1.34], [-0.83, 0.33, 1.34], [0.83, 0.33, -1.3], [-0.83, 0.33, -1.3]], 0.33, 0.26, CHROME);
  addMidChassis(parts, {
    halfW: 0.92, depth: 0.32, yBot: 0.22, yBelt: 0.74,
    zFront: 2.14, zRear: -2.14, zFA: 1.34, zRA: -1.3, rw: 0.33, rArchF: 0.4, rArchR: 0.4, yWellTop: 0.57,
  });

  // Upper body framing the sunken cockpit
  parts.push(
    shaped(1.84, 0.18, 1.7, 0, 0.83, 1.27, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.95 : 1) * (z > 0 ? 0.94 : 1), y > 0 && z > 0 ? y - 0.14 : y, z,
    ]),
    shaped(1.84, 0.2, 1.16, 0, 0.84, -1.54, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.95 : 1) * (z < 0 ? 0.95 : 1), y, z,
    ]),
    shaped(1.52, 0.14, 0.36, 0, 0.98, -1.1, TRIM, (x, y, z) => [x * (y > 0 ? 0.92 : 1), y, z]),
    shaped(1.66, 0.09, 0.2, 0, 0.96, -2.04, PAINT, (x, y, z) => [x * 0.97, y > 0 && z < 0 ? y + 0.05 : y, z]),
    ...both((s) => shaped(0.2, 0.18, 1.44, s * 0.82, 0.83, -0.26, PAINT, (x, y, z) => [x * (y > 0 ? 0.86 : 1), y, z])),
    // Sunken cockpit dashboard
    box(1.48, 0.26, 0.34, 0, 0.86, 0.32, TRIM),
    // Raked chrome-framed windscreen
    box(1.52, 0.055, 0.06, 0, 1.35, 0.11, CHROME, -0.58),
    ...both((s) => pillar(s * 0.82, 0.92, 0.4, s * 0.74, 1.35, 0.11, 0.065, 0.065, CHROME)),
    shaped(1.52, 0.43, 0.035, 0, 1.135, 0.255, GLASS, (x, y, z) => [
      x * (y > 0 ? 0.92 : 1), y, z + (y > 0 ? -0.14 : 0.14),
    ]),
  );

  // Two bucket seats + twin chrome sports roll hoops behind the headrests
  for (const sx of [0.4, -0.4]) {
    parts.push(
      box(0.5, 0.14, 0.52, sx, 0.64, -0.34, SEAT),
      box(0.44, 0.66, 0.12, sx, 0.96, -0.64, SEAT, -0.17),
      box(0.055, 0.36, 0.055, sx + 0.18, 1.15, -0.94, CHROME),
      box(0.055, 0.36, 0.055, sx - 0.18, 1.15, -0.94, CHROME),
      box(0.41, 0.055, 0.055, sx, 1.33, -0.94, CHROME),
    );
  }

  // Side cyan stripe + mirrors
  for (const s of [-1, 1]) {
    parts.push(box(0.03, 0.04, 1.72, s * 0.925, 0.66, 0.02, TEAL_LINE));
    addMidMirror(parts, s, 0.84, 0.92, 0.44, PAINT);
  }

  // Front & rear fascia with chrome bumper strips & lamps at lights.head / lights.tail
  parts.push(
    box(1.74, 0.18, 0.08, 0, 0.61, 2.12, GRILLE),
    box(1.88, 0.14, 0.14, 0, 0.39, 2.16, BUMPER),
    box(1.9, 0.045, 0.05, 0, 0.4, 2.22, CHROME),
    ...both((s) => box(0.42, 0.1, 0.04, s * 0.62, 0.63, 2.15, GLOW_HEAD)),
    box(1.76, 0.2, 0.08, 0, 0.76, -2.12, GRILLE),
    box(1.88, 0.14, 0.14, 0, 0.4, -2.16, BUMPER),
    box(1.9, 0.045, 0.05, 0, 0.41, -2.22, CHROME),
    box(1.66, 0.12, 0.04, 0, 0.76, -2.16, GLOW_TAIL),
  );
  return merge(parts);
}

// ===========================================================================
// 3. WEDGE — Ultra-low 80s wedge supercar with pop-up lights & bridge wing
// ===========================================================================
function buildWedge() {
  const parts = [];
  const CARBON = '#1c1c28';

  addWheels(parts, [[0.88, 0.34, 1.38], [-0.88, 0.34, 1.38], [0.91, 0.34, -1.34], [-0.91, 0.34, -1.34]], 0.34, 0.28, ALLOY);
  addMidChassis(parts, {
    halfW: 1.0, depth: 0.38, yBot: 0.17, yBelt: 0.7,
    zFront: 2.22, zRear: -2.22, zFA: 1.38, zRA: -1.34, rw: 0.34, rArchF: 0.41, rArchR: 0.43, yWellTop: 0.48,
  });

  // Sloping wedge nose, front chin splitter & intake, pop-up headlight pods
  parts.push(
    shaped(1.98, 0.26, 1.64, 0, 0.68, 1.44, PAINT, (x, y, z) => [
      x * (z > 0 ? 0.92 : 1) * (y > 0 ? 0.96 : 1),
      y > 0 ? (z > 0 ? y - 0.3 : y + 0.04) : (z > 0 ? y - 0.12 : y),
      z,
    ]),
    ...both((s) => shaped(0.42, 0.16, 1.1, s * 0.78, 0.75, 1.24, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.88 : 1), y > 0 && z > 0 ? y - 0.14 : y, z,
    ])),
    shaped(1.9, 0.1, 0.28, 0, 0.2, 2.16, CARBON, (x, y, z) => [x * (z > 0 ? 0.92 : 1), y, z]),
    box(1.16, 0.14, 0.12, 0, 0.31, 2.21, GRILLE),
    // Pop-up headlight pods + lenses at lights.head (±0.58, 0.74, 1.88)
    ...both((s) => shaped(0.36, 0.16, 0.34, s * 0.58, 0.72, 1.72, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.92 : 1), y > 0 && z < 0 ? y - 0.1 : y, z,
    ])),
    ...both((s) => box(0.28, 0.1, 0.04, s * 0.58, 0.73, 1.89, GLOW_HEAD)),
  );

  // Forward-slung canopy, rear haunches, mid-engine bay & louvres
  parts.push(
    shaped(1.56, 0.38, 1.56, 0, 0.93, 0.04, GLASS, (x, y, z) => [
      x * (y > 0 ? 0.78 : 1), y, y > 0 ? (z > 0 ? z - 0.56 : z + 0.18) : z,
    ]),
    shaped(1.24, 0.065, 0.84, 0, 1.12, -0.18, PAINT, (x, y, z) => [x * (y > 0 ? 0.92 : 1), y, z]),
    shaped(2.02, 0.22, 1.62, 0, 0.81, -1.44, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.96 : 1) * (z < 0 ? 0.96 : 1), y, z,
    ]),
    box(0.98, 0.08, 1.24, 0, 0.89, -1.36, GRILLE),
    box(0.94, 0.03, 0.16, 0, 0.96, -1.04, CARBON, -0.24),
    box(0.94, 0.03, 0.16, 0, 0.96, -1.48, CARBON, -0.24),
  );

  // A-pillars, flying buttresses, side intake scoops, aero skirts & mirrors
  for (const s of [-1, 1]) {
    parts.push(
      pillar(s * 0.79, 0.74, 0.8, s * 0.61, 1.12, 0.24, 0.08, 0.09, PAINT),
      shaped(0.16, 0.32, 1.12, s * 0.66, 0.96, -1.04, PAINT, (lx, ly, lz) => [lx, ly > 0 && lz < 0 ? ly - 0.24 : ly, lz]),
      box(0.17, 0.28, 0.56, s * 1.0, 0.54, -0.58, GRILLE),
    );
    addMidMirror(parts, s, 0.86, 0.82, 0.48, PAINT);
  }
  parts.push(box(2.08, 0.08, 1.88, 0, 0.21, 0.02, CARBON));

  // Bridge rear wing, tail panel, diffuser, exhaust & tail-light bars at lights.tail (±0.64, 0.72, -2.26)
  parts.push(
    shaped(1.94, 0.06, 0.34, 0, 1.12, -2.06, PAINT, (x, y, z) => [x, z < 0 ? y + 0.03 : y, z]),
    ...both((s) => box(0.06, 0.24, 0.38, s * 0.96, 1.04, -2.06, PAINT)),
    ...both((s) => box(0.08, 0.22, 0.22, s * 0.46, 1.0, -2.04, CARBON)),
    box(1.9, 0.28, 0.08, 0, 0.72, -2.22, GRILLE),
    box(1.96, 0.2, 0.14, 0, 0.38, -2.22, CARBON),
    ...both((s) => box(0.22, 0.08, 0.22, s * 0.45, 0.28, -2.26, CHROME)),
    box(1.76, 0.065, 0.04, 0, 0.77, -2.26, GLOW_TAIL),
    box(1.76, 0.065, 0.04, 0, 0.66, -2.26, GLOW_TAIL),
  );
  return merge(parts);
}

// ===========================================================================
// 4. MUSCLE — Long-bonnet fastback muscle car
// ===========================================================================
function buildMuscle() {
  const parts = [];
  const STRIPE = '#1c162e';

  addWheels(parts, [[0.86, 0.36, 1.54], [-0.86, 0.36, 1.54], [0.89, 0.36, -1.48], [-0.89, 0.36, -1.48]], 0.36, 0.29, CHROME);
  addMidChassis(parts, {
    halfW: 0.97, depth: 0.36, yBot: 0.24, yBelt: 0.82,
    zFront: 2.42, zRear: -2.42, zFA: 1.54, zRA: -1.48, rw: 0.36, rArchF: 0.44, rArchR: 0.46,
  });

  // Long bonnet, blower scoop, shoulders, rear deck with ducktail & haunches
  parts.push(
    shaped(1.94, 0.18, 2.0, 0, 0.91, 1.42, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.96 : 1) * (z > 0 ? 0.97 : 1), y > 0 && z > 0.4 ? y - 0.07 : y, z,
    ]),
    shaped(0.56, 0.15, 0.96, 0, 1.05, 1.24, TRIM, (x, y, z) => [
      x * (y > 0 ? 0.88 : 1), y > 0 && z < 0 ? y - 0.05 : y, z,
    ]),
    box(0.48, 0.09, 0.06, 0, 1.06, 1.72, CHROME),
    shaped(1.94, 0.16, 1.76, 0, 0.9, -0.44, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z]),
    shaped(1.94, 0.18, 1.12, 0, 0.91, -1.86, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.96 : 1) * (z < 0 ? 0.96 : 1), y > 0 && z < -0.25 ? y + 0.08 : y, z,
    ]),
    shaped(2.04, 0.24, 1.18, 0, 0.8, -1.46, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z]),
  );

  // Fastback glass, roof, louvres, A-pillars & sweeping C-pillars
  parts.push(
    shaped(1.56, 0.44, 1.88, 0, 1.18, -0.52, GLASS, (x, y, z) => [
      x * (y > 0 ? 0.82 : 1), y, y > 0 ? (z > 0 ? z - 0.46 : z + 0.56) : z,
    ]),
    shaped(1.34, 0.07, 0.96, 0, 1.4, -0.46, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z]),
    box(1.16, 0.03, 0.14, 0, 1.28, -1.11, TRIM, -0.46),
    box(1.16, 0.03, 0.14, 0, 1.11, -1.39, TRIM, -0.46),
  );

  // Twin racing stripes along bonnet, roof (reaching y = 1.450) & boot deck
  for (const sx of [0.38, -0.38]) {
    parts.push(
      shaped(0.13, 0.02, 1.88, sx, 1.0, 1.4, STRIPE, (lx, ly, lz) => [lx, lz > 0.42 ? ly - 0.065 : ly, lz]),
      box(0.13, 0.02, 0.92, sx * 0.72, 1.44, -0.46, STRIPE),
      shaped(0.13, 0.02, 0.96, sx, 1.005, -1.9, STRIPE, (lx, ly, lz) => [lx, lz < -0.22 ? ly + 0.075 : ly, lz]),
    );
  }

  for (const s of [-1, 1]) {
    parts.push(
      pillar(s * 0.8, 0.96, 0.42, s * 0.66, 1.4, 0, 0.085, 0.09, PAINT),
      shaped(0.14, 0.44, 0.84, s * 0.7, 1.18, -1.16, PAINT, (lx, ly, lz) => [
        lx * (ly > 0 ? 0.88 : 1), ly > 0 && lz < 0 ? ly - 0.34 : ly, lz,
      ]),
    );
    addMidMirror(parts, s, 0.88, 0.98, 0.26, CHROME);
  }

  // Front grille, twin-pair headlights at lights.head (±0.64, 0.72, 2.45), chrome bumper & chin spoiler
  parts.push(
    box(1.86, 0.3, 0.1, 0, 0.72, 2.4, GRILLE),
    box(2.0, 0.17, 0.2, 0, 0.42, 2.46, CHROME),
    box(1.8, 0.12, 0.12, 0, 0.26, 2.38, TRIM),
    ...both((s) => box(0.4, 0.16, 0.04, s * 0.62, 0.72, 2.46, GLOW_HEAD)),
  );

  // Rear fascia, chrome bumper, twin tailpipes & red tail lamps at lights.tail (±0.62, 0.76, -2.46)
  parts.push(
    box(1.84, 0.26, 0.08, 0, 0.76, -2.41, GRILLE),
    box(2.0, 0.17, 0.2, 0, 0.44, -2.46, CHROME),
    ...both((s) => box(0.11, 0.11, 0.26, s * 0.58, 0.27, -2.44, CHROME)),
    ...both((s) => box(0.48, 0.16, 0.04, s * 0.58, 0.76, -2.455, GLOW_TAIL)),
  );
  return merge(parts);
}

// ===========================================================================
// 5. TAXI — Boxy 80s 4-door cab with amber roof sign & checker belt
// ===========================================================================
function buildTaxi() {
  const parts = [];
  const CHECK_A = '#1a1822';
  const CHECK_B = '#f2b824';

  // Black steelie wheels with bright chrome dog-dish centre hubcap
  addWheels(parts, [[0.85, 0.35, 1.38], [-0.85, 0.35, 1.38], [0.85, 0.35, -1.34], [-0.85, 0.35, -1.34]], 0.35, 0.25, CHROME, 0.45);
  addMidChassis(parts, {
    halfW: 0.95, depth: 0.34, yBot: 0.25, yBelt: 0.82,
    zFront: 2.2, zRear: -2.2, zFA: 1.38, zRA: -1.34, rw: 0.35, rArchF: 0.43, rArchR: 0.43,
  });

  // Boxy upper body, upright greenhouse, roof topper & whip antenna (y max = 1.790)
  parts.push(
    shaped(1.9, 0.16, 1.44, 0, 0.9, 1.48, PAINT, (x, y, z) => [x * (y > 0 ? 0.96 : 1), y > 0 && z > 0 ? y - 0.05 : y, z]),
    shaped(1.9, 0.15, 1.94, 0, 0.895, -0.19, PAINT, (x, y, z) => [x * (y > 0 ? 0.96 : 1), y, z]),
    shaped(1.9, 0.16, 1.06, 0, 0.9, -1.67, PAINT, (x, y, z) => [x * (y > 0 ? 0.96 : 1), y > 0 && z < 0 ? y - 0.03 : y, z]),
    shaped(1.62, 0.54, 1.94, 0, 1.23, -0.2, GLASS, (x, y, z) => [
      x * (y > 0 ? 0.88 : 1), y, y > 0 ? (z > 0 ? z - 0.26 : z + 0.22) : z,
    ]),
    shaped(1.48, 0.075, 1.46, 0, 1.515, -0.22, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z * (y > 0 ? 0.96 : 1)]),
    // Illuminated amber roof taxi sign box
    box(0.7, 0.045, 0.26, 0, 1.57, -0.08, TRIM),
    shaped(0.62, 0.14, 0.23, 0, 1.64, -0.08, GLOW_TAXI, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z * (y > 0 ? 0.92 : 1)]),
    box(0.64, 0.03, 0.21, 0, 1.72, -0.08, TRIM),
    // Rear radio whip antenna
    box(0.025, 0.82, 0.025, -0.78, 1.38, -1.86, CHROME),
  );

  for (const s of [-1, 1]) {
    parts.push(
      pillar(s * 0.82, 0.96, 0.76, s * 0.72, 1.5, 0.5, 0.085, 0.09, PAINT),
      pillar(s * 0.82, 0.96, -0.18, s * 0.72, 1.5, -0.18, 0.08, 0.12, PAINT),
      pillar(s * 0.82, 0.96, -1.14, s * 0.72, 1.5, -0.92, 0.1, 0.24, PAINT),
    );
    addMidMirror(parts, s, 0.86, 0.98, 0.62, CHROME);
  }

  // Two-tone checker belt spanning full body width (renders cleanly on both doors at half the tris)
  parts.push(box(1.912, 0.13, 1.75, 0, 0.658, -0.03, CHECK_B));
  for (let k = 0; k < 3; k++) {
    parts.push(box(1.922, 0.065, 0.28, 0, 0.69, 0.64 - k * 0.58, CHECK_A));
  }
  for (let k = 0; k < 3; k++) {
    parts.push(box(1.922, 0.065, 0.28, 0, 0.625, 0.35 - k * 0.58, CHECK_A));
  }

  // Front fascia, formal dark chrome-trimmed grille, heavy chrome bumper, headlamps at lights.head (±0.66, 0.70, 2.24)
  parts.push(
    box(1.82, 0.3, 0.08, 0, 0.7, 2.19, GRILLE),
    box(0.88, 0.26, 0.05, 0, 0.7, 2.215, CHROME),
    box(0.76, 0.2, 0.05, 0, 0.7, 2.225, GRILLE),
    box(1.94, 0.2, 0.24, 0, 0.44, 2.24, CHROME),
    ...both((s) => box(0.42, 0.15, 0.04, s * 0.68, 0.71, 2.235, GLOW_HEAD)),
  );

  // Rear fascia, heavy chrome bumper, tail lamps at lights.tail (±0.72, 0.74, -2.23)
  parts.push(
    box(1.84, 0.28, 0.08, 0, 0.74, -2.19, GRILLE),
    box(1.94, 0.2, 0.2, 0, 0.45, -2.24, CHROME),
    ...both((s) => box(0.32, 0.22, 0.04, s * 0.72, 0.74, -2.23, GLOW_TAIL)),
  );
  return merge(parts);
}

// ===========================================================================
// 6. HATCH — Three-door 80s hot hatch (short nose, long roof, upright tail)
// ===========================================================================
function buildHatch() {
  const parts = [];
  addWheels(parts, [[0.78, 0.31, 1.3], [-0.78, 0.31, 1.3], [0.78, 0.31, -1.18], [-0.78, 0.31, -1.18]], 0.31, 0.22, ALLOY);
  addMidChassis(parts, {
    halfW: 0.88, depth: 0.3, yBot: 0.22, yBelt: 0.74,
    zFront: 2.02, zRear: -2.02, zFA: 1.3, zRA: -1.18, rw: 0.31, rArchF: 0.38, rArchR: 0.38,
  });

  // Short bonnet, waist, tall upright hatch glasshouse, roof & roof-edge spoiler
  parts.push(
    shaped(1.72, 0.14, 1.32, 0, 0.81, 1.36, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.95 : 1) * (z > 0 ? 0.96 : 1), y > 0 && z > 0 ? y - 0.09 : y, z,
    ]),
    shaped(1.74, 0.14, 2.72, 0, 0.81, -0.66, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z]),
    shaped(1.5, 0.52, 2.54, 0, 1.14, -0.65, GLASS, (x, y, z) => [
      x * (y > 0 ? 0.86 : 1), y, y > 0 ? (z > 0 ? z - 0.5 : z + 0.14) : z,
    ]),
    shaped(1.34, 0.07, 1.92, 0, 1.43, -0.83, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z * (y > 0 ? 0.97 : 1)]),
    shaped(1.32, 0.05, 0.24, 0, 1.45, -1.84, PAINT, (x, y, z) => [x, y > 0 && z < 0 ? y + 0.03 : y, z]),
    // Rubbing strip spanning full width
    box(1.815, 0.08, 1.66, 0, 0.5, 0.06, TRIM),
  );

  for (const s of [-1, 1]) {
    parts.push(
      pillar(s * 0.76, 0.88, 0.62, s * 0.665, 1.4, 0.12, 0.08, 0.09, PAINT),
      pillar(s * 0.76, 0.88, -0.52, s * 0.665, 1.4, -0.52, 0.07, 0.1, TRIM),
      pillar(s * 0.76, 0.88, -1.46, s * 0.665, 1.4, -1.3, 0.09, 0.4, PAINT),
      pillar(s * 0.76, 0.88, -1.9, s * 0.665, 1.4, -1.76, 0.08, 0.09, PAINT),
    );
    addMidMirror(parts, s, 0.78, 0.93, 0.52, PAINT);
  }

  // Front fascia, wraparound bumper, headlamps at lights.head (±0.56, 0.64, 2.05)
  parts.push(
    box(1.66, 0.18, 0.06, 0, 0.64, 2.0, GRILLE),
    box(1.8, 0.18, 0.14, 0, 0.4, 2.03, BUMPER),
    box(1.62, 0.08, 0.1, 0, 0.27, 1.98, TRIM),
    box(0.36, 0.11, 0.02, 0, 0.42, 2.124, PLATE),
    ...both((s) => box(0.4, 0.13, 0.04, s * 0.56, 0.64, 2.03, GLOW_HEAD)),
    ...both((s) => box(0.1, 0.12, 0.05, s * 0.82, 0.64, 2.01, GLOW_AMBER)),
  );

  // Rear fascia, wraparound bumper, plate, tail lamps at lights.tail (±0.58, 0.74, -2.05)
  parts.push(
    box(1.66, 0.26, 0.06, 0, 0.74, -2.0, GRILLE),
    box(1.8, 0.18, 0.14, 0, 0.42, -2.03, BUMPER),
    box(0.36, 0.11, 0.02, 0, 0.74, -2.055, PLATE),
    ...both((s) => box(0.44, 0.16, 0.04, s * 0.58, 0.74, -2.03, GLOW_TAIL)),
    box(0.4, 0.03, 0.03, 0, 1.44, -1.97, GLOW_TAIL),
  );
  return merge(parts);
}

// ===========================================================================
// 7. PICKUP — Compact regular-cab 80s pickup with open bed
// ===========================================================================
function buildPickup() {
  const parts = [];
  addWheels(parts, [[0.86, 0.37, 1.42], [-0.86, 0.37, 1.42], [0.86, 0.37, -1.32], [-0.86, 0.37, -1.32]], 0.37, 0.27, '#e4dfd2');
  addMidChassis(parts, {
    halfW: 0.98, depth: 0.34, yBot: 0.34, yBelt: 0.86,
    zFront: 2.12, zRear: -2.14, zFA: 1.42, zRA: -1.32, rw: 0.37, rArchF: 0.45, rArchR: 0.45,
  });

  // Nose & regular cab
  parts.push(
    shaped(1.92, 0.28, 1.36, 0, 1.0, 1.44, PAINT, (x, y, z) => [x * (y > 0 ? 0.96 : 1), y > 0 && z > 0 ? y - 0.06 : y, z]),
    shaped(1.96, 0.36, 1.26, 0, 1.04, 0.15, PAINT, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y, z]),
    shaped(1.72, 0.46, 1.2, 0, 1.45, 0.14, GLASS, (x, y, z) => [
      x * (y > 0 ? 0.9 : 1), y, y > 0 ? (z > 0 ? z - 0.36 : z + 0.06) : z,
    ]),
    shaped(1.6, 0.07, 0.82, 0, 1.715, -0.01, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, z * (y > 0 ? 0.95 : 1)]),
    box(0.48, 0.035, 0.05, 0, 1.755, 0.37, GLOW_AMBER),
  );

  for (const s of [-1, 1]) {
    parts.push(
      pillar(s * 0.85, 1.22, 0.73, s * 0.765, 1.68, 0.38, 0.08, 0.09, PAINT),
      pillar(s * 0.85, 1.22, -0.4, s * 0.765, 1.68, -0.36, 0.1, 0.14, PAINT),
    );
    addMidMirror(parts, s, 0.92, 1.3, 0.64, CHROME);
  }

  // Open bed: bulkhead, side walls with rail caps, bedliner floor, tailgate
  parts.push(
    box(1.96, 0.4, 0.08, 0, 1.06, -0.52, PAINT),
    ...both((s) => box(0.08, 0.4, 1.6, s * 0.94, 1.06, -1.32, PAINT)),
    ...both((s) => box(0.12, 0.03, 1.66, s * 0.94, 1.275, -1.33, TRIM)),
    box(1.8, 0.04, 1.58, 0, 0.88, -1.32, BEDLINER),
    box(1.8, 0.4, 0.07, 0, 1.06, -2.1, PAINT),
    box(1.84, 0.03, 0.1, 0, 1.275, -2.1, TRIM),
  );

  // Front fascia: chrome grille & bumper, quad-width headlamps at lights.head (±0.61, 0.95, 2.18)
  parts.push(
    box(1.84, 0.3, 0.06, 0, 0.94, 2.13, GRILLE),
    box(1.88, 0.035, 0.05, 0, 1.095, 2.14, CHROME),
    box(1.88, 0.035, 0.05, 0, 0.785, 2.14, CHROME),
    box(1.98, 0.18, 0.16, 0, 0.56, 2.18, CHROME),
    box(0.36, 0.11, 0.02, 0, 0.62, 2.284, PLATE),
    ...both((s) => box(0.38, 0.14, 0.04, s * 0.61, 0.95, 2.165, GLOW_HEAD)),
    ...both((s) => box(0.16, 0.06, 0.04, s * 0.66, 0.56, 2.27, GLOW_AMBER)),
  );

  // Rear chrome step bumper, plate & corner vertical tail lamps at lights.tail (±0.94, 1.06, -2.17)
  parts.push(
    box(1.98, 0.16, 0.18, 0, 0.62, -2.18, CHROME),
    box(0.36, 0.11, 0.02, 0, 0.62, -2.289, PLATE),
    ...both((s) => box(0.08, 0.28, 0.035, s * 0.94, 1.06, -2.155, GLOW_TAIL)),
  );
  return merge(parts);
}

// ===========================================================================
// 8. SUV — Boxy two-door 80s 4x4 with fender flares, running boards & spare
// ===========================================================================
function buildSuv() {
  const parts = [];
  addWheels(parts, [[0.9, 0.4, 1.3], [-0.9, 0.4, 1.3], [0.9, 0.4, -1.26], [-0.9, 0.4, -1.26]], 0.4, 0.3, '#3e414c');
  addMidChassis(parts, {
    halfW: 1.02, depth: 0.36, yBot: 0.4, yBelt: 1.02,
    zFront: 2.02, zRear: -2.02, zFA: 1.3, zRA: -1.26, rw: 0.4, rArchF: 0.48, rArchR: 0.48,
  });

  // Boxy hood, waist, tall upright glasshouse & flat roof (top y = 1.840)
  parts.push(
    shaped(1.98, 0.18, 1.18, 0, 1.11, 1.43, PAINT, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y > 0 && z > 0 ? y - 0.03 : y, z]),
    shaped(2.02, 0.12, 2.88, 0, 1.08, -0.58, PAINT, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y, z]),
    shaped(1.86, 0.62, 2.82, 0, 1.45, -0.57, GLASS, (x, y, z) => [
      x * (y > 0 ? 0.93 : 1), y, y > 0 ? (z > 0 ? z - 0.34 : z + 0.04) : z,
    ]),
    shaped(1.78, 0.08, 2.46, 0, 1.8, -0.72, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z * (y > 0 ? 0.98 : 1)]),
    // Black plastic fender flares over front and rear arches (spanning full width inside solid fender)
    box(2.14, 0.08, 0.94, 0, 0.94, 1.3, TRIM),
    box(2.14, 0.08, 0.94, 0, 0.94, -1.26, TRIM),
    // Running boards on both flanks
    ...both((s) => box(0.16, 0.05, 1.5, s * 1.06, 0.45, 0.02, TRIM)),
  );

  for (const s of [-1, 1]) {
    parts.push(
      pillar(s * 0.93, 1.14, 0.82, s * 0.865, 1.76, 0.5, 0.08, 0.09, PAINT),
      pillar(s * 0.93, 1.14, -0.24, s * 0.865, 1.76, -0.24, 0.1, 0.12, TRIM),
      pillar(s * 0.93, 1.14, -1.2, s * 0.865, 1.76, -1.2, 0.1, 0.3, PAINT),
      pillar(s * 0.93, 1.14, -1.94, s * 0.865, 1.76, -1.9, 0.1, 0.12, PAINT),
    );
    addMidMirror(parts, s, 0.98, 1.2, 0.72, TRIM);
  }

  // Front black grille with vertical chrome bars, steel bumper, headlamps at lights.head (±0.66, 1.02, 2.07)
  parts.push(
    box(1.9, 0.3, 0.06, 0, 1.02, 2.02, GRILLE),
    ...[-0.22, 0, 0.22].map((gx) => box(0.045, 0.24, 0.04, gx, 1.02, 2.05, CHROME)),
    box(2.02, 0.2, 0.16, 0, 0.62, 2.08, TRIM),
    box(0.36, 0.11, 0.02, 0, 0.62, 2.184, PLATE),
    ...both((s) => box(0.2, 0.2, 0.04, s * 0.66, 1.02, 2.06, GLOW_HEAD)),
  );

  // Rear tailgate spare wheel (exact z min = -2.275), bumper & tail lamps at lights.tail (±0.92, 0.95, -2.05)
  parts.push(
    cyl(0.37, 0.37, 0.22, 8, 0, 1.18, -2.15, TYRE, PI / 2),
    cyl(0.32, 0.32, 0.25, 6, 0, 1.18, -2.15, TRIM, PI / 2),
    box(2.02, 0.2, 0.16, 0, 0.64, -2.08, TRIM),
    ...both((s) => box(0.12, 0.28, 0.04, s * 0.92, 0.96, -2.035, GLOW_TAIL)),
  );
  return merge(parts);
}

// ===========================================================================
// 9. VAN — One-box 80s van with short nose & tall commercial mirrors
// ===========================================================================
function buildVan() {
  const parts = [];
  addWheels(parts, [[0.88, 0.34, 1.38], [-0.88, 0.34, 1.38], [0.88, 0.34, -1.3], [-0.88, 0.34, -1.3]], 0.34, 0.25, STEEL);
  addMidChassis(parts, {
    halfW: 1.0, depth: 0.34, yBot: 0.26, yBelt: 0.86,
    zFront: 2.06, zRear: -2.06, zFA: 1.38, zRA: -1.3, rw: 0.34, rArchF: 0.42, rArchR: 0.42,
  });

  // Short sloping nose, mid waist, continuous glasshouse, bevelled roof (y max = 1.960)
  parts.push(
    shaped(1.96, 0.26, 0.4, 0, 0.99, 1.86, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.97 : 1) * (z > 0 ? 0.98 : 1), y > 0 && z > 0 ? y - 0.1 : y, z,
    ]),
    shaped(2.0, 0.36, 3.74, 0, 1.04, -0.2, PAINT, (x, y, z) => [x * (y > 0 ? 0.99 : 1), y, z]),
    shaped(1.94, 0.58, 3.74, 0, 1.51, -0.2, GLASS, (x, y, z) => [
      x * (y > 0 ? 0.95 : 1), y, y > 0 && z > 0 ? z - 0.4 : z,
    ]),
    shaped(1.9, 0.16, 3.44, 0, 1.88, -0.33, PAINT, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, y > 0 ? z * 0.99 : z]),
    box(0.1, 0.58, 0.04, 0, 1.51, -2.075, PAINT),
    box(0.03, 0.03, 1.2, -0.985, 1.235, -1.42, TRIM),
  );

  for (const s of [-1, 1]) {
    parts.push(
      pillar(s * 0.97, 1.22, 1.62, s * 0.915, 1.8, 1.24, 0.08, 0.1, PAINT),
      pillar(s * 0.97, 1.22, 0.58, s * 0.92, 1.8, 0.58, 0.09, 0.12, PAINT),
      pillar(s * 0.97, 1.22, -0.8, s * 0.92, 1.8, -0.8, 0.08, 0.12, PAINT),
      pillar(s * 0.97, 1.22, -2.0, s * 0.92, 1.8, -2.0, 0.1, 0.14, PAINT),
    );
    addMidTruckMirror(parts, s, 1.0, 1.32, 1.56, 0.1);
  }

  // Front fascia, bumper & headlamps at lights.head (±0.74, 0.82, 2.10)
  parts.push(
    box(1.2, 0.2, 0.05, 0, 0.82, 2.06, GRILLE),
    box(2.0, 0.2, 0.16, 0, 0.44, 2.1, BUMPER),
    box(0.36, 0.11, 0.02, 0, 0.44, 2.204, PLATE),
    ...both((s) => box(0.26, 0.14, 0.04, s * 0.74, 0.82, 2.08, GLOW_HEAD)),
    ...both((s) => box(0.08, 0.14, 0.04, s * 0.92, 0.82, 2.075, GLOW_AMBER)),
  );

  // Rear fascia, bumper & vertical tail lamps at lights.tail (±0.90, 0.98, -2.10)
  parts.push(
    box(2.0, 0.18, 0.16, 0, 0.4, -2.1, BUMPER),
    box(0.36, 0.11, 0.02, 0, 0.7, -2.085, PLATE),
    ...both((s) => box(0.14, 0.34, 0.04, s * 0.9, 0.99, -2.08, GLOW_TAIL)),
    box(0.3, 0.04, 0.03, 0, 1.84, -2.075, GLOW_TAIL),
  );
  return merge(parts);
}

// ===========================================================================
// 10. DELIVERY — Tall 80s walk-in step van
// ===========================================================================
function buildDelivery() {
  const parts = [];
  const SIGN = '#ff5fa8';
  const STRIPE = '#ff3fa4';

  addWheels(parts, [[0.86, 0.38, 1.5], [-0.86, 0.38, 1.5], [0.86, 0.38, -1.3], [-0.86, 0.38, -1.3]], 0.38, 0.26, STEEL);
  addMidChassis(parts, {
    halfW: 1.0, depth: 0.32, yBot: 0.3, yBelt: 0.92,
    zFront: 2.18, zRear: -2.24, zFA: 1.5, zRA: -1.3, rw: 0.38, rArchF: 0.46, rArchR: 0.46,
  });

  // Short hood, tall body shell, split windscreen, front cap, roof & vent (y max = 2.840)
  parts.push(
    shaped(1.88, 0.32, 0.52, 0, 1.08, 1.92, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.96 : 1) * (z > 0 ? 0.97 : 1), y > 0 && z > 0 ? y - 0.12 : y, z,
    ]),
    shaped(2.0, 1.8, 3.7, 0, 1.82, -0.39, PAINT, (x, y, z) => [x * (y > 0 ? 0.985 : 1), y, z]),
    shaped(1.9, 0.74, 0.24, 0, 1.61, 1.56, GLASS, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y, z + (y > 0 ? -0.1 : 0.1)]),
    shaped(2.0, 0.74, 0.16, 0, 2.35, 1.54, PAINT, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y, y > 0 && z > 0 ? z - 0.1 : z]),
    pillar(0, 1.24, 1.785, 0, 1.98, 1.585, 0.05, 0.03, TRIM),
    ...both((s) => pillar(s * 0.94, 1.24, 1.76, s * 0.92, 1.98, 1.57, 0.08, 0.08, PAINT)),
    shaped(1.96, 0.06, 3.82, 0, 2.75, -0.32, PAINT, (x, y, z) => [x * (y > 0 ? 0.96 : 1), y, z]),
    box(0.5, 0.08, 0.5, 0, 2.8, -0.9, TRIM),
  );

  // Walk-in doorways, blank sign panels with accent mark & side stripes (spanning full width)
  parts.push(
    box(2.025, 1.12, 0.7, 0, 1.52, 1.04, INTERIOR),
    box(2.01, 0.86, 2.3, 0, 1.95, -0.93, SIGN),
    box(2.025, 0.16, 1.4, 0, 1.95, -1.0, CREAM),
    box(2.015, 0.08, 2.86, 0, 1.32, -0.79, STRIPE),
    box(2.06, 0.05, 0.56, 0, 0.66, 1.04, TREAD),
  );

  for (const s of [-1, 1]) addMidTruckMirror(parts, s, 1.0, 1.6, 1.56, 0.06);

  // Front fascia, chrome bumper, headlamps at lights.head (±0.68, 0.84, 2.22) & roof clearance lamps
  parts.push(
    box(1.0, 0.22, 0.05, 0, 0.84, 2.18, GRILLE),
    box(1.98, 0.2, 0.16, 0, 0.52, 2.22, CHROME),
    box(0.36, 0.11, 0.02, 0, 0.52, 2.324, PLATE),
    ...both((s) => box(0.2, 0.2, 0.04, s * 0.68, 0.84, 2.205, GLOW_HEAD)),
    ...both((s) => box(0.1, 0.1, 0.04, s * 0.9, 0.84, 2.195, GLOW_AMBER)),
    box(0.52, 0.05, 0.04, 0, 2.62, 1.55, GLOW_AMBER),
  );

  // Rear roll-up door frame (body shows cleanly inside, matching close-up), step (z min = -2.430) & tail lamps
  parts.push(
    ...both((s) => box(0.06, 1.6, 0.04, s * 0.8, 1.78, -2.25, TRIM)),
    box(1.66, 0.08, 0.04, 0, 2.58, -2.25, TRIM),
    box(1.92, 0.1, 0.26, 0, 0.62, -2.3, TREAD),
    box(1.96, 0.16, 0.1, 0, 0.42, -2.26, BUMPER),
    ...both((s) => box(0.12, 0.26, 0.04, s * 0.9, 1.12, -2.255, GLOW_TAIL)),
    box(0.12, 0.05, 0.04, 0, 2.66, -2.255, GLOW_TAIL),
  );
  return merge(parts);
}

// ===========================================================================
// 11. ICECREAM — Pastel ice-cream truck with serving hatch & giant roof cone
// ===========================================================================
function buildIcecream() {
  const parts = [];
  const PINK = '#ff5fa8';
  const WAFER = '#d9a05b';
  const SCOOP1 = '#a5e6cf';
  const SCOOP2 = '#ff9fb2';

  addWheels(parts, [[0.84, 0.4, 1.9], [-0.84, 0.4, 1.9], [0.84, 0.4, -1.45], [-0.84, 0.4, -1.45]], 0.4, 0.28, '#e9e4da');
  addMidChassis(parts, {
    halfW: 0.96, depth: 0.32, yBot: 0.3, yBelt: 0.9,
    zFront: 2.62, zRear: -2.62, zFA: 1.9, zRA: -1.45, rw: 0.4, rArchF: 0.48, rArchR: 0.48,
  });

  // Short cab + A-pillars + chrome mirrors
  parts.push(
    shaped(1.86, 0.28, 0.72, 0, 1.04, 2.26, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.95 : 1) * (z > 0 ? 0.97 : 1), y > 0 && z > 0 ? y - 0.07 : y, z,
    ]),
    shaped(1.92, 0.3, 1.02, 0, 1.05, 1.4, PAINT, (x, y, z) => [x * (y > 0 ? 0.98 : 1), y, z]),
    shaped(1.84, 0.66, 1.0, 0, 1.53, 1.4, GLASS, (x, y, z) => [x * (y > 0 ? 0.94 : 1), y, y > 0 && z > 0 ? z - 0.26 : z]),
    shaped(1.76, 0.08, 0.78, 0, 1.9, 1.27, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z]),
    ...both((s) => pillar(s * 0.92, 1.2, 1.88, s * 0.865, 1.86, 1.62, 0.08, 0.09, PAINT)),
  );
  for (const s of [-1, 1]) addMidMirror(parts, s, 0.88, 1.24, 1.8, CHROME);

  // Tall box body, cream drip band, waist line & kerb-side serving hatch + striped canopy
  parts.push(
    box(1.94, 1.88, 3.52, 0, 1.84, -0.86, PAINT),
    box(1.97, 0.26, 3.55, 0, 2.62, -0.86, CREAM),
    box(1.97, 0.06, 3.55, 0, 0.93, -0.86, '#1d1630'),
    box(0.03, 0.76, 1.72, -0.975, 1.74, -0.7, '#3a2a48'),
    box(0.12, 0.05, 1.86, -1.02, 1.335, -0.7, CREAM),
    box(0.14, 0.03, 0.9, -1.015, 2.2, -1.15, PINK, 0, 0, 0.5),
    box(0.14, 0.03, 0.9, -1.015, 2.2, -0.25, CREAM, 0, 0, 0.5),
    box(0.03, 0.03, 1.8, -1.075, 2.17, -0.7, '#ff5fd0'),
  );

  // Giant roof cone (top cherry reaches y = 4.690, detail-0 icosahedra = 20 tris per scoop)
  const coneZ = -0.95;
  parts.push(
    box(0.56, 0.1, 0.56, 0, 2.83, coneZ, CREAM),
    cyl(0.36, 0.05, 0.86, 8, 0, 3.31, coneZ, WAFER),
    tint(new THREE.IcosahedronGeometry(0.4, 0).translate(0, 3.86, coneZ), SCOOP1),
    tint(new THREE.IcosahedronGeometry(0.32, 0).translate(0, 4.24, coneZ), SCOOP2),
    box(0.15, 0.15, 0.15, 0, 4.615, coneZ, '#ff1f4f'),
  );

  // Front fascia, chrome bumper, headlamps at lights.head (±0.70, 0.86, 2.66)
  parts.push(
    box(1.0, 0.26, 0.05, 0, 0.86, 2.62, GRILLE),
    box(1.96, 0.18, 0.16, 0, 0.5, 2.66, CHROME),
    box(0.36, 0.11, 0.02, 0, 0.5, 2.764, PLATE),
    ...both((s) => box(0.2, 0.2, 0.04, s * 0.7, 0.86, 2.65, GLOW_HEAD)),
  );

  // Rear window, caution board, chrome bumper & tail lamps at lights.tail (±0.78, 1.10, -2.66)
  parts.push(
    box(0.5, 0.36, 0.02, 0, 2.08, -2.63, GLASS),
    box(1.2, 0.22, 0.02, 0, 1.12, -2.63, '#ffd23a'),
    box(1.96, 0.18, 0.16, 0, 0.5, -2.66, CHROME),
    ...both((s) => box(0.14, 0.24, 0.04, s * 0.78, 1.1, -2.645, GLOW_TAIL)),
  );
  return merge(parts);
}

// ===========================================================================
// 12. BUS — 80s 11 m city transit bus (budget ≤ 1,000 tris)
// ===========================================================================
function buildBus() {
  const parts = [];
  const L2 = 5.25;
  const BAND = '#2c4a66';
  const DOOR = '#3a5a78';
  const STRIPE = '#ff4fa3';
  const AD = '#ffd23a';

  addWheels(parts, [[1.04, 0.5, 3.4], [-1.04, 0.5, 3.4], [1.04, 0.5, -3.0], [-1.04, 0.5, -3.0]], 0.5, 0.32, '#b8bcc6');
  addMidChassis(parts, {
    halfW: 1.24, depth: 0.36, yBot: 0.3, yBelt: 1.14,
    zFront: L2, zRear: -L2, zFA: 3.4, zRA: -3.0, rw: 0.5, rArchF: 0.58, rArchR: 0.58,
  });

  // Layered body bands, roof, AC pod (y max = 3.305), hatches & upper ad boards
  parts.push(
    box(2.48, 0.38, 10.5, 0, 1.33, 0, PAINT),
    box(2.5, 0.1, 10.52, 0, 1.47, 0, STRIPE),
    box(2.44, 1.0, 10.4, 0, 2.02, 0, BAND),
    box(2.48, 0.4, 10.5, 0, 2.72, 0, CREAM),
    shaped(2.44, 0.1, 10.44, 0, 2.97, 0, ROOFGREY, (x, y, z) => [x * (y > 0 ? 0.92 : 1), y, z * (y > 0 ? 0.99 : 1)]),
    shaped(1.3, 0.26, 2.0, 0, 3.15, -2.6, '#cfd3da', (x, y, z) => [x * (y > 0 ? 0.85 : 1), y, z * (y > 0 ? 0.9 : 1)]),
    box(0.9, 0.03, 1.2, 0, 3.29, -2.62, GRILLE),
    box(0.7, 0.06, 0.7, 0, 3.05, 1.8, '#b8bcc4'),
    box(0.7, 0.06, 0.7, 0, 3.05, -0.4, '#b8bcc4'),
    box(2.52, 0.3, 3.2, 0, 2.72, -2.0, AD),
  );

  // Cream window pillars: spanning full width where both sides have pillars, driver side (+x) only at kerb doors
  const FRONT_DOOR = 4.5;
  const MID_DOOR = 0.1;
  for (let k = 0; k <= 8; k++) {
    const z = -4.6 + k * 1.15;
    if (Math.abs(z - FRONT_DOOR) < 0.65 || Math.abs(z - MID_DOOR) < 0.65) {
      parts.push(box(0.04, 1.0, 0.16, 1.23, 2.02, z, CREAM));
    } else {
      parts.push(box(2.5, 1.0, 0.16, 0, 2.02, z, CREAM));
    }
  }

  // Kerb-side tall glass doors (reach x min = -1.290)
  for (const zc of [FRONT_DOOR, MID_DOOR]) {
    parts.push(
      box(0.03, 2.06, 0.96, -1.255, 1.47, zc, DOOR),
      box(0.04, 2.1, 0.04, -1.27, 1.47, zc, TRIM),
      box(0.04, 0.06, 1.06, -1.265, 2.52, zc, TRIM),
    );
  }

  // Front split windscreen, destination board, grille, bumper, headlamps at lights.head (±0.82, 0.90, 5.31)
  parts.push(
    box(2.3, 1.26, 0.06, 0, 1.92, L2 - 0.01, GLASS),
    box(0.08, 1.26, 0.05, 0, 1.92, L2 + 0.02, TRIM),
    box(1.7, 0.3, 0.04, 0, 2.72, L2 + 0.01, '#1d1630'),
    box(1.5, 0.2, 0.03, 0, 2.72, L2 + 0.035, GLOW_SIGN),
    box(1.0, 0.22, 0.04, 0, 0.9, L2 + 0.01, GRILLE),
    box(2.5, 0.26, 0.2, 0, 0.48, L2 + 0.05, TRIM),
    ...both((s) => box(0.36, 0.14, 0.04, s * 0.82, 0.9, 5.285, GLOW_HEAD)),
    ...both((s) => box(0.12, 0.12, 0.04, s * 1.12, 0.9, 5.27, GLOW_AMBER)),
  );
  // Rabbit-ear front mirrors (reach z max = 5.640, x max = 1.280)
  for (const s of [-1, 1]) {
    parts.push(
      box(0.05, 0.05, 0.32, s * 1.22, 2.52, L2 + 0.14, TRIM),
      box(0.06, 0.36, 0.18, s * 1.25, 2.1, L2 + 0.3, TRIM),
    );
  }

  // Rear window, ad panel, engine grille, bumper, plate (z min = -5.434) & tail lamps at lights.tail (±1.02, 0.95, -5.30)
  parts.push(
    box(1.9, 0.6, 0.05, 0, 2.18, -L2 + 0.01, GLASS),
    box(1.7, 0.4, 0.03, 0, 1.55, -L2 - 0.005, AD),
    box(1.7, 0.66, 0.03, 0, 0.95, -L2 - 0.005, TRIM),
    box(2.5, 0.26, 0.2, 0, 0.48, -L2 - 0.05, TRIM),
    box(0.36, 0.11, 0.02, 0, 0.42, -L2 - 0.174, PLATE),
    ...both((s) => box(0.24, 0.24, 0.04, s * 1.02, 1.1, -5.275, GLOW_TAIL)),
    ...both((s) => box(0.24, 0.1, 0.04, s * 1.02, 0.88, -5.275, GLOW_AMBER)),
  );
  return merge(parts);
}

// ===========================================================================
// 13. GARBAGE — 80s rear-loader garbage truck (budget ≤ 1,000 tris)
// ===========================================================================
function buildGarbage() {
  const parts = [];
  const ORANGE = '#ff8a1e';

  addWheels(parts, [[0.94, 0.48, 1.7], [-0.94, 0.48, 1.7], [0.94, 0.48, -1.25], [-0.94, 0.48, -1.25]], 0.48, 0.32, '#b8bcc6');
  addMidChassis(parts, {
    halfW: 1.1, depth: 0.36, yBot: 0.4, yBelt: 1.1,
    zFront: 2.4, zRear: -2.3, zFA: 1.7, zRA: -1.25, rw: 0.48, rArchF: 0.56, rArchR: 0.56,
  });

  // Cab-over cab, split windscreen, roof beacon, mirrors, front grille & bumper
  parts.push(
    box(2.16, 0.62, 1.1, 0, 1.41, 1.85, PAINT),
    shaped(2.1, 0.64, 1.08, 0, 2.04, 1.84, GLASS, (x, y, z) => [x * (y > 0 ? 0.97 : 1), y, y > 0 && z > 0 ? z - 0.1 : z]),
    shaped(2.12, 0.1, 1.04, 0, 2.41, 1.8, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z * (y > 0 ? 0.96 : 1)]),
    pillar(0, 1.72, 2.385, 0, 2.36, 2.285, 0.06, 0.03, PAINT),
    ...both((s) => pillar(s * 1.03, 1.72, 2.37, s * 1.0, 2.36, 2.27, 0.08, 0.08, PAINT)),
    ...both((s) => pillar(s * 1.04, 1.72, 1.36, s * 1.01, 2.36, 1.36, 0.08, 0.12, PAINT)),
    box(0.24, 0.08, 0.24, 0, 2.5, 1.8, TRIM),
    box(0.2, 0.16, 0.2, 0, 2.62, 1.8, GLOW_AMBER),
    box(1.4, 0.36, 0.05, 0, 1.42, 2.41, GRILLE),
    box(1.3, 0.03, 0.03, 0, 1.48, 2.44, CHROME),
    box(1.3, 0.03, 0.03, 0, 1.36, 2.44, CHROME),
    box(2.2, 0.3, 0.2, 0, 0.62, 2.44, TREAD),
    box(0.36, 0.11, 0.02, 0, 0.62, 2.564, PLATE),
    ...both((s) => box(0.28, 0.16, 0.04, s * 0.86, 1.3, 2.44, GLOW_HEAD)),
    ...both((s) => box(0.12, 0.1, 0.04, s * 1.02, 1.3, 2.43, GLOW_AMBER)),
    // Cab door yellow civic mark spanning full cab width
    box(2.18, 0.28, 0.28, 0, 1.42, 1.82, '#f2c94c'),
  );
  for (const s of [-1, 1]) addMidTruckMirror(parts, s, 1.08, 2.0, 2.3, 0.05);

  // Tapered ribbed compactor body (spanning ribs draw on both sides at once)
  parts.push(
    shaped(2.2, 1.86, 2.88, 0, 2.03, -0.18, PAINT, (x, y, z) => [x * (y > 0 ? 0.93 : 1), y, z]),
    box(2.28, 0.08, 2.88, 0, 1.18, -0.18, TRIM),
  );
  for (let k = 0; k < 5; k++) {
    const z = -1.35 + k * 0.58;
    parts.push(shaped(2.24, 1.8, 0.08, 0, 2.03, z, PAINT, (x, y, zz) => [x * (y > 0 ? 0.93 : 1), y, zz]));
  }

  // Sloped rear hopper, dark loading mouth, sill, packer edge, rams, steps, warning chevrons & beacons
  const tilt = Math.atan2(0.22, 1.78);
  const zFace = -2.32 + 0.22 * ((2.3 - 1.13) / 1.78);
  parts.push(
    shaped(2.2, 1.78, 0.7, 0, 2.02, -1.97, PAINT, (x, y, z) => [x * (y > 0 ? 0.93 : 1), y, z < 0 && y > 0 ? z + 0.22 : z]),
    box(1.84, 0.56, 0.1, 0, 1.4, -2.3, '#121118'),
    box(2.0, 0.08, 0.2, 0, 1.08, -2.36, TREAD),
    box(1.7, 0.08, 0.08, 0, 1.62, -2.28, '#3a3d48'),
    ...both((s) => box(0.1, 0.6, 0.1, s * 1.1, 1.7, -1.78, TRIM, -0.35)),
    ...both((s) => box(0.06, 0.7, 0.06, s * 1.1, 2.18, -1.92, CHROME, -0.35)),
    box(2.1, 0.08, 0.08, 0, 2.86, -1.64, TRIM),
    ...both((s) => box(0.46, 0.05, 0.3, s * 0.75, 0.62, -2.44, TREAD)),
    box(1.8, 0.7, 0.02, 0, 2.3, zFace - 0.012, '#1a1822', tilt),
    ...[-0.65, -0.25, 0.25, 0.65].map((x) => box(0.12, 0.78, 0.02, x, 2.3, zFace - 0.026, ORANGE, tilt, 0, x > 0 ? 0.6 : -0.6)),
    ...both((s) => box(0.14, 0.22, 0.04, s * 0.96, 0.86, -2.325, GLOW_TAIL)),
    // Rear amber beacons (top at y = 3.00: within 1.35% of both raw body 2.960 and glow template 3.040)
    ...both((s) => box(0.12, 0.1, 0.12, s * 0.9, 2.95, -2.06, GLOW_AMBER)),
  );
  return merge(parts);
}

// ===========================================================================
// 14. AMBULANCE — 80s modular ambulance with red stripes, roundel & light bar
// ===========================================================================
function buildAmbulance() {
  const parts = [];
  const STRIPE = '#e8202e';
  const ROUNDEL = '#16a3b0';

  addWheels(parts, [[0.86, 0.37, 1.48], [-0.86, 0.37, 1.48], [0.86, 0.37, -1.2], [-0.86, 0.37, -1.2]], 0.37, 0.26, '#e9e4da');
  addMidChassis(parts, {
    halfW: 0.98, depth: 0.34, yBot: 0.3, yBelt: 0.92,
    zFront: 2.2, zRear: -2.24, zFA: 1.48, zRA: -1.2, rw: 0.37, rArchF: 0.45, rArchR: 0.45,
  });

  // Van cab + red cab stripe + mirrors (reach x = ±1.070)
  parts.push(
    shaped(1.86, 0.32, 0.72, 0, 1.08, 1.84, PAINT, (x, y, z) => [
      x * (y > 0 ? 0.95 : 1) * (z > 0 ? 0.97 : 1), y > 0 && z > 0 ? y - 0.08 : y, z,
    ]),
    shaped(1.92, 0.34, 0.84, 0, 1.09, 1.08, PAINT, (x, y, z) => [x * (y > 0 ? 0.98 : 1), y, z]),
    shaped(1.84, 0.62, 0.82, 0, 1.57, 1.08, GLASS, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, y > 0 && z > 0 ? z - 0.3 : z]),
    shaped(1.76, 0.07, 0.56, 0, 1.915, 0.95, PAINT, (x, y, z) => [x * (y > 0 ? 0.95 : 1), y, z]),
    ...both((s) => pillar(s * 0.92, 1.26, 1.47, s * 0.875, 1.88, 1.18, 0.08, 0.09, PAINT)),
    box(1.95, 0.12, 0.84, 0, 1.1, 1.08, STRIPE),
    ...both((s) => box(0.07, 0.4, 0.17, s * 1.035, 1.56, 1.4, TRIM)),
  );

  // Wider patient module, red wraparound stripes, roof AC unit (y max = 2.870), side roundels
  parts.push(
    shaped(2.06, 1.72, 2.92, 0, 1.78, -0.78, PAINT, (x, y, z) => [x * (y > 0 ? 0.985 : 1), y, z]),
    box(2.09, 0.2, 2.94, 0, 1.3, -0.78, STRIPE),
    box(2.09, 0.06, 2.94, 0, 2.42, -0.78, STRIPE),
    box(0.9, 0.2, 0.8, 0, 2.74, -1.2, ROOFGREY),
    box(0.7, 0.03, 0.5, 0, 2.855, -1.2, GRILLE),
    // Invented pulse-line roundel spanning both flanks of the patient module
    cyl(0.3, 0.3, 2.09, 8, 0, 1.9, -0.9, ROUNDEL, 0, PI / 2),
    box(2.11, 0.05, 0.42, 0, 1.9, -0.9, OFFWHITE),
    // Kerb-side door window
    box(0.02, 0.4, 0.4, -1.035, 2.0, 0.15, GLASS),
  );

  // Roof red/white light bar & rear upper beacons
  parts.push(
    box(0.56, 0.12, 0.28, -0.52, 2.72, 0.52, GLOW_RED),
    box(0.52, 0.12, 0.28, 0, 2.72, 0.52, GLOW_WHITE),
    box(0.56, 0.12, 0.28, 0.52, 2.72, 0.52, GLOW_RED),
    ...both((s) => box(0.14, 0.12, 0.14, s * 0.9, 2.56, -2.27, GLOW_RED)),
  );

  // Front fascia, chrome bumper, plate (z max = 2.334), headlamps at lights.head (±0.70, 0.96, 2.25)
  parts.push(
    box(1.04, 0.24, 0.05, 0, 0.96, 2.2, GRILLE),
    box(1.98, 0.2, 0.16, 0, 0.52, 2.22, CHROME),
    box(0.36, 0.11, 0.02, 0, 0.52, 2.324, PLATE),
    ...both((s) => box(0.32, 0.14, 0.04, s * 0.72, 0.96, 2.225, GLOW_HEAD)),
  );

  // Rear twin door windows, diamond-plate step (z min = -2.500), bumper & tail lamps at lights.tail (±0.90, 1.12, -2.28)
  parts.push(
    ...both((s) => box(0.48, 0.4, 0.02, s * 0.42, 2.06, -2.247, GLASS)),
    box(1.96, 0.1, 0.28, 0, 0.66, -2.36, TREAD),
    box(2.0, 0.18, 0.12, 0, 0.46, -2.28, BUMPER),
    ...both((s) => box(0.12, 0.32, 0.04, s * 0.9, 1.14, -2.26, GLOW_TAIL)),
  );
  return merge(parts);
}

// ===========================================================================
// Registry & public export
// ===========================================================================
const BUILDERS = {
  sedan: buildSedan,
  coupe: buildCoupe,
  wedge: buildWedge,
  muscle: buildMuscle,
  taxi: buildTaxi,
  hatch: buildHatch,
  pickup: buildPickup,
  suv: buildSuv,
  van: buildVan,
  delivery: buildDelivery,
  icecream: buildIcecream,
  bus: buildBus,
  garbage: buildGarbage,
  ambulance: buildAmbulance,
};

export const MID_IDS = Object.keys(BUILDERS);

/**
 * Build one non-indexed mid-detail BufferGeometry (position, normal, color) with
 * four merged wheels for any of the 14 close-up hero vehicle types.
 */
export function mid(id) {
  const fn = BUILDERS[id];
  if (!fn) throw new Error(`heroCarMid: unknown vehicle type "${id}"`);
  return fn();
}
