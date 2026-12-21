// Sawgrass Key National Park as data (like key.js for Solano Key): the third landmass, south of the key and joined
// to the end of Dockside Road by a low wooden trestle. Pure data and terrain functions, no rendering, so the sea,
// the swimmer, the boats, the airboat, the wildlife, the minimap and the checks all read the same truth.
//
//   the terrain: a 1 m grid of bed heights and ground kinds, worked out once from a handful of shapes:
//     the island's outline (three noisy ellipses), firm hammocks (rounded rectangles: the arrival hammock with the
//     road, car park, outpost and picnic lawn; the tower hammock with the panther clearing; two tree islands),
//     marsh flats just under the water (with grassy hummocks just out of it), the cypress swamp under the boardwalk,
//     channels (polylines), the outpost lagoon, and mudbanks (where the gators bask)
//   heights: firm ground is y = 0 (like the other islands); the sea surface is WL = -0.6; the flats are 0.15 to
//     0.35 m of water (you wade, the airboat skims), channels about 1.5 m (you swim, any boat goes), the sea beyond
//     drops away like the key's shelf
// World units are metres. +z is south (the open sea), -z is north (Solano Key, then the bay and the fireworks).
import { clamp, rng } from '../core/util.js';

const WL = -0.6, PI_ = Math.PI;                                   // the sea's still surface (world/sea.js WL)
export const PARK = { x0: -1055, x1: -765, z0: 270, z1: 512 };
export const PARK_C = { x: (PARK.x0 + PARK.x1) / 2, z: (PARK.z0 + PARK.z1) / 2 };
// the trestle: from the end of Dockside Road (x = -880) over the water to the arrival hammock. Abutments (concrete
// ramps) on land at both ends lift the road onto the 0.6 m deck
export const BRIDGE = { x: -880, w: 8, lane: 3.55, z0: 150, z1: 280, y: 0.6, seg: 10, a0: 138, a1: 292 };
export const onBridge = (x, z, m = 0) => Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 + m && z > BRIDGE.z0 - m && z < BRIDGE.z1 + m;
// the park road from the trestle to the outpost plaza, the car park west of it, the plaza by the outpost
export const PROAD = { x0: -884, x1: -876, z0: 292, z1: 366 };
export const CARPARK = { x0: -922, x1: -892, z0: 300, z1: 330 };
export const PLAZA = { x0: -897, x1: -862, z0: 364, z1: 382 };
export const ENTRANCE = { x: -880, z: 300 };      // the park entrance arch over the road
// the Ranger Outpost (sawgrassModels rangerOutpost: 12 x 8 m floor at y 1.2, front +z, dock on +x) on the lagoon shore
export const OUTPOST = { x: -852, z: 366, yaw: 0, floor: 1.2 };
// Ranger Sunny's counter inside (local to the outpost: she stands behind it facing the door)
export const SUNNY_AT = { lx: 0.3, lz: -1.25, counter: { lx: 0.3, lz: -0.45 } };
// the firewatch tower on the west hammock, its catwalk 16.7 m up
export const TOWER = { x: -1000, z: 318, H: 16.5, deck: 16.7, scope: { lx: 2.08, lz: 2.08 }, hatch: { lx: 0, lz: -2.0 } };
// the picnic area on the arrival hammock by the boardwalk steps (raccoons raid the bins at dusk)
export const PICNIC = { x: -915, z: 352, tables: [[-918, 348, 0.2], [-910, 356, -0.4], [-922, 360, 1.3]], bins: [[-912, 345], [-925, 354]] };
// the panther's clearing on the tower hammock and the line it slinks along at dusk
export const CLEARING = { x: -1010, z: 346, r: 13, path: [[-1036, 356], [-1012, 344], [-985, 336]] };
// the outpost lagoon: open water east of the outpost, joined to the sea
export const LAGOON = { x: -818, z: 368, r: 24 };
// the airboat dock beside the outpost (its own rental stand; vehicles/boats.js)
export const PARK_DOCK = { ring: { x: -841.6, z: 366 }, slots: [{ x: -836.6, z: 362.5, yaw: Math.PI / 2 }, { x: -836.6, z: 369.5, yaw: Math.PI / 2 }], stand: { x: -842.6, z: 363.3 },
  // the kayak rack (phase 2): its ring on the dock's north corner, two kayaks off it
  kayakRing: { x: -843.4, z: 367.4 }, deck: { x0: -846.0, x1: -841.0, z0: 364.2, z1: 367.8 }, kayaks: [{ x: -831.0, z: 364.6, yaw: Math.PI / 2 }, { x: -831.0, z: 367.4, yaw: Math.PI / 2 }] };

// ---- the boardwalk loop over the cypress swamp (sawgrassModels: segment 6 m, corner 2.5 m, stairs 3 m; deck 1.2 m)
// A rectangle of runs between four corner pieces, with a gap segment on the east run (a spur and stairs down to the
// arrival hammock by the picnic tables) and one on the west run (a spur and stairs down to the tower hammock).
export const BW = (() => {
  const xE = -941, nNS = 5, nEW = 13, S = 6, C = 2.5;
  const xW = xE - nNS * S - C, zN = 312, zS = zN + nEW * S + C;
  const runs = [];                                 // { x0, x1, z0, z1, along: 'x' | 'z', n, gap: index of the open segment, side }
  runs.push({ name: 'north', along: 'x', z: zN, a0: xW + C / 2, n: nNS });
  runs.push({ name: 'south', along: 'x', z: zS, a0: xW + C / 2, n: nNS });
  runs.push({ name: 'east', along: 'z', x: xE, a0: zN + C / 2, n: nEW, gap: 4, side: 1 });
  runs.push({ name: 'west', along: 'z', x: xW, a0: zN + C / 2, n: nEW, gap: 2, side: -1 });
  const corners = [[xW, zN], [xE, zN], [xE, zS], [xW, zS]];
  // spurs: one segment out of the gap, then the stairs down (along x)
  const gz = (r) => r.a0 + (r.gap + 0.5) * S;
  const spurs = [{ x0: xE + 1.25, dir: 1, z: gz(runs[2]) }, { x0: xW - 1.25, dir: -1, z: gz(runs[3]) }];
  return { xE, xW, zN, zS, S, C, runs, corners, spurs, y: 1.2 };
})();

// the boardwalk's footprint as solid boxes [x0, x1, z0, z1] for boats and swimmers (posts and deck: nothing passes under
// it): the four runs, the four corners, the two spurs and their stairs (boats.js, sea.js pushFromSolids, game/nav.js)
export const BW_BOXES = (() => {
  const out = [], h = 1.3;
  for (const r of BW.runs) {
    const a1 = r.a0 + r.n * BW.S;
    out.push(r.along === 'z' ? [r.x - h, r.x + h, r.a0 - 0.1, a1 + 0.1] : [r.a0 - 0.1, a1 + 0.1, r.z - h, r.z + h]);
  }
  for (const [x, z] of BW.corners) out.push([x - h, x + h, z - h, z + h]);
  for (const sp of BW.spurs) { const e = sp.x0 + sp.dir * 9; out.push([Math.min(sp.x0 - sp.dir * 0.1, e), Math.max(sp.x0 - sp.dir * 0.1, e), sp.z - h, sp.z + h]); }
  return out;
})();
export const BW_EXTENT = { x0: BW.xW - 12, x1: BW.xE + 12, z0: BW.zN - 3, z1: BW.zS + 3 };

// ---- channels: polylines with a width and a depth (bed height in the middle)
export const CHANNELS = [
  // the lagoon out to sea (east)
  { id: 'mouth', w: 18, bed: -2.3, pts: [[-818, 368], [-790, 364], [-748, 360]] },
  // the main channel: from the lagoon south-west through the flats, out to sea in the south
  { id: 'main', w: 12, bed: -2.05, pts: [[-822, 386], [-834, 412], [-860, 432], [-890, 450], [-902, 474], [-894, 498], [-888, 540]] },
  // the slalom loop: off the main channel south-east to the sea
  { id: 'loop', w: 14, bed: -2.0, pts: [[-860, 432], [-842, 458], [-820, 478], [-800, 496], [-778, 530]] },
  // west: through the flats to the mangrove channel (quiet water, manatees) and out to sea in the west
  { id: 'west', w: 10, bed: -1.95, pts: [[-890, 450], [-924, 440], [-958, 432], [-990, 428]] },
  { id: 'mangrove', w: 9, bed: -1.9, pts: [[-990, 428], [-1022, 431], [-1046, 427], [-1090, 424]] },
  // phase 2: the spring run, a narrow tunnel south off the mangrove channel to Crystal Springs
  { id: 'springrun', w: 7, bed: -1.8, pts: [[-1004, 428], [-1005.5, 445], [-1004, 463]] },
];
// ---- phase 2: Crystal Springs, the mangrove tunnels, Pelican Sandbar
// Crystal Springs: a round, clear, turquoise limestone spring inland on the mangrove lobe, ringed by a firm limestone
// hammock (cut by the spring run), deep in the middle (an underwater grotto arch to swim through, a relic chest)
export const SPRING = { x: -1004, z: 476, r: 15, bank: 23, deep: -6.6 };
export const inSpring = (x, z, m = 0) => Math.hypot(x - SPRING.x, z - SPRING.z) < SPRING.r + m;
// the rock pieces (sawgrassModels2 springRocks): the archA bridge over the spring run's mouth, archB a grotto on the
// bottom (swim between its pillars), three ledges round the rim; and their solid parts as circles for swimmers and
// boats: [x, z, r, yLow, yHigh]
export const SPRING_ROCKS = (() => {
  const S = SPRING, out = [], solids = [];
  const at = (a, r) => [S.x + Math.sin(a) * r, S.z + Math.cos(a) * r];
  // archA straddles the run where it meets the spring (its span across the channel, along x)
  out.push({ id: 'archA', x: -1004, z: S.z - S.r - 1.2, y: WL + 0.05, yaw: 0, s: [1.3, 1.1, 1.1] });
  for (const sx of [-1, 1]) solids.push([-1004 + sx * 4.6, S.z - S.r - 1.2, 1.9, -9, 9]);
  // archB on the bottom: two pillars, swim through the gap between them
  out.push({ id: 'archB', x: S.x - 3, z: S.z + 3, y: S.deep + 0.15, yaw: 0.5, s: [1.5, 0.95, 1.2] });
  { const c = Math.cos(0.5), s = Math.sin(0.5); for (const [lx, r] of [[-4.05, 2.9], [4.35, 2.1]]) solids.push([S.x - 3 + lx * c, S.z + 3 - lx * s, r, -9, S.deep + 4.3]); }
  // the ledges: a terrace on the rim facing the water (+z of the model to the centre)
  for (const a of [PI_ * 0.5, PI_ * 1.5, PI_ * 0.04]) { const [x, z] = at(a, S.r + 1.4); out.push({ id: 'ledge', x, z, y: WL + 0.15, yaw: a + PI_, s: 1 }); }
  return { pieces: out, solids };
})();
// sunken logs and the relic chest on the bottom
export const SPRING_LOGS = [[-997, 470, 0.4], [-1010, 486, 2.1], [-998.5, 486, -0.9]];
export const RELIC = { x: -1000.5, z: 481.5, yaw: 0.7 };
// the mangrove tunnels: stretches of channel roofed by mangroveArch tiles every 6 m (polyline id, from, to in metres
// along it, the arch's sideways scale for the channel's width). Idle speed in here (game/park.js).
export const TUNNELS = [{ ch: 'mangrove', t0: 23, t1: 65, sx: 1.42 }, { ch: 'springrun', t0: 6, t1: 24, sx: 1.12 }];
// along a channel polyline: the point and heading t metres from its start
export function alongChannel(id, t) {
  const pts = CHANNELS.find((c) => c.id === id).pts;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
    if (t <= L || i === pts.length - 1) { const k = clamp(t / L, 0, 1); return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, ux: (bx - ax) / L, uz: (bz - az) / L }; }
    t -= L;
  }
  return null;
}
// is (x, z) in a tunnel (or the spring): the idle-speed zone
export function inIdleZone(x, z) {
  if (inSpring(x, z, 2)) return 'spring';
  for (const tn of TUNNELS) {
    const c = CHANNELS.find((q) => q.id === tn.ch), a = alongChannel(tn.ch, tn.t0), b = alongChannel(tn.ch, tn.t1);
    if (polyD(x, z, [[a.x, a.z], ...c.pts.filter((p) => between(p, a, b)), [b.x, b.z]]) < c.w / 2 + 1.5) return 'tunnel';
  }
  return null;
}
const between = (p, a, b) => (p[0] - a.x) * (b.x - a.x) + (p[1] - a.z) * (b.z - a.z) > 0 && (p[0] - b.x) * (a.x - b.x) + (p[1] - b.z) * (a.z - b.z) > 0;
// Pelican Sandbar: a white bar off the south shore between the main channel's mouth and the loop's, just out of the
// water, with tidal pools, crab holes, driftwood and a bonfire ring
export const SANDBAR = { x: -834, z: 531, rx: 34, rz: 7.5, yaw: -0.12 };
export function sandbarE(x, z) { const S = SANDBAR, c = Math.cos(S.yaw), s = Math.sin(S.yaw), dx = x - S.x, dz = z - S.z; return Math.hypot((dx * c - dz * s) / S.rx, (dx * s + dz * c) / S.rz); }
const sbPt = (u, v) => { const S = SANDBAR, c = Math.cos(S.yaw), s = Math.sin(S.yaw), lx = u * S.rx, lz = v * S.rz; return [S.x + lx * c + lz * s, S.z - lx * s + lz * c]; };
export const TIDEPOOLS = [sbPt(-0.55, 0.05), sbPt(-0.12, -0.18), sbPt(0.3, 0.12), sbPt(0.62, -0.05)];
// fiddler-crab colonies: a few holes round each tide pool
export const CRAB_HOLES = (() => { const out = []; TIDEPOOLS.forEach(([x, z], k) => { for (let i = 0; i < 9; i++) { const a = i * 0.7 + k, r = 2.6 + (i % 3) * 0.7; out.push([x + Math.cos(a) * r, z + Math.sin(a) * r * 0.55, k]); } }); return out; })();
export const BONFIRE = (() => { const [x, z] = sbPt(0.08, 0.3); return { x, z }; })();
export const DRIFTWOOD = [[...sbPt(-0.32, 0.38), 0.4, 2.6], [...sbPt(0.22, -0.4), -0.3, 3.1], [...sbPt(0.5, 0.36), 1.2, 2.0], [...sbPt(-0.05, 0.45), 0.1, 1.8], [...sbPt(-0.75, -0.2), 2.0, 2.4]];
// mudbanks: [x, z, radius] (gators bask on them; the airboat slides over them)
export const MUDBANKS = [[-846, 412, 3.4], [-873, 449, 3.2], [-912, 452, 3.0], [-905, 488, 3.3], [-831, 475, 3.1], [-946, 444, 2.9], [-812, 494, 3.0], [-870, 418, 2.8]];
// The two firm tree islands in the flats, also used to place their warning stakes.
export const HUMMOCKS = [[-880, 472, 8, 7], [-960, 486, 7, 6]];
// dock ramps for airboat jumps: centre, yaw (the way up the ramp, +z of the model), on open water
export const RAMPS = [
  { x: -866, z: 437, yaw: 0, len: 6, w: 3.4, h: 1.15 },
  { x: -828, z: 470, yaw: 0, len: 6, w: 3.4, h: 1.15 },
  { x: -805, z: 352, yaw: 0, len: 6, w: 3.4, h: 1.15 },
];
// the slalom course: rings over the water in order (start, gates, finish); each faces along the course
export const SLALOM = { pts: [[-821, 390], [-834, 414], [-852, 428], [-866, 444], [-852, 452], [-838, 462], [-822, 476], [-806, 488], [-792, 504]], r: 3.2, y: 1.6 };
// the zones the album and the HUD know (game/parkAlbum.js `where`)
export const PARK_ZONES = { flats: 'SAWGRASS FLATS', mangroves: 'MANGROVE CHANNEL', boardwalk: 'CYPRESS BOARDWALK', outpost: 'RANGER OUTPOST', bay: 'SAWGRASS BAY', spring: 'CRYSTAL SPRINGS', sandbar: 'PELICAN SANDBAR' };

// kinds of ground
export const K = { SEA: 0, MARSH: 1, FIRM: 2, CHANNEL: 3, MUD: 4, SWAMP: 5, HUMMOCK: 6, SAND: 7, SPRING: 8 };

// ---------------------------------------------------------------- the terrain
const h2 = (x, z) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = h2(xi, zi), b = h2(xi + 1, zi), c = h2(xi, zi + 1), d = h2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, z) => vnoise(x, z) * 0.6 + vnoise(x * 2.07 + 5.2, z * 2.07 - 1.3) * 0.28 + vnoise(x * 4.3 - 2, z * 4.3 + 7) * 0.12;
// Separable row-cached evaluator for fbm(wx * f + ox, wz * f + oz) over a regular 2D grid:
// uses sin(a + b) = sin(a)cos(b) + cos(a)sin(b) so the inner pixel/cell loop does zero Math.sin calls
// while matching fbm() to float32 precision.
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
export function createFbmGrid(W, x0, dx, z0, dz, f, ox = 0, oz = 0) {
  const o0 = makeOctave(W, x0, dx, z0, dz, f, ox, oz, 0.6);
  const o1 = makeOctave(W, x0, dx, z0, dz, f * 2.07, ox * 2.07 + 5.2, oz * 2.07 - 1.3, 0.28);
  const o2 = makeOctave(W, x0, dx, z0, dz, f * 4.3, ox * 4.3 - 2, oz * 4.3 + 7, 0.12);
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
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const sdE = (x, z, cx, cz, rx, rz) => { const ux = (x - cx) / rx, uz = (z - cz) / rz; return (Math.sqrt(ux * ux + uz * uz) - 1) * Math.min(rx, rz); };
const sdRR = (x, z, x0, x1, z0, z1, r) => {
  const qx = Math.abs(x - (x0 + x1) * 0.5) - ((x1 - x0) * 0.5 - r), qz = Math.abs(z - (z0 + z1) * 0.5) - ((z1 - z0) * 0.5 - r);
  const mx = qx > 0 ? qx : 0, mz = qz > 0 ? qz : 0;
  return Math.sqrt(mx * mx + mz * mz) + Math.min(Math.max(qx, qz), 0) - r;
};
function segD(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
  const ex = x - ax - dx * t, ez = z - az - dz * t;
  return Math.sqrt(ex * ex + ez * ez);
}
export function polyD(x, z, pts) { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segD(x, z, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return d; }

const outer = (s) => (s < 30 ? -0.85 - s * 0.055 : -2.5 - (s - 30) * (s - 30) * 0.6);

// the grid: 1 m cells over the park with a 40 m margin of sea round it
const M = 40, GX0 = PARK.x0 - M, GZ0 = PARK.z0 - M, GW = PARK.x1 - PARK.x0 + 2 * M + 1, GH = PARK.z1 - PARK.z0 + 2 * M + 1;
let BED = null, KIND = null, FIRM = null;
function ensure() {
  if (BED) return;
  BED = new Float32Array(GW * GH); KIND = new Uint8Array(GW * GH); FIRM = new Float32Array(GW * GH);
  const fFirm1 = createFbmGrid(GW, GX0, 1, GZ0, 1, 0.04, 0, 0);
  const fFirm2 = createFbmGrid(GW, GX0, 1, GZ0, 1, 0.13, 4, 0);
  const fIsl1 = createFbmGrid(GW, GX0, 1, GZ0, 1, 0.02, 0, 0);
  const fIsl2 = createFbmGrid(GW, GX0, 1, GZ0, 1, 0.07, 9, -3);
  const fMarsh = createFbmGrid(GW, GX0, 1, GZ0, 1, 0.06, 11, -4);
  const fHum = createFbmGrid(GW, GX0, 1, GZ0, 1, 0.05, 3, -9);
  const fSw1 = createFbmGrid(GW, GX0, 1, GZ0, 1, 0.06, -7, 0);
  const fSw2 = createFbmGrid(GW, GX0, 1, GZ0, 1, 0.09, 0, 0);
  const chBoxes = CHANNELS.map((c) => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [px, pz] of c.pts) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz; }
    const pad = c.w * 0.5 + 5;
    return { c, hw: c.w * 0.5, x0: x0 - pad, x1: x1 + pad, z0: z0 - pad, z1: z1 + pad };
  });
  const mudBoxes = MUDBANKS.map(([mx, mz, r]) => ({ mx, mz, r, lim: r * 1.25, lim2: (r * 1.25) ** 2 }));
  const sbCos = Math.cos(SANDBAR.yaw), sbSin = Math.sin(SANDBAR.yaw), sbInvRx = 1 / SANDBAR.rx, sbInvRz = 1 / SANDBAR.rz;
  const spCutPts = CHANNELS[5].pts;
  const spRMax = SPRING.r + 0.6, spRMax2 = spRMax * spRMax;
  const lagRMax = LAGOON.r + 5, lagRMax2 = lagRMax * lagRMax;
  const bwX0 = BW.xW - 14, bwX1 = BW.xE + 4, bwZ0 = BW.zN - 16, bwZ1 = BW.zS + 12;

  for (let j = 0; j < GH; j++) {
    const z = GZ0 + j, rowO = j * GW;
    const rF1 = fFirm1.row(j), rF2 = fFirm2.row(j);
    const rI1 = fIsl1.row(j), rI2 = fIsl2.row(j);
    const rM = fMarsh.row(j), rH = fHum.row(j), rSw1 = fSw1.row(j), rSw2 = fSw2.row(j);
    const inBridgeZ = z > 276 && z < 300;
    for (let i = 0; i < GW; i++) {
      const x = GX0 + i, o = rowO + i;
      const fn = (rF1[i] - 0.5) * 14 + (rF2[i] - 0.5) * 4;
      const core1 = sdRR(x, z, -931, -850, 281, 384, 6), core2 = sdRR(x, z, -1024, -985, 304, 360, 8);
      let f = Math.min(core1, sdRR(x, z, -942, -846, 279, 392, 22) + fn);
      f = Math.min(f, core2, sdRR(x, z, -1040, -978, 290, 372, 20) + fn);
      if (inBridgeZ && Math.abs(x - BRIDGE.x) < 10) f = Math.min(f, z - 279.5);
      for (let hi = 0; hi < HUMMOCKS.length; hi++) {
        const h = HUMMOCKS[hi];
        f = Math.min(f, sdE(x, z, h[0], h[1], h[2], h[3]) + fn * 0.25);
      }
      const dxS = x - SPRING.x, dzS = z - SPRING.z, dS2 = dxS * dxS + dzS * dzS, dS = Math.sqrt(dS2);
      {
        const ring = Math.max(dS - SPRING.bank - fn * 0.6, SPRING.r + 0.6 - dS);
        if (ring < f) {
          const cut = polyD(x, z, spCutPts) - 5.5;
          f = Math.min(f, Math.max(ring, -cut));
        }
      }
      const islN = (rI1[i] - 0.5) * 30 + (rI2[i] - 0.5) * 8;
      const isl = Math.min(sdE(x, z, -905, 392, 140, 112), sdE(x, z, -1005, 456, 50, 44), sdE(x, z, -800, 472, 42, 38)) + islN;
      const s = isl < f - 8 ? isl : f - 8;
      let bed, kind;
      if (s > 0) {
        const ob = outer(s);
        bed = ob > -60 ? ob : -60;
        kind = K.SEA;
      } else {
        let m = -0.83 + (rM[i] - 0.5) * 0.34;
        kind = K.MARSH;
        const hh = rH[i];
        if (hh > 0.6) { m = Math.max(m, -0.83 + (hh - 0.6) * 6); if (m > WL + 0.02) kind = K.HUMMOCK; }
        const sw = ss(6, -2, sdRR(x, z, bwX0, bwX1, bwZ0, bwZ1, 12) + (rSw1[i] - 0.5) * 12);
        if (sw > 0) { m = m + (-1.02 + (rSw2[i] - 0.5) * 0.2 - m) * sw; if (sw > 0.5) kind = K.SWAMP; }
        bed = m + (-0.9 - m) * ss(-7, 0, s);
      }
      if (f < 6) {
        const k = 1 - ss(-0.5, 6, f);
        bed = bed + (0 - bed) * k;
        if (f < 0.6) { bed = 0; kind = K.FIRM; } else if (bed > WL + 0.02) kind = K.MUD;
      }
      if (f > 1.5) {
        let dc = 1e9, cb = 0;
        for (let ci = 0; ci < chBoxes.length; ci++) {
          const b = chBoxes[ci];
          if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
          const d = polyD(x, z, b.c.pts) - b.hw;
          if (d < dc) { dc = d; cb = b.c.bed; }
        }
        const dlx = x - LAGOON.x, dlz = z - LAGOON.z, dl2 = dlx * dlx + dlz * dlz;
        if (dl2 < lagRMax2) {
          const d = Math.sqrt(dl2) - LAGOON.r;
          if (d < dc) { dc = d; cb = -2.2; }
        }
        if (dc < 5) {
          const k = 1 - ss(-3, 4, dc);
          const nb = bed + (cb + (fbm(x * 0.1, z * 0.1) - 0.5) * 0.3 - bed) * k;
          if (nb < bed) bed = nb;
          if (dc < 0.5 && kind !== K.SEA) kind = K.CHANNEL;
        }
      }
      if (dS2 < spRMax2) {
        const k = ss(spRMax, SPRING.r - 4.5, dS), nb = WL - 0.25 + (SPRING.deep - (WL - 0.25)) * k + (fbm(x * 0.2, z * 0.2) - 0.5) * 0.6 * k;
        if (nb < bed) bed = nb;
        kind = K.SPRING;
      }
      {
        const sdx = x - SANDBAR.x, sdz = z - SANDBAR.z;
        if (sdx > -58 && sdx < 58 && sdz > -22 && sdz < 22) {
          const eu = (sdx * sbCos - sdz * sbSin) * sbInvRx, ev = (sdx * sbSin + sdz * sbCos) * sbInvRz;
          const e = Math.sqrt(eu * eu + ev * ev);
          if (e < 1.6) {
            const top = WL + 0.3 - 1.2 * ss(0.55, 1.15, e) + (fbm(x * 0.15, z * 0.15) - 0.5) * 0.12;
            if (top > bed) { bed = top; kind = top > WL + 0.02 ? K.SAND : kind; }
          }
        }
      }
      for (let mi = 0; mi < mudBoxes.length; mi++) {
        const mb = mudBoxes[mi], mdx = x - mb.mx, mdz = z - mb.mz;
        const d2 = mdx * mdx + mdz * mdz;
        if (d2 < mb.lim2) {
          const d = Math.sqrt(d2) / mb.r;
          const top = WL - 0.25 + 0.62 * Math.max(0, 1 - d * d);
          if (top > bed) { bed = top; if (d < 0.9) kind = K.MUD; }
        }
      }
      BED[o] = bed; KIND[o] = kind; FIRM[o] = f;
    }
  }
}
export const PARK_GRID = { x0: GX0, z0: GZ0, w: GW, h: GH, get bed() { ensure(); return BED; }, get kind() { ensure(); return KIND; } };
export const inParkGrid = (x, z) => x >= GX0 && x <= GX0 + GW - 1 && z >= GZ0 && z <= GZ0 + GH - 1;
export const inPark = (x, z, m = 0) => x >= PARK.x0 - m && x <= PARK.x1 + m && z >= PARK.z0 - m && z <= PARK.z1 + m;
function bilerp(A, x, z) {
  const fx = clamp(x - GX0, 0, GW - 1.001), fz = clamp(z - GZ0, 0, GH - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * GW + i;
  return (A[o] * (1 - u) + A[o + 1] * u) * (1 - v) + (A[o + GW] * (1 - u) + A[o + GW + 1] * u) * v;
}
// the bed height (the ground on land) at (x, z), or null outside the grid
export function parkBed(x, z) { if (!inParkGrid(x, z)) return null; ensure(); return bilerp(BED, x, z); }
export function parkKind(x, z) { if (!inParkGrid(x, z)) return K.SEA; ensure(); return KIND[Math.round(z - GZ0) * GW + Math.round(x - GX0)]; }
// the firm hammocks' signed distance (negative on firm ground) and its gradient (vehicles are kept on firm ground)
export function parkFirmD(x, z) { if (!inParkGrid(x, z)) return 99; ensure(); return bilerp(FIRM, x, z); }
export const parkFirm = (x, z) => parkFirmD(x, z) < 0.6;
// dry land: firm ground, the mud banks and the hummocks above the water line
export function onParkLand(x, z) { const b = parkBed(x, z); return b !== null && b >= WL + 0.02 && inPark(x, z, 30); }
// how deep the water is (0 on land), or null outside the grid
export function parkDepth(x, z) { const b = parkBed(x, z); return b === null ? null : Math.max(0, WL - b); }
// distance from the park's rectangle (negative inside): the sea, the swell and the swimmers' current use it
export function parkRectDist(x, z) {
  const qx = Math.abs(x - PARK_C.x) - (PARK.x1 - PARK.x0) / 2, qz = Math.abs(z - PARK_C.z) - (PARK.z1 - PARK.z0) / 2;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
}

// which part of the park (x, z) is in: flats | mangroves | boardwalk | outpost | bay | null (not near the park)
export function parkWhere(x, z) {
  if (!inPark(x, z, 160)) return null;
  if (z < BRIDGE.z1 - 2 && Math.abs(x - BRIDGE.x) < 30) return 'bay';
  if (Math.hypot(x - OUTPOST.x, z - OUTPOST.z) < 34 || (x > PLAZA.x0 - 4 && x < -836 && z > PLAZA.z0 - 6 && z < PLAZA.z1 + 8)) return 'outpost';
  if (sandbarE(x, z) < 1.9) return 'sandbar';
  if (inSpring(x, z, 9)) return 'spring';
  if (x < -972 && z > 400 && z < 470) return 'mangroves';
  // (the boardwalk's cypress swamp and, west of it, the tower hammock with the panther's clearing)
  if (x > -1048 && x < BW.xE + 14 && z > BW.zN - 26 && z < BW.zS + 14) return 'boardwalk';
  const k = parkKind(x, z);
  if (k === K.SEA || !inPark(x, z, -4)) return 'bay';
  if (k === K.FIRM && x > -940 && z < 400) return 'outpost';            // (the arrival hammock; the tree islands are the flats')
  return 'flats';
}
// the district name on the HUD
export function parkZoneName(x, z) {
  if (onBridge(x, z, 3)) return 'SAWGRASS TRESTLE';
  if (!inPark(x, z, 25)) return null;
  if (x > -940 && x < -840 && z < 340 && parkFirm(x, z)) return 'SAWGRASS KEY · PARK ENTRANCE';
  const w = parkWhere(x, z);
  if (!w || w === 'bay') return 'SAWGRASS KEY';
  return 'SAWGRASS KEY · ' + PARK_ZONES[w];
}

// the park's roads and lots as rectangles (nothing may stand on them; world/layout.js ROAD_RECTS)
export const PARK_ROAD_RECTS = [
  { name: 'Sawgrass Trestle', x0: BRIDGE.x - BRIDGE.lane, x1: BRIDGE.x + BRIDGE.lane, z0: BRIDGE.a0, z1: BRIDGE.a1 },
  { name: 'Sawgrass Park Road', x0: PROAD.x0, x1: PROAD.x1, z0: PROAD.z0, z1: PROAD.z1 },
  { name: 'Outpost Plaza', x0: PLAZA.x0, x1: PLAZA.x1, z0: PLAZA.z0, z1: PLAZA.z1 - 5 },
];

// channel marker posts along the main channel and the loop (red to starboard heading in, green to port)
export const MARKERS = (() => {
  const out = [];
  for (const id of ['main', 'loop', 'west']) {
    const c = CHANNELS.find((q) => q.id === id), pts = c.pts;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let t = 9; t < L - 4; t += 26) {
        const x = ax + ux * t, z = az + uz * t;
        if (!inPark(x, z, -6)) continue;
        for (const s of [1, -1]) {
          const mx = x + uz * s * (c.w / 2 + 0.6), mz = z - ux * s * (c.w / 2 + 0.6);
          if (MUDBANKS.some(([bx, bz, r]) => Math.hypot(mx - bx, mz - bz) < r + 1.5) || RAMPS.some((rp) => Math.hypot(mx - rp.x, mz - rp.z) < 6) || SLALOM.pts.some(([gx, gz]) => Math.hypot(mx - gx, mz - gz) < 5)) continue;
          out.push({ x: mx, z: mz, red: s > 0 });
        }
      }
    }
  }
  return out;
})();

// spots for the wildlife (actors/parkfauna.js): where they live, as data
export const FAUNA = {
  // gators bask on the mudbanks
  gators: MUDBANKS.slice(0, 6).map(([x, z, r], i) => ({ x, z, r, yaw: (i * 2.3) % 6.28 })),
  // spoonbill flocks wade in the flats and hop between these feeding grounds
  spoonGrounds: [[-880, 470], [-845, 492], [-930, 470], [-812, 425], [-955, 470]],
  // herons perch on the boardwalk's railings (and fly off to the swamp's edge)
  heronPerches: [{ run: 2, at: 1.5 }, { run: 0, at: 3.4 }, { run: 3, at: 9.5 }, { run: 1, at: 1.6 }],
  // pelicans glide over the bay round the outpost and the trestle and dive for fish
  pelicanLoops: [{ x: -790, z: 330, r: 40 }, { x: -850, z: 230, r: 45 }, { x: -930, z: 525, r: 50 }],
  // manatees graze in the quiet mangrove channel
  manatees: [[-1010, 430], [-1035, 428], [-1060, 426]],
  // raccoons come out of the swamp to the picnic bins at dusk
  raccoonDens: [[-938, 362], [-936, 330], [-930, 372]],
  // phase 2: herons that wade the flats (and now and then ride a basking gator), herons in the mangrove tunnels
  heronFlats: [[-866, 426], [-921, 463], [-838, 446], [-953, 458], [-890, 486]],
  heronTunnel: [[-1031, 435.2, -1.4], [-1000.4, 448, 1.6]],
  // pelicans: two on the dock pilings by the outpost, three resting on Pelican Sandbar
  pelicanPilings: [[-840.4, 359.6], [-840.4, 372.4]],
  // the dolphin pod's beat: open water round the south of the park, out and back (never under the trestle)
  dolphinRoute: [[-930, 222], [-1000, 250], [-1095, 300], [-1105, 400], [-1090, 520], [-960, 568], [-850, 575], [-760, 555], [-725, 450], [-735, 340], [-770, 260], [-815, 215]],
  // sea turtles: two in the spring, two in the bay off the east shore
  turtlesBay: [[-745, 400], [-760, 300]],
  // mullet: a school circling in the spring, two in the channels of the flats (they leap)
  mulletFlats: [[-873, 446], [-938, 436]],
};

// trees and plants (world/parkWorld.js scatters the grass from the grid itself)
export const TREES = (() => {
  const r = rng(7341), cyp = [], mang = [];
  const free = (x, z, m) => {
    for (const run of BW.runs) {
      if (run.along === 'x') { if (z > run.z - 1.25 - m && z < run.z + 1.25 + m && x > BW.xW - 1.25 - m && x < BW.xE + 1.25 + m) return false; }
      else if (x > run.x - 1.25 - m && x < run.x + 1.25 + m && z > BW.zN - 1.25 - m && z < BW.zS + 1.25 + m) return false;
    }
    for (const sp of BW.spurs) if (Math.abs(z - sp.z) < 1.25 + m && (x - sp.x0) * sp.dir > -1 && (x - sp.x0) * sp.dir < 10 + m) return false;
    if (Math.hypot(x - TOWER.x, z - TOWER.z) < 6 + m) return false;
    if (Math.hypot(x - CLEARING.x, z - CLEARING.z) < CLEARING.r + m) return false;
    return true;
  };
  // the cypress swamp round the boardwalk (and inside its loop)
  for (let i = 0; i < 160 && cyp.length < 34; i++) {
    const x = BW.xW - 10 + r() * (BW.xE - BW.xW + 14), z = BW.zN - 12 + r() * (BW.zS - BW.zN + 20);
    if (!free(x, z, 2.6) || cyp.some((c) => Math.hypot(c.x - x, c.z - z) < 7)) continue;
    cyp.push({ x, z, s: 0.85 + r() * 0.4, yaw: r() * 6.28, b: r() < 0.45 });
  }
  // the tower hammock's edges, round the clearing
  for (let i = 0; i < 120 && cyp.length < 48; i++) {
    const a = r() * 6.28, x = -1007 + Math.cos(a) * (18 + r() * 12), z = 331 + Math.sin(a) * (24 + r() * 14);
    if (!free(x, z, 2.4) || cyp.some((c) => Math.hypot(c.x - x, c.z - z) < 7)) continue;
    cyp.push({ x, z, s: 0.8 + r() * 0.35, yaw: r() * 6.28, b: r() < 0.5 });
  }
  // the two tree islands in the flats, and a few along the arrival hammock's west shore
  for (const [x, z] of [[-880, 472], [-884, 468], [-876, 476], [-960, 486], [-957, 482], [-941, 300], [-944, 380], [-940, 395]]) cyp.push({ x, z, s: 0.8 + r() * 0.4, yaw: r() * 6.28, b: r() < 0.5 });
  // mangroves line both banks of the mangrove channel, arching over the water (phase 2's tunnels start here)
  const mc = CHANNELS.find((c) => c.id === 'mangrove');
  for (let i = 1; i < mc.pts.length; i++) {
    const [ax, az] = mc.pts[i - 1], [bx, bz] = mc.pts[i], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let t = 4; t < L; t += 8.5) {
      const x = ax + ux * t, z = az + uz * t;
      if (x < PARK.x0 + 6) continue;
      if (Math.abs(x - -1004) < 8) continue;                       // the spring run's mouth
      for (const s of [1, -1]) {
        const o = mc.w / 2 + 2.2, yaw = Math.atan2(-ux * s, -uz * s) + (r() - 0.5) * 0.4;      // the model's +x (the arch) leans over the water
        mang.push({ x: x + uz * s * o, z: z - ux * s * o, yaw, s: 0.85 + r() * 0.3, b: r() < 0.5 });
      }
    }
  }
  return { cypress: cyp, mangroves: mang };
})();
