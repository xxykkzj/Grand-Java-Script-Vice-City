// The sea as data: the water level, the seabed height, where swimmers may go and the pier ladders.
// Pure functions (no rendering) so swimming, sinking, marine life and the underwater scene share one truth.
//
//   surface   WL = -0.6   (the ocean plane)
//   the beach slopes from the waterline: depth grows ~0.085 m per metre, so you wade, then swim past 1.14 m
//   reef flat out to ~125 m from the island, then the bed drops away into the dark
//   swimmers are nudged back by a "strong current" past SAFE_D metres from the island
import * as THREE from 'three';
import { box, clamp, merge } from '../core/util.js';
import { HX, HZ, PIER, CAUSEWAY, KEY, MPIER, HALCYON_COPING } from './layout.js';
import { HALCYON, halcyonShoreDistance, onHalcyon } from './halcyon.js';
import { halcyonShore } from './waves.js';
import { DRIFTWOOD_LADDERS } from './driftwood.js';
export { LADDER_GAP } from './driftwood.js';
import { CHANNEL_X0, CHANNEL_X1, inChannelX, spanY } from './causewaySpan.js';
import { APIER } from './pier.js';
import { BW_BOXES, BW_EXTENT, parkBed, parkRectDist, inParkGrid, onBridge, BRIDGE, PARK, SPRING_ROCKS, PARK_DOCK, inSpring } from './park.js';
import { PALISADE, VIADUCT, VIADUCT_CH, JETTY, JETTY_LADDERS, inViaductChannel, onJetty, headlandSD, palisadeBed, inPalisadeGrid, palisadeRectDist } from './palisade.js';
import { TIDEWELL as T, tidewellSD, onTidewell } from './tidewell.js';
import { onLinkDeck, onIslet, isletBed, pushFromLinks } from './links.js';

export const WL = -0.6;
export const FLOAT_Y = WL - 1.14;        // feet-level of a swimmer treading at the surface (hips ~0.18 under)
export const WADE_MAX = 1.14;            // deeper than this and you swim
export const SAFE_D = 150;               // the current starts here (metres from the island's edge)
export const LIMIT_D = 205;              // nobody gets past this
export const DEEP_SHARK = 2.0;           // sharks never come into water shallower than this

const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// distance from the nearer island's rectangle (negative inside it): the old town or Solano Key
const KCX = (KEY.x0 + KEY.x1) / 2, KHX = (KEY.x1 - KEY.x0) / 2, KHZ = (KEY.z1 - KEY.z0) / 2;
const rectDist = (x, z, hx, hz) => { const qx = Math.abs(x) - hx, qz = Math.abs(z) - hz; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0); };
// (Sawgrass Key counts with its whole rectangle: the shelf, the current and the sea life treat the park as an island)
function coastDist(x, z, surface) {
  const town = rectDist(x, z, HX, HZ), key = rectDist(x - KCX, z, KHX, KHZ);
  const d = Math.min(surface ? halcyonShore(x, z, town, key) : Math.min(town, key), parkRectDist(x, z), palisadeRectDist(x, z));
  // Skip the polygon outside its possible reach on the large water grids.
  const b = T.rect;
  return x < b.x0 - d || x > b.x1 + d || z < b.z0 - d || z > b.z1 + d
    ? d : Math.min(d, tidewellSD(x, z));
}
export const islandDist = (x, z) => coastDist(x, z, true);
// the nearest point on dry land (any island), for currents that push swimmers home
export function nearestLand(x, z) {
  const a = rectDist(x, z, HX, HZ), b = rectDist(x - KCX, z, KHX, KHZ), c = parkRectDist(x, z), d = palisadeRectDist(x, z);
  const m = Math.min(a, b, c, d), q = {};
  const fill = halcyonShoreDistance(x, z, q);
  const shore = [q.x, q.z];
  if (tidewellSD(x, z, q) < Math.min(m, fill)) return [q.x, q.z];
  if (fill < m) return shore;
  if (m === d) return [clamp(x, PALISADE.x0, PALISADE.x1), clamp(z, PALISADE.z0, PALISADE.z1)];
  if (m === c) return [clamp(x, PARK.x0, PARK.x1), clamp(z, PARK.z0, PARK.z1)];
  return a <= b ? [clamp(x, -HX, HX), clamp(z, -HZ, HZ)] : [clamp(x, KEY.x0, KEY.x1), clamp(z, KEY.z0, KEY.z1)];
}
function profile(d, beach) {
  if (beach) {
    if (d < 5) return -0.12 * d;
    if (d < 28) return -0.6 - (d - 5) * 0.085;
    if (d < 45) return -2.555 - (d - 28) * 0.038;
  } else if (d < 45) return -2.0 - d * 0.0267;
  if (d < 100) return -3.2 - (d - 45) * 0.012;
  if (d < 125) return -3.86 - (d - 100) * 0.02;
  const e = d - 125;
  return Math.max(-4.36 - e * e * 0.05 - e * 0.4, -80);        // the drop beyond the reef
}
// reef mounds: [x, z, radius, height]
export const MOUNDS = [
  [-150, 232, 26, 1.7], [-62, 268, 22, 1.5], [92, 246, 24, 1.6], [184, 214, 18, 1.3], [64, 207, 11, 1.2], [15, 232, 11, 1.1],
  [-212, 190, 16, 1.1], [252, 262, 22, 1.5], [-22, 214, 14, 1.0], [130, 196, 12, 0.9],
];
// Feather the existing park mouth into the first leg. Only lower the
// shallow lip, leaving the park channel and the lift geometry untouched.
const [[mx, mz], [tx, tz]] = T.water.approach;
function mouthBed(x, z, bed) {
  const dx = tx - mx, dz = tz - mz;
  const t = clamp(((x - mx) * dx + (z - mz) * dz) / (dx * dx + dz * dz), 0, 1);
  const d = Math.hypot(x - mx - dx * t, z - mz - dz * t);
  return bed - Math.max(0, bed - WL + T.water.targetDepth + 0.05) * (1 - sstep(4, T.water.width / 2, d));
}

export function bedAt(x, z) {
  // Reclamation adds a retaining wall above the original shelf. The strait's
  // bed and the draft below the crown still use the surveyed pre-fill coast.
  const distance = coastDist(x, z, false);
  if (distance <= 0 && onTidewell(x, z)) return T.groundY;
  const d = Math.max(0, distance);
  // The mainland beach profile must end before the vertical east quay.
  const w = (z < HZ + 45 ? 1 : 0) * sstep(HZ - 40, HZ, z) * (1 - sstep(HX + 2, HX + 12, Math.abs(x)));
  let b = profile(d, true) * w + profile(d, false) * (1 - w);
  for (let i = 0; i < MOUNDS.length; i++) {
    const m = MOUNDS[i], dx = x - m[0], dz = z - m[1], q = (dx * dx + dz * dz) / (m[2] * m[2]);
    if (q < 6) b += m[3] * Math.exp(-q * 1.1);
  }
  // Sawgrass Key (world/park.js): its own terrain grid, which runs off its edges into the deep, so the higher wins
  // (Crystal Springs is the one place deeper than the sea's own shelf there: its bowl wins)
  if (inParkGrid(x, z)) { const p = parkBed(x, z); if (p > b || inSpring(x, z, 0.8)) b = p; }
  // Palisade Heights headland (world/palisade.js): rises above sea level so the sea never pokes through the bluffs
  if (inPalisadeGrid(x, z)) { const p = palisadeBed(x, z); if (p > b) b = p; }
  // Lantern Key (world/links.js): the islet and its rocky shelf
  { const p = isletBed(x, z); if (p > b) b = p; }
  return x > mx - 10 && x < tx + 10 && z > mz - 10 && z < tz + 10 ? mouthBed(x, z, b) : b;
}
const PD = PARK_DOCK.deck;
export const onDeck = (x, z) => onBridge(x, z, 0.2) || onJetty(x, z) || (x > PD.x0 && x < PD.x1 && z > PD.z0 && z < PD.z1) || (x > PIER.x0 && x < PIER.x1 && z > PIER.z0 && z < PIER.z1) || (x > MPIER.x0 && x < MPIER.x1 && z > MPIER.z0 && z < MPIER.z1) || (x > APIER.x0 && x < APIER.x1 && z > HZ - 1 && z < APIER.z1);
// water depth at a point (0 on land: the island, the pier deck, the causeway deck)
export function depthAt(x, z) {
  if (Math.abs(x) <= HX && Math.abs(z) <= HZ) return 0;
  if (x >= KEY.x0 && x <= KEY.x1 && z >= KEY.z0 && z <= KEY.z1) return 0;
  if (onHalcyon(x, z)) return 0;
  const C = CAUSEWAY;
  if (x < -HX && x > C.x0 - 2 && z > C.z0 - 1 && z < C.z1 + 1 && !inChannelX(x)) return 0;   // (the sea runs under the arched span)
  if (x > HX && x < VIADUCT.x1 + 2 && z > VIADUCT.z0 - 1 && z < VIADUCT.z1 + 1 && !inViaductChannel(x)) return 0; // (boat arch under Lumina East Viaduct)
  if (onTidewell(x, z)) return 0;
  if (onIslet(x, z) || onLinkDeck(x, z, 1)) return 0;   // the Lantern Causeway's deck and Lantern Key (not its arch or an open bascule)
  return Math.max(0, WL - bedAt(x, z));
}
// the water's surface height with a hint of the swell (used by splashes, floating things)
export const surfaceAt = () => WL;

// ---- the pier ladders: on the outside of the pier, reaching from the water to the deck
// Use the seaward normal of the same edge the quay builder left open.
export const TIDEWELL_LADDERS = T.water.ladders.map(([x, z]) => {
  const q = {};
  tidewellSD(x, z, q);
  return { x, z, nx: q.nx, nz: q.nz, y: 0, rail: 0 };
});

export const LADDERS = [
  ...DRIFTWOOD_LADDERS,
  { x: MPIER.x1, z: 196, s: 1, pier: 'k' }, { x: MPIER.x0, z: 214, s: -1, pier: 'k' },
];
export function nearLadder(x, z, reach = 2.2) {
  for (const l of TIDEWELL_LADDERS) {
    const dx = x - l.x, dz = z - l.z;
    if (dx * l.nx + dz * l.nz > 0 && dx * dx + dz * dz < reach * reach) return l;
  }
  for (const l of LADDERS) if (Math.abs(z - l.z) < reach && Math.abs(x - (l.x + l.s * 0.95)) < reach) return l;
  for (const l of JETTY_LADDERS) if (Math.abs(z - l.z) < reach && Math.abs(x - (l.x + l.s * 0.95)) < reach) return l;
  return null;
}

// Measured from the rail centre. With a swimmer's 0.5 m radius the coping is
// still within the 1.2 m mantle reach. The old rails are inset, the key's outset.
export const RIPRAP = 1.35;
const OLD = RIPRAP - 0.2, QUAY = RIPRAP + 0.2;

const marineBanks = HALCYON.banks.map((bank, i) => {
  const [north, face, south, step, back] = bank.edges;
  const legacyX = bank.shoreX + bank.dir * (i ? OLD : QUAY);
  const fenderX = i ? CHANNEL_X1 : CHANNEL_X0;
  const z0 = HALCYON.deck.z0 - 0.5, z1 = HALCYON.deck.z1 + 0.5;
  const join = e => {
    const end = e.a0 === bank.shoreX ? e.a1 : e.a0;
    return { ...e, a0: Math.min(legacyX, end), a1: Math.max(legacyX, end) };
  };
  const acrossFender = (fixed, nz) => ({ alongX: true, fixed, nz, nx: 0,
    a0: Math.min(face.fixed, fenderX), a1: Math.max(face.fixed, fenderX) });
  const edges = [
    { ...face, fixed: legacyX, a0: -HZ, a1: north.fixed },
    join(north), { ...face, a1: z0 }, acrossFender(z0, -1),
    { ...face, fixed: fenderX, a0: z0, a1: z1 }, acrossFender(z1, 1),
    { ...face, a0: z1 }, south, step, join(back),
    { ...face, fixed: legacyX, a0: back.fixed, a1: HZ },
  ];
  return { bank, legacyX, fenderX, z0, z1, edges };
});

// In the strip the seawall, fill and fenders form one outline. Projecting
// against three overlapping boxes here would leave seams across the turns.
function pushHalcyon(p, r, b) {
  const { bank, legacyX, fenderX, z0, z1, edges } = b;
  let hit = false;
  for (let i = 0; i < 4; i++) {
    let x, z, nx, nz, best = Infinity;
    for (const e of edges) {
      const a = clamp(e.alongX ? p.x : p.z, e.a0, e.a1);
      const px = e.alongX ? a : e.fixed, pz = e.alongX ? e.fixed : a;
      const d2 = (p.x - px) ** 2 + (p.z - pz) ** 2;
      if (d2 < best) { best = d2; x = px; z = pz; nx = e.nx; nz = e.nz; }
    }
    const d = Math.sqrt(best);
    const inside = (p.x - legacyX) * bank.dir <= 0 || onHalcyon(p.x, p.z) ||
      (p.z >= z0 && p.z <= z1 && (p.x - fenderX) * bank.dir < 0);
    if (!inside && d >= r - 1e-7) break;
    // Use the radial normal at a corner. A second projection can be needed
    // where a concave return is also within the circle.
    const sd = inside ? -d : d;
    if (d > 1e-7) { nx = (p.x - x) / sd; nz = (p.z - z) / sd; }
    p.x = x + nx * r; p.z = z + nz * r; hit = true;
  }
  return hit;
}

// Push a swimmer or hull out of walls, rocks, piers and causeways. Returns true when it moved.
export function pushFromSolids(p, r, feetY = -2) {
  let hit = false;
  const out = (x0, x1, z0, z1) => {
    if (p.x <= x0 - r || p.x >= x1 + r || p.z <= z0 - r || p.z >= z1 + r) return;
    const l = p.x - (x0 - r), rt = x1 + r - p.x, n = p.z - (z0 - r), f = z1 + r - p.z, m = Math.min(l, rt, n, f);
    if (m === l) p.x = x0 - r; else if (m === rt) p.x = x1 + r; else if (m === n) p.z = z0 - r; else p.z = z1 + r;
    hit = true;
  };
  const [west, east] = marineBanks;
  const cut = p.z > west.bank.main.z0 - r && p.z < west.bank.shoulder.z1 + r;
  const byWest = cut && p.x > west.legacyX - r && p.x < west.fenderX + r;
  const byEast = cut && p.x < east.legacyX + r && p.x > east.fenderX - r;
  if (byWest) hit = pushHalcyon(p, r, west);
  else out(KEY.x0 - QUAY, KEY.x1 + QUAY, KEY.z0 - QUAY, KEY.z1 + QUAY);
  if (byEast) hit = pushHalcyon(p, r, east) || hit;
  else out(-HX - OLD, HX + OLD, -HZ - OLD, HZ);
  // The beach groynes widen beyond the rails. Leave the sloping beach open between them.
  if (p.z > 78 - r && Math.abs(p.x) > HX - 3 - r) {
    // Alongside the island, projecting onto the inner edge would put us back inside land.
    const inner = p.z < HZ ? 0 : HX - 3;
    if (p.x > 0) out(inner, HX + 7, 78, HZ + 11);
    else out(-HX - 7, -inner, 78, HZ + 11);
  }
  if (feetY < -0.25) { out(PD.x0 - 0.1, PD.x1 + 0.1, PD.z0 - 0.1, PD.z1 + 0.1); out(PIER.x0 - 0.15, PIER.x1 + 0.15, PIER.z0 - 1, PIER.z1 + 0.2); out(MPIER.x0 - 0.15, MPIER.x1 + 0.15, MPIER.z0 - 1, MPIER.z1 + 0.2); out(APIER.x0 - 0.15, APIER.x1 + 0.15, HZ - 1, APIER.z1 + 0.2); }
  // Sawgrass Key's boardwalk: its posts and deck stand in the marsh, solid for swimmers and boats
  if (feetY < 0.4 && p.x > BW_EXTENT.x0 - 3 && p.x < BW_EXTENT.x1 + 3 && p.z > BW_EXTENT.z0 - 3 && p.z < BW_EXTENT.z1 + 3) for (const b of BW_BOXES) out(b[0], b[1], b[2], b[3]);
  // Lumina East Viaduct approaches (40 m boat channel under the arch stays open water)
  out(HX, VIADUCT_CH.x0, VIADUCT.z0 - 0.5, VIADUCT.z1 + 0.5); out(VIADUCT_CH.x1, PALISADE.x0, VIADUCT.z0 - 0.5, VIADUCT.z1 + 0.5);
  // South Cove Jetty pilings (below deck)
  if (feetY < -0.25) out(JETTY.x0 - 0.15, JETTY.x1 + 0.15, JETTY.z0 - 1, JETTY.z1 + 0.2);
  // Palisade Heights bluffs: stop boats and swimmers at the limestone cliff base
  if (p.x > PALISADE.x0 - 16 && p.x < PALISADE.x1 + 16 && p.z > PALISADE.z0 - 16 && p.z < PALISADE.z1 + 16) {
    const sd = headlandSD(p.x, p.z);
    if (sd < r + 0.6) {
      const gx = headlandSD(p.x + 0.6, p.z) - headlandSD(p.x - 0.6, p.z);
      const gz = headlandSD(p.x, p.z + 0.6) - headlandSD(p.x, p.z - 0.6);
      const gl = Math.hypot(gx, gz) || 1;
      const push = r + 0.6 - sd;
      p.x += (gx / gl) * push; p.z += (gz / gl) * push; hit = true;
    }
  }
  // the Lantern Causeway (world/links.js): its deck down to the water, Lantern Key; the arch's crown and a raised
  // bascule's gap are open water
  if (pushFromLinks(p, r)) hit = true;
  // The slip has two concave corners. Resolve the second wall after the first.
  if (onTidewell(p.x, p.z, r)) {
    const q = {};
    for (let i = 0; i < 2; i++) {
      const d = tidewellSD(p.x, p.z, q);
      if (d >= r) break;
      const nx = d ? (p.x - q.x) / d : q.nx, nz = d ? (p.z - q.z) / d : q.nz;
      p.x = q.x + nx * r; p.z = q.z + nz * r;
      hit = true;
    }
  }
  // the Sawgrass trestle: solid down to the water (its bents every five metres)
  if (feetY < -0.25) out(BRIDGE.x - BRIDGE.w / 2 - 0.2, BRIDGE.x + BRIDGE.w / 2 + 0.2, BRIDGE.z0, BRIDGE.z1);
  // Crystal Springs' rock pillars (the bridge arch over the run, the grotto on the bottom): solid in their height
  if (p.x < -985 && p.x > -1025 && p.z > 450 && p.z < 500) for (const [x, z, rr, y0, y1] of SPRING_ROCKS.solids) {
    if (feetY + 1.6 < y0 || feetY > y1) continue;
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = rr + r;
    if (d < m && d > 1e-4) { p.x = x + dx / d * m; p.z = z + dz / d * m; hit = true; }
  }
  return hit;
}

function halcyonGroundGeometry() {
  const pos = [], col = [], bottom = HALCYON.wallBottomY;
  const stone = new THREE.Color('#bcaeaa'), pavement = new THREE.Color('#c9bfba');
  const quad = (a, b, c, d, color, flip) => {
    for (const p of flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]) {
      pos.push(...p); col.push(color.r, color.g, color.b);
    }
  };
  const face = (e, a, b, topA, topB) => {
    const point = (s, y) => e.alongX ? [s, y, e.fixed] : [e.fixed, y, s];
    quad(point(a, bottom), point(b, bottom), point(a, topA), point(b, topB), stone,
      e.alongX ? e.nz < 0 : e.nx > 0);
  };
  for (const bank of HALCYON.banks) {
    for (const { x0, x1, z0, z1 } of bank.slabs) {
      const y = HALCYON.groundY;
      quad([x0, y, z0], [x0, y, z1], [x1, y, z0], [x1, y, z1], pavement, false);
    }
    for (const e of bank.edges) face(e, e.a0, e.a1, HALCYON.groundY, HALCYON.groundY);
    // Follow the underside of the rise. The roadway and its piers are still
    // the bridge batch, so there is no overlapping road surface.
    for (const e of bank.cheeks) for (let a = e.a0; a < e.a1; a += 2) {
      const b = Math.min(e.a1, a + 2);
      face(e, a, b, Math.max(bottom, spanY(a, e.fixed) - 0.3), Math.max(bottom, spanY(b, e.fixed) - 0.3));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return merge([g, ...HALCYON_COPING.map(({ x0, x1, z0, z1, y0, h, rail }) => {
    const y = Math.max(y0, HALCYON.groundY);
    return box(x1 - x0, h - y, z1 - z0, (x0 + x1) / 2, (y + h) / 2, (z0 + z1) / 2,
      rail ? '#6d6772' : '#ddd1c8');
  })]);
}

// Static coastal ground is merged into the city body, including the dry fill.
// The beach shelf sits 2 cm under the bed so the seabed shader wins underwater.
export function shelfGeometry() {
  const xs = [], zs = [HZ, HZ + 2.5, HZ + 5, HZ + 7.5, HZ + 10, HZ + 14];
  for (let x = -HX - 12; x <= HX + 12.01; x += 10) xs.push(x);
  const nx = xs.length, nz = zs.length, pos = [], col = [], idx = [];
  const dry = new THREE.Color('#ead7ab'), wet = new THREE.Color('#bda57c'), c = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const y = bedAt(xs[i], zs[j]) - 0.02;
    pos.push(xs[i], j === 0 ? Math.min(y, -0.0) : y, zs[j]);
    c.copy(dry).lerp(wet, clamp(-y / 0.7, 0, 1));
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g = g.toNonIndexed();
  return merge([g, halcyonGroundGeometry()]);
}
