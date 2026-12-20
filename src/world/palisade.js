// Palisade Heights as pure data and terrain functions (T-024): the fourth landmass, a terraced limestone headland
// east of the old town (x +460..+820, z -150..+170, three tiers at y 0, 14, and 28-30 m), joined to Lumina
// Boulevard by the Lumina East Viaduct (x +300..+460, z 44..62, with a 6.5 m clearance boat arch), plus the South
// Cove Jetty (+540, +170) and the Wave 86 FM Summit Helipad (+735, -15).
// Pure data only (no Three.js rendering) so layout, sea, nav, traffic, GPS, maps and world meshes share one truth.
import { clamp } from '../core/util.js';
import { registerRamps } from './surfaces.js';

const PI = Math.PI;
const WL = -0.6;

export const PALISADE = { x0: 460, x1: 820, z0: -150, z1: 170 };
export const PALISADE_C = { x: (PALISADE.x0 + PALISADE.x1) / 2, z: (PALISADE.z0 + PALISADE.z1) / 2 };

// Lumina East Viaduct: continues Lumina Boulevard (z = 53, width 18 m) across the east channel.
// Flat 20 m approaches (300..320, 440..460) match P1 viaductSegment; 40 m cosine ramps climb to the 40 m flat
// crown (360..400, y = 7.38 m) matching P1 viaductArch (soffit -0.88 -> 6.50 m above y = 0, 7.10 m above WL).
export const VIADUCT = { x0: 300, x1: 460, z0: 44, z1: 62, z: 53, w: 18, rise: 7.38, flat: 40, ramp0: 320, ramp1: 440 };
export const VIADUCT_CH = { x0: 363.2, x1: 396.8, clearance: 6.5 };

// South Cove Jetty: reachable by boat and swim exit ladders at (+540, +170)
export const JETTY = { x0: 534, x1: 546, z0: 140, z1: 176, ladderZ: 168 };
export const JETTY_LADDERS = [
  { x: JETTY.x0, z: JETTY.ladderZ, s: -1, pier: 'p' },
  { x: JETTY.x1, z: JETTY.ladderZ, s: 1, pier: 'p' },
];

// Summit Helipad on Tier 3 (y = 30 m)
export const HELIPAD = { x: 735, z: -15, y: 30, r: 9 };

// Palisade Heights stunt jumps (T-025b): registered on surf here, built in palisadeWorld.js, tracked in game/stunts.js.
// Names are mirrored in game/stunts.js so tools/i18n-extract.mjs picks them up.
export const PALISADE_RAMPS = [
  // Canyon Leap: launch west from the east apron straight down Starlite Drive-In Lane
  { id: 'canyonLeap', name: 'CANYON LEAP', x: 621, z: 40, yaw: -PI / 2, len: 8, w: 5, h: 2.5, base: 14,
    land: { x0: 565, x1: 612, z0: 33, z1: 47 }, vmin: 15, clear: { x0: 565, x1: 642, z0: 34, z1: 46 } },
  // Cove Splash: straight down South Cove Road and launch out into deep South Cove water
  { id: 'coveSplash', name: 'COVE SPLASH', x: 505, z: 146.5, yaw: 0, len: 8, w: 5, h: 2.2, base: 0,
    land: { x0: 490, x1: 526, z0: 154, z1: 210 }, vmin: 14, sea: true, clear: { x0: 498, x1: 512, z0: 120, z1: 156 } },
  // Summit Kicker: west down Summit South Drive, leaping off the Tier 3 cliff across Switchback Upper onto Tier 2
  { id: 'summitKicker', name: 'SUMMIT KICKER', x: 686, z: 78, yaw: -PI / 2, len: 9, w: 5, h: 2.4, base: 28,
    land: { x0: 622, x1: 664, z0: 66, z1: 94 }, vmin: 15, clear: { x0: 622, x1: 716, z0: 71, z1: 85 } },
];

// Key landmark placements & named anchors left ready for T-025 (activities, Drive-In, Villa Sol, stunts) and T-026 (wildlife)
export const LANDMARKS = {
  driveIn: {
    x: 585, z: 40, y: 14,
    screen: { x: 585, z: 14, y: 14, yaw: 0 },
    kiosk: { x: 585, z: 66, y: 14, yaw: PI },
    bays: [
      { x: 562, z: 27, y: 14, yaw: PI }, { x: 574, z: 27, y: 14, yaw: PI }, { x: 596, z: 27, y: 14, yaw: PI }, { x: 608, z: 27, y: 14, yaw: PI },
      { x: 562, z: 53, y: 14, yaw: PI }, { x: 574, z: 53, y: 14, yaw: PI }, { x: 596, z: 53, y: 14, yaw: PI }, { x: 608, z: 53, y: 14, yaw: PI },
    ],
  },
  observatory: { x: 710, z: -40, y: 30, yaw: -PI / 2 },
  mast: { x: 722, z: -56, y: 30, h: 26 },
  villas: [
    { id: 'villa0', name: 'Villa Cascada', x: 580, z: 112, y: 14, yaw: 0, variant: 1 },
    { id: 'villaSol', name: 'Villa Sol', x: 632, z: 112, y: 14, yaw: 0, variant: 0 },
    { id: 'villa2', name: 'Villa Horizon', x: 735, z: 110, y: 28, yaw: 0, variant: 2 },
  ],
  overlooks: [
    { id: 'north', name: 'North Hairpin Overlook', x: 522, z: -108, y: 14, yaw: PI },
    { id: 'west', name: 'Sunset Bluff Overlook', x: 686, z: -108, y: 30, yaw: PI },
    { id: 'summit', name: 'South Summit Overlook', x: 786, z: 45, y: 29, yaw: PI / 2 },
  ],
  stairs: [
    { id: 'lower', x0: 546, x1: 578.1, z: 137, w: 5.6, y0: 0, y1: 14 },
    { id: 'upper', x0: 656, x1: 688.1, z: 130, w: 5.6, y0: 14, y1: 28 },
  ],
  // Anchors reserved for T-025 (time trials, stunts, home bay)
  t025: {
    hillclimbStart: { x: 505, z: 41, y: 0, yaw: PI },
    hillclimbFinish: { x: 745, z: -95, y: 30, yaw: PI / 2 },
    skateStart: { x: 710, z: -60, y: 30, yaw: -PI / 2 },
    skateFinish: { x: 482, z: 53, y: 0, yaw: -PI / 2 },
    stunts: PALISADE_RAMPS.map(({ id, x, z, base, yaw }) => ({ id, x, z, y: base, yaw })),
  },
};

// Street lamps [pole x, pole z, yaw toward the road] (world/palisadeWorld.js builds them: merged pole + arm, a glow
// sprite and a 12 m lamp-map pool 1.15 m out from the pole). The first 24 are T-024's ladders; the rest (T-048,
// I-004 finding 1) light the dark roads so no point on a lane centre is more than 14 m from a pool
// (tests/palisadetest.py probes it every 2 m). Poles stand 0.7..1.3 m off the carriageway, mostly staggered.
const H_ = PI / 2;
export const PALISADE_LAMPS = [
  // T-024 ladders: Switchback Lower, Mid Boulevard, Cascada Terrace, Switchback Upper, Summit North, Summit East
  [495.5, -70, H_], [495.5, -35, H_], [495.5, 0, H_], [495.5, 35, H_],
  [531, -70, H_], [531, -35, H_], [531, 0, H_], [531, 35, H_], [531, 70, H_],
  [560, 79, 0], [595, 79, 0], [630, 79, 0],
  [646.5, -75, H_], [646.5, -40, H_], [646.5, -5, H_], [646.5, 30, H_], [646.5, 65, H_],
  [675, -86, PI], [715, -86, PI], [755, -86, PI],
  [775.5, -65, -H_], [775.5, -27, -H_], [775.5, 11, -H_], [775.5, 49, -H_],
  // Palisade Entry (both kerbs) and South Cove Road, staggered
  [478, 44.2, 0], [496.8, 44.2, 0], [466, 61.8, PI], [490, 61.8, PI], [514.2, 61.8, PI],
  [497.2, 77, H_], [512.8, 94, -H_], [497.2, 111, H_], [512.8, 118, -H_], [497.2, 139, H_],
  // South Cove Plaza (and the foot of the Grand Stair)
  [520, 128.3, 0], [544, 128.3, 0], [522, 143.8, PI],
  // Switchback Lower east kerb, the north hairpin (two lamps flank the North Overlook gap)
  [512.8, -52.5, -H_], [512.8, -17.5, -H_], [512.8, 17.5, -H_], [495.5, -88, H_],
  [522, -79.3, PI], [516, -96.8, 0], [528, -96.8, 0], [548.3, -84, -H_],
  // Mid Boulevard east kerb and its Cascada corner
  [547.7, -52.5, -H_], [547.7, -17.5, -H_], [547.7, 17.5, -H_], [547.7, 55, -H_], [547.7, 78, -H_], [531, 87.5, H_],
  // Starlite Drive-In Lane (between the bays) and Cascada Terrace Road's villa side
  [556, 34.3, 0], [590, 34.3, 0], [620, 34.3, 0], [573, 45.7, PI], [607, 45.7, PI],
  [545, 95.7, PI], [577.5, 95.7, PI], [612.5, 95.7, PI], [647.5, 95.7, PI],
  // Switchback Upper east kerb and both hairpins
  [663.7, -85, -H_], [663.7, -57.5, -H_], [663.7, -22.5, -H_], [663.7, 12.5, -H_], [663.7, 47.5, -H_], [663.7, 80, -H_],
  [646.5, -95, H_],
  // Summit North Hairpin: fill the south kerb, and the rim side (one each side of the Sunset Bluff gap)
  [695, -86, PI], [735, -86, PI], [665, -102.75, 0], [695, -102.75, 0], [725, -102.75, 0], [755, -102.75, 0],
  // Summit East Drive: both corners, the west kerb, the crossway end
  [775.5, -97, -H_], [775.5, -80, -H_], [775.5, 30, -H_], [775.5, 76, -H_],
  [758.3, -46, H_], [758.3, -8, H_], [758.3, 30, H_], [758.3, 66, H_],
  // Summit South Drive, Summit West Drive and the Observatory Crossway
  [724, 69.7, 0], [745, 69.7, 0], [704, 86.2, PI], [735, 85.7, PI], [763, 85.8, PI],
  [695.8, 22, H_], [695.8, 40, H_], [695.8, 64, H_], [711.8, 52, -H_],
  [722, 13.7, 0], [748, 13.7, 0], [713, 30.3, PI], [735, 30.3, PI],
];

// ---------------------------------------------------------------- helpers
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const h2 = (x, z) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = h2(xi, zi), b = h2(xi + 1, zi), c = h2(xi, zi + 1), d = h2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const palisadeFbm = (x, z) =>
  vnoise(x, z) * 0.6 + vnoise(x * 2.07 + 3.7, z * 2.07 - 2.1) * 0.28 + vnoise(x * 4.3 - 1.5, z * 4.3 + 5.2) * 0.12;

// Separable row-cached evaluator for palisadeFbm(wx * f + ox, wz * f + oz) over a regular 2D grid.
function makeOctave(W, x0, dx, z0, dz, fx, ox, oz, w) {
  const xMin = Math.floor(x0 * fx + ox);
  const xMax = Math.floor((x0 + (W - 1) * dx) * fx + ox) + 1;
  const xn = xMax - xMin + 1;
  const sX = new Float64Array(xn), cX = new Float64Array(xn);
  for (let i = 0; i < xn; i++) { const a = (xMin + i) * 127.1; sX[i] = Math.sin(a); cX[i] = Math.cos(a); }
  const ix = new Int32Array(W), u = new Float32Array(W);
  for (let px = 0; px < W; px++) {
    const xv = (x0 + px * dx) * fx + ox, xi = Math.floor(xv), xf = xv - xi;
    ix[px] = xi - xMin; u[px] = xf * xf * (3 - 2 * xf);
  }
  const h = new Float32Array(xn);
  let r0 = new Float32Array(W), r1 = new Float32Array(W), curZi = -2147483648;
  const fill = (dst, zi) => {
    const sz = Math.sin(zi * 311.7), cz = Math.cos(zi * 311.7);
    for (let i = 0; i < xn; i++) { const n = (sX[i] * cz + cX[i] * sz) * 43758.5453; h[i] = n - Math.floor(n); }
    for (let px = 0; px < W; px++) { const k = ix[px], a = h[k]; dst[px] = (a + (h[k + 1] - a) * u[px]) * w; }
  };
  return {
    r0, r1, v: 0,
    row(py) {
      const zv = (z0 + py * dz) * fx + oz, zi = Math.floor(zv), zf = zv - zi;
      this.v = zf * zf * (3 - 2 * zf);
      if (zi !== curZi) {
        if (zi === curZi + 1) { const t = r0; r0 = r1; r1 = t; fill(r1, zi + 1); }
        else { fill(r0, zi); fill(r1, zi + 1); }
        curZi = zi; this.r0 = r0; this.r1 = r1;
      }
    },
  };
}
export function createPalisadeFbmGrid(W, x0, dx, z0, dz, f, ox = 0, oz = 0) {
  const o0 = makeOctave(W, x0, dx, z0, dz, f, ox, oz, 0.6);
  const o1 = makeOctave(W, x0, dx, z0, dz, f * 2.07, ox * 2.07 + 3.7, oz * 2.07 - 2.1, 0.28);
  const o2 = makeOctave(W, x0, dx, z0, dz, f * 4.3, ox * 4.3 - 1.5, oz * 4.3 + 5.2, 0.12);
  const out = new Float32Array(W);
  return {
    out,
    row(py) {
      o0.row(py); o1.row(py); o2.row(py);
      const a0 = o0.r0, a1 = o0.r1, v0 = o0.v;
      const b0 = o1.r0, b1 = o1.r1, v1 = o1.v;
      const c0 = o2.r0, c1 = o2.r1, v2 = o2.v;
      for (let px = 0; px < W; px++) {
        out[px] = a0[px] + (a1[px] - a0[px]) * v0 + b0[px] + (b1[px] - b0[px]) * v1 + c0[px] + (c1[px] - c0[px]) * v2;
      }
      return out;
    },
  };
}

const sdRR = (x, z, x0, x1, z0, z1, r) => {
  const qx = Math.abs(x - (x0 + x1) * 0.5) - ((x1 - x0) * 0.5 - r);
  const qz = Math.abs(z - (z0 + z1) * 0.5) - ((z1 - z0) * 0.5 - r);
  const mx = qx > 0 ? qx : 0, mz = qz > 0 ? qz : 0;
  return Math.sqrt(mx * mx + mz * mz) + Math.min(Math.max(qx, qz), 0) - r;
};

// C1 linear ramp with 12% quadratic ease-in and ease-out at t = 0 and t = 1 so cars never hit a kink.
const EASE_E = 0.12;
const EASE_NORM = 1 / (1 - EASE_E);
function easeEnds(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < EASE_E) return (t * t) / (2 * EASE_E) * EASE_NORM;
  if (t > 1 - EASE_E) { const u = 1 - t; return 1 - (u * u) / (2 * EASE_E) * EASE_NORM; }
  return (t - EASE_E * 0.5) * EASE_NORM;
}

// ---------------------------------------------------------------- Lumina East Viaduct profile
export const onViaduct = (x, z, m = 0) =>
  x > VIADUCT.x0 - m && x < VIADUCT.x1 + m && z > VIADUCT.z0 - m && z < VIADUCT.z1 + m;

export const inViaductChannel = (x, m = 0) =>
  x > VIADUCT_CH.x0 + m && x < VIADUCT_CH.x1 - m;

export const onJetty = (x, z, m = 0) =>
  x > JETTY.x0 - m && x < JETTY.x1 + m && z > JETTY.z0 - m && z < JETTY.z1 + m;

// Smooth C1 cosine arch deck height along x (0 on approaches x <= 320 and x >= 440, 7.38 m across x 360..400)
export function viaductY(x) {
  if (x <= VIADUCT.ramp0 || x >= VIADUCT.ramp1) return 0;
  const crown0 = 360, crown1 = 400;
  if (x >= crown0 && x <= crown1) return VIADUCT.rise;
  if (x < crown0) {
    const t = (x - VIADUCT.ramp0) / (crown0 - VIADUCT.ramp0);
    return VIADUCT.rise * 0.5 * (1 - Math.cos(PI * t));
  }
  const u = (VIADUCT.ramp1 - x) / (VIADUCT.ramp1 - crown1);
  return VIADUCT.rise * 0.5 * (1 - Math.cos(PI * u));
}

export function viaductSlope(x) {
  if (x <= VIADUCT.ramp0 || x >= VIADUCT.ramp1) return 0;
  const crown0 = 360, crown1 = 400;
  if (x >= crown0 && x <= crown1) return 0;
  if (x < crown0) {
    const len = crown0 - VIADUCT.ramp0, t = (x - VIADUCT.ramp0) / len;
    return (VIADUCT.rise * 0.5 * PI / len) * Math.sin(PI * t);
  }
  const len = VIADUCT.ramp1 - crown1, u = (VIADUCT.ramp1 - x) / len;
  return -(VIADUCT.rise * 0.5 * PI / len) * Math.sin(PI * u);
}

// ---------------------------------------------------------------- Headland outline & three-tier terrain
// Signed distance to the dry limestone headland (negative on dry land, positive out in the sea).
export function headlandSDWithNoise(x, z, n) {
  // Main terraced headland body
  let d = sdRR(x, z, 466, 812, -138, 152, 32) + n;
  // Ensure clean dry landing at the viaduct east abutment (x = 460, z = 36..70)
  d = Math.min(d, sdRR(x, z, 459, 502, 34, 72, 6));
  // Ensure every road corridor, hairpin, overlook and villa terrace sits comfortably inside the headland rim
  d = Math.min(d, sdRR(x, z, 490, 558, -112, -68, 10));   // Hairpin 1 + North Overlook
  d = Math.min(d, sdRR(x, z, 642, 788, -114, -74, 12));   // Hairpin 3 + Summit North
  d = Math.min(d, sdRR(x, z, 742, 796, -104, 102, 12));   // Summit East + South Overlook
  d = Math.min(d, sdRR(x, z, 488, 552, 42, 144, 8));      // South Spur + Jetty Plaza
  d = Math.min(d, sdRR(x, z, 548, 768, 78, 140, 10));     // Villa terraces & Grand Stair
  // Carve South Cove so the cliff shore curves back to z ~ 144 around x = 540 and the jetty projects into open water
  const cx = (x - 540) * 0.72, cz = z - 168;
  const cove = 24 - Math.sqrt(cx * cx + cz * cz);
  return d > cove ? d : cove;
}
export function headlandSD(x, z) {
  const n = (palisadeFbm(x * 0.022, z * 0.022) - 0.5) * 14 + (palisadeFbm(x * 0.065 + 4, z * 0.065 - 3) - 0.5) * 4;
  return headlandSDWithNoise(x, z, n);
}

// Summit plateau gently slopes from y = 30 m (north: Observatory, Helipad, Hairpin 3) to y = 28 m (south: Villas, Overlook)
const summitZ = (z) => 30 - 2 * ss(15, 70, z);

// The walk line of P1's grandStair(rise 14) (palisadeModels.js: 4 landings of 2.6 m, 3 flights of 9 steps, 7.23 m
// run each), u metres up the run from the foot -> height above the foot. Flat on the landings; on a flight it runs
// through the middle of each tread, so feet stay within ~0.3 m of the stone. The old straight 32.1 m ramp sank the
// courier up to 1.4 m into the upper flights and floated 0.9 m over the bottom landing (I-004 finding 4, T-048).
const GS_FLIGHTS = 3, GS_RISE = 14 / GS_FLIGHTS, GS_RUN = GS_RISE * 1.55, GS_LAND = 2.6;
const GS_STEPS = Math.min(Math.round(GS_RISE / 0.52), Math.floor(28 / GS_FLIGHTS));
const GS_H = GS_RISE / GS_STEPS, GS_D = GS_RUN / GS_STEPS, GS_EASE = 0.3;
export function grandStairRise(u) {
  let y = 0;
  for (let f = 0; f < GS_FLIGHTS; f++) {
    const u0 = (f + 1) * GS_LAND + f * GS_RUN;            // foot of flight f (end of landing f)
    if (u < u0 - GS_EASE) return y;                         // on landing f
    if (u < u0 + GS_D / 2) return y + GS_H * (u - u0 + GS_EASE) / (GS_EASE + GS_D / 2);  // onto the first tread
    if (u < u0 + GS_RUN - GS_D / 2) return y + GS_H + (u - u0 - GS_D / 2) * GS_H / GS_D;
    y += GS_RISE;                                           // last half tread, then landing f + 1
  }
  return y;
}

// Continuous three-tier + switchback heightfield inside the headland (y >= 0).
export function palisadeTierY(x, z) {
  const sZ = summitZ(z);
  // Base three tiers stepped west -> east:
  //   Tier 1 (y = 0)  for x <= 518
  //   Tier 2 (y = 14) for x in [528, 668]
  //   Tier 3 (y = 28..30) for x >= 680
  let y;
  if (x <= 518) y = 0;
  else if (x < 528) y = 14 * ss(518, 528, x);
  else if (x <= 668) y = 14;
  else if (x < 680) y = 14 + (sZ - 14) * ss(668, 680, x);
  else y = sZ;

  // Hairpin 1 north platform (z <= -75, x = 490..555): uniformly flat at y = 14 m
  if (x < 530 && z < -72) {
    const k = ss(484, 494, x) * ss(-70, -76, z);
    y = y + (14 - y) * k;
  }

  // Ramp 1A (x = 498..512 carriageway, shoulder out to 495..515): climbs z = 43 (y = 0) -> z = -75 (y = 14)
  if (x > 484 && x < 528 && z > -115 && z < 48) {
    const rx = x <= 496 ? ss(484, 496, x) : x >= 514 ? 1 - ss(514, 526, x) : 1;
    const rz = z >= 44 ? 1 - ss(44, 48, z) : 1;
    const w = rx * rz;
    if (w > 0) {
      const r1 = 14 * easeEnds((43 - z) / 118);
      y = y + (r1 - y) * w;
    }
  }

  // Hairpin 3 north-summit platform (z <= -84, x = 644..682): uniformly flat at y = 30 m
  if (x > 640 && x < 682 && z < -80) {
    const k = ss(640, 648, x) * ss(-78, -85, z);
    y = y + (30 - y) * k;
  }

  // Ramp 2 (x = 649..663 carriageway, shoulder out to 646..666): climbs z = 76 (y = 14) -> z = -84 (y = 30)
  if (x > 635 && x < 678 && z > -115 && z < 82) {
    const rx = x <= 647 ? ss(635, 647, x) : x >= 665 ? 1 - ss(665, 677, x) : 1;
    const rz = z >= 77 ? 1 - ss(77, 82, z) : 1;
    const w = rx * rz;
    if (w > 0) {
      const r2 = 14 + 16 * easeEnds((76 - z) / 160);
      y = y + (r2 - y) * w;
    }
  }

  // South Cove Coastal Apron (South Spur, Jetty Plaza x 498..546, z 124..145): stays flat at Tier 1 (y = 0)
  if (x < 556 && z > 110) {
    const kc = (1 - ss(546, 556, x)) * ss(110, 124, z);
    y = y * (1 - kc);
  }

  // Grand Stair flights (walkable coastal ramps over P1 grandStair's 32.1 m run for 14 m rise; grandStairRise)
  // Flight 1: x = 546..578.1, z = 134..140 (0 -> 14 m)
  if (x > 542 && x < 584 && z > 130 && z < 144) {
    const wz = z < 134 ? ss(130, 134, z) : z > 140 ? 1 - ss(140, 144, z) : 1;
    const wx = x < 546 ? ss(542, 546, x) : x > 578.1 ? 1 - ss(578.1, 584, x) : 1;
    const w = wx * wz;
    if (w > 0) {
      const sy = grandStairRise(x - 546);
      y = y + (sy - y) * w;
    }
  }
  // Flight 2: x = 656..688.1, z = 126..134 (14 -> 28 m)
  if (x > 652 && x < 694 && z > 122 && z < 138) {
    const wz = z < 126 ? ss(122, 126, z) : z > 134 ? 1 - ss(134, 138, z) : 1;
    const wx = x < 656 ? ss(652, 656, x) : x > 688.1 ? 1 - ss(688.1, 694, x) : 1;
    const w = wx * wz;
    if (w > 0) {
      const sy = 14 + grandStairRise(x - 656);
      y = y + (sy - y) * w;
    }
  }

  return y;
}

// Ground height for vehicles, players, traffic, and GPS (>= 0 on headland / viaduct / jetty, 0 elsewhere)
export function palisadeY(x, z) {
  if (x < 300 || x > 845 || z < -175 || z > 195) return 0;
  if (x <= 460) return onViaduct(x, z, 0.8) ? viaductY(x) : 0;
  if (onJetty(x, z, 0.5)) return 0;
  const sd = headlandSD(x, z);
  if (sd > 2) return 0;
  const ty = palisadeTierY(x, z);
  if (sd <= -1.5) return ty;
  return ty * (1 - ss(-1.5, 2, sd));
}

// Directional slope along unit vector (dx, dz) for traffic car pitch
export function palisadeSlope(x, z, dx, dz) {
  if (x >= 300 && x <= 460 && onViaduct(x, z, 1)) return viaductSlope(x) * dx;
  const e = 0.6;
  return (palisadeY(x + dx * e, z + dz * e) - palisadeY(x - dx * e, z - dz * e)) / (2 * e);
}

// Full height including submarine bluff drop-off (for sea.js bedAt and terrain heightfield mesh)
export function palisadeBed(x, z) {
  const sd = headlandSD(x, z);
  if (sd <= -1.5) return palisadeTierY(x, z);
  const rim = palisadeTierY(x, z);
  const seaFloor = sd < 10 ? -3.6 : -3.6 - (sd - 10) * 0.08;
  if (sd >= 8) return Math.max(seaFloor, -40);
  const k = ss(-1.5, 8, sd);
  return rim * (1 - k) + seaFloor * k;
}

// ---------------------------------------------------------------- spatial predicates
export const inPalisade = (x, z, m = 0) =>
  x >= PALISADE.x0 - m && x <= PALISADE.x1 + m && z >= PALISADE.z0 - m && z <= PALISADE.z1 + m;

// Terrain mesh & map canvas grid (2 m resolution, 24 m sea margin around the headland)
const GM = 24;
export const PALISADE_GRID = {
  x0: PALISADE.x0 - GM, z0: PALISADE.z0 - GM,
  w: PALISADE.x1 - PALISADE.x0 + 2 * GM, h: PALISADE.z1 - PALISADE.z0 + 2 * GM,
};

export const inPalisadeGrid = (x, z) =>
  x >= PALISADE_GRID.x0 && x <= PALISADE_GRID.x0 + PALISADE_GRID.w &&
  z >= PALISADE_GRID.z0 && z <= PALISADE_GRID.z0 + PALISADE_GRID.h;

export const onPalisadeLand = (x, z) =>
  inPalisade(x, z, 20) && (headlandSD(x, z) < 0.2 || onJetty(x, z, 0.5));

// Signed distance to the Palisade rectangle (for sea.js islandDist and waves)
export function palisadeRectDist(x, z) {
  const qx = Math.abs(x - PALISADE_C.x) - (PALISADE.x1 - PALISADE.x0) / 2;
  const qz = Math.abs(z - PALISADE_C.z) - (PALISADE.z1 - PALISADE.z0) / 2;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
}

// Is (x, z) gently sloped enough for walking nav (rejects sheer cliff faces / retaining walls)?
export function palisadeWalkable(x, z) {
  if (onViaduct(x, z, -0.4) || onJetty(x, z, -0.3)) return true;
  if (!inPalisade(x, z, 10) || headlandSD(x, z) > -1.5) return false;
  // the Grand Stair flights are steeper than the lawn limit (0.65) but are stairs: walkable between the cheek walls
  for (const st of LANDMARKS.stairs) if (x > st.x0 - 1 && x < st.x1 + 1 && Math.abs(z - st.z) < 2.2) return true;
  const gx = palisadeTierY(x + 1, z) - palisadeTierY(x - 1, z);
  const gz = palisadeTierY(x, z + 1) - palisadeTierY(x, z - 1);
  return Math.hypot(gx, gz) * 0.5 < 0.52;
}

// Clamp a vehicle or walker inside the Palisade headland (or onto the South Cove Jetty), pushing inward off cliffs
export function clampPalisade(o, m, w = 0) {
  let hit = false;
  if (onJetty(o.x, o.z, 1.2) && o.z > 142) {
    // South Cove Jetty has no rails: player vehicles and walkers may drive or step off its end and open sides.
    if (w & 1) return false;
    if (o.x < JETTY.x0 + m - 0.3) { o.x = JETTY.x0 + m - 0.3; hit = true; }
    else if (o.x > JETTY.x1 - m + 0.3) { o.x = JETTY.x1 - m + 0.3; hit = true; }
    if (o.z > JETTY.z1 - m) { o.z = JETTY.z1 - m; hit = true; }
    return hit;
  }
  // Already off South Cove Jetty or Cove Splash ramp in cove water: never snap a player or vehicle back onto the headland.
  if ((w & 1) && o.z > 142 && o.x > 488 && o.x < JETTY.x1 + 20 && headlandSD(o.x, o.z) > -0.2) return false;
  // Fast player vehicles launching off Cove Splash may fly across the south cove rim into the sea.
  if ((w & 2) && o.z > 142 && o.x > 495 && o.x < 528) return false;
  const sd = headlandSD(o.x, o.z), lim = -(m + 0.8);
  if (sd > lim) {
    // Allow vehicles and walkers across the Lumina East Viaduct landing seam (x ~ 460, z 44..62)
    if (o.x < 466 && o.z > VIADUCT.z0 + m - 0.5 && o.z < VIADUCT.z1 - m + 0.5) return false;
    // Allow vehicles and walkers onto the South Cove Jetty entrance mouth
    if (o.x > JETTY.x0 + 0.4 && o.x < JETTY.x1 - 0.4 && o.z > 136 && o.z < JETTY.z1) return false;
    const gx = headlandSD(o.x + 0.6, o.z) - headlandSD(o.x - 0.6, o.z);
    const gz = headlandSD(o.x, o.z + 0.6) - headlandSD(o.x, o.z - 0.6);
    const gl = Math.hypot(gx, gz) || 1;
    const push = sd - lim;
    o.x -= (gx / gl) * push;
    o.z -= (gz / gl) * push;
    hit = true;
  }
  return hit;
}

// ---------------------------------------------------------------- Carriageways (axis-aligned, shared by layout/nav/bigmap)
export const PALISADE_ROAD_RECTS = [
  { name: 'Lumina East Viaduct', x0: 299, x1: 462, z0: 44.8, z1: 61.2 },
  { name: 'Palisade Entry', x0: 460, x1: 513, z0: 45, z1: 61 },
  { name: 'South Cove Road', x0: 498, x1: 512, z0: 53, z1: 142 },
  { name: 'South Cove Plaza', x0: 498, x1: 546, z0: 129, z1: 143 },
  { name: 'Palisade Switchback Lower', x0: 498, x1: 512, z0: -96, z1: 53 },
  { name: 'North Overlook Hairpin', x0: 498, x1: 547, z0: -96, z1: -80 },
  { name: 'Palisade Mid Boulevard', x0: 533, x1: 547, z0: -88, z1: 95 },
  { name: 'Starlite Drive-In Lane', x0: 545, x1: 622, z0: 35, z1: 45 },
  { name: 'Cascada Terrace Road', x0: 533, x1: 663, z0: 81, z1: 95 },
  { name: 'Palisade Switchback Upper', x0: 649, x1: 663, z0: -102, z1: 95 },
  { name: 'Summit North Hairpin', x0: 649, x1: 773, z0: -102, z1: -88 },
  { name: 'Summit East Drive', x0: 759, x1: 773, z0: -95, z1: 85 },
  { name: 'Summit South Drive', x0: 697, x1: 773, z0: 71, z1: 85 },
  { name: 'Summit West Drive', x0: 697, x1: 711, z0: 15, z1: 85 },
  { name: 'Observatory Crossway', x0: 697, x1: 773, z0: 15, z1: 29 },
];

// AI traffic lane graph nodes & links (wired into world/roads.js from Lumina Blvd east end x=291, z=53)
export const PALISADE_TRAFFIC_NODES = [
  { id: 'p0', x: 505, z: 53, hx: 8, hz: 8 },
  { id: 'p1', x: 505, z: -88, hx: 6, hz: 6 },
  { id: 'p2', x: 540, z: -88, hx: 6, hz: 6 },
  { id: 'p3', x: 540, z: 88, hx: 6, hz: 6 },
  { id: 'p4', x: 656, z: 88, hx: 6, hz: 6 },
  { id: 'p5', x: 656, z: -95, hx: 6, hz: 6 },
  { id: 'p6', x: 766, z: -95, hx: 6, hz: 6 },
  { id: 'p7', x: 766, z: 22, hx: 6, hz: 6 },
  { id: 'p8', x: 766, z: 78, hx: 6, hz: 6 },
  { id: 'p9', x: 704, z: 78, hx: 6, hz: 6 },
  { id: 'p10', x: 704, z: 22, hx: 6, hz: 6 },
];
export const PALISADE_TRAFFIC_LINKS = [
  ['p0', 'p1'], ['p1', 'p2'], ['p2', 'p3'], ['p3', 'p4'], ['p4', 'p5'],
  ['p5', 'p6'], ['p6', 'p7'], ['p7', 'p8'], ['p8', 'p9'], ['p9', 'p10'], ['p10', 'p7'],
];

// ---------------------------------------------------------------- HUD district & zone name
export function palisadeZoneName(x, z) {
  if (onViaduct(x, z, 2.5)) return 'LUMINA EAST VIADUCT';
  if (onJetty(x, z, 4)) return 'PALISADE HEIGHTS · SOUTH COVE';
  if (!inPalisade(x, z, 12) || headlandSD(x, z) > 8) return null;
  if (x > 685 && z < 12) return 'PALISADE HEIGHTS · WAVE 86 SUMMIT';
  if (x > 550 && x < 632 && z > 6 && z < 74) return 'PALISADE HEIGHTS · STARLITE DRIVE-IN';
  if (z > 98 && x > 555) return 'PALISADE HEIGHTS · CASCADA VILLAS';
  if (z > 120 && x <= 555) return 'PALISADE HEIGHTS · SOUTH COVE';
  if ((x > 492 && x < 520 && z < 44) || (x > 642 && x < 672 && z < 84)) return 'PALISADE HEIGHTS · SWITCHBACKS';
  return 'PALISADE HEIGHTS';
}

// ---------------------------------------------------------------- Register surfaces (called from layout.js)
export function registerPalisade(surf) {
  // Lumina East Viaduct: single continuous curve so vehicles never falsely go airborne downhill
  surf.curve(
    VIADUCT.x0, VIADUCT.x1, VIADUCT.z0, VIADUCT.z1,
    (x) => viaductY(x),
    'bridge',
    { viaduct: true, palisade: true },
  );
  // Headland terrain + switchbacks + Grand Stair: single continuous curve covering all three tiers
  surf.curve(
    PALISADE.x0 - 6, PALISADE.x1 + 6, PALISADE.z0 - 6, PALISADE.z1 + 6,
    (x, z) => {
      const sd = headlandSD(x, z);
      if (sd > 2) return -Infinity;
      const ty = palisadeTierY(x, z);
      return sd <= -1.5 ? ty : ty * (1 - ss(-1.5, 2, sd));
    },
    'palisade',
    { palisade: true },
  );
  // Summit Helipad flat pad surface (exact y = 30.05 m for helicopters and walkers)
  surf.rect(HELIPAD.x - HELIPAD.r, HELIPAD.x + HELIPAD.r, HELIPAD.z - HELIPAD.r, HELIPAD.z + HELIPAD.r, HELIPAD.y + 0.04, 'pad', { palisade: true, helipad: true });
  // Palisade stunt ramps (canyonLeap, coveSplash, summitKicker)
  registerRamps(surf, PALISADE_RAMPS, []);
}
